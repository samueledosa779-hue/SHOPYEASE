const selling=location.pathname==='/vendor'
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),money=x=>'₦'+x.toLocaleString('en-NG')
const tabs=['Overview','Orders','Products','Customers','Reviews','Reports','Vendors','Returns','Activity'],departments=['Fashion','Home','Beauty','Sports','Electronics']
let data,page=0,code=location.hash.slice(1),search='',filter='',timer
if(code)history.replaceState(null,'','/admin')
async function api(op,body={}){
 const r=await fetch((selling?'/api/vendor/':'/api/admin/')+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(r.status===401&&op!=='login')location.reload()
 const v=await r.json();if(!r.ok)throw Error(v.error);return v
}
function notify(s){clearTimeout(timer);$('notice').textContent=s;timer=setTimeout(()=>$('notice').textContent='',4500)}
function fail(e){if($('problem'))$('problem').textContent=e.message;else notify(e.message)}
async function init(){
 const v=await api('status')
 if(selling){
  document.title='ShopEase | Vendor dashboard'
  document.querySelector('header .logo').href='/vendor'
  if(!v.name)return vendorLogin()
 }
 if(v.name){$('exit').hidden=false;return refresh()}
 $('screen').innerHTML=`<section class="login"><div class="preview"></div><form onsubmit="sign(event,${v.setup})"><small>STORE MANAGEMENT</small><h1>${v.setup?'Create your admin account':'Welcome back'}</h1>${v.setup?'<label>Setup code<input type="password" id="code" required></label><small>Use the private setup link printed by the server.</small><label>Name<input id="name" required maxlength="45"></label>':''}<label>Email<input type="email" id="email" required autocomplete="username"></label><label>Password<input id="pw" type="password" minlength="8" required autocomplete="${v.setup?'new-password':'current-password'}"></label><p id="problem"></p><button class="primary">${v.setup?'Create administrator':'Sign in'}</button></form></section>`
 if(v.setup)$('code').value=code
}
async function sign(e,first){e.preventDefault();try{await api(first?'register':'login',{email:$('email').value,password:$('pw').value,setup:$('code')?.value,name:$('name')?.value});location.reload()}catch(err){fail(err)}}
async function logout(){await api('logout');location.reload()}
async function refresh(){data=await api('dashboard');draw()}
function go(n,f=''){page=n;search='';filter=f;draw();window.scrollTo(0,0)}
const badge=(s,w)=>'<span class="tag '+(w?'warn':'')+'">'+esc(s)+'</span>'
const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(rows.length?'':'<p class="muted">No matching records yet.</p>')
const valid=o=>!['Cancelled','Failed','Awaiting payment'].includes(o.status)
const orderTable=orders=>table(['Order','Customer','Total','Payment','Status',''],orders.map(o=>['#'+o.id.slice(-7)+'<small>'+o.date+'</small>',esc(o.customer)+(o.delivery==='Express'?'<small>Express</small>':''),money(o.amount),badge(o.payment,['Due','Pending','Refund due'].includes(o.payment)),badge(o.status,o.status==='Placed'),'<button onclick="inspect('+data.orders.indexOf(o)+')">View</button>']))
function draw(){
 if(selling)return drawVendor()
 $('tabs').innerHTML=tabs.map((t,i)=>'<button class="'+(page===i?'on':'')+'" onclick="go('+i+')">'+t+'</button>').join('')
 const {products,orders,customers,reviews}=data,low=products.filter(p=>p.active&&p.stock<=5),open=orders.filter(o=>valid(o)&&o.status!=='Delivered'),sales=orders.filter(o=>['Paid','Collected'].includes(o.payment))
 const sum=a=>a.reduce((n,o)=>n+o.amount,0)
 if(!page){
 const days=Array.from({length:7},(_,i)=>{let d=new Date(Date.now()-(6-i)*86400000);return {name:d.toLocaleDateString('en',{weekday:'short'}),value:sum(orders.filter(o=>valid(o)&&new Date(o.created).toDateString()===d.toDateString()))}})
 const peak=Math.max(1,...days.map(d=>d.value))
 $('screen').innerHTML=`<section class="hero"><small>SHOP EASE &nbsp; / &nbsp; OVERVIEW</small><h1>Store overview</h1><p>${open.length} open orders · ${low.length} low-stock products</p><div class="actions"><button class="primary" onclick="go(1)">Review orders</button><button onclick="product()">+ Add product</button></div></section>
 <div class="tiles">${[['Collected revenue',money(sum(sales))],['Orders',orders.length],['Active products',products.filter(p=>p.active).length],['Customers',customers.length]].map(([k,v])=>'<div class="tile"><small>'+k+'</small><strong>'+v+'</strong></div>').join('')}</div>
 <div class="split"><section><h2>Order value</h2><small>Last 7 days · Includes test and unpaid orders</small><div class="chart">${days.map(d=>'<div title="'+money(d.value)+'"><small>'+Intl.NumberFormat('en',{notation:'compact'}).format(d.value)+'</small><i style="height:'+Math.max(3,124*d.value/peak)+'px"></i><small>'+d.name+'</small></div>').join('')}</div></section><section><div class="row"><h2>Restock soon</h2><button onclick="go(2,'Low stock')">View all</button></div>${low.length?low.slice(0,4).map(p=>'<div class="row mini"><button onclick="product('+p.id+')">'+esc(p.name)+'</button>'+badge(p.stock+' left',true)+'</div>').join(''):'<p>All active products have more than 5 units.</p>'}<small>Today’s deal · ${esc(products[data.deal].name)}</small></section></div>
 <section><div class="row"><h2>Latest orders</h2><button onclick="go(1)">View all</button></div>${orderTable(orders.slice(0,6))}</section>`
 }else{
 const choices=page===1?['Placed','Packed','In transit','Delivered','Awaiting payment','Cancelled','Failed']:page===2?['Low stock','Archived',...departments]:page===5?['Open','In review','Resolved']:page===6?['Pending','Approved','Suspended']:page===7?['Requested','Approved','Declined','Received','Refunded']:[]
 $('screen').innerHTML='<div class="row"><h1>'+tabs[page]+'</h1>'+(page===2?'<button class="primary" onclick="product()">+ Add product</button>':'')+'</div><section><div class="row"><input id="find" type="search" placeholder="Search '+tabs[page].toLowerCase()+'" oninput="search=this.value;list()">'+(choices.length?'<select aria-label="Filter" onchange="filter=this.value;list()"><option value="">All</option>'+choices.map(c=>'<option '+(filter===c?'selected':'')+'>'+c+'</option>').join('')+'</select>':'')+'</div><div id="list"></div></section>'
 $('find').value=search;list()
 }
 $('screen').innerHTML+='<div class="row"><small>Paystack '+(data.gateway||'off')+' · Updated '+new Date().toLocaleTimeString()+'</small><button onclick="refresh().catch(fail)">Refresh data</button></div>'
}
function list(){
 const {products,orders,customers,reviews}=data,match=x=>JSON.stringify(x).toLowerCase().includes(search.toLowerCase())
 if(page===1)$('list').innerHTML=orderTable(orders.filter(o=>match(o)&&(!filter||o.status===filter)))
 if(page===2)$('list').innerHTML=table(['Product','Department','Price','Stock','Visibility',''],products.filter(p=>match(p)&&(!filter||p.department===filter||filter==='Low stock'&&p.stock<=5&&p.active||filter==='Archived'&&!p.active)).map(p=>['<b>'+esc(p.name)+'</b><small>'+esc(p.seller||'ShopEase')+' · '+esc(p.description)+'</small>',p.department,money(p.price),badge(p.stock,p.stock<=5),p.active?'Listed':'Archived','<button onclick="product('+p.id+')">Edit</button>']))
 if(page===3)$('list').innerHTML=table(['Name','Email','Joined','Orders','Order value'],customers.filter(match).map(c=>{const a=orders.filter(o=>o.uid===c.id&&valid(o));return [esc(c.name),esc(c.email),new Date(c.created).toLocaleDateString('en-GB'),a.length,money(a.reduce((n,o)=>n+o.amount,0))]}))
 if(page===7)$('list').innerHTML=table(['Return','Order','Item','Refund','Status',''],data.returns.filter(r=>match(r)&&(!filter||r.status===filter)).map(r=>[
  '#'+r.id+'<small>'+new Date(r.created).toLocaleDateString('en-GB')+'</small>',esc(r.oid.slice(-7)),esc(r.item),money(r.amount),badge(r.status,r.status==='Requested'),'<button onclick="inspectReturn('+r.id+')">Review</button>']))
 if(page===8)$('list').innerHTML='<small>Latest 500 events</small>'+table(['When','Account','Role','Activity','Reference'],data.activity.filter(match).map(r=>[
  new Date(r.created).toLocaleString('en-GB'),esc(r.name)+' #'+r.actor,esc(r.role),esc(r.action),esc(r.subject)]))
 if(page===6)$('list').innerHTML=table(['Store','Contact','Products','Status',''],data.vendors.filter(v=>match(v)&&(!filter||v.status===filter)).map(v=>[
  '<b>'+esc(v.name)+'</b><small>'+esc(v.description)+'</small>',esc(v.email),v.listings,badge(v.status,v.status!=='Approved')+(v.verified?badge('✓ Verified',false):''),
  '<button onclick="reviewVendor('+v.uid+')">Review store</button>']))
 if(page===5)$('list').innerHTML=table(['Report','Item','Customer','Reason','Status',''],data.reports.filter(r=>match(r)&&(!filter||r.status===filter)).map(r=>[
  '#'+r.id+'<small>'+new Date(r.created).toLocaleDateString('en-GB')+'</small>',esc(r.item),esc(r.name),esc(r.reason),esc(r.status),
  '<button onclick="inspectReport('+r.id+')">View report</button>']))
 if(page===4)$('list').innerHTML=table(['Customer','Product','Rating','Review',''],reviews.filter(match).map(r=>[esc(r.name),esc(products[r.pid].name),r.stars+'/5',esc(r.body),'<button onclick="removeReview('+r.id+')">Remove</button>']))
}
function inspectReport(id){
 const r=data.reports.find(x=>x.id===id)
 dialog('Report #'+id,`<h3>${esc(r.item)}</h3>
 <p>${esc(r.oid||'Product listing')}</p><p>${esc(r.name)} · ${esc(r.email)}</p>
 <strong>${esc(r.reason)}</strong><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(r.body)}</p>
 <label for="reportStatus">Status</label>
 <select id="reportStatus">${['Open','In review','Resolved'].map(x=>'<option '+(x===r.status?'selected':'')+'>'+x+'</option>').join('')}</select>
 <button class="primary" id="saveReport">Save status</button>`)
 $('saveReport').onclick=()=>change('report-status',{id,status:$('reportStatus').value})
}
function dialog(title,body){
 $('edit').innerHTML='<div class="row"><h2>'+title+'</h2><button aria-label="Close" onclick="document.getElementById(\'edit\').close()">✕</button></div>'+body+'<p id="problem"></p>'
 if(!$('edit').open)$('edit').showModal()
}
async function change(op,b){try{await api(op,b);$('edit').close();await refresh();notify('Changes saved')}catch(e){fail(e)}}
function removeReview(id){if(confirm('Remove this customer review?'))change('moderate',{id})}
function inspect(i){
 const o=data.orders[i],next=({Placed:'Packed',Packed:'In transit','In transit':'Delivered'})[o.status]
 dialog('Order #'+o.id.slice(-7),`${o.payment==='Refund due'?'<p><b>Manual refund required.</b> Check the payment provider before refunding.</p>':''}<p>${badge(o.status)} ${badge(o.payment)}</p><b>${esc(o.customer)}</b><p>${esc(o.address)}, ${esc(o.state)}</p><small>${esc(data.customers.find(c=>c.id===o.uid)?.email)} · ${o.date}</small>
 ${o.lines.map(l=>'<div class="row mini"><div>'+esc(l.name)+' × '+l.n+'<small>'+esc(l.variant)+'</small></div>'+money(l.price*l.n)+'</div>').join('')}
 <p>${esc(o.delivery||'Standard')} delivery · ${money(o.shipping)} · Discount ${money(o.saving)}</p><h2>${money(o.amount)}</h2>
 ${next?'<button class="primary" onclick="advance('+i+')">'+(next==='Delivered'&&o.payment==='Due'?'Confirm cash collected and delivered':'Mark as '+next)+'</button>':''}
 ${o.payment==='Due'&&['Placed','Packed'].includes(o.status)?'<button onclick="advance('+i+',true)">Cancel and restock</button>':''}
 ${o.status==='Awaiting payment'?'<button onclick="change(\'verify\',{id:data.orders['+i+'].id})">Check Paystack</button>':''}`)
}
function advance(i,cancel=false){
 const o=data.orders[i],to=cancel?'Cancelled':({Placed:'Packed',Packed:'In transit','In transit':'Delivered'})[o.status]
 if(confirm('Confirm this order as '+to+'?'))change('advance',{id:o.id,from:o.status,to})
}
function product(id=null){
 const p=data.products.find(p=>p.id===id)||{name:'',description:'',department:'Fashion',stock:1,price:'',active:1}
 dialog(id===null?'New product':'Edit product',`<form onsubmit="submitProduct(event,${id})"><label>Name<input name="title" maxlength="60" value="${esc(p.name)}" required></label><label>Description<input name="desc" maxlength="140" value="${esc(p.description)}" required></label>
 <label>Department<select name="dept">${departments.map(d=>'<option '+(p.department===d?'selected':'')+'>'+d+'</option>').join('')}</select></label>
 <div class="pair"><label>Base price (₦)<input name="price" type="number" min="1" max="100000000" value="${p.price}" required></label><label>Stock<input type="number" name="stock" min="0" max="99999" value="${p.stock}" required></label></div>
 <label>Product photo · up to 1 MB<input type="file" accept="image/png,image/jpeg,image/webp" name="picture" ${id===null?'required':''}></label><label>Extra photos · up to 4 more<input type="file" name="extras" multiple accept="image/png,image/jpeg,image/webp"></label>
 <small>1 MB per photo. New selections replace the extra photos.</small>
 ${p.extras?`<div>${Array.from({length:p.extras},(_,i)=>`<img src="/gallery/${id}/${i+1}" width="48" height="48" style="object-fit:contain" alt="Extra ${i+1}">`).join('')}</div><label><input type="checkbox" name="clearExtras"> Remove extra photos</label>`:''}
 <label>Visibility<select name="visibility"><option>Listed</option><option ${p.active?'':'selected'}>Archived</option></select></label>
 <button class="primary">Save product</button></form>`)
}
async function submitProduct(e,id){
 e.preventDefault()
 const f=e.target.elements,files=Array.from(f.extras.files)
 if(files.length>4)return fail(Error('Choose no more than 4 extra images.'))
 e.target.querySelector('button').disabled=true
 try{
 const image=await shopImage(f.picture.files[0])
 const extras=files.length?await Promise.all(files.map(shopImage)):f.clearExtras?.checked?[]:undefined
 await change('product',{id,revision:data.products.find(p=>p.id===id)?.revision,name:f.title.value,description:f.desc.value,department:f.dept.value,price:Number(f.price.value),stock:Number(f.stock.value),active:!f.visibility.selectedIndex,image,extras})
 }catch(err){fail(err)}
 e.target.querySelector('button').disabled=false
}
function reviewVendor(uid){
 const v=data.vendors.find(x=>x.uid===uid)
 const status=v.status==='Approved'?'Suspended':'Approved'
 dialog('Review store',`<h3>${esc(v.name)}</h3><p>${esc(v.description)}</p>
 <p>${esc(v.email)}</p><p>${v.listings} products · ${esc(v.status)}</p>
 <p>${status==='Approved'?'The vendor can publish products and any listed items will be visible.':'Products will be hidden and the vendor cannot publish or edit listings.'}</p>
 ${v.status==='Approved'?`<p>Verification is a public badge. Confirm the business details before granting it.</p><button id="verifyStore">${v.verified?'Remove verification':'Verify store'}</button>`:''}
 <button class="primary" id="decision">${status==='Approved'?'Approve store':'Suspend store'}</button>`)
 if($('verifyStore'))$('verifyStore').onclick=()=>{
  if(confirm((v.verified?'Remove verification for ':'Show the verified seller badge for ')+v.name+'?'))
   change('verify-store',{uid,name:v.name,verified:!v.verified})
 }
 $('decision').onclick=()=>change('vendor-status',{uid,status,previous:v.status})
}

function vendorLogin(register=false){
 $('screen').innerHTML=`<section class="login"><div class="preview"></div><form id="sellerForm">
 <small>SELL ON SHOPEASE</small><h1>${register?'Open your store':'Vendor sign in'}</h1>
 ${register?`<p>Use a separate email for your store. An administrator will review your application.</p>
 <label>Store name<input name="store" required maxlength="45"></label>
 <label>Public store description<input name="bio" required maxlength="240" placeholder="What do you sell?"></label>`:''}
 <label>Email<input name="email" type="email" required autocomplete="username"></label>
 <label>Password<input name="password" type="password" required minlength="8" maxlength="160" autocomplete="${register?'new-password':'current-password'}"></label>
 <p id="problem" role="alert"></p><button class="primary">${register?'Submit application':'Sign in'}</button>
 <button type="button" onclick="vendorLogin(${!register})">${register?'Already registered? Sign in':'Apply to sell'}</button>
 </form></section>`
 $('sellerForm').onsubmit=async e=>{
  e.preventDefault()
  const f=e.target.elements,submit=e.target.querySelector('button')
  submit.disabled=true
  try{
   await api(register?'register':'login',{name:f.store?.value,description:f.bio?.value,email:f.email.value,password:f.password.value})
   location.reload()
  }catch(err){submit.disabled=false;fail(err)}
 }
}

let salesDays=7
function vendorInsights(paid,days,clock=Date.now()){
 // Use Nigerian business days regardless of the device time zone.
 const day=86400000,offset=3600000,today=Math.floor((clock+offset)/day)
 const bins=Array.from({length:days},(_,i)=>({date:new Date((today-days+1+i)*day).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short'}),gross:0,units:0}))
 const orders=new Set(),items=new Map()
 let gross=0,units=0
 for(const x of paid){
  const i=Math.floor((x.created+offset)/day)-today+days-1
  if(!bins[i])continue
  bins[i].gross+=x.gross;bins[i].units+=x.quantity
  gross+=x.gross;units+=x.quantity;orders.add(x.id)
  const row=items.get(x.pid)||{name:x.item,units:0,gross:0}
  row.units+=x.quantity;row.gross+=x.gross;items.set(x.pid,row)
 }
 return {bins,orders:orders.size,gross,units,top:[...items.values()].sort((a,b)=>b.gross-a.gross).slice(0,5)}
}
function analytics(paid){
 const a=vendorInsights(paid,salesDays),peak=Math.max(1,...a.bins.map(x=>x.gross))
 const bars=a.bins.map((x,i)=>{
  const tip=x.date+' · '+money(x.gross)+' · '+x.units+' units'
  return `<button title="${tip}" aria-label="${tip}" onclick="inspectDay(this)" onfocus="inspectDay(this)" onmouseenter="inspectDay(this)" style="padding:0;height:100%;min-width:0;flex:1;display:flex;align-items:end;background:transparent"><span style="width:100%;background:${x.gross?'#118062':'#dfeae5'};border-radius:6px 6px 0 0;height:${Math.max(2,x.gross/peak*100)}%"></span></button>`
 }).join('')
 return `<div class="row"><div><small>Gross sales · Last ${salesDays} days</small><h2>${money(a.gross)}</h2><small>${a.orders} orders · ${a.units} units sold</small></div>
 <select aria-label="Sales period" style="width:auto" onchange="salesDays=Number(this.value);drawVendor()">${[7,14,30].map(n=>`<option value="${n}" ${salesDays===n?'selected':''}>Last ${n} days</option>`).join('')}</select></div>
 <p id="dayReadout" aria-live="polite" style="margin-top:20px">${a.orders?'Choose a bar for daily sales':'No paid sales in this period'}</p>
 <div style="display:flex;align-items:end;height:165px;gap:clamp(2px,0.6vw,10px);background:repeating-linear-gradient(to top,#dfeae5 0 1px,transparent 1px 25%)">${bars}</div>
 <div class="row" style="margin:8px 0 24px"><small>${a.bins[0].date}</small><small>Order dates · Lagos time</small><small>${a.bins.at(-1).date}</small></div>
 <h3>Top products by sales</h3>${table(['Product','Units','Gross sales'],a.top.map(x=>[esc(x.name),x.units,money(x.gross)]))}
 <small>Gross sales exclude delivery and are shown before order discounts and refunds.</small>`
}
function inspectDay(button){$('dayReadout').textContent=button.title}
function stockAlerts(items){
 return items.filter(p=>p.active&&p.stock<=5).sort((a,b)=>a.stock-b.stock||a.id-b.id)
}
let checkingInventory=false
async function checkInventory(){
 if(checkingInventory||document.hidden||!data||data.vendor?.status!=='Approved'||$('edit').open)return
 checkingInventory=true
 const prior=data
 try{
  const {items}=await api('stock')
  if(data!==prior||$('edit').open)return
  if(items.length===prior.products.length&&items.every((x,i)=>x.id===prior.products[i].id&&x.revision===prior.products[i].revision))return
  const latest=await api('dashboard')
  if(data!==prior||$('edit').open)return
  const old=new Map(prior.products.map(p=>[p.id,p.stock]))
  const alerts=stockAlerts(latest.products||[]).filter(p=>!old.has(p.id)||old.get(p.id)>p.stock)
  data=latest;drawVendor()
  if(alerts.length)notify(alerts.length===1?alerts[0].name+' · '+(alerts[0].stock?alerts[0].stock+' left':'Sold out'):alerts.length+' items need restocking')
 }catch{notify('Could not update inventory. Refresh your dashboard.')}
 finally{checkingInventory=false}
}
if(selling){
 setInterval(checkInventory,30000)
 document.addEventListener('visibilitychange',checkInventory)
}

function drawVendor(){
 const {vendor:v,products,sales,issues}=data
 const reload='<button onclick="refresh().catch(fail)">Refresh dashboard</button>'
 $('tabs').innerHTML=''
 $('screen').innerHTML=`<section class="hero"><small>VENDOR DASHBOARD · ${esc(v.status)}</small>
 <h1>${esc(v.name)} ${v.verified?badge("✓ Verified seller",false):""}</h1><p>${esc(v.description)}</p>
 ${v.status==='Approved'?'<button onclick="product()">+ Add product</button><button onclick="customizeStore()">Edit storefront</button><button onclick="openMessages()">Messages</button>':''}</section>`
 if(v.status!=='Approved'){
  $('screen').innerHTML+='<section><h2>'+(v.status==='Pending'?'Application received':'Store suspended')+'</h2><p>'+
   (v.status==='Pending'?'Once an admin approves your store, you can add your first product.':'Your listings are hidden. Contact ShopEase for a review.')+'</p>'+reload+'</section>'
  return
 }
 const low=stockAlerts(products),empty=low.filter(p=>p.stock===0).length
 $('tabs').innerHTML=['Products','Orders','Complaints','Analytics','Restock ('+low.length+')'].map((label,i)=>`<button class="${page===i?'on':''}" onclick="go(${i})">${label}</button>`).join('')
 const paid=sales.filter(x=>valid(x)&&['Paid','Collected'].includes(x.payment))
 if(low.length&&page!==4)$('screen').innerHTML+=`<section role="status" class="row" style="background:#fff5de;border-color:#efce87;padding:16px"><div><b>Inventory alert</b><small>${empty} sold out · ${low.length-empty} low stock (1–5 left)</small></div><button onclick="go(4)">Review stock →</button></section>`
 const metrics=[['Listed products',products.filter(p=>p.active).length],['Open orders',new Set(sales.filter(x=>valid(x)&&x.status!=='Delivered').map(x=>x.id)).size],['Units sold',paid.reduce((n,x)=>n+x.quantity,0)],['Gross sales',money(paid.reduce((n,x)=>n+x.gross,0))]]
 $('screen').innerHTML+='<div class="tiles">'+metrics.map(([title,value])=>`<div class="tile"><small>${title}</small><strong>${value}</strong></div>`).join('')+'</div>'
 let content
 if(page===3)content=analytics(paid)
 if(page===4)content=low.length?table(['Product','Status','Stock',''],low.map(p=>[
  '<b>'+esc(p.name)+'</b>',badge(p.stock?'Low stock':'Sold out',true),p.stock,
  '<button class="primary" onclick="product('+p.id+')">Restock</button>'])):'<p>All listed items have more than 5 units in stock.</p>'
 if(page===0)content=table(['Product','Price','Stock','Visibility',''],products.map(p=>[
  `<img width="48" height="48" style="object-fit:contain;vertical-align:middle" src="/photo/${p.id}?v=${p.revision}" alt=""> <b>${esc(p.name)}</b>`,
  money(p.price),badge(p.stock,p.stock<=5),p.active?'Listed':'Archived',`<button onclick="product(${p.id})">Edit</button>`]))
 if(page===1)content=table(['Order','Product','Quantity','Subtotal','Payment','Status'],sales.map(x=>[
  '#'+esc(x.id.slice(-7))+'<small>'+new Date(x.created).toLocaleDateString('en-GB')+'</small>',esc(x.item)+'<small>'+esc(x.variant)+'</small>',x.quantity,money(x.gross),esc(x.payment),badge(x.status,x.status!=='Delivered')]))
 if(page===2)content=table(['Date','Item','Reason','Status'],issues.map(x=>[new Date(x.created).toLocaleDateString('en-GB'),esc(x.item),esc(x.reason),esc(x.status)]))
 $('screen').innerHTML+=`<section><div class="row"><h2>${['Your products','Order items','Item complaints','Sales analytics','Restock inventory'][page]}</h2>${reload}</div>${content}</section>
 <small>Gross sales include paid and collected items before order discounts, excluding delivery. ShopEase manages shipping and complaint resolution.</small>`
}
function customizeStore(){
 const v=data.vendor
 dialog('Your storefront',`<form id="customize"><label>Store name<input name="store" maxlength="45" value="${esc(v.name)}" required></label>
 ${v.verified?'<small>Changing your store name removes verification until an admin reviews it again.</small>':''}
 <label>Public description<input name="bio" maxlength="240" value="${esc(v.description)}" required></label>
 <label>Logo<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"></label>
 <label>Banner<input name="banner" type="file" accept="image/png,image/jpeg,image/webp"></label>
 <small>Use up to 1 MB per image. Leave blank to keep the current artwork.</small><button class="primary">Save storefront</button></form>`)
 $('customize').onsubmit=async e=>{
  e.preventDefault()
  const f=e.target.elements,btn=e.target.querySelector('button')
  btn.disabled=true
  try{await change('storefront',{name:f.store.value,description:f.bio.value,logo:await shopImage(f.logo.files[0]),banner:await shopImage(f.banner.files[0])})}
  catch(err){fail(err)}finally{btn.disabled=false}
 }
}
async function inspectReturn(id){
 const r=data.returns.find(x=>x.id===id),order=data.orders.find(o=>o.id===r.oid)
 const next={Requested:['Approved','Declined'],Approved:['Received'],Received:['Refunded']}[r.status]||[]
 dialog('Return #'+id,`<h3>${esc(r.item)}</h3><p>${esc(r.oid)} · ${esc(order?.customer)} · ${esc(order?.payment)}</p>
 <p>${esc(r.reason)}</p><div id="returnProof"></div><h3>${money(r.amount)} · ${esc(r.status)}</h3><p>${esc(r.note)}</p>
 ${next.length?`<form id="decisionForm"><label>Next status<select name="status">${next.map(x=>'<option>'+x+'</option>').join('')}</select></label>
 <label>Message to customer<input name="note" required maxlength="300" placeholder="Next steps or refund confirmation"></label>
 ${r.status==='Received'?'<label><input name="paid" type="checkbox" required> I verified the refund was processed externally. This button does not transfer money.</label>':''}
 <button class="primary">Save decision</button></form>`:''}`)
 if(next.length)$('decisionForm').onsubmit=e=>{
  e.preventDefault()
  const f=e.target.elements
  change('return-status',{id,status:f.status.value,note:f.note.value,confirmed:!!f.paid?.checked})
 }
 const area=$('returnProof')
 if(r.photo)try{
  const result=await api('return-photo',{id})
  const img=document.createElement('img')
  img.src=result.photo;img.alt='Return evidence';img.style='max-width:100%;max-height:260px';area.append(img)
 }catch(err){area.textContent=err.message}
}

init().catch(fail)
