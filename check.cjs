const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
process.env.SHOP_DATA=fs.mkdtempSync(path.join(os.tmpdir(),'ease-'))
process.env.PORT='18176';delete process.env.PUBLIC_ORIGIN;delete process.env.CODESPACES
process.env.PAYSTACK_SECRET_KEY='sk_test_fake'
const {server,db,origin,setup}=require('./app.cjs')
async function main(){
 await new Promise((res,rej)=>server.once('error',rej).listen(18176,'127.0.0.1',res))
 const sessions={}
 async function send(user,op,body={},expected=200){
 const res=await fetch(origin+'/api/'+op,{method:'POST',headers:{'Content-Type':'application/json',origin,cookie:sessions[user]||''},body:JSON.stringify(body)})
 const v=await res.json();assert.equal(res.status,expected,op+' '+JSON.stringify(v).slice(0,150))
 if(res.headers.get('set-cookie'))sessions[user]=res.headers.get('set-cookie').split(';')[0]
 return v
 }
 for(const url of ['/','/admin','/admin.js','/shop.js','/bag.png'])assert.equal((await fetch(origin+url)).status,200)
 const creds={email:'a@example.com',name:'Test',password:require('node:crypto').randomUUID()}
 await send('a','admin/register',creds,403)
 await send('a','admin/register',{...creds,setup})
 await send('a','admin/register',{...creds,setup},403)
 creds.email='c@example.com'
 await send('c','register',{...creds,role:'admin'})
 await send('c','admin/dashboard',{},401)
 await send('c','profile',{email:creds.email,name:'Sam',profile:{avatar:'',addresses:[{region:14,text:'Street'}],bag:{8:1},likes:[8],recent:[8]}})
 await send('c','review',{pid:8,text:'Good',stars:4})
 const store=await send('c','store')
 assert.equal(store.products.length,49);assert.equal(store.reviews.length,1);assert.equal(store.user.name,'Sam')
 const order={bag:{'8.1.1':1},region:14,amount:35700,coupon:'EASE10',address:'Street',customer:'Samuel',requestId:'order1'}
 await send('c','order',{...order,amount:1},409)
 await send('c','order',{...order,bag:{8:100}},409)
 let {id}=await send('c','order',order)
 assert.equal((await send('c','order',order)).id,id)
 let panel=await send('a','admin/dashboard')
 assert.equal(panel.orders.length,1);assert.equal(panel.products[8].stock,store.products[8].stock-1)
 assert.equal(panel.customers.length,1)
 await send('a','admin/advance',{id,from:'Placed',to:'Delivered'},400)
 for(let [from,to] of [['Placed','Packed'],['Packed','In transit'],['In transit','Delivered']]){
 await send('a','admin/advance',{id,from,to})
 assert.equal((await send('c','store')).user.orders[0].status,to)
 }
 const cancelled=await send('c','order',{...order,requestId:'cancel'})
 await send('a','admin/advance',{id:cancelled.id,from:'Placed',to:'Cancelled'})
 assert.equal((await send('c','store')).products[8].stock,panel.products[8].stock)
 await send('a','admin/product',{...panel.products[8],image:'',stock:15},409)
 await send('a','admin/product',{...panel.products[9],image:'',stock:11,price:60000})
 await send('a','admin/product',{id:null,name:'New item',description:'Test product',price:400,stock:1,department:'Home',image:'data:image/png;base64,AA=='})
 const changed=await send('c','store');assert.equal(changed.products[9].price,60000);assert.equal(changed.products.length,50)
 const last={...order,bag:{49:1},amount:1860,requestId:'last'}
 await send('c','order',last);await send('c','order',{...last,requestId:'soldout'},409)
 await send('a','admin/moderate',{id:panel.reviews[0].id});assert.equal((await send('c','store')).reviews.length,0)
 await send('d','register',{...creds,email:'d@example.com'});assert.equal((await send('d','store')).user.orders.length,0)
 let ref,wrong=true;const real=fetch
 global.fetch=async(url,options)=>{if(!url.startsWith('https://api.paystack.co/'))return real(url,options)
 if(options.body)ref=JSON.parse(options.body).reference
 return {ok:true,json:async()=>({status:true,data:{domain:'test',reference:ref,status:'success',currency:'NGN',amount:wrong?1:3570000,authorization_url:'https://checkout.paystack.com/test'}})}}
 await send('c','order',{...order,requestId:'pay',online:true});await send('c','verify',{id:ref},409);wrong=false
 await send('c','verify',{id:ref});await send('c','verify',{id:ref})
 assert.equal((await send('c','store')).user.orders.find(x=>x.id===ref).payment,'Test paid')
 await send('c','logout');await send('c','order',order,401);await send('c','login',creds)
 assert.equal((await send('c','store')).user.orders.length,4)
 console.log('Passed HTTP and SQLite checks, including customer and admin workflows and simulated Paystack verification.')
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.close();db.close()})
