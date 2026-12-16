(function(window){
'use strict';
const API=window.SEP_API_URL||'https://script.google.com/macros/s/AKfycbzUsKjvq40h3Fowvz8UzqR3hRhY8q0TfF4jvn9c3G1rxFlGyB9J_oYEIxrlmW0cSSLxIw/exec';
const OWNER='osd';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function isOwner(s){return !!(s&&s.role==='Admin'&&String(s.username||'').trim().toLowerCase()===OWNER);}
async function post(action,fields){
 const r=await fetch(API,{method:'POST',body:new URLSearchParams(Object.assign({action},fields)),redirect:'follow'});
 const data=await r.json();
 if(!r.ok||!data||data.ok===false)throw Error((data&&data.error)||'Request failed');
 return data;
}
function close(){document.getElementById('sepOwnerPanel')?.remove();}
function panel(title,body){
 close();
 const m=document.createElement('div');m.id='sepOwnerPanel';m.className='modal open';
 m.innerHTML='<div class="backdrop"></div><div class="modal-card" style="max-width:880px;padding:20px"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><h3>'+esc(title)+'</h3><button type="button" class="sep-btn ghost" id="sepOwnerClose">Close ✕</button></div><div id="sepOwnerPanelBody">'+body+'</div><p id="sepOwnerFeedback" style="color:#b42318;font-weight:700"></p></div>';
 document.body.appendChild(m);
 m.querySelector('#sepOwnerClose').onclick=close;
 m.querySelector('.backdrop').onclick=close;
 return m;
}
async function withOwner(action){
 let session=window.SEPAuth?.getSession?.();
 if(isOwner(session))return action(session);
 const dialog=panel('OSD authorization','<p>Only the designated OSD Admin account may archive or restore tasks.</p><label>Officer account</label><input class="sep-input" id="sepOwnerUser" value="osd" readonly style="width:100%"><label>Password</label><input class="sep-input" id="sepOwnerPassword" type="password" autocomplete="current-password" style="width:100%"><div class="sep-actions"><button class="sep-btn" id="sepOwnerLogin">Authorize</button></div>');
 const pass=dialog.querySelector('#sepOwnerPassword');
 dialog.querySelector('#sepOwnerLogin').onclick=async()=>{
  const msg=dialog.querySelector('#sepOwnerFeedback'),btn=dialog.querySelector('#sepOwnerLogin');
  btn.disabled=true;msg.textContent='';
  try{
   const data=await post('auth',{username:OWNER,password:pass.value});
   if(!isOwner(data.session))throw Error('Only designated OSD Admin may proceed.');
   window.SEPAuth.setSession(data.session);
   close();await action(data.session);
  }catch(e){msg.textContent=e.message||String(e);}finally{btn.disabled=false;pass.value='';}
 };
 pass.addEventListener('keydown',e=>{if(e.key==='Enter')dialog.querySelector('#sepOwnerLogin').click();});
 pass.focus();
}
function changed(){window.dispatchEvent(new CustomEvent('sep:tasksChanged'));}
async function archive(taskId){
 if(!taskId)return;
 await withOwner(async session=>{
  const dialog=panel('Hide / Archive Task','<p>Task <strong>'+esc(taskId)+'</strong> will disappear from the active Master Task Register but remain recoverable in the Secretary Sheet and AuditLog.</p><div class="sep-actions"><button class="sep-btn" id="sepOwnerConfirm">Archive Task</button><button class="sep-btn ghost" id="sepOwnerCancel">Cancel</button></div>');
  dialog.querySelector('#sepOwnerCancel').onclick=close;
  dialog.querySelector('#sepOwnerConfirm').onclick=async()=>{
   if(!confirm('Archive '+taskId+'? This does not permanently delete the task.'))return;
   const btn=dialog.querySelector('#sepOwnerConfirm');btn.disabled=true;
   try{await post('archivetask',{token:session.token,taskId});close();changed();}
   catch(e){dialog.querySelector('#sepOwnerFeedback').textContent=e.message||String(e);btn.disabled=false;}
  };
 });
}
async function manager(){
 await withOwner(async session=>{
  const dialog=panel('Archived Tasks — OSD Only','<p>Loading archived tasks…</p>');
  try{
   const data=await post('archivedtasks',{token:session.token});
   const rows=Array.isArray(data.tasks)?data.tasks:[];
   const host=dialog.querySelector('#sepOwnerPanelBody');
   host.innerHTML='<p>'+rows.length+' archived task(s). Restore any item to return it to the register.</p><div style="overflow:auto"><table class="dtable" id="sepArchivedTable"><thead><tr><th>Task ID</th><th>Task</th><th>Officer</th><th>Section</th><th>Archived on</th><th>Action</th></tr></thead><tbody></tbody></table></div>';
   for(const t of rows){
    const tr=document.createElement('tr');
    for(const val of [t.taskId,t.task,t.officer,t.section,t.archivedOn]){
     const td=document.createElement('td');td.textContent=String(val??'');tr.appendChild(td);
    }
    const td=document.createElement('td'),btn=document.createElement('button');btn.className='sep-btn';btn.textContent='Restore';
    btn.onclick=async()=>{
     if(!confirm('Restore '+t.taskId+' to the Master Task Register?'))return;
     btn.disabled=true;
     try{await post('restoretask',{token:session.token,taskId:t.taskId});tr.remove();changed();}
     catch(e){dialog.querySelector('#sepOwnerFeedback').textContent=e.message||String(e);btn.disabled=false;}
    };
    td.appendChild(btn);tr.appendChild(td);host.querySelector('tbody').appendChild(tr);
   }
  }catch(e){dialog.querySelector('#sepOwnerFeedback').textContent=e.message||String(e);}
 });
}
window.SEPArchive={archive,manager,close,isOwner,post};
})(window);
