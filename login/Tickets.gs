/**
 * Login tickets: the teacher's PRIVATE sheet (Google Apps Script).
 *
 * This sheet is the only place where a student's name sits next to a code name. It
 *   1. makes a ticket (code name + secret code) for every row of the Roster tab that has a name and a period,
 *   2. prints the tickets, and replaces a lost one,
 *   3. collects what students did into one tab per period, and every wrong answer into the Mistakes tab.
 * Only the code name, the secret code and the period go to the database. Names never leave this sheet.
 *
 * Setup: Extensions > Apps Script, paste this in, save. Project Settings > Script properties > add SERVICE_KEY with the whole
 * text of the key file from Firebase. Then reload the sheet: a Tickets menu appears. KEEP THIS SHEET PRIVATE: anyone who can
 * edit it can read the key and the names.
 */
var SITE = 'feed-or-fire';
var GAME_URL = 'https://karlmaukskoepke.github.io/Classify-Numbers-Rainbow-Game/?rd5=1&gallery=1&login=1';
var GAME_NAME = 'Feed or Fire';
var MAIL = '@tickets.example.com';
var HEAD = ['Name', 'Period', 'Code name', 'Secret code', 'Id (leave alone)', 'Last played', 'Student ID'];
var MISS_HEAD = ['Time', 'Name', 'Period', 'Code name', 'Level', 'Number', 'It is', 'They said', 'Bundle'];
var ANIMALS = ['OTTER', 'FALCON', 'KOALA', 'BADGER', 'HERON', 'LYNX', 'PANDA', 'RAVEN', 'TIGER', 'WALRUS', 'GECKO', 'MOOSE', 'PUFFIN', 'BISON', 'COBRA', 'DINGO', 'FERRET', 'IGUANA', 'JAGUAR', 'LEMUR', 'MARLIN', 'NARWHAL', 'OSPREY', 'PARROT', 'QUAIL', 'SALMON', 'TOUCAN', 'URCHIN', 'WOMBAT', 'ZEBRA', 'CRANE', 'EAGLE', 'FINCH', 'HARE', 'IBIS', 'KIWI', 'LLAMA', 'MANTIS', 'NEWT', 'ORCA'];
var LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no 0 O 1 I L
var SAY = { whole: 'whole number', 'frac-term': 'decimal that stops', 'frac-rep': 'decimal that repeats', 'irr-sqrt': 'irrational root', 'irr-dec': 'irrational decimal', rational: 'rational', irrational: 'irrational', neither: 'neither' };

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Tickets')
    .addItem('Bring in students from my mother file', 'importStudents')
    .addItem('Make tickets for new students', 'makeTickets')
    .addItem('Print tickets', 'printTickets')
    .addItem('New secret code for the selected student', 'newCode')
    .addSeparator()
    .addItem('Collect results now', 'collect')
    .addItem('Collect results every hour', 'everyHour')
    .addSeparator()
    .addItem('Delete the selected student’s online data', 'deleteOnline')
    .addToUi();
  roster_();
}

// ---------- Students from the mother file ----------

// Reads First, Last, Period and StudentID from the "Roster Import" tab, and only reads: it never changes the mother file.
// Run it again any time. New students are added, and a changed period or name is updated. Nobody is removed. Nothing goes online.
function importStudents() {
  var props = PropertiesService.getScriptProperties(), url = props.getProperty('MOTHER_FILE');
  if (!url) {
    var ui = SpreadsheetApp.getUi(), a = ui.prompt('Your mother file', 'Paste its web address. You only do this once.', ui.ButtonSet.OK_CANCEL);
    url = a.getResponseText().trim();
    if (a.getSelectedButton() !== ui.Button.OK || !url) return;
  }
  var tab = SpreadsheetApp.openByUrl(url).getSheetByName('Roster Import');
  if (!tab) throw new Error('That file has no tab called Roster Import.');
  props.setProperty('MOTHER_FILE', url);
  var rows = tab.getDataRange().getValues(), clean = function (v) { return String(v === undefined || v === null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var head = rows[0].map(function (h) { return clean(h).toLowerCase(); }), at = ['first', 'last', 'period', 'studentid'].map(function (n) {
    var i = head.indexOf(n); if (i < 0) throw new Error('I could not find a "' + n + '" column in Roster Import.'); return i;
  });
  var sh = roster_(), here = body_(sh, HEAD.length), byId = {}, byName = {}, seen = {}, add = [], changed = 0;
  here.forEach(function (r, i) { if (clean(r[6])) byId[clean(r[6])] = i; else if (clean(r[0])) byName[clean(r[0]).toLowerCase() + '|' + clean(r[1])] = i; });
  rows.slice(1).forEach(function (r) {
    var name = clean(clean(r[at[0]]) + ' ' + clean(r[at[1]])), period = clean(r[at[2]]), id = clean(r[at[3]]);
    if (!name || !period || !id || seen[id]) return;
    seen[id] = true;
    var i = byId[id]; if (i === undefined) i = byName[name.toLowerCase() + '|' + period];   // typed in by hand before
    if (i === undefined) { add.push([name, period, '', '', '', '', id]); return; }
    var old = here[i]; if (clean(old[0]) === name && clean(old[1]) === period && clean(old[6]) === id) return;
    sh.getRange(i + 2, 1, 1, 2).setValues([[name, period]]); sh.getRange(i + 2, 7).setValue(id); changed++;
  });
  add.sort(function (a, b) { return a[1].localeCompare(b[1], undefined, { numeric: true }) || a[0].localeCompare(b[0]); });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, HEAD.length).setValues(add);
  var gone = here.filter(function (r) { return clean(r[6]) && !seen[clean(r[6])]; }).length;
  tell_(add.length + ' added, ' + changed + ' updated.' + (gone ? ' ' + gone + ' here are no longer in the mother file; I left them alone.' : ''));
  return { added: add.length, changed: changed, gone: gone };
}

// ---------- Tickets ----------

function makeTickets() {
  var sh = roster_(), rows = body_(sh, HEAD.length), made = 0, moved = 0, taken = {};
  rows.forEach(function (r) { if (r[2]) taken[r[2]] = true; });
  rows.forEach(function (r, i) {
    if (!r[0] || r[1] === '') return;
    if (r[4]) { moved += setStudent_(r[4], r[2], r[1]) ? 1 : 0; return; }   // keeps the period right when a student changes class
    var secret = r[3] || code_(6), name, uid;
    for (var n = 0; n < 40 && !uid; n++) {
      name = pick_(ANIMALS) + (10 + Math.floor(Math.random() * 90));
      if (taken[name]) continue;
      uid = makeAccount_(name, secret);   // null: another class already has that code name
    }
    if (!uid) throw new Error('Could not find a free code name. Try again.');
    taken[name] = true;
    sh.getRange(i + 2, 3, 1, 3).setValues([[name, secret, uid]]);   // written before the next step, so a stop in the middle loses nothing
    setStudent_(uid, name, r[1]);
    made++;
  });
  tell_(made + ' new ticket' + (made === 1 ? '' : 's') + ' made.');
  return made;
}

function newCode() {
  var sh = roster_(), row = SpreadsheetApp.getActiveRange().getRow(), r = row > 1 && SpreadsheetApp.getActiveSheet().getName() === 'Roster' ? sh.getRange(row, 1, 1, HEAD.length).getValues()[0] : null;
  if (!r || !r[4]) return tell_('Click a student who has a ticket in the Roster tab first.');
  var secret = code_(6);
  call_('https://identitytoolkit.googleapis.com/v1/projects/' + project_() + '/accounts:update', { localId: r[4], password: secret, validSince: String(Math.floor(Date.now() / 1000)) });
  sh.getRange(row, 4).setValue(secret);
  tell_(r[0] + ' has a new secret code: ' + r[2] + ' / ' + secret + '. The old one stops working. A computer already signed in can stay on for up to an hour.');
}

function makeAccount_(name, secret) {
  var res = call_('https://identitytoolkit.googleapis.com/v1/projects/' + project_() + '/accounts', { email: name.toLowerCase() + MAIL, password: secret }, 'post', /EMAIL_EXISTS|DUPLICATE_EMAIL/);
  return res ? res.localId : null;
}
function setStudent_(uid, name, period) {
  call_(docs_() + ':commit', { writes: [{ update: { name: path_('students/' + uid), fields: { code: { stringValue: String(name) }, group: { stringValue: String(period) }, teacher: { stringValue: teacher_() } } } }] });
  return false;
}
function code_(n) { var s = ''; for (var i = 0; i < n; i++) s += LETTERS.charAt(Math.floor(Math.random() * LETTERS.length)); return s; }
function pick_(a) { return a[Math.floor(Math.random() * a.length)]; }

function printTickets() {
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(ticketsHtml_()).setWidth(900).setHeight(650), 'Tickets');
}
function ticketsHtml_() {
  var e = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var rows = body_(roster_(), HEAD.length).filter(function (r) { return r[4]; }).sort(function (a, b) { return String(a[1]).localeCompare(String(b[1]), undefined, { numeric: true }) || String(a[0]).localeCompare(String(b[0])); });
  return '<style>@page{size:letter;margin:.5in}body{font-family:Arial,sans-serif;margin:0;color:#000}.g{display:grid;grid-template-columns:1fr 1fr;gap:.12in}.t{border:1px dashed #777;padding:.12in .16in;height:1.68in;box-sizing:border-box;break-inside:avoid;display:flex;flex-direction:column;justify-content:space-between}.n{display:flex;justify-content:space-between;font-size:13pt}.c{display:flex;justify-content:space-between;font:bold 23pt "Courier New",monospace}.l{font-size:9pt}.u{font-size:9.5pt;word-break:break-all}@media print{button{display:none}}</style><button onclick="print()">Print</button><div class="g">' +
    rows.map(function (r) { return '<div class="t"><div class="n"><b>' + e(r[0]) + '</b><span>Period ' + e(r[1]) + '</span></div><div><div class="c l" style="font:9pt Arial"><span>CODE NAME</span><span>SECRET CODE</span></div><div class="c"><span>' + e(r[2]) + '</span><span>' + e(r[3]) + '</span></div></div><div class="u">' + e(GAME_NAME) + ': ' + e(GAME_URL.replace('https://', '')) + '</div></div>'; }).join('') + '</div>';
}

// ---------- Results ----------

function everyHour() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'collect') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('collect').timeBased().everyHours(1).create();
  collect();
}

function collect() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return;
  try {
    var sh = roster_(), rows = body_(sh, HEAD.length), kids = [];
    rows.forEach(function (r, i) { if (r[4]) kids.push({ row: i + 2, name: r[0], period: String(r[1]), code: r[2], uid: r[4], done: {}, best: '', last: '' }); });
    if (!kids.length) return tell_('No tickets yet.');
    saves_(kids);
    misses_(kids);
    kids.forEach(function (k) { if (k.last) sh.getRange(k.row, 6).setValue(k.last); });
    grids_(kids);
    tell_('Results are up to date.');
  } finally { lock.releaseLock(); }
}

function saves_(kids) {
  var by = {};
  for (var i = 0; i < kids.length; i += 100) {
    var part = kids.slice(i, i + 100);
    part.forEach(function (k) { by[path_('students/' + k.uid + '/saves/' + SITE)] = k; });
    call_(docs_() + ':batchGet', { documents: part.map(function (k) { return path_('students/' + k.uid + '/saves/' + SITE); }) }).forEach(function (d) {
      if (!d.found) return;
      var k = by[d.found.name], g = {};
      try { g = JSON.parse(d.found.fields.data.stringValue) || {}; } catch (e) { return; }   // a student could save nonsense: skip it
      k.last = new Date(d.found.updateTime);
      var tiers = obj_(g['rd5-tiers']), done = obj_(obj_(g['home-gate']).done);
      Object.keys(done).forEach(function (n) { if (/^\d{1,2}$/.test(n)) k.done[Number(n)] = true; });
      Object.keys(tiers).forEach(function (t) { t = Math.min(10, Number(t) || 0); for (var n = 1; n <= t * 6; n++) k.done[n] = true; var s = Number(tiers[t]) || 0; if (s > (k.best || 0)) k.best = s; });
    });
  }
}

function misses_(kids) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = tab_(ss, 'Mistakes', MISS_HEAD), seen = {}, props = PropertiesService.getScriptProperties();
  body_(sh, MISS_HEAD.length).forEach(function (r) { seen[r[8]] = true; });
  var from = Number(props.getProperty('MISSES_FROM')) || 0, began = Date.now(), add = [];
  var reqs = kids.map(function (k) {
    return request_(docs_() + '/students/' + k.uid + ':runQuery', { structuredQuery: { from: [{ collectionId: 'misses' }], where: { fieldFilter: { field: { fieldPath: 'at' }, op: 'GREATER_THAN', value: { timestampValue: new Date(from).toISOString() } } }, limit: 200 } });
  });
  for (var i = 0; i < reqs.length; i += 25) UrlFetchApp.fetchAll(reqs.slice(i, i + 25)).forEach(function (res, j) {
    var k = kids[i + j]; if (res.getResponseCode() !== 200) throw new Error('The database said: ' + res.getContentText().slice(0, 300));
    JSON.parse(res.getContentText()).forEach(function (d) {
      if (!d.document) return;
      var id = d.document.name.split('/').pop(), items = [];
      if (seen[id] || d.document.fields.site.stringValue !== SITE) return;
      try { items = JSON.parse(d.document.fields.items.stringValue); } catch (e) { }
      (Array.isArray(items) ? items.slice(0, 60) : []).forEach(function (m) { if (m) add.push([new Date(Number(m.t) || Date.now()), k.name, k.period, k.code, Number(m.l) || '', safe_(m.n), safe_(SAY[m.a] || m.a), safe_(SAY[m.p] || m.p), id]); });
    });
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, MISS_HEAD.length).setNumberFormat('@').setValues(add.map(function (r) { r[0] = stamp_(r[0]); return r; }));
  props.setProperty('MISSES_FROM', String(began - 600000));   // looks back ten minutes; bundles already here are skipped
  var tally = {};
  body_(sh, MISS_HEAD.length).forEach(function (r) { var t = tally[r[3]] || (tally[r[3]] = {}), m = r[6] + ' → ' + r[7]; t[m] = (t[m] || 0) + 1; });
  kids.forEach(function (k) {
    var t = tally[k.code] || {}, top = Object.keys(t).sort(function (a, b) { return t[b] - t[a]; });
    k.count = top.reduce(function (s, m) { return s + t[m]; }, 0);
    k.mix = top.length ? top[0] + ' (' + t[top[0]] + ')' : '';
  });
}

// one tab per period: names down the side, levels across
function grids_(kids) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), periods = {};
  kids.forEach(function (k) { (periods[k.period] || (periods[k.period] = [])).push(k); });
  Object.keys(periods).sort().forEach(function (p) {
    var list = periods[p].sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }), top = 6;
    list.forEach(function (k) { Object.keys(k.done).forEach(function (n) { top = Math.max(top, Number(n)); }); });
    top = Math.min(60, Math.ceil(top / 6) * 6);
    var head = ['Name', 'Last played', 'Levels', 'Mistakes', 'Most common mix-up (it is → they said)'];
    for (var n = 1; n <= top; n++) head.push(n);
    var out = [head].concat(list.map(function (k) {
      var r = [k.name, k.last ? stamp_(k.last) : 'not yet', Object.keys(k.done).length, k.count || 0, k.mix || ''];
      for (var n = 1; n <= top; n++) r.push(k.done[n] ? '✓' : '');
      return r;
    }));
    var sh = tab_(ss, 'Period ' + p, head);
    sh.clearContents();
    sh.getRange(1, 1, out.length, head.length).setValues(out);
    sh.setFrozenRows(1); sh.setFrozenColumns(1);
  });
}

function deleteOnline() {
  var ui = SpreadsheetApp.getUi(), row = SpreadsheetApp.getActiveRange().getRow(), sh = roster_(), r = row > 1 && SpreadsheetApp.getActiveSheet().getName() === 'Roster' ? sh.getRange(row, 1, 1, HEAD.length).getValues()[0] : null;
  if (!r || !r[4]) return tell_('Click a student who has a ticket in the Roster tab first.');
  if (ui.alert('Delete everything online for ' + r[0] + '?', 'This removes the ticket, the saved game and the mistakes from the database. It can’t be undone. What is already in this sheet stays.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  removeOnline_(r[4]);
  sh.getRange(row, 3, 1, 3).setValues([['', '', '']]);
  tell_('Deleted.');
}
function removeOnline_(uid) {
  ['saves', 'misses'].forEach(function (c) {
    for (var i = 0; i < 50; i++) {
      var got = call_(docs_() + '/students/' + uid + '/' + c + '?pageSize=300', null, 'get').documents || [];
      if (!got.length) return;
      call_(docs_() + ':commit', { writes: got.map(function (d) { return { delete: d.name }; }) });
    }
  });
  call_(docs_() + ':commit', { writes: [{ delete: path_('students/' + uid) }] });
  call_('https://identitytoolkit.googleapis.com/v1/projects/' + project_() + '/accounts:delete', { localId: uid });
}

// ---------- Talking to the database ----------

function key_() {
  var t = PropertiesService.getScriptProperties().getProperty('SERVICE_KEY');
  if (!t) throw new Error('Not set up yet: add SERVICE_KEY in Project Settings > Script properties.');
  return JSON.parse(t);
}
function project_() { return key_().project_id; }
function teacher_() { return PropertiesService.getScriptProperties().getProperty('TEACHER') || 'teacher-1'; }   // so another teacher's classes can live beside these one day
function path_(p) { return 'projects/' + project_() + '/databases/(default)/documents/' + p; }
function docs_() { return 'https://firestore.googleapis.com/v1/projects/' + project_() + '/databases/(default)/documents'; }

function token_() {
  var cache = CacheService.getScriptCache(), t = cache.get('token');
  if (t) return t;
  var k = key_(), now = Math.floor(Date.now() / 1000), b64 = function (x) { return Utilities.base64EncodeWebSafe(x).replace(/=+$/, ''); };
  var claim = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', muteHttpExceptions: true, payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: claim + '.' + b64(Utilities.computeRsaSha256Signature(claim, k.private_key)) } });
  if (res.getResponseCode() !== 200) throw new Error('Google did not accept the key: ' + res.getContentText().slice(0, 200));
  t = JSON.parse(res.getContentText()).access_token;
  cache.put('token', t, 3000);
  return t;
}
function request_(url, body, method) {
  var r = { url: url, method: method || 'post', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token_() } };
  if (body) { r.contentType = 'application/json'; r.payload = JSON.stringify(body); }
  return r;
}
function call_(url, body, method, okError) {
  var r = request_(url, body, method), res = UrlFetchApp.fetch(url, r), text = res.getContentText();
  if (res.getResponseCode() === 200) return JSON.parse(text || '{}');
  if (okError && okError.test(text)) return null;
  throw new Error('The database said: ' + text.slice(0, 300));
}

// ---------- The sheet ----------

function tab_(ss, name, head) {
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, head.length).setValues([head]); sh.setFrozenRows(1); }
  return sh;
}
function roster_() {
  var sh = tab_(SpreadsheetApp.getActiveSpreadsheet(), 'Roster', HEAD), last = sh.getRange(1, HEAD.length);
  if (last.getValue() === '') last.setValue(HEAD[HEAD.length - 1]);   // a sheet made before the Student ID column
  return sh;
}
function body_(sh, cols) { var n = sh.getLastRow() - 1; return n < 1 ? [] : sh.getRange(2, 1, n, cols).getValues(); }
function obj_(v) { return v && typeof v === 'object' ? v : {}; }
function safe_(v) { var s = String(v === undefined || v === null ? '' : v).slice(0, 60); return /^[=+@]/.test(s) ? "'" + s : s; }   // never let a saved answer become a formula
function stamp_(d) { return Utilities.formatDate(new Date(d), Session.getScriptTimeZone(), 'M/d h:mm a'); }
function tell_(s) { try { SpreadsheetApp.getActiveSpreadsheet().toast(s, 'Tickets', 8); } catch (e) { } }
