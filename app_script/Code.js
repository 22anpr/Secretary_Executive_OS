function doGet(e) {
  ensureSchema_();
  var action = String((e && e.parameter && e.parameter.action) || '').toLowerCase();

  if (action === 'dashboard') return json_(getDashboardPayload_());
  if (action === 'mastertasks' || action === 'tasks') return json_(listTasks_());
  if (action === 'task') return json_(getTaskById_(e && e.parameter ? e.parameter.taskId : ''));
  if (action === 'taskhistory') return json_(getTaskUpdateHistory_(e && e.parameter ? e.parameter.taskId : ''));
  if (action === 'users') return json_(listUsers_());
  if (action === 'auth') return json_(auth_(paramsToBody_(e)));
  if (action === 'addtask') return json_(addTask_(paramsToBody_(e)));
  if (action === 'edittask') return json_(editTask_(paramsToBody_(e)));
  if (action === 'updatestatus') return json_(updateTaskStatus_(paramsToBody_(e)));
  if (action === 'settings') return json_(getSettingsObject_());
  if (action === 'bootstrap' || action === 'health') {
    return json_({
      ok: true,
      message: 'SEP backend ready',
      sheets: {
        master: SEP.SHEETS.MASTER,
        users: SEP.SHEETS.USERS,
        audit: SEP.SHEETS.AUDIT,
        settings: SEP.SHEETS.SETTINGS,
        updates: SEP.SHEETS.TASK_UPDATES
      },
      masterHeaders: SEP.MASTER_HEADERS,
      userHeaders: SEP.USER_HEADERS,
      auditHeaders: SEP.AUDIT_HEADERS
    });
  }

  return json_({ ok: true, message: 'SEP backend ready' });
}

function paramsToBody_(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var body = {};
  Object.keys(p).forEach(function (k) { body[k] = p[k]; });
  var action = String(body.action || '').toLowerCase();
  if (action === 'addtask' || action === 'edittask' || action === 'updatestatus') {
    body.task = {
      taskId: body.taskId || body['Task ID'] || body.id || '',
      task: body.task || body.Task || '',
      officer: body.officer || body.Officer || '',
      section: body.section || body.Section || '',
      priority: body.priority || body.Priority || 'Medium',
      taskDate: body.taskDate || body['Task Date'] || body.entryDate || '',
      targetDate: body.targetDate || body['Target Date'] || body.DueDate || '',
      status: body.status || body.Status || '',
      progress: body.progress || body['Progress %'] || '',
      remarks: body.remarks || body.Remarks || ''
    };
  }
  return body;
}

function doPost(e) {
  ensureSchema_();
  var body = parseBody_(e);
  var action = String(body.action || '').toLowerCase();

  try {
    if (action === 'auth') return json_(auth_(body));
    if (action === 'addtask') return json_(addTask_(body));
    if (action === 'edittask') return json_(editTask_(body));
    if (action === 'updatetask') return json_(updateTask_(body));
    if (action === 'updatestatus') return json_(updateTaskStatus_(body));
    if (action === 'setup') return json_(setup_());
    if (action === 'logout') return json_(logout_(body));
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function setup_() {
  ensureSchema_();
  return {
    ok: true,
    message: 'Schema ensured'
  };
}

function logout_(body) {
  if (body && body.token) {
    CacheService.getScriptCache().remove(sessionKey_(String(body.token)));
  }
  return { ok: true, message: 'Logged out' };
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
