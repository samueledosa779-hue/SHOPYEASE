const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),money=x=>'₦'+x.toLocaleString('en-NG')
const tabs=['Overview','Orders','Products','Customers','Reviews','Reports'],departments=['Fashion','Home','Beauty','Sports','Electronics']
let data,page=0,code=location.hash.slice(1),search='',filter='',timer
if(code)history.replaceState(null,'','/admin')
async function api(op,body={}){
 const r=await fetch('/api/admin/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(r.status===401&&op!=='login')location.reload()
 const v=await r.json();if(!r.ok)throw Error(v.error);return v
}
function notify(s){clearTimeout(timer);$('notice').textContent=s;timer=setTimeout(()=>$('notice').textContent='',4500)}
function fail(e){if($('problem'))$('problem').textContent=e.message;else notify(e.message)}
async function init(){
 const v=await api('status')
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
const orderTable=orders=>table(['Order','Customer','Total','Payment','Status',''],orders.map(o=>['#'+o.id.slice(-7)+'<small>'+o.date+'</small>',esc(o.customer),money(o.amount),badge(o.payment,o.payment==='Due'||o.payment==='Pending'),badge(o.status,o.status==='Placed'),'<button onclick="inspect('+data.orders.indexOf(o)+')">View</button>']))
function draw(){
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
 const choices=page===1?['Placed','Packed','In transit','Delivered','Awaiting payment','Cancelled','Failed']:page===2?['Low stock','Archived',...departments]:page===5?['Open','In review','Resolved']:[]
 $('screen').innerHTML='<div class="row"><h1>'+tabs[page]+'</h1>'+(page===2?'<button class="primary" onclick="product()">+ Add product</button>':'')+'</div><section><div class="row"><input id="find" type="search" placeholder="Search '+tabs[page].toLowerCase()+'" oninput="search=this.value;list()">'+(choices.length?'<select aria-label="Filter" onchange="filter=this.value;list()"><option value="">All</option>'+choices.map(c=>'<option '+(filter===c?'selected':'')+'>'+c+'</option>').join('')+'</select>':'')+'</div><div id="list"></div></section>'
 $('find').value=search;list()
 }
 $('screen').innerHTML+='<div class="row"><small>Paystack '+(data.gateway||'off')+' · Updated '+new Date().toLocaleTimeString()+'</small><button onclick="refresh().catch(fail)">Refresh data</button></div>'
}
function list(){
 const {products,orders,customers,reviews}=data,match=x=>JSON.stringify(x).toLowerCase().includes(search.toLowerCase())
 if(page===1)$('list').innerHTML=orderTable(orders.filter(o=>match(o)&&(!filter||o.status===filter)))
 if(page===2)$('list').innerHTML=table(['Product','Department','Price','Stock','Visibility',''],products.filter(p=>match(p)&&(!filter||p.department===filter||filter==='Low stock'&&p.stock<=5&&p.active||filter==='Archived'&&!p.active)).map(p=>['<b>'+esc(p.name)+'</b><small>'+esc(p.description)+'</small>',p.department,money(p.price),badge(p.stock,p.stock<=5),p.active?'Listed':'Archived','<button onclick="product('+p.id+')">Edit</button>']))
 if(page===3)$('list').innerHTML=table(['Name','Email','Joined','Orders','Order value'],customers.filter(match).map(c=>{const a=orders.filter(o=>o.uid===c.id&&valid(o));return [esc(c.name),esc(c.email),new Date(c.created).toLocaleDateString('en-GB'),a.length,money(a.reduce((n,o)=>n+o.amount,0))]}))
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
 $('edit').showModal()
}
async function change(op,b){try{await api(op,b);$('edit').close();await refresh();notify('Changes saved')}catch(e){fail(e)}}
function removeReview(id){if(confirm('Remove this customer review?'))change('moderate',{id})}
function inspect(i){
 const o=data.orders[i],next=({Placed:'Packed',Packed:'In transit','In transit':'Delivered'})[o.status]
 dialog('Order #'+o.id.slice(-7),`<p>${badge(o.status)} ${badge(o.payment)}</p><b>${esc(o.customer)}</b><p>${esc(o.address)}, ${esc(o.state)}</p><small>${esc(data.customers.find(c=>c.id===o.uid)?.email)} · ${o.date}</small>
 ${o.lines.map(l=>'<div class="row mini"><div>'+esc(l.name)+' × '+l.n+'<small>'+esc(l.variant)+'</small></div>'+money(l.price*l.n)+'</div>').join('')}
 <p>Shipping ${money(o.shipping)} · Discount ${money(o.saving)}</p><h2>${money(o.amount)}</h2>
 ${next?'<button class="primary" onclick="advance('+i+')">'+(next==='Delivered'&&o.payment==='Due'?'Confirm cash collected and delivered':'Mark as '+next)+'</button>':''}
 ${o.payment==='Due'&&['Placed','Packed'].includes(o.status)?'<button onclick="advance('+i+',true)">Cancel and restock</button>':''}
 ${o.status==='Awaiting payment'?'<button onclick="change(\'verify\',{id:data.orders['+i+'].id})">Check Paystack</button>':''}`)
}
function advance(i,cancel=false){
 const o=data.orders[i],to=cancel?'Cancelled':({Placed:'Packed',Packed:'In transit','In transit':'Delivered'})[o.status]
 if(confirm('Confirm this order as '+to+'?'))change('advance',{id:o.id,from:o.status,to})
}
function product(id=null){
 const p=data.products[id]||{name:'',description:'',department:'Fashion',stock:1,price:'',active:1}
 dialog(id===null?'New product':'Edit product',`<form onsubmit="submitProduct(event,${id})"><label>Name<input name="title" maxlength="60" value="${esc(p.name)}" required></label><label>Description<input name="desc" maxlength="140" value="${esc(p.description)}" required></label>
 <label>Department<select name="dept">${departments.map(d=>'<option '+(p.department===d?'selected':'')+'>'+d+'</option>').join('')}</select></label>
 <div class="pair"><label>Base price (₦)<input name="price" type="number" min="1" max="100000000" value="${p.price}" required></label><label>Stock<input type="number" name="stock" min="0" max="99999" value="${p.stock}" required></label></div>
 <label>Product photo · up to 1 MB<input type="file" accept="image/png,image/jpeg,image/webp" name="picture" ${id===null?'required':''}></label><label>Visibility<select name="visibility"><option>Listed</option><option ${p.active?'':'selected'}>Archived</option></select></label>
 <button class="primary">Save product</button></form>`)
}
async function submitProduct(e,id){
 e.preventDefault();const f=e.target.elements,file=f.picture.files[0];let image=''
 if(file){if(file.size>1000000)return fail(Error('Choose a photo up to 1 MB.'));image=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file)})}
 e.target.querySelector('button').disabled=true
 await change('product',{id,revision:data.products[id]?.revision,name:f.title.value,description:f.desc.value,department:f.dept.value,price:Number(f.price.value),stock:Number(f.stock.value),active:!f.visibility.selectedIndex,image})
 e.target.querySelector('button').disabled=false
}
init().catch(fail)
