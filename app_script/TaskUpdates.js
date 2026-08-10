function appendTaskUpdate_(taskId, status, progress, remarks, updatedBy) {
  var sheet = getTaskUpdatesSheet_();
  var update = {
    'Update ID': nextTaskUpdateId_(sheet),
    'Task ID': String(taskId || '').trim(),
    'Status': String(status || '').trim(),
    'Progress %': normalizeProgress_(progress),
    'Remarks': String(remarks || '').trim(),
    'Updated By': String(updatedBy || '').trim(),
    'Updated On': nowStamp_()
  };

  sheet.appendRow(buildRowFromHeaders_(SEP.TASK_UPDATE_HEADERS, update));
  return update;
}

function nextTaskUpdateId_(sheet) {
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return 'UPD-0001';
  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  var idIdx = findHeaderIndex_(headers, ['Update ID', 'ID']);
  var maxN = 0;

  for (var i = 1; i < values.length; i++) {
    var raw = String(values[i][idIdx] || '');
    var m = raw.match(/(\d+)/);
    if (m) {
      var n = parseInt(m[1], 10);
      if (n > maxN) maxN = n;
    }
  }
  return 'UPD-' + ('0000' + (maxN + 1)).slice(-4);
}

function getTaskUpdateHistory_(taskId) {
  taskId = String(taskId || '').trim();
  if (!taskId) return [];

  var sheet = getTaskUpdatesSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var obj = rowToObj_(headers, values[i]);
    if (String(obj['Task ID'] || obj['TaskID'] || '').trim() === taskId) {
      out.push(obj);
    }
  }
  return out.reverse();
}

function getLatestTaskUpdate_(taskId) {
  var history = getTaskUpdateHistory_(taskId);
  return history.length ? history[0] : null;
}

function getLatestTaskUpdatesMap_() {
  var sheet = getTaskUpdatesSheet_();
  var values = sheet.getDataRange().getValues();
  var map = {};
  if (values.length < 2) return map;

  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  for (var i = 1; i < values.length; i++) {
    var obj = rowToObj_(headers, values[i]);
    var taskId = String(obj['Task ID'] || obj['TaskID'] || '').trim();
    if (taskId) map[taskId] = obj;
  }
  return map;
}

function updateTaskStatus_(body) {
  var session = requireSession_(body.token, ['Admin', 'Editor', 'Director', 'OSD', 'Section Officer']);
  var payload = body.task || body || {};
  var taskId = String(payload.taskId || payload['Task ID'] || payload.id || '').trim();
  if (!taskId) throw new Error('Task ID is required');

  var taskRef = findTaskRowById_(taskId);
  if (!taskRef) throw new Error('Task not found: ' + taskId);

  var status = String(payload.status || payload.Status || 'In Progress').trim();
  var progress = normalizeProgress_(payload.progress || payload['Progress %'] || '');
  if (status === 'Completed' && progress === '') progress = '100';
  if (status === 'Not Started' && progress === '') progress = '0';

  var remarks = String(payload.remarks || payload.Remarks || '').trim();
  var update = appendTaskUpdate_(taskId, status, progress, remarks, session.name);

  syncMasterTaskFromStatus_(taskId, update, session.name);

  writeAudit_(session.name, 'STATUS', taskId, JSON.stringify(taskRef.obj), '', JSON.stringify(update));
  touchSettings_(session.name);

  return {
    ok: true,
    message: 'Status updated',
    update: update,
    task: getTaskById_(taskId).task
  };
}

function syncMasterTaskFromStatus_(taskId, update, updatedBy) {
  var sheet = getMasterSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) throw new Error('MasterTasks sheet is empty');
  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  var idIdx = findHeaderIndex_(headers, ['Task ID', 'क्रमांक', 'ID']);
  if (idIdx < 0) throw new Error('Task ID column not found');

  var statusIdx = findHeaderIndex_(headers, ['Status', 'स्थिति']);
  var progressIdx = findHeaderIndex_(headers, ['Progress %', 'Progress']);
  var remarksIdx = findHeaderIndex_(headers, ['Remarks', 'अभ्युक्ति']);
  var editedByIdx = findHeaderIndex_(headers, ['Last Edited By', 'Updated By']);
  var editedOnIdx = findHeaderIndex_(headers, ['Last Edited On', 'Updated On']);

  for (var r = 2; r <= values.length; r++) {
    if (String(values[r - 1][idIdx] || '').trim() === String(taskId).trim()) {
      if (statusIdx >= 0) sheet.getRange(r, statusIdx + 1).setValue(update['Status'] || update.Status || '');
      if (progressIdx >= 0) sheet.getRange(r, progressIdx + 1).setValue(update['Progress %'] || update.Progress || '');
      if (remarksIdx >= 0) sheet.getRange(r, remarksIdx + 1).setValue(update['Remarks'] || update.Remarks || '');
      if (editedByIdx >= 0) sheet.getRange(r, editedByIdx + 1).setValue(updatedBy || '');
      if (editedOnIdx >= 0) sheet.getRange(r, editedOnIdx + 1).setValue(nowStamp_());
      return true;
    }
  }
  throw new Error('Task not found: ' + taskId);
}