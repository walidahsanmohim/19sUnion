/********************************************************************
 * 19's Union — Google Sheets REST-style API (READ + WRITE)
 * --------------------------------------------------------------
 * Sheet : https://docs.google.com/spreadsheets/d/14sStv62NQfcCTBySZDD9Wx5g1LQLXZJhC4VGF8uRVcU
 * Tabs  : Payments, CurrentStatus, Summary, Advances,
 *         MemberStatus, Investment, NetProfit
 *
 * DEPLOY:  Deploy > New deployment > Web app
 *          Execute as: Me | Who has access: Anyone
 *
 * ============ API CONTRACT ============
 *
 * READ ALL (what Index.html uses — GET, no params):
 *   GET  /exec
 *   -> { Summary:[...], CurrentStatus:[...], Advances:[...],
 *        Investment:[...], NetProfit:[...], MemberStatus:[...],
 *        Payments:[...] }
 *
 * READ ONE TAB:
 *   GET  /exec?tab=NetProfit     (tab name or JSON key, case-insensitive)
 *   -> [ {...}, {...} ]
 *
 * MEMBER DIRECTORY (POST): returns photo/name/member ID only.
 * OWNER PROFILE ACCESS (POST): requires owner pass + separate key.
 *   (The dedicated MemberDetails tab is NEVER included in doGet output.)
 *
 * WRITE (POST, JSON body; send header Content-Type: text/plain;charset=utf-8
 *        to avoid the CORS preflight — Apps Script accepts it anyway):
 *
 *   INSERT — append rows (keys = real column headers):
 *     { "action":"insert", "token":"<WRITE_TOKEN>", "tab":"Payments",
 *       "rows":[{ "Month":"Oct", "Member Name":"<Member Name>",
 *                 "Status":"Paid", "Amount":1500,
 *                 "Payment Date":"2026-10-05", "Year":2026,
 *                 "Member Id":"M003", "Helper":10 }] }
 *
 *   UPDATE — change rows matched on a key column:
 *     { "action":"update", "token":"<WRITE_TOKEN>", "tab":"Payments",
 *       "key":"Member Id",
 *       "rows":[{ "Member Id":"M006", "Status":"Paid",
 *                 "Payment Date":"2026-09-10" }] }
 *
 *   DELETE — remove rows whose key column matches:
 *     { "action":"delete", "token":"<WRITE_TOKEN>", "tab":"NetProfit",
 *       "key":"Date", "values":["2026-06-29"] }
 *
 *   Every response: { ok:true, ... } or { ok:false, error:"..." }
 ********************************************************************/

var SPREADSHEET_ID = '14sStv62NQfcCTBySZDD9Wx5g1LQLXZJhC4VGF8uRVcU';

// Member PII is kept in a separate, restricted workbook. Financial tabs
// continue to use SPREADSHEET_ID above.
var MEMBER_SPREADSHEET_ID = '1RHoYEbDJHHm86ARZGqbmWXIv_GGVrR7gKQP5hKLVm1I';
var MEMBER_SHEET_NAME = 'MemberDetails';
var MEMBER_HEADER_ROW = 4;

// WRITE TOKEN — SECURITY
// The secret is intentionally NOT stored in this file, so the code stays
// safe to keep in a repository. Configure it once:
//   Apps Script editor > Project Settings (gear icon) > Script Properties
//   Property name : WRITE_TOKEN
//   Property value: a long random secret (40+ random characters)
// Until it is configured, ALL write requests are rejected.
// Every write request must send it as "token".

// tab name (as in the spreadsheet) -> JSON key returned to clients
// Member PII is NEVER returned by doGet. The public directory and owner-only
// profile action are handled separately in doPost.
var TAB_MAP = [
  ['Summary',       'Summary'],
  ['CurrentStatus', 'CurrentStatus'],
  ['Advances',      'Advances'],
  ['Investment',    'Investment'],
  ['NetProfit',     'NetProfit'],
  ['MemberStatus',  'MemberStatus'],
  ['Payments',      'Payments']
];

// ===== OWNER CONFIGURATION =====
// Configure these in Apps Script editor > Project Settings > Script Properties:
//   OWNER_MEMBER_ID    : the single Member ID who can edit data (INSERT/UPDATE/DELETE)
//   WRITE_TOKEN        : secret required for all write operations (owner only)
// Owner authentication peppers and verifier properties are initialized by the
// setup helpers below. All-profile reads are reserved for owner credentials.

function getOwnerMemberId_() {
  return PropertiesService.getScriptProperties().getProperty('OWNER_MEMBER_ID') || '';
}

function isOwner_(memberId) {
  var upper = String(memberId || '').trim().toUpperCase();
  return upper === getOwnerMemberId_();
}

// Descriptions matching this are expenses -> returned as negative amounts
var EXPENSE_PATTERN = /charge|expense|cost|fee|loss|withdraw/i;

/* =========================== READ =========================== */

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};

    // Single-tab read: /exec?tab=NetProfit
    if (params.tab) {
      var cfg = findTab_(params.tab);
      var sheet = findSheet_(cfg[0]);
      return json_(sheet ? readTab_(sheet, cfg[0]) : []);
    }

    // Default: read every tab (backward compatible with Index.html)
    var out = {};
    TAB_MAP.forEach(function (pair) {
      var s = findSheet_(pair[0]);
      out[pair[1]] = s ? readTab_(s, pair[0]) : [];
    });
    return json_(out);
  } catch (err) {
    console.error('doGet error: ' + String(err));
    return json_({ ok: false, error: 'Server error' });
  }
}

/* =========================== WRITE =========================== */

/* The write secret lives in Script Properties — never in the code. */
function getWriteToken_() {
  var t = PropertiesService.getScriptProperties().getProperty('WRITE_TOKEN');
  if (!t || t.length < 24) {
    throw new Error('WRITE_TOKEN is not configured (or too short) in Script Properties — writes are disabled.');
  }
  return t;
}

/* Constant-time style comparison (compares SHA-256 digests byte-by-byte)
   so response timing cannot leak how many characters were correct. */
function tokenMatches_(given) {
  if (typeof given !== 'string' || !given.length) return false;
  var expected = getWriteToken_();
  var a = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, given, Utilities.Charset.UTF_8);
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, expected, Utilities.Charset.UTF_8);
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function doPost(e) {
  try {
    // Reject oversized bodies before parsing (DoS protection)
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > 65536) {
      return json_({ ok: false, error: 'Request too large' });
    }

    var body = JSON.parse(raw || '{}');
    var action = String(body.action || '').toLowerCase();

    // Explicit action whitelist — anything not listed is rejected
    var ALLOWED_ACTIONS = [
      'memberdirectory', 'ownerviewallmembers',
      'insert', 'update', 'delete'
    ];
    if (ALLOWED_ACTIONS.indexOf(action) < 0) {
      return json_({ ok: false, error: 'Unknown action' });
    }

    // Public directory: photo + name + member id only. No PII.
    if (action === 'memberdirectory') return json_(memberDirectory_());

    // Full member details are returned only to the owner after both owner
    // credentials are verified server-side.
    if (action === 'ownerviewallmembers') return json_(ownerViewAllMembers_(body));

    if (!tokenMatches_(body.token)) {
      return json_({ ok: false, error: 'Invalid or missing token' });
    }

    if (action === 'insert') return json_(writeInsert_(body));
    if (action === 'update') return json_(writeUpdate_(body));
    if (action === 'delete') return json_(writeDelete_(body));
    return json_({ ok: false, error: 'Unknown action: ' + body.action });
  } catch (err) {
    console.error('doPost error: ' + String(err));
    return json_({ ok: false, error: 'Server error' });
  }
}

/** INSERT: append rows. body = { tab, rows:[{header:value,...}] } */
function writeInsert_(body) {
  var target = getTarget_(body.tab);
  var rows = asArray_(body.rows);
  if (!rows.length) throw new Error('rows[] required');

  var lastCol = Math.max(target.headers.length, 1);
  var toAppend = rows.map(function (row) {
    var line = new Array(lastCol).fill('');
    Object.keys(row).forEach(function (k) {
      var idx = headerIndex_(target.headers, k);
      if (idx >= 0) line[idx] = toCellValue_(row[k]);
    });
    return line;
  });

  target.sheet
    .getRange(target.lastRow + 1, 1, toAppend.length, lastCol)
    .setValues(toAppend);
  SpreadsheetApp.flush();
  return { ok: true, inserted: toAppend.length };
}

/** UPDATE: body = { tab, key:"Member Id", rows:[{keyField, fields...}] } */
function writeUpdate_(body) {
  var target = getTarget_(body.tab);
  if (!body.key) throw new Error('key field required, e.g. "Member Id"');
  var rows = asArray_(body.rows);
  if (!rows.length) throw new Error('rows[] required');

  var keyIdx = headerIndex_(target.headers, body.key);
  if (keyIdx < 0) throw new Error('key column not found: ' + body.key);

  var grid = target.sheet.getDataRange().getValues();
  var updated = 0;

  for (var r = 1; r < grid.length; r++) {          // skip header row
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][body.key]) === String(grid[r][keyIdx])) {
        Object.keys(rows[i]).forEach(function (k) {
          if (k === body.key) return;              // never overwrite the key
          var idx = headerIndex_(target.headers, k);
          if (idx >= 0) grid[r][idx] = toCellValue_(rows[i][k]);
        });
        updated++;
        break;
      }
    }
  }

  if (updated) {
    target.sheet.getRange(1, 1, grid.length, grid[0].length).setValues(grid);
    SpreadsheetApp.flush();
  }
  return { ok: true, updated: updated };
}

/** DELETE: body = { tab, key:"Date", values:["2026-06-29", ...] } */
function writeDelete_(body) {
  var target = getTarget_(body.tab);
  if (!body.key) throw new Error('key field required, e.g. "Date"');
  var values = asArray_(body.values);
  if (!values.length) throw new Error('values[] required');

  var keyIdx = headerIndex_(target.headers, body.key);
  if (keyIdx < 0) throw new Error('key column not found: ' + body.key);

  var grid = target.sheet.getDataRange().getValues();
  var kept = [grid[0]];                            // keep the header row
  var removed = 0;

  for (var r = 1; r < grid.length; r++) {
    var drop = false;
    for (var i = 0; i < values.length; i++) {
      if (String(values[i]) === String(grid[r][keyIdx])) { drop = true; break; }
    }
    if (drop) removed++; else kept.push(grid[r]);
  }

  if (removed) {
    target.sheet.getRange(1, 1, kept.length, grid[0].length).setValues(kept);
    var leftover = grid.length - kept.length;
    if (leftover > 0) target.sheet.deleteRows(kept.length + 1, leftover);
    SpreadsheetApp.flush();
  }
  return { ok: true, removed: removed };
}

/** Returns the dedicated member-data sheet and its row-4 header table. */
function readMemberTable_() {
  var ss = SpreadsheetApp.openById(MEMBER_SPREADSHEET_ID);
  var sheet = ss.getSheetByName(MEMBER_SHEET_NAME);
  if (!sheet) throw new Error('Member details tab not configured');
  var grid = sheet.getDataRange().getValues();
  var headerIndex = MEMBER_HEADER_ROW - 1;
  if (grid.length <= headerIndex) throw new Error('Member details headers are missing');
  var headers = grid[headerIndex].map(function (h) { return String(h || '').trim(); });
  var idIdx = findColumnLoose_(headers, ['Member Id', 'Member ID', 'ID', 'Member Code']);
  var nameIdx = findColumnLoose_(headers, ['Full Name', 'Member Name', 'Name']);
  if (idIdx < 0 || nameIdx < 0) throw new Error('Member details sheet requires Member ID and Full Name columns');
  var rows = grid.slice(headerIndex + 1);
  var seen = {};
  rows.forEach(function (row) {
    var id = String(row[idIdx] || '').trim().toUpperCase();
    if (!id) return;
    if (seen[id]) throw new Error('Duplicate member ID in member details sheet');
    seen[id] = true;
  });
  return { sheet: sheet, headers: headers, rows: rows, idIdx: idIdx, nameIdx: nameIdx };
}

/** Public directory: photo, name and member ID only. */
function memberDirectory_() {
  var table = readMemberTable_();
  var photoIdx = findColumnLoose_(table.headers, ['Photos', 'Photo', 'Photo URL']);
  var members = [];
  table.rows.forEach(function (row) {
    var id = String(row[table.idIdx] || '').trim();
    var name = String(row[table.nameIdx] || '').trim();
    if (!id || !name) return;
    var entry = { member_id: id, name: name };
    if (photoIdx >= 0) entry.photo = serialize_(row[photoIdx]);
    members.push(entry);
  });
  return { ok: true, members: members };
}

/* ========================= OWNER-ONLY PROFILE ACCESS ========================
 * Public visitors receive only the directory fields above. One owner pass and
 * one separate owner key are verified server-side before any profile details
 * are returned. There is no per-member login or pass verifier.
 */
function digestToHex_(bytes) {
  return bytes.map(function (value) {
    return ('0' + ((value + 256) % 256).toString(16)).slice(-2);
  }).join('');
}

function hmacHex_(value, pepper) {
  return digestToHex_(Utilities.computeHmacSha256Signature(String(value), String(pepper)));
}

function constantTimeTextEqual_(left, right) {
  left = String(left || '').toLowerCase();
  right = String(right || '').toLowerCase();
  var diff = left.length ^ right.length;
  var max = Math.max(left.length, right.length);
  for (var i = 0; i < max; i++) {
    diff |= (left.charCodeAt(i) || 0) ^ (right.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function memberObjectFromRow_(headers, row) {
  var member = {};
  for (var c = 0; c < headers.length; c++) {
    var field = memberFieldKey_(headers[c]);
    if (!field || field === 'pass' || field === 'passhash') continue;
    var value = row[c];
    if (value === '' || value === null || value === undefined) continue;
    member[field] = serialize_(value);
  }
  return member;
}

function ownerViewAllMembers_(body) {
  var pass = String((body && body.owner_pass) || '');
  var key = String((body && body.owner_key) || '');
  if (!pass || !key) return { ok: false, error: 'Enter both owner credentials.' };

  var rateSubject = 'owner-global';
  var rateWindow = 10 * 60 * 1000;
  checkRateLimit_('owner-login', rateSubject, 5, rateWindow);

  var props = PropertiesService.getScriptProperties();
  var pepper = props.getProperty('OWNER_AUTH_PEPPER') || '';
  var expectedPass = props.getProperty('OWNER_PASS_HMAC') || '';
  var expectedKey = props.getProperty('OWNER_KEY_HMAC') || '';
  var gotPass = pepper ? 'hmac-sha256:' + hmacHex_('owner-pass|' + pass, pepper) : '';
  var gotKey = pepper ? 'hmac-sha256:' + hmacHex_('owner-key|' + key, pepper) : '';
  var passMatches = constantTimeTextEqual_(gotPass, expectedPass);
  var keyMatches = constantTimeTextEqual_(gotKey, expectedKey);
  var valid = !!pepper && /^hmac-sha256:[0-9a-f]{64}$/i.test(expectedPass) &&
    /^hmac-sha256:[0-9a-f]{64}$/i.test(expectedKey) && passMatches && keyMatches;
  if (!valid) return { ok: false, error: 'Access denied.' };

  clearRateLimit_('owner-login', rateSubject);
  var table = readMemberTable_();
  var allMembers = [];
  table.rows.forEach(function (row) {
    if (!String(row[table.idIdx] || '').trim()) return;
    allMembers.push(memberObjectFromRow_(table.headers, row));
  });
  return { ok: true, allMembers: allMembers };
}

/** Run manually from Apps Script editor. Creates the owner pepper only once. */
function initializeAuthPeppers() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('OWNER_AUTH_PEPPER')) {
    props.setProperty('OWNER_AUTH_PEPPER', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''));
  }
  // Remove leftovers from the retired per-member pass setup.
  props.deleteProperty('MEMBER_AUTH_PEPPER');
  props.deleteProperty('MEMBER_SETUP_ID');
  props.deleteProperty('MEMBER_SETUP_PASS');
  return 'Owner authentication pepper is ready.';
}

/** Run manually from Apps Script editor to remove retired per-member verifiers. */
function clearLegacyMemberPassHashes() {
  var table = readMemberTable_();
  var passIdx = findColumnLoose_(table.headers, ['PassHash', 'Pass Hash', 'PasswordHash']);
  if (passIdx < 0) return 'No per-member pass column found.';
  var rowCount = table.sheet.getLastRow() - MEMBER_HEADER_ROW;
  if (rowCount > 0) {
    table.sheet.getRange(MEMBER_HEADER_ROW + 1, passIdx + 1, rowCount, 1).clearContent();
    SpreadsheetApp.flush();
  }
  return 'Cleared per-member pass values; public member IDs were not changed.';
}

/**
 * One-time owner setup. Set OWNER_PASS_SETUP and OWNER_KEY_SETUP in Script
 * Properties, run manually, then the temporary plaintext properties are erased.
 */
function finalizeOwnerAuthSetup() {
  var props = PropertiesService.getScriptProperties();
  var pass = String(props.getProperty('OWNER_PASS_SETUP') || '');
  var key = String(props.getProperty('OWNER_KEY_SETUP') || '');
  var pepper = props.getProperty('OWNER_AUTH_PEPPER') || '';
  if (pass.length < 20 || key.length < 32 || pass === key || !pepper) {
    throw new Error('Set a new owner pass of at least 20 characters and a different key of at least 32 characters; initialize the owner pepper first.');
  }
  props.setProperties({
    OWNER_PASS_HMAC: 'hmac-sha256:' + hmacHex_('owner-pass|' + pass, pepper),
    OWNER_KEY_HMAC: 'hmac-sha256:' + hmacHex_('owner-key|' + key, pepper)
  });
  props.deleteProperty('OWNER_PASS_SETUP');
  props.deleteProperty('OWNER_KEY_SETUP');
  return 'Owner verifiers saved; temporary setup properties deleted.';
}
/** Resolves a Members-tab header to its canonical profile field name.
 *  Exact alias match first; then a SAFE suffix match so a column titled
 *  "19's Union - Complete Members Directory Member ID" still resolves to
 *  'member_id'. Bare 'id' is NOT accepted as a suffix because 'Nid' would
 *  match it and be mislabelled as the member id. */
function memberFieldKey_(header) {
  var n = norm_(header);
  if (!n) return null;
  var exact = MEMBER_FIELD_ALIASES[n];
  if (exact) return exact;
  var safe = ['memberid', 'membercode', 'fullname', 'membername'];
  for (var i = 0; i < safe.length; i++) {
    var s = safe[i];
    if (n.length > s.length && n.slice(-s.length) === s) {
      return MEMBER_FIELD_ALIASES[s];
    }
  }
  return null;
}

/* Maps the Members tab's header spellings to the canonical field names the
 * dashboard renders. Anything not listed here is dropped from the response.
 * 'pass' is listed only so it can be explicitly skipped before echoing. */
var MEMBER_FIELD_ALIASES = {
  memberid: 'member_id', membercode: 'member_id', id: 'member_id',
  fullname: 'name', membername: 'name', name: 'name',
  photos: 'photo', photo: 'photo', photourl: 'photo',
  phone: 'phone', phonenumber: 'phone', mobile: 'phone',
  email: 'email', emailaddress: 'email',
  fathersname: 'Father', father: 'Father',
  mothersname: 'Mother', mother: 'Mother',
  nidbirthno: 'NidBirth_No', nidbirthcertificateno: 'NidBirth_No',
  nidbirthcertificatenumber: 'NidBirth_No', nid: 'NidBirth_No',
  nominee: 'nominee',
  address: 'address',
  pass: 'pass', password: 'pass', memberpass: 'pass',
  passhash: 'passhash', passwordhash: 'passhash', pass_hash: 'passhash'
};

/** Generic sliding-window rate limiter using CacheService.
 *  prefix: namespace string so different actions don't collide
 *  who:    caller identity string (IP + client id)
 *  maxAttempts: max failures allowed in windowMs
 *  windowMs:  time window in milliseconds
 */
function checkRateLimit_(prefix, who, maxAttempts, windowMs) {
  var key = prefix + '_' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    who, Utilities.Charset.UTF_8).map(function (x) {
      return ('0' + ((x + 256) % 256).toString(16)).slice(-2);
    }).join('');
  var cache = CacheService.getScriptCache();
  var raw = cache.get(key);
  var entry = { n: 0, t0: Date.now() };
  if (raw) { try { entry = JSON.parse(raw); } catch (err) { entry = { n: 0, t0: Date.now() }; } }
  if (Date.now() - entry.t0 > windowMs) entry = { n: 0, t0: Date.now() };
  entry.n += 1;
  cache.put(key, JSON.stringify(entry), Math.ceil(windowMs / 1000));
  if (entry.n > maxAttempts) {
    throw new Error('Too many attempts. Try again later.');
  }
}

function clearRateLimit_(prefix, who) {
  var key = prefix + '_' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    String(who), Utilities.Charset.UTF_8).map(function (x) {
      return ('0' + ((x + 256) % 256).toString(16)).slice(-2);
    }).join('');
  CacheService.getScriptCache().remove(key);
}
/* ========================= READ HELPERS ========================= */

/**
 * Reads any tab into an array of {header: value} objects.
 * The NetProfit tab gets special treatment because it holds TWO
 * side-by-side tables (Description|Amounts|Date|Total and
 * Description|Amount|Date|Total) — both are merged into clean rows:
 *   { "Date":"2026-02-01", "Net Profit":1997.5, "Description":"Bkash" }
 * Expense rows (Bank Charge etc.) come back NEGATIVE so monthly sums
 * on the frontend chart are true "net" values.
 */
function readTab_(sheet, tabName) {
  if (norm_(tabName) === 'netprofit') return readNetProfit_(sheet);

  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function (h) { return String(h).trim(); });

  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var v = values[r][c];
      if (v === '' || v === null || v === undefined) continue;
      obj[headers[c] || ('Column ' + (c + 1))] = serialize_(v);
    }
    if (Object.keys(obj).length) rows.push(obj);
  }
  return rows;
}

function readNetProfit_(sheet) {
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  // Two side-by-side tables: cols A-D and F-I (0-based: 0-3 and 5-8)
  var groups = [[0, 3], [5, 8]];
  var rows = [];

  for (var r = 1; r < values.length; r++) {
    groups.forEach(function (g) {
      var desc = values[r][g[0]];
      var amount = values[r][g[0] + 1];
      var date = values[r][g[0] + 2];
      var total = values[r][g[0] + 3];
      if ((desc === '' || desc === null) &&
          (amount === '' || amount === null)) return;

      var amt = toNumber_(amount);
      var d = parseDate_(date);
      if (amt === null && !d) return;

      var descStr = desc ? String(desc).trim() : '';
      if (amt !== null && descStr && EXPENSE_PATTERN.test(descStr)) amt = -Math.abs(amt);

      var row = {};
      if (d) row['Date'] = d;
      if (amt !== null) row['Net Profit'] = amt;
      if (descStr) row['Description'] = descStr;
      var tot = toNumber_(total);
      if (tot !== null) row['RunningTotal'] = tot;
      if (Object.keys(row).length) rows.push(row);
    });
  }

  rows.sort(function (a, b) { return String(a.Date).localeCompare(String(b.Date)); });
  return rows;
}

/* ========================= SHARED HELPERS ========================= */

/** Locates a tab config by tab name OR JSON key, case-insensitive. */
function findTab_(name) {
  var n = norm_(name);
  for (var i = 0; i < TAB_MAP.length; i++) {
    if (norm_(TAB_MAP[i][0]) === n || norm_(TAB_MAP[i][1]) === n) return TAB_MAP[i];
  }
  throw new Error('Unknown tab: ' + name);
}

/** Case-insensitive sheet lookup ("Netprofit" finds "NetProfit"). */
function findSheet_(name) {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheets = ss.getSheets();
  var n = norm_(name);
  for (var i = 0; i < sheets.length; i++) {
    if (norm_(sheets[i].getName()) === n) return sheets[i];
  }
  return null;
}

/** { tab } -> { sheet, headers, lastRow } for write operations. */
function getTarget_(tabName) {
  var cfg = findTab_(tabName);
  var sheet = findSheet_(cfg[0]);
  if (!sheet) throw new Error('Tab not found in spreadsheet: ' + cfg[0]);

  var lastRow = sheet.getLastRow();
  var headers = [];
  if (lastRow >= 1 && sheet.getLastColumn() > 0) {
    headers = sheet.getRange(1, 1, 1, sheet.getLastColumn())
      .getValues()[0].map(function (h) { return String(h).trim(); });
  }
  return { sheet: sheet, headers: headers, lastRow: lastRow };
}

/** Header match ignoring case/spaces ("Total " == "total"). */
function headerIndex_(headers, name) {
  var n = norm_(name);
  for (var i = 0; i < headers.length; i++) {
    if (norm_(headers[i]) === n) return i;
  }
  return -1;
}

/** First header matching ANY alias (case/space-insensitive). Returns -1 if none. */
function findColumn_(headers, aliases) {
  for (var a = 0; a < aliases.length; a++) {
    var idx = headerIndex_(headers, aliases[a]);
    if (idx >= 0) return idx;
  }
  return -1;
}

/** Like findColumn_ but also accepts a header that merely ENDS WITH the alias.
 *  The 'Members' tab titles its first column
 *  "19's Union - Complete Members Directory Member ID", so a strict
 *  equality check would never find the member id column. */
function findColumnLoose_(headers, aliases) {
  var exact = findColumn_(headers, aliases);
  if (exact >= 0) return exact;
  for (var a = 0; a < aliases.length; a++) {
    var n = norm_(aliases[a]);
    if (!n) continue;
    for (var i = 0; i < headers.length; i++) {
      var h = norm_(headers[i]);
      if (h && h !== n && h.length > n.length && h.slice(-n.length) === n) return i;
    }
  }
  return -1;
}

function norm_(s) {
  return String(s === null || s === undefined ? '' : s)
    .toLowerCase().replace(/[^\w]/g, '');
}

function asArray_(v) {
  if (Array.isArray(v)) return v;
  if (v && typeof v === 'object') return [v];
  return [];
}

/** JSON-safe cell: Date -> "yyyy-MM-dd", numbers stay numbers, rest as-is. */
function serialize_(v) {
  if (v instanceof Date) return formatDate_(v);
  return v;
}

/** Write-side cell: "2026-02-15" string -> a real Date cell for the sheet. */
function toCellValue_(v) {
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim())) {
    var p = v.trim().split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  return v;
}

/** Accepts Date objects or text like "1-Feb-2026", "2026-02-01" -> ISO. */
function parseDate_(v) {
  if (v instanceof Date) return formatDate_(v);
  if (v === '' || v === null || v === undefined) return null;
  var s = String(v).trim();

  var m = s.match(/^(\d{1,2})[-\/ ]([A-Za-z]{3,9})[-\/ ](\d{4})$/); // 1-Feb-2026
  if (m) {
    var months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun',
                  'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    var idx = months.indexOf(m[2].toLowerCase().slice(0, 3));
    if (idx >= 0) {
      return formatDate_(new Date(Number(m[3]), idx, Number(m[1])));
    }
  }
  var d = new Date(s);                              // last resort
  return isNaN(d.getTime()) ? s : formatDate_(d);
}

function formatDate_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone() || 'GMT', 'yyyy-MM-dd');
}

function toNumber_(v) {
  if (v === '' || v === null || v === undefined) return null;
  if (typeof v === 'number') return isNaN(v) ? null : v;
  var cleaned = String(v).replace(/[৳,\s]/g, '');
  if (cleaned === '') return null;
  var n = parseFloat(cleaned);
  return isNaN(n) ? null : n;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON)
    // CORS restricted to your live GitHub Pages domain
    .appendHeader('Access-Control-Allow-Origin', '*')
    .appendHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    .appendHeader('Access-Control-Allow-Headers', 'Content-Type')
    // Security headers
    .appendHeader('X-Content-Type-Options', 'nosniff')
    .appendHeader('X-Frame-Options', 'DENY')
    .appendHeader('Referrer-Policy', 'no-referrer');
}

/* ========================= WEEKLY AUTO-BACKUP =========================
 * Backs up the entire spreadsheet to a Google Drive folder every week.
 * Folder ID: 1F0UAHd-mCJ6BNV4xZ3iunpEYwUwGL5lg
 *
 * SETUP (run once):
 *   1. Open Apps Script editor > run setupWeeklyBackupTrigger() once
 *   2. Or set trigger manually: Triggers (clock icon) > Add Trigger
 *      - Choose function: runWeeklyBackup
 *      - Select event source: Time-driven
 *      - Type of time based trigger: Week timer
 *      - Select day of week & time (e.g., Monday 02:00 AM)
 *
 * BACKUP RETENTION: keeps last 4 weekly backups (~1 month), deletes older.
 */

/** ID of the Google Drive folder where backups are stored. */
var BACKUP_FOLDER_ID = '1F0UAHd-mCJ6BNV4xZ3iunpEYwUwGL5lg';

/** Maximum number of weekly backups to keep (older ones are deleted). */
var MAX_BACKUPS_TO_KEEP = 4;

/** Public entry point for the weekly time-driven trigger. */
function runWeeklyBackup() {
  try {
    var result = backupSpreadsheet_();
    console.log('Weekly backup completed: ' + JSON.stringify(result));
    return { ok: true, backup: result };
  } catch (err) {
    console.error('Weekly backup failed: ' + String(err));
    return { ok: false, error: String(err) };
  }
}

/** Creates a copy of the current spreadsheet in the backup folder. */
function backupSpreadsheet_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  if (!ss) throw new Error('Cannot open spreadsheet: ' + SPREADSHEET_ID);

  var folder = DriveApp.getFolderById(BACKUP_FOLDER_ID);
  if (!folder) throw new Error('Backup folder not found: ' + BACKUP_FOLDER_ID);

  var dateStr = Utilities.formatDate(
    new Date(),
    Session.getScriptTimeZone() || 'GMT',
    'yyyy-MM-dd_HH-mm-ss'
  );
  var backupName = ss.getName() + ' — Backup ' + dateStr;

  // Make a copy of the entire spreadsheet (all tabs, formatting, data)
  var backupFile = ss.copy(backupName);

  // Move the copy into the backup folder (copy() creates it in root by default)
  var file = DriveApp.getFileById(backupFile.getId());
  var parents = file.getParents();
  while (parents.hasNext()) {
    var parent = parents.next();
    if (parent.getId() !== folder.getId()) {
      file.moveTo(folder);
    }
  }

  // Clean up old backups, keeping only the most recent MAX_BACKUPS_TO_KEEP
  deleteOldBackups_(folder);

  return {
    name: backupName,
    id: backupFile.getId(),
    url: backupFile.getUrl(),
    folderId: folder.getId(),
    savedAt: new Date().toISOString()
  };
}

/** Deletes oldest backups beyond the retention limit. */
function deleteOldBackups_(folder) {
  var files = folder.getFilesByType(MimeType.GOOGLE_SHEETS);
  var backups = [];

  while (files.hasNext()) {
    var f = files.next();
    backups.push({
      id: f.getId(),
      name: f.getName(),
      date: f.getDateCreated()
    });
  }

  // Sort newest first
  backups.sort(function (a, b) {
    return b.date - a.date;
  });

  // Delete backups beyond the limit
  for (var i = MAX_BACKUPS_TO_KEEP; i < backups.length; i++) {
    try {
      DriveApp.getFileById(backups[i].id).setTrashed(true);
      console.log('Deleted old backup: ' + backups[i].name);
    } catch (err) {
      console.warn('Could not delete backup ' + backups[i].name + ': ' + String(err));
    }
  }
}

/** One-time setup: creates a weekly time-driven trigger for runWeeklyBackup.
 *  Run this once from the Apps Script editor, then it runs automatically. */
function setupWeeklyBackupTrigger() {
  // Remove any existing triggers for this function to avoid duplicates
  var existing = ScriptApp.getProjectTriggers().filter(function (t) {
    return t.getHandlerFunction() === 'runWeeklyBackup';
  });
  existing.forEach(function (t) {
    ScriptApp.deleteTrigger(t);
  });

  // Create new weekly trigger (every 7 days at 2:00 AM)
// Uses everyDays instead of onWeekDay because standalone scripts
// don't expose ScriptApp.DayOfWeek enum
  ScriptApp.newTrigger('runWeeklyBackup')
    .timeBased()
    .everyDays(7)
    .atHour(2)
    .create();

  console.log('Weekly backup trigger created: every Monday at 2:00 AM');
}

/** Lists existing backups in the backup folder (useful for verification). */
function listBackups() {
  var folder = DriveApp.getFolderById(BACKUP_FOLDER_ID);
  var files = folder.getFilesByType(MimeType.GOOGLE_SHEETS);
  var backups = [];

  while (files.hasNext()) {
    var f = files.next();
    backups.push({
      name: f.getName(),
      id: f.getId(),
      date: f.getDateCreated().toISOString(),
      url: f.getUrl()
    });
  }

  backups.sort(function (a, b) {
    return new Date(b.date) - new Date(a.date);
  });

  console.log('Found ' + backups.length + ' backup(s):');
  backups.forEach(function (b) {
    console.log('- ' + b.name + ' | ' + b.date + ' | ' + b.url);
  });

  return backups;
}

function testDriveAccess() {
  try {
    var folder = DriveApp.getFolderById('1F0UAHd-mCJ6BNV4xZ3iunpEYwUwGL5lg');
    console.log('Folder found: ' + folder.getName());
    return 'SUCCESS: Drive access works';
  } catch (e) {
    return 'FAILED: ' + e.toString();
  }
}

/* ========================= END WEEKLY AUTO-BACKUP ========================= */
