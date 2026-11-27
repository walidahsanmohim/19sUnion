/* 19's Union — minimal offline service worker (PWA-lite) */
/* Bump the version whenever a cached asset changes, otherwise returning
 * visitors keep serving the STALE copy from the old cache.
 * v3 removed the client-side member passwords from js/main.js.
 * v4 refreshed cached account assets for the unpaid-balance chart.
 * v5 formats unpaid values as BDT in the chart and member table.
 * v6 calculates the balance from sheet unpaid-month counts × ৳1,500.
 * v7 restyles unpaid bars with a green gradient.
 * v8 uses #FFFFFF for unpaid-chart text.
 * v9 fixes desktop Member Status table column widths.
 * v10 shows unpaid-month counts in the table.
 * v11 updates the owner/member access interface and auth flow.
 * v12 removes member-specific passwords; profile details are owner-only.
 * v13 syncs the Accounts charts and member table to the live sheet.
 * v14 adds the member-level payment status chart and confirmation toast.
 * v15 allows the dashboard to load its live Google Sheets data under CSP.
 * v16 keeps the six KPI card layouts consistent on mobile screens.
 * v17 shows only paid members in a compact, responsive contribution chart.
 * v18 recalculates the chart height when the viewport changes.
 * v19 keeps every member on the axis with outlined bars for paid members.
 * v20 adds a palette-matched gradient to paid bar outlines.
 * v21 shows all advance members as vertical half/full progress bars.
 * v22 reflows Member Status rows into responsive month-count cards on mobile.
 * v23 adds each member's paid, advance, profit-share and capital summary.
 * v24 combines payment status and member capital into one table.
 * v25 refreshed live Accounts sync and CSV export.
 * v26 aligned the dashboard parser with the supplied workbook and added table controls.
 * v27 routes accounting data through the allowlisted Apps Script API only. */
const CACHE_NAME = 'union-site-v27';

const PRECACHE_URLS = ['./', './Index.html', './css/tailwind.css', './css/styles.css', './js/sw-register.js', './js/chart-theme.js', './js/clipboard.js', './js/main.js', './manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Cache each asset independently so one failing URL (e.g. a CDN font
      // or image) does not break the whole service-worker install.
      return Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn('Precache skipped (non-fatal): ' + url, err);
          })
        )
      );
    })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept live Google Sheets or Apps Script endpoints — account data must stay fresh.
  if (
    url.hostname === 'docs.google.com' ||
    url.origin === 'https://script.google.com' ||
    url.hostname.indexOf('script.googleusercontent.com') !== -1
  ) {
    return;
  }

  // Same-origin requests
  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') {
      // HTML navigations: network-first with an offline fallback to the shell.
      event.respondWith(
        fetch(request)
          .then((response) => {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./Index.html', copy));
            return response;
          })
          .catch(() => caches.match('./Index.html').then((r) => r || caches.match('./')))
      );
      return;
    }
    // Static assets: cache-first, refresh in the background.
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetchUpdated = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || fetchUpdated;
      })
    );
    return;
  }

  // Cross-origin (CDNs, fonts, Drive images): stale-while-revalidate, best effort.
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchUpdated = fetch(request)
        .then((response) => {
          if (response && (response.ok || response.type === 'opaque')) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchUpdated;
    })
  );
});
