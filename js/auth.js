(function (window) {
  'use strict';

  const DEFAULT_API_URL = 'YOUR_APPS_SCRIPT_WEBAPP_URL';
  const STORAGE_KEY = 'SEP_SESSION';

  function apiUrl() {
    return window.SEP_API_URL || DEFAULT_API_URL;
  }

  function getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
    } catch (_) {
      return null;
    }
  }

  function setSession(session) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }

  function clearSession() {
    sessionStorage.removeItem(STORAGE_KEY);
  }

  async function fetchUsers() {
    const res = await fetch(apiUrl() + '?action=users', { cache: 'no-store' });
    if (!res.ok) throw new Error('Could not load users');
    return res.json();
  }

  async function login(username, password) {
    const res = await fetch(apiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'auth', username, password })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Login failed');
    setSession(data.session);
    return data.session;
  }

  async function logout() {
    clearSession();
  }

  function injectStyles() {
    if (document.getElementById('sep-auth-css')) return;
    const css = document.createElement('style');
    css.id = 'sep-auth-css';
    css.textContent = `
      .sep-auth-wrap{
        min-height:100vh;
        display:flex;
        align-items:center;
        justify-content:center;
        background:linear-gradient(135deg,#0b3d91,#142954 58%, #0b7ca8);
        padding:18px;
      }
      .sep-auth-card{
        width:min(460px,100%);
        background:rgba(255,255,255,.96);
        border:1px solid rgba(255,255,255,.4);
        border-radius:24px;
        box-shadow:0 28px 80px rgba(0,0,0,.28);
        padding:26px;
        font-family:Segoe UI,Arial,sans-serif;
      }
      .sep-auth-title{
        margin:0 0 6px;
        font-size:1.65rem;
        line-height:1.15;
        color:#0b3d91;
      }
      .sep-auth-sub{
        margin:0 0 18px;
        color:#64748b;
        line-height:1.5;
        font-size:.97rem;
      }
      .sep-auth-grid{
        display:grid;
        gap:12px;
      }
      .sep-auth-input, .sep-auth-select{
        width:100%;
        padding:13px 14px;
        border-radius:14px;
        border:1px solid #d9e2ef;
        font-size:1rem;
        outline:none;
        background:#fff;
      }
      .sep-auth-input:focus, .sep-auth-select:focus{
        border-color:#1f7ae0;
        box-shadow:0 0 0 4px rgba(13,110,253,.12);
      }
      .sep-auth-btn{
        border:none;
        border-radius:14px;
        padding:12px 14px;
        font-weight:800;
        cursor:pointer;
        color:#fff;
        background:linear-gradient(135deg,#0b3d91,#154ca8);
        box-shadow:0 8px 24px rgba(10,30,70,.10);
      }
      .sep-auth-btn.ghost{
        background:#fff;
        color:#0b3d91;
        border:1px solid #d9e2ef;
      }
      .sep-auth-msg{
        min-height:1.2em;
        color:#dc3545;
        margin-top:10px;
        font-size:.95rem;
      }
      .sep-auth-chip{
        display:inline-flex;
        padding:5px 10px;
        border-radius:999px;
        background:#eef4ff;
        color:#0b3d91;
        font-weight:800;
        font-size:.82rem;
        margin-top:10px;
      }
    `;
    document.head.appendChild(css);
  }

  function renderLogin(containerId, options = {}) {
    injectStyles();
    const root = document.getElementById(containerId);
    if (!root) throw new Error('Login container not found');

    const title = options.title || 'Officer Login';
    const subtitle = options.subtitle || 'Sign in to add or update tasks securely.';
    root.innerHTML = `
      <div class="sep-auth-wrap">
        <div class="sep-auth-card">
          <h1 class="sep-auth-title">${title}</h1>
          <p class="sep-auth-sub">${subtitle}</p>
          <div class="sep-auth-grid">
            <select id="sepUser" class="sep-auth-select">
              <option value="">Loading users…</option>
            </select>
            <input id="sepPass" class="sep-auth-input" type="password" placeholder="Password">
            <button id="sepLoginBtn" class="sep-auth-btn">Unlock</button>
          </div>
          <div id="sepAuthMsg" class="sep-auth-msg"></div>
          <div class="sep-auth-chip">Shared login for phase-1 demo</div>
        </div>
      </div>
    `;

    const userEl = root.querySelector('#sepUser');
    const passEl = root.querySelector('#sepPass');
    const btn = root.querySelector('#sepLoginBtn');
    const msg = root.querySelector('#sepAuthMsg');

    const bind = async () => {
      try {
        const users = await fetchUsers();
        const active = (users || []).filter(u => String(u.Active || 'Yes').toLowerCase() === 'yes');
        userEl.innerHTML = active.length
          ? active.map(u => `<option value="${String(u.Username)}">${String(u.Name || u.Username)} — ${String(u.Role || 'Viewer')}</option>`).join('')
          : `<option value="">No active users found</option>`;
      } catch (e) {
        userEl.innerHTML = `
          <option value="secretary">Secretary</option>
          <option value="dirsurvey">Director Survey</option>
          <option value="dirla">Director LA</option>
          <option value="dirlr">Director LR</option>
          <option value="osd">OSD</option>`;
      }
    };

    const doLogin = async () => {
      msg.textContent = '';
      const username = userEl.value.trim();
      const password = passEl.value;
      if (!username || !password) {
        msg.textContent = 'Please select a user and enter password.';
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Checking...';
      try {
        const session = await login(username, password);
        if (typeof options.onLogin === 'function') options.onLogin(session);
      } catch (e) {
        msg.textContent = e.message || 'Login failed';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Unlock';
      }
    };

    btn.addEventListener('click', doLogin);
    passEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') doLogin(); });
    bind();
  }

  window.SEPAuth = {
    apiUrl,
    getSession,
    login,
    logout,
    clearSession,
    setSession,
    fetchUsers,
    renderLogin
  };
})(window);