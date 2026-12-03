# 19's Union dashboard

Static PWA dashboard for the 19's Union cooperative records. The Accounts page
reads approved accounting data through the allowlisted Apps Script API and
refreshes automatically every 30 seconds while the page is visible. A
short-lived local cache is used only as an offline fallback.

## Project structure

```text
19'sUnion/
├── Index.html                 # Application shell and page markup
├── css/
│   ├── styles.css             # Application and dashboard styles
│   ├── tailwind.css            # Generated utility CSS used by Index.html
│   └── input.css               # Tailwind source entry point
├── js/
│   ├── main.js                 # Navigation, sheet sync, charts and tables
│   ├── chart-theme.js          # Chart.js palette helpers
│   ├── clipboard.js            # Copy-to-clipboard helpers
│   └── sw-register.js           # Service-worker registration
├── backend/apps-script/
│   └── Code.gs                 # Read-only Apps Script JSON fallback API
├── manifest.webmanifest        # PWA metadata
└── sw.js                       # Offline shell and static asset cache
```

## Sheet contract

The dashboard is connected to the workbook configured in `js/main.js`. The
front end consumes the accounting tabs it needs, while the Apps Script API
discovers and returns every tab in the workbook automatically. Adding a new
sheet does not require changing `Code.gs`.

The parser locates presentation-table headers so summary rows above the data
are not rendered as transactions.

## Apps Script fallback

Copy `backend/apps-script/Code.gs` into the spreadsheet’s Apps Script project,
deploy it as a Web App executing as the owner with access for anyone, then put
the resulting `/exec` URL into `SCRIPT_API_URL` in `js/main.js`. Keep the source
spreadsheet’s sharing set to Restricted. The endpoint returns only union-level
dashboard tabs and columns; it never returns formulas, hidden sheets, arbitrary
workbook tabs, or member-level accounting rows.

`MemberStatus`, `Advances`, and `CurrentStatus` are read inside Apps Script only
to calculate anonymous totals such as collection rate, account counts, total
due, total equity, and advance totals. Member names, IDs, payment rows,
individual advances, and individual equity amounts never leave the server.
Detailed member accounting remains available only in the restricted workbook;
the public site does not pretend that a browser-side login is a security
boundary.

The dashboard polls for fresh data every 30 seconds while Accounts is visible;
there is no push connection, so an edit becomes visible on the next poll. Run
`setupAutoUpdateTrigger()` once only if Drive metadata is restricted.

The API is intentionally read-only; edits should continue to happen in the
Google Sheet so its formulas and reconciliation remain the source of truth.

## Weekly backup

`Code.gs` also includes a weekly backup trigger for the configured Drive folder.
After deploying the script, run these functions once from the Apps Script
editor:

1. `testWeeklyBackup()` — creates one backup and verifies folder access.
2. `setupWeeklyBackupTrigger()` — installs the weekly trigger.

Only files beginning with `19sUnion_SecureBackup_` are managed. The newest
backup is kept; older matching backups are moved to Drive Trash, while the
source spreadsheet and unrelated folder files are untouched. Keep the backup
folder restricted to trusted owners.

## Local preview

Serve the repository over HTTP so the service worker and relative assets work:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/` and choose Accounts from the navigation.
