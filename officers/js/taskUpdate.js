(function(window){
'use strict';

const API_URL='https://script.google.com/macros/s/AKfycbzUsKjvq40h3Fowvz8UzqR3hRhY8q0TfF4jvn9c3G1rxFlGyB9J_oYEIxrlmW0cSSLxIw/exec';
const STATUS_OPTIONS=['Not Started','In Progress','Partially Completed','Completed','On Hold','Waiting for Information','Under Review'];
const PRIORITY_OPTIONS=['Critical','High','Normal'];

function apiUrl(){return window.SEP_API_URL||API_URL;}
function q(n){return new URLSearchParams(location.search).get(n)||'';}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c));}
function session(){return window.SEPAuth?.getSession?.()||null;}


function idOf(t){return String(t?.['Task ID']??t?.taskId??t?.ID??t?.['क्रमांक']??'').trim();}

function findTask(x,wanted){
  const target=String(wanted).trim().toLowerCase(), list=[];
  function walk(v){
    if(!v)return;
    if(Array.isArray(v)){v.forEach(walk);return;}
    if(typeof v==='object'){
      if(idOf(v))list.push(v);
      ['task','data','tasks','rows','master'].forEach(k=>{if(v[k]&&v[k]!==v)walk(v[k]);});
    }
  }
  walk(x);
  return list.find(t=>idOf(t).toLowerCase()===target)||null;
}

async function loadTask(taskId){
  let d=await window.SEPAuth.request('task',{taskId});
  let t=findTask(d,taskId);
  if(t)return t;
  d=await window.SEPAuth.request('mastertasks');
  t=findTask(d,taskId);
  if(!t)throw new Error('Task not found for ID: '+taskId);
  return t;
}

function styles(){
 if(document.getElementById('sep-write-css'))return;
 const s=document.createElement('style');s.id='sep-write-css';s.textContent=`
 body{margin:0;font-family:Segoe UI,Arial,sans-serif;background:linear-gradient(180deg,#f6f9fe,#eef3f9);color:#122033}
 .wrap{min-height:100vh;padding:16px}.header{background:linear-gradient(135deg,#0b3d91,#154ca8);color:#fff;padding:20px;border-radius:20px}
 .panel{max-width:1000px;margin:18px auto;background:#fff;border:1px solid #d9e2ef;border-radius:20px;padding:18px;box-shadow:0 14px 40px rgba(10,30,70,.08)}
 .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.full{grid-column:1/-1}
 label{font-weight:800;font-size:.85rem;color:#475569}input,select,textarea{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #d9e2ef;border-radius:12px;font-size:1rem;margin-top:6px}textarea{min-height:100px}
 .btn{border:0;border-radius:12px;padding:11px 16px;background:#0b3d91;color:#fff;font-weight:800;cursor:pointer;text-decoration:none;display:inline-block}
 .ghost{background:#fff;color:#0b3d91;border:1px solid #d9e2ef}.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
 .msg{margin-top:12px;font-weight:800;white-space:pre-wrap}.ok{color:#198754}.err{color:#dc3545}
 .note{background:#f8fbff;border:1px solid #e6edf7;border-radius:14px;padding:12px;margin-bottom:16px;line-height:1.5}
 @media(max-width:700px){.grid{grid-template-columns:1fr}.full{grid-column:auto}}
 `;document.head.appendChild(s);
}

async function write(payload){
  // CRITICAL: do NOT use application/json here.
  // application/json causes a browser CORS preflight (OPTIONS) to Apps Script.
  // text/plain is a CORS simple request and Apps Script still receives the
  // complete JSON string in e.postData.contents.
  const r=await fetch(apiUrl(),{
    method:'POST',
    headers:{'Content-Type':'text/plain;charset=UTF-8'},
    body:JSON.stringify(payload),
    redirect:'follow',
    cache:'no-store'
  });
  const text=await r.text();
  let d=null;try{d=JSON.parse(text);}catch(e){}
  if(!r.ok)throw new Error((d&&d.error)||('Save request failed (HTTP '+r.status+')'));
  if(!d)throw new Error('Backend returned a non-JSON response: '+text.slice(0,250));
  if(!d.ok)throw new Error(d.error||d.message||'Backend rejected the update');
  return d;
}

async function updateTask(ev){
  if(ev && typeof ev.preventDefault === 'function') ev.preventDefault();

  const form=document.getElementById('f');
  const msg=document.getElementById('msg');
  if(!form || !msg) return false;

  msg.className='msg';
  msg.textContent='Saving…';

  const s=session();
  if(!s || !s.token){
    msg.className='msg err';
    msg.textContent='Session expired. Please reload and login again.';
    return false;
  }

  const tid=q('taskId')||q('id');
  if(!tid){
    msg.className='msg err';
    msg.textContent='No Task ID supplied.';
    return false;
  }

  const mode=String(window.SEP_TASK_MODE||'edit').toLowerCase()==='status'?'status':'edit';
  const fd=new FormData(form);

  const payload={
    action: mode==='status' ? 'updatestatus' : 'updatetask',
    token:s.token,
    taskId:tid,
    status:String(fd.get('status')||''),
    progress:String(fd.get('progress')||''),
    remarks:String(fd.get('remarks')||'')
  };

  if(mode==='edit'){
    payload.task={
      taskId:tid,
      task:String(fd.get('task')||''),
      officer:String(fd.get('officer')||''),
      section:String(fd.get('section')||''),
      priority:String(fd.get('priority')||'Normal'),
      taskDate:String(fd.get('taskDate')||''),
      targetDate:String(fd.get('targetDate')||''),
      status:String(fd.get('status')||''),
      progress:String(fd.get('progress')||''),
      remarks:String(fd.get('remarks')||'')
    };
  }

  try{
    const result=await write(payload);
    msg.className='msg ok';
    msg.textContent=result.message||'Updated successfully.';
    return true;
  }catch(err){
    console.error('SEP update error',err);
    msg.className='msg err';
    msg.textContent='UPDATE FAILED: '+(err.message||String(err));
    return false;
  }
}

// Expose the exact handler name for any direct HTML invocation.
window.updateTask=updateTask;

function render(root,t,mode){
 const tid=idOf(t)||q('taskId');
 const status=String(t.Status??t['स्थिति']??'Not Started');
 const priority=window.SEPReview.priority(t);
 const title=String(t.Task??t['कार्य']??t.Title??'');
 const officer=String(t.Officer??t['संबंधित पदाधिकारी']??'');
 const section=String(t.Section??'');
 const taskDate=String(t['Task Date']??t['इंट्री की तिथि']??'');
 const target=String(t['Target Date']??t['लक्ष्य तिथि']??t['Due Date']??'');
 const progress=String(t['Progress %']??t.Progress??'');
 const remarks=String(t.Remarks??t['अभ्युक्ति']??'');
 root.innerHTML=`<div class="wrap"><div class="header"><h1>Secretary Executive Portal</h1><p>${mode==='status'?'Update task status':'Edit task details'}</p></div>
 <div class="panel"><div class="note"><strong>Task ID:</strong> ${esc(tid)}<br><strong>Current Task:</strong> ${esc(title)}<br><strong>Officer:</strong> ${esc(officer)}</div>
 <form id="f"><div class="grid">
 <div class="full"><label>Task</label><textarea name="task" ${mode==='status'?'readonly':''}>${esc(title)}</textarea></div>
 <div><label>Officer</label><select name="officer" id="editOfficer" ${mode==='status'?'disabled':''}>
 <option value="${esc(officer)}">${esc(officer||'Select Officer')}</option></select></div>
 <div><label>Section</label><select name="section" id="editSection" ${mode==='status'?'disabled':''}>
 <option value="">Select Section</option>
 ${window.SEPReview.SECTIONS.map(x=>`<option value="${esc(x)}" ${window.SEPReview.section(section)===x?'selected':''}>${esc(x)}</option>`).join('')}
 </select></div>
 <div><label>Priority</label><select name="priority" ${mode==='status'?'disabled':''}>${PRIORITY_OPTIONS.map(x=>`<option value="${esc(x)}" ${x===priority?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
 <div><label>Status</label><select name="status">${STATUS_OPTIONS.map(x=>`<option value="${esc(x)}" ${x===status?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
 <div><label>Task Date</label><input name="taskDate" value="${esc(taskDate)}" ${mode==='status'?'readonly':''}></div>
 <div><label>Target Date</label><input name="targetDate" value="${esc(target)}" ${mode==='status'?'readonly':''}></div>
 <div><label>Progress %</label><input name="progress" value="${esc(progress)}"></div>
 <div class="full"><label>Remarks</label><textarea name="remarks">${esc(remarks)}</textarea></div>
 </div><div class="actions"><button class="btn" type="submit">${mode==='status'?'Update Status':'Update Task'}</button><a class="btn ghost" href="index.html">Back to Dashboard</a></div><div id="msg" class="msg"></div></form></div></div>`;


 const sectionSelect=root.querySelector('#editSection');
 const canon=window.SEPReview.section(section);
 if(section&&!window.SEPReview.SECTIONS.includes(canon)){
  sectionSelect.insertAdjacentHTML('beforeend','<option value="'+esc(section)+'">'+esc(section)+' (legacy)</option>');
  sectionSelect.value=section;
 }
 const officerSelect=root.querySelector('#editOfficer');
 (async()=>{
  if(mode==='status')return;
  try{
   const users=await window.SEPAuth.fetchUsers();
   const names=[...new Set(users.filter(x=>String(x.Active||'Yes').toLowerCase()==='yes').map(x=>String(x.Name||'').trim()).filter(Boolean))];
   officerSelect.innerHTML='<option value="">Select Officer</option>'+names.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');
   if(officer&&!names.includes(officer))officerSelect.insertAdjacentHTML('beforeend','<option value="'+esc(officer)+'">'+esc(officer)+' (legacy)</option>');
   if(officer)officerSelect.value=officer;
  }catch(e){officerSelect.innerHTML='<option value="'+esc(officer)+'">'+esc(officer)+' (legacy)</option>';}
 })();
 const form=root.querySelector('#f');
 form.onsubmit=null;
 form.addEventListener('submit',updateTask);
}

async function boot(){
 styles();const root=document.getElementById('sepRoot');if(!root)return;
 const s=session(),mode=String(window.SEP_TASK_MODE||'edit').toLowerCase()==='status'?'status':'edit';
 if(!s){window.SEPAuth.renderLogin('sepRoot',{title:mode==='status'?'Update Task Status':'Edit Task',subtitle:'Login with your departmental account to continue.',onLogin:boot});return;}
 const tid=q('taskId')||q('id');
 if(!tid){root.innerHTML='<div class="wrap"><div class="panel">No Task ID supplied.</div></div>';return;}
 root.innerHTML='<div class="wrap"><div class="panel">Loading task…</div></div>';
 try{const t=await loadTask(tid);render(root,t,mode);}
 catch(e){root.innerHTML=`<div class="wrap"><div class="header"><h1>Secretary Executive Portal</h1></div><div class="panel"><div class="msg err">${esc(e.message||'Unable to load task.')}</div><div class="actions"><a class="btn ghost" href="index.html">Back to Dashboard</a></div></div></div>`;}
}

document.addEventListener('DOMContentLoaded',boot);
})(window);