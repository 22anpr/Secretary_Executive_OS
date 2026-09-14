(function(){
'use strict';
const PASSWORD='Bihar@SEP';
const API = 'https://script.google.com/macros/s/AKfycbz3kzwWx6_i29wupH2fnuLh8_yo5VONQmN0CK27PYFT72p8i2k3b1_5O_n4Tpfj6ZrgPQ/exec';
const state={dashboard:{settings:{},sections:{}},master:[],page:'home',q:'',filter:'all',timer:null,visible:[],selected:null};
const BUCKETS = {
  done:  { l:'Completed', c:'t', e:'✅' },
  over:  { l:'Overdue',  c:'m', e:'🟤' },
  crit:  { l:'Critical', c:'r', e:'🔴' },
  high:  { l:'High',     c:'o', e:'🟠' },
  att:   { l:'Attention',c:'y', e:'🟡' },
  track: { l:'On Track', c:'g', e:'🟢' },
  unk:   { l:'Unknown',  c:'s', e:'⚪' }
};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=(v,d='')=>(v===undefined||v===null||String(v).trim()==='')?d:String(v);

function styles(){
 if($('#sep-css')) return;
 const css=document.createElement('style'); css.id='sep-css';
 css.textContent=`
:root{--p:#0b3d91;--p2:#154ca8;--txt:#122033;--mut:#64748b;--bd:#d9e2ef;--sh:0 14px 40px rgba(10,30,70,.10);--sh2:0 8px 24px rgba(10,30,70,.08);--g:#198754;--t:#087f75;--o:#fd7e14;--r:#dc3545;--m:#6b1f1f;--y:#f0c431;--s:#8b95a7}
*{box-sizing:border-box} body{margin:0;font-family:Segoe UI,Arial,sans-serif;background:linear-gradient(180deg,#f6f9fe,#eef3f9);color:var(--txt)}
#login{position:fixed;inset:0;background:linear-gradient(135deg,var(--p),#142954 58%, #0b7ca8);display:flex;align-items:center;justify-content:center;z-index:9999}
#login .box{width:min(440px,92vw);background:rgba(255,255,255,.95);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.35);border-radius:22px;padding:28px 26px 24px;box-shadow:0 30px 70px rgba(0,0,0,.25);text-align:center}
#login h1{margin:4px 0 6px;font-size:1.9rem;line-height:1.15;color:var(--p)} #login p{margin:8px 0 0;color:var(--mut)}
#pw{width:100%;margin-top:18px;padding:14px;border:1px solid var(--bd);border-radius:14px;font-size:1rem;outline:none;background:#fff} #pw:focus{border-color:#1f7ae0;box-shadow:0 0 0 4px rgba(13,110,253,.12)}
#login button{margin-top:14px;width:100%;padding:12px 16px;border:0;border-radius:14px;background:linear-gradient(135deg,var(--p),var(--p2));color:#fff;font-weight:700;cursor:pointer;box-shadow:var(--sh2)}
#err{min-height:1.2em;color:var(--r);font-size:.95rem;margin-top:10px}
#app{max-width:1400px;margin:0 auto;padding:16px}
.sep-header{background:linear-gradient(135deg,var(--p),#10306a 55%, #144f94);color:#fff;border-radius:22px;padding:18px 20px;box-shadow:var(--sh);position:sticky;top:12px;z-index:50}
.sep-header h1{margin:0;font-size:1.55rem;line-height:1.2} #updated{margin-top:6px;color:rgba(255,255,255,.88);font-size:.94rem}
nav{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0 16px}
nav button{border:1px solid var(--bd);background:#fff;color:var(--txt);border-radius:999px;padding:10px 14px;font-weight:700;cursor:pointer;box-shadow:0 4px 16px rgba(10,30,70,.05)}
nav button.sep-active{background:linear-gradient(135deg,var(--p),var(--p2));color:#fff;border-color:transparent}
nav button.sep-logout{background:#fff6f6;color:var(--r);border-color:#ffd0d5}
.sep-hero,.sep-panel,.sep-card,.sep-kpi,.sep-alert,.sep-detail{background:#fff;border:1px solid var(--bd);border-radius:18px;box-shadow:var(--sh2)}
.sep-hero{padding:20px;margin-bottom:16px}
.sep-hero h2{margin:0 0 8px;font-size:1.45rem;color:var(--p)} .sep-hero p{margin:0;color:var(--mut);line-height:1.55}
.sep-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
.sep-btn{border:0;border-radius:14px;padding:11px 14px;font-weight:700;cursor:pointer;color:#fff;background:linear-gradient(135deg,var(--p),var(--p2));box-shadow:var(--sh2)}
.sep-btn.ghost{background:#fff;color:var(--p);border:1px solid var(--bd)}
.sep-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:16px 0}
.sep-kpi{padding:14px;position:relative;overflow:hidden}.sep-kpi:before{content:'';position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--c,var(--p))}
.sep-kpi .l{font-size:.82rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--mut)} .sep-kpi .v{margin-top:7px;font-size:1.6rem;font-weight:900;color:var(--p)}
.sep-kpi.m{--c:var(--m)} .sep-kpi.r{--c:var(--r)} .sep-kpi.o{--c:var(--o)} .sep-kpi.y{--c:var(--y)} .sep-kpi.g{--c:var(--g)} .sep-kpi.t{--c:var(--t)} .sep-kpi.s{--c:var(--s)}
.sep-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.sep-card{padding:16px;cursor:pointer}.sep-card:hover{transform:translateY(-1px)}
.sep-card .t{font-weight:900;margin-bottom:8px}.sep-card .m{color:var(--mut);font-size:.93rem;line-height:1.5}
.sep-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font-size:.82rem;font-weight:800;margin-top:10px;border:1px solid transparent}
.sep-chip.g{background:#eaf7ef;color:var(--g);border-color:#c8efd6} .sep-chip.o{background:#fff3e7;color:var(--o);border-color:#ffd8b0}
.sep-chip.y{background:#fff9dd;color:#9b7800;border-color:#f2e0a3} .sep-chip.r{background:#ffecee;color:var(--r);border-color:#ffc7ce}
.sep-chip.m{background:#f7e7e7;color:var(--m);border-color:#e3bcbc} .sep-chip.s{background:#f3f5f8;color:#64748b;border-color:#e2e8f0}
.sep-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.sep-list-item{border:1px solid #e2e9f5;background:linear-gradient(180deg,#fff,#fbfdff);border-radius:18px;padding:14px}
.sep-list-item .n{font-weight:900;color:var(--p);margin-bottom:8px}.sep-list-item .t{line-height:1.55}
.sep-toolbar{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;align-items:center}
.sep-input{width:min(100%,480px);padding:13px 14px;border-radius:14px;border:1px solid var(--bd);background:#fff;outline:none;font-size:1rem}
.sep-input:focus{border-color:#1f7ae0;box-shadow:0 0 0 4px rgba(13,110,253,.10)}
.sep-filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.sep-filter{padding:8px 12px;border-radius:999px;border:1px solid var(--bd);background:#fff;font-weight:800;cursor:pointer;color:var(--txt)}
.sep-filter.active{background:linear-gradient(135deg,var(--p),var(--p2));color:#fff;border-color:transparent}
.sep-table-wrap{overflow:auto;border:1px solid var(--bd);border-radius:18px;background:#fff;box-shadow:var(--sh2)}
.sep-table{width:100%;min-width:980px;border-collapse:separate;border-spacing:0}
.sep-table thead th{position:sticky;top:0;background:#f8fbff;color:var(--p);font-size:.88rem;text-transform:uppercase;letter-spacing:.07em;padding:14px 12px;border-bottom:1px solid var(--bd);z-index:2;text-align:left}
.sep-table tbody td{padding:13px 12px;border-bottom:1px solid #edf2f8;vertical-align:top}
.sep-table tbody tr{cursor:pointer;transition:background .15s ease}
.sep-table tbody tr:hover{background:#f8fbff}
.sep-table tbody tr.over{box-shadow:inset 4px 0 0 var(--m)} .sep-table tbody tr.crit{box-shadow:inset 4px 0 0 var(--r)}
.sep-table tbody tr.high{box-shadow:inset 4px 0 0 var(--o)} .sep-table tbody tr.att{box-shadow:inset 4px 0 0 var(--y)}
.sep-table tbody tr.track{box-shadow:inset 4px 0 0 var(--g)} .sep-table tbody tr.done{box-shadow:inset 4px 0 0 var(--t);background:#f0fdfa} .sep-table tbody tr.unk{box-shadow:inset 4px 0 0 var(--s)}
.badge{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font-size:.82rem;font-weight:900;border:1px solid transparent}
.badge.m{background:#f7e7e7;color:var(--m);border-color:#e3bcbc}.badge.r{background:#ffecee;color:var(--r);border-color:#ffc7ce}
.badge.o{background:#fff3e7;color:var(--o);border-color:#ffd8b0}.badge.y{background:#fff9dd;color:#9b7800;border-color:#f2e0a3}
.badge.g{background:#eaf7ef;color:var(--g);border-color:#c8efd6}.badge.t{background:#e6fffb;color:var(--t);border-color:#99f6e4}.badge.s{background:#f3f5f8;color:#64748b;border-color:#e2e8f0}
.empty{padding:20px;text-align:center;color:var(--mut);background:#fff;border:1px dashed #cfd9ea;border-radius:18px}
.error{background:#fff6f6;border:1px solid #ffc8d0;color:var(--r);border-radius:18px;padding:16px}
.alerts{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.alert{padding:14px;cursor:pointer}.alert .h{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.alert .t{margin-top:8px;font-weight:800;line-height:1.5}.alert .m{color:var(--mut);margin-top:8px;font-size:.92rem}
.modal{position:fixed;inset:0;z-index:10000;display:none}.modal.open{display:block}.backdrop{position:absolute;inset:0;background:rgba(8,18,36,.48);backdrop-filter:blur(2px)}
.modal-card{position:relative;width:min(720px,calc(100vw - 28px));max-height:calc(100vh - 28px);margin:14px auto;background:#fff;border-radius:22px;box-shadow:0 25px 70px rgba(0,0,0,.28);overflow:auto;border:1px solid var(--bd)}
.modal-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:18px 18px 0}.modal-k{color:var(--mut);font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;font-weight:900}
.modal h3{margin:6px 0 0;color:var(--p);font-size:1.25rem}.close{border:0;background:#f5f7fb;color:var(--txt);border-radius:12px;width:38px;height:38px;cursor:pointer;font-size:18px}
.modal-body{padding:16px 18px 18px}.dgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.detail{background:#fbfdff;border:1px solid #e6edf7;border-radius:16px;padding:14px}.detail .l{color:var(--mut);font-size:.8rem;font-weight:900;text-transform:uppercase;letter-spacing:.08em}.detail .v{margin-top:7px;line-height:1.6;font-weight:700}
.dtable{width:100%;border-collapse:collapse;margin-top:12px;border:1px solid #e6edf7;border-radius:14px;overflow:hidden}.dtable th,.dtable td{padding:10px 12px;text-align:left;border-bottom:1px solid #edf2f8;vertical-align:top}.dtable th{width:34%;color:var(--p);background:#f8fbff}
@media (max-width:720px){#app{padding:12px}.sep-header{top:8px;padding:16px;border-radius:18px}.sep-header h1{font-size:1.28rem}.modal-card{width:calc(100vw - 14px);margin:7px auto;max-height:calc(100vh - 14px)}}
`;
 document.head.appendChild(css);
}

function dateVal(s){
 const t=safe(s).trim(); if(!t) return null;
 let m=t.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/); if(m){ let d=new Date(+m[3],+m[2]-1,+m[1]); return isNaN(d) ? null : d; }
 m=t.match(/^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})$/); if(m){ let d=new Date(+m[1],+m[2]-1,+m[3]); return isNaN(d) ? null : d; }
 const d=new Date(t); return isNaN(d) ? null : d;
}
function daysLeft(s){ const d=dateVal(s); if(!d) return null; d.setHours(0,0,0,0); const t=new Date(); t.setHours(0,0,0,0); return Math.round((d-t)/86400000); }
function bucket(days){ if(days===null) return 'unk'; if(days<0) return 'over'; if(days<=6) return 'crit'; if(days<=14) return 'high'; if(days<=30) return 'att'; return 'track'; }
function bucketInfo(b){ return BUCKETS[b]||{l:'Unknown',c:'s',e:'⚪'}; }
function urgency(row){ const dt=safe(field(row,['Due Date','Target Date','इंट्री की तिथि','Date','तिथि'])); const d=daysLeft(dt); const completed=field(row,['Status','Current Status','स्थिति']).trim().toLowerCase()==='completed'; const b=completed?'done':bucket(d); const i=bucketInfo(b); return {date:dt,days:d,bucket:b,info:i}; }
function remaining(days,completed=false){ if(completed) return 'Completed'; if(days===null) return 'No date'; if(days<0) return `Overdue by ${Math.abs(days)} day${Math.abs(days)===1?'':'s'}`; if(days===0) return 'Due today'; if(days===1) return '1 day left'; return `${days} days left`; }
function taskIdOf(task){ return field(task,['Task ID','क्रमांक','ID','Sl','Serial','Serial No.']) || ''; }
function field(row,names){ for(const n of names){ const v=row&&row[n]; if(v!==undefined&&v!==null&&String(v).trim()!=='') return String(v); } return ''; }
function countTasks(list){ const x={total:0,done:0,over:0,crit:0,high:0,att:0,track:0,unk:0}; (list||[]).forEach(r=>{ x.total++; x[urgency(r).bucket]++; }); return x; }
function sortTasks(list){ const rank={over:0,crit:1,high:2,att:3,track:4,done:5,unk:6}; return (list||[]).slice().sort((a,b)=>{ const ua=urgency(a), ub=urgency(b); const ra=rank[ua.bucket]??7, rb=rank[ub.bucket]??7; if(ra!==rb) return ra-rb; const da=ua.days??9999, db=ub.days??9999; if(da!==db) return da-db; const ia=parseInt(field(a,['क्रमांक','ID','Sl','Serial','Serial No.'])||'9999',10), ib=parseInt(field(b,['क्रमांक','ID','Sl','Serial','Serial No.'])||'9999',10); return ia-ib; }); }
function items(){ return Object.keys(state.dashboard.sections||{}); }

function setLoading(msg){ const c=$('content'); if(c) c.innerHTML=`<div class="card"><h2>${esc(msg||'Loading...')}</h2></div>`; }
function errorBox(msg){ const c=$('content'); if(c) c.innerHTML=`<div class="sep-panel"><div class="error"><strong>Unable to load data.</strong><br>${esc(msg)}</div></div>`; }
function greet(){ const h=new Date().getHours(); return h<12?'Good Morning, Secretary Sir':(h<17?'Good Afternoon, Secretary Sir':'Good Evening, Secretary Sir'); }

async function loadData(){
 const [a,b]=await Promise.all([fetch(API+'?action=dashboard',{cache:'no-store'}), fetch(API+'?action=mastertasks',{cache:'no-store'})]);
 if(!a.ok) throw new Error('Dashboard API error'); if(!b.ok) throw new Error('MasterTasks API error');
 const dash=await a.json(), mt=await b.json();
 state.dashboard={lastUpdated:dash?.settings?.LastUpdated||'', updatedBy:dash?.settings?.UpdatedBy||'', settings:dash?.settings||{}, sections:dash?.sections||{}};
 state.master=Array.isArray(mt)?mt:[];
 clearInterval(state.timer);
 const sec=parseInt(state.dashboard.settings.AutoRefresh||'60',10);
 if(Number.isFinite(sec)&&sec>0){
   state.timer=setInterval(async()=>{ if($('app')&&getComputedStyle($('app')).display!=='none'){ try{ await loadData(); render(); }catch(e){ console.error(e); } } }, sec*1000);
 }
 state.loaded=true;
}

function navHtml(){
 const out=[`<button data-page="home" onclick="showHome()">🏠 Home</button>`];
 items().filter(k=>!/home/i.test(k)).forEach(k=>out.push(`<button data-page="section:${esc(k)}" onclick='showSection(${JSON.stringify(k)})'>${esc(k)}</button>`));
 out.push(`<button data-page="master" onclick="showMasterTasks()">📋 Master Task Register</button>`);
 out.push(`<button data-page="refresh" onclick="refreshAll()">🔄 Refresh</button>`);
 out.push(`<button class="sep-logout" onclick="logout()">🔒 Logout</button>`);
 return out.join('');
}
function highlightNav(){ document.querySelectorAll('#nav button[data-page]').forEach(b=>b.classList.toggle('sep-active',b.dataset.page===state.page)); }

function kpi(label,val,cls){ return `<div class="sep-kpi ${cls||''}"><div class="l">${esc(label)}</div><div class="v">${esc(val)}</div></div>`; }

function home(){
 const keys=items(); const homeKey=keys.find(k=>/home/i.test(k))||keys[0]||''; const homeItems=state.dashboard.sections?.[homeKey]||[];
 const stats=countTasks(state.master); const alerts=sortTasks(state.master).filter(r=>{ const b=urgency(r).bucket; return b==='over'||b==='crit'; }).slice(0,6);
 const secCards=keys.map(k=>{ const n=(state.dashboard.sections?.[k]||[]).length; return `<div class="sep-card" onclick='showSection(${JSON.stringify(k)})'><div class="t">${esc(k)}</div><div class="m">${n} item(s)</div><div class="sep-chip primary">Open</div></div>`; }).join('');
 const notes=homeItems.length?homeItems.map((x,i)=>`<div class="sep-list-item"><div class="n">${i+1}</div><div class="t">${esc(x)}</div></div>`).join(''):`<div class="empty">Home section is empty.</div>`;
 const alertCards=alerts.length?alerts.map((r,i)=>{ const u=urgency(r), task=field(r,['कार्य','Task','Title'])||'—', off=field(r,['संबंधित पदाधिकारी','Responsible Officer/Section','Officer','Section'])||'—', no=field(r,['क्रमांक','ID','Sl','Serial','Serial No.'])|| (i+1); return `<div class="alert" onclick="openTask(${i})"><div class="h"><span class="badge ${u.info.c}">${u.info.e} ${u.info.l}</span><span class="badge s">#${esc(no)}</span></div><div class="t">${esc(task)}</div><div class="m"><strong>Officer:</strong> ${esc(off)}<br><strong>Remaining:</strong> ${esc(remaining(u.days))}</div></div>`; }).join(''):`<div class="empty">No critical or overdue items at the moment.</div>`;
 $('content').innerHTML=`
  <div class="sep-hero">
   <h2>${esc(greet())}</h2>
   <p>Update the Google Sheet and refresh to see live tasks, deadlines, and alerts.</p>
   <div class="sep-actions">
    <button class="sep-btn" onclick="showMasterTasks()">📋 Master Task Register</button>
    <button class="sep-btn ghost" onclick="refreshAll()">🔄 Refresh Data</button>
    <button class="sep-btn" onclick="location.href='addtask.html'">➕ Add Task</button>
   </div>
  </div>
  <div class="sep-kpis">
   ${kpi('Total Tasks',stats.total,'s')}
   ${kpi('Completed',stats.done,'t')}
   ${kpi('Overdue',stats.over,'m')}
   ${kpi('Critical',stats.crit,'r')}
   ${kpi('High',stats.high,'o')}
   ${kpi('Attention',stats.att,'y')}
   ${kpi('On Track',stats.track,'g')}
  </div>
  <div class="sep-panel"><h2>Top Alerts</h2><div class="alerts">${alertCards}</div></div>
  <div class="sep-panel" style="margin-top:16px;"><h2>Home Notes</h2><div class="sep-list">${notes}</div></div>
  <div class="sep-panel" style="margin-top:16px;"><h2>Sections</h2><div class="sep-grid">${secCards}</div></div>
 `;
}

function section(name){
 const list=(state.dashboard.sections?.[name]||[]).length
 ? (state.dashboard.sections[name]||[]).map((x,i)=>`<div class="sep-list-item"><div class="n">${i+1}</div><div class="t">${esc(x)}</div></div>`).join('')
 : `<div class="empty">No items found in this section.</div>`;
 $('content').innerHTML=`<div class="sep-panel"><h2>${esc(name)}</h2><div class="sep-list">${list}</div></div>`;
}

function masterFiltered(){
 const all = Array.isArray(state.master) ? state.master.slice() : [];

 // ALL must always mean the complete Master Task Register.
 let rows = state.filter === 'all' ? all : all.filter(r => urgency(r).bucket === state.filter);

 // Apply search only after the complete/filter set is established.
 if(state.q){
   const q = state.q.toLowerCase();
   rows = rows.filter(r => JSON.stringify(r).toLowerCase().includes(q));
 }

 // Sort only for presentation; never remove records.
 return sortTasks(rows);
}

function master(){
 const all=state.master||[], vis=masterFiltered(); state.visible=vis;
 const stats=countTasks(all); const q=state.q.trim();
 const filters=['all','done','over','crit','high','att','track','unk'].map(f=>{ const m=BUCKETS_MAP(f); return `<button class="sep-filter ${state.filter===f?'active':''}" onclick="setMasterFilter('${f}')">${esc(f==='all'?'All':`${m.e} ${m.l}`)}</button>`; }).join('');
 const rows=vis.length?vis.map((r,i)=>{ const u=urgency(r), no=field(r,['क्रमांक','Task ID','ID','Sl','Serial','Serial No.'])||(i+1), task=field(r,['कार्य','Task','Title'])||'—', off=field(r,['संबंधित पदाधिकारी','Responsible Officer/Section','Officer','Section'])||'—'; return `<tr class="${u.bucket}" onclick="openTaskByFilteredIndex(${i})"><td>${esc(no)}</td><td><span class="badge ${u.info.c}">${esc(u.info.e)} ${esc(u.info.l)}</span></td><td>${esc(task)}</td><td>${esc(off)}</td><td>${esc(u.date||'—')}</td><td>${esc(remaining(u.days,u.bucket==='done'))}</td><td><span class="badge ${u.info.c}">${esc(u.info.l)}</span></td></tr>`; }).join(''):`<tr><td colspan="7"><div class="empty">No tasks match your search/filter.</div></td></tr>`;
 $('content').innerHTML=`
  <div class="sep-panel">
   <h2>Master Task Register <span style="font-size:.9rem;color:var(--mut);font-weight:700;">(${stats.total} tasks)</span></h2>
   <div class="sep-toolbar">
    <input class="sep-input" type="search" placeholder="Search task, officer, date, remarks..." value="${esc(q)}" oninput="__sepSearchMaster(this.value)">
    <button class="sep-btn ghost" onclick="__sepSearchMaster('')">Clear Search</button>
    <button class="sep-btn" onclick="showHome()">Back to Home</button>
   </div>
   <div class="sep-kpis">
    ${kpi('Total',stats.total,'s')}
    ${kpi('Completed',stats.done,'t')}
    ${kpi('Overdue',stats.over,'m')}
    ${kpi('Critical',stats.crit,'r')}
    ${kpi('High',stats.high,'o')}
    ${kpi('Attention',stats.att,'y')}
    ${kpi('On Track',stats.track,'g')}
   </div>
   <div class="sep-filters">${filters}</div>
   <div style="margin:10px 0 12px;color:var(--mut);font-weight:700;">
  Showing ${vis.length} of ${stats.total} tasks
</div>
<div class="sep-table-wrap">
    <table class="sep-table">
     <thead><tr><th style="width:70px">#</th><th style="width:130px">Priority</th><th>Task</th><th style="width:180px">Officer</th><th style="width:130px">Due Date</th><th style="width:170px">Remaining</th><th style="width:120px">Status</th></tr></thead>
     <tbody>${rows}</tbody>
    </table>
   </div>
  </div>
 `;
}

function BUCKETS_MAP(b){ return BUCKETS[b]||{l:'All',c:'s',e:'⚪'}; }


function renderTaskModal(task){
 const title=field(task,['कार्य','Task','Title'])||'Task Details', u=urgency(task), no=taskIdOf(task)||'—', tid=taskIdOf(task)||'';
 const officer=field(task,['Officer','संबंधित पदाधिकारी','Responsible Officer/Section'])||'—';
 const sectionName=field(task,['Section'])||'—';
 const priority=field(task,['Priority'])||'—';
 const progress=field(task,['Progress %','Current Progress','Progress'])||'—';
 const taskDate=field(task,['Task Date','Entry Date','इंट्री की तिथि'])||'—';
 const remarks=field(task,['Remarks','Current Remarks','अभ्युक्ति','Remark'])||'—';
 const updatedBy=field(task,['Latest Updated By','Updated By','Last Edited By'])||'—';
 const updatedOn=field(task,['Latest Updated On','Updated On','Last Edited On'])||'—';
 const actionBar=tid ? `<div class="sep-actions" style="margin-top:14px;">
   <a class="sep-btn" href="editTask.html?taskId=${encodeURIComponent(tid)}">✏ Edit Task</a>
   <a class="sep-btn ghost" href="status.html?taskId=${encodeURIComponent(tid)}">📈 Update Status</a>
  </div>` : '';
 const body=`
  <div class="dgrid">
   <div class="detail"><div class="l">Status</div><div class="v"><span class="badge ${u.info.c}">${esc(u.info.e)} ${esc(u.info.l)}</span></div></div>
   <div class="detail"><div class="l">Task No.</div><div class="v">${esc(no)}</div></div>
   <div class="detail"><div class="l">Officer</div><div class="v">${esc(officer)}</div></div>
   <div class="detail"><div class="l">Section</div><div class="v">${esc(sectionName)}</div></div>
  </div>
  ${actionBar}
  <table class="dtable"><tbody>
   ${[
     ['Priority', priority],
     ['Progress', progress],
     ['Task Date', taskDate],
     ['Target Date', u.date||'—'],
     ['Remaining', remaining(u.days,u.bucket==='done')],
     ['Remarks', remarks],
     ['Latest Updated By', updatedBy],
     ['Latest Updated On', updatedOn]
   ].map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}
  </tbody></table>
 `;
 $('sepModalTitle').textContent=`#${no} — ${title}`;
 $('sepModalBody').innerHTML=body;
 $('sepModal').classList.add('open');
}
function closeTaskModal(){ $('sepModal').classList.remove('open'); }

function openTask(i){ const t=state.master[i]; if(t){ state.selected=t; renderTaskModal(t); } }
function openTaskByFilteredIndex(i){ const t=state.visible[i]; if(t){ state.selected=t; renderTaskModal(t); } }
function openEditTask(taskId){ if(taskId && taskId!=='—') location.href='editTask.html?taskId='+encodeURIComponent(taskId); }
function openStatusTask(taskId){ if(taskId && taskId!=='—') location.href='status.html?taskId='+encodeURIComponent(taskId); }

async function refreshAll(){ setLoading('Loading...'); await loadData(); state.page='home'; render(); }
async function unlock(){
 const pw=$('pw'); if(!pw) return;
 if(pw.value!==PASSWORD){ $('err').textContent='Wrong password'; return; }
 sessionStorage.setItem('sep_login','1'); $('login').style.display='none'; $('app').style.display='block'; $('err').textContent='';
 try{ await refreshAll(); }catch(e){ console.error(e); $('login').style.display='flex'; $('app').style.display='none'; $('err').textContent='Data load failed: '+(e?.message||'unknown error'); sessionStorage.removeItem('sep_login'); }
}
function showHome(){ state.page='home'; render(); } function showMasterTasks(){ state.page='master'; render(); } function showSection(n){ state.page='section:'+n; render(); } function logout(){ sessionStorage.removeItem('sep_login'); location.reload(); }
function setMasterFilter(f){ state.filter=f; state.page='master'; render(); }
function render(){ $('updated').textContent=`Last Updated: ${safe(state.dashboard.lastUpdated,'—')} | Updated By: ${safe(state.dashboard.updatedBy,'—')} | Auto-refresh: ${safe(state.dashboard.settings.AutoRefresh,'60')}s`; $('nav').innerHTML=navHtml(); if(state.page==='home') home(); else if(state.page==='master') master(); else if(state.page.startsWith('section:')) section(state.page.slice(8)); else home(); highlightNav(); }

function initModal(){
 if($('#sepModal')) return;
 const m=document.createElement('div'); m.id='sepModal'; m.className='modal'; m.innerHTML=`
  <div class="backdrop" onclick="closeTaskModal()"></div>
  <div class="modal-card">
   <div class="modal-head"><div><div class="modal-k">Master Task Detail</div><h3 id="sepModalTitle">Task Detail</h3></div><button class="close" onclick="closeTaskModal()">✕</button></div>
   <div class="modal-body" id="sepModalBody"></div>
  </div>`;
 document.body.appendChild(m);
}

function bind(){
 window.unlock=unlock; window.logout=logout; window.showHome=showHome; window.showSection=showSection; window.showMasterTasks=showMasterTasks; window.refreshAll=refreshAll; window.closeTaskModal=closeTaskModal; window.openTask=openTask; window.openTaskByFilteredIndex=openTaskByFilteredIndex; window.openEditTask=openEditTask; window.openStatusTask=openStatusTask; window.setMasterFilter=setMasterFilter; window.__sepSearchMaster = v => {
  state.q = String(v || '');

  if (state.page !== 'master') return;

  const vis = masterFiltered();
  state.visible = vis;

  const tbody = document.querySelector('.sep-table tbody');

  // Do NOT call render() here.
  // Re-rendering the whole page destroys the search input and loses focus.
  if (!tbody) return;

  tbody.innerHTML = vis.length
    ? vis.map((r, i) => {
        const u = urgency(r);
        const no = field(r, ['क्रमांक','Task ID','ID','Sl','Serial','Serial No.']) || (i + 1);
        const task = field(r, ['कार्य','Task','Title']) || '—';
        const off = field(r, ['संबंधित पदाधिकारी','Responsible Officer/Section','Officer','Section']) || '—';

        return `<tr class="${u.bucket}" onclick="openTaskByFilteredIndex(${i})">
          <td>${esc(no)}</td>
          <td><span class="badge ${u.info.c}">${esc(u.info.e)} ${esc(u.info.l)}</span></td>
          <td>${esc(task)}</td>
          <td>${esc(off)}</td>
          <td>${esc(u.date || '—')}</td>
          <td>${esc(remaining(u.days, u.bucket === 'done'))}</td>
          <td><span class="badge ${u.info.c}">${esc(u.info.l)}</span></td>
        </tr>`;
      }).join('')
    : `<tr><td colspan="7"><div class="empty">No tasks match your search/filter.</div></td></tr>`;
};
 const pw=$('pw'); if(pw) pw.addEventListener('keydown',e=>{ if(e.key==='Enter') unlock(); });
 document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeTaskModal(); });
}
async function init(){ styles(); initModal(); bind(); if(sessionStorage.getItem('sep_login')==='1'){ $('login').style.display='none'; $('app').style.display='block'; try{ await refreshAll(); }catch(e){ errorBox(e?.message||'unknown error'); } } else { $('login').style.display='flex'; $('app').style.display='none'; } }
document.addEventListener('DOMContentLoaded', init);
})();
