const $=id=>document.getElementById(id),paths={search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6',user:'M17 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0M3 22a9 8 0 0 1 18 0',bag:'M4 7h16l1 15H3zM8 10V6a4 4 0 1 1 8 0v4',heart:'M12 21 3 12C-3 4 7-2 12 6 17-2 27 4 21 12Z',plus:'M12 4v16M4 12h16',close:'M5 5l14 14M19 5 5 19'}
Object.assign(paths,{prev:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',receipt:'M5 2h14v20l-4-3-3 3-3-3-4 3zM9 8h6M9 12h6'})
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))
const products=['Studio One','Pocket 35','Tempo Fit','Mini Boom','Cloud ANC','Snap Mini','Pulse Pro','Wave Go'].map((name,i)=>({name,i,price:[42500,85000,32000,24500,59000,72000,48000,19500][i],type:['Headphones','Cameras','Watches','Speakers'][i%4],desc:['Wireless over-ear headphones','Compact digital camera','Fitness smartwatch','Portable Bluetooth speaker','Noise-cancelling headphones','Travel camera','Sports smartwatch','Wireless mini speaker'][i]}))

const departments=['Fashion','Home','Beauty','Sports','Electronics']
const additions=[
 ['Court Low','Retro sneakers',38000],['Luna Tote','Tan leather handbag',28500],['Ember Hoodie','Cotton pullover',21000],['Metro Pack','Canvas backpack',18000],
 ['Sunrise Pot','Lidded enamel cooking pot',24000],['Halo Lamp','Bedside table lamp',16500],['Swift Kettle','Electric kettle',19500],['Fern Cushion','Soft throw pillow',8500],
 ['Amber Bloom','Eau de parfum',25000],['Rose Cloud','Body lotion',7600],['Ruby Silk','Red satin lipstick',5200],['Aqua Dew','Face moisturiser',9600],
 ['Court Pro','Outdoor basketball',14000],['Flow Mat','Yoga mat',12500],['Iron Grip','Hex dumbbell',11000],['Hydro Go','Reusable sports bottle',6900]
]
for(const p of products){p.keywords=p.type;p.type='Electronics'}
additions.forEach(([name,desc,price],j)=>products.push({name,desc,price,type:departments[Math.floor(j/4)],i:j+8}))
const arrivals=[["Noir Shades","Black frame sunglasses",12500,"Sunglasses"],["Field Cap","Green baseball cap",7200,"Caps"],["Coast Denim","Light wash jeans",23500,"Jeans"],["Heritage Belt","Tan leather belt",11500,"Belts"],["Bordeaux Boot","Burgundy ankle boots",39500,"Boots"],["Toast Duo","Two-slice toaster",26000,"Toasters"],["Terra Vase","Terracotta flower vase",12500,"Vases"],["Forest Mug","Ceramic coffee mug",4500,"Mugs"],["Blend Max","Countertop blender",43000,"Blenders"],["Blue Skillet","Nonstick frying pan",16000,"Cookware"],["Blush Air","Pink hair dryer",29000,"Hair dryers"],["Peach Gloss","Peach nail polish",3500,"Nail polish"],["Bamboo Brush","Wooden hairbrush",5500,"Hairbrushes"],["Lavender Soft","Hand cream",4200,"Hand creams"],["Golden Compact","Pocket makeup mirror",7900,"Mirrors"],["Match One","Classic football",14500,"Footballs","soccer ball"],["Ace Strike","Tennis racket",27500,"Tennis rackets"],["Trail Guard","Cycling helmet",25000,"Helmets","bicycle bike"],["Ring Pro","Boxing gloves",21000,"Boxing gloves"],["Sprint Rope","Skipping rope",6300,"Skipping ropes","jump rope"],["Nova X","Green smartphone",215000,"Phones","mobile phone android"],["Airbook 14","14-inch laptop",490000,"Laptops","computer notebook"],["Pods Lite","Wireless earbuds",22500,"Earbuds","earphones"],["Arcade Pad","Game controller",32000,"Controllers","gaming gamepad"],["Glide Mouse","Wireless mouse",10500,"Computer mice","computer mouse"]]
arrivals.forEach(([name,desc,price,group,aliases=''],j)=>products.push({name,desc,price,i:24+j,type:departments[Math.floor(j/5)],keywords:group+' '+aliases,latest:true}))
const featured=[44,8,24,12,32,0,39,16,34,20,26,9,45,13,30,1,36,17,41,21,46,10,28,14,33,2,38,18,40,22,25,11,29,15,35,3,42,19,47,23,27,4,31,5,37,6,43,7,48].map(i=>products[i])
const money=n=>'₦'+n.toLocaleString('en-US'),art=(i,size='')=>products[i]?.photo?'<span class="art '+size+'" style="background-image:url(/photo/'+i+'?v='+products[i].revision+');background-size:contain;background-position:center"></span>':i>=24?'<span class="art more fresh item'+(i-24)+' '+size+'"></span>':i>=8?'<span class="art more cell'+(i-8)+' '+size+'"></span>':'<span class="art a'+i%4+' '+(i>=4?'alt ':'')+size+'"></span>'
let state={bag:{},likes:[],orders:[],name:''},category='All',favorites=false,timer,slide=0

const modal=$('modal')
function message(t){clearTimeout(timer);$('toast').textContent=t;timer=setTimeout(()=>$('toast').textContent='',1900)}
const discounts={0:15,2:10,3:12,8:20,9:10,12:15,13:10,16:20,20:10,21:15,24:10,29:15,35:10,39:15,46:20,47:10}
let offset=0
const picks=[8,45,16,32,20,9,2,12,44,24,39,34]
const campaigns=[
['New collection','Everyday finds,','all in one place.','Discover fashion, tech, home essentials and more, handpicked for your everyday life.','Shop the collection','All'],
['Home collection','Small touches,','big difference.','Find warm lighting, cosy cushions and kitchen essentials for your space.','Shop home','Home'],
['Electronics','Your sound,','your style.','Take your favourite tracks anywhere with headphones and portable speakers.','Shop electronics','Electronics']]
function spotlight(i){
slide=(i+campaigns.length)%campaigns.length
let [tag,a,b,copy,cta]=campaigns[slide]
$('hero').innerHTML=(slide===0?'<div class="scene"></div>':'<div class="display">'+(slide===1?art(13)+art(15):art(0)+art(3))+'</div>')+
`<button class="round arrow" aria-label="Previous collection" onclick="spotlight(slide-1)">${icon('prev')}</button><div class="copy"><span class="tag">${tag}</span><h1>${a}<br><em>${b}</em></h1><p>${copy}</p><button class="pill" onclick="browse(campaigns[slide][5])">${cta}</button><div class="benefits"><span>${icon('bag')}${products.filter(p=>p.active).length} curated<br>products</span><span>${icon('heart')}Personal<br>wishlist</span><span>${icon('receipt')}Easy order<br>history</span></div></div><button class="round arrow next" aria-label="Next collection" onclick="spotlight(slide+1)">${icon('next')}</button><div class="dots">${campaigns.map((c,j)=>'<button aria-label="'+c[0]+'" class="'+(slide===j?'on':'')+'" onclick="spotlight('+j+')"><i></i></button>').join('')}</div>`
}
function card({i,name,desc,price}){
const d=discounts[i],liked=state.likes.includes(i)
return `<article><button class="photo" aria-label="View ${name}" onclick="details(${i})">${art(i)}${alternate(i)}${d?'<span class="badge">−'+d+'%</span>':''}</button><button class="fav round ${liked?'active':''}" aria-label="${liked?'Unsave':'Save'} ${name}" aria-pressed="${liked}" data-fav="${i}" onclick="like(${i},this)">${icon('heart')}</button><div class="info"><button onclick="details(${i})">${name}</button><small>${desc}</small><button class="rating" onclick="details(${i})">${rating(i)}</button><div class="price">${money(price)} ${d?'<del>'+money(Math.round(price/(1-d/100)))+'</del>':''}</div><button class="buy" onclick="add(${i},this)">${icon('bag')} Add to cart</button></div></article>`
}
function rotateBest(n){let ids=picks.filter(i=>products[i].active);offset=(offset+n+ids.length)%(ids.length||1);$('best').innerHTML=Array.from({length:Math.min(4,ids.length)},(_,j)=>card(products[ids[(offset+j)%ids.length]])).join('')}
function browse(c,group=null){$('suggestions').hidden=true;closeCategories();sub=group;category=c;favorites=false;$('query').value='';$('sort').selectedIndex=0;show();$('catalog').scrollIntoView()}
const menu=$('mega'),trigger=$('categoryButton')
const groups=[
 [['Sneakers',[8]],['Handbags',[9]],['Hoodies',[10]],['Backpacks',[11]]],
 [['Cookware',[12]],['Lighting',[13]],['Kettles',[14]],['Cushions',[15]]],
 [['Perfumes',[16]],['Body lotions',[17]],['Lipsticks',[18]],['Face creams',[19]]],
 [['Basketballs',[20]],['Yoga mats',[21]],['Dumbbells',[22]],['Water bottles',[23]]],
 [['Headphones',[0,4]],['Cameras',[1,5]],['Smartwatches',[2,6]],['Speakers',[3,7]]]
]
arrivals.forEach((row,j)=>{
 const section=groups[Math.floor(j/5)], existing=section.find(g=>g[0]===row[3])
 if(existing)existing[1].push(24+j)
 else section.push([row[3],[24+j]])
})
let sub=null
function menuContent(){
 $('megaGrid').innerHTML=`<div class="megaCol"><h3 class="megaHeading">Featured</h3>
 <button onclick="browse('New arrivals')">New arrivals</button>
 <button onclick="jumpTo('bestSection')">Best sellers</button>
 <button onclick="browse('Deals')">All deals</button>
 <button class="miniDeal" onclick="openDaily()">Today&rsquo;s<br>Deal ${art(dealId)}</button>
 <button class="megaAll" onclick="browse('All')">Shop all products</button></div>`+
 departments.map((d,i)=>`<div class="megaCol"><button class="megaHeading" onclick="browse(departments[${i}])">${d}</button>
 ${groups[i].map(([label],j)=>`<button onclick="browse(departments[${i}],groups[${i}][${j}])">${label}</button>`).join('')}
 <button class="megaAll" onclick="browse(departments[${i}])">All ${d.toLowerCase()}</button></div>`).join('')
}
function closeCategories(restore=false){
 menu.hidden=true;trigger.setAttribute('aria-expanded','false')
 if(restore)trigger.focus({preventScroll:true})
}
function sizeMenu(){if(!menu.hidden)menu.style.setProperty('--available',Math.max(160,window.innerHeight-menu.getBoundingClientRect().top-8)+'px')}
function categories(){hideAccount();
 if(!menu.hidden){closeCategories(true);return}
 menuContent();menu.hidden=false;trigger.setAttribute('aria-expanded','true');menu.scrollTop=0;sizeMenu()
 menu.querySelector('button').focus({preventScroll:true})
}
function jumpTo(id){resetShop();$(id).scrollIntoView()}
window.addEventListener('resize',sizeMenu)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.preventDefault();closeCategories(true)}})
for(const event of ['click','focusin'])document.addEventListener(event,e=>{
 if(!menu.hidden&&!trigger.contains(e.target)&&!menu.contains(e.target))closeCategories()
})
trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();if(menu.hidden)categories();else menu.querySelector('button').focus()}})

$('tiles').innerHTML=departments.map((c,i)=>'<button onclick="browse(departments['+i+'])"><span class="photo">'+art([9,13,16,20,0][i])+'</span>'+c+'</button>').join('')
$('bundle').innerHTML=art(0)+art(2)+art(3)
function show(){personal();
let q=$('query').value.trim().toLowerCase(),s=$('sort').selectedIndex
let found=featured.filter(p=>p.active&&(!sub||sub[1].includes(p.i))&&(!favorites||state.likes.includes(p.i))&&(category==='All'||category==='New arrivals'&&p.latest||category===p.type||category==='Deals'&&discounts[p.i])&&[p.name,p.type,p.desc,p.keywords||''].join(' ').toLowerCase().includes(q))
if(s)found.sort((a,b)=>(a.price-b.price)*(s===1?1:-1))
$('landing').hidden=!!q||favorites
rotateBest(0)
$('heading').textContent=favorites?'Wishlist':q?'Results ('+found.length+')':sub?sub[0]:category==='All'?'All products':category
$('filters').innerHTML=['All','New arrivals',...departments,'Deals'].map(c=>'<button class="'+(category===c?'on':'')+'" onclick="sub=null;category=this.textContent;show()">'+c+'</button>').join('')
$('grid').innerHTML=found.map(card).join('')||'<div class="empty">'+(favorites&&!state.likes.length?'Your wishlist is empty. Use the hearts to save products.':'No matching products.')+'<p><button onclick="resetShop(true)">View all products</button></p></div>'
}
function resetShop(scroll=false){$('suggestions').hidden=true;closeCategories();sub=null;spotlight(0);category='All';favorites=false;$('query').value='';$('sort').selectedIndex=0;show();if(scroll)$('catalog').scrollIntoView();else window.scrollTo(0,0)}
function saved(){resetShop();favorites=true;show()}
function loveEffect(box,removed){
 const burst=document.createElement('div')
 burst.className='loveBurst'+(removed?' removed':'')
 burst.setAttribute('aria-hidden','true')
 const cx=box.left+box.width/2
 burst.style.left=(cx+window.scrollX)+'px'
 burst.style.top=(box.top+box.height/2+window.scrollY)+'px'
 const palette=['#f63668','#ffb22f','#ff739c','#04ad91','#9062ed']
 if(removed)burst.innerHTML=icon('heart')
 else for(let k=0;k<10;k++){
  const angle=k*Math.PI/5-.22
  const radius=34+(k%3)*9
  const x=Math.min(window.innerWidth-cx-16,Math.max(15-cx,Math.cos(angle)*radius))
  const y=Math.sin(angle)*radius-6
  const shape=k%3===0?paths.heart:k%3===1?'M12 0 Q13 10 24 12 Q13 14 12 24 Q10 14 0 12 Q10 10 12 0Z':'M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0'
  burst.innerHTML+='<svg viewBox="0 0 24 24" style="color:'+palette[k%5]+';--x:'+x+'px;--y:'+y+'px;--mx:'+x*.77+'px;--my:'+(y*.77-6)+'px;--wait:'+(k%3*26)+'ms;--spin:'+(k%2?24:-23)+'deg"><path d="'+shape+'"/></svg>'
 }
 document.body.appendChild(burst)
 setTimeout(()=>burst.remove(),removed?360:850)
}
function like(i,button){
 const liked=!state.likes.includes(i)
 state.likes=liked?state.likes.concat(i):state.likes.filter(x=>x!==i)
 save()
 personal();const animate=button&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches
 const removing=favorites&&!liked
 if(animate&&(liked||removing))loveEffect(button.getBoundingClientRect(),removing)
 if(removing){show();return}
 document.querySelectorAll('[data-fav="'+i+'"]').forEach(btn=>{
  btn.classList.toggle('active',liked)
  btn.setAttribute('aria-pressed',String(liked))
  btn.setAttribute('aria-label',(liked?'Unsave ':'Save ')+products[i].name)
  btn.classList.remove('pop','undo')
 })
 if(animate){
  void button.offsetWidth
  button.classList.add(liked?'pop':'undo')
 }
}
const accountWrap=$('accountWrap'),accountBtn=$('accountBtn'),accountPanel=$('accountPanel')
let accountOpen=false,accountTimer,hoverOnly=false
function showAccount(hover=false){
 clearTimeout(accountTimer)
 if(modal.open)return
 closeCategories()
 $('accountName').textContent=who?'My profile · '+state.name:'Sign in / Create account'
 accountOpen=true
 hoverOnly=hover
 accountPanel.inert=false
 accountBtn.setAttribute('aria-expanded','true')
}
function hideAccount(restore=false){
 clearTimeout(accountTimer)
 if(!accountOpen)return
 accountOpen=false
 hoverOnly=false
 if(restore)accountBtn.focus({preventScroll:true})
 accountPanel.inert=true
 accountBtn.setAttribute('aria-expanded','false')
}
function accountAction(fn){hideAccount(true);fn()}
function benefits(){popup('ShopEase benefits','<p>Save products, sync your cart and check your order status from your ShopEase account.</p><button class="pill" onclick="modal.close();openDaily()">See today&rsquo;s deal</button>')}
accountWrap.onpointerenter=e=>{
 if(e.pointerType!=='mouse')return
 clearTimeout(accountTimer)
 if(!accountOpen)showAccount(true)
}
accountWrap.onpointerleave=e=>{
 if(e.pointerType==='mouse'&&!accountPanel.contains(document.activeElement))
 accountTimer=setTimeout(()=>hideAccount(),180)
}
accountBtn.onclick=()=>{
 if(accountOpen&&!hoverOnly)hideAccount()
 else showAccount()
}
accountBtn.onkeydown=e=>{
 if(e.key==='ArrowDown'){e.preventDefault();showAccount();$('accountName').focus()}
}
accountWrap.onkeydown=e=>{
 if(e.key==='Escape'&&accountOpen){e.preventDefault();hideAccount(true)}
}
document.addEventListener('keydown',e=>{if(accountOpen&&e.key==='Escape')hideAccount(true)})
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
 if(accountOpen&&!accountWrap.contains(e.target))hideAccount()
})
window.addEventListener('blur',()=>hideAccount())
const escapeText=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
const guest=()=>({bag:{},likes:[],name:'',orders:[]})
let who='',compareList=[],coupon='',selected=0

function prepare(){
 for(const [k,v] of Object.entries({recent:[],notes:[],addresses:[],reviews:{},sold:{},avatar:'',read:false}))state[k]??=v
}
prepare()
const lines=()=>Object.entries(state.bag).map(([id,n])=>{let [i,s=0,c=0]=id.split('.').map(Number);return {id,n,i,s,c,p:products[i]}})
const total=()=>lines().reduce((a,l)=>a+l.p.price*l.n,0)
const stock=i=>products[i]?.active?products[i].stock:0
const inCart=i=>lines().filter(l=>l.i===i).reduce((a,l)=>a+l.n,0)
function save(){
 persist()
 $('count').textContent=Object.values(state.bag).reduce((a,b)=>a+b,0)
 $('alerts').classList.toggle('unread',!state.read)
 $('accountBtn').innerHTML=(who||state.avatar)?avatar():icon('user')
 
}
const buddyOptions=[
 ['Colour',['Mint','Red','Blue','Gold','Pink','Lilac','Orange','Ice']],
 ['Expression',['Smile','Angry','Wink','Happy','Cool']],
 ['Hat',['None','Cap','Beanie','Top hat','Crown']],
 ['Facial hair',['None','Moustache','Handlebar','Beard']]
]
const paints=['#52d6a4','#ff585e','#59a6ff','#ffce44','#ff8bbe','#b296ff','#ff9148','#91e7fa']
const partsOf=v=>/^bag[0-7][0-4][0-4][0-3]$/.test(v)?v.slice(3).split('').map(Number):[0,0,0,0]
let draftBag
function buddy([c,e,h,f]){
 const eye=x=>`<g transform="translate(${x} 68)"><ellipse rx="8" ry="10" fill="white"/><ellipse rx="6" ry="8"/><circle cx="-2" cy="-3" r="2.6" fill="white"/><circle cx="2" cy="3" r="1" fill="white"/></g>`
 const line=(d,w=4,color='#17263a')=>`<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none"/>`
 const eyes=[
  eye(44)+eye(76),
  eye(44)+eye(76)+line('M34 55l18 7m16 0 18-7',5),
  eye(44)+line('M68 70q8-11 16 0'),
  line('M36 70q8-14 16 0m16 0q8-14 16 0'),
  '<path d="M26 61h68v4l-5 1q-3 19-23 9l-4-8h-4l-4 8q-20 10-23-9l-5-1Z"/>'+line('M39 72l6-7m27 7 6-7',3,'white')
 ][e]
 const mouth=e===3?'<path d="M50 88h20q-2 20-20 0"/><path fill="#ff8598" d="M54 95q6-5 12 0-6 6-12 0"/>':
 line(e===1?'M53 96q7-9 14 0':e===4?'M53 92q8 4 14-3':'M52 91q8 9 16 0',3.5,f===3?'white':'#17263a')
 const beard=['','M60 81q-8-8-21 5 13 4 21-1 8 5 21 1-13-13-21-5','M60 81c-10-11-19 15-29-2 1 15 22 13 29 6 7 7 28 9 29-6-10 17-19-9-29 2','M34 83q9 9 17 0 9-6 18 0 8 9 17 0-1 22-26 25-25-3-26-25'][f]
 const hat=['',
 '<g transform="rotate(-9 60 44)"><path fill="#284db1" d="M29 43Q29 12 61 12T91 43Z"/><path fill="#416af4" d="M29 43Q29 12 61 12Q48 22 51 43Z"/><path fill="#132a67" d="M40 42q47-6 63 4t-63-4"/><path fill="white" d="M67 21l3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-5 7-1Z"/></g>',
 '<circle cx="60" cy="10" r="9" fill="#ffc96e"/><path fill="#e64b42" d="M27 42Q28 12 60 12T93 42Z"/>'+line('M44 36q0-14 8-18m8 18V17m16 19q0-14-8-18',3,'#ff9881')+'<rect x="23" y="35" width="74" height="14" rx="7" fill="#ff7055"/>',
 '<g transform="rotate(6 60 40)"><path d="M37 42L33 9Q60 4 87 9L83 42Z"/><path fill="#bc78ef" d="M36 29q24 5 48 0v10H36Z"/><rect x="23" y="38" width="74" height="9" rx="5"/></g>',
 '<path fill="#ffcf41" stroke="#b66b0b" stroke-width="2" d="M32 44l-6-28 20 13L60 8l14 21 20-13-6 28Z"/><path fill="#da3963" d="M60 23l6 8-6 8-6-8Z"/>'+line('M35 41h50',3,'#fff2a4')
 ][h]
 const desc=[c,e,h,f].map((n,i)=>buddyOptions[i][1][n]).filter(x=>x!=='None').join(', ')
 return `<svg class="buddy" role="img" aria-label="Shopping bag, ${desc}" viewBox="0 0 120 120">
 <g fill="#17263a" stroke="none" stroke-linecap="round" stroke-linejoin="round">
 <ellipse cx="60" cy="111" rx="44" ry="5" opacity=".12"/>
 ${line('M41 43V32a19 19 0 0 1 38 0v11',7)}
 <path fill="${paints[c]}" d="M22 40Q23 34 30 34H90Q97 34 98 40L106 98Q107 110 94 110H26Q13 110 14 98Z"/>
 <path opacity=".15" d="M92 35Q98 35 98 42L106 98Q107 110 94 110H26Q17 110 15 103H88Q99 103 97 94Z"/>
 <g opacity=".45">${line('M27 56l2-14h18',4,'white')}</g>
 <g fill="#fa4868" opacity=".48"><ellipse cx="32" cy="80" rx="7" ry="4"/><ellipse cx="88" cy="80" rx="7" ry="4"/></g>
 ${eyes}<path d="${beard}"/>${mouth}${hat}</g></svg>`
}
function avatar(){
 return state.avatar.startsWith('data:image/')?'<img class="portrait" alt="Profile" src="'+escapeText(state.avatar)+'">':buddy(partsOf(state.avatar))
}
function pickBuddy(group,index){
 draftBag[group]=index
 $('portrait').innerHTML=buddy(draftBag)
 $('part'+group).querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
 $('buddyValue').value='bag'+draftBag.join('')
}
function editBuddy(){
 draftBag=partsOf(state.avatar)
 const options=buddyOptions.map(([label,items],group)=>`
 <fieldset id="part${group}"><legend>${label}</legend><div>${items.map((text,i)=>`
 <button type="button" title="${text}" aria-label="${text}" aria-pressed="${draftBag[group]===i}"
 onclick="pickBuddy(${group},${i})" ${group===0?'style="--paint:'+paints[i]+'"':''}>${group?text:''}</button>`).join('')}</div></fieldset>`).join('')
 popup('My profile',`<form onsubmit="event.preventDefault();state.name=$('nickname').value.trim()||state.name;state.avatar=$('buddyValue').value||state.avatar;save();modal.close()">
 <div class="buddyStage"><div id="portrait">${avatar()}</div><div><strong>My shopping bag</strong><small>${escapeText(who)}</small>
 <button type="button" onclick="buddyOptions.forEach(([,items],i)=>pickBuddy(i,Math.floor(Math.random()*items.length)))">Shuffle look</button></div></div>
 <input type="hidden" id="buddyValue">${options}
 <details><summary>Use a photo instead</summary><input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload profile picture" onchange="uploadPic(this)"></details>
 <b>Display name</b><input id="nickname" required maxlength="45" aria-label="Display name" value="${escapeText(state.name)}">
 <button class="pill">Save profile</button></form>
 <div class="buddyLinks"><button onclick="addressBook()">Saved addresses</button><button onclick="notifications()">Notifications</button><button onclick="switchUser('')">Sign out</button></div>`,'buddyEditor')
}
function note(text){state.notes.unshift(text);state.notes.length=Math.min(30,state.notes.length);state.read=false;save()}
function notifications(){
 state.read=true;save()
 popup('Notifications','<button class="panelBox" onclick="modal.close();openDaily()">Today’s deal · '+products[dealId].name+' is 20% off</button>'+state.notes.map(t=>'<div class="panelBox">'+escapeText(t)+'</div>').join('')+'<button class="pill" onclick="orders()">View orders</button>')
}
const specs=['40 mm drivers','24 MP sensor','1.6-inch display','10 W output','Active noise cancellation','16 MP sensor','1.8-inch display','8 W output','Rubber sole','Adjustable strap','Cotton blend','20 L capacity','4 L capacity','Warm LED','1.7 L capacity','45 x 45 cm','50 ml','250 ml','3.5 g','50 ml','Size 7','6 mm thick','5 kg','750 ml','Polarised lenses','Adjustable strap','Straight fit','Genuine leather','Rubber sole','6 browning levels','25 cm tall','350 ml','1.5 L capacity','26 cm diameter','1800 W','12 ml','Bamboo handle','75 ml','2x magnification','Size 5','27 inches','Adjustable fit','12 oz','2.8 m rope','128 GB storage','16 GB RAM / 512 GB SSD','Bluetooth 5.3','Wireless USB','1600 DPI']
const tones='Ivory,Silver,Orange,Sage,Black,Black,Black,Charcoal,Forest,Tan,Orange,Navy,Yellow,Cream,Silver,Green,Amber,Pink,Red,Teal,Orange,Lavender,Black,Blue,Black,Green,Blue,Tan,Burgundy,White,Clay,Green,Red,Blue,Pink,Peach,Natural,Lavender,Gold,White,Red,Green,Blue,Orange,Forest,Silver,White,Black,Teal'.split(',')
function sizes(i){if(i>=49)return ["Standard"];return [8,28].includes(i)?['EU 39','EU 40','EU 41','EU 42','EU 43']:i===26?['28','30','32','34','36']:[10,27,41].includes(i)?['S','M','L','XL']:['Standard']}
function colours(i){if(i>=49)return ["Original"];return [8,9,10,11,15,23,25,28,31,34,44,48].includes(i)?[tones[i],'Graphite']:[tones[i]]}
function variant(l){return [sizes(l.i)[l.s],colours(l.i)[l.c]].join(' · ')}
function alternate(i){if(products[i].photo)return art(i,'altshot');return '<span class="art altshot '+(i<24?'setA':'setB')+'" style="background-position:'+(i<24?i%5:(i-24)%5)*25+'% '+Math.floor((i<24?i:i-24)/5)*25+'%"></span>'}
function rating(i){
 const r=state.reviews[i]||[]
 if(!r.length)return '☆ Rate item'
 const avg=r.reduce((a,b)=>a+b.stars,0)/r.length
 return '<span class="scoreFace">'+bagFace(Math.round(avg))+'</span> ★ '+avg.toFixed(1)+' ('+r.length+')'
}
function suggest(ids){return '<div class="rail">'+ids.filter(i=>products[i].active).map(i=>'<button onclick="details('+i+')">'+art(i)+products[i].name+'<small>'+money(products[i].price)+'</small></button>').join('')+'</div>'}
function personal(){
 const rec=state.recent,interest=[...state.likes,...rec].map(i=>products[i].type)
 const ids=featured.filter(p=>p.active&&!rec.includes(p.i)&&!state.likes.includes(p.i)).sort((a,b)=>interest.filter(t=>t===b.type).length-interest.filter(t=>t===a.type).length).slice(0,6).map(p=>p.i)
 $('personal').innerHTML=(rec.length?'<h2>Recently viewed</h2>'+suggest(rec):'')+'<h2>Recommended for you</h2>'+suggest(ids.length?ids:picks.slice(0,5))
}
function options(arr,n=0){return arr.map((a,k)=>'<option value="'+k+'" '+(k===n?'selected':'')+'>'+escapeText(a)+'</option>').join('')}
function storeBadge(p){
 return p.verified?'<span title="Verified by a ShopEase administrator" style="display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:#075d45;background:#d8f8ea;border-radius:20px;padding:4px 9px;vertical-align:middle">✓ Verified seller</span>':''
}
function visitStore(i){
 const p=products[i]
 const items=products.filter(x=>x.active&&x.vendor===p.vendor)
 popup(p.seller,`<section style="text-align:left;overflow-wrap:anywhere">
 ${p.banner?`<img alt="" src="/store-art/${p.vendor}/banner" style="width:100%;height:155px;object-fit:cover;border-radius:18px">`:''}
 <div class="row">${p.logo?`<img alt="" src="/store-art/${p.vendor}/logo" width="64" height="64" style="object-fit:cover;border-radius:50%">`:''}<h3>${escapeText(p.seller)} ${storeBadge(p)}</h3></div>
 <p>${escapeText(p.bio)}</p><button class="pill" onclick="openMessages(${p.vendor})">Message seller</button>
 <h3>Shop all · ${items.length}</h3>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px">${items.map(x=>`<button class="panelBox" onclick="details(${x.i})">${art(x.i)}<b>${escapeText(x.name)}</b><br>${money(x.price)}</button>`).join('')}</div></section>`,'wide')
}
function galleryImages(i){
 const p=products[i],photos=[art(i)]
 if(!p.photo&&!p.extras)photos.push(alternate(i))
 for(let j=1;j<=(p.extras||0);j++)photos.push(`<span class="art" style="background:url('/gallery/${i}/${j}?v=${p.revision}') center/contain no-repeat"></span>`)
 return photos.slice(0,5)
}
function returnOptions(o,k){
 if(o.status!=='Delivered')return ''
 return (o.lines||[]).map((line,j)=>{
  const r=myReturns.find(x=>x.oid===o.id&&x.line===j)
  if(r)return `<div class="panelBox"><b>${escapeText(r.item)} · ${escapeText(r.status)}</b><p>Return #${r.id} · ${money(r.amount)}</p>${escapeText(r.note||'Waiting for review')}</div>`
  return `<button class="secondary" onclick="returnItem(${k},${j})">Return ${escapeText(line.name)} · ${escapeText(line.variant)} × ${line.n}</button>`
 }).join('')
}
function returnItem(k,j){
 const order=state.orders[k],item=order.lines[j]
 popup('Request a return',`<h3>${escapeText(item.name)} × ${item.n}</h3><p>${escapeText(item.variant)}</p>
 <small>This request covers all units on this line. Refund amounts exclude delivery and reflect discounts.</small>
 <form id="returnForm"><label>Reason<input name="reason" required maxlength="800" placeholder="What went wrong?"></label>
 <label>Photo evidence (optional, up to 1 MB)<input type="file" name="proof" accept="image/jpeg,image/png,image/webp"></label>
 <p role="alert"></p><button class="pill">Submit return</button><button type="button" class="secondary" onclick="orders()">Back</button></form>`)
 $('returnForm').onsubmit=async e=>{
  e.preventDefault()
  const form=e.target,button=form.querySelector('button')
  button.disabled=true
  try{
   const proof=await shopImage(form.elements.proof.files[0])
   await api('return',{oid:order.id,line:j,reason:form.elements.reason.value,proof})
   applyStore(await api('store'))
   if(form.isConnected){orders();message('Return sent for review')}
  }catch(err){button.disabled=false;form.querySelector('p').textContent=err.message}
 }
}

function details(i){
 let p=products[i];if(!p.active)return;state.recent=[i,...state.recent.filter(x=>x!==i)].slice(0,6);save();personal()
 const related=featured.filter(x=>x.type===p.type&&x.i!==i).slice(0,4).map(x=>x.i)
 popup(p.name,`<div class="productView"><section><button id="gallery" aria-label="Switch product photo" onclick="swapPhoto(${i})">${art(i)}</button><div class="row thumbs" style="flex-wrap:wrap">${galleryImages(i).map((photo,j)=>`<button aria-label="Photo ${j+1}" onclick="swapPhoto(${i},${j})">${photo}</button>`).join('')}</div></section>
 <section><div class="eyebrow">${p.type}</div><h3>${p.desc}</h3><p>Sold by <b>${escapeText(p.seller||'ShopEase')}</b> ${storeBadge(p)}${p.bio?'<br><small>'+escapeText(p.bio)+'</small>':''}</p>${p.vendor?`<div class="row"><button class="secondary" onclick="visitStore(${i})">Visit store</button><button class="secondary" onclick="openMessages(${p.vendor})">Message seller</button></div>`:''}<div class="price">${money(p.price)} ${discounts[i]?'<small>'+discounts[i]+'% off</small>':''}</div><p>${specs[i]} · ${stock(i)} left</p>
 <div class="row"><div>Size<select id="sizeOpt">${options(sizes(i))}</select></div><div>Colour<select id="colourOpt" onchange="document.getElementById('gallery').classList.toggle('grey',!!this.selectedIndex)">${options(colours(i))}</select></div></div>
 <button class="pill" onclick="add(${i},this,$('sizeOpt').selectedIndex,$('colourOpt').selectedIndex,true)">Add to cart</button>
 <button class="secondary" onclick="toggleCompare(${i})">Compare products</button>
 <button class="secondary" onclick="reportItem(${i})">Report item</button></section></div>
 <h3>Customer reviews</h3><div id="feedback">${reviews(i)}</div><form class="review" onsubmit="writeReview(event,${i})">${reviewPicker()}<input required maxlength="300" id="comment" aria-label="Review" placeholder="What did you think?"><button class="secondary">Post review</button></form>
 <h3>You may also like</h3>${suggest(related)}`,'wide')
}
function swapPhoto(i,n){
 const g=$('gallery'),pics=galleryImages(i)
 const pos=n??((Number(g.dataset.pos||0)+1)%pics.length)
 g.dataset.pos=pos;g.innerHTML=pics[pos]
}
function reviews(i){return (state.reviews[i]||[]).map(r=>'<p><span class="scoreFace">'+bagFace(r.stars)+'</span><b>'+escapeText(r.name)+' · '+'★'.repeat(r.stars)+'</b><br>'+escapeText(r.text)+'</p>').join('')||'<small>Be the first to review this product .</small>'}

function toggleCompare(i){
 if(!compareList.includes(i)){if(compareList.length===3){comparison();return}compareList.push(i)}
 comparison()
}
function comparison(){
 $('compareBtn').textContent='Compare ('+compareList.length+')'
 popup('Compare up to 3 products','<div class="compareGrid">'+compareList.map(i=>'<div>'+art(i)+'<b>'+products[i].name+'</b><p>'+money(products[i].price)+'</p><small>'+products[i].desc+'</small><p>'+specs[i]+'</p>'+stock(i)+' left<button class="secondary" onclick="details('+i+')">View</button><button class="secondary" onclick="compareList.splice('+compareList.indexOf(i)+',1);comparison()">Remove</button></div>').join('')+'</div>'+(compareList.length<3?'<select aria-label="Add another product" onchange="if(this.value)toggleCompare(Number(this.value))"><option value="">Add a product to compare</option>'+products.filter(p=>p.active&&!compareList.includes(p.i)).map(p=>'<option value="'+p.i+'">'+p.name+' · '+p.desc+'</option>').join('')+'</select>':''),'wide')
}
function popup(title,html,kind=''){
 hideAccount();closeCategories();$('suggestions').hidden=true
 modal.className=kind
 modal.innerHTML='<div class="bar"><h2>'+escapeText(title)+'</h2><button aria-label="Close" onclick="modal.close()">'+icon('close')+'</button></div>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function animateItem(i,source){
 if(!source||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const start=source.getBoundingClientRect(),end=$('count').getBoundingClientRect(),from=start.left+start.width/2,top=start.top
 const f=document.createElement('div');f.className='fly';f.innerHTML=art(i);document.body.append(f)
 const x=end.top<0?innerWidth-40:end.left,y=Math.max(18,end.top)
 f.animate([{transform:'translate('+from+'px,'+top+'px)'},{transform:'translate('+((x+from)/2)+'px,'+(Math.min(y,top)-22)+'px) scale(.85)'},{transform:'translate('+x+'px,'+y+'px) scale(.2)',opacity:.2}],{duration:630,easing:'ease-in-out'}).onfinish=()=>f.remove()
}
function add(i,source,s=0,c=0,open=false){
 if(inCart(i)>=stock(i)){if(modal.open){cart();modal.insertAdjacentHTML('beforeend','<p role=alert>All available stock for this item is in your cart or sold out.</p>')}else message('No more stock available');return}
 const id=s||c?[i,s,c].join('.'):String(i)
 state.bag[id]=(state.bag[id]||0)+1;save()
 if(open)cart();else{animateItem(i,source);message(products[i].name+' added to cart')}
}
function adjust(id,n){const i=Number(id.split('.')[0]);if(n>0&&inCart(i)>=stock(i))return;if((state.bag[id]+=n)<=0)delete state.bag[id];save();cart()}
function cart(){
 popup('Your cart',lines().length?lines().map(l=>`<div class="line cartLine">${art(l.i)}<div><b>${l.p.name}</b><small>${variant(l)}</small>${money(l.p.price*l.n)}</div><div class="qty"><button aria-label="Decrease" onclick="adjust('${l.id}',-1)">−</button>${l.n}<button aria-label="Increase" ${inCart(l.i)>=stock(l.i)?'disabled':''} onclick="adjust('${l.id}',1)">+</button></div></div>`).join('')+'<hr><div class="line"><b>Subtotal</b><b>'+money(total())+'</b></div><small>Choose your delivery state and enter coupons at checkout.</small><button class="pill" onclick="checkout()">Checkout</button>':'<div class="success">'+mascot(false)+'<h3>Your cart is empty</h3><button class="pill" onclick="modal.close();resetShop(true)">Browse products</button></div>','drawer')
}
function mascot(happy){return '<div class="logo mood '+(happy?'happy':'sad')+'">'+document.querySelector('.bagFace').outerHTML+'</div>'}
const regions='Abia|Adamawa|Akwa Ibom|Anambra|Bauchi|Bayelsa|Benue|Borno|Cross River|Delta|Ebonyi|Edo|Ekiti|Enugu|FCT Abuja|Gombe|Imo|Jigawa|Kaduna|Kano|Katsina|Kebbi|Kogi|Kwara|Lagos|Nasarawa|Niger|Ogun|Ondo|Osun|Oyo|Plateau|Rivers|Sokoto|Taraba|Yobe|Zamfara'.split('|')
const fees=regions.map(r=>r==='FCT Abuja'?1500:r==='Lagos'?2000:['Kaduna','Kogi','Nasarawa','Niger'].includes(r)?2300:['Adamawa','Borno','Yobe','Sokoto'].includes(r)?4000:3000)

let myReturns=[],expressFee=1500,offers=[]
function bill(region,code,delivery='Standard'){
 const cost=total(),shipping=(code==='SHIPFREE'?0:fees[region])+(delivery==='Express'?expressFee:0),saving=Math.round(cost*(offers.find(x=>x.code===code)?.percent||0)/100)
 return {cost,shipping,saving,delivery,amount:cost+shipping-saving}
}
function checkout(){
 if(!who)return profile();requestId=crypto.randomUUID();if(!lines().length)return cart()
 const a=state.addresses[0]||{region:14,text:''}
 popup('Checkout',`<form id="entry" onsubmit="place(event)"><small>Confirm the delivery address and order total.</small>
 <p>Full name<input id="customer" required maxlength="65" value="${escapeText(state.name)}"></p>
 ${state.addresses.length?'<select aria-label="Saved delivery addresses" onchange="chooseAddress(this.selectedIndex)">'+options(state.addresses.map(x=>x.text+' · '+regions[x.region]))+'</select>':''}
 Delivery state<select id="region" onchange="summary()">${options(regions,a.region)}</select>
 Delivery address<input id="address" required maxlength="180" value="${escapeText(a.text)}">
 <div><input type="checkbox" id="remember" checked> Save address to my profile</div>
 <p>Coupon<input id="coupon" placeholder="Optional code" oninput="summary()" value="${escapeText(coupon)}"><small>${offers.map(x=>escapeText(x.code)+' · '+(x.percent?x.percent+'% off':'free standard delivery')).join(' / ')}</small></p>
 <fieldset class="shippingPick"><legend>Delivery speed</legend>
 <label><input type="radio" name="speed" checked onchange="summary()"> Standard · Scooter <b id="regularPrice"></b></label>
 <label><input type="radio" name="speed" id="express" onchange="summary()"> Express · Truck <b>+${money(expressFee)}</b></label>
 <small>Express adds priority handling to the standard delivery rate.</small></fieldset>
 Payment<select id="pay" onchange="summary()"><option>Pay on delivery</option>${mode?'<option>Paystack '+mode+'</option>':''}</select>

 <div id="summary"></div><button id="placeBtn" class="pill">Place order</button><small role="status" id="payInfo"></small></form>`)
 summary()
}
function chooseAddress(i){let a=state.addresses[i];$('region').selectedIndex=a.region;$('address').value=a.text;summary()}
function summary(){
 let code=$('coupon').value.trim().toUpperCase(),online=$('pay').selectedIndex===1

 coupon=offers.some(o=>o.code===code)?code:''
 let b=bill($('region').selectedIndex,coupon,$('express').checked?'Express':'Standard')
 $('regularPrice').textContent=money(coupon==='SHIPFREE'?0:fees[$('region').selectedIndex])
 $('summary').innerHTML=(code&&!coupon?'<p>Unknown coupon. Clear or correct it.</p>':'')+'<div class="line">Subtotal <b>'+money(b.cost)+'</b></div><div class="line">Discount <b>−'+money(b.saving)+'</b></div><div class="line">Delivery <b>'+money(b.shipping)+'</b></div><hr><div class="line">Total <b>'+money(b.amount)+'</b></div>'
 $('placeBtn').disabled=!!code&&!coupon
 $('placeBtn').textContent=online?'Continue to Paystack '+mode:'Place order'
}
function saveAddress(a){state.addresses=[a,...state.addresses.filter(x=>x.text!==a.text||x.region!==a.region)].slice(0,10);save()}

function refreshStock(){
 if($('flashStock'))$('flashStock').textContent=stock(dealId)+' left in this flash sale'
}
function searchNow(){
 sub=null;favorites=false;category='All';show()
 const q=$('query').value.trim().toLowerCase()
 const hits=featured.filter(p=>p.active&&[p.name,p.desc,p.keywords,p.type].join(' ').toLowerCase().includes(q))
 $('suggestions').hidden=!q
 $('suggestions').innerHTML=hits.slice(0,5).map(p=>'<button onclick="details('+p.i+')">'+art(p.i)+'<span>'+p.name+'<small>'+p.desc+'</small></span><b>'+money(p.price)+'</b></button>').join('')+(hits.length?'<button onclick="results()">View all '+hits.length+' results</button>':'<p>No matches found</p>')
}
function results(){$('suggestions').hidden=true;$('catalog').scrollIntoView()}
function theme(on){document.documentElement.classList.toggle('night',on);$('themeBtn').innerHTML=on?'☀':'☾';$('themeBtn').setAttribute('aria-pressed',on);put('easeNight',on)}
function profile(register=false){
 if(preview)return popup('Storefront preview','<p>Your cart and favourites stay in this browser. Sign-in, orders and checkout need the ShopEase server.</p><p>In GitHub Codespaces, open port 8175. On Windows, run Start-ShopEase.cmd.</p><button class="pill" onclick="modal.close()">Continue shopping</button>')
 if(who){
 editBuddy()
 return
 }
 popup(register?'Create account':'Sign in',`<small>Sign in to sync your cart and track orders.</small><form onsubmit="auth(event,${register})">${register?'<p>Display name<input id="displayName" required maxlength="45"></p>':''}<p>Email<input id="email" type="email" autocomplete="username" required></p>Password<input id="password" type="password" minlength="8" required autocomplete="${register?'new':'current'}-password"><small id="authError" role="alert"></small><button class="pill">${register?'Register':'Sign in'}</button></form><button class="secondary" onclick="profile(${!register})">${register?'Already registered? Sign in':'Create account'}</button>`)
}

function uploadPic(input){
 let file=input.files[0];if(!file)return
 if(file.size>300000||!['image/png','image/jpeg','image/webp'].includes(file.type)){popup('Choose a smaller picture','Use a PNG, JPG or WebP under 300 KB.<button class="pill" onclick="profile()">Back to profile</button>');return}
 const reader=new FileReader(),owner=state;reader.onload=()=>{if(state===owner){state.avatar=reader.result;save();profile()}};reader.readAsDataURL(file)
}
function addressBook(){
 popup('Saved addresses',state.addresses.map((a,i)=>'<div class="line">'+escapeText(a.text)+' · '+regions[a.region]+'<button onclick="state.addresses.splice('+i+',1);save();addressBook()">Remove</button></div>').join('')+'<form onsubmit="event.preventDefault();if($(\'newStreet\').value.trim()){saveAddress({text:$(\'newStreet\').value.trim(),region:$(\'newRegion\').selectedIndex});addressBook()}"><select id="newRegion" aria-label="State">'+options(regions,14)+'</select><input id="newStreet" placeholder="Street and city" required maxlength="180"><button class="pill">Add address</button></form>')
}
function launchExtras(){
 theme(get('easeNight',false));refreshStock();paymentReturn()

 $('query').oninput=searchNow
 $('query').onkeydown=e=>{if(e.key==='Enter')results();if(e.key==='Escape')$('suggestions').hidden=true;if(e.key==='ArrowDown')$('suggestions').querySelector('button')?.focus()}
 document.addEventListener('pointerdown',e=>{if(!$('searchBox').contains(e.target))$('suggestions').hidden=true})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')$('suggestions').hidden=true})
 modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}})
}

const rotation=[11,14,1,17,22,10,15,4,18,23,5,19,6,7]
rotation.push(...arrivals.map((_,i)=>i+24).filter(i=>!discounts[i]))
const basePrices=products.map(p=>p.price)
let currentDay,dealId
function dailyTick(now=Date.now()){
 const local=now+3600000, day=Math.floor(local/86400000)
 const parts=[3600,60,1].map((div,i)=>String(Math.floor((86400-Math.floor(local%86400000/1000))/div)%(i?60:25)).padStart(2,'0'))
 if(day!==currentDay){
  const old=dealId
  if(old!==undefined){products[old].price=basePrices[old];delete discounts[old]}
  currentDay=day
  dealId=rotation[day%rotation.length]
  $('daily').hidden=!products[dealId].active; const p=products[dealId],regular=basePrices[dealId]
  discounts[dealId]=20
  p.price=Math.round(regular*.8)
  $('daily').innerHTML=`<div class="dailyTitle"><span class="bolt"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M14 2 4 14h7l-1 8 10-12h-7z"/></svg> 20% OFF</span><h2>Today’s Deal</h2><button onclick="browse('Deals')">View all deals</button></div>
  <button class="dailyPic" aria-label="View ${p.name}" onclick="details(${dealId})">${art(dealId)}</button>
  <div class="dailyInfo"><button onclick="details(${dealId})">${p.name}</button><small>${p.desc}</small><div class="price">${money(p.price)} <del>${money(regular)}</del></div><b>Save ${money(regular-p.price)}</b></div>
  <div class="dailyAction"><span id="flashStock"></span><div>Ends at midnight WAT</div><div id="clock" role="timer"></div><button class="pill" onclick="add(${dealId},this)">${icon('bag')} Add to cart</button></div>`
  refreshStock();if(old!==undefined){
   if(!menu.hidden)menuContent();show()
   if(modal.open&&['Checkout','Your cart',products[old].name,p.name].includes(modal.querySelector('h2')?.textContent)){
    popup('New daily deal','The daily offer has changed. Please review the current prices before ordering.<button class="pill" onclick="cart()">Review cart</button>')
   }
  }
 }
 $('clock').innerHTML=parts.map((value,i)=>'<span>'+value+'<small>'+['HRS','MIN','SEC'][i]+'</small></span>').join(':')
}
function openDaily(){resetShop();$('daily').scrollIntoView({block:'center'})}
// The backend serves the shop at / or /index.html. Static previews use frontend/.
const preview=/\/(?:frontend|source)\/(index\.html)?$/.test(location.pathname)||location.hostname?.endsWith('.github.io')||location.port==='5500'||location.protocol==='file:'
let serverReady=false,mode='',syncChain=Promise.resolve(),lastSaved='',requestId='',busy=false
async function api(op,body={}){
 if(preview)throw Error('This action needs the ShopEase server.')
 const r=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:false})
 const v=await r.json().catch(()=>{throw Error('Open the ShopEase server on port 8175.')})
 if(!r.ok)throw Error(v.error)
 return v
}
function persist(){
 if(!serverReady)return
 const {name,bag,likes,addresses,recent,avatar}=state
 const snapshot=JSON.stringify({email:who,name,profile:{bag,likes,addresses,recent,avatar}})
 if(!who){put('shopGuest',{bag,likes,recent});return}
 if(lastSaved===snapshot)return
 lastSaved=snapshot
 syncChain=syncChain.then(()=>api('profile',JSON.parse(snapshot))).catch(err=>{lastSaved='';$('storageWarning').hidden=false;$('storageWarning').textContent=err.message})
}
function applyStore(v,initial=false){
 offers=v.coupons||[]
 expressFee=v.expressFee??1500
 myReturns=v.returns||[]
 mode=v.gateway
 if(initial){
  who=v.user?.email||''
  state=Object.assign(guest(),who?v.user.profile:get('shopGuest',{}),{name:v.user?.name||'',orders:v.user?.orders||[]})
  prepare()
  if(who){
   const g=get('shopGuest',{})
   state.likes=[...new Set([...state.likes,...(g.likes||[])])]
   for(const [id,n] of Object.entries(g.bag||{}))state.bag[id]=Math.max(state.bag[id]||0,n)
   put('shopGuest',{})
  }
 }
 if(!initial&&who!==(v.user?.email||'')){location.reload();return}
 state.reviews={}
 for(const r of v.reviews)(state.reviews[r.pid]??=[]).push(r)
 for(const row of v.products){
  const i=row.id
  if(!products[i]){
   products[i]={i,latest:true};featured.unshift(products[i]);specs[i]=row.description;tones[i]='Original'
  }
  Object.assign(products[i],{seller:row.seller,verified:row.verified,bio:row.bio,vendor:row.vendor,logo:row.logo,banner:row.banner,extras:row.extras,name:row.name,desc:row.description,type:row.department,price:row.price,stock:row.stock,active:row.active,photo:row.photo,revision:row.revision})
  basePrices[i]=row.price
  if(i===dealId)products[i].price=Math.round(row.price*.8)
 }
 const allowed=i=>products[i]?.active
 state.likes=state.likes.filter(allowed);state.recent=state.recent.filter(allowed);compareList=compareList.filter(allowed)
 for(const id of Object.keys(state.bag))if(!allowed(Number(id.split('.')[0])))delete state.bag[id]
 if(!initial&&v.user){
  for(const o of v.user.orders)if(state.orders.some(x=>x.id===o.id&&x.status!==o.status)){state.notes.unshift(o.id+' · '+o.status);state.read=false}
  state.orders=v.user.orders
 }
}
async function loadShop(){
 try{
 const v=preview?{
  gateway:'',user:null,reviews:[],
  products:products.map(p=>({id:p.i,name:p.name,description:p.desc,department:p.type,
   price:p.price,stock:8+p.i*7%17,active:1,photo:false,revision:0}))
 }:await api('store')
 applyStore(v,true);serverReady=true
 $('sort').onchange=show;dailyTick();save();spotlight(0);show();launchExtras()
 setInterval(()=>dailyTick(),1000)
 if(preview){
  const notice=$('storageWarning')
  notice.textContent='Storefront preview · Cart and favourites are saved here. Open the full app on port 8175 for accounts and checkout.'
  notice.style.background='#e5f6ef'
  notice.style.color='#074b3c'
  notice.hidden=false
 }else{
 setInterval(syncTracking,15000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncTracking()})
 }
 document.body.classList.remove('loading')
 }catch(e){document.body.classList.remove('loading');$('storageWarning').hidden=false;$('storageWarning').textContent='Shop unavailable. Start the ShopEase server and reload. '+e.message}
}
async function syncTracking(){
 if(busy||document.hidden)return
 try{
 const v=await api('store')
 if(busy)return
 const changed=v.products.some(p=>products[p.id]?.revision!==p.revision)
 applyStore(v);save();refreshStock()
 if(changed){currentDay=undefined;dailyTick();show()}
 if(modal.open&&modal.classList.contains('tracking')&&modal.dataset.snapshot!==orderSnapshot()){
  const top=modal.scrollTop;orders();modal.scrollTop=top
 }
 }catch{message('Could not refresh the store. Check your connection.')}
}
async function writeReview(e,i){
 e.preventDefault()
 if(!who)return profile()
 try{await api('review',{pid:i,stars:Number(e.target.elements.score.value),text:$('comment').value});applyStore(await api('store'));details(i);show()}catch(err){alert(err.message)}
}
async function auth(e,register){
 e.preventDefault()
 const err=$('authError'),btn=e.target.querySelector('button');btn.disabled=true
 try{await api(register?'register':'login',{email:$('email').value,password:$('password').value,name:$('displayName')?.value});location.replace('/')}
 catch(error){err.textContent=error.message;btn.disabled=false}
}
async function switchUser(){await syncChain;await api('logout');location.replace('/')}
async function place(e){
 e.preventDefault()
 if(busy)return
 const region=$('region').selectedIndex,address=$('address').value.trim(),customer=$('customer').value.trim()
 if(!customer||!address){$('payInfo').textContent='Enter your name and address.';return}
 const order={...bill(region,coupon,$('express').checked?'Express':'Standard'),customer,address,region,coupon,bag:{...state.bag},online:$('pay').selectedIndex===1,requestId}
 if($('remember').checked)saveAddress({region,text:address})
 busy=true;$('placeBtn').disabled=true
 try{
 await syncChain
 const r=await api('order',order)
 if(r.url){location.assign(r.url);return}
 await complete(r.id)
 }catch(err){if($('payInfo')){$('payInfo').textContent=err.message;$('placeBtn').disabled=false}else alert(err.message)}
 finally{busy=false}
}
async function complete(id){
 const v=await api('store');applyStore(v)
 const o=state.orders.find(x=>x.id===id)
 if(!o||!['Placed','Packed','In transit','Delivered'].includes(o.status))return orders()
 state.bag={};coupon='';note('Order '+o.id+' confirmed');await syncChain;show();refreshStock()
 popup('Order confirmed','<div class="success">'+mascot(true)+'<h3>Thank you, '+escapeText(o.customer)+'!</h3><p>'+o.id+' · '+money(o.amount)+'</p><small>'+escapeText(o.method)+'</small>'+deliveryScene(o)+'<button class="pill" onclick="orders()">Track order</button></div>')
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)for(let k=0;k<38;k++){
 let c=document.createElement('i');c.className='confetti';c.style.setProperty('--dx',(Math.random()*480-240)+'px');c.style.background=['#fd7a99','#ffc450','#56e2b4','#8776ff'][k%4];c.style.animationDelay=Math.random()*.28+'s';modal.append(c);setTimeout(()=>c.remove(),2000)
 }
}
async function verifyPayment(id){
 try{await api('verify',{id});history.replaceState(null,'','/');await complete(id)}
 catch(err){popup('Payment status',escapeText(err.message)+'<button class="pill" onclick="orders()">My orders</button>')}
}
function paymentReturn(){if(preview)return;const ref=new URLSearchParams(location.search).get('reference');if(ref)verifyPayment(ref)}
function reportItem(pid,k=-1,line=-1){
 if(preview)return popup('Report item','<p>Open the ShopEase server and sign in to send a private report.</p>')
 if(!who)return profile()
 const order=state.orders[k], item=order?.lines[line]
 popup('Report item',`
 <p><strong>${escapeText(item?item.name:products[pid].name)}</strong>
 ${item?'<br>'+escapeText(item.variant)+'<br><small>'+escapeText(order.id)+'</small>':''}</p>
 <form id="reportForm" style="display:grid;gap:14px">
 <label for="issue">What went wrong?</label>
 <select id="issue" required style="width:100%;padding:12px;border-radius:12px">
 <option value="">Choose a reason</option>
 ${['Faulty or damaged','Wrong item','Missing parts','Not as described','Suspicious listing','Other'].map(x=>'<option>'+x+'</option>').join('')}
 </select>
 <label for="issueBody">Details</label>
 <textarea id="issueBody" required rows="5" maxlength="1000" placeholder="Describe the problem, for example where the item is damaged." style="font:inherit;padding:12px;border-radius:12px;resize:vertical;width:100%;box-sizing:border-box"></textarea>
 <small>Only ShopEase staff will see this report. Leave out payment details and passwords.</small>
 <div role="alert" id="issueError"></div>
 <button class="pill" type="submit">Send report</button>
 <button class="secondary" type="button" onclick="${item?'orders()':'details('+pid+')'}">Cancel</button></form>`)
 const form=$('reportForm'), error=$('issueError')
 form.onsubmit=async e=>{
  e.preventDefault()
  const body=$('issueBody').value.trim(), button=form.querySelector('button')
  if(!body){error.textContent='Please describe the problem.';return}
  button.disabled=true
  try{
   const result=await api('report',{pid,oid:order?.id,line,reason:$('issue').value,body})
   if(modal.open&&form.isConnected)popup('Report received','<p>ShopEase received report #'+result.id+' for '+escapeText(item?item.name:products[pid].name)+'.</p><button class="pill" onclick="modal.close()">Done</button>')
  }catch(err){error.textContent=err.message;button.disabled=false}
 }
}
function reportButtons(order,k){
 return (order.lines||[]).map((item,j)=>`<button class="secondary" onclick="reportItem(${Number(item.i)},${k},${j})">Report item · ${escapeText(item.name)} (${escapeText(item.variant)})</button>`).join('')
}
function bagFace(n){
 const color=['','#ef5557','#cba43c','#ffda28','#75d581','#16b87b'][n]
 const mouth=['','M21 39Q29 28 37 39','M23 37Q29 33 35 37','M24 36H34','M21 34Q29 44 37 34','M20 34Q29 50 38 34Z'][n]
 const eyes=n===5?'<path d="M14 28q4-8 8 0m14 0q4-8 8 0"/>':'<path d="M18 24v3m22-3v3" stroke-width="4"/>'
 return `<svg viewBox="0 0 58 56" aria-hidden="true" width="48" height="46"><g fill="none" stroke="#183a35" stroke-width="3" stroke-linecap="round"><path d="M18 18C16 -2 42 -2 40 18"/><path fill="${color}" stroke="none" d="M13 12H45Q50 12 51 18L55 45Q56 52 48 52H10Q2 52 3 45L7 18Q8 12 13 12"/><path d="M12 19h6" stroke="white" opacity=".55"/>${eyes}<path d="${mouth}" fill="${n===5?'#183a35':'none'}"/><path d="M12 33h4m26 0h4" stroke="#ffab9c" stroke-width="4"/></g></svg>`
}
function reviewPicker(){
 return `<fieldset class="bagPick"><legend>How was this item?</legend><div>${['Bad','Poor','Okay','Good','Great'].map((label,i)=>`<label><input required type="radio" name="score" value="${i+1}" aria-label="${i+1} out of 5, ${label}"><span>${bagFace(i+1)}<b>${i+1} ★</b>${label}</span></label>`).join('')}</div></fieldset>`
}
const milestones=['Placed','Packed','In transit','Delivered']
function vehicle(fast){
 const wheels=[26,100].map(x=>`<g transform="translate(${x} 65)"><circle r="13" fill="#183a35"/><circle r="7" fill="#e2f5ec"/><path class="spin" d="M-6 0H6M0-6V6" stroke="#73948a" stroke-width="3"/></g>`).join('')
 const driver=bagFace(5).replace('<svg ',fast?'<svg x="78" y="11" ':'<svg x="27" y="-2" ').replace('width="48" height="46"',fast?'width="32" height="31"':'width="46" height="44"')
 return `<svg class="courier" viewBox="0 -4 128 86" aria-hidden="true"><ellipse cx="63" cy="77" rx="60" ry="4" fill="#173a3522"/>${wheels}<g class="ride">${fast?`<rect x="3" y="9" width="70" height="49" rx="6" fill="#6054db"/><path d="M76 16h29l16 27v17H76Z" fill="#382c99"/><path d="M80 20h22l11 21H80Z" fill="#ddfaff"/>${driver}<path stroke="white" stroke-width="3" d="M15 27H41M10 34H35M19 41H32"/><path fill="#ffe470" d="M49 17L35 36h11l-5 15 20-23H49l6-11Z"/><path stroke="#ffda28" stroke-width="5" d="M114 49h8"/>`:`<path stroke="#21483c" stroke-width="5" fill="none" d="M100 65L86 24H75M20 46V28"/><rect x="2" y="14" width="26" height="25" rx="4" fill="#f4aa46"/><path stroke="#fff1b7" stroke-width="6" d="M15 14v12"/><path d="M7 59Q8 33 53 42L65 58H77L85 29Q102 39 87 65H47L39 56Z" fill="#6855d9"/><path d="M82 58Q99 34 119 58Z" fill="#9586ff"/><path stroke="#183a35" stroke-width="7" stroke-linecap="round" d="M30 42H58M55 42L69 46 70 57H77"/><path stroke="#12835e" stroke-width="5" d="M61 25L69 30 80 23"/>${driver}<circle cx="90" cy="26" r="6" fill="#ffcb55"/>`}</g></svg>`
}
function deliveryScene(o){
 const step=milestones.indexOf(o.status), fast=o.delivery==='Express'
 if(step<0)return ''
 const left=[12.5,37.5,62.5,87.5][step]
 return `<div class="trip ${fast?'priority':''} ${step===3?'arrived':''}">
 <div class="tripTitle"><b>${fast?'Express · Truck':'Standard · Scooter'}</b><strong>${escapeText(o.status)}</strong></div>
 <div class="street" aria-hidden="true" style="--stop:${left}%">
 <svg viewBox="0 0 400 100" preserveAspectRatio="none" width="100%" height="100%"><path d="M0 80L90 0M55 100L167 0M90 0L201 100M265 100L362 0M263 0L391 100M0 29H400" fill="none" stroke="#ffffff" stroke-width="7"/><path d="M210 -10Q175 40 233 110" stroke="#acdff3" stroke-width="19" fill="none"/><path d="M50 83H350" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>
 <div class="route"></div>${milestones.map((s,j)=>`<i class="${step>=j?'passed':''}" style="left:${12.5+25*j}%"></i>`).join('')}${vehicle(fast)}</div>
 <div class="stops">${milestones.map((s,j)=>`<span ${step===j?'aria-current="step"':''}>${s}</span>`).join('')}</div></div>`
}
function orderSnapshot(){return JSON.stringify([state.orders.map(o=>[o.id,o.status,o.payment]),myReturns])}
async function cancelMine(id){
 const order=state.orders.find(o=>o.id===id)
 if(!order||busy||!confirm('Cancel this entire order? '+(order.payment==='Paid'?'ShopEase must process your refund manually.':'This cannot be undone.')))return
 busy=true
 try{
  await api('cancel',{id})
  applyStore(await api('store'));refreshStock();show();orders();message('Order cancelled')
 }catch(err){alert(err.message)}finally{busy=false}
}
function orders(){
 if(!who)return profile()
 popup('My orders',state.orders.map((o,k)=>{
  const cancellable=['Placed','Packed'].includes(o.status)&&['Due','Paid','Test paid'].includes(o.payment)
  return `<section class="panelBox"><small>${escapeText(o.date)} · ${escapeText(o.state)} · #${escapeText(o.id.slice(-7))}</small>
  <h3>${money(o.amount)} · ${escapeText(o.payment)}</h3><p>${escapeText(o.list)}</p>
  ${deliveryScene(o)||'<b>'+escapeText(o.status)+'</b>'}
  <p>${o.delivery==='Express'?'Express':'Standard'} delivery · ${money(o.shipping||0)}</p>
  ${o.payment==='Refund due'?'<p>Cancelled. Contact ShopEase for your refund status.</p>':''}
  ${cancellable?`<button class="secondary cancelMine" onclick="cancelMine(state.orders[${k}].id)">Cancel order</button>`:''}
  ${o.status==='Awaiting payment'?`<button class="secondary" onclick="verifyPayment(state.orders[${k}].id)">Check payment</button>`:''}
  ${o.status==='Cancelled'||o.status==='Failed'?'':reportButtons(o,k)}${returnOptions(o,k)}</section>`
 }).join('')||'No orders yet.','tracking')
 modal.dataset.snapshot=orderSnapshot()
}
loadShop()

;(()=>{
 const bags=[...document.querySelectorAll('.bagFace')].map(face=>({face,gaze:face.querySelector('.gaze')}))
 const quiet=window.matchMedia('(prefers-reduced-motion: reduce)')
 let pointer=null,frame=0
 function paintEyes(){
  frame=0
  for(const {face,gaze} of bags){
   const box=face.getBoundingClientRect()
   let x=0,y=0
   if(pointer&&!quiet.matches&&box.width>0){
    const dx=pointer.x-box.left-box.width*.495
    const dy=pointer.y-box.top-box.height*.57
    const distance=Math.max(box.width*.68,Math.hypot(dx,dy))
    x=4.1*dx/distance
    y=4.1*dy/distance
   }
   gaze.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')')
  }
 }
 function scheduleEyes(){if(!frame)frame=requestAnimationFrame(paintEyes)}
 function rest(){pointer=null;scheduleEyes()}
 function look(e){pointer={x:e.clientX,y:e.clientY};scheduleEyes()}
 document.addEventListener('pointermove',look,{passive:true})
 document.addEventListener('pointerdown',look,{passive:true})
 document.addEventListener('pointerup',e=>{if(e.pointerType==='touch')rest()})
 document.addEventListener('pointercancel',rest)
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)rest()})
 window.addEventListener('blur',rest)
 window.addEventListener('resize',scheduleEyes)
 window.addEventListener('scroll',()=>{if(pointer)scheduleEyes()},{passive:true})
 quiet.addEventListener?.('change',rest)
})()
