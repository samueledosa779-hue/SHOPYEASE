'use strict'
const {DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {products,departments,regions}=require('./seed.json'),{rotation,fees}=require('./catalog.json')
const port=Number(process.env.PORT||8175)
const codespace=process.env.CODESPACES==='true'&&process.env.CODESPACE_NAME&&!process.env.PUBLIC_ORIGIN
const forwarded=codespace&&process.env.CODESPACE_NAME+'-'+port+'.'+(process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN||'app.github.dev')
const origin=process.env.PUBLIC_ORIGIN||(forwarded?'https://'+forwarded:'http://127.0.0.1:'+port)
const dir=process.env.SHOP_DATA||path.join(__dirname,'data')
fs.mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(path.join(dir,'shop.db'))
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,pass TEXT,role TEXT,profile TEXT DEFAULT '{}',created INTEGER);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,uid INTEGER REFERENCES users,expires INTEGER);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT,description TEXT,department TEXT,price INTEGER,stock INTEGER,active INTEGER DEFAULT 1,image TEXT DEFAULT '',revision INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,uid INTEGER REFERENCES users,created INTEGER,status TEXT,payment TEXT,amount INTEGER,details TEXT,requestId TEXT,UNIQUE(uid,requestId));
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY,uid INTEGER REFERENCES users,pid INTEGER REFERENCES products,stars INTEGER,body TEXT,created INTEGER,UNIQUE(uid,pid));`)
const get=(s,...a)=>db.prepare(s).get(...a),all=(s,...a)=>db.prepare(s).all(...a),run=(s,...a)=>db.prepare(s).run(...a)
function tx(fn){db.exec('BEGIN IMMEDIATE');try{let v=fn();db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}}
tx(()=>{for(const p of products)run('INSERT OR IGNORE INTO products(id,name,description,department,price,stock) VALUES(?,?,?,?,?,?)',p.i,p.name,p.desc,p.type,p.price,8+p.i*7%17)})
const token=()=>crypto.randomBytes(32).toString('hex'),hash=t=>crypto.createHash('sha256').update(t).digest('hex')
const derive=(p,s)=>new Promise((ok,no)=>crypto.scrypt(p,s,64,{N:32768,r:8,p:3,maxmem:67108864},(e,k)=>e?no(e):ok(k)))
const setup=token(),adminExists=()=>!!get("SELECT 1 FROM users WHERE role='admin'")
const key=process.env.PAYSTACK_SECRET_KEY||'',gateway=key.startsWith('sk_test_')?'test':key.startsWith('sk_live_')&&process.env.ENABLE_LIVE==='YES'&&origin.startsWith('https://')?'live':''
const check=(ok,msg='Invalid request',status=400)=>{if(!ok)throw Object.assign(new Error(msg),{status})}
function text(x,max=100){check(typeof x==='string'&&x.trim()&&x.length<=max,'Check the required fields.');return x.trim()}
const validImage=(s,n)=>typeof s==='string'&&s.length<=n&&(!s||/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(s))
const daily=()=>rotation[Math.floor((Date.now()+3600000)/86400000)%rotation.length]
function inventory(){return all('SELECT id,name,description,department,price,stock,active,revision,length(image)>0 AS photo FROM products ORDER BY id')}
function readOrders(uid){
 return all('SELECT * FROM orders '+(uid?'WHERE uid=? ':'')+'ORDER BY created DESC',...(uid?[uid]:[])).map(o=>({...JSON.parse(o.details),id:o.id,uid:o.uid,amount:o.amount,status:o.status,payment:o.payment,created:o.created,date:new Date(o.created).toLocaleDateString('en-GB')}))
}
function restore(o,status){
 if(run('UPDATE orders SET status=? WHERE id=? AND status=?',status,o.id,o.status).changes)
 for(const l of JSON.parse(o.details).lines)run('UPDATE products SET stock=stock+?,revision=revision+1 WHERE id=?',l.n,l.i)
}
function order(uid,b,online){
 return tx(()=>{
 const requestId=text(b.requestId,80)
 const prior=get('SELECT * FROM orders WHERE uid=? AND requestId=?',uid,requestId)
 if(prior){check(prior.status!=='Awaiting payment','Payment already started. Check My orders before retrying.',409);return prior}
 const bag=b.bag,region=b.region,coupon=b.coupon
 check(bag&&typeof bag==='object'&&!Array.isArray(bag)&&Object.keys(bag).length&&Object.keys(bag).length<200)
 check(Number.isInteger(region)&&fees[region]!=null&&['','EASE10','SHIPFREE'].includes(coupon))
 let cost=0,lines=[]
 for(const [k,n] of Object.entries(bag)){
 check(/^\d{1,8}(\.\d\.\d)?$/.test(k)&&Number.isInteger(n)&&n>0&&n<=999)
 let [i,s=0,c=0]=k.split('.').map(Number),p=get('SELECT * FROM products WHERE id=? AND active=1',i)
 check(p&&p.stock>=n,'Availability changed. Refresh the store and review your cart.',409)
 const opts=products[i]||{sizes:['Standard'],colors:['Original']}
 check(opts.sizes[s]&&opts.colors[c])
 let price=daily()===i?Math.round(.8*p.price):p.price
 cost+=price*n
 lines.push({i,n,name:p.name,variant:opts.sizes[s]+' / '+opts.colors[c],price})
 run('UPDATE products SET stock=stock-?,revision=revision+1 WHERE id=?',n,i)
 }
 const shipping=coupon==='SHIPFREE'?0:fees[region],saving=coupon==='EASE10'?Math.round(cost/10):0,amount=cost+shipping-saving
 check(b.amount===amount,'Price changed. Refresh and confirm the new total.',409)
 const id='SE-'+crypto.randomUUID(),details={customer:text(b.customer,65),address:text(b.address,180),region,state:regions[region],lines,cost,shipping,saving,coupon,method:online?'Paystack '+gateway:'Pay on delivery',list:lines.map(l=>l.name+' ('+l.variant+') × '+l.n).join(', ')}
 run('INSERT INTO orders VALUES(?,?,?,?,?,?,?,?)',id,uid,Date.now(),online?'Awaiting payment':'Placed',online?'Pending':'Due',amount,JSON.stringify(details),requestId)
 return get('SELECT * FROM orders WHERE id=?',id)
 })
}
async function paystack(endpoint,body){
 check(gateway,'Paystack is not configured.',503)
 const res=await fetch('https://api.paystack.co/transaction/'+endpoint,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(15000)})
 const v=await res.json();check(res.ok&&v.status,'Paystack did not accept this request.',502);return v.data
}
async function verify(o){
 check(o,'Order not found',404)
 if(o.payment==='Paid'||o.payment==='Test paid')return {id:o.id}
 check(o.status==='Awaiting payment','Payment cannot be applied.')
 const v=await paystack('verify/'+encodeURIComponent(o.id))
 if(v.reference===o.id&&['failed','abandoned'].includes(v.status)){tx(()=>{const current=get('SELECT * FROM orders WHERE id=?',o.id);if(current.status==='Awaiting payment')restore(current,'Failed')});check(false,'Payment unsuccessful. Stock released.',409)}
 check(v.reference===o.id&&v.domain===gateway&&v.currency==='NGN'&&v.amount===100*o.amount&&v.status==='success','Payment not verified. Check again from My orders.',409)
 run("UPDATE orders SET payment=?,status='Placed' WHERE id=? AND status='Awaiting payment'",gateway==='test'?'Test paid':'Paid',o.id)
 return {id:o.id}
}
const attempts=new Map()
setInterval(()=>attempts.clear(),60000).unref()
async function api(route,b,req,res){
 const admin=route.startsWith('/api/admin/'),cookie=admin?'shopAdmin':'shopUser'
 const secret=(req.headers.cookie||'').split('; ').find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||''
 const u=get('SELECT u.* FROM users u JOIN sessions s ON u.id=s.uid WHERE s.hash=? AND s.expires>? AND u.role=?',hash(secret),Date.now(),admin?'admin':'customer')
 const setCookie=t=>res.setHeader('Set-Cookie',cookie+'='+t+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+(t?43200:0)+(origin.startsWith('https:')?'; Secure':''))
 const op=route.split('/').pop()
 if(admin&&op==='status')return {setup:!adminExists(),name:u?.name}
 if(['login','register'].includes(op)){
 const email=text(b.email,160).toLowerCase(),password=text(b.password,160)
 check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&password.length>=8,'Use a valid email and at least 8 password characters.')
 const bucket=req.socket.remoteAddress+'-'+Math.floor(Date.now()/60000)
 attempts.set(bucket,(attempts.get(bucket)||0)+1);check(attempts.get(bucket)<=30,'Please wait a minute before trying again.',429)
 let row=get('SELECT * FROM users WHERE email=?',email)
 if(op==='register'){
 if(admin)check(!adminExists()&&b.setup===setup,'Invalid or expired setup code.',403)
 check(!row,'Email already registered.',409)
 const salt=token(),pass=salt+':'+(await derive(password,salt)).toString('hex')
 if(admin)check(!adminExists(),'Administrator already exists.',409)
 check(run('INSERT OR IGNORE INTO users(email,name,pass,role,created) VALUES(?,?,?,?,?)',email,text(b.name,45),pass,admin?'admin':'customer',Date.now()).changes,'Email already registered.',409)
 row=get('SELECT * FROM users WHERE email=?',email)
 }else{
 const [salt,digest]=(row?.pass||'dummy:').split(':'),computed=await derive(password,salt)
 check(row&&row.role===(admin?'admin':'customer')&&crypto.timingSafeEqual(computed,Buffer.from(digest,'hex')),'Incorrect login details.',401)
 }
 const sid=token()
 run('DELETE FROM sessions WHERE hash=? OR expires<?',hash(secret),Date.now())
 run('INSERT INTO sessions VALUES(?,?,?)',hash(sid),row.id,Date.now()+43200000);setCookie(sid);return {ok:true}
 }
 if(op==='logout'){run('DELETE FROM sessions WHERE hash=?',hash(secret));setCookie('');return {ok:true}}
 if(!admin&&op==='store')return {gateway,products:inventory(),deal:daily(),reviews:all('SELECT r.pid,r.stars,r.body AS text,u.name FROM reviews r JOIN users u ON r.uid=u.id ORDER BY r.created DESC'),user:u?{email:u.email,name:u.name,profile:JSON.parse(u.profile),orders:readOrders(u.id)}:null}
 check(u,'Sign in to continue.',401)
 if(admin){
 if(op==='dashboard')return {products:inventory(),orders:readOrders(),customers:all("SELECT id,name,email,created FROM users WHERE role='customer' ORDER BY created DESC"),reviews:all('SELECT r.*,u.name FROM reviews r JOIN users u ON r.uid=u.id ORDER BY r.created DESC'),gateway,deal:daily()}
 if(op==='product'){
 const n=text(b.name,60),d=text(b.description,140)
 check(!/[<>&"']/.test(n+d)&&departments.includes(b.department),'Use plain text without markup or quotation marks.')
 check(Number.isInteger(b.price)&&b.price>=1&&b.price<=100000000&&Number.isInteger(b.stock)&&b.stock>=0&&b.stock<=99999,'Check price and stock.')
 check(validImage(b.image,1400000),'Upload a PNG, JPG or WebP up to 1 MB.')
 if(b.id===null){
 check(b.image,'Select a product photo.')
 run('INSERT INTO products(name,description,department,price,stock,image) VALUES(?,?,?,?,?,?)',n,d,b.department,b.price,b.stock,b.image)
 }else{
 check(run("UPDATE products SET name=?,description=?,department=?,price=?,stock=?,active=?,image=coalesce(nullif(?,''),image),revision=revision+1 WHERE id=? AND revision=?",n,d,b.department,b.price,b.stock,b.active?1:0,b.image,b.id,b.revision).changes,'Inventory changed. Reload the dashboard before editing.',409)
 }
 return {ok:true}
 }
 if(op==='moderate'){run('DELETE FROM reviews WHERE id=?',b.id);return {ok:true}}
 if(op==='verify')return verify(get('SELECT * FROM orders WHERE id=?',b.id))
 if(op==='advance')return tx(()=>{
 const o=get('SELECT * FROM orders WHERE id=?',b.id)
 check(o&&o.status===b.from,'Order changed. Refresh the dashboard.',409)
 if(b.to==='Cancelled'&&['Placed','Packed'].includes(o.status)&&o.payment==='Due')restore(o,b.to)
 else{
 check(({Placed:'Packed',Packed:'In transit','In transit':'Delivered'})[o.status]===b.to&&b.to,'Invalid status change.')
 run('UPDATE orders SET status=?,payment=? WHERE id=?',b.to,b.to==='Delivered'&&o.payment==='Due'?'Collected':o.payment,o.id)
 }
 return {ok:true}
 })
 }else{
 if(op==='profile'){
 check(b.email===u.email,'Your session changed. Reload the store.',409)
 const p=b.profile
 check(p&&typeof p.avatar==='string'&&(validImage(p.avatar,410000)||p.avatar.length<10))
 check(Array.isArray(p.addresses)&&p.addresses.length<=10&&p.addresses.every(a=>typeof a.text==='string'&&a.text.length<=180&&Number.isInteger(a.region)&&regions[a.region]))
 check(typeof p.bag==='object'&&p.bag&&!Array.isArray(p.bag)&&Object.entries(p.bag).every(([k,n])=>/^\d{1,8}(\.\d\.\d)?$/.test(k)&&Number.isInteger(n)&&n>0&&n<=999))
 check([p.likes,p.recent].every(a=>Array.isArray(a)&&a.every(Number.isInteger)))
 run('UPDATE users SET name=?,profile=? WHERE id=?',text(b.name,45),JSON.stringify({addresses:p.addresses,avatar:p.avatar,likes:p.likes,recent:p.recent,bag:p.bag}),u.id);return {ok:true}
 }
 if(op==='review'){
 check(get('SELECT id FROM products WHERE id=?',b.pid)&&Number.isInteger(b.stars)&&b.stars>=1&&b.stars<=5)
 run('INSERT INTO reviews(uid,pid,stars,body,created) VALUES(?,?,?,?,?) ON CONFLICT(uid,pid) DO UPDATE SET stars=excluded.stars,body=excluded.body,created=excluded.created',u.id,b.pid,b.stars,text(b.text,300),Date.now());return {ok:true}
 }
 if(op==='order'){
 check(!b.online||gateway,'Gateway unavailable')
 const o=order(u.id,b,!!b.online)
 if(o.status!=='Awaiting payment')return {id:o.id}
 try{
 const p=await paystack('initialize',{reference:o.id,email:u.email,amount:o.amount*100,currency:'NGN',callback_url:origin+'/'})
 check(p.reference===o.id&&new URL(p.authorization_url).origin==='https://checkout.paystack.com','Invalid payment response')
 return {url:p.authorization_url}
 }catch(e){if(e.status===502)tx(()=>{const x=get('SELECT * FROM orders WHERE id=?',o.id);if(x.status==='Awaiting payment')restore(x,'Failed')});throw e}
 }
 if(op==='verify')return verify(get('SELECT * FROM orders WHERE uid=? AND id=?',u.id,b.id))
 }
 check(false,'Not found',404)
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','same-origin')
 const reply=obj=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(obj))}
 try{
 const host=req.headers.host
 const localForward=codespace&&(host==='localhost:'+port||host==='127.0.0.1:'+port)
 check(host===new URL(origin).host||localForward,'Unknown host',403)
 const p=new URL(req.url,origin).pathname
 if(p.startsWith('/api/')){
 // Codespaces can rewrite Origin to the local tunnel endpoint. The browser
 // sets Sec-Fetch-Site before forwarding and page scripts cannot set it.
 const site=req.headers['sec-fetch-site']
 const sameOrigin=req.headers.origin===origin||(codespace&&site==='same-origin')
 check(req.method==='POST'&&sameOrigin&&(!site||site==='same-origin')&&req.headers['content-type']==='application/json','Origin rejected',403)
 let chunks=[],size=0
 for await(const c of req){size+=c.length;check(size<1600000,'Upload too large',413);chunks.push(c)}
 let data;try{data=JSON.parse(Buffer.concat(chunks))}catch{check(false)}
 return reply(await api(p,data,req,res))
 }
 if(/^\/photo\/\d+$/.test(p)){
 const img=get('SELECT image FROM products WHERE id=?',Number(p.slice(7)))?.image
 check(img,'Missing image',404);res.setHeader('Content-Type',img.slice(5,img.indexOf(';')));res.setHeader('Cache-Control','public,max-age=3600');return res.end(Buffer.from(img.split(',')[1],'base64'))
 }
 const file=p==='/'?'index.html':p==='/admin'?'admin.html':p.slice(1)
 check(/^(index\.html|admin\.html|shop\.js|admin\.js|admin\.css|[a-zA-Z]+\.png)$/.test(file),'Not found',404)
 const local=path.join(__dirname,'source',file)
 check(fs.existsSync(local),'Not found',404)
 res.setHeader('Content-Type',({html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',png:'image/png'})[file.split('.').pop()])
 if(file.endsWith('.png'))res.setHeader('Cache-Control','public,max-age=86400')
 fs.createReadStream(local).pipe(res)
 }catch(e){if(!e.status)console.error(e.message);res.statusCode=e.status||500;reply({error:e.status?e.message:'Unable to complete the request.'})}
})
if(require.main===module)server.listen(port,process.env.BIND||'127.0.0.1',()=>{
 console.log('ShopEase store  '+origin+'\nAdmin dashboard  '+origin+'/admin')
 if(!adminExists())console.log('First admin setup link (private, one use)\n'+origin+'/admin#'+setup)
 if(process.argv.includes('--open')&&process.platform==='win32'&&!process.env.PUBLIC_ORIGIN)require('node:child_process').spawn('explorer.exe',[origin+'/admin'+(adminExists()?'':'#'+setup)],{windowsHide:true})
})
module.exports={server,db,setup,origin}

