function auth_(body) {
  var username = String(body.username || '').trim();
  var password = String(body.password || '');

  if (!username || !password) {
    return { ok: false, error: 'Username and password are required' };
  }

  var user = findUser_(username);
  if (!user) return { ok: false, error: 'Invalid credentials' };
  if (String(user.Active).toLowerCase() !== 'yes') return { ok: false, error: 'User is disabled' };

  // Backward-compatible password handling:
  // 1. If Password is populated in Users sheet, use it directly.
  // 2. Otherwise fall back to the existing PasswordHash.
  var plainPassword = String(user.Password || '');

  if (plainPassword !== '') {
    if (password !== plainPassword) {
      return { ok: false, error: 'Invalid credentials' };
    }
  } else {
    var passwordHash = hash_(password);
    if (passwordHash !== String(user.PasswordHash || '')) {
      return { ok: false, error: 'Invalid credentials' };
    }
  }

  var token = Utilities.getUuid();
  var session = {
    token: token,
    username: user.Username,
    name: user.Name,
    designation: user.Designation,
    role: user.Role
  };

  CacheService.getScriptCache().put(sessionKey_(token), JSON.stringify(session), 21600);
  return { ok: true, session: session };
}

function requireSession_(token, roles) {
  var cached = CacheService.getScriptCache().get(sessionKey_(token));
  if (!cached) throw new Error('Session expired. Please login again.');

  var session = JSON.parse(cached);
  if (roles && roles.length && roles.indexOf(session.role) < 0) {
    throw new Error('You do not have permission for this action.');
  }
  return session;
}

function invalidateSession_(token) {
  if (!token) return;
  CacheService.getScriptCache().remove(sessionKey_(token));
}

function findUser_(username) {
  var sheet = getUsersSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return null;
  var headers = values[0].map(function (v) { return String(v || '').trim(); });

  for (var i = 1; i < values.length; i++) {
    var obj = rowToObj_(headers, values[i]);
    if (String(obj.Username || '').trim().toLowerCase() === username.toLowerCase()) return obj;
  }
  return null;
}

function listUsers_() {
  return publicUserList_();
}