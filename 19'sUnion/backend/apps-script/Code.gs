/**
 * 19's Union — secure public accounting API
 *
 * Security model:
 * - The source workbook can remain private.
 * - Only the explicitly approved dashboard tabs are exposed.
 * - Only the required leading columns from each approved tab are exposed.
 * - Hidden sheets, formulas, member PII, and arbitrary sheet names stay private.
 * - The public member directory exposes only member ID, name, and photo.
 * - Every request reads fresh display values; the browser polls every 30s.
 *
 * Deploy as a Web App:
 *   Execute as: Me (the sheet owner)
 *   Who has access: Anyone
 *
 * This public endpoint is safe only because it returns the allowlisted
 * accounting view below. Never change it to return the whole workbook.
 */

var SPREADSHEET_ID = '1L8EawK_sbcQHGBBliZw85AeZGzMJSI0GBUaQaUclZAg';
var SERVICE_NAME = '19s-union-public-accounting-api';
var LAST_EDIT_PROPERTY = 'LAST_SPREADSHEET_EDIT_AT';
var MEMBER_DIRECTORY_SPREADSHEET_ID = '1UTKnTsyZqj_9vhSkN2x-7p7vNfsS27l8qPAo6yxEY_o';
var MEMBER_DIRECTORY_SHEET_NAME = 'Members Directory';

// Backup configuration. The folder must be restricted to trusted owners.
var BACKUP_FOLDER_ID = '1F0UAHd-mCJ6BNV4xZ3iunpEYwUwGL5lg';
var BACKUP_PREFIX = '19sUnion_SecureBackup_';
var BACKUPS_TO_KEEP = 1;

// Tab/column allowlist. Column counts match the fields consumed by the public
// Accounts dashboard; private tabs such as Members and ProfitShare are never
// returned, even if they are added to the source workbook later.
var PUBLIC_TAB_CONFIG = [
  { name: 'Summary', columns: 9 },
  { name: 'CurrentStatus', columns: 7 },
  { name: 'Advances', columns: 8 },
  { name: 'MemberStatus', columns: 11 },
  { name: 'Investment', columns: 12 },
  { name: 'NetProfit', columns: 7 },
  { name: 'CashLedger', columns: 7 }
];

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = String(params.action || 'dashboard').toLowerCase();
    if (action === 'memberdirectory') return json_(getPublicMemberDirectoryPayload_());

    var spreadsheet = getSpreadsheet_();
    var revision = getWorkbookRevision_(spreadsheet);

    if (action === 'health') return json_(healthPayload_(revision));

    if (params.tab || params.sheet) {
      var requestedTab = params.tab || params.sheet;
      var table = readApprovedTab_(spreadsheet, requestedTab);
      if (!table) return json_({ ok: false, error: 'Tab is not approved for public access.' });
      return json_(table);
    }

    return json_(getPublicDashboardPayload_(spreadsheet, revision, params.since));
  } catch (error) {
    return jsonError_(error);
  }
}

// Read-only compatibility endpoint. No public write operation is implemented.
function doPost(e) {
  try {
    var body = parseRequestBody_(e);
    var action = String(body.action || '').toLowerCase();
    if (action === 'memberdirectory') return json_(getPublicMemberDirectoryPayload_());

    var spreadsheet = getSpreadsheet_();
    var revision = getWorkbookRevision_(spreadsheet);

    if (action === 'health') {
      return json_(healthPayload_(revision));
    }

    if (body.tab || body.sheet) {
      var requestedTab = body.tab || body.sheet;
      var table = readApprovedTab_(spreadsheet, requestedTab);
      if (!table) return json_({ ok: false, error: 'Tab is not approved for public access.' });
      return json_(table);
    }

    return json_(getPublicDashboardPayload_(spreadsheet, revision, body.since));
  } catch (error) {
    return jsonError_(error);
  }
}

function getSpreadsheet_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

/**
 * Returns only safe public directory fields from the separate member sheet.
 * Private profile fields are deliberately never copied into this response.
 */
function getPublicMemberDirectoryPayload_() {
  var spreadsheet = SpreadsheetApp.openById(MEMBER_DIRECTORY_SPREADSHEET_ID);
  var sheet = spreadsheet.getSheetByName(MEMBER_DIRECTORY_SHEET_NAME);
  if (!sheet) return { ok: false, error: 'Member directory sheet was not found.' };

  var values = sheet.getDataRange().getDisplayValues();
  var headerRowIndex = -1;
  var idColumn = -1;
  var nameColumn = -1;
  var photoColumn = -1;

  for (var rowIndex = 0; rowIndex < values.length; rowIndex += 1) {
    var headers = values[rowIndex].map(function (value) { return normalize_(value); });
    var possibleId = headers.indexOf('memberid');
    var possibleName = headers.indexOf('fullname');
    if (possibleName < 0) possibleName = headers.indexOf('name');
    var possiblePhoto = headers.indexOf('photos');
    if (possiblePhoto < 0) possiblePhoto = headers.indexOf('photo');

    if (possibleId >= 0 && possibleName >= 0 && possiblePhoto >= 0) {
      headerRowIndex = rowIndex;
      idColumn = possibleId;
      nameColumn = possibleName;
      photoColumn = possiblePhoto;
      break;
    }
  }

  if (headerRowIndex < 0) return { ok: false, error: 'Member directory headers were not found.' };

  var members = values.slice(headerRowIndex + 1).map(function (row) {
    return {
      member_id: String(row[idColumn] || '').trim(),
      name: String(row[nameColumn] || '').trim(),
      photo: String(row[photoColumn] || '').trim()
    };
  }).filter(function (member) {
    return member.member_id && member.name;
  });

  return {
    ok: true,
    service: SERVICE_NAME + '-member-directory',
    updatedAt: new Date().toISOString(),
    members: members,
    requestedAt: new Date().toISOString()
  };
}

function healthPayload_(revision) {
  return {
    ok: true,
    service: SERVICE_NAME,
    revision: revision,
    updatedAt: new Date(Number(revision)).toISOString(),
    publicTabs: PUBLIC_TAB_CONFIG.map(function (item) { return item.name; }),
    requestedAt: new Date().toISOString()
  };
}

function getPublicDashboardPayload_(spreadsheet, revision, since) {
  var payload = {
    ok: true,
    service: SERVICE_NAME,
    revision: revision,
    updatedAt: new Date(Number(revision)).toISOString(),
    requestedAt: new Date().toISOString(),
    changed: String(since || '') !== String(revision),
    publicTabs: PUBLIC_TAB_CONFIG.map(function (item) { return item.name; }),
    sheets: []
  };

  // Optional efficient polling support. Normal dashboard requests do not send
  // `since`, so they always receive fresh rows.
  if (since && String(since) === String(revision)) return payload;

  PUBLIC_TAB_CONFIG.forEach(function (config) {
    var table = readApprovedTab_(spreadsheet, config.name);
    if (!table) return;
    payload.sheets.push({
      name: table.name,
      rowCount: table.rowCount,
      columnCount: table.columnCount
    });
    // Preserve the response shape consumed by the existing dashboard.
    payload[config.name] = table;
  });

  return payload;
}

/** Reads only an explicitly approved sheet and column range. */
function readApprovedTab_(spreadsheet, requestedName) {
  var config = findPublicTabConfig_(requestedName);
  if (!config) return null;

  var sheet = spreadsheet.getSheetByName(config.name);
  if (!sheet) return null;

  var lastRow = sheet.getLastRow();
  var lastColumn = sheet.getLastColumn();
  if (!lastRow || !lastColumn) {
    return {
      name: config.name,
      rowCount: 0,
      columnCount: 0,
      cols: [],
      rows: []
    };
  }

  var width = Math.min(config.columns, lastColumn);
  var displayValues = sheet.getRange(1, 1, lastRow, width).getDisplayValues();
  var cols = [];
  for (var column = 0; column < width; column += 1) {
    var label = String((displayValues[0] && displayValues[0][column]) || '').trim();
    cols.push({ id: 'col' + column, label: label || 'Column ' + (column + 1) });
  }

  return {
    name: config.name,
    rowCount: lastRow,
    columnCount: width,
    cols: cols,
    // No formulas, hidden tabs, raw grid metadata, or unrestricted columns.
    rows: displayValues.slice(1).map(function (row) { return padRow_(row, width); })
  };
}

function findPublicTabConfig_(requestedName) {
  var requested = normalize_(requestedName);
  for (var i = 0; i < PUBLIC_TAB_CONFIG.length; i += 1) {
    if (normalize_(PUBLIC_TAB_CONFIG[i].name) === requested) return PUBLIC_TAB_CONFIG[i];
  }
  return null;
}

function getWorkbookRevision_(spreadsheet) {
  try {
    return String(DriveApp.getFileById(spreadsheet.getId()).getLastUpdated().getTime());
  } catch (error) {
    var fallback = PropertiesService.getScriptProperties().getProperty(LAST_EDIT_PROPERTY);
    return fallback || String(Date.now());
  }
}

// Optional one-time setup. The endpoint already reads fresh data on every
// request; this trigger only provides a revision fallback if Drive metadata is
// unavailable in the deployment environment.
function setupAutoUpdateTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'recordSpreadsheetEdit_') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger('recordSpreadsheetEdit_')
    .forSpreadsheet(SPREADSHEET_ID)
    .onEdit()
    .create();

  return 'Secure accounting update trigger installed.';
}

function recordSpreadsheetEdit_(event) {
  PropertiesService.getScriptProperties().setProperty(
    LAST_EDIT_PROPERTY,
    String(Date.now())
  );
}

// ---------------------------------------------------------------------------
// Weekly spreadsheet backup
// ---------------------------------------------------------------------------

/**
 * Creates a complete Drive copy of the private source workbook and moves it
 * into the configured backup folder. Older backups created by this script are
 * moved to Drive Trash after the new copy succeeds. The source workbook and
 * unrelated files in the folder are never touched.
 */
function runWeeklyBackup() {
  var source = null;
  var folder = null;
  var backup = null;

  try {
    source = getSpreadsheet_();
    folder = DriveApp.getFolderById(BACKUP_FOLDER_ID);
    var timestamp = new Date();
    var stamp = Utilities.formatDate(
      timestamp,
      source.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'GMT',
      'yyyy-MM-dd_HH-mm-ss'
    );
    var backupName = BACKUP_PREFIX + stamp;
    backup = source.copy(backupName);
    var backupFile = DriveApp.getFileById(backup.getId());
    backupFile.moveTo(folder);
    deleteOldBackups_(folder);

    var result = {
      ok: true,
      name: backupName,
      id: backupFile.getId(),
      url: backupFile.getUrl(),
      folderId: BACKUP_FOLDER_ID,
      createdAt: timestamp.toISOString(),
      keptBackups: BACKUPS_TO_KEEP
    };
    console.log('Weekly backup completed: ' + JSON.stringify(result));
    return result;
  } catch (error) {
    console.error('Weekly backup failed: ' + String(error));
    return {
      ok: false,
      error: String(error && error.message ? error.message : error),
      backupId: backup ? backup.getId() : ''
    };
  }
}

/** Run manually to diagnose source-spreadsheet and backup-folder access. */
function testBackupAccess() {
  try {
    var source = getSpreadsheet_();
    var folder = DriveApp.getFolderById(BACKUP_FOLDER_ID);
    var result = {
      ok: true,
      sourceName: source.getName(),
      sourceId: SPREADSHEET_ID,
      folderName: folder.getName(),
      folderId: BACKUP_FOLDER_ID,
      message: 'The Apps Script owner can access both the source spreadsheet and backup folder.'
    };
    console.log(JSON.stringify(result));
    return result;
  } catch (error) {
    var failure = {
      ok: false,
      error: String(error && error.message ? error.message : error),
      sourceId: SPREADSHEET_ID,
      folderId: BACKUP_FOLDER_ID,
      message: 'Check that the Apps Script owner account has access to both IDs.'
    };
    console.error(JSON.stringify(failure));
    return failure;
  }
}

/**
 * Keeps only the newest BACKUPS_TO_KEEP matching files. Older files are
 * trashed, not permanently deleted, so an accidental backup cleanup remains
 * recoverable from Google Drive Trash.
 */
function deleteOldBackups_(folder) {
  var files = folder.getFiles();
  var backups = [];

  while (files.hasNext()) {
    var file = files.next();
    if (file.isTrashed() || file.getId() === SPREADSHEET_ID) continue;
    if (file.getName().indexOf(BACKUP_PREFIX) !== 0) continue;
    backups.push({
      id: file.getId(),
      name: file.getName(),
      createdAt: file.getDateCreated().getTime()
    });
  }

  backups.sort(function (left, right) {
    return right.createdAt - left.createdAt;
  });

  backups.forEach(function (backup, index) {
    if (index < BACKUPS_TO_KEEP) return;
    try {
      DriveApp.getFileById(backup.id).setTrashed(true);
      console.log('Moved old backup to Trash: ' + backup.name);
    } catch (error) {
      console.warn('Could not remove old backup ' + backup.name + ': ' + String(error));
    }
  });
}

/** Run once manually to create and verify a backup immediately. */
function testWeeklyBackup() {
  return runWeeklyBackup();
}

/** Lists only backups created by this script in the configured folder. */
function listWeeklyBackups() {
  var folder = DriveApp.getFolderById(BACKUP_FOLDER_ID);
  var files = folder.getFiles();
  var backups = [];

  while (files.hasNext()) {
    var file = files.next();
    if (file.isTrashed() || file.getName().indexOf(BACKUP_PREFIX) !== 0) continue;
    backups.push({
      name: file.getName(),
      id: file.getId(),
      url: file.getUrl(),
      createdAt: file.getDateCreated().toISOString()
    });
  }

  backups.sort(function (left, right) {
    return new Date(right.createdAt) - new Date(left.createdAt);
  });
  return backups;
}

/**
 * Run once manually after deployment. Existing triggers for this backup
 * handler are removed first so repeated setup never creates duplicates.
 */
function setupWeeklyBackupTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'runWeeklyBackup') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger('runWeeklyBackup')
    .timeBased()
    .everyDays(7)
    .atHour(2)
    .create();

  return 'Weekly backup trigger installed. It runs every 7 days at approximately 02:00.';
}

function padRow_(row, width) {
  var normalized = [];
  for (var column = 0; column < width; column += 1) {
    normalized.push(row[column] === undefined ? '' : row[column]);
  }
  return normalized;
}

function normalize_(value) {
  return String(value === null || value === undefined ? '' : value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseRequestBody_(event) {
  if (!event || !event.postData || !event.postData.contents) return {};
  try {
    return JSON.parse(event.postData.contents);
  } catch (error) {
    return {};
  }
}

function json_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonError_(error) {
  return json_({
    ok: false,
    error: String(error && error.message ? error.message : error),
    requestedAt: new Date().toISOString()
  });
}
