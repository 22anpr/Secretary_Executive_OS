function writeAudit_(user, action, taskId, oldValue, field, newValue) {
  var sheet = getAuditSheet_();
  sheet.appendRow([
    new Date(),
    user,
    action,
    taskId,
    field || '',
    oldValue || '',
    newValue || ''
  ]);
}

function touchSettings_(user) {
  var sheet = getSettingsSheet_();
  var values = sheet.getDataRange().getValues();
  var map = {};
  for (var i = 1; i < values.length; i++) {
    map[String(values[i][0] || '').trim()] = i + 1;
  }

  var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd.MM.yyyy HH:mm');
  if (map.LastUpdated) sheet.getRange(map.LastUpdated, 2).setValue(stamp);
  if (map.UpdatedBy) sheet.getRange(map.UpdatedBy, 2).setValue(user);
}