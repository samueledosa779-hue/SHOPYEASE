"""ShopEase storefront and admin API."""
import base64
import hashlib
import json
import os
import re
import secrets
import sqlite3
import sys
import threading
import time
import uuid
import webbrowser
from collections import Counter
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, HTTPRedirectHandler, build_opener

from flask import Flask, Response, g, jsonify, request, send_from_directory
from werkzeug.exceptions import HTTPException

ROOT = Path(__file__).resolve().parent
seed = json.loads((ROOT / "seed.json").read_text("utf8"))
catalog = json.loads((ROOT / "catalog.json").read_text("utf8"))
products = {p["i"]: p for p in seed["products"]}
regions, fees = seed["regions"], catalog["fees"]
port = int(os.getenv("PORT", "8175"))
origin = os.getenv("PUBLIC_ORIGIN") or os.getenv("RENDER_EXTERNAL_URL")
codespace = not origin and os.getenv("CODESPACES") == "true" and os.getenv("CODESPACE_NAME")
if codespace:
    domain = os.getenv("GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN", "app.github.dev")
    origin = f"https://{codespace}-{port}.{domain}"
origin = (origin or f"http://127.0.0.1:{port}").rstrip("/")
secure = origin.startswith("https://")
key = os.getenv("PAYSTACK_SECRET_KEY", "")
gateway = "test" if key.startswith("sk_test_") else ""
if secure and os.getenv("ENABLE_LIVE") == "YES" and key.startswith("sk_live_"):
    gateway = "live"

app = Flask(__name__, static_folder=None)
app.config.update(MAX_CONTENT_LENGTH=7300000, DATA=Path(os.getenv("SHOP_DATA") or ROOT / "data"))
setup = secrets.token_hex(32)
attempts = Counter()
lock = threading.Lock()
minute = 0


def now():
    return time.time_ns() // 1_000_000


def db():
    if "db" not in g:
        g.db = sqlite3.connect(app.config["DATA"] / "shop.db", isolation_level=None)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys=ON")
    return g.db


@app.teardown_appcontext
def close_db(error):
    if "db" in g:
        g.pop("db").close()


@contextmanager
def transaction():
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        yield conn


def initialize():
    app.config["DATA"].mkdir(exist_ok=True, parents=True)
    db().executescript("""PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,pass TEXT,role TEXT,profile TEXT DEFAULT '{}',created INTEGER);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,uid INTEGER REFERENCES users,expires INTEGER);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT,description TEXT,department TEXT,price INTEGER,stock INTEGER,active INTEGER DEFAULT 1,image TEXT DEFAULT '',revision INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,uid INTEGER REFERENCES users,created INTEGER,status TEXT,payment TEXT,amount INTEGER,details TEXT,requestId TEXT,UNIQUE(uid,requestId));
CREATE TABLE IF NOT EXISTS vendors(
    uid INTEGER PRIMARY KEY REFERENCES users, description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending','Approved','Suspended')));
CREATE TABLE IF NOT EXISTS verified_stores(
    uid INTEGER PRIMARY KEY REFERENCES vendors(uid), reviewer INTEGER NOT NULL REFERENCES users(id), created INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS unverify_suspended AFTER UPDATE OF status ON vendors
WHEN NEW.status != 'Approved' BEGIN DELETE FROM verified_stores WHERE uid=NEW.uid; END;
CREATE TRIGGER IF NOT EXISTS unverify_renamed AFTER UPDATE OF name ON users
WHEN NEW.role='vendor' AND NEW.name!=OLD.name BEGIN DELETE FROM verified_stores WHERE uid=NEW.id; END;
CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY,created INTEGER,actor INTEGER,action TEXT,subject TEXT);
CREATE TABLE IF NOT EXISTS gallery(pid INTEGER REFERENCES products,slot INTEGER,image TEXT,PRIMARY KEY(pid,slot));
CREATE TABLE IF NOT EXISTS branding(uid INTEGER PRIMARY KEY REFERENCES vendors,logo TEXT,banner TEXT);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,customer INTEGER REFERENCES users,vendor INTEGER REFERENCES vendors,
    sender INTEGER REFERENCES users,body TEXT,created INTEGER);
CREATE INDEX IF NOT EXISTS conversation ON messages(customer,vendor,id);
CREATE INDEX IF NOT EXISTS inbox ON messages(vendor,id);
CREATE TABLE IF NOT EXISTS returns(id INTEGER PRIMARY KEY,oid TEXT REFERENCES orders,line INTEGER,item TEXT,
    reason TEXT,proof TEXT,amount INTEGER,status TEXT DEFAULT 'Requested',note TEXT DEFAULT '',created INTEGER,UNIQUE(oid,line));
CREATE TABLE IF NOT EXISTS reports(
    id INTEGER PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users,
    pid INTEGER NOT NULL REFERENCES products, item TEXT NOT NULL, oid TEXT REFERENCES orders,
    reason TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'Open');
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY,uid INTEGER REFERENCES users,pid INTEGER REFERENCES products,stars INTEGER,body TEXT,created INTEGER,UNIQUE(uid,pid));""")
    if "vendor" not in {r["name"] for r in rows("PRAGMA table_info(products)")}:
        db().execute("ALTER TABLE products ADD COLUMN vendor INTEGER REFERENCES vendors(uid)")
    with transaction() as conn:
        conn.executemany(
            "INSERT OR IGNORE INTO products(id,name,description,department,price,stock) VALUES(?,?,?,?,?,?)",
            [(i, p["name"], p["desc"], p["type"], p["price"], 8+i*7 % 17) for i,p in products.items()])


def one(sql, *args):
    return db().execute(sql, args).fetchone()


def rows(sql, *args):
    return [dict(r) for r in db().execute(sql, args)]


class Invalid(Exception):
    pass


def check(ok, message="Invalid request", status=400):
    if not ok:
        raise Invalid(message, status)


@app.errorhandler(Invalid)
def invalid(exc):
    return {"error": exc.args[0]}, exc.args[1]


@app.errorhandler(HTTPException)
def http_error(exc):
    return {"error": exc.description}, exc.code


@app.before_request
def validate():
    local = codespace and request.host in (f"localhost:{port}", f"127.0.0.1:{port}")
    check(local or request.host == urlsplit(origin).netloc, "Unknown host", 403)
    if request.path.startswith("/api/"):
        site = request.headers.get("Sec-Fetch-Site")
        same = request.headers.get("Origin") == origin or (codespace and site == "same-origin")
        check(same and site in (None, "same-origin") and request.mimetype == "application/json",
              "Origin rejected", 403)


@app.after_request
def headers(response):
    response.headers.update({"X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff",
                             "Referrer-Policy": "same-origin", "Cache-Control": "no-store"})
    return response


@app.get("/")
@app.get("/<file>")
def static_page(file="index.html"):
    if file in ("admin","vendor"):
        file = "admin.html"
    check(file in ("index.html","admin.html","shop.js","admin.js","admin.css","messages.js")
          or re.fullmatch(r"[a-zA-Z]+\.png", file), "Not found", 404)
    return send_from_directory(ROOT / "source", file)


@app.get("/photo/<int:pid>")
def photo(pid):
    check(pid < 2**63)
    row = one("SELECT image FROM products WHERE id=?", pid)
    check(row and row[0], "Missing image", 404)
    mime, data = row[0][5:].split(";base64,")
    return Response(base64.b64decode(data), mimetype=mime)


def text(value, limit):
    check(isinstance(value,str) and value.strip() and len(value)<=limit, "Check the required fields.")
    return value.strip()


def integer(value, end=2**53-1, start=0):
    return type(value) is int and start <= value <= end


def image(value, limit):
    if not isinstance(value,str) or len(value)>limit:
        return False
    if not value:
        return True
    if not re.fullmatch(r"data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}", value):
        return False
    try:
        base64.b64decode(value.split(",")[1], validate=True)
        return True
    except ValueError:
        return False


def admin_exists():
    return bool(one("SELECT 1 FROM users WHERE role='admin'"))


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def derive(password, salt):
    # Preserve existing Node scrypt hashes, including the ASCII hex salt.
    return hashlib.scrypt(password.encode(), salt=salt.encode(), n=32768, r=8,
                          p=3, maxmem=67108864, dklen=64).hex()


def authenticate(op, b, role, cookie, old):
    global minute
    sid = ""
    if op != "logout":
        email, password = text(b.get("email"),160).lower(), text(b.get("password"),160)
        check(re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+",email) and len(password)>=8,
              "Use a valid email and at least 8 password characters.")
        with lock:
            if minute != now()//60000:
                attempts.clear()
                minute = now()//60000
            attempts[request.remote_addr] += 1
            check(attempts[request.remote_addr]<=30, "Please wait a minute before trying again.",429)
        if op == "register":
            if role == "admin":
                check(b.get("setup")==setup and not admin_exists(),"Invalid or expired setup code.",403)
            salt = secrets.token_hex(32)
            encoded = salt+":"+derive(password,salt)
            with transaction() as conn:
                check(role!="admin" or not admin_exists(),"Administrator already exists.",409)
                result = conn.execute("INSERT OR IGNORE INTO users(email,name,pass,role,created) VALUES(?,?,?,?,?)",
                                      (email,text(b.get("name"),45),encoded,role,now()))
                check(result.rowcount,"Email already registered.",409)
                uid = result.lastrowid
                if role == "vendor":
                    conn.execute("INSERT INTO vendors(uid,description) VALUES(?,?)",
                                 (uid,text(b.get("description"),240)))
        else:
            row = one("SELECT * FROM users WHERE email=?", email)
            salt, expected = (row["pass"] if row else "dummy:").split(":")
            actual = derive(password,salt)
            check(row and row["role"]==role and secrets.compare_digest(actual,expected),
                  "Incorrect login details.",401)
            uid = row["id"]
        sid = secrets.token_hex(32)
    with transaction() as conn:
        conn.execute("DELETE FROM sessions WHERE hash=? OR expires<?",(old,now()))
        if sid:
            conn.execute("INSERT INTO sessions VALUES(?,?,?)",(digest(sid),uid,now()+43200000))
    if sid:
        record(uid,"Registered account" if op=="register" else "Signed in",role)
    response = jsonify(ok=True)
    response.set_cookie(cookie,sid,max_age=43200 if sid else 0,httponly=True,secure=secure,samesite="Lax")
    return response


def daily():
    rotation = catalog["rotation"]
    return rotation[(now()+3600000)//86400000 % len(rotation)]


def orders(uid=None):
    sql = "SELECT * FROM orders " + ("WHERE uid=? " if uid else "") + "ORDER BY created DESC"
    result = []
    for row in rows(sql,*([uid] if uid else [])):
        row.pop("requestId")
        row.update(json.loads(row.pop("details")))
        row["date"] = datetime.fromtimestamp(row["created"]/1000).strftime("%d/%m/%Y")
        result.append(row)
    return result


# Retain product IDs for saved carts and historical orders, even for hidden stores.
VISIBLE = "active=1 AND (vendor IS NULL OR vendor IN (SELECT uid FROM vendors WHERE status='Approved'))"


EXPRESS_FEE = max(0, int(os.getenv("EXPRESS_FEE","1500")))


def shipping_quote(region, coupon, delivery):
    check(delivery in ("Standard","Express"), "Choose a delivery option.")
    return (0 if coupon=="SHIPFREE" else fees[region]) + (EXPRESS_FEE if delivery=="Express" else 0)


def dashboard(admin,user):
    data = dict(expressFee=EXPRESS_FEE,gateway=gateway,deal=daily(),products=rows(
        f"""SELECT id,name,description,department,price,stock,
        {"active" if admin else VISIBLE} AS active,revision,length(image)>0 AS photo, vendor,
        (SELECT count(*) FROM gallery WHERE pid=products.id) AS extras,
        coalesce((SELECT length(logo)>0 FROM branding WHERE uid=products.vendor),0) AS logo,
        coalesce((SELECT length(banner)>0 FROM branding WHERE uid=products.vendor),0) AS banner,
        EXISTS(SELECT 1 FROM verified_stores WHERE uid=products.vendor) AS verified,
        (SELECT name FROM users WHERE id=products.vendor) AS seller,
        (SELECT description FROM vendors WHERE uid=products.vendor) AS bio
        FROM products ORDER BY id"""))
    fields = "r.*" if admin else "r.pid,r.stars,r.body AS text"
    data["reviews"] = rows(f"SELECT {fields},u.name FROM reviews r JOIN users u ON r.uid=u.id ORDER BY r.created DESC")
    if admin:
        data["returns"] = return_list()
        data["activity"] = rows("""SELECT a.*,u.role,u.name FROM activity a LEFT JOIN users u
            ON a.actor=u.id ORDER BY a.id DESC LIMIT 500""")
        data["vendors"] = rows("""SELECT v.*,u.name,u.email,u.created,
            EXISTS(SELECT 1 FROM verified_stores WHERE uid=v.uid) AS verified,
            (SELECT count(*) FROM products WHERE vendor=v.uid) AS listings
            FROM vendors v JOIN users u ON u.id=v.uid ORDER BY v.status='Pending' DESC,u.created DESC""")
        data["reports"] = rows("""SELECT r.*,u.name,u.email FROM reports r JOIN users u
                                ON r.uid=u.id ORDER BY r.status='Resolved',r.id DESC""")
        data.update(orders=orders(),customers=rows("SELECT id,name,email,created FROM users WHERE role='customer' ORDER BY created DESC"))
    else:
        data["returns"] = return_list(user["id"]) if user else []
        data["user"] = None if not user else dict(email=user["email"],name=user["name"],
            profile=json.loads(user["profile"]),orders=orders(user["id"]))
    return data


def validate_bag(bag):
    check(isinstance(bag,dict))
    for k,n in bag.items():
        check(re.fullmatch(r"[0-9]{1,8}(\.[0-9]\.[0-9])?",k) and integer(n,999,1))


def profile(b,user):
    check(b.get("email")==user["email"],"Your session changed. Reload the store.",409)
    p = b.get("profile")
    check(isinstance(p,dict))
    avatar = p.get("avatar")
    check(image(avatar,410000) or isinstance(avatar,str) and len(avatar)<10)
    addresses = p.get("addresses")
    check(isinstance(addresses,list) and len(addresses)<=10)
    for a in addresses:
        check(isinstance(a,dict) and isinstance(a.get("text"),str) and len(a["text"])<=180
              and integer(a.get("region"),len(regions)-1))
    validate_bag(p.get("bag"))
    for k in ("likes","recent"):
        check(isinstance(p.get(k),list) and all(integer(i) for i in p[k]))
    saved = {k:p[k] for k in ("addresses","avatar","likes","recent","bag")}
    db().execute("UPDATE users SET name=?,profile=? WHERE id=?",(text(b.get("name"),45),json.dumps(saved),user["id"]))


def product(b, vendor=None):
    name, desc = text(b.get("name"),60), text(b.get("description"),140)
    check(not re.search(r"""[<>&"']""",name+desc) and b.get("department") in seed["departments"],
          "Use plain text without markup or quotation marks.")
    check(integer(b.get("price"),100000000,1) and integer(b.get("stock"),99999),"Check price and stock.")
    check(image(b.get("image"),1400000),"Upload a PNG, JPG or WebP up to 1 MB.")
    values = (name,desc,b["department"],b["price"],b["stock"])
    if b.get("id") is None:
        check(b["image"],"Select a product photo.")
        db().execute("INSERT INTO products(name,description,department,price,stock,image,vendor,active) VALUES(?,?,?,?,?,?,?,?)",
                     (*values,b["image"],vendor,int(bool(b.get("active",True)))))
    else:
        check(integer(b["id"]) and integer(b.get("revision")))
        updated = db().execute("""UPDATE products SET name=?,description=?,department=?,price=?,stock=?,
            active=?,image=coalesce(nullif(?,''),image),revision=revision+1 WHERE id=? AND revision=? AND (? IS NULL OR vendor=?)""",
            (*values,int(bool(b.get("active"))),b["image"],b["id"],b["revision"],vendor,vendor))
        check(updated.rowcount,"Inventory changed. Reload the dashboard before editing.",409)


def reserve(uid,b,online):
    rid = text(b.get("requestId"),80)
    with transaction() as conn:
        prior = one("SELECT * FROM orders WHERE uid=? AND requestId=?",uid,rid)
        if prior:
            check(prior["status"]!="Awaiting payment","Check My orders before retrying.",409)
            return prior
        bag,region,coupon = b.get("bag"),b.get("region"),b.get("coupon")
        validate_bag(bag)
        check(0<len(bag)<200 and integer(region,len(fees)-1) and coupon in ("","EASE10","SHIPFREE"))
        lines,cost,deal = [],0,daily()
        for k,n in bag.items():
            i,s,c = (list(map(int,k.split(".")))+[0,0])[:3]
            item = one("SELECT * FROM products WHERE id=? AND "+VISIBLE,i)
            check(item and item["stock"]>=n,"Availability changed. Review your cart.",409)
            opts = products.get(i,dict(sizes=["Standard"],colors=["Original"]))
            check(s<len(opts["sizes"]) and c<len(opts["colors"]))
            variant = opts["sizes"][s]+" / "+opts["colors"][c]
            price = (4*item["price"]+2)//5 if deal==i else item["price"]
            cost += price*n
            lines.append(dict(i=i,n=n,name=item["name"],variant=variant,price=price))
            conn.execute("UPDATE products SET stock=stock-?,revision=revision+1 WHERE id=?",(n,i))
        delivery = b.get("delivery","Standard")
        shipping = shipping_quote(region,coupon,delivery)
        saving = (cost+5)//10 if coupon=="EASE10" else 0
        amount = cost+shipping-saving
        check(b.get("amount")==amount,"Price changed. Confirm the new total.",409)
        oid = "SE-"+str(uuid.uuid4())
        details = dict(customer=text(b.get("customer"),65),address=text(b.get("address"),180),
                       delivery=delivery,region=region,state=regions[region],lines=lines,cost=cost,shipping=shipping,
                       saving=saving,coupon=coupon,method="Paystack "+gateway if online else "Pay on delivery",
                       list=", ".join(f"{x['name']} ({x['variant']}) x {x['n']}" for x in lines))
        conn.execute("INSERT INTO orders VALUES(?,?,?,?,?,?,?,?)",
                     (oid,uid,now(),"Awaiting payment" if online else "Placed","Pending" if online else "Due",
                      amount,json.dumps(details),rid))
        record(uid,"Placed order",oid)
        return one("SELECT * FROM orders WHERE id=?",oid)


def restore(order,status):
    db().execute("UPDATE orders SET status=? WHERE id=?",(status,order["id"]))
    for line in json.loads(order["details"])["lines"]:
        db().execute("UPDATE products SET stock=stock+?,revision=revision+1 WHERE id=?",(line["n"],line["i"]))


def cancel_order(oid, uid):
    with transaction() as conn:
        order = one("SELECT * FROM orders WHERE id=? AND uid=?",oid,uid)
        check(order,"Order not found.",404)
        check(order["status"] in ("Placed","Packed") and order["payment"] in ("Due","Paid","Test paid"),
              "This order is no longer eligible for cancellation.",409)
        restore(order,"Cancelled")
        payment = {"Due":"Cancelled","Paid":"Refund due","Test paid":"Test cancelled"}[order["payment"]]
        conn.execute("UPDATE orders SET payment=? WHERE id=?",(payment,oid))


def advance(b):
    with transaction() as conn:
        order = one("SELECT * FROM orders WHERE id=?",text(b.get("id"),80))
        check(order and order["status"]==b.get("from"),"Order changed. Refresh the dashboard.",409)
        status,payment,target = order["status"],order["payment"],b.get("to")
        if target=="Cancelled" and status in ("Placed","Packed") and payment=="Due":
            return restore(order,target)
        steps = {"Placed":"Packed","Packed":"In transit","In transit":"Delivered"}
        check(target and steps.get(status)==target,"Invalid status change.")
        if target=="Delivered" and payment=="Due":
            payment = "Collected"
        conn.execute("UPDATE orders SET status=?,payment=? WHERE id=?",(target,payment,order["id"]))


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None


def paystack(endpoint,payload=None):
    check(gateway,"Paystack is not configured.",503)
    req = Request("https://api.paystack.co/transaction/"+endpoint,
                  data=json.dumps(payload).encode() if payload else None,
                  headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"})
    try:
        with build_opener(NoRedirect()).open(req,timeout=15) as response:
            result = json.load(response)
    except (OSError,ValueError):
        raise Invalid("Payment service unavailable. Check My orders.",503) from None
    check(isinstance(result,dict) and result.get("status") and isinstance(result.get("data"),dict),
          "Paystack did not accept this request.",502)
    return result["data"]


def fail_pending(oid):
    with transaction():
        order = one("SELECT * FROM orders WHERE id=? AND status='Awaiting payment'",oid)
        if order:
            restore(order,"Failed")


def checkout(user,b):
    online = bool(b.get("online"))
    check(not online or gateway,"Gateway unavailable")
    order = reserve(user["id"],b,online)
    oid = order["id"]
    if order["status"]!="Awaiting payment":
        return {"id":oid}
    try:
        data = paystack("initialize",dict(reference=oid,email=user["email"],amount=order["amount"]*100,
                                           currency="NGN",callback_url=origin+"/"))
        url = data.get("authorization_url")
        check(data.get("reference")==oid and isinstance(url,str) and url.startswith("https://checkout.paystack.com/"),
              "Invalid payment response",502)
        return {"url":url}
    except Invalid as error:
        if error.args[1]==502:
            fail_pending(oid)
        raise


def verify(oid,user,admin):
    order = one("SELECT * FROM orders WHERE id=?",oid)
    check(order and (admin or order["uid"]==user["id"]),"Order not found",404)
    if order["payment"] in ("Paid","Test paid"):
        return {"id":oid}
    check(order["status"]=="Awaiting payment","Payment cannot be applied.")
    data = paystack("verify/"+oid)
    if data.get("reference")==oid and data.get("status") in ("failed","abandoned"):
        fail_pending(oid)
        raise Invalid("Payment unsuccessful. Stock released.",409)
    expected = dict(reference=oid,domain=gateway,currency="NGN",amount=100*order["amount"],status="success")
    check(all(data.get(k)==v for k,v in expected.items()),"Payment not verified. Check again from My orders.",409)
    db().execute("UPDATE orders SET payment=?,status='Placed' WHERE id=? AND status='Awaiting payment'",
                 ("Test paid" if gateway=="test" else "Paid",oid))
    return {"id":oid}


def submit_report(b, uid):
    pid, oid = b.get("pid"), b.get("oid")
    reason, body = text(b.get("reason"),50), text(b.get("body"),1000)
    check(reason in ("Faulty or damaged", "Wrong item", "Missing parts",
                     "Not as described", "Suspicious listing", "Other"))
    check(integer(pid))
    with transaction() as conn:
        if oid is not None:
            order = one("SELECT details FROM orders WHERE id=? AND uid=?",text(oid,80),uid)
            check(order, "Order unavailable.",404)
            lines = json.loads(order["details"])["lines"]
            index = b.get("line")
            check(integer(index,len(lines)-1) and lines[index]["i"] == pid)
            item = lines[index]["name"] + " / " + lines[index].get("variant","")
        else:
            product_row = one("SELECT name FROM products WHERE id=? AND "+VISIBLE,pid)
            check(product_row, "Item unavailable.",404)
            item = product_row["name"]
        duplicate = one("""SELECT id FROM reports WHERE uid=? AND pid=? AND oid IS ?
                        AND item=? AND reason=? AND body=? AND status!='Resolved'""",
                        uid,pid,oid,item,reason,body)
        if duplicate:
            return {"id": duplicate["id"]}
        row = conn.execute("""INSERT INTO reports(uid,pid,item,oid,reason,body,created)
                            VALUES(?,?,?,?,?,?,?)""",(uid,pid,item,oid,reason,body,now()))
        record(uid,"Reported item",row.lastrowid)
        return {"id":row.lastrowid}


def record(actor,action,subject):
    db().execute("INSERT INTO activity(created,actor,action,subject) VALUES(?,?,?,?)",
                 (now(),actor,action,str(subject)))


def photo_response(value):
    check(value,"Photo unavailable",404)
    mime, data = value[5:].split(";base64,")
    return Response(base64.b64decode(data),mimetype=mime)


@app.get("/gallery/<int:pid>/<int:slot>")
def gallery_photo(pid,slot):
    check(integer(pid) and integer(slot,4,1))
    row = one("SELECT image FROM gallery WHERE pid=? AND slot=?",pid,slot)
    return photo_response(row and row[0])


@app.get("/store-art/<int:uid>/<kind>")
def store_art(uid,kind):
    check(integer(uid) and kind in ("logo","banner"))
    row = one("""SELECT logo,banner FROM branding JOIN vendors USING(uid)
                 WHERE uid=? AND status='Approved'""",uid)
    return photo_response(row and row[kind])


def change_store(uid,b):
    name,description = text(b.get("name"),45),text(b.get("description"),240)
    logo,banner = b.get("logo",""),b.get("banner","")
    check(image(logo,1400000) and image(banner,1400000),"Use images of up to 1 MB each.")
    db().execute("UPDATE users SET name=? WHERE id=?",(name,uid))
    db().execute("UPDATE vendors SET description=? WHERE uid=?",(description,uid))
    db().execute("""INSERT INTO branding VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET
        logo=coalesce(nullif(excluded.logo,''),logo),banner=coalesce(nullif(excluded.banner,''),banner)""",
        (uid,logo,banner))
    record(uid,"Edited storefront",uid)


def conversation(user,b):
    uid = user["id"]
    seller = user["role"]=="vendor"
    peer = b.get("peer")
    if peer is None:
        field,other = ("vendor","customer") if seller else ("customer","vendor")
        return {"threads":rows(f"""SELECT u.name,u.id,m.body,m.created FROM messages m
            JOIN users u ON u.id=m.{other} WHERE m.id IN
            (SELECT max(id) FROM messages WHERE {field}=? GROUP BY {other}) ORDER BY m.id DESC""",uid)}
    check(integer(peer))
    customer,vendor = (peer,uid) if seller else (uid,peer)
    check(one("SELECT uid FROM vendors WHERE uid=? AND status='Approved'",vendor),"Store unavailable.",403)
    if seller:
        check(one("SELECT 1 FROM messages WHERE customer=? AND vendor=?",customer,vendor),"Unknown chat.",404)
    if "body" in b:
        body = text(b["body"],1000)
        check(one("SELECT count(*) FROM messages WHERE sender=? AND created>?",uid,now()-60000)[0]<40,
              "Please wait before sending more messages.",429)
        db().execute("INSERT INTO messages(customer,vendor,sender,body,created) VALUES(?,?,?,?,?)",
                     (customer,vendor,uid,body,now()))
    before = b.get("before",2**53-1)
    check(integer(before))
    history = rows("""SELECT id,sender=? AS mine,body,created FROM messages
        WHERE customer=? AND vendor=? AND id<? ORDER BY id DESC LIMIT 100""",uid,customer,vendor,before)
    return {"messages":history[::-1],"name":one("SELECT name FROM users WHERE id=?",peer)[0]}


def request_return(uid,b):
    oid,idx = text(b.get("oid"),80),b.get("line")
    proof = b.get("proof","")
    check(image(proof,1400000),"Choose a photo up to 1 MB.")
    with transaction() as conn:
        order = one("SELECT details FROM orders WHERE uid=? AND id=? AND status='Delivered'",uid,oid)
        check(order,"Only delivered orders can be returned.",409)
        info = json.loads(order[0])
        lines = info["lines"]
        check(integer(idx,len(lines)-1))
        line = lines[idx]
        # Allocate order discounts across lines without losing a naira to rounding.
        cost,discount = info["cost"],info.get("saving",0)
        start = sum(x["price"]*x["n"] for x in lines[:idx])
        end = start+line["price"]*line["n"]
        amount = end-start-(end*discount//cost-start*discount//cost)
        item = f"{line['name']} {line.get('variant','')} × {line['n']}"
        result = conn.execute("""INSERT OR IGNORE INTO returns(oid,line,item,reason,proof,amount,created)
            VALUES(?,?,?,?,?,?,?)""",(oid,idx,item,text(b.get("reason"),800),proof,amount,now()))
        check(result.rowcount,"Return already requested.",409)
        record(uid,"Requested return",result.lastrowid)


def decide_return(uid,b):
    rid,status = b.get("id"),b.get("status")
    check(integer(rid))
    with transaction() as conn:
        row = one("SELECT * FROM returns WHERE id=?",rid)
        transitions = {"Requested":["Approved","Declined"],"Approved":["Received"],"Received":["Refunded"]}
        check(row and status in transitions.get(row["status"],[]),"Refresh the return status.",409)
        note = text(b.get("note"),300)
        if status=="Refunded":
            check(b.get("confirmed") is True,"Confirm the external refund first.")
        conn.execute("UPDATE returns SET status=?,note=? WHERE id=?",(status,note,rid))
        record(uid,"Return "+status,rid)


def return_list(uid=None):
    return rows("""SELECT r.id,r.oid,r.line,r.item,r.reason,length(r.proof)>0 AS photo,
        r.amount,r.status,r.note,r.created FROM returns r JOIN orders o ON o.id=r.oid
        WHERE (? IS NULL OR o.uid=?) ORDER BY r.id DESC""",uid,uid)


def save_listing(b,actor,vendor=None):
    extras = b.get("extras")
    if extras is not None:
        check(isinstance(extras,list) and len(extras)<=4 and all(x and image(x,1400000) for x in extras),
              "Choose up to 4 extra photos, 1 MB each.")
    product(b,vendor)
    pid = b.get("id")
    if pid is None:
        pid = one("SELECT last_insert_rowid()")[0]
    if extras is not None:
        db().execute("DELETE FROM gallery WHERE pid=?",(pid,))
        db().executemany("INSERT INTO gallery VALUES(?,?,?)",[(pid,n,x) for n,x in enumerate(extras,1)])
    record(actor,"Created product" if b.get("id") is None else "Edited product",pid)


def set_verification(admin,b):
    uid,enable = b.get("uid"),b.get("verified")
    check(admin["role"]=="admin","Administrator required.",403)
    check(integer(uid) and type(enable) is bool)
    with transaction() as conn:
        check(one("""SELECT 1 FROM vendors v JOIN users u ON u.id=v.uid
                     WHERE v.uid=? AND v.status='Approved' AND u.name=?""",uid,text(b.get("name"),45)),
              "Store changed or is not approved. Refresh before reviewing.",409)
        if enable:
            updated = conn.execute("INSERT OR IGNORE INTO verified_stores VALUES(?,?,?)",(uid,admin["id"],now()))
        else:
            updated = conn.execute("DELETE FROM verified_stores WHERE uid=?",(uid,))
        check(updated.rowcount,"Verification changed. Refresh the dashboard.",409)
        record(admin["id"],"Verified store" if enable else "Removed store verification",uid)


def vendor_stock(uid):
    check(one("SELECT uid FROM vendors WHERE uid=? AND status='Approved'",uid),"Store unavailable.",403)
    return {"items":rows("SELECT id,revision FROM products WHERE vendor=? ORDER BY id DESC",uid)}


def vendor_dashboard(user):
    uid = user["id"]
    vendor = dict(one("SELECT status,description,uid IN (SELECT uid FROM verified_stores) AS verified FROM vendors WHERE uid=?",uid))
    vendor["name"] = user["name"]
    if vendor["status"] != "Approved":
        return {"vendor":vendor}
    items = rows("""SELECT id,name,description,department,price,stock,active,revision,(SELECT count(*) FROM gallery WHERE pid=products.id) AS extras
                    FROM products WHERE vendor=? ORDER BY id DESC""",uid)
    owned = {p["id"] for p in items}
    sales = []
    if owned:
        for order in db().execute("SELECT id,created,status,payment,details FROM orders ORDER BY created DESC"):
            for line in json.loads(order["details"]).get("lines",[]):
                if line["i"] in owned:
                    sales.append(dict(id=order["id"],pid=line["i"],created=order["created"],status=order["status"],
                                      payment=order["payment"],item=line["name"],variant=line.get("variant",""),
                                      quantity=line["n"],gross=line["price"]*line["n"]))
    # Never expose customer contact details or private report text to sellers.
    issues = rows("""SELECT r.item,r.reason,r.status,r.created FROM reports r
                     JOIN products p ON p.id=r.pid WHERE p.vendor=? ORDER BY r.id DESC""",uid)
    return dict(vendor=vendor,products=items,sales=sales,issues=issues)


@app.post("/api/vendor/<op>")
def vendor_api(op):
    b = request.get_json()
    check(isinstance(b,dict))
    old = digest(request.cookies.get("shopVendor",""))
    if op in ("register","login","logout"):
        return authenticate(op,b,"vendor","shopVendor",old)
    user = one("""SELECT u.* FROM users u JOIN sessions s ON s.uid=u.id
                  WHERE s.hash=? AND s.expires>? AND u.role='vendor'""",old,now())
    if op=="status":
        return {"name":user["name"] if user else None}
    check(user,"Sign in to continue.",401)
    if op=="dashboard":
        return vendor_dashboard(user)
    if op=="stock":
        return vendor_stock(user["id"])
    if op=="chat":
        check(one("SELECT uid FROM vendors WHERE uid=? AND status='Approved'",user["id"]),"Store unavailable.",403)
        return conversation(user,b)
    check(op in ("product","storefront"),"Not found",404)
    with transaction():
        check(one("SELECT uid FROM vendors WHERE uid=? AND status='Approved'",user["id"]),
              "Your store needs approval before you can sell.",403)
        if op=="storefront":
            change_store(user["id"],b)
        else:
            save_listing(b,user["id"],user["id"])
    return {"ok":True}


@app.post("/api/<op>")
@app.post("/api/admin/<op>")
def api(op):
    b = request.get_json()
    check(isinstance(b,dict))
    admin = request.path.startswith("/api/admin/")
    cookie,role = ("shopAdmin","admin") if admin else ("shopUser","customer")
    old = digest(request.cookies.get(cookie,""))
    if op in ("register","login","logout"):
        return authenticate(op,b,role,cookie,old)
    user = one("""SELECT u.* FROM users u JOIN sessions s ON u.id=s.uid
                  WHERE s.hash=? AND s.expires>? AND u.role=?""",old,now(),role)
    if admin and op=="status":
        return {"setup":not admin_exists(),"name":user["name"] if user else None}
    if not admin and op=="store":
        return dashboard(False,user)
    check(user,"Sign in to continue.",401)
    if op=="verify":
        return verify(text(b.get("id"),80),user,admin)
    if admin and op=="dashboard":
        return dashboard(True,user)
    if admin and op=="product":
        with transaction():
            save_listing(b,user["id"])
    elif not admin and op=="chat":
        return conversation(user,b)
    elif not admin and op=="return":
        request_return(user["id"],b)
    elif admin and op=="return-status":
        decide_return(user["id"],b)
    elif admin and op=="return-photo":
        check(integer(b.get("id")))
        row = one("SELECT proof FROM returns WHERE id=?",b["id"])
        check(row and row[0],"No photo.",404)
        return {"photo":row[0]}
    elif admin and op=="verify-store":
        set_verification(user,b)
    elif admin and op=="vendor-status":
        check(integer(b.get("uid")) and b.get("status") in ("Approved","Suspended"))
        updated = db().execute("UPDATE vendors SET status=? WHERE uid=? AND status=?",
                               (b["status"],b["uid"],text(b.get("previous"),20)))
        check(updated.rowcount,"Store changed. Refresh the dashboard.",409)
        record(user["id"],"Store "+b["status"],b["uid"])
    elif not admin and op=="report":
        return submit_report(b,user["id"])
    elif admin and op=="report-status":
        check(integer(b.get("id")) and b.get("status") in ("Open","In review","Resolved"))
        result = db().execute("UPDATE reports SET status=? WHERE id=?",(b["status"],b["id"]))
        check(result.rowcount,"Report unavailable.",404)
        record(user["id"],"Report "+b["status"],b["id"])
    elif admin and op=="moderate":
        check(integer(b.get("id")))
        db().execute("DELETE FROM reviews WHERE id=?",(b["id"],))
        record(user["id"],"Removed review",b["id"])
    elif admin and op=="advance":
        advance(b)
        record(user["id"],"Order "+b["to"],b["id"])
    elif not admin and op=="profile":
        profile(b,user)
    elif not admin and op=="review":
        check(integer(b.get("pid")) and one("SELECT id FROM products WHERE id=?",b["pid"]) and integer(b.get("stars"),5,1))
        db().execute("""INSERT INTO reviews(uid,pid,stars,body,created) VALUES(?,?,?,?,?)
            ON CONFLICT(uid,pid) DO UPDATE SET stars=excluded.stars,body=excluded.body,created=excluded.created""",
            (user["id"],b["pid"],b["stars"],text(b.get("text"),300),now()))
    elif not admin and op=="cancel":
        cancel_order(text(b.get("id"),80),user["id"])
        record(user["id"],"Cancelled order",b["id"])
    elif not admin and op=="order":
        return checkout(user,b)
    else:
        raise Invalid("Not found",404)
    return {"ok":True}


if __name__ == "__main__":
    from waitress import create_server
    with app.app_context():
        initialize()
        first = not admin_exists()
    server = create_server(app,host=os.getenv("BIND","127.0.0.1"),port=port)
    print(f"ShopEase store  {origin}\nAdmin dashboard  {origin}/admin",flush=True)
    if first:
        print(f"First admin setup link (private, one use)\n{origin}/admin#{setup}",flush=True)
    if "--open" in sys.argv:
        webbrowser.open(origin+"/")
    server.run()

