
(function () {
  const PASSWORD = 'DRLRsec@1';
  const API = 'https://script.google.com/macros/s/AKfycbz3kzwWx6_i29wupH2fnuLh8_yo5VONQmN0CK27PYFT72p8i2k3b1_5O_n4Tpfj6ZrgPQ/exec';

  let DATA = { lastUpdated: '', updatedBy: '', sections: {}, settings: {} };
  let MASTER = [];
  let PAGE = 'home';
  let MASTER_QUERY = '';
  let autoTimer = null;

  function byId(id) { return document.getElementById(id); }

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  function safe(v, d = '') {
    return (v === undefined || v === null || String(v).trim() === '') ? d : String(v);
  }

  function showError(message) {
    const content = byId('content');
    if (content) {
      content.innerHTML = `
        <div class="card" style="background:#fff6f6;border:1px solid #ffd0d5;color:#b42318;">
          <h2>Unable to load data</h2>
          <p>${esc(message)}</p>
        </div>`;
    }
  }

  function taskField(row, names) {
    for (const n of names) {
      if (row[n] !== undefined && row[n] !== null && String(row[n]).trim() !== '') return String(row[n]);
    }
    return '';
  }

  async function loadData() {
    const [dashRes, mtRes] = await Promise.all([
      fetch(API + '?action=dashboard', { cache: 'no-store' }),
      fetch(API + '?action=mastertasks', { cache: 'no-store' })
    ]);

    if (!dashRes.ok) throw new Error('Dashboard API error');
    if (!mtRes.ok) throw new Error('MasterTasks API error');

    const dash = await dashRes.json();
    const mt = await mtRes.json();

    DATA = {
      lastUpdated: dash.settings?.LastUpdated || '',
      updatedBy: dash.settings?.UpdatedBy || '',
      sections: dash.sections || {},
      settings: dash.settings || {}
    };
    MASTER = Array.isArray(mt) ? mt : [];

    const refresh = parseInt(DATA.settings?.AutoRefresh || '60', 10);
    if (!isNaN(refresh) && refresh > 0) {
      clearInterval(autoTimer);
      autoTimer = setInterval(async () => {
        if (byId('app') && getComputedStyle(byId('app')).display !== 'none') {
          try {
            await loadData();
            render();
          } catch (e) {
            console.error(e);
          }
        }
      }, refresh * 1000);
    }
  }

  async function refreshAll() {
    if (byId('content')) byId('content').innerHTML = '<div class="card"><h2>Loading...</h2></div>';
    await loadData();
    PAGE = 'home';
    render();
  }

  async function unlock() {
    const pw = byId('pw');
    const err = byId('err');
    if (!pw) return;

    if (pw.value !== PASSWORD) {
      if (err) err.textContent = 'Wrong password';
      return;
    }

    sessionStorage.setItem('sep_login', '1');
    if (byId('login')) byId('login').style.display = 'none';
    if (byId('app')) byId('app').style.display = 'block';
    if (err) err.textContent = '';

    try {
      await refreshAll();
    } catch (e) {
      showError(e.message || String(e));
    }
  }

  function setPage(p) {
    PAGE = p;
    render();
  }
  function showHome() { setPage('home'); }
  function showMasterTasks() { setPage('master'); }
  function showSection(name) { PAGE = 'section:' + name; render(); }
  function logout() {
    sessionStorage.removeItem('sep_login');
    location.reload();
  }

  function navButtons() {
    const keys = Object.keys(DATA.sections || {});
    return [
      `<button data-page="home" onclick="showHome()">🏠 Home</button>`,
      ...keys.filter(k => !/home/i.test(k)).map(k => `<button data-page="section:${esc(k)}" onclick='showSection(${JSON.stringify(k)})'>${esc(k)}</button>`),
      `<button data-page="master" onclick="showMasterTasks()">📋 Master Task Register</button>`,
      `<button data-page="refresh" onclick="refreshAll()">🔄 Refresh</button>`,
      `<button class="sep-logout" onclick="logout()">🔒 Logout</button>`
    ].join('');
  }

  function stats() {
    const keys = Object.keys(DATA.sections || {});
    const totalItems = keys.reduce((s, k) => s + ((DATA.sections[k] || []).length), 0);
    const agendaKey = keys.find(k => /agenda|today|आज/i.test(k)) || '';
    const priorityKey = keys.find(k => /priority|प्राथमिक|urgent/i.test(k)) || '';
    return [
      ['Sections', keys.length],
      ['Total Items', totalItems],
      ['Master Tasks', MASTER.length],
      ['Agenda Items', agendaKey ? (DATA.sections[agendaKey] || []).length : 0],
      ['Priority Items', priorityKey ? (DATA.sections[priorityKey] || []).length : 0]
    ].map(([label, val]) => `<div class="stat"><div class="label">${esc(label)}</div><div class="value">${esc(val)}</div></div>`).join('');
  }

  function renderHome() {
    const keys = Object.keys(DATA.sections || {});
    const homeKey = keys.find(k => /home/i.test(k)) || keys[0] || '';
    const homeItems = DATA.sections[homeKey] || [];
    const cards = keys.map(k => {
      const items = DATA.sections[k] || [];
      return `<div class="sep-section-card" onclick='showSection(${JSON.stringify(k)})'><div class="title">${esc(k)}</div><div class="meta">${items.length} item(s)</div><div class="sep-chip primary">Open</div></div>`;
    }).join('');
    const list = homeItems.length
      ? homeItems.map((x, i) => `<div class="sep-list-item"><div class="n">${i+1}</div><div class="t">${esc(x)}</div></div>`).join('')
      : `<div class="sep-empty">Home section is empty.</div>`;
    byId('content').innerHTML = `
      <div class="sep-hero">
        <h2>Good Day, Secretary Sir</h2>
        <p>Live dashboard connected to Google Sheets. Update the sheet and refresh to see the latest agenda and master task register.</p>
        <div class="sep-actions">
          <button class="sep-action-btn" onclick="showMasterTasks()">📋 Master Task Register</button>
          <button class="sep-action-btn sep-ghost" onclick="refreshAll()">🔄 Refresh Data</button>
        </div>
      </div>
      <div class="sep-stat-grid">${stats()}</div>
      <div class="sep-panel"><h2>Home Notes</h2><div class="sep-list">${list}</div></div>
      <div class="sep-panel" style="margin-top:16px;"><h2>Sections</h2><div class="sep-section-grid">${cards}</div></div>
    `;
  }

  function renderSection(name) {
    const items = DATA.sections[name] || [];
    const list = items.length
      ? items.map((x, i) => `<div class="sep-list-item"><div class="n">${i+1}</div><div class="t">${esc(x)}</div></div>`).join('')
      : `<div class="sep-empty">No items found in this section.</div>`;
    byId('content').innerHTML = `<div class="sep-panel"><h2>${esc(name)}</h2><div class="sep-list">${list}</div></div>`;
  }

  function matchTask(row, q) {
    return !q || JSON.stringify(row).toLowerCase().includes(q.toLowerCase());
  }

  function renderMaster() {
    const q = MASTER_QUERY.trim();
    const rows = MASTER.filter(r => matchTask(r, q));
    const summary = `
      <div class="sep-task-summary">
        <div class="stat"><div class="label">Total Tasks</div><div class="value">${MASTER.length}</div></div>
        <div class="stat"><div class="label">Matching</div><div class="value">${rows.length}</div></div>
        <div class="stat"><div class="label">Sections</div><div class="value">${new Set(rows.map(r => taskField(r, ['संबंधित पदाधिकारी','Responsible Officer/Section','Officer','Section']))).size}</div></div>
      </div>`;
    const cards = rows.length ? rows.map((r, i) => {
      const no = taskField(r, ['क्रमांक','ID','Sl','Serial','Serial No.']) || (i + 1);
      const task = taskField(r, ['कार्य','Task','Title']) || '—';
      const date = taskField(r, ['इंट्री की तिथि','Target Date','Date']) || '—';
      const officer = taskField(r, ['संबंधित पदाधिकारी','Responsible Officer/Section','Officer','Section']) || '—';
      const remark = taskField(r, ['अभ्युक्ति','Remarks','Remark']) || '—';
      return `<div class="sep-task-card"><div class="top"><div class="id">#${esc(no)}</div><span class="sep-chip info">${esc(date)}</span></div><div class="task">${esc(task)}</div><div class="meta"><strong>Officer/Section:</strong> ${esc(officer)}</div><div class="remarks"><strong>Remarks:</strong> ${esc(remark)}</div></div>`;
    }).join('') : `<div class="sep-empty">No tasks match your search.</div>`;
    byId('content').innerHTML = `
      <div class="sep-panel">
        <h2>Master Task Register</h2>
        <div class="sep-toolbar">
          <input class="sep-input" type="search" placeholder="Search task, officer, date, remarks..." value="${esc(q)}" oninput="__sepSearchMaster(this.value)">
          <button class="sep-action-btn sep-ghost" onclick="__sepSearchMaster('')">Clear Search</button>
          <button class="sep-action-btn" onclick="showHome()">Back to Home</button>
        </div>
        ${summary}
        <div class="sep-task-grid">${cards}</div>
      </div>
    `;
  }

  function render() {
    const updated = byId('updated');
    if (updated) {
      updated.textContent = `Last Updated: ${safe(DATA.lastUpdated,'—')} | Updated By: ${safe(DATA.updatedBy,'—')} | Auto-refresh: ${safe((DATA.settings||{}).AutoRefresh,'60')}s`;
    }

    const nav = byId('nav');
    if (nav) nav.innerHTML = navButtons();

    if (PAGE === 'home') renderHome();
    else if (PAGE === 'master') renderMaster();
    else if (PAGE.startsWith('section:')) renderSection(PAGE.slice(8));
    else renderHome();

    document.querySelectorAll('#nav button[data-page]').forEach(btn => {
      btn.classList.toggle('sep-active', btn.dataset.page === PAGE);
    });
  }

  async function init() {
    if (!window.__sepBound) {
      window.__sepBound = true;
      window.unlock = unlock;
      window.logout = logout;
      window.showHome = showHome;
      window.showSection = showSection;
      window.showMasterTasks = showMasterTasks;
      window.refreshAll = refreshAll;
      window.__sepSearchMaster = function (v) {
        MASTER_QUERY = String(v || '');
        if (PAGE === 'master') renderMaster();
      };
      const pw = byId('pw');
      if (pw) pw.addEventListener('keydown', e => { if (e.key === 'Enter') unlock(); });
    }

    if (sessionStorage.getItem('sep_login') === '1') {
      if (byId('login')) byId('login').style.display = 'none';
      if (byId('app')) byId('app').style.display = 'block';
      try {
        await refreshAll();
      } catch (e) {
        showError(e.message || String(e));
      }
    } else {
      if (byId('login')) byId('login').style.display = 'flex';
      if (byId('app')) byId('app').style.display = 'none';
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();

