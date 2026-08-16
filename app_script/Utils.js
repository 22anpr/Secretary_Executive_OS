var SEP = {
  SHEETS: {
    MASTER: 'MasterTasks',
    USERS: 'Users',
    AUDIT: 'AuditLog',
    SETTINGS: 'Settings',
    DASHBOARD: 'DashboardData',
    TASK_UPDATES: 'TaskUpdates'
  },

  MASTER_HEADERS: [
    'Task ID', 'Task', 'Officer', 'Section', 'Priority',
    'Task Date', 'Target Date', 'Status', 'Progress %', 'Remarks',
    'Created By', 'Created On', 'Last Edited By', 'Last Edited On'
  ],

  USER_HEADERS: ['Username', 'PasswordHash', 'Name', 'Designation', 'Role', 'Active', 'Password'],
  AUDIT_HEADERS: ['Timestamp', 'User', 'Action', 'Task ID', 'Field', 'Old Value', 'New Value'],
  SETTINGS_HEADERS: ['Key', 'Value'],
  TASK_UPDATE_HEADERS: ['Update ID', 'Task ID', 'Status', 'Progress %', 'Remarks', 'Updated By', 'Updated On'],

  DEFAULT_PASSWORD: 'DRLRsec@1',
  DEFAULT_USERS: [
    { username: 'secretary', name: 'Secretary', designation: 'Secretary', role: 'Admin' },
    { username: 'dirsurvey', name: 'Director Survey', designation: 'Director', role: 'Editor' },
    { username: 'dirla', name: 'Director LA', designation: 'Director', role: 'Editor' },
    { username: 'dirlr', name: 'Director LR', designation: 'Director', role: 'Editor' },
    { username: 'osd', name: 'OSD', designation: 'OSD', role: 'Admin' }
  ]
};

function ensureSchema_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var dashboard = getOrCreateSheetByNames_(ss, [SEP.SHEETS.DASHBOARD, 'Dashboard Data']);
  var master = getOrCreateSheetByNames_(ss, [SEP.SHEETS.MASTER, 'MasterTaskRegister', 'Master Task Register']);
  var users = getOrCreateSheetByNames_(ss, [SEP.SHEETS.USERS]);
  var audit = getOrCreateSheetByNames_(ss, [SEP.SHEETS.AUDIT]);
  var settings = getOrCreateSheetByNames_(ss, [SEP.SHEETS.SETTINGS]);
  var updates = getOrCreateSheetByNames_(ss, [SEP.SHEETS.TASK_UPDATES]);

  ensureHeaders_(dashboard, ['Section', 'Item']);
  ensureHeaders_(master, SEP.MASTER_HEADERS);
  ensureHeaders_(users, SEP.USER_HEADERS);
  ensureHeaders_(audit, SEP.AUDIT_HEADERS);
  ensureHeaders_(settings, SEP.SETTINGS_HEADERS);
  ensureHeaders_(updates, SEP.TASK_UPDATE_HEADERS);

  seedDefaultUsers_(users);
  seedDefaultSettings_(settings);
}

function getOrCreateSheetByNames_(ss, names) {
  for (var i = 0; i < names.length; i++) {
    var sh = ss.getSheetByName(names[i]);
    if (sh) return sh;
  }
  return ss.insertSheet(names[0]);
}

function getMasterSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return getOrCreateSheetByNames_(ss, [SEP.SHEETS.MASTER, 'MasterTaskRegister', 'Master Task Register']);
}

function getUsersSheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SEP.SHEETS.USERS);
}

function getAuditSheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SEP.SHEETS.AUDIT);
}

function getSettingsSheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SEP.SHEETS.SETTINGS);
}

function getDashboardSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return getOrCreateSheetByNames_(ss, [SEP.SHEETS.DASHBOARD, 'Dashboard Data']);
}

function getTaskUpdatesSheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SEP.SHEETS.TASK_UPDATES);
}

function ensureHeaders_(sheet, headers) {
  var lastRow = sheet.getLastRow();
  var lastCol = Math.max(sheet.getLastColumn(), headers.length);
  if (lastRow === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    return;
  }

  var existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (v) {
    return String(v || '').trim();
  });

  var missing = headers.filter(function (h) {
    return existing.indexOf(h) === -1;
  });

  if (missing.length) {
    sheet.getRange(1, existing.filter(Boolean).length + 1, 1, missing.length).setValues([missing]);
  }
}

function seedDefaultUsers_(sheet) {
  if (sheet.getLastRow() > 1) return;
  var rows = SEP.DEFAULT_USERS.map(function (u) {
    return [u.username, hash_(SEP.DEFAULT_PASSWORD), u.name, u.designation, u.role, 'Yes'];
  });
  sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function seedDefaultSettings_(sheet) {
  var values = sheet.getDataRange().getValues();
  var existing = {};
  for (var i = 1; i < values.length; i++) {
    existing[String(values[i][0] || '').trim()] = true;
  }

  var defaults = [
    ['LastUpdated', Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd.MM.yyyy HH:mm')],
    ['UpdatedBy', 'System'],
    ['AutoRefresh', '60'],
    ['PortalTitle', 'Secretary Executive Portal']
  ];

  defaults.forEach(function (pair) {
    if (!existing[pair[0]]) sheet.appendRow(pair);
  });
}

function getHeaders_(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol < 1) return [];
  return sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (v) {
    return String(v || '').trim();
  });
}

function headerMap_(headers) {
  var map = {};
  for (var i = 0; i < headers.length; i++) {
    if (headers[i]) map[headers[i]] = i;
  }
  return map;
}

function findHeaderIndex_(headers, candidates) {
  for (var i = 0; i < candidates.length; i++) {
    var idx = headers.indexOf(candidates[i]);
    if (idx >= 0) return idx;
  }
  return -1;
}

function rowToObj_(headers, row) {
  var obj = {};
  for (var i = 0; i < headers.length; i++) {
    var h = String(headers[i] || '').trim();
    if (!h) continue;
    var v = row[i];
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      obj[h] = (v instanceof Date)
        ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd.MM.yyyy HH:mm')
        : v;
    }
  }
  return obj;
}

function buildRowFromHeaders_(headers, obj) {
  return headers.map(function (h) {
    var key = String(h || '').trim();
    if (!key) return '';

    if (obj[key] !== undefined && obj[key] !== null && String(obj[key]).trim() !== '') return obj[key];

    var alias = {
      'Task ID': ['क्रमांक', 'ID'],
      'क्रमांक': ['Task ID', 'ID'],
      'ID': ['Task ID', 'क्रमांक'],

      'Task': ['कार्य', 'Title'],
      'कार्य': ['Task', 'Title'],

      'Officer': ['संबंधित पदाधिकारी', 'Responsible Officer/Section'],
      'संबंधित पदाधिकारी': ['Officer', 'Responsible Officer/Section'],

      'Section': ['प्रशाखा'],
      'Priority': ['प्राथमिकता'],

      'Task Date': ['Entry Date', 'इंट्री की तिथि', 'Date', 'तिथि'],
      'इंट्री की तिथि': ['Task Date', 'Entry Date', 'Date', 'तिथि'],

      'Target Date': ['लक्ष्य तिथि', 'Due Date'],
      'Due Date': ['Target Date', 'लक्ष्य तिथि'],

      'Status': ['स्थिति'],
      'Progress %': ['Progress', 'प्रगति'],
      'Remarks': ['अभ्युक्ति'],

      'Created By': ['CreatedBy'],
      'Created On': ['CreatedOn'],
      'Last Edited By': ['Edited By', 'LastUpdatedBy'],
      'Last Edited On': ['EditedOn']
    };

    var alt = alias[key] || [];
    for (var i = 0; i < alt.length; i++) {
      var k = alt[i];
      if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') return obj[k];
    }
    return '';
  });
}

function normalizeDate_(v) {
  if (v === undefined || v === null || String(v).trim() === '') return '';
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd.MM.yyyy');

  var s = String(v).trim();
  var m1 = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m1) return m1[3] + '.' + m1[2] + '.' + m1[1];

  var m2 = s.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/);
  if (m2) return ('0' + m2[1]).slice(-2) + '.' + ('0' + m2[2]).slice(-2) + '.' + m2[3];

  var d = new Date(s);
  if (!isNaN(d.getTime())) return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd.MM.yyyy');
  return s;
}

function normalizeProgress_(v) {
  if (v === undefined || v === null || String(v).trim() === '') return '';
  var s = String(v).replace('%', '').trim();
  if (s === '') return '';
  var n = parseFloat(s);
  if (isNaN(n)) return s;
  if (n < 0) n = 0;
  if (n > 100) n = 100;
  return String(Math.round(n));
}

function nowStamp_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd.MM.yyyy HH:mm');
}

function hash_(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text || ''));
  return Utilities.base64EncodeWebSafe(bytes);
}

function sessionKey_(token) {
  return 'sep:sess:' + token;
}

function parseBody_(e) {
  if (!e || !e.postData || !e.postData.contents) return {};
  var raw = String(e.postData.contents || '').trim();
  if (!raw) return {};

  // 1) JSON body
  try {
    return JSON.parse(raw);
  } catch (err) {}

  // 2) application/x-www-form-urlencoded or querystring body
  var obj = {};
  raw.split('&').forEach(function (part) {
    if (!part) return;
    var idx = part.indexOf('=');
    var k = idx >= 0 ? part.slice(0, idx) : part;
    var v = idx >= 0 ? part.slice(idx + 1) : '';
    try {
      k = decodeURIComponent(String(k).replace(/\+/g, ' '));
      v = decodeURIComponent(String(v).replace(/\+/g, ' '));
    } catch (err) {}
    if (k) obj[k] = v;
  });

  return obj;
}

function getSettingsObject_() {
  var sheet = getSettingsSheet_();
  var values = sheet.getDataRange().getValues();
  var obj = {};
  for (var i = 1; i < values.length; i++) {
    var key = String(values[i][0] || '').trim();
    if (key) obj[key] = values[i][1];
  }
  return obj;
}

function getDashboardPayload_() {
  var sheet = getDashboardSheet_();
  var values = sheet.getDataRange().getValues();
  var settings = getSettingsObject_();
  var sections = {};

  if (values.length > 1) {
    for (var i = 1; i < values.length; i++) {
      var section = String(values[i][0] || '').trim();
      var item = String(values[i][1] || '').trim();
      if (!section || !item) continue;
      if (!sections[section]) sections[section] = [];
      sections[section].push(item);
    }
  }

  if (!Object.keys(sections).length) {
    var tasks = listTasks_();
    for (var j = 0; j < tasks.length; j++) {
      var t = tasks[j];
      var sectionName = String(t.Section || t['Section'] || t['संबंधित पदाधिकारी'] || 'Tasks').trim() || 'Tasks';
      var label = String(t['Task ID'] || t['क्रमांक'] || t.ID || '').trim();
      var text = String(t.Task || t['कार्य'] || '').trim();
      var rowText = (label ? ('[' + label + '] ') : '') + text;
      if (!sections[sectionName]) sections[sectionName] = [];
      sections[sectionName].push(rowText);
    }
  }

  return {
    settings: settings,
    sections: sections
  };
}

function publicUserList_() {
  var sheet = getUsersSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  var list = [];
  for (var i = 1; i < values.length; i++) {
    var obj = rowToObj_(headers, values[i]);
    if (!obj.Username) continue;
    list.push({
      Username: obj.Username,
      Name: obj.Name || obj.Username,
      Designation: obj.Designation || '',
      Role: obj.Role || 'Viewer',
      Active: obj.Active || 'Yes'
    });
  }
  return list;
}

function updateSheetRowById_(sheet, idValue, updates, idCandidates) {
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) throw new Error('No rows found');
  var headers = values[0].map(function (v) { return String(v || '').trim(); });
  var idIdx = findHeaderIndex_(headers, idCandidates || ['Task ID', 'क्रमांक', 'ID']);
  if (idIdx < 0) throw new Error('ID column not found');

  for (var r = 2; r <= values.length; r++) {
    if (String(values[r - 1][idIdx] || '').trim() === String(idValue || '').trim()) {
      var current = rowToObj_(headers, values[r - 1]);
      for (var key in updates) {
        if (updates.hasOwnProperty(key)) current[key] = updates[key];
      }
      var row = buildRowFromHeaders_(headers, current);
      sheet.getRange(r, 1, 1, row.length).setValues([row]);
      return { rowNumber: r, headers: headers, before: values[r - 1], after: row, obj: current };
    }
  }
  throw new Error('Task not found: ' + idValue);
}