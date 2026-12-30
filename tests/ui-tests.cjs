const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const products=require('../backend/seed.json').products.map(p=>({id:p.i,name:p.name,description:p.desc,department:p.type,stock:10,price:p.price,active:1,revision:0}))
const user={email:'test@example.com',name:'Sam',profile:{},orders:[]}
async function check(admin,previewPath){
 const nodes={},cl={toggle(){},remove(){},contains(){return false}}
 const el=id=>nodes[id]??={classList:cl,style:{setProperty(){}},hidden:true,dataset:{},value:'',selectedIndex:0,addEventListener(){},setAttribute(){},showModal(){this.open=true},close(){this.open=false},querySelector(){return this},scrollIntoView(){},focus(){}}
 const document={getElementById:el,body:el('body'),documentElement:el('root'),querySelectorAll:()=>[],querySelector:()=>({outerHTML:'<svg></svg>'}),addEventListener(){}}
 const data={name:'Admin',products,user,reviews:[],orders:[],customers:[],gateway:'',deal:0}
 const context={window:{addEventListener(){},matchMedia:()=>({matches:true}),scrollTo(){}},document,location:{hash:'',search:''},history:{replaceState(){}},crypto,URLSearchParams,console,setTimeout(){},clearTimeout(){},setInterval(){},fetch:async()=>({ok:true,json:async()=>data})}
 if(previewPath){
  context.location.pathname=previewPath
  context.fetch=async()=>{throw Error('Static preview must not call the backend')}
 }
 vm.createContext(context)
 const exec=s=>vm.runInContext(s,context)
 exec(fs.readFileSync(require('node:path').join(__dirname,'..','frontend',admin?'dashboard.js':'storefront.js'),'utf8'))
 await new Promise(r=>setImmediate(r))
 if(admin){
 assert.match(el('screen').innerHTML,/Store overview/)
 for(let n=1;n<=4;n++)exec('go('+n+')')
 exec('product(1)');assert.match(el('edit').innerHTML,/Pocket 35/)
 }else{
 assert.equal(el('grid').innerHTML?.split('<article>').length,50,el('storageWarning').textContent)
 exec('details(8);add(8,null,1,1);cart();checkout()')
 assert.match(el('modal').innerHTML,previewPath?/Storefront preview/:/Place order/)
 assert.equal(exec('total()'),38000)
 exec('orders();profile();comparison();resetShop();searchNow()')
 }
}
check(false).then(()=>check(true)).then(()=>check(false,'/frontend/index.html')).then(()=>check(false,'/SHOPYEASE/frontend/index.html')).then(()=>console.log('Server and static UI checks passed with simulated DOM')).catch(e=>{console.error(e);process.exitCode=1})
