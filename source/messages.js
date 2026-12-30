/* Shared customer and seller inbox. Only poll while the conversation is visible. */
async function shopImage(file){
 if(!file)return ''
 if(file.size>1000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Use a PNG, JPEG or WebP up to 1 MB.')
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=()=>reject(Error('Could not read photo.'))
  reader.readAsDataURL(file)
 })
}
function openMessages(peer){
 const seller=location.pathname==='/vendor'
 if(!seller&&!who)return profile()
 const escape=seller?esc:escapeText
 const box=seller?$('edit'):modal
 const body='<div id="mailbox" style="text-align:left"></div>'
 if(seller)dialog('Messages',body)
 else popup('Messages',body)
 const panel=$('mailbox')
 const live=()=>box.open&&panel.isConnected
 const date=t=>new Date(t).toLocaleString('en-GB',{dateStyle:'short',timeStyle:'short'})
 panel.innerHTML='<p>Loading messages…</p>'
 let last='',before,loading=false
 async function read(older=false){
  if(!live())return
  if(loading||document.hidden){setTimeout(read,4000);return}
  loading=true
  try{
   const data=await api('chat',{peer,before:older?before:undefined})
   if(!live())return
   if(!peer){
    const key=JSON.stringify(data.threads)
    if(key!==last)panel.innerHTML=data.threads.map(t=>`<button style="display:block;width:100%;text-align:left;padding:14px;border-bottom:1px solid #97aea766;overflow-wrap:anywhere" onclick="openMessages(${t.id})"><b>${escape(t.name)}</b><small style="display:block">${date(t.created)}</small>${escape(t.body.slice(0,100))}</button>`).join('')||'<p>No conversations yet.</p>'+(seller?'':'<small>Choose Message seller on a vendor product to start a chat.</small>')
    last=key
   }else{
    if(!panel.querySelector('form')){
     panel.innerHTML=`<button type="button" onclick="openMessages()">← All messages</button><h3>${escape(data.name)}</h3>
      <button id="olderMail" hidden>Earlier messages</button>
      <div id="mailLog" role="log" style="height:clamp(160px,40vh,420px);overflow:auto;padding:8px"></div>
      <form style="display:flex;gap:8px"><input aria-label="Message" required maxlength="1000" placeholder="Write a message…" style="flex:1;min-width:0"><button class="${seller?'primary':'pill'}">Send</button></form><small role="alert" id="mailError"></small>`
     $('olderMail').onclick=()=>{if(!loading)read(true)}
     panel.querySelector('form').onsubmit=async e=>{
      e.preventDefault()
      const input=e.target.querySelector('input'),button=e.target.querySelector('button')
      if(!input.value.trim()||button.disabled)return
      button.disabled=true;input.readOnly=true
      try{
       const r=await api('chat',{peer,body:input.value})
       if(live()){input.value='';paint(r.messages,false);$('mailError').textContent=''}
      }catch(err){if(live())$('mailError').textContent=err.message}
      finally{button.disabled=false;input.readOnly=false;input.focus()}
     }
    }
    paint(data.messages,older)
   }
  }catch(err){
   if(live()){const warning=panel.querySelector('#mailError')||panel;warning.textContent=err.message}
   return
  }finally{loading=false}
  if(live()&&!older)setTimeout(()=>read(),4000)
 }
 function paint(messages,older){
  const log=$('mailLog'),bottom=log.scrollHeight-log.scrollTop-log.clientHeight<45
  const added=messages.filter(m=>!log.querySelector('[data-mid="'+m.id+'"]'))
  if(!added.length&&log.children.length)return
  const height=log.scrollHeight
  log.insertAdjacentHTML(older?'afterbegin':'beforeend',added.map(m=>`<div data-mid="${m.id}" style="margin:6px 0;max-width:84%;width:fit-content;padding:10px 14px;overflow-wrap:anywhere;border-radius:16px;${m.mine?'margin-left:auto;background:#12684f;color:white':'background:#eaf1ed;color:#123b30'}">${escape(m.body)}<small style="display:block;color:inherit;opacity:.75;font-size:11px">${date(m.created)}</small></div>`).join(''))
  if(!before||older){before=messages[0]?.id;$('olderMail').hidden=messages.length<100}
  if(older)log.scrollTop+=log.scrollHeight-height
  else if(bottom||added.at(-1)?.mine)log.scrollTop=log.scrollHeight
 }
 read()
}
