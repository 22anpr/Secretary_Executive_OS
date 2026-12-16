(function(){
'use strict';

const API = 'https://script.google.com/macros/s/AKfycbzUsKjvq40h3Fowvz8UzqR3hRhY8q0TfF4jvn9c3G1rxFlGyB9J_oYEIxrlmW0cSSLxIw/exec';
const state={dashboard:{settings:{},sections:{}},master:[],page:'home',q:'',filter:'all',priorityFilter:'all',sectionFilter:'all',officerFilter:'all',sortMode:'priorityDue',groupMode:'none',reportMode:'priority',timer:null,visible:[],selected:null};
const BUCKETS = {
  done:  { l:'Completed', c:'t', e:'✅' },
  over:  { l:'Overdue',  c:'m', e:'🟤' },
  today: { l:'Due Today', c:'y', e:'📅' },
  crit:  { l:'Due Soon', c:'y', e:'⏳' },
  high:  { l:'Upcoming', c:'s', e:'🗓️' },
  att:   { l:'Due in 15–30 Days',c:'s', e:'📆' },
  track: { l:'On Track', c:'g', e:'🟢' },
  unk:   { l:'No Date',   c:'s', e:'⚪' }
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
.sep-group-toggle{border:0;border-radius:6px;background:transparent;color:inherit;font:inherit;text-align:left;letter-spacing:inherit;text-transform:inherit;cursor:pointer;white-space:nowrap;padding:4px 5px;margin:-4px -5px}.sep-group-toggle:hover,.sep-group-toggle[aria-pressed="true"]{background:#e6eefc}.sep-group-toggle:focus-visible,.sep-group-clear:focus-visible{outline:2px solid #1264c7;outline-offset:2px}.sep-group-arrow{font-size:.84em;margin-left:.3em}.sep-table tbody .sep-group-row{cursor:default}.sep-table .sep-group-row th{padding:9px 12px;background:#eaf1fd;color:var(--p);text-align:left;border-block:1px solid #c9d8ef}.sep-group-count{font-size:.82em;color:#425b82;margin-left:.65em;font-weight:600}.sep-group-summary{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0 12px;color:var(--mut);font-weight:700}.sep-group-hint{font-size:.88rem;font-weight:400}.sep-group-clear{border:1px solid var(--bd);border-radius:999px;background:#fff;color:var(--p);font:inherit;font-size:.83rem;padding:4px 9px;cursor:pointer}.sep-group-clear[hidden]{display:none}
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
.sep-rev-controls{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin:12px 0}.sep-rev-controls label{font-size:.85rem;color:#485d76;font-weight:800}.sep-rev-controls select{border:1px solid #cad7e8;border-radius:10px;background:#fff;color:#1b3155;max-width:220px;padding:9px;font-size:.9rem}
.sep-report-center{border:1px solid #d0dfef;border-radius:14px;background:#f4f8ff;padding:12px;margin:12px 0}.sep-report-center h3{margin:0 0 10px;color:#103c80;font-size:1.05rem}
.sep-table tbody tr.priority-critical{box-shadow:inset 5px 0 0 #bf2424;background:#fff0f0}.sep-table tbody tr.priority-high{box-shadow:inset 5px 0 0 #e57813;background:#fff5e9}.sep-table tbody tr.priority-normal{box-shadow:inset 5px 0 0 #218549}
.badge.pri-critical{background:#ffe7e7;color:#b42318;border-color:#ffc2c2}.badge.pri-high{background:#fff1de;color:#ac5700;border-color:#ffd59b}.badge.pri-normal{background:#eaf8ee;color:#17753b;border-color:#b9e2c7}
.sep-pdf-export{position:absolute;left:0;top:0;width:273mm;background:#fff;color:#172235;font-family:"Noto Sans","Nirmala UI","Segoe UI",Arial,sans-serif;font-size:9.5pt;line-height:1.35;pointer-events:none}.sep-pdf-header{border-bottom:2px solid #0b3d91;padding:0 0 7mm;text-align:center}.sep-pdf-header div{font-weight:600}.sep-pdf-header h1{margin:4mm 0 3mm;color:#0b3d91;font-size:16pt;letter-spacing:.08em}.sep-pdf-meta{display:flex;justify-content:space-between;color:#4b5563;font-size:9pt;font-weight:500}.sep-pdf-export table{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:5mm}.sep-pdf-export th,.sep-pdf-export td{border:1px solid #b8c0cc;padding:2.3mm 2mm;text-align:left;vertical-align:top;overflow-wrap:anywhere}.sep-pdf-export th{background:#0b3d91;color:#fff;font-weight:700;white-space:nowrap}.sep-pdf-export tbody tr:nth-child(even){background:#f3f6fa}.sep-pdf-export th:nth-child(1){width:9%}.sep-pdf-export th:nth-child(2){width:12%}.sep-pdf-export th:nth-child(3){width:36%}.sep-pdf-export th:nth-child(4){width:19%}.sep-pdf-export th:nth-child(5){width:13%}.sep-pdf-export th:nth-child(6){width:11%}.sep-pdf-export td.status{font-weight:700}.sep-pdf-export tr{break-inside:avoid;page-break-inside:avoid}.sep-pdf-export thead{display:table-header-group}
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
function bucket(days){ if(days===null) return 'unk'; if(days<0) return 'over'; if(days===0) return 'today'; if(days<=6) return 'crit'; if(days<=14) return 'high'; if(days<=30) return 'att'; return 'track'; }
function bucketInfo(b){ return BUCKETS[b]||{l:'Unknown',c:'s',e:'⚪'}; }
function urgency(row){ const dt=safe(field(row,['Due Date','Target Date','लक्ष्य तिथि'])); const d=daysLeft(dt); const completed=field(row,['Status','Current Status','स्थिति']).trim().toLowerCase()==='completed'; const b=completed?'done':bucket(d); const i=bucketInfo(b); return {date:dt,days:d,bucket:b,info:i}; }
function remaining(days,completed=false){ if(completed) return 'Completed'; if(days===null) return 'No date'; if(days<0) return `Overdue by ${Math.abs(days)} day${Math.abs(days)===1?'':'s'}`; if(days===0) return 'Due today'; if(days===1) return '1 day left'; return `${days} days left`; }
function taskIdOf(task){ return field(task,['Task ID','क्रमांक','ID','Sl','Serial','Serial No.']) || ''; }
function field(row,names){ for(const n of names){ const v=row&&row[n]; if(v!==undefined&&v!==null&&String(v).trim()!=='') return String(v); } return ''; }
function countTasks(list){ const x={total:0,done:0,over:0,today:0,crit:0,high:0,att:0,track:0,unk:0}; (list||[]).forEach(r=>{ x.total++; x[urgency(r).bucket]++; }); return x; }
function sortTasks(list){ const rank={over:0,today:1,crit:2,high:3,att:4,track:5,done:6,unk:7}; return (list||[]).slice().sort((a,b)=>{ const ua=urgency(a), ub=urgency(b); const ra=rank[ua.bucket]??7, rb=rank[ub.bucket]??7; if(ra!==rb) return ra-rb; const da=ua.days??9999, db=ub.days??9999; if(da!==db) return da-db; const ia=parseInt(field(a,['क्रमांक','ID','Sl','Serial','Serial No.'])||'9999',10), ib=parseInt(field(b,['क्रमांक','ID','Sl','Serial','Serial No.'])||'9999',10); return ia-ib; }); }
function items(){ return Object.keys(state.dashboard.sections||{}); }

function setLoading(msg){ const c=$('content'); if(c) c.innerHTML=`<div class="card"><h2>${esc(msg||'Loading...')}</h2></div>`; }
function errorBox(msg){ const c=$('content'); if(c) c.innerHTML=`<div class="sep-panel"><div class="error"><strong>Unable to load data.</strong><br>${esc(msg)}</div></div>`; }
function greet(){ const h=new Date().getHours(); return h<12?'Good Morning, Secretary Sir':(h<17?'Good Afternoon, Secretary Sir':'Good Evening, Secretary Sir'); }

async function loadData(){
 const [dash, mt]=await Promise.all([window.SEPAuth.request('dashboard'),window.SEPAuth.request('mastertasks')]);
 state.dashboard={lastUpdated:dash?.settings?.LastUpdated||'', updatedBy:dash?.settings?.UpdatedBy||'', settings:dash?.settings||{}, sections:dash?.sections||{}};
 state.master=(Array.isArray(mt)?mt:[]).filter(t=>!window.SEPReview.isArchived(t));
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
 const stats=countTasks(state.master);
 const ranked=sortTasks(state.master).filter(task=>urgency(task).bucket!=='done');
 const priority=task=>window.SEPReview?.priority(task)||({critical:'Critical',high:'High'}[field(task,['Priority','प्राथमिकता']).trim().toLowerCase()]||'Normal');
 const critical=ranked.filter(task=>priority(task)==='Critical');
 const high=ranked.filter(task=>priority(task)==='High');
 const alerts=[...critical,...high].slice(0,6);
 const deadlines=ranked.filter(task=>['today','crit','high'].includes(urgency(task).bucket));
 const card=(r,showPriority)=>{
  const u=urgency(r), p=priority(r), idx=state.master.indexOf(r);
  const task=field(r,['कार्य','Task','Title'])||'—', off=field(r,['संबंधित पदाधिकारी','Responsible Officer/Section','Officer','Section'])||'—';
  const priorityClass={Critical:'pri-critical',High:'pri-high',Normal:'pri-normal'}[p];
  return `<div class="alert" onclick="openTask(${idx})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTask(${idx});}" role="button" tabindex="0"><div class="h">${showPriority?`<span class="badge ${priorityClass}">${esc(p)}</span>`:''}<span class="badge ${u.info.c}">${esc(u.info.l)}</span><span class="badge s">#${esc(taskIdOf(r)||'—')}</span></div><div class="t">${esc(task)}</div><div class="m"><strong>Officer:</strong> ${esc(off)}<br><strong>Remaining:</strong> ${esc(remaining(u.days))}</div></div>`;
 };
 const secCards=keys.map(k=>{ const n=(state.dashboard.sections?.[k]||[]).length; return `<div class="sep-card" onclick='showSection(${JSON.stringify(k)})'><div class="t">${esc(k)}</div><div class="m">${n} item(s)</div><div class="sep-chip primary">Open</div></div>`; }).join('');
 const notes=homeItems.length?homeItems.map((x,i)=>`<div class="sep-list-item"><div class="n">${i+1}</div><div class="t">${esc(x)}</div></div>`).join(''):`<div class="empty">Home section is empty.</div>`;
 const alertCards=alerts.length?alerts.map(r=>card(r,true)).join(''):'<div class="empty">No open tasks marked Critical or High.</div>';
 const deadlineCards=deadlines.length?deadlines.slice(0,6).map(r=>card(r,true)).join(''):'<div class="empty">No open tasks due in the next 14 days.</div>';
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
   ${kpi('Due Today',stats.today,'y')}
   ${kpi('Due Soon (1–6 days)',stats.crit,'y')}
   ${kpi('Upcoming (7–14 days)',stats.high,'s')}
  </div>
  <div class="sep-panel" id="topAlerts"><h2>Top Alerts</h2><p>Open tasks marked Critical or High in Add/Edit.</p><div class="alerts">${alertCards}</div>${critical.length+high.length>6?'<p>Showing the first 6. Use the Priority filter in the Master Task Register to see all.</p>':''}</div>
  <div class="sep-panel" id="deadlines" style="margin-top:16px;"><h2>Deadlines</h2><p>Next 14 days, regardless of priority. Overdue is counted separately above.</p><div class="alerts">${deadlineCards}</div>${deadlines.length>6?'<p>Showing the next 6. Use the deadline filters in the Master Task Register to see all.</p>':''}</div>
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
 const R=window.SEPReview;
 let rows=(Array.isArray(state.master)?state.master:[]).filter(t=>!R.isArchived(t));
 if(state.filter!=='all')rows=rows.filter(t=>urgency(t).bucket===state.filter);
 if(state.priorityFilter!=='all')rows=rows.filter(t=>R.priority(t)===state.priorityFilter);
 if(state.sectionFilter!=='all')rows=rows.filter(t=>R.section(t)===state.sectionFilter);
 if(state.officerFilter!=='all')rows=rows.filter(t=>R.officer(t)===state.officerFilter);
 if(state.q){const q=state.q.toLowerCase();rows=rows.filter(t=>JSON.stringify(t).toLowerCase().includes(q));}
 return R.sort(rows,state.sortMode);
}
function masterRowsHTML(rows,offset=0){
 const R=window.SEPReview;
 return rows.length?rows.map((t,i)=>{
  const u=urgency(t),p=R.priority(t),cl='pri-'+p.toLowerCase();
  const sta=R.status(t),isDone=sta.toLowerCase()==='completed';
  return '<tr class="priority-'+p.toLowerCase()+'" onclick="openTaskByFilteredIndex('+(offset+i)+')">'+
   '<td>'+esc(R.id(t)||String(offset+i+1))+'</td><td><span class="badge '+cl+'">'+esc(p)+'</span></td>'+
   '<td>'+esc(R.text(t)||'—')+'</td><td>'+esc(R.officer(t))+'</td><td>'+esc(R.section(t))+'</td>'+
   '<td>'+esc(R.fmtDate(R.due(t)))+'</td><td>'+esc(remaining(u.days,isDone))+'</td>'+
   '<td><span class="badge '+(isDone?'t':'s')+'">'+esc(sta)+'</span></td></tr>';
 }).join(''):'<tr><td colspan="8"><div class="empty">No tasks match your search/filter.</div></td></tr>';
}
function masterTableRows(rows){
 const mode=state.groupMode;
 if(mode==='none'||!rows.length){state.visible=rows;return masterRowsHTML(rows);}
 const groups=new Map(),R=window.SEPReview;
 const key=mode==='section'?R.section:R.officer;
 for(const task of rows){const label=key(task);if(!groups.has(label))groups.set(label,[]);groups.get(label).push(task);}
 const names=[...groups.keys()].sort(mode==='section'?R.compareSection:(a,b)=>a.localeCompare(b,'en',{numeric:true}));
 state.visible=[];
 return names.map(name=>{
  const tasks=groups.get(name),offset=state.visible.length;
  state.visible.push(...tasks);
  return '<tr class="sep-group-row"><th colspan="8" scope="row">'+esc(name)+' <span class="sep-group-count">'+tasks.length+(tasks.length===1?' task':' tasks')+'</span></th></tr>'+masterRowsHTML(tasks,offset);
 }).join('');
}
function groupLabel(){return state.groupMode==='section'?'Section':state.groupMode==='officer'?'Officer':'';}
function groupHeader(mode,label){
 const pressed=state.groupMode===mode;
 return '<th scope="col"><button type="button" class="sep-group-toggle" data-group-mode="'+mode+'" onclick="setMasterGroup(\''+mode+'\')" aria-pressed="'+pressed+'" aria-controls="sepMasterRows" title="Group tasks by '+label+'">'+label+'<span class="sep-group-arrow" aria-hidden="true">▤</span></button></th>';
}
function refreshMasterRows(){
 if(state.page!=='master')return;
 const vis=masterFiltered(),label=groupLabel(),body=$('sepMasterRows');
 if(body)body.innerHTML=masterTableRows(vis);
 const count=$('sepResultsCount');
 if(count)count.textContent='Showing '+vis.length+' of '+state.master.length+' tasks'+(label?' · Grouped by '+label:'');
 const clear=$('sepClearMasterGroup');
 if(clear)clear.hidden=!label;
 document.querySelectorAll('[data-group-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.groupMode===state.groupMode)));
}
function setMasterGroup(mode){
 if(!['none','section','officer'].includes(mode))return;
 state.groupMode=state.groupMode===mode?'none':mode;
 refreshMasterRows();
 if(mode==='none')document.querySelector('[data-group-mode="section"]')?.focus();
}
function selectHtml(id,options,current,handler){
 return '<select id="'+id+'" aria-label="'+esc(id)+'" onchange="'+handler+'">'+options.map(([v,label])=>'<option value="'+esc(v)+'" '+(v===current?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>';
}
function master(){
 const R=window.SEPReview,all=state.master||[],vis=masterFiltered();state.visible=vis;
 const stats=countTasks(all), q=state.q.trim();
 const filters=['all','done','over','today','crit','high','att','track','unk'].map(f=>{
   const m=BUCKETS_MAP(f);return '<button class="sep-filter '+(state.filter===f?'active':'')+'" onclick="setMasterFilter(\''+f+'\')">'+esc(f==='all'?'All Tasks':m.e+' '+m.l)+'</button>';
 }).join('');
 const sections=[...new Set(all.map(t=>R.section(t)).filter(x=>!R.SECTIONS.includes(x)))].sort(R.compareSection);
 const secOpts=[['all','All Sections'],...R.SECTIONS.map(x=>[x,x]),...sections.map(x=>[x,x])];
 const officers=[...new Set(all.map(t=>R.officer(t)))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
 const offOpts=[['all','All Officers'],...officers.map(x=>[x,x])];
 const priorityOpts=[['all','All Priorities'],...R.LEVELS.map(x=>[x,x])];
 const sortOpts=[['priorityDue','Priority → Due Date'],['prioritySection','Priority → Section'],['priorityOfficer','Priority → Officer']];
 const reportOpts=[['priority','Priority List'],['section','Section-wise'],['officer','Officer-wise']];
 $('content').innerHTML=`
 <div class="sep-panel">
  <h2>Master Task Register <span style="font-size:.9rem;color:var(--mut);font-weight:700;">(${stats.total} tasks)</span></h2>
  <div class="sep-toolbar">
   <input id="sepSearchInput" class="sep-input" type="search" placeholder="Search task, officer, section, remarks..." value="${esc(q)}" oninput="__sepSearchMaster(this.value)">
   <button class="sep-btn ghost" onclick="__sepSearchMaster('');document.getElementById('sepSearchInput').value=''">Clear Search</button>
   <button class="sep-btn" onclick="showHome()">Back to Home</button>
  </div>
  <div class="sep-rev-controls">
   <label>Priority ${selectHtml('sepPriorityFilter',priorityOpts,state.priorityFilter,"updateMasterField('priorityFilter',this.value)")}</label>
   <label>Section ${selectHtml('sepSectionFilter',secOpts,state.sectionFilter,"updateMasterField('sectionFilter',this.value)")}</label>
   <label>Officer ${selectHtml('sepOfficerFilter',offOpts,state.officerFilter,"updateMasterField('officerFilter',this.value)")}</label>
   <label>Sort ${selectHtml('sepSortMode',sortOpts,state.sortMode,"updateMasterField('sortMode',this.value)")}</label>
   <button class="sep-btn ghost" onclick="clearMasterFilters()">Clear Filters</button>
  </div>
  <div class="sep-kpis">
   ${kpi('Total',stats.total,'s')}
   ${kpi('Completed',stats.done,'t')}
   ${kpi('Overdue (Due Date)',stats.over,'m')}
   ${kpi('Critical Priority',all.filter(t=>R.priority(t)==='Critical').length,'r')}
   ${kpi('High Priority',all.filter(t=>R.priority(t)==='High').length,'o')}
   ${kpi('Normal Priority',all.filter(t=>R.priority(t)==='Normal').length,'g')}
  </div>
  <div class="sep-filters">${filters}</div>
  <div class="sep-report-center"><h3>📑 Meeting Report Center</h3>
   <div class="sep-rev-controls" style="margin:0">
    <label>Report type ${selectHtml('sepReportMode',reportOpts,state.reportMode,"setReportMode(this.value)")}</label>
    <button id="sepReportPdf" class="sep-btn" onclick="runMasterReport('pdf')">⬇ PDF (A4)</button>
    <button id="sepReportExcel" class="sep-btn" onclick="runMasterReport('excel')">⬇ Excel</button>
    <button id="sepReportPrint" class="sep-btn ghost" onclick="runMasterReport('print')">🖨 Print</button>
   </div>
   <div style="color:var(--mut);font-size:.85rem;margin-top:7px">Reports include all active tasks, irrespective of screen filters. Priority colors are preserved.<div class="sep-actions"><button class="sep-btn ghost" onclick="SEPArchive.manager()">🗃 Archived Tasks / Restore (OSD)</button></div></div>
  </div>
  <div class="sep-group-summary"><span id="sepResultsCount" role="status">Showing ${vis.length} of ${stats.total} tasks${groupLabel()?' · Grouped by '+groupLabel():''}</span><span class="sep-group-hint">Click the Officer or Section heading to group tasks on screen.</span><button type="button" id="sepClearMasterGroup" class="sep-group-clear" onclick="setMasterGroup('none')" ${groupLabel()?'':'hidden'}>Show ungrouped list</button></div>
  <div class="sep-table-wrap"><table class="sep-table">
   <thead><tr><th scope="col">Task ID</th><th scope="col">Priority</th><th scope="col">Task</th>${groupHeader('officer','Officer')}${groupHeader('section','Section')}<th scope="col">Due Date</th><th scope="col">Remaining</th><th scope="col">Status</th></tr></thead>
   <tbody id="sepMasterRows">${masterTableRows(vis)}</tbody>
  </table></div>
 </div>`;
}
function updateMasterField(key,value){if(['priorityFilter','sectionFilter','officerFilter','sortMode'].includes(key))state[key]=value;state.page='master';render();}
function clearMasterFilters(){state.priorityFilter='all';state.sectionFilter='all';state.officerFilter='all';state.filter='all';state.sortMode='priorityDue';state.q='';render();}
function setReportMode(value){state.reportMode=value;}
function runMasterReport(type){return window.SEPReports.run(type,state.master,state.reportMode);}


function BUCKETS_MAP(b){ return BUCKETS[b]||{l:'All',c:'s',e:'⚪'}; }

function exportDate(value){
 const d=dateVal(value); if(!d) return safe(value,'—');
 return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear();
}
function workflowStatus(task){ return field(task,['Current Status','Status','स्थिति'])||'—'; }
function exportSection(task){ return field(task,['Section'])||field(task,['Officer','संबंधित पदाधिकारी','Responsible Officer/Section'])||'—'; }
function exportTaskRows(){
 return sortTasks(Array.isArray(state.master)?state.master:[]).map((task,index)=>({
  serial:index+1,
  id:field(task,['Task ID','क्रमांक','ID'])||'—',
  task:field(task,['Task','कार्य','Title'])||'—',
  section:exportSection(task),
  status:workflowStatus(task),
  due:exportDate(field(task,['Target Date','Due Date','लक्ष्य तिथि']))
 }));
}
function downloadMasterTaskPdfOld(){
 const button=$('sepDownloadPdf');
 if(!button||button.disabled) return;
 if(typeof html2pdf!=='function'){ alert('PDF generator is unavailable. Please reload the portal and try again.'); return; }
 button.disabled=true; button.textContent='Generating PDF...';
 const rows=exportTaskRows();
 const generated=new Date();
 const stamp=String(generated.getDate()).padStart(2,'0')+'.'+String(generated.getMonth()+1).padStart(2,'0')+'.'+generated.getFullYear()+' '+String(generated.getHours()).padStart(2,'0')+':'+String(generated.getMinutes()).padStart(2,'0');
 const host=document.createElement('div'); host.className='sep-pdf-export';
 host.innerHTML=`<section class="sep-pdf-sheet"><header class="sep-pdf-header"><div>Government of Bihar</div><div>Revenue &amp; Land Reforms Department</div><div>Secretary Executive Portal (SEP OS)</div><h1>MASTER TASK REGISTER</h1><div class="sep-pdf-meta"><span>Generated on: ${esc(stamp)}</span><span>Total Tasks: ${rows.length}</span></div></header><table><thead><tr><th>Sl. No.</th><th>Task No.</th><th>Task</th><th>Section Allotted</th><th>Status</th><th>Due Date</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.serial)}</td><td>${esc(r.id)}</td><td>${esc(r.task)}</td><td>${esc(r.section)}</td><td class="status">${esc(r.status)}</td><td>${esc(r.due)}</td></tr>`).join('')}</tbody></table></section>`;
 document.body.appendChild(host);
 const filename='SEP_Master_Task_Register_'+generated.getFullYear()+'-'+String(generated.getMonth()+1).padStart(2,'0')+'-'+String(generated.getDate()).padStart(2,'0')+'.pdf';
 html2pdf().set({margin:[12,12,15,12],filename,image:{type:'jpeg',quality:.98},html2canvas:{scale:2,useCORS:true,backgroundColor:'#fff'},jsPDF:{unit:'mm',format:'a4',orientation:'landscape'},pagebreak:{mode:['css','legacy']}}).from(host.querySelector('.sep-pdf-sheet')).toPdf().get('pdf').then(pdf=>{
   const pages=pdf.internal.getNumberOfPages();
   for(let page=1;page<=pages;page++){ pdf.setPage(page); pdf.setFontSize(8); pdf.setTextColor(92,102,116); pdf.text('Page '+page+' of '+pages,273,195,{align:'right'}); }
 }).save().then(()=>{ host.remove(); button.disabled=false; button.textContent='⬇ Download Master Task PDF'; }).catch(error=>{ console.error(error); host.remove(); button.disabled=false; button.textContent='⬇ Download Master Task PDF'; alert('Unable to generate the PDF. Please try again.'); });
}


function renderTaskModal(task){
 const title=field(task,['कार्य','Task','Title'])||'Task Details', u=urgency(task), no=taskIdOf(task)||'—', tid=taskIdOf(task)||'';
 const officer=field(task,['Officer','संबंधित पदाधिकारी','Responsible Officer/Section'])||'—';
 const sectionName=window.SEPReview.section(task)||'—';
 const priority=window.SEPReview.priority(task)||'—';
 const progress=field(task,['Progress %','Current Progress','Progress'])||'—';
 const taskDate=field(task,['Task Date','Entry Date','इंट्री की तिथि'])||'—';
 const remarks=field(task,['Remarks','Current Remarks','अभ्युक्ति','Remark'])||'—';
 const updatedBy=field(task,['Latest Updated By','Updated By','Last Edited By'])||'—';
 const updatedOn=field(task,['Latest Updated On','Updated On','Last Edited On'])||'—';
 const actionBar=tid ? `<div class="sep-actions" style="margin-top:14px;">
   <a class="sep-btn" href="editTask.html?taskId=${encodeURIComponent(tid)}">✏ Edit Task</a>
   <a class="sep-btn ghost" href="status.html?taskId=${encodeURIComponent(tid)}">📈 Update Status</a>
   <button class="sep-btn ghost" style="color:#ab3232" onclick="showArchiveDialog()">🗃 Hide / Archive (Admin)</button>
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
function showArchiveDialog(){const id=taskIdOf(state.selected);if(id)window.SEPArchive.archive(id);}
function closeArchiveDialog(){document.getElementById('sepArchiveDialog')?.remove();}

function openTask(i){ const t=state.master[i]; if(t){ state.selected=t; renderTaskModal(t); } }
function openTaskByFilteredIndex(i){ const t=state.visible[i]; if(t){ state.selected=t; renderTaskModal(t); } }
function openEditTask(taskId){ if(taskId && taskId!=='—') location.href='editTask.html?taskId='+encodeURIComponent(taskId); }
function openStatusTask(taskId){ if(taskId && taskId!=='—') location.href='status.html?taskId='+encodeURIComponent(taskId); }

async function refreshAll(){ setLoading('Loading...'); await loadData(); state.page='home'; render(); }
function showLogin(){
 clearInterval(state.timer);
 $('login').style.display='flex'; $('app').style.display='none';
 window.SEPAuth.renderLogin('login',{title:'Secretary Executive Portal',subtitle:'Sign in with your assigned departmental account.',onLogin:openAuthenticated});
}
async function openAuthenticated(){
 await refreshAll();
 $('login').style.display='none'; $('app').style.display='block';
}

function showHome(){ state.page='home'; render(); } function showMasterTasks(){ state.page='master'; render(); } function showSection(n){ state.page='section:'+n; render(); } async function logout(){ try{await window.SEPAuth.logout();}finally{location.reload();} }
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
 window.logout=logout; window.showHome=showHome; window.showSection=showSection; window.showMasterTasks=showMasterTasks; window.refreshAll=refreshAll; window.closeTaskModal=closeTaskModal; window.openTask=openTask; window.openTaskByFilteredIndex=openTaskByFilteredIndex; window.openEditTask=openEditTask; window.openStatusTask=openStatusTask; window.setMasterFilter=setMasterFilter; window.downloadMasterTaskPdf=downloadMasterTaskPdfOld; window.showArchiveDialog=showArchiveDialog; window.closeArchiveDialog=closeArchiveDialog; window.updateMasterField=updateMasterField; window.clearMasterFilters=clearMasterFilters; window.setReportMode=setReportMode; window.runMasterReport=runMasterReport; window.setMasterGroup=setMasterGroup; window.__sepSearchMaster = v => {
  state.q = String(v || '');

  refreshMasterRows();

};
 window.addEventListener('sep:tasksChanged',async()=>{try{await loadData();closeTaskModal();state.page='master';render();}catch(e){console.error(e);alert('Task changed. Please refresh.');}});
 document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeTaskModal(); });
}
async function init(){
 styles(); initModal(); bind();
 // The officer session is independent from the legacy read-only login.
 if(window.SEPAuth.getSession()?.token){
   try{await openAuthenticated();return;}catch(e){window.SEPAuth.clearSession();}
 }
 showLogin();
}
document.addEventListener('DOMContentLoaded', init);
})();