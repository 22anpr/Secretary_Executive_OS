(function (window) {
  'use strict';

  function apiUrl() {
    return window.SEP_API_URL || 'https://script.google.com/macros/s/AKfycbzUsKjvq40h3Fowvz8UzqR3hRhY8q0TfF4jvn9c3G1rxFlGyB9J_oYEIxrlmW0cSSLxIw/exec';
  }

  function todayISO() {
    const d = new Date();
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  }

  function injectStyles() {
    if (document.getElementById('sep-task-css')) return;
    const css = document.createElement('style');
    css.id = 'sep-task-css';
    css.textContent = `
      .sep-task-wrap{
        min-height:100vh;
        font-family:Segoe UI,Arial,sans-serif;
        background:linear-gradient(180deg,#f6f9fe,#eef3f9);
        color:#122033;
        padding:16px;
      }
      .sep-task-header{
        background:linear-gradient(135deg,#0b3d91,#10306a 55%, #144f94);
        color:#fff;
        border-radius:22px;
        padding:18px 20px;
        box-shadow:0 14px 40px rgba(10,30,70,.10);
        position:sticky;
        top:12px;
        z-index:20;
      }
      .sep-task-header h1{ margin:0; font-size:1.5rem; }
      .sep-task-header p{ margin:6px 0 0; color:rgba(255,255,255,.86); }
      .sep-task-grid{
        display:grid;
        grid-template-columns:1fr;
        gap:16px;
        max-width:1100px;
        margin:16px auto 0;
      }
      .sep-task-panel{
        background:#fff;
        border:1px solid #d9e2ef;
        border-radius:22px;
        box-shadow:0 8px 24px rgba(10,30,70,.08);
        padding:18px;
      }
      .sep-task-panel h2{
        margin:0 0 14px;
        color:#0b3d91;
      }
      .sep-form{
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(240px,1fr));
        gap:12px;
      }
      .sep-field{
        display:flex;
        flex-direction:column;
        gap:6px;
      }
      .sep-field label{
        font-size:.82rem;
        font-weight:900;
        color:#64748b;
        text-transform:uppercase;
        letter-spacing:.08em;
      }
      .sep-field input,
      .sep-field select,
      .sep-field textarea{
        width:100%;
        padding:12px 14px;
        border:1px solid #d9e2ef;
        border-radius:14px;
        font-size:1rem;
        outline:none;
        background:#fff;
      }
      .sep-field input:focus,
      .sep-field select:focus,
      .sep-field textarea:focus{
        border-color:#1f7ae0;
        box-shadow:0 0 0 4px rgba(13,110,253,.12);
      }
      .sep-field textarea{
        min-height:110px;
        resize:vertical;
      }
      .sep-full{ grid-column:1/-1; }
      .sep-actions{
        display:flex;
        gap:10px;
        flex-wrap:wrap;
        margin-top:8px;
      }
      .sep-btn{
        border:none;
        border-radius:14px;
        padding:12px 16px;
        font-weight:800;
        cursor:pointer;
        color:#fff;
        background:linear-gradient(135deg,#0b3d91,#154ca8);
        box-shadow:0 8px 24px rgba(10,30,70,.10);
      }
      .sep-btn.ghost{
        background:#fff;
        color:#0b3d91;
        border:1px solid #d9e2ef;
      }
      .sep-note{
        background:#f8fbff;
        border:1px solid #e6edf7;
        border-radius:16px;
        padding:12px 14px;
        color:#334155;
        line-height:1.6;
      }
      .sep-userbox{
        display:flex;
        flex-wrap:wrap;
        gap:8px;
        align-items:center;
        margin-bottom:12px;
      }
      .sep-chip{
        display:inline-flex;
        padding:5px 10px;
        border-radius:999px;
        background:#eef4ff;
        color:#0b3d91;
        font-weight:800;
        font-size:.82rem;
      }
      .sep-msg{
        min-height:1.2em;
        margin-top:10px;
        font-weight:700;
      }
      .sep-msg.ok{ color:#198754; }
      .sep-msg.err{ color:#dc3545; }
      @media (max-width: 720px){
        .sep-task-wrap{ padding:10px; }
        .sep-task-header{ top:8px; border-radius:18px; }
      }
    `;
    document.head.appendChild(css);
  }

  function getSession() {
    return window.SEPAuth ? window.SEPAuth.getSession() : null;
  }

  function buildPayload(form, session, mode, taskId) {
    const fd = new FormData(form);
    return {
      action: mode === 'edit' ? 'updatetask' : 'addtask',
      token: session.token,
      task: {
        taskId: taskId || '',
        task: String(fd.get('task') || '').trim(),
        officer: String(fd.get('officer') || '').trim(),
        section: String(fd.get('section') || '').trim(),
        priority: String(fd.get('priority') || 'Normal').trim(),
        taskDate: String(fd.get('taskDate') || todayISO()).trim(),
        targetDate: String(fd.get('targetDate') || '').trim(),
        status: String(fd.get('status') || 'Pending').trim(),
        progress: String(fd.get('progress') || '').trim(),
        remarks: String(fd.get('remarks') || '').trim()
      }
    };
  }

  async function submitPayload(payload) {
    const task = (payload && payload.task && typeof payload.task === 'object')
      ? payload.task
      : {};

    const formBody = new URLSearchParams({
      action: String(payload.action || ''),
      token: String(payload.token || ''),
      taskId: String(task.taskId || ''),
      task: String(task.task || ''),
      officer: String(task.officer || ''),
      section: String(task.section || ''),
      priority: String(task.priority || 'Normal'),
      taskDate: String(task.taskDate || ''),
      targetDate: String(task.targetDate || ''),
      status: String(task.status || 'Pending'),
      progress: String(task.progress || ''),
      remarks: String(task.remarks || '')
    });

    const res = await fetch(apiUrl(), {
      method: 'POST',
      body: formBody
    });

    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Save failed');
    return data;
  }

  function renderLogin(root, onLogin) {
    if (!window.SEPAuth) throw new Error('SEPAuth not loaded');
    window.SEPAuth.renderLogin(root.id, {
      title: 'Officer Access',
      subtitle: 'Use your assigned username to add tasks and update details.',
      onLogin
    });
  }

  function renderForm(root, options = {}) {
    const session = getSession();
    if (!session) {
      renderLogin(root, () => renderForm(root, options));
      return;
    }

    const mode = options.mode || 'create';
    const task = options.task || {};
    const taskId = task['Task ID'] || task['क्रमांक'] || task.taskId || '';
    const today = todayISO();
    const currentTaskDate = task['Task Date'] || task['इंट्री की तिथि'] || task['Entry Date'] || today;
    const currentTargetDate = task['Target Date'] || task['लक्ष्य तिथि'] || task['Due Date'] || '';
    const currentStatus = task['Status'] || task['स्थिति'] || 'Pending';
    const currentProgress = task['Progress %'] || task['Progress'] || '';

    root.innerHTML = `
      <div class="sep-task-wrap">
        <div class="sep-task-header">
          <h1>Secretary Executive Portal</h1>
          <p>Add tasks, assign officers, and keep audit history automatically.</p>
        </div>

        <div class="sep-task-grid">
          <div class="sep-task-panel">
            <div class="sep-userbox">
              <span class="sep-chip">${session.name}</span>
              <span class="sep-chip">${session.designation}</span>
              <span class="sep-chip">${session.role}</span>
            </div>

            <h2>${mode === 'edit' ? 'Edit Task' : 'Add New Task'}</h2>
            <div class="sep-note">
              Task Date is auto-recorded. Target Date controls deadline colours in SEP OS.
            </div>

            <form id="sepTaskForm" class="sep-form" style="margin-top:14px;">
              <div class="sep-field sep-full">
                <label>Task Title</label>
                <input name="task" required value="${escapeHtml(task.task || task.Task || '')}" placeholder="e.g. Prepare VC note">
              </div>

              <div class="sep-field">
                <label>Officer</label>
                <select name="officer" required data-current="${escapeHtml(task.officer || task.Officer || '')}"><option value="">Loading officers…</option></select>
              </div>

              <div class="sep-field">
                <label>Section</label>
                <select name="section" required>
                <option value="">Select Section</option>
                ${window.SEPReview.SECTIONS.map(x => `<option value="${escapeHtml(x)}" ${window.SEPReview.section(task.section || task.Section || '')===x?'selected':''}>${escapeHtml(x)}</option>`).join('')}
                </select>
              </div>

              <div class="sep-field">
                <label>Priority</label>
                <select name="priority">
                  ${window.SEPReview.LEVELS.map(p => `<option ${window.SEPReview.priority(task.priority || task.Priority || 'Normal') === p ? 'selected' : ''}>${p}</option>`).join('')}
                </select>
              </div>

              <div class="sep-field">
                <label>Status</label>
                <select name="status">
                  ${['Pending','In Progress','Completed','On Hold'].map(s => `<option ${String(currentStatus) === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </div>

              <div class="sep-field">
                <label>Task Date</label>
                <input type="date" name="taskDate" value="${escapeHtml(currentTaskDate)}">
              </div>

              <div class="sep-field">
                <label>Target Date</label>
                <input type="date" name="targetDate" value="${escapeHtml(currentTargetDate)}" required>
              </div>

              <div class="sep-field">
                <label>Progress %</label>
                <input name="progress" value="${escapeHtml(currentProgress)}" placeholder="e.g. 60%">
              </div>

              <div class="sep-field sep-full">
                <label>Remarks</label>
                <textarea name="remarks" placeholder="Short remarks / context">${escapeHtml(task.remarks || task.Remarks || '')}</textarea>
              </div>

              <input type="hidden" name="taskId" value="${escapeHtml(taskId)}">

              <div class="sep-field sep-full">
                <div class="sep-actions">
                  <button type="submit" class="sep-btn">${mode === 'edit' ? 'Update Task' : 'Save Task'}</button>
                  <button type="button" class="sep-btn ghost" id="sepLogoutBtn">Logout</button>
                </div>
                <div id="sepMsg" class="sep-msg"></div>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    const form = root.querySelector('#sepTaskForm');

    const officerSelect=form.querySelector('select[name="officer"]');
    const currentOfficer=officerSelect.dataset.current||'';
    (async()=>{
      try{
        const users=await window.SEPAuth.fetchUsers();
        const active=users.filter(u=>String(u.Active||'Yes').toLowerCase()==='yes');
        const names=[...new Set(active.map(u=>String(u.Name||'').trim()).filter(Boolean))];
        officerSelect.innerHTML='<option value="">Select Officer</option>'+names.map(n=>'<option value="'+escapeHtml(n)+'">'+escapeHtml(n)+'</option>').join('');
        if(currentOfficer&&!names.includes(currentOfficer)){
          officerSelect.insertAdjacentHTML('beforeend','<option value="'+escapeHtml(currentOfficer)+'">'+escapeHtml(currentOfficer)+' (legacy)</option>');
        }
        if(currentOfficer)officerSelect.value=currentOfficer;
      }catch(e){
        officerSelect.innerHTML='<option value="">Officer list unavailable — reload to retry</option>';
      }
    })();
    const sectionSelect=form.querySelector('select[name="section"]');
    const currentSection=String(task.section || task.Section || '').trim();
    const canonical=window.SEPReview.section(currentSection);
    if(currentSection&&!window.SEPReview.SECTIONS.includes(canonical)){
       sectionSelect.insertAdjacentHTML('beforeend','<option value="'+escapeHtml(currentSection)+'">'+escapeHtml(currentSection)+' (legacy)</option>');
       sectionSelect.value=currentSection;
    }
    const msg = root.querySelector('#sepMsg');
    const logoutBtn = root.querySelector('#sepLogoutBtn');

    logoutBtn.addEventListener('click', async () => {
      if (window.SEPAuth) await window.SEPAuth.logout();
      renderLogin(root, () => renderForm(root, options));
    });

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      msg.className = 'sep-msg';
      msg.textContent = 'Saving...';

      try {
        const payload = buildPayload(form, session, mode, taskId);
        const result = await submitPayload(payload);
        msg.className = 'sep-msg ok';
        msg.textContent = result.message || 'Saved successfully';

        if (typeof options.onSaved === 'function') {
          options.onSaved(result.task || null, result);
        }

        if (mode !== 'edit') {
          form.reset();
          form.querySelector('input[name="taskDate"]').value = todayISO();
          form.querySelector('select[name="priority"]').value = 'Normal';
          form.querySelector('select[name="status"]').value = 'Pending';
        }
      } catch (e) {
        msg.className = 'sep-msg err';
        msg.textContent = e.message || 'Save failed';
      }
    });
  }

  function init(containerId = 'sepRoot', options = {}) {
    injectStyles();
    const root = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
    if (!root) throw new Error('Task form container not found');

    const session = getSession();
    if (!session) {
      renderLogin(root, () => renderForm(root, options));
    } else {
      renderForm(root, options);
    }
  }

  function escapeHtml(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  window.SEPTaskApp = {
    init,
    renderForm,
    renderLogin,
    getSession
  };
})(window);