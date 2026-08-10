(function () {
  'use strict';

const API = 'https://script.google.com/macros/s/AKfycbz3kzwWx6_i29wupH2fnuLh8_yo5VONQmN0CK27PYFT72p8i2k3b1_5O_n4Tpfj6ZrgPQ/exec';
  const API = 'https://script.google.com/macros/s/AKfycbz3kzwWx6_i29wupH2fnuLh8_yo5VONQmN0CK27PYFT72p8i2k3b1_5O_n4Tpfj6ZrgPQ/exec';

  let DATA = { lastUpdated: '', updatedBy: '', settings: {}, sections: {} };
  let MASTER = [];
  let PAGE = 'home';
  let MASTER_QUERY = '';
  let autoTimer = null;

const BUCKETS = {
  over:  { l:'Overdue',  c:'m', e:'🟤' },
  crit:  { l:'Critical', c:'r', e:'🔴' },
  high:  { l:'High',     c:'o', e:'🟠' },
  att:   { l:'Attention',c:'y', e:'🟡' },
  track: { l:'On Track', c:'g', e:'🟢' },
  unk:   { l:'Unknown',  c:'s', e:'⚪' }
};

  const byId = (id) => document.getElementById(id);
  const safe = (v, d = '') => (v === undefined || v === null || String(v).trim() === '') ? d : String(v);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  function setMessage(msg) {
    const err = byId('err');
    if (err) err.textContent = msg || '';
  }

  function setLoading(msg) {
    const content = byId('content');
    if (content) content.innerHTML = '<div class="card"><h2>' + esc(msg || 'Loading...') + '</h2></div>';
  }

  function taskField(row, names) {
    for (const n of names) {
      const v = row && row[n];
      if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
    }
    return '';
  }

  function taskMatches(row, q) {
    if (!q) return true;
    return JSON.stringify(row).toLowerCase().includes(q.toLowerCase());
  }

  function startAutoRefresh() {
    clearInterval(autoTimer);
    const sec = parseInt(DATA.settings?.AutoRefresh || '60', 10);
    if (!Number.isFinite(sec) || sec <= 0) return;

    autoTimer = setInterval(async () => {
      if (!byId('app') || getComputedStyle(byId('app')).display === 'none') return;
      try {
        await loadData();
        render();
      } catch (e) {
        console.error(e);
      }
    }, sec * 1000);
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
      lastUpdated: dash?.settings?.LastUpdated || '',
      updatedBy: dash?.settings?.UpdatedBy || '',
      settings: dash?.settings || {},
      sections: dash?.sections || {}
    };

    MASTER = Array.isArray(mt) ? mt : [];
    startAutoRefresh();
  }

  function navButtons() {
    const keys = Object.keys(DATA.sections || {});
    const buttons = [];
    buttons.push('<button data-page="home" onclick="showHome()">🏠 Home</button>');
    keys.filter(k => !/home/i.test(k)).forEach(k => {
      buttons.push('<button data-page="section:' + esc(k) + '" onclick=\'showSection(' + JSON.stringify(k) + ')\'>'
        + esc(k) + '</button>');
    });
    buttons.push('<button data-page="master" onclick="showMasterTasks()">📋 Master Task Register</button>');
    buttons.push('<button data-page="refresh" onclick="refreshAll()">🔄 Refresh</button>');
    buttons.push('<button class="sep-logout" onclick="logout()">🔒 Logout</button>');
    return buttons.join('');
  }

  function stats() {
    const keys = Object.keys(DATA.sections || {});
    const totalItems = keys.reduce((s, k) => s + ((DATA.sections[k] || []).length), 0);
    const agendaKey = keys.find(k => /agenda|today|आज/i.test(k)) || '';
    const priorityKey = keys.find(k => /priority|प्राथमिक|urgent/i.test(k)) || '';
    const homeKey = keys.find(k => /home/i.test(k)) || keys[0] || '';
    return [
      ['Sections', keys.length],
      ['Total Items', totalItems],
      ['Master Tasks', MASTER.length],
      ['Agenda Items', agendaKey ? (DATA.sections[agendaKey] || []).length : 0],
      ['Priority Items', priorityKey ? (DATA.sections[priorityKey] || []).length : 0],
      ['Home Notes', homeKey ? (DATA.sections[homeKey] || []).length : 0],
    ].map(([label, val]) =>
      '<div class="stat"><div class="label">' + esc(label) + '</div><div class="value">' + esc(val) + '</div></div>'
    ).join('');
  }

  function renderHome() {
    const keys = Object.keys(DATA.sections || {});
    const homeKey = keys.find(k => /home/i.test(k)) || keys[0] || '';
    const homeItems = DATA.sections[homeKey] || [];

    const cards = keys.map(k => {
      const items = DATA.sections[k] || [];
      return '<div class="sep-section-card" onclick=\'showSection(' + JSON.stringify(k) + ')\'>'
        + '<div class="title">' + esc(k) + '</div>'
        + '<div class="meta">' + esc(items.length) + ' item(s)</div>'
        + '<div class="sep-chip primary">Open</div>'
        + '</div>';
    }).join('');

    const list = homeItems.length
      ? homeItems.map((x, i) => '<div class="sep-list-item"><div class="n">' + (i + 1) + '</div><div class="t">' + esc(x) + '</div></div>').join('')
      : '<div class="sep-empty">Home section is empty.</div>';

    byId('content').innerHTML = [
      '<div class="sep-hero">',
      '<h2>Good Day, Secretary Sir</h2>',
      '<p>Live dashboard connected to Google Sheets. Update the sheet and refresh to see the latest agenda and master task register instantly.</p>',
      '<div class="sep-actions">',
      '<button class="sep-action-btn" onclick="showMasterTasks()">📋 Master Task Register</button>',
      '<button class="sep-action-btn sep-ghost" onclick="refreshAll()">🔄 Refresh Data</button>',
      '</div>',
      '</div>',
      '<div class="sep-stat-grid">' + stats() + '</div>',
      '<div class="sep-panel"><h2>Home Notes</h2><div class="sep-list">' + list + '</div></div>',
      '<div class="sep-panel" style="margin-top:16px;"><h2>Sections</h2><div class="sep-section-grid">' + cards + '</div></div>'
    ].join('');
  }

  function renderSection(name) {
    const items = DATA.sections[name] || [];
    const list = items.length
      ? items.map((x, i) => '<div class="sep-list-item"><div class="n">' + (i + 1) + '</div><div class="t">' + esc(x) + '</div></div>').join('')
      : '<div class="sep-empty">No items found in this section.</div>';

    byId('content').innerHTML = '<div class="sep-panel"><h2>' + esc(name) + '</h2><div class="sep-list">' + list + '</div></div>';
  }

  function renderMaster() {
    const q = MASTER_QUERY.trim();
    const rows = MASTER.filter(r => taskMatches(r, q));

    const summary = [
      '<div class="sep-task-summary">',
      '<div class="stat"><div class="label">Total Tasks</div><div class="value">' + MASTER.length + '</div></div>',
      '<div class="stat"><div class="label">Matching</div><div class="value">' + rows.length + '</div></div>',
      '<div class="stat"><div class="label">Sections</div><div class="value">' + new Set(rows.map(r => taskField(r, ['संबंधित पदाधिकारी', 'Responsible Officer/Section', 'Officer', 'Section']))).size + '</div></div>',
      '</div>'
    ].join('');

    const cards = rows.length ? rows.map((r, i) => {
      const no = taskField(r, ['क्रमांक', 'ID', 'Sl', 'Serial', 'Serial No.']) || (i + 1);
      const task = taskField(r, ['कार्य', 'Task', 'Title']) || '—';
      const date = taskField(r, ['इंट्री की तिथि', 'Target Date', 'Date']) || '—';
      const officer = taskField(r, ['संबंधित पदाधिकारी', 'Responsible Officer/Section', 'Officer', 'Section']) || '—';
      const remark = taskField(r, ['अभ्युक्ति', 'Remarks', 'Remark']) || '—';
      return [
        '<div class="sep-task-card">',
        '<div class="top"><div class="id">#' + esc(no) + '</div><span class="sep-chip info">' + esc(date) + '</span></div>',
        '<div class="task">' + esc(task) + '</div>',
        '<div class="meta"><strong>Officer/Section:</strong> ' + esc(officer) + '</div>',
        '<div class="remarks"><strong>Remarks:</strong> ' + esc(remark) + '</div>',
        '</div>'
      ].join('');
    }).join('') : '<div class="sep-empty">No tasks match your search.</div>';

    byId('content').innerHTML = [
      '<div class="sep-panel">',
      '<h2>Master Task Register</h2>',
      '<div class="sep-toolbar">',
      '<input class="sep-input" type="search" placeholder="Search task, officer, date, remarks..." value="' + esc(q) + '" oninput="__sepSearchMaster(this.value)">',
      '<button class="sep-action-btn sep-ghost" onclick="__sepSearchMaster(\'\')">Clear Search</button>',
      '<button class="sep-action-btn" onclick="showHome()">Back to Home</button>',
      '</div>',
      summary,
      '<div class="sep-task-grid">' + cards + '</div>',
      '</div>'
    ].join('');
  }

  function render() {
    const updated = byId('updated');
    const nav = byId('nav');
    const content = byId('content');

    if (updated) {
      updated.textContent = 'Last Updated: ' + safe(DATA.lastUpdated, '—')
        + ' | Updated By: ' + safe(DATA.updatedBy, '—')
        + ' | Auto-refresh: ' + safe(DATA.settings?.AutoRefresh, '60') + 's';
    }
    if (nav) nav.innerHTML = navButtons();

    if (PAGE === 'home') renderHome();
    else if (PAGE === 'master') renderMaster();
    else if (PAGE.startsWith('section:')) renderSection(PAGE.slice(8));
    else renderHome();

    document.querySelectorAll('#nav button[data-page]').forEach(btn => {
      btn.classList.toggle('sep-active', btn.dataset.page === PAGE);
    });

    if (!content) setMessage('Content container missing.');
  }

  async function refreshAll() {
    if (byId('content')) byId('content').innerHTML = '<div class="card"><h2>Loading...</h2></div>';
    await loadData();
    PAGE = 'home';
    render();
  }

  async function unlock() {
    const pw = byId('pw');
    if (!pw) return;

    if (pw.value !== PASSWORD) {
      setMessage('Wrong password');
      return;
    }

    sessionStorage.setItem('sep_login', '1');
    if (byId('login')) byId('login').style.display = 'none';
    if (byId('app')) byId('app').style.display = 'block';
    setMessage('');

    try {
      await refreshAll();
    } catch (e) {
      console.error(e);
      setMessage('Data load failed: ' + (e && e.message ? e.message : 'unknown error'));
      if (byId('login')) byId('login').style.display = 'flex';
      if (byId('app')) byId('app').style.display = 'none';
      sessionStorage.removeItem('sep_login');
    }
  }

  function showHome() { PAGE = 'home'; render(); }
  function showMasterTasks() { PAGE = 'master'; render(); }
  function showSection(name) { PAGE = 'section:' + name; render(); }
  function logout() { sessionStorage.removeItem('sep_login'); location.reload(); }

  function bindGlobals() {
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
  }

  function bindEnter() {
    const pw = byId('pw');
    if (pw) pw.addEventListener('keydown', (e) => { if (e.key === 'Enter') unlock(); });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    bindGlobals();
    bindEnter();

    if (sessionStorage.getItem('sep_login') === '1') {
      if (byId('login')) byId('login').style.display = 'none';
      if (byId('app')) byId('app').style.display = 'block';
      try {
        await refreshAll();
      } catch (e) {
        console.error(e);
        setMessage('Data load failed: ' + (e && e.message ? e.message : 'unknown error'));
      }
    } else {
      if (byId('login')) byId('login').style.display = 'flex';
      if (byId('app')) byId('app').style.display = 'none';
    }
  });
})();
