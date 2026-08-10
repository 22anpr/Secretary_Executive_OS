(function(window){
'use strict';

const API_URL = 'https://script.google.com/macros/s/AKfycbz3kzwWx6_i29wupH2fnuLh8_yo5VONQmN0CK27PYFT72p8i2k3b1_5O_n4Tpfj6ZrgPQ/exec';
const STORAGE_KEY = 'SEP_SESSION';

function apiUrl(){ return window.SEP_API_URL || API_URL; }
function getSession(){ try{ return JSON.parse(sessionStorage.getItem(STORAGE_KEY)||'null'); }catch(e){ return null; } }
function setSession(s){ sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s)); }
function clearSession(){ sessionStorage.removeItem(STORAGE_KEY); }

async function getJSON(url){
  const res = await fetch(url, {cache:'no-store'});
  const data = await res.json().catch(()=>null);
  if(!res.ok) throw new Error((data&&data.error)||'API request failed');
  return data;
}

async function fetchUsers(){
  const data = await getJSON(apiUrl()+'?action=users');
  return Array.isArray(data) ? data : (Array.isArray(data.users) ? data.users : []);
}

async function login(username,password){
  // GET deliberately used for Phase-1 because the Apps Script web-app is
  // cross-origin and GET avoids browser preflight/CORS complications.
  const url = apiUrl()+'?action=auth&username='+encodeURIComponent(username)+'&password='+encodeURIComponent(password);
  const data = await getJSON(url);
  if(!data || !data.ok) throw new Error((data&&data.error)||'Login failed');
  if(!data.session) throw new Error('Login succeeded but no session was returned');
  setSession(data.session);
  return data.session;
}

async function logout(){ clearSession(); }

function injectStyles(){
 if(document.getElementById('sep-auth-css')) return;
 const css=document.createElement('style'); css.id='sep-auth-css';
 css.textContent=`:root{--p:#0b3d91;--txt:#122033;--mut:#64748b;--bd:#d9e2ef;--r:#dc3545}
 .sep-auth-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0b3d91,#142954 58%,#0b7ca8);padding:18px;font-family:Segoe UI,Arial,sans-serif}
 .sep-auth-card{width:min(460px,100%);background:rgba(255,255,255,.97);border-radius:24px;padding:26px;box-shadow:0 28px 80px rgba(0,0,0,.28)}
 .sep-auth-title{margin:0 0 6px;color:var(--p);font-size:1.65rem}
 .sep-auth-sub{margin:0 0 18px;color:var(--mut);line-height:1.5}
 .sep-auth-grid{display:grid;gap:12px}
 .sep-auth-input,.sep-auth-select{width:100%;box-sizing:border-box;padding:13px 14px;border-radius:14px;border:1px solid var(--bd);font-size:1rem;background:#fff}
 .sep-auth-btn{border:0;border-radius:14px;padding:12px 14px;font-weight:800;cursor:pointer;color:#fff;background:linear-gradient(135deg,#0b3d91,#154ca8)}
 .sep-auth-btn:disabled{opacity:.65;cursor:wait}
 .sep-auth-msg{min-height:1.2em;color:var(--r);margin-top:10px;font-size:.95rem}
 .sep-auth-chip{display:inline-flex;padding:5px 10px;border-radius:999px;background:#eef4ff;color:var(--p);font-weight:800;font-size:.82rem;margin-top:10px}`;
 document.head.appendChild(css);
}

function renderLogin(containerId,options={}){
 injectStyles();
 const root=document.getElementById(containerId); if(!root) throw new Error('Login container not found');
 root.innerHTML=`<div class="sep-auth-wrap"><div class="sep-auth-card">
 <h1 class="sep-auth-title">${options.title||'Officer Login'}</h1>
 <p class="sep-auth-sub">${options.subtitle||'Sign in to continue.'}</p>
 <div class="sep-auth-grid"><select id="sepUser" class="sep-auth-select"><option value="">Loading users…</option></select>
 <input id="sepPass" class="sep-auth-input" type="password" placeholder="Password">
 <button id="sepLoginBtn" class="sep-auth-btn">Unlock</button></div>
 <div id="sepAuthMsg" class="sep-auth-msg"></div><div class="sep-auth-chip">Phase-1 demo login</div>
 </div></div>`;

 const user=root.querySelector('#sepUser'), pass=root.querySelector('#sepPass'), btn=root.querySelector('#sepLoginBtn'), msg=root.querySelector('#sepAuthMsg');

 (async()=>{
   try{
     const users=await fetchUsers();
     const active=users.filter(u=>String(u.Active||'Yes').toLowerCase()==='yes');
     user.innerHTML=active.length ? active.map(u=>`<option value="${String(u.Username)}">${String(u.Name||u.Username)} — ${String(u.Role||'Viewer')}</option>`).join('') :
       `<option value="osd">OSD</option>`;
   }catch(e){
     user.innerHTML=`<option value="secretary">Secretary</option><option value="dirsurvey">Director Survey</option><option value="dirla">Director LA</option><option value="dirlr">Director LR</option><option value="osd">OSD</option>`;
   }
 })();

 async function doLogin(){
   msg.textContent='';
   const username=user.value.trim(), password=pass.value;
   if(!username||!password){ msg.textContent='Please select a user and enter password.'; return; }
   btn.disabled=true; btn.textContent='Checking…';
   try{
     const session=await login(username,password);
     if(typeof options.onLogin==='function') await options.onLogin(session);
   }catch(e){ msg.textContent=e.message||'Login failed'; }
   finally{ btn.disabled=false; btn.textContent='Unlock'; }
 }
 btn.addEventListener('click',doLogin); pass.addEventListener('keydown',e=>{if(e.key==='Enter')doLogin();});
}

window.SEPAuth={apiUrl,getSession,setSession,clearSession,fetchUsers,login,logout,renderLogin};
})(window);
