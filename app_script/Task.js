function addTask_(body) {
  var session = requireSession_(body.token, ['Admin', 'Editor', 'Director', 'OSD', 'Section Officer']);
  var payload = (body && body.task && typeof body.task === 'object' && !Array.isArray(body.task)) ? body.task : body;

  var sheet = getMasterSheet_();
  var headers = getHeaders_(sheet);

  var taskText = String(payload.task || payload.Task || '').trim();
  if (!taskText) throw new Error('Task title is required');

  var targetDate = normalizeDate_(payload.targetDate || payload['Target Date'] || payload.Target_Date || '');
  if (!targetDate) throw new Error('Target date is required');

  var taskDate = normalizeDate_(payload.taskDate || payload['Task Date'] || payload.entryDate || new Date());
  var status = String(payload.status || payload.Status || 'Not Started').trim();
  var progress = normalizeProgress_(payload.progress || payload['Progress %'] || '');

  var rowObj = {
    'Task ID': nextTaskId_(sheet),
    'Task': taskText,
    'Officer': String(payload.officer || payload.Officer || '').trim(),
    'Section': String(payload.section || payload.Section || '').trim(),
    'Priority': String(payload.priority || payload.Priority || 'Medium').trim(),
    'Task Date': taskDate,
    'Target Date': targetDate,
    'Status': status,
    'Progress %': progress || (status === 'Completed' ? '100' : '0'),
    'Remarks': String(payload.remarks || payload.Remarks || '').trim(),
    'Created By': session.name,
    'Created On': nowStamp_(),
    'Last Edited By': session.name,
    'Last Edited On': nowStamp_()
  };

  var row = buildRowFromHeaders_(headers, rowObj);
  sheet.appendRow(row);

  writeAudit_(session.name, 'CREATE', rowObj['Task ID'], '', '', JSON.stringify(rowObj));
  touchSettings_(session.name);

  return {
    ok: true,
    message: 'Task added',
    task: augmentTaskRecord_(rowObj, null)
  };
}

function editTask_(body) {
  var session = requireSession_(body.token, ['Admin', 'Editor', 'Director', 'OSD', 'Section Officer']);
  var payload = (body && body.task && typeof body.task === 'object' && !Array.isArray(body.task)) ? body.task : body;
  var taskId = String(payload.taskId || payload['Task ID'] || payload.id || '').trim();
  if (!taskId) throw new Error('Task ID is required');

  var sheet = getMasterSheet_();
  var result = updateSheetRowById_(sheet, taskId, {
    'Task': String(payload.task || payload.Task || '').trim(),
    'Officer': String(payload.officer || payload.Officer || '').trim(),
    'Section': String(payload.section || payload.Section || '').trim(),
    'Priority': String(payload.priority || payload.Priority || 'Medium').trim(),
    'Task Date': normalizeDate_(payload.taskDate || payload['Task Date'] || ''),
    'Target Date': normalizeDate_(payload.targetDate || payload['Target Date'] || ''),
    'Remarks': String(payload.remarks || payload.Remarks || '').trim(),
    'Last Edited By': session.name,
    'Last Edited On': nowStamp_()
  }, ['Task ID', 'क्रमांक', 'ID']);

  writeAudit_(session.name, 'EDIT', taskId, JSON.stringify(result.before), '', JSON.stringify(result.after));
  touchSettings_(session.name);

  var latest = getLatestTaskUpdate_(taskId);
  return {
    ok: true,
    message: 'Task updated',
    task: augmentTaskRecord_(result.obj, latest)
  };
}

function updateTask_(body) {
  var session = requireSession_(body.token, ['Admin', 'Editor', 'Director', 'OSD', 'Section Officer']);
  var payload = (body && body.task && typeof body.task === 'object' && !Array.isArray(body.task)) ? body.task : body;
  var taskId = String(payload.taskId || payload['Task ID'] || payload.id || '').trim();
  if (!taskId) throw new Error('Task ID is required');

  var taskRef = findTaskRowById_(taskId);
  if (!taskRef) throw new Error('Task not found: ' + taskId);

  var current = taskRef.obj;
  var has = function (keys) {
    for (var i = 0; i < keys.length; i++) {
      if (Object.prototype.hasOwnProperty.call(payload, keys[i])) return true;
    }
    return false;
  };
  var value = function (keys, fallback) {
    for (var i = 0; i < keys.length; i++) {
      if (Object.prototype.hasOwnProperty.call(payload, keys[i])) return payload[keys[i]];
    }
    return fallback;
  };

  var statusSupplied = has(['status', 'Status']);
  var progressSupplied = has(['progress', 'Progress %', 'Progress']);
  var remarksSupplied = has(['remarks', 'Remarks']);
  var status = String(value(['status', 'Status'], current.Status || current['स्थिति'] || '')).trim();
  var progress = normalizeProgress_(value(['progress', 'Progress %', 'Progress'], current['Progress %'] || current.Progress || ''));
  var remarks = String(value(['remarks', 'Remarks'], current.Remarks || current['अभ्युक्ति'] || '')).trim();

  if (status === 'Completed' && progress === '') progress = '100';
  if (status === 'Not Started' && progress === '') progress = '0';

  var oldStatus = String(current.Status || current['स्थिति'] || '').trim();
  var oldProgress = normalizeProgress_(current['Progress %'] || current.Progress || '');
  var oldRemarks = String(current.Remarks || current['अभ्युक्ति'] || '').trim();
  var statusUpdateChanged = (statusSupplied && status !== oldStatus) ||
    (progressSupplied && progress !== oldProgress) ||
    (remarksSupplied && remarks !== oldRemarks);

  var result = updateSheetRowById_(getMasterSheet_(), taskId, {
    'Task': String(value(['task', 'Task'], current.Task || current['कार्य'] || '')).trim(),
    'Officer': String(value(['officer', 'Officer'], current.Officer || current['संबंधित पदाधिकारी'] || '')).trim(),
    'Section': String(value(['section', 'Section'], current.Section || '')).trim(),
    'Priority': String(value(['priority', 'Priority'], current.Priority || 'Medium')).trim(),
    'Task Date': normalizeDate_(value(['taskDate', 'Task Date'], current['Task Date'] || current['इंट्री की तिथि'] || '')),
    'Target Date': normalizeDate_(value(['targetDate', 'Target Date'], current['Target Date'] || current['लक्ष्य तिथि'] || current['Due Date'] || '')),
    'Status': status,
    'Progress %': progress,
    'Remarks': remarks,
    'Last Edited By': session.name,
    'Last Edited On': nowStamp_()
  }, ['Task ID', 'क्रमांक', 'ID']);

  var latest = null;
  if (statusUpdateChanged) {
    latest = appendTaskUpdate_(taskId, status, progress, remarks, session.name);
  }

  writeAudit_(session.name, 'UPDATE', taskId, JSON.stringify(result.before), '', JSON.stringify(result.after));
  touchSettings_(session.name);

  return {
    ok: true,
    message: 'Task updated',
    task: augmentTaskRecord_(result.obj, latest || getLatestTaskUpdate_(taskId))
  };
}

function getTaskById_(taskId) {
  taskId = String(taskId || '').trim();
  if (!taskId) return { ok: false, error: 'Task ID is required' };

  var sheet = getMasterSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return { ok: false, error: 'Task not found' };
  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  var idIdx = findHeaderIndex_(headers, ['Task ID', 'क्रमांक', 'ID']);
  if (idIdx < 0) return { ok: false, error: 'Task ID column not found' };

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][idIdx] || '').trim() === taskId) {
      var obj = rowToObj_(headers, values[i]);
      var latest = getLatestTaskUpdate_(taskId);
      var history = getTaskUpdateHistory_(taskId);
      return {
        ok: true,
        task: augmentTaskRecord_(obj, latest),
        latestUpdate: latest || null,
        history: history
      };
    }
  }
  return { ok: false, error: 'Task not found: ' + taskId };
}

function listTasks_() {
  var sheet = getMasterSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  var latestMap = getLatestTaskUpdatesMap_();
  var out = [];

  for (var i = 1; i < values.length; i++) {
    var obj = rowToObj_(headers, values[i]);
    if (!Object.keys(obj).length) continue;
    var id = String(obj['Task ID'] || obj['क्रमांक'] || obj.ID || '').trim();
    out.push(augmentTaskRecord_(obj, latestMap[id] || null));
  }
  return out;
}

function augmentTaskRecord_(obj, latest) {
  obj = obj || {};
  var id = String(obj['Task ID'] || obj['क्रमांक'] || obj.ID || '').trim();
  latest = latest || null;

  var currentStatus = latest && (latest['Status'] || latest.Status) ? String(latest['Status'] || latest.Status) : String(obj['Status'] || obj.Status || '');
  var currentProgress = latest && (latest['Progress %'] || latest.Progress) ? String(latest['Progress %'] || latest.Progress) : String(obj['Progress %'] || obj.Progress || '');
  var currentRemarks = latest && (latest['Remarks'] || latest.Remarks) ? String(latest['Remarks'] || latest.Remarks) : String(obj['Remarks'] || obj.Remarks || '');
  var updatedBy = latest && (latest['Updated By'] || latest.UpdatedBy) ? String(latest['Updated By'] || latest.UpdatedBy) : String(obj['Last Edited By'] || obj['Created By'] || '');
  var updatedOn = latest && (latest['Updated On'] || latest.UpdatedOn) ? String(latest['Updated On'] || latest.UpdatedOn) : String(obj['Last Edited On'] || obj['Created On'] || '');

  return Object.assign({}, obj, {
    'Task ID': id,
    'क्रमांक': id,
    'ID': id,
    'Task': obj.Task || obj['कार्य'] || obj.Title || '',
    'कार्य': obj.Task || obj['कार्य'] || obj.Title || '',
    'Officer': obj.Officer || obj['संबंधित पदाधिकारी'] || obj['Responsible Officer/Section'] || '',
    'संबंधित पदाधिकारी': obj.Officer || obj['संबंधित पदाधिकारी'] || obj['Responsible Officer/Section'] || '',
    'Section': obj.Section || obj['Section'] || '',
    'Priority': obj.Priority || obj['Priority'] || '',
    'Task Date': obj['Task Date'] || obj['इंट्री की तिथि'] || obj['Entry Date'] || '',
    'इंट्री की तिथि': obj['Task Date'] || obj['इंट्री की तिथि'] || obj['Entry Date'] || '',
    'Entry Date': obj['Task Date'] || obj['इंट्री की तिथि'] || obj['Entry Date'] || '',
    'Target Date': obj['Target Date'] || obj['Due Date'] || '',
    'लक्ष्य तिथि': obj['Target Date'] || obj['Due Date'] || '',
    'Due Date': obj['Target Date'] || obj['Due Date'] || '',
    'Status': currentStatus,
    'स्थिति': currentStatus,
    'Current Status': currentStatus,
    'Progress %': currentProgress,
    'Progress': currentProgress,
    'Current Progress': currentProgress,
    'Remarks': currentRemarks,
    'अभ्युक्ति': currentRemarks,
    'Current Remarks': currentRemarks,
    'Latest Updated By': updatedBy,
    'Latest Updated On': updatedOn
  });
}

function nextTaskId_(sheet) {
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return 'TASK-0001';

  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  var idIdx = findHeaderIndex_(headers, ['Task ID', 'क्रमांक', 'ID']);
  var maxN = 0;

  for (var i = 1; i < values.length; i++) {
    var raw = String(values[i][idIdx] || '');
    var m = raw.match(/(\d+)/);
    if (m) {
      var n = parseInt(m[1], 10);
      if (n > maxN) maxN = n;
    }
  }
  return 'TASK-' + ('0000' + (maxN + 1)).slice(-4);
}

function findTaskRowById_(taskId) {
  var sheet = getMasterSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return null;

  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  var idIdx = findHeaderIndex_(headers, ['Task ID', 'क्रमांक', 'ID']);
  if (idIdx < 0) return null;

  for (var r = 2; r <= values.length; r++) {
    if (String(values[r - 1][idIdx] || '').trim() === String(taskId).trim()) {
      return {
        rowNumber: r,
        headers: headers,
        values: values[r - 1],
        obj: rowToObj_(headers, values[r - 1])
      };
    }
  }
  return null;
}
