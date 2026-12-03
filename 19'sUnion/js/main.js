

// ===== ACCURATE HIJRI (UMM AL-QURA) CALENDAR VIA INTL API =====
    // Intl.DateTimeFormat with the 'islamic-umalqura' calendar gives the
    // authoritative, real-world Islamic date used across Saudi-Arabia & most
    // of the world (fixes the wrong-month issue of the previous tabular math).
    const hijriMonthNamesEn = [
      "Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani",
      "Jumada al-Awwal", "Jumada al-Thani", "Rajab", "Sha'ban",
      "Ramadan", "Shawwal", "Dhu al-Qi'dah", "Dhu al-Hijjah"
    ];

    const hijriDayNamesEn = [
      "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
    ];

    // Build once (reused every second without re-creating the formatter)
    const hijriFormatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
    const gregFormatter = new Intl.DateTimeFormat('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
    });

    // Extract the correct Hijri day / month / year from the formatted string
    function getHijriDate(date) {
      const parts = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
        day: 'numeric', month: 'numeric', year: 'numeric'
      }).formatToParts(date);

      let day = 0, month = 0, year = 0;
      parts.forEach(p => {
        if (p.type === 'day') day = parseInt(p.value, 10);
        if (p.type === 'month') month = parseInt(p.value, 10);
        if (p.type === 'year') year = parseInt(p.value, 10);
      });
      return { day, month, year };
    }

// Bangla Digit Conversion Utility (kept for the Bangla calendar row)
    const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    function toBanglaNumerals(num) {
      return num.toString().replace(/\d/g, digit => banglaDigits[parseInt(digit)]);
    }

    // Bangla Calendar Calculation Algorithm
    function getBanglaDate(date) {
      const year = date.getFullYear();
      const month = date.getMonth();
      const day = date.getDate();

      const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);

      const banglaMonths = [
        "বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", 
        "ভাদ্র", "আশ্বিন", "কার্তিক", "অগ্রহায়ণ", 
        "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"
      ];

      let bYear = month < 3 || (month === 3 && day < 14) ? year - 594 : year - 593;
      let bMonth, bDay;

      if (month === 3) {
        if (day >= 14) { bMonth = 0; bDay = day - 13; }
        else { bMonth = 11; bDay = day + 17; }
      } else if (month === 4) {
        if (day >= 15) { bMonth = 1; bDay = day - 14; }
        else { bMonth = 0; bDay = day + 17; }
      } else if (month === 5) {
        if (day >= 15) { bMonth = 2; bDay = day - 14; }
        else { bMonth = 1; bDay = day + 17; }
      } else if (month === 6) {
        if (day >= 16) { bMonth = 3; bDay = day - 15; }
        else { bMonth = 2; bDay = day + 16; }
      } else if (month === 7) {
        if (day >= 17) { bMonth = 4; bDay = day - 16; }
        else { bMonth = 3; bDay = day + 15; }
      } else if (month === 8) {
        if (day >= 17) { bMonth = 5; bDay = day - 16; }
        else { bMonth = 4; bDay = day + 15; }
      } else if (month === 9) {
        if (day >= 18) { bMonth = 6; bDay = day - 17; }
        else { bMonth = 5; bDay = day + 15; }
      } else if (month === 10) {
        if (day >= 17) { bMonth = 7; bDay = day - 16; }
        else { bMonth = 6; bDay = day + 14; }
      } else if (month === 11) {
        if (day >= 16) { bMonth = 8; bDay = day - 15; }
        else { bMonth = 7; bDay = day + 15; }
      } else if (month === 0) {
        if (day >= 15) { bMonth = 9; bDay = day - 14; }
        else { bMonth = 8; bDay = day + 16; }
      } else if (month === 1) {
        if (day >= 14) { bMonth = 10; bDay = day - 13; }
        else { bMonth = 9; bDay = day + 17; }
      } else if (month === 2) {
        const leapOffset = isLeapYear ? 1 : 0;
        if (day >= (15 - leapOffset)) { bMonth = 11; bDay = day - (14 - leapOffset); }
        else { bMonth = 10; bDay = day + 15; }
      }

return `${toBanglaNumerals(bDay)}${banglaMonths[bMonth]}, ${toBanglaNumerals(bYear)}`;
    }

// Real-Time Update Controller
    function updateClock() {
      const now = new Date();

      // 1. Digital Clock Time — English digits
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      
      hours = hours % 12;
      hours = hours ? hours : 12;
      const formattedHours = String(hours).padStart(2, '0');

      document.getElementById('clock-time').textContent = `${formattedHours}:${minutes}:${seconds} `;
      document.getElementById('ampm').textContent = ampm;

      // 2. English (Gregorian) Calendar — all English text & digits
      const gregDate = gregFormatter.format(now);
      document.getElementById('gregorian-date').textContent = gregDate;

      // 3. Hijri (Umm al-Qura) Calendar — accurate & all English text
      const hijri = getHijriDate(now);
      const hijriMonthName = hijriMonthNamesEn[hijri.month - 1];
      const englishHijriFormatted = `${hijri.day} ${hijriMonthName} ${hijri.year} AH`;
      document.getElementById('hijri-english').textContent = englishHijriFormatted;

      // English Hijri day name
      document.getElementById('arabic-day').textContent = hijriDayNamesEn[now.getDay()];

      // 4. Bangla Date Calculation (unchanged — Bangla numerals & names)
      const banglaDays = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
      document.getElementById('bangla-date').textContent = getBanglaDate(now);
      document.getElementById('bangla-day').textContent = banglaDays[now.getDay()];
    }

    // Initialize and run interval
    updateClock();
    setInterval(updateClock, 1000);

// 1. Page Switch Logic (4 Pages) — with smooth exit & enter transition
    function switchPage(pageId) {
      // Remember the last-visited page so a refresh can return to it
      try { localStorage.setItem('unionLastPage', pageId); } catch (err) { /* storage unavailable - ignore */ }

      const current = document.querySelector('.page-content.active');
      const target = document.getElementById(`page-${pageId}`);

      // If clicking the currently active page, just scroll to top / no-op
      if (current === target) {
        window.scrollTo(0, 0);
        return;
      }

      // Update nav highlight + slide the dock indicator
      document.querySelectorAll('.nav-btn').forEach(btn => { btn.classList.remove('active-link'); btn.removeAttribute('aria-current'); });
      const navBtn = document.getElementById(`nav-${pageId}`);
      if (navBtn) { navBtn.classList.add('active-link'); navBtn.setAttribute('aria-current', 'page'); }
      if (typeof window.moveDockIndicator === 'function') window.moveDockIndicator();
const finishTransition = () => {
        // Deactivate all pages
        document.querySelectorAll('.page-content').forEach(page => {
          page.classList.remove('active', 'leaving');
        });
        // Activate the target page (plays pageEnter animation)
        target.classList.add('active');
        // Scroll to top
        window.scrollTo(0, 0);

        // If the Accounts page just became visible, re-render charts at correct size
        if (pageId === 'accounts' && typeof window.refreshAccountsCharts === 'function') {
          setTimeout(() => window.refreshAccountsCharts(), 80);
        }
        // Fetch live sheet data when accounts page becomes visible so edits show immediately
        if (pageId === 'accounts' && typeof window.fetchAccountsDashboard === 'function') {
          setTimeout(() => window.fetchAccountsDashboard(), 100);
        }

        };

      if (current) {
        // Play the exit animation first, then swap pages
        current.classList.add('leaving');
        current.addEventListener('animationend', function handler(e) {
          if (e.animationName === 'pageExit') {
            current.removeEventListener('animationend', handler);
            finishTransition();
          }
        });
      } else {
        finishTransition();
      }
    }

    // ============================================================
// DOCK INDICATOR - slides the pill under the active nav item
// ============================================================
    window.moveDockIndicator = function () {
      var wrap = document.getElementById('dock-items');
      var ind = document.getElementById('dock-indicator');
      if (!wrap || !ind) return;
      var active = wrap.querySelector('.nav-btn.active-link');
      if (!active) { ind.style.opacity = '0'; return; }
      ind.style.opacity = '1';
      ind.style.width = active.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + active.offsetLeft + 'px)';
    };
    window.addEventListener('resize', window.moveDockIndicator);
    window.addEventListener('load', window.moveDockIndicator);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { window.moveDockIndicator(); });
    }
    setTimeout(window.moveDockIndicator, 80);
// ============================================================
    // 2. Unlimited Typing Animation for the Motto (Infinite Loop)
    // ============================================================
    (function initTypewriter() {
      const el = document.getElementById('typewriter-text');
      if (!el) return;

      // Unlimited motto phrases to cycle through
      const phrases = [
        '"United Today, Stronger Tomorrow"',
        '"Building Trust, Securing Futures"',
        '"Together We Grow, Together We Prosper"',
        '"Discipline • Savings • Unity"'
      ];

      let phraseIndex = 0;
      let charIndex = 0;
      let deleting = false;
const typeSpeed = 75;      // ms per character while typing
      const deleteSpeed = 40;    // ms per character while deleting
      const pauseEnd = 5000;     // keep the full text stable & readable for 5 seconds
      const pauseStart = 500;    // pause before typing the next phrase

      function type() {
        const current = phrases[phraseIndex];
        // Update displayed text based on current character index
        el.textContent = current.substring(0, charIndex);

        if (!deleting) {
          // Typing forward
          charIndex++;
          if (charIndex > current.length) {
            deleting = true;
            setTimeout(type, pauseEnd);
            return;
          }
          setTimeout(type, typeSpeed);
        } else {
          // Deleting backward
          charIndex--;
          if (charIndex < 0) {
            deleting = false;
            phraseIndex = (phraseIndex + 1) % phrases.length; // loop forever
            setTimeout(type, pauseStart);
            return;
          }
          setTimeout(type, deleteSpeed);
        }
      }

      type();
    })();

    
    function getDirectDriveLink(url) {
      if (!url) return "";

      if (url.includes("drive.google.com")) {
        const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
          return `https://lh3.googleusercontent.com/d/${match[1]}`;
        }
      }
      return url; 
    }

    // XSS guard — escapes anything that goes into innerHTML templates.
    // Sheet data (member names, notes, etc.) must always pass through this.
    function escapeHtml(v) {
      return String(v === null || v === undefined ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // Only https: URLs are allowed in <img src> — blocks javascript:/data: URIs
    function safeImgSrc(url) {
      const u = String(url || '').trim();
      return /^https:\/\//i.test(u) ? escapeHtml(u) : '';
    }
    // Public member directory fallback — only the three fields allowed in the
    // public directory are kept in browser code. Private sheet columns never
    // belong in this object.
    const membersDirectory = [
      { member_id: "M001", name: "Mohammed Shaker Hossen", photo: "https://drive.google.com/file/d/1AzzoTf-mtGGbcdM5fx8-UVGhkKOpi9wf/view?usp=drive_link" },
      { member_id: "M002", name: "Abu Naim Bin Habib",     photo: "https://drive.google.com/file/d/1ChX2ZMHGL_Op0jLxofSljKf5hP260Vg-/view?usp=drive_link" },
      { member_id: "M003", name: "Mohammed Walid Ehasan",   photo: "https://drive.google.com/file/d/1B-Zrh3YdNBmXFDfvz-dcAfBTTwCskI-g/view?usp=drive_link" },
      { member_id: "M004", name: "Sajjatul Islam",          photo: "https://drive.google.com/file/d/14vyxQM6CQlr6yQaEucIkI2C-pKRfEamW/view?usp=drive_link" },
      { member_id: "M005", name: "Atiqul Islam Noman",      photo: "https://drive.google.com/file/d/1kJvOW6Lg2E4zxczpbjI0L_ECmj1PVplr/view?usp=drive_link" },
      { member_id: "M006", name: "Salah Uddin",             photo: "https://drive.google.com/file/d/1vSs4VvG6R8IjcmxkcUaJrrq2skNto5ap/view?usp=drive_link" },
      { member_id: "M007", name: "Mohammed Humayon Karim",  photo: "https://drive.google.com/file/d/1A9VRS5GRTCun4oACg_Pepx5SwYORBVJy/view?usp=drive_link" },
      { member_id: "M008", name: "Shahed Mohammed Jala Uddin", photo: "https://drive.google.com/file/d/1hXXvEbrRIuuJO0YXW8VdrNvZseostB7l/view?usp=drive_link" },
      { member_id: "M009", name: "Abdul Mannan",            photo: "https://drive.google.com/file/d/1q-94yWQ0scc0d6MbTZD8eeqE_-muWZmO/view?usp=drive_link" },
      { member_id: "M010", name: "Abdu Shukkur",            photo: "https://drive.google.com/file/d/1QsZ6w51xXAr9jSuShYA2_csbykTNSbhz/view?usp=drive_link" },
      { member_id: "M011", name: "Muhammed Khukan",         photo: "https://drive.google.com/file/d/1SXCiYQ61yrB8jRsiwJAovId5bUUVDVDG/view?usp=drive_link" },
      { member_id: "M012", name: "Asifur Rahman",            photo: "https://drive.google.com/file/d/1rll4LoZm9WCKjCOQoQn3ZSC6Dn7tCIxz/view?usp=drivesdk" },
      { member_id: "M013", name: "Atm Tasnim",               photo: "https://drive.google.com/file/d/1HK8IVV-R5g74k1XZ1oVx_IObEVXyvV0K/view?usp=sharing" }
    ];

    // Live directory (from the sheet) — replaces the fallback above.
    let membersData = membersDirectory.slice();

    // Shared Apps Script endpoint. Its memberDirectory action returns only
    // member_id, name, and photo from the private directory sheet.
    const MEMBER_API_URL = "https://script.google.com/macros/s/AKfycbzwXj_ai77RjPL-0Vf92U4XqaTF6sGLHvKGaut3fflxCpwdz3Anm7nPDx6s1_eUr9OU3A/exec";
    // Only member ID, name, and photo are public. Private sheet fields are
    // intentionally ignored even if a backend response contains them.

    const memberGrid = document.getElementById('member-grid');

    // Builds one public card. Never render phone, email, family, NID,
    // nominee, or address in the public directory.
    function renderMemberCard(member, index) {
      const card = document.createElement('div');
      card.className = 'member-card';
      card.dataset.memberId = member.member_id;
      card.style.animationDelay = `${index * 0.05}s`;
      const photoUrl = safeImgSrc(getDirectDriveLink(member.photo));
      const imgContent = photoUrl ? `<img src="${photoUrl}" alt="${escapeHtml(member.name)}">` : `<i class="fa-solid fa-user"></i>`;

card.innerHTML = `
        <div class="member-img-box">${imgContent}</div>
        <div class="member-name">${escapeHtml(member.name)}</div>
        <div class="member-id-wrap"><span class="member_id">ID: ${escapeHtml(member.member_id)}</span></div>
      `;
      memberGrid.appendChild(card);

      // If a member's Drive photo 404s (file not shared "Anyone with the link"),
      // swap the broken image for the styled user icon instead.
      const cardImg = card.querySelector('.member-img-box img');
      if (cardImg) {
        cardImg.onerror = function () {
          if (!this.nextElementSibling || this.nextElementSibling.className !== 'fa-solid fa-user') {
            const icon = document.createElement('i');
            icon.className = 'fa-solid fa-user';
            this.replaceWith(icon);
          }
        };
      }
    }

    // Always render the public directory — photos + names + IDs only.
    function renderMembers(list) {
      memberGrid.innerHTML = "";
      list.forEach((member, index) => renderMemberCard(member, index));
    }

    // POSTs to the Apps Script endpoint. Uses text/plain so the request
    // stays a "simple" CORS request (no preflight).
    async function postAction(payload) {
      const res = await fetch(MEMBER_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Server error (' + res.status + ')');
      return await res.json();
    }

    // Manual-constant sync: member DIRECTORY count comes from membersData (live);
    // monthly ৳1,500 target + 2026–2030 duration are POLICY constants (not in the
    // sheet) — marked as MANUAL POLICY CONSTANT in Index.html; update by hand.
    function syncMemberCounts() {
      const n = membersData.length;
      const stat = document.getElementById('memberCountStat');
      if (stat) stat.textContent = String(n);
      const bnDigits = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
      const bn = String(n).replace(/\d/g, d => bnDigits[Number(d)]);
      const badge = document.getElementById('memberCountBadge');
      if (badge) badge.textContent = 'সদস্য সংখ্যা - ' + bn + ' জন';
    }

    // Kick off: everyone sees the public directory (photos + names + IDs) immediately
    // from the local fallback, then the live directory replaces it as soon as
    // the API answers. The fallback carries NO pass and NO PII.
    renderMembers(membersData);
    syncMemberCounts();

    // Fetches the live public directory (member id + name + photo only).
    async function loadLiveDirectory() {
      try {
        const res = await fetch(MEMBER_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'memberDirectory' })
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!data || !data.ok || !Array.isArray(data.members) || !data.members.length) return;

        // Defense in depth: accept only directory-safe fields. Phone, email,
        // NID, nominee, parent names, and address never enter the card data.
        const list = data.members
          .filter(m => m && m.member_id && m.name)
          .map(m => ({
            member_id: String(m.member_id),
            name: String(m.name),
            photo: m.photo || ''
          }));
        if (!list.length) return;

        membersData = list;
        renderMembers(membersData);
        syncMemberCounts();
      } catch (err) {
        // Offline / blocked — the sanitized fallback stays on screen.
      }
    }

    loadLiveDirectory();

// Reveal on scroll for rule boxes (IntersectionObserver)
(function initRuleReveal() {
  const targets = document.querySelectorAll('.rule-box');
  if (!('IntersectionObserver' in window) || targets.length === 0) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('rule-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  targets.forEach((t) => obs.observe(t));
})();

// ============================================================
    // 3. ACCOUNTS DASHBOARD — LIVE DATA FROM GOOGLE SHEETS
    // ============================================================
    (function initAccounts() {
      // Only proceed if the accounts page element exists
      if (!document.getElementById('page-accounts')) return;

      const MONTHLY_CONTRIBUTION_BDT = 1500;
      // Set this after deploying backend/apps-script/Code.gs as a Web App.
      // Do not add a secret token here: browser code is public by design.
      const SCRIPT_API_URL = "https://script.google.com/macros/s/AKfycbzwXj_ai77RjPL-0Vf92U4XqaTF6sGLHvKGaut3fflxCpwdz3Anm7nPDx6s1_eUr9OU3A/exec";
      // Bump the key when the reporting workbook or row contract changes so
      // an old dashboard snapshot can never mask the new sheet on boot.
      // Start a new cache namespace after removing direct public Sheet reads.
      // Old snapshots are intentionally ignored by the secured dashboard.
      const CACHE_KEY = "unionAccountsCache_secure_v2";
      const CACHE_MAX_AGE = 30 * 1000; // 30 seconds — keeps data live; cache only as offline fallback

      // Chart.js instances
      let currentStatusChartInstance = null;
      let investmentChartInstance = null;
      let profitChartInstance = null;
      let investmentPortfolioChartInstance = null;
      let unpaidBalanceChartInstance = null;
      let advanceChartInstance = null;
      let paidTickerTimer = null;
      let paidToastTimer = null;
      let paidToastHideTimer = null;
      // Auto-sync timers
      let autoSyncTimer = null;
      const AUTO_SYNC_INTERVAL = 30 * 1000; // 30 seconds when visible on Accounts page
      const BACKGROUND_SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes when tab hidden

      // Global state
      let cachedData = null;
      let fetchInFlight = false;
      let lastSuccessAt = 0;
      let hasInitialData = false;
      let lastRenderedFingerprint = "";

      // Active filters
      let ledgerActiveFilter = "all";
      let memberSearchQuery = "";
      let memberStatusFilter = "all";

      // Chart defaults
      if (typeof Chart !== 'undefined') {
        Chart.defaults.color = '#cbd5e1';
        Chart.defaults.borderColor = 'rgba(255,255,255,0.08)';
        Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
      }

      // --- Helper: Format Currency in BDT ---
      function formatCurrency(n) {
        if (n === null || n === undefined || isNaN(n)) return '৳0';
        return '৳' + Math.round(Number(n)).toLocaleString('en-US');
      }

      function parseAmount(v) {
        if (v === null || v === undefined || v === '') return 0;
        if (typeof v === 'number') return isNaN(v) ? 0 : v;
        const cleaned = String(v).replace(/[৳,\s()]/g, '');
        const n = parseFloat(cleaned);
        return isNaN(n) ? 0 : n;
      }

      // --- Local Storage Cache ---
      function readCache() {
        try {
          const raw = localStorage.getItem(CACHE_KEY);
          if (!raw) return null;
          const entry = JSON.parse(raw);
          if (!entry || !entry.data || !entry.savedAt) return null;
          if (Date.now() - entry.savedAt > CACHE_MAX_AGE) return null;
          return entry;
        } catch (err) { return null; }
      }

      function writeCache(data) {
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
        } catch (e) { /* ignore storage errors */ }
      }

      function dataFingerprint(data) {
        try { return JSON.stringify(data); } catch (e) { return ''; }
      }

      function updateFreshness(mode, ts) {
        const el = document.getElementById('acc-fresh-text');
        const dot = document.getElementById('acc-fresh-dot');
        if (!el) return;
        const time = new Date(ts || Date.now()).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
        if (mode === 'live') {
          el.textContent = 'Live · synced ' + time;
          if (dot) dot.className = 'fresh-dot live';
        } else if (mode === 'cached') {
          el.textContent = 'Cached · showing data from ' + time;
          if (dot) dot.className = 'fresh-dot cached';
        } else {
          el.textContent = cachedData ? 'Offline · showing last saved records' : 'Live sync unavailable';
          if (dot) dot.className = 'fresh-dot stale';
        }
      }

      function markAllChartsLoaded() {
        document.querySelectorAll('.chart-box').forEach(b => b.classList.add('is-loaded'));
      }

      // --- Animated Counting for Numbers ---
      function animateValue(el, target, duration) {
        if (!el) return;
        if (!duration || duration <= 0) { el.innerText = formatCurrency(target); return; }
        const startTime = performance.now();
        function step(now) {
          const p = Math.min((now - startTime) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
          el.innerText = formatCurrency(target * eased);
          if (p < 1) requestAnimationFrame(step);
          else el.innerText = formatCurrency(target);
        }
        requestAnimationFrame(step);
      }

      // --- Apps Script JSON converter (handles both GVIZ-like and array-of-objects responses) ---
      function toGvizTable(value) {
        if (!value) return null;
        if (Array.isArray(value.cols) && Array.isArray(value.rows)) return value;
        if (!Array.isArray(value) || value.length === 0) return null;
        const headers = [];
        const seen = new Set();
        value.forEach(function (row) {
          Object.keys(row).forEach(function (k) {
            if (!seen.has(k)) { seen.add(k); headers.push(k); }
          });
        });
        const gvizRows = value.map(function (obj) {
          return headers.map(function (h) {
            const v = obj[h];
            return v !== undefined && v !== null ? v : '';
          });
        });
        return { cols: headers.map(function (h) { return { label: h, id: h }; }), rows: gvizRows };
      }

      async function fetchFromAppsScript(tabNames) {
        if (!/^https:\/\/script\.google\.com\/macros\/s\/AKfycb/i.test(SCRIPT_API_URL)) {
          throw new Error('Secure accounting API is not configured. Deploy Code.gs and set SCRIPT_API_URL.');
        }
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        try {
          const url = SCRIPT_API_URL + (SCRIPT_API_URL.includes('?') ? '&' : '?') + '_t=' + Date.now();
          // Simple GET with no custom Content-Type header avoids CORS preflight on Apps Script
          const res = await fetch(url, { method: 'GET', cache: 'no-store', signal: controller.signal });
          if (!res.ok) throw new Error('Server error (' + res.status + ')');
          const sheetJson = await res.json();
          if (sheetJson && sheetJson.ok === false) {
            throw new Error(sheetJson.error || 'Sheet API returned an error');
          }
          const raw = { publicSummary: sheetJson.publicSummary || null };
          tabNames.forEach(function (name) {
            raw[name] = toGvizTable(sheetJson[name]);
          });
          return raw;
        } finally {
          clearTimeout(timeoutId);
        }
      }

      // --- Fetch all live tabs used by the Accounts dashboard ---
      async function fetchDashboardData() {
        if (fetchInFlight) return;
        fetchInFlight = true;
        const banner = document.getElementById('acc-status-banner');
        const refreshButtons = [
          document.getElementById('acc-quick-refresh-btn')
        ].filter(Boolean);
        refreshButtons.forEach(btn => {
          btn.classList.add('opacity-70', 'pointer-events-none');
          btn.disabled = true;
          const icon = btn.querySelector('i');
          if (icon) icon.classList.add('fa-spin');
        });
        try {
          if (banner) banner.style.display = 'none';
          const previousData = cachedData;
          const hadPreviousSnapshot = hasInitialData && !!previousData;
          const tabNames = ['Summary', 'Investment', 'NetProfit', 'CashLedger'];

          // Secure path: the Apps Script endpoint returns only approved tabs
          // and columns from the private source workbook.
          let raw = await fetchFromAppsScript(tabNames);
          const loadedCount = tabNames.filter(name => !!raw[name]).length;
          if (loadedCount === 0) {
            throw new Error('The secure Apps Script endpoint returned no approved tabs.');
          }

          const missingTabs = tabNames.filter(name => !raw[name]);
          if (missingTabs.length) {
            console.warn('Some sheet tabs could not load; rendering available tabs:', missingTabs.join(', '));
          }

          const normalized = normalizeSheetData(raw);
          if (!Object.keys(normalized.summary.targets || {}).length) {
            throw new Error('Live sheet returned no recognizable account records.');
          }
          cachedData = normalized;
          writeCache(normalized);
          lastSuccessAt = Date.now();
          updateFreshness('live');
          const fingerprint = dataFingerprint(normalized);
          if (!hasInitialData || fingerprint !== lastRenderedFingerprint) {
            hasInitialData = true;
            lastRenderedFingerprint = fingerprint;
            renderDashboard(normalized, false);
            if (hadPreviousSnapshot) notifyNewlyPaid(previousData, normalized);
          }
        } catch (error) {
          console.error('Dashboard data sync error:', error);
          updateFreshness('error');
          if (banner) {
            banner.style.display = 'flex';
            const message = document.getElementById('acc-status-msg');
            if (message) {
              message.textContent = error && /Secure accounting API is not configured/.test(error.message || '')
                ? 'Secure accounting API is not configured yet. Deploy Code.gs and add its /exec URL to main.js.'
                : cachedData
                  ? 'Live sync failed. Showing saved records; retry when the connection is restored.'
                  : 'Could not load the secure accounting API. Check the deployment URL and permissions, then retry.';
            }
          }
        } finally {
          fetchInFlight = false;
          markAllChartsLoaded();
          refreshButtons.forEach(btn => {
            btn.classList.remove('opacity-70', 'pointer-events-none');
            btn.disabled = false;
            const icon = btn.querySelector('i');
            if (icon) icon.classList.remove('fa-spin');
          });
        }
      }
      // --- Data normalizer (layout-aware for the supplied workbook) ---
      // The workbook contains presentation rows above some tables (Summary,
      // Investment, NetProfit and CashLedger). Parsing by the actual table
      // headers keeps the dashboard correct when those sheets are reformatted.
      function normalizeLabel(value) {
        return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
      }

      function rowsFor(raw, tabName) {
        return raw[tabName] && Array.isArray(raw[tabName].rows) ? raw[tabName].rows : [];
      }

      function isNumericCell(value) {
        if (typeof value === 'number') return Number.isFinite(value);
        const text = String(value === null || value === undefined ? '' : value).trim();
        return /^[-+]?\(?\s*৳?\s*[\d,]+(?:\.\d+)?\s*\)?%?$/.test(text);
      }

      function readMetric(rows, matcher) {
        for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
          const row = rows[rowIndex] || [];
          for (let columnIndex = 0; columnIndex < row.length; columnIndex += 1) {
            if (!matcher.test(String(row[columnIndex] || '').trim())) continue;
            const below = rows[rowIndex + 1] && rows[rowIndex + 1][columnIndex];
            const right = row[columnIndex + 1];
            if (isNumericCell(below)) return parseAmount(below);
            if (isNumericCell(right)) return parseAmount(right);
          }
        }
        return null;
      }

      function findHeaderRow(rows, matcher) {
        return rows.findIndex(row => matcher(row || []));
      }

      function textValue(value) {
        return String(value === null || value === undefined ? '' : value).trim();
      }

      function normalizeSheetData(raw) {
        const out = {
          summary: { targets: {} },
          publicSummary: raw.publicSummary || {},
          currentStatus: [],
          advances: [],
          memberStatus: [],
          investment: [],
          netProfit: [],
          cashLedger: [],
          payments: []
        };

        const sRows = rowsFor(raw, 'Summary');
        const summaryMetrics = {
          totalAmount: readMetric(sRows, /total fund equity/i) ?? readMetric(sRows, /member equity/i) ?? 0,
          remainingCash: readMetric(sRows, /liquid cash(?: or bank)?/i) ?? 0,
          activeInvestment: readMetric(sRows, /active investment/i) ?? 0,
          profit: readMetric(sRows, /net realized profit/i) ?? 0,
          monthlyDeposit: readMetric(sRows, /current total|monthly deposit/i) ?? 0,
          advance: 0
        };
        out.summary.targets = summaryMetrics;
        out.summary.fundEquity = summaryMetrics.totalAmount;
        out.summary.liquidCash = summaryMetrics.remainingCash;
        out.summary.activeCapital = summaryMetrics.activeInvestment;
        out.summary.realizedProfit = summaryMetrics.profit;
        out.summary.portfolioRoi = '—';
        out.summary.projectedReturn = 0;
        out.summary.contributedCapital = 0;
        out.summary.clearedCount = 0;
        out.summary.dueCount = 0;
        out.summary.totalMembers = 0;
        out.summary.avgEquity = 0;
        out.summary.publicSummary = out.publicSummary;

        const invRows = rowsFor(raw, 'Investment');
        const invHeaderIndex = findHeaderRow(invRows, row =>
          normalizeLabel(row[0]) === 'investmentdate' && normalizeLabel(row[3]) === 'investmentdescription'
        );
        const invDataRows = invHeaderIndex >= 0 ? invRows.slice(invHeaderIndex + 1) : invRows;
        out.investment = invDataRows.map(r => ({
          startDate: textValue(r[0]),
          endDate: textValue(r[1]),
          days: parseAmount(r[2]),
          desc: textValue(r[3]),
          principal: parseAmount(r[4]),
          dailyProfit: parseAmount(r[5]),
          realizedProfit: parseAmount(r[6]),
          status: textValue(r[7]),
          projectedProfit: parseAmount(r[8]),
          totalProfit: parseAmount(r[9]),
          roi: textValue(r[10])
        })).filter(v => v.desc && v.principal > 0 && !/ventures|investmentdescription/i.test(v.desc));

        const ledgerRows = rowsFor(raw, 'CashLedger');
        const ledgerHeaderIndex = findHeaderRow(ledgerRows, row =>
          normalizeLabel(row[1]).includes('transactionreference')
        );
        const ledgerDataRows = ledgerHeaderIndex >= 0 ? ledgerRows.slice(ledgerHeaderIndex + 1) : [];
        out.cashLedger = ledgerDataRows.map(r => ({
          date: textValue(r[0]),
          desc: textValue(r[1]),
          category: textValue(r[2]) || 'General',
          inflow: r[3] && r[3] !== '-' ? parseAmount(r[3]) : 0,
          outflow: r[4] && r[4] !== '-' ? parseAmount(r[4]) : 0,
          net: r[5] || '',
          balance: parseAmount(r[6])
        })).filter(row => row.date && row.desc);

        const npRows = rowsFor(raw, 'NetProfit');
        const npHeaderIndex = findHeaderRow(npRows, row =>
          (normalizeLabel(row[0]) === 'closingdate' || normalizeLabel(row[1]).includes('investmentdescription')) &&
          normalizeLabel(row[4]).includes('expensedescription')
        );
        const npDataRows = npHeaderIndex >= 0 ? npRows.slice(npHeaderIndex + 1) : [];
        out.netProfit = [];
        npDataRows.forEach(r => {
          if (r[0] && r[1] && isNumericCell(r[2])) {
            out.netProfit.push({ date: r[0], desc: textValue(r[1]), profit: parseAmount(r[2]), isExpense: false });
          }
          if (r[4] && isNumericCell(r[5])) {
            out.netProfit.push({ date: r[6] || '', desc: textValue(r[4]), profit: -parseAmount(r[5]), isExpense: true });
          }
        });

        const sumField = (items, field) => (items || []).reduce((sum, item) => sum + (Number(item[field]) || 0), 0);
        const publicMembers = out.publicSummary.members || {};
        const publicCollection = out.publicSummary.collection || {};
        const publicAdvances = out.publicSummary.advances || {};
        out.summary.monthlyContribution = MONTHLY_CONTRIBUTION_BDT;
        out.summary.targets.advance = Number(publicAdvances.totalAmount) || 0;
        out.summary.contributedCapital = Number(publicMembers.totalContributedCapital) || 0;
        out.summary.clearedCount = Number(publicMembers.cleared) || 0;
        out.summary.dueCount = Number(publicMembers.withBalance) || 0;
        out.summary.totalMembers = Number(publicMembers.total) || 0;
        out.summary.avgEquity = Number(publicMembers.averageEquity) || 0;
        out.summary.collection = publicCollection;
        out.summary.memberTotals = publicMembers;
        const runningInvestments = out.investment.filter(item => /running|active/i.test(String(item.status)));
        out.summary.projectedReturn = sumField(runningInvestments, 'projectedProfit');
        const runningCapital = sumField(runningInvestments, 'principal');
        out.summary.portfolioRoi = runningCapital ? ((out.summary.projectedReturn / runningCapital) * 100).toFixed(1) + '%' : '—';
        if (!out.summary.targets.profit) out.summary.targets.profit = sumField(out.netProfit, 'profit');

        return out;
      }


      // --- Main Render Function ---

      // ============================================================
      // 1. SUMMARY & AUDIT PILLARS POPULATION
      // ============================================================

      // ============================================================
      // 2. NOVEMBER 2026 COLLECTION HUB
      // ============================================================

      // ============================================================
      // 3. CHART 1: INVESTMENT ALLOCATION DOUGHNUT
      // ============================================================
      let invCenterTotal = 0;
      const invCenterPlugin = {
        id: 'invCenterTextPlugin',
        afterDraw(chart) {
          const meta = chart.getDatasetMeta(0);
          const arc = meta && meta.data && meta.data[0];
          if (!arc || typeof arc.x !== 'number' || typeof arc.y !== 'number') return;
          const hole = Math.max((arc.innerRadius || 0) * 2, 0);
          if (!hole) return;
          const ctx = chart.ctx;
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const labelSize = Math.max(9, Math.min(11, hole * 0.10));
          ctx.fillStyle = '#94a3b8';
          ctx.font = '700 ' + labelSize + 'px Inter, sans-serif';
          ctx.fillText('TOTAL RUNNING', arc.x, arc.y - hole * 0.12);
          const valSize = Math.max(12, Math.min(22, hole * 0.17));
          ctx.fillStyle = '#B7FF72';
          ctx.shadowColor = 'rgba(183,255,114,0.55)';
          ctx.shadowBlur = 12;
          ctx.font = '800 ' + valSize + 'px Inter, sans-serif';
          ctx.fillText(formatCurrency(invCenterTotal), arc.x, arc.y + hole * 0.13);
          ctx.restore();
        }
      };


      // ============================================================
      // 7. CASH LEDGER
      // ============================================================
      function renderCashLedger(ledger) {
        const tbody = document.getElementById('cashLedgerBody');
        if (!tbody) return;

        document.querySelectorAll('.ledger-filter-btn').forEach(btn => {
          const filterVal = btn.dataset.filter || 'all';
          btn.classList.toggle('active', filterVal === ledgerActiveFilter);
          btn.onclick = () => {
            ledgerActiveFilter = filterVal;
            document.querySelectorAll('.ledger-filter-btn').forEach(b => {
              b.classList.toggle('active', (b.dataset.filter || 'all') === ledgerActiveFilter);
            });
            drawLedger();
          };
        });

        function drawLedger() {
          tbody.innerHTML = '';
          const list = (ledger || []).filter(item => {
            if (ledgerActiveFilter === 'inflow') return Number(item.inflow) > 0;
            if (ledgerActiveFilter === 'outflow') return Number(item.outflow) > 0;
            return true;
          });

          if (!list.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="acc-table-empty">No cash ledger transactions matching "' + escapeHtml(ledgerActiveFilter) + '".</td></tr>';
            return;
          }

          list.forEach(row => {
            const tr = document.createElement('tr');
            const isInflow = Number(row.inflow) > 0;
            const isOutflow = Number(row.outflow) > 0;

            tr.innerHTML =
              '<td class="acc-cash-date">' + escapeHtml(row.date || '—') + '</td>' +
              '<td class="acc-cash-desc">' + escapeHtml(row.desc || '—') + '</td>' +
              '<td><span class="acc-cash-cat">' + escapeHtml(row.category || 'General') + '</span></td>' +
              '<td class="acc-table-number acc-cash-inflow">' + (isInflow ? '+' + formatCurrency(row.inflow) : '—') + '</td>' +
              '<td class="acc-table-number acc-cash-outflow">' + (isOutflow ? '−' + formatCurrency(row.outflow) : '—') + '</td>' +
              '<td class="acc-table-number acc-cash-balance">' + formatCurrency(row.balance) + '</td>';
            tbody.appendChild(tr);
          });
        }

        drawLedger();
      }

      // ============================================================
      // 8. EVENT LISTENERS & RESIZE MANAGEMENT
      // ============================================================
      const quickRefresh = document.getElementById('acc-quick-refresh-btn');
      if (quickRefresh) {
        quickRefresh.addEventListener('click', () => {
          try { localStorage.removeItem(CACHE_KEY); } catch (e) {}
          fetchDashboardData();
        });
      }

      const retryBtn = document.getElementById('acc-retry-btn');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => {
          try { localStorage.removeItem(CACHE_KEY); } catch (e) {}
          fetchDashboardData();
        });
      }

      const paidToastClose = document.getElementById('acc-paid-toast-close');
      if (paidToastClose) paidToastClose.addEventListener('click', hidePaidToast);

      window.refreshAccountsCharts = function() {
        const page = document.getElementById('page-accounts');
        if (page && page.classList.contains('active') && cachedData) {
          renderDashboard(cachedData, true);
        }
      };
      // Expose live fetch so page switching and manual refresh can pull fresh sheet data
      window.fetchAccountsDashboard = fetchDashboardData;

      // Auto-fetch live sheet data when the accounts page is already active
      // (covers direct navigation / first visit to the Accounts dashboard)
      if (document.getElementById('page-accounts')?.classList.contains('active')) {
        setTimeout(() => fetchDashboardData(), 100);
      }

      window.addEventListener('resize', () => {
        const page = document.getElementById('page-accounts');
        if (page && page.classList.contains('active') && cachedData) {
          if (currentStatusChartInstance) {
            setCurrentStatusChartHeight(currentStatusChartInstance.data.labels.length);
            currentStatusChartInstance.resize();
          }
          if (advanceChartInstance) {
            setAdvanceChartHeight(advanceChartInstance.data.labels.length);
            advanceChartInstance.resize();
          }
          if (investmentChartInstance) investmentChartInstance.resize();
          if (profitChartInstance) profitChartInstance.resize();
          if (investmentPortfolioChartInstance) investmentPortfolioChartInstance.resize();
          if (unpaidBalanceChartInstance) unpaidBalanceChartInstance.resize();
        }
      });

      // Sheet-synced dashboard renderers. The KPI markup and styles remain intact.
      function parseSheetDate(value) {
        if (!value) return null;
        const source = String(value).trim();
        // Apps Script fallback can return the spreadsheet serial instead of
        // GVIZ's formatted date string. Excel/Sheets serial day zero is
        // 1899-12-30 for the range used by this workbook.
        if (/^\d+(?:\.\d+)?$/.test(source)) {
          const serial = Number(source);
          if (serial > 20000 && serial < 80000) {
            return new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
          }
        }
        let parts = source.match(/^Date\((\d{4}),\s*(\d{1,2}),\s*(\d{1,2})/i);
        if (parts) return new Date(Number(parts[1]), Number(parts[2]), Number(parts[3]));
        parts = source.match(/^(\d{1,2})[-\s]([A-Za-z]{3,})[-\s,]+(\d{4})$/);
        if (parts) {
          const month = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(parts[2].slice(0, 3).toLowerCase());
          if (month >= 0) return new Date(Number(parts[3]), month, Number(parts[1]));
        }
        parts = source.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (parts) return new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
        const parsed = new Date(source);
        return isNaN(parsed.getTime()) ? null : parsed;
      }

      function displayPercent(value) {
        if (value === null || value === undefined || value === '') return '—';
        const text = String(value).trim();
        if (text.endsWith('%')) return text;
        const number = Number(text);
        if (!Number.isFinite(number)) return '—';
        return (Math.abs(number) <= 1 ? number * 100 : number).toFixed(1) + '%';
      }

      function getCurrentPaymentBucket(item, contribution) {
        const status = String(item && item.status || '').trim().toLowerCase();
        const amount = Number(item && item.amount) || 0;
        if (/partial/.test(status)) return 'Partial';
        if ((/\b(paid|cleared|complete|completed)\b/.test(status) && !/unpaid|not\s+paid/.test(status)) || amount >= contribution) return 'Paid';
        if (amount > 0) return 'Partial';
        return 'Pending';
      }

      function getCurrentCycleKey(records) {
        const record = (records || []).find(item => item.month || item.year);
        return record ? [record.month, record.year].filter(Boolean).map(value => String(value).trim().toLowerCase()).join(' ') : '';
      }

      function notifyNewlyPaid(previous, current) {
        const page = document.getElementById('page-accounts');
        if (!page || !page.classList.contains('active') || document.visibilityState === 'hidden') return;
        const oldRecords = previous.currentStatus || [];
        const newRecords = current.currentStatus || [];
        const oldCycle = getCurrentCycleKey(oldRecords);
        const newCycle = getCurrentCycleKey(newRecords);
        if (oldCycle && newCycle && oldCycle !== newCycle) return;

        const oldContribution = Number(previous.summary && previous.summary.monthlyContribution) || MONTHLY_CONTRIBUTION_BDT;
        const contribution = Number(current.summary && current.summary.monthlyContribution) || MONTHLY_CONTRIBUTION_BDT;
        const oldByMember = new Map(oldRecords.map(item => [String(item.id || item.name).trim().toLowerCase(), item]));
        const newlyPaid = newRecords.filter(item => {
          const key = String(item.id || item.name).trim().toLowerCase();
          const before = oldByMember.get(key);
          return (!before || getCurrentPaymentBucket(before, oldContribution) !== 'Paid') && getCurrentPaymentBucket(item, contribution) === 'Paid';
        });
        if (!newlyPaid.length) return;

        const total = newlyPaid.reduce((sum, item) => sum + (Number(item.amount) || contribution), 0);
        const names = newlyPaid.slice(0, 3).map(item => item.name);
        const cycleRecord = newRecords.find(item => item.month);
        const cycleLabel = (cycleRecord && [cycleRecord.month, cycleRecord.year].filter(Boolean).join(' ')) || 'the current cycle';
        const message = newlyPaid.length === 1
          ? names[0] + ' paid for ' + cycleLabel + ' · ' + formatCurrency(total)
          : names.join(', ') + (newlyPaid.length > names.length ? ' +' + (newlyPaid.length - names.length) + ' more' : '') + ' paid for ' + cycleLabel + ' · ' + formatCurrency(total) + ' total';
        showPaidToast(message);
      }

      function showPaidToast(message) {
        const toast = document.getElementById('acc-paid-toast');
        const text = document.getElementById('acc-paid-toast-text');
        if (!toast || !text) return;
        if (paidToastTimer) clearTimeout(paidToastTimer);
        if (paidToastHideTimer) clearTimeout(paidToastHideTimer);
        text.textContent = message;
        toast.hidden = false;
        requestAnimationFrame(() => toast.classList.add('is-visible'));
        paidToastTimer = setTimeout(hidePaidToast, 6000);
      }

      function hidePaidToast() {
        const toast = document.getElementById('acc-paid-toast');
        if (!toast) return;
        if (paidToastTimer) clearTimeout(paidToastTimer);
        paidToastTimer = null;
        if (paidToastHideTimer) clearTimeout(paidToastHideTimer);
        toast.classList.remove('is-visible');
        paidToastHideTimer = setTimeout(() => {
          toast.hidden = true;
          paidToastHideTimer = null;
        }, 220);
      }

      function setCurrentStatusChartHeight(memberCount) {
        const canvas = document.getElementById('currentStatusChart');
        const box = canvas && canvas.closest('.chart-box');
        const compact = window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
        if (box) {
          const rowHeight = compact ? 18 : 30;
          const baseHeight = compact ? 70 : 94;
          const minHeight = compact ? 180 : 250;
          const maxHeight = compact ? 300 : 460;
          box.style.height = Math.max(minHeight, Math.min(maxHeight, memberCount * rowHeight + baseHeight)) + 'px';
        }
        return compact;
      }

      function setAdvanceChartHeight(memberCount) {
        const canvas = document.getElementById('advanceChart');
        const box = canvas && canvas.closest('.chart-box');
        const compact = window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
        if (box) {
          const height = compact
            ? Math.max(350, Math.min(410, memberCount * 10 + 250))
            : Math.max(350, Math.min(480, memberCount * 14 + 180));
          box.style.height = height + 'px';
        }
        return compact;
      }

      function showAccountChartEmpty(canvas, message) {
        if (!canvas) return;
        canvas.style.display = 'none';
        const box = canvas.closest('.chart-box');
        if (!box) return;
        let note = box.querySelector('.chart-empty');
        if (!note) {
          note = document.createElement('p');
          note.className = 'chart-empty';
          box.appendChild(note);
        }
        note.textContent = message;
      }

      function prepareAccountChart(canvas) {
        if (!canvas) return;
        canvas.style.display = '';
        const box = canvas.closest('.chart-box');
        const note = box && box.querySelector('.chart-empty');
        if (note) note.remove();
      }

      function renderDashboard(data, instant) {
        if (!data) return;

        populateSummary(data.summary, instant, data.memberStatus);
        renderCurrentStatusChart(data.currentStatus, data.summary, instant);
        renderAdvanceChart(data.advances, instant, data.summary);
        renderInvestmentChart(data.investment, instant);
        renderProfitChart(data.netProfit || [], data.investment, instant);
        renderInvestmentPortfolioChart(data.investment || [], instant);
        populateInvestmentDetailsTable(data.investment || []);
        renderUnpaidBalanceChart(data.memberStatus, instant, data.summary);
        populateMemberStatusTable(data.memberStatus);
        renderCashLedger(data.cashLedger || []);
        markAllChartsLoaded();
      }

      function populateSummary(summary, instant, memberStatus) {
        if (!summary || !summary.targets) return;
        ['totalAmount', 'monthlyDeposit', 'advance', 'profit', 'activeInvestment', 'remainingCash'].forEach(id => {
          const element = document.getElementById(id);
          if (!element) return;
          const value = Number(summary.targets[id]) || 0;
          if (instant) element.textContent = formatCurrency(value);
          else animateValue(element, value, 850);
        });
        const collection = summary.collection || {};
        const paid = Number(collection.paidInstallments) || 0;
        const expected = Number(collection.expectedInstallments) || 0;
        const percentage = expected ? Math.min(100, Math.round(paid / expected * 100)) : 0;
        const text = document.getElementById('acc-collect-text');
        const fill = document.getElementById('acc-collect-fill');
        if (text) text.textContent = expected ? percentage + '% · ' + paid.toLocaleString('en-US') + ' of ' + expected.toLocaleString('en-US') + ' installments' : 'No installment data available';
        if (fill) fill.style.width = percentage + '%';

        const memberTotals = summary.memberTotals || {};
        const publicValues = {
          publicMemberCount: Number(summary.totalMembers) || 0,
          publicClearedCount: Number(summary.clearedCount) || 0,
          publicDueCount: Number(summary.dueCount) || 0,
          publicTotalEquity: Number(memberTotals.totalEquity) || 0,
          publicTotalDue: Number(memberTotals.totalDue) || 0,
          publicAverageEquity: Number(memberTotals.averageEquity) || 0
        };
        Object.keys(publicValues).forEach(id => {
          const element = document.getElementById(id);
          if (element) element.textContent = id === 'publicMemberCount' || id === 'publicClearedCount' || id === 'publicDueCount'
            ? publicValues[id].toLocaleString('en-US')
            : formatCurrency(publicValues[id]);
        });
      }

      function renderCurrentStatusChart(currentStatus, summary, instant) {
        const canvas = document.getElementById('currentStatusChart');
        if (currentStatusChartInstance) { currentStatusChartInstance.destroy(); currentStatusChartInstance = null; }
        if (!canvas) return;
        if (paidTickerTimer) clearInterval(paidTickerTimer);
        const ticker = document.getElementById('paidTickerText');
        const month = currentStatus && currentStatus.find(item => item.month);
        const cycle = month ? [month.month, month.year].filter(Boolean).join(' ') : 'current cycle';
        const contribution = Number(summary && summary.monthlyContribution) || MONTHLY_CONTRIBUTION_BDT;
        const getBucket = item => getCurrentPaymentBucket(item, contribution);
        const paidMembers = (currentStatus || []).filter(item => getBucket(item) === 'Paid');
        const collection = (summary && summary.collection) || {};
        if (ticker) {
          if (!currentStatus || !currentStatus.length) {
            const paid = Number(collection.paidInstallments) || 0;
            const expected = Number(collection.expectedInstallments) || 0;
            ticker.textContent = expected ? 'Collection overview · ' + paid.toLocaleString('en-US') + ' of ' + expected.toLocaleString('en-US') + ' installments paid' : 'Collection overview is not available';
          } else if (!paidMembers.length) ticker.textContent = 'No completed payments recorded for ' + cycle + ' yet';
          else {
            let index = 0;
            const tick = () => {
              if (document.visibilityState === 'hidden') return;
              const item = paidMembers[index++ % paidMembers.length];
              const amount = Number(item.amount) || (getBucket(item) === 'Paid' ? contribution : 0);
              ticker.textContent = '✓ ' + item.name + ' · ' + cycle + ' · ' + formatCurrency(amount);
              ticker.classList.remove('paid-pop');
              void ticker.offsetWidth;
              ticker.classList.add('paid-pop');
            };
            tick();
            if (paidMembers.length > 1) paidTickerTimer = setInterval(tick, 3200);
          }
        }
        if (!currentStatus || !currentStatus.length) {
          const paid = Number(collection.paidInstallments) || 0;
          const expected = Number(collection.expectedInstallments) || 0;
          const outstanding = Math.max(0, expected - paid);
          if (!expected) {
            showAccountChartEmpty(canvas, 'No public collection summary is available.');
            return;
          }
          if (typeof Chart === 'undefined') {
            showAccountChartEmpty(canvas, 'Chart library is unavailable. Reload the page to try again.');
            return;
          }
          prepareAccountChart(canvas);
          currentStatusChartInstance = new Chart(canvas.getContext('2d'), {
            type: 'doughnut',
            data: {
              labels: ['Paid installments', 'Outstanding installments'],
              datasets: [{ data: [paid, outstanding], backgroundColor: ['#18b78d', '#fb7185'], borderColor: '#111827', borderWidth: 4 }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              cutout: '68%',
              animation: { duration: instant ? 0 : 700, easing: 'easeOutQuart' },
              plugins: {
                legend: { position: 'bottom', labels: { color: '#cbd5e1', padding: 16, usePointStyle: true } },
                tooltip: { callbacks: { label: context => ' ' + context.label + ': ' + Number(context.raw || 0).toLocaleString('en-US') } }
              }
            }
          });
          return;
        }
        if (!currentStatus || !currentStatus.length) {
          showAccountChartEmpty(canvas, 'No current payment status is available in the sheet.');
          return;
        }
        if (typeof Chart === 'undefined') {
          showAccountChartEmpty(canvas, 'Chart library is unavailable. Reload the page to try again.');
          return;
        }
        prepareAccountChart(canvas);
        const records = currentStatus.map(item => {
          const status = getBucket(item);
          const isPaid = status === 'Paid';
          return {
            item,
            status,
            amountPaid: isPaid ? Math.min(contribution, Math.max(0, Number(item.amount) || contribution)) : null
          };
        }).sort((a, b) => {
          if (a.status === 'Paid' && b.status !== 'Paid') return -1;
          if (b.status === 'Paid' && a.status !== 'Paid') return 1;
          return (Number(b.amountPaid) || 0) - (Number(a.amountPaid) || 0) || a.item.name.localeCompare(b.item.name);
        });
        const compact = setCurrentStatusChartHeight(records.length);
        currentStatusChartInstance = new Chart(canvas.getContext('2d'), {
          type: 'bar',
          data: {
            labels: records.map(record => record.item.name),
            datasets: [{
              label: 'Paid contribution',
              data: records.map(record => record.amountPaid),
              backgroundColor: 'rgba(0, 0, 0, 0)',
              borderColor: context => {
                const record = records[context.dataIndex];
                if (!record || record.status !== 'Paid') return 'rgba(0, 0, 0, 0)';
                const area = context.chart.chartArea;
                if (!area) return '#34d399';
                const gradient = context.chart.ctx.createLinearGradient(area.left, 0, area.right, 0);
                gradient.addColorStop(0, '#34d399');
                gradient.addColorStop(0.55, '#b7ff72');
                gradient.addColorStop(1, '#22d3ee');
                return gradient;
              },
              borderWidth: compact ? 2 : 2.5,
              borderRadius: 5,
              borderSkipped: false,
              maxBarThickness: compact ? 12 : 18
            }]
          },
          options: {
            indexAxis: 'y', responsive: true, maintainAspectRatio: false,
            animation: { duration: instant ? 0 : 700, easing: 'easeOutQuart' },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: context => records[context[0].dataIndex].item.name + ' · Paid',
                  label: context => ' Contribution: ' + formatCurrency(context.raw)
                }
              }
            },
            scales: {
              x: { beginAtZero: true, max: contribution, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { maxTicksLimit: compact ? 4 : 6, color: '#94a3b8', font: { size: compact ? 8 : 10 }, callback: value => formatCurrency(value) } },
              y: { grid: { display: false }, ticks: { autoSkip: false, color: '#e2e8f0', font: { size: compact ? 8 : 10, weight: '600' } } }
            }
          }
        });
      }

      function renderAdvanceChart(advances, instant, summary) {
        const canvas = document.getElementById('advanceChart');
        if (advanceChartInstance) { advanceChartInstance.destroy(); advanceChartInstance = null; }
        if (!canvas) return;
        const records = advances || [];
        if (!records.length) {
          const advanceSummary = (summary && summary.publicSummary && summary.publicSummary.advances) || {};
          const total = Number(advanceSummary.totalAmount) || 0;
          const remaining = Number(advanceSummary.remainingQuota) || 0;
          if (!total && !remaining) { showAccountChartEmpty(canvas, 'No public advance summary is available.'); return; }
          if (typeof Chart === 'undefined') { showAccountChartEmpty(canvas, 'Chart library is unavailable. Reload the page to try again.'); return; }
          prepareAccountChart(canvas);
          advanceChartInstance = new Chart(canvas.getContext('2d'), {
            type: 'doughnut',
            data: {
              labels: ['Advance received', 'Remaining quota'],
              datasets: [{ data: [total, remaining], backgroundColor: ['#18b78d', '#f5b942'], borderColor: '#111827', borderWidth: 4 }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              cutout: '68%',
              animation: { duration: instant ? 0 : 700, easing: 'easeOutQuart' },
              plugins: {
                legend: { position: 'bottom', labels: { color: '#cbd5e1', padding: 16, usePointStyle: true } },
                tooltip: { callbacks: { label: context => ' ' + context.label + ': ' + formatCurrency(context.raw) } }
              }
            }
          });
          return;
        }
        if (typeof Chart === 'undefined') { showAccountChartEmpty(canvas, 'Chart library is unavailable. Reload the page to try again.'); return; }
        prepareAccountChart(canvas);
        const compact = setAdvanceChartHeight(records.length);
        const advanceProgress = records.map(item => {
          const firstPaid = Number(item.adv1st) > 0;
          const secondPaid = Number(item.adv2nd) > 0;
          const count = Number(firstPaid) + Number(secondPaid);
          return {
            item,
            count,
            progress: count ? count / 2 : null,
            totalPaid: (Number(item.adv1st) || 0) + (Number(item.adv2nd) || 0)
          };
        });
        advanceChartInstance = new Chart(canvas.getContext('2d'), {
          type: 'bar',
          data: {
            labels: records.map(item => item.name),
            datasets: [{
              label: 'Advance progress',
              data: advanceProgress.map(record => record.progress),
              backgroundColor: context => {
                const area = context.chart.chartArea;
                if (!area) return '#f5b942';
                const gradient = context.chart.ctx.createLinearGradient(0, area.bottom, 0, area.top);
                gradient.addColorStop(0, '#fb7185');
                gradient.addColorStop(0.5, '#f5b942');
                gradient.addColorStop(1, '#18b78d');
                return gradient;
              },
              borderWidth: 0,
              borderRadius: 5,
              maxBarThickness: compact ? 13 : 22,
              categoryPercentage: 0.78,
              barPercentage: 0.82
            }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: instant ? 0 : 700, easing: 'easeOutQuart' },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: context => advanceProgress[context[0].dataIndex].item.name,
                  label: context => {
                    const record = advanceProgress[context.dataIndex];
                    const stage = record.count === 2
                      ? 'Full advance (1st + 2nd)'
                      : Number(record.item.adv1st) > 0 ? '1st advance' : '2nd advance';
                    return ' ' + stage + ' · ' + formatCurrency(record.totalPaid);
                  }
                }
              }
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: {
                  autoSkip: false,
                  minRotation: compact ? 90 : 45,
                  maxRotation: compact ? 90 : 55,
                  color: '#cbd5e1',
                  font: { size: compact ? 8 : 9, weight: '600' },
                  padding: 5
                }
              },
              y: {
                min: 0, max: 1,
                grid: { color: 'rgba(255,255,255,0.06)' },
                ticks: {
                  stepSize: 0.5,
                  autoSkip: false,
                  color: context => {
                    const value = Number(context.tick && context.tick.value);
                    if (value === 0) return '#fb7185';
                    if (value === 0.5) return '#f5b942';
                    return '#34d399';
                  },
                  font: { size: compact ? 8 : 10, weight: '700' },
                  callback: value => {
                    const progress = Number(value);
                    if (progress === 0) return 'No Advance';
                    if (progress === 0.5) return '1st Advance';
                    if (progress === 1) return 'Full Advance';
                    return '';
                  }
                }
              }
            }
          }
        });
      }

      // Auto-pick a pie-slice color from the investment description (keywords).
      // Same description always keeps the same color; unmatched words get a stable
      // fallback color from a palette via a small hash of the description.
      function investmentColorForDesc(desc) {
        const d = String(desc || '').toLowerCase();
        const rules = [
          { keywords: ['bkash', 'bkash'], color: '#ef4444' },          // red
          { keywords: ['vegetable', 'veg', 'shak', 'sabji'], color: '#22c55e' },  // green
          { keywords: ['onion', 'piaz', 'piaj', 'peyaj'], color: '#f87171' },     // reddish
          { keywords: ['korbani', 'qurbani', 'goat', 'goats', 'cow', 'ox'], color: '#a16207' }, // amber/brown
          { keywords: ['fish', 'mach'], color: '#3b82f6' },                     // blue
          { keywords: ['fruit', 'apple', 'mango', 'banana'], color: '#a855f7' }, // purple
          { keywords: ['medicine', 'dawa', 'health', 'hospital'], color: '#6366f1' }, // indigo
          { keywords: ['rice', 'chal', 'atta', 'flour'], color: '#eab308' },    // yellow
          { keywords: ['oil', 'tel'], color: '#f59e0b' },                       // orange
          { keywords: ['milk', 'dairy', 'gai'], color: '#ec4899' },             // pink
          { keywords: ['spice', 'masala', 'salt'], color: '#14b8a6' },          // teal
          { keywords: ['electronics', 'mobile', 'phone'], color: '#0f172a' }    // dark slate
        ];
        for (const rule of rules) {
          if (rule.keywords.some(k => d.includes(k))) return rule.color;
        }
        const fallback = ['#18b78d', '#f5b942', '#60a5fa', '#c084fc', '#fb7185', '#22d3ee', '#a3e635', '#f472b6', '#fbbf24', '#818cf8'];
        let hash = 0;
        for (let i = 0; i < d.length; i++) {
          hash = ((hash << 5) - hash + d.charCodeAt(i)) | 0;
        }
        return fallback[Math.abs(hash) % fallback.length];
      }

      function renderInvestmentChart(ventures, instant) {
        const canvas = document.getElementById('investmentPieChart');
        if (investmentChartInstance) { investmentChartInstance.destroy(); investmentChartInstance = null; }
        if (!canvas) return;
        const running = (ventures || []).filter(item => String(item.status || '').toLowerCase() === 'running' && Number(item.principal) > 0);
        const total = running.reduce((sum, item) => sum + Number(item.principal || 0), 0);
        const projected = running.reduce((sum, item) => sum + Number(item.projectedProfit || 0), 0);
        invCenterTotal = total;
        const center = document.getElementById('invCenterValue');
        const roi = document.getElementById('invRoi');
        if (center) center.textContent = formatCurrency(total);
        if (roi) roi.textContent = total ? 'ROI ' + displayPercent(projected / total) : 'ROI —';
        const overlay = document.querySelector('.inv-center');
        if (overlay) overlay.style.display = 'none';
        if (!running.length) { showAccountChartEmpty(canvas, 'No running investments are listed in the sheet.'); return; }
        if (typeof Chart === 'undefined') { showAccountChartEmpty(canvas, 'Chart library is unavailable. Reload the page to try again.'); return; }
        prepareAccountChart(canvas);
        const pieColors = running.map(item => investmentColorForDesc(item.desc));
        investmentChartInstance = new Chart(canvas.getContext('2d'), {
          type: 'doughnut',
          data: { labels: running.map(item => item.desc + ' · ' + displayPercent(item.roi)), datasets: [{ data: running.map(item => item.principal), backgroundColor: pieColors, borderColor: '#111827', borderWidth: 3, hoverOffset: 7 }] },
          options: {
            responsive: true, maintainAspectRatio: false, cutout: '68%',
            animation: { duration: instant ? 0 : 800, easing: 'easeOutQuart' },
            plugins: {
              legend: { position: 'bottom', labels: { usePointStyle: true, pointStyle: 'circle', padding: 14, color: '#cbd5e1', font: { size: 10, weight: '600' } } },
              tooltip: { callbacks: { label: context => ' ' + context.label + ': ' + formatCurrency(context.raw) } }
            }
          },
          plugins: [invCenterPlugin]
        });
      }

      function renderProfitChart(profitEvents, ventures, instant) {
        const canvas = document.getElementById('profitChart');
        if (profitChartInstance) { profitChartInstance.destroy(); profitChartInstance = null; }
        if (!canvas) return;
        const monthly = {};
        (profitEvents || []).forEach(event => {
          const date = parseSheetDate(event.date);
          if (!date) return;
          const key = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
          if (!monthly[key]) monthly[key] = { year: date.getFullYear(), month: date.getMonth(), amount: 0 };
          monthly[key].amount += Number(event.profit) || 0;
        });
        const periods = Object.keys(monthly).sort();
        if (!periods.length) { showAccountChartEmpty(canvas, 'No dated profit records are available in the sheet.'); return; }
        if (typeof Chart === 'undefined') { showAccountChartEmpty(canvas, 'Chart library is unavailable. Reload the page to try again.'); return; }
        prepareAccountChart(canvas);
        let runningTotal = 0;
        const values = periods.map(key => { runningTotal += monthly[key].amount; return runningTotal; });
        const labels = periods.map(key => new Date(monthly[key].year, monthly[key].month, 1).toLocaleDateString('en', { month: 'short', year: '2-digit' }));
        const context = canvas.getContext('2d');
        const gradient = context.createLinearGradient(0, 0, 0, 260);
        gradient.addColorStop(0, 'rgba(183,255,114,0.35)');
        gradient.addColorStop(1, 'rgba(183,255,114,0.02)');
        profitChartInstance = new Chart(context, {
          type: 'line',
          data: { labels: labels, datasets: [{ label: 'Cumulative net profit', data: values, borderColor: '#b7ff72', backgroundColor: gradient, fill: true, tension: 0.32, borderWidth: 3, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: '#b7ff72', pointBorderColor: '#0f172a', pointBorderWidth: 2 }] },
          options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: instant ? 0 : 750, easing: 'easeOutQuart' },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => ' Net profit to date: ' + formatCurrency(context.raw) } } },
            scales: {
              x: { grid: { display: false }, ticks: { color: '#94a3b8', maxRotation: 0, autoSkip: true } },
              y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#94a3b8', callback: value => formatCurrency(value) } }
            }
          }
        });
      }

      function renderInvestmentPortfolioChart(ventures, instant) {
        const canvas = document.getElementById('investmentPortfolioChart');
        if (investmentPortfolioChartInstance) { investmentPortfolioChartInstance.destroy(); investmentPortfolioChartInstance = null; }
        if (!canvas) return;
        // Group ventures by sector/type so each sector shows as ONE bar (e.g. BKSH, Vegetable, Korbani Goats)
        const bySector = {};
        (ventures || []).filter(v => v && Number(v.principal) > 0).forEach(item => {
          const key = String(item.desc || 'Untitled').trim() || 'Untitled';
          if (!bySector[key]) {
            bySector[key] = { name: key, principal: 0, ventures: [], startDate: null, endDate: null, totalDays: 0, statuses: [], dailyProfit: 0, realizedProfit: 0, projectedProfit: 0, totalProfit: 0 };
          }
          const s = bySector[key];
          s.principal += Number(item.principal) || 0;
          s.ventures.push(item);
          s.dailyProfit += Number(item.dailyProfit) || 0;
          s.realizedProfit += Number(item.realizedProfit) || 0;
          s.projectedProfit += Number(item.projectedProfit) || 0;
          s.totalProfit += Number(item.totalProfit) || 0;
          const sd = parseSheetDate(item.startDate);
          const ed = parseSheetDate(item.endDate);
          if (sd && (!s.startDate || sd < s.startDate)) s.startDate = sd;
          if (ed && (!s.endDate || ed > s.endDate)) s.endDate = ed;
          s.totalDays += Number(item.days) || 0;
          if (item.status && !s.statuses.includes(String(item.status))) s.statuses.push(String(item.status));
        });
        const sectors = Object.values(bySector).sort((a, b) => b.principal - a.principal);
        const box = canvas.closest('.chart-box');
        if (box) box.style.height = Math.max(280, sectors.length * 44 + 90) + 'px';
        if (!sectors.length) { showAccountChartEmpty(canvas, 'No investments are listed in the sheet.'); return; }
        if (typeof Chart === 'undefined') { showAccountChartEmpty(canvas, 'Chart library is unavailable. Reload the page to try again.'); return; }
        prepareAccountChart(canvas);
        const context = canvas.getContext('2d');
        const palette = ['#18b78d', '#f5b942', '#60a5fa', '#c084fc', '#fb7185', '#22d3ee', '#a3e635', '#f472b6'];
        const fmtDate = (d) => {
          if (!d) return '—';
          if (!(d instanceof Date)) d = parseSheetDate(d);
          return d ? d.toLocaleDateString('en-GB') : '—';
        };
        investmentPortfolioChartInstance = new Chart(context, {
          type: 'bar',
          data: {
            labels: sectors.map(s => s.name),
            datasets: [{
              label: 'Principal invested by sector',
              data: sectors.map(s => s.principal),
              backgroundColor: sectors.map((_, i) => palette[i % palette.length]),
              borderColor: '#111827',
              borderWidth: 1,
              borderRadius: 6,
              maxBarThickness: 24
            }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: instant ? 0 : 700, easing: 'easeOutQuart' },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: items => sectors[items[0].dataIndex].name + ' sector',
                  label: context => {
                    const s = sectors[context.dataIndex];
                    const roi = s.principal ? (s.totalProfit / s.principal * 100).toFixed(1) + '%' : '—';
                    const lines = [
                      'Total principal: ' + formatCurrency(s.principal),
                      'Ventures: ' + s.ventures.length + '  ·  ROI: ' + roi,
                      'Daily profit: ' + formatCurrency(s.dailyProfit) + '  ·  Realized: ' + formatCurrency(s.realizedProfit),
                      'Projected: ' + formatCurrency(s.projectedProfit) + '  ·  Total profit: ' + formatCurrency(s.totalProfit),
                      'Started: ' + fmtDate(s.startDate) + '  ·  End: ' + fmtDate(s.endDate) + '  ·  Days: ' + (s.totalDays || '—'),
                      'Statuses: ' + (s.statuses.length ? s.statuses.join(', ') : '—')
                    ];
                    if (s.ventures.length > 1) {
                      lines.push('Ventures: ' + s.ventures.map(v => (v.desc || '—') + ' ' + formatCurrency(v.principal)).join('; '));
                    }
                    return lines;
                  }
                }
              }
            },
            scales: {
              x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 10, weight: '600' }, maxRotation: 45, minRotation: 45 } },
              y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#94a3b8', callback: value => formatCurrency(value) } }
            }
          }
        });
      }

      function populateInvestmentDetailsTable(ventures) {
        const tbody = document.getElementById('investmentDetailsTable');
        if (!tbody) return;
        const list = (ventures || []).filter(v => v && v.desc);
        tbody.innerHTML = '';
        if (!list.length) {
          tbody.innerHTML = '<tr><td colspan="11" class="investment-details-empty">No investment records are available in the sheet.</td></tr>';
          return;
        }
        const statusClass = (status) => {
          const s = String(status || '').trim().toLowerCase();
          if (/running|active/.test(s)) return 'inv-status-running';
          if (/completed|closed|matured|finished|paid/.test(s)) return 'inv-status-completed';
          if (/pending|awaiting/.test(s)) return 'inv-status-pending';
          return '';
        };
        list.forEach(item => {
          const tr = document.createElement('tr');
          tr.innerHTML =
            '<td><strong>' + escapeHtml(item.desc || '—') + '</strong></td>' +
            '<td data-align="right">' + escapeHtml(item.startDate || '—') + '</td>' +
            '<td data-align="right">' + escapeHtml(item.endDate || '—') + '</td>' +
            '<td data-align="right">' + (item.days || '—') + '</td>' +
            '<td><span class="inv-status ' + statusClass(item.status) + '">' + escapeHtml(item.status || '—') + '</span></td>' +
            '<td data-align="right">' + formatCurrency(item.principal) + '</td>' +
            '<td data-align="right">' + formatCurrency(item.dailyProfit) + '</td>' +
            '<td data-align="right">' + formatCurrency(item.realizedProfit) + '</td>' +
            '<td data-align="right">' + formatCurrency(item.projectedProfit) + '</td>' +
            '<td data-align="right">' + formatCurrency(item.totalProfit) + '</td>' +
            '<td data-align="right">' + escapeHtml(item.roi || '—') + '</td>';
          tbody.appendChild(tr);
        });
      }

      function populateMemberStatusTable(memberStatus) {
        const tbody = document.getElementById('memberStatusTable');
        const totalsRow = document.getElementById('memberStatusTotals');
        const search = document.getElementById('accMemberSearch');
        const filter = document.getElementById('accMemberFilterSelect');
        if (!tbody) return;
        if (search) {
          search.oninput = () => {
            memberSearchQuery = search.value.trim().toLowerCase();
            drawTable();
          };
        }
        if (filter) {
          filter.onchange = () => {
            memberStatusFilter = filter.value;
            drawTable();
          };
        }
        function drawTable() {
          tbody.innerHTML = '';
          const amountFields = ['monthlyDeposits', 'advances', 'profitShare', 'contributedCapital', 'totalEquity'];
          const rows = (memberStatus || []).map(member => ({
            member,
            expected: Math.max(0, Number(member.expectedInstallments) || 0),
            paid: Math.max(0, Number(member.paidInstallments) || 0),
            unpaid: Math.max(0, Number(member.dueInstallments) || 0),
            amounts: amountFields.reduce((values, field) => {
              const value = Number(member[field]);
              values[field] = Number.isFinite(value) ? value : 0;
              return values;
            }, {})
          })).filter(({ member, unpaid }) => {
            const query = memberSearchQuery;
            if (query && !(String(member.name || '').toLowerCase().includes(query) || String(member.id || '').toLowerCase().includes(query))) return false;
            if ((memberStatusFilter === 'paid' || memberStatusFilter === 'cleared') && unpaid > 0) return false;
            if ((memberStatusFilter === 'unpaid' || memberStatusFilter === 'due') && unpaid <= 0) return false;
            return true;
          }).sort((a, b) => (b.unpaid - a.unpaid) || String(a.member.name || '').localeCompare(String(b.member.name || '')));
          if (!rows.length) {
            tbody.innerHTML = '<tr><td colspan="11" class="acc-table-empty">No matching members found.</td></tr>';
            if (totalsRow) totalsRow.innerHTML = '';
            return;
          }
          const totals = { monthlyDeposits: 0, advances: 0, profitShare: 0, contributedCapital: 0, totalEquity: 0 };
          rows.forEach(({ member, expected, paid, unpaid, amounts }) => {
            const percent = expected ? Math.min(100, Math.round(paid / expected * 100)) : 0;
            const isPaid = unpaid === 0;
            amountFields.forEach(field => { totals[field] += amounts[field]; });
            const profitClass = amounts.profitShare < 0 ? 'is-negative' : '';
            const row = document.createElement('tr');
            row.innerHTML =
              '<td data-label="Member Name"><div class="acc-member-name"><span class="acc-member-id">' + escapeHtml(member.id || '—') + '</span><span>' + escapeHtml(member.name) + '</span></div></td>' +
              '<td data-label="Status"><span class="acc-member-status ' + (isPaid ? 'is-paid' : 'is-unpaid') + '">' + (isPaid ? 'Paid' : 'Unpaid') + '</span></td>' +
              '<td data-label="Expected months" class="acc-table-number">' + expected.toLocaleString('en-US') + '</td>' +
              '<td data-label="Paid progress"><div class="acc-paid-progress"><div class="acc-paid-progress-label"><span>' + paid.toLocaleString('en-US') + ' / ' + expected.toLocaleString('en-US') + ' months</span><strong>' + percent + '%</strong></div><div class="acc-paid-track" role="progressbar" aria-label="' + escapeHtml(member.name) + ' paid months" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '"><span style="width:' + percent + '%"></span></div></div></td>' +
              '<td data-label="Unpaid months" class="acc-table-number">' + unpaid.toLocaleString('en-US') + '</td>' +
              '<td data-label="Paid months" class="acc-table-number acc-total-paid">' + paid.toLocaleString('en-US') + '</td>' +
              '<td data-label="Total paid" class="acc-table-number acc-capital-paid">' + formatCurrency(amounts.monthlyDeposits) + '</td>' +
              '<td data-label="Total advanced" class="acc-table-number">' + formatCurrency(amounts.advances) + '</td>' +
              '<td data-label="Profit share" class="acc-table-number acc-capital-profit ' + profitClass + '">' + formatCurrency(amounts.profitShare) + '</td>' +
              '<td data-label="Contributed capital" class="acc-table-number">' + formatCurrency(amounts.contributedCapital) + '</td>' +
              '<td data-label="Total equity" class="acc-table-number acc-capital-equity">' + formatCurrency(amounts.totalEquity) + '</td>';
            tbody.appendChild(row);
          });
          if (totalsRow) {
            const totalProfitClass = totals.profitShare < 0 ? 'is-negative' : '';
            totalsRow.innerHTML =
              '<tr><th scope="row" colspan="6">Visible Members Total</th>' +
              '<td data-label="Total paid" class="acc-table-number acc-capital-paid">' + formatCurrency(totals.monthlyDeposits) + '</td>' +
              '<td data-label="Total advanced" class="acc-table-number">' + formatCurrency(totals.advances) + '</td>' +
              '<td data-label="Profit share" class="acc-table-number acc-capital-profit ' + totalProfitClass + '">' + formatCurrency(totals.profitShare) + '</td>' +
              '<td data-label="Contributed capital" class="acc-table-number">' + formatCurrency(totals.contributedCapital) + '</td>' +
              '<td data-label="Total equity" class="acc-table-number acc-capital-equity">' + formatCurrency(totals.totalEquity) + '</td></tr>';
          }
        }
        drawTable();
      }

      function renderUnpaidBalanceChart(memberStatus, instant, summary) {
        const canvas = document.getElementById('unpaidBalanceChart');
        if (unpaidBalanceChartInstance) { unpaidBalanceChartInstance.destroy(); unpaidBalanceChartInstance = null; }
        if (!canvas) return;
        const dueMembers = (memberStatus || []).filter(member => Number(member.totalDue) > 0).sort((a, b) => b.totalDue - a.totalDue);
        const box = canvas.closest('.chart-box');
        if (box) box.style.height = Math.max(250, dueMembers.length * 31 + 76) + 'px';
        if (!dueMembers.length) {
          const totalDue = Number(summary && summary.memberTotals && summary.memberTotals.totalDue) || 0;
          if (!totalDue) { showAccountChartEmpty(canvas, 'No outstanding public balance is available.'); return; }
          if (typeof Chart === 'undefined') { showAccountChartEmpty(canvas, 'Chart library is unavailable. Reload the page to try again.'); return; }
          if (box) box.style.height = '250px';
          prepareAccountChart(canvas);
          const context = canvas.getContext('2d');
          const gradient = context.createLinearGradient(0, 0, 320, 0);
          gradient.addColorStop(0, '#fb7185');
          gradient.addColorStop(1, '#e11d48');
          unpaidBalanceChartInstance = new Chart(context, {
            type: 'bar',
            data: { labels: ['Total outstanding balance'], datasets: [{ label: 'Outstanding balance', data: [totalDue], backgroundColor: gradient, borderRadius: 5, maxBarThickness: 26 }] },
            options: {
              indexAxis: 'y', responsive: true, maintainAspectRatio: false,
              animation: { duration: instant ? 0 : 700, easing: 'easeOutQuart' },
              plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => ' Outstanding: ' + formatCurrency(context.raw) } } },
              scales: { x: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#94a3b8', callback: value => formatCurrency(value) } }, y: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { size: 10, weight: '600' } } } }
            }
          });
          return;
        }
        if (typeof Chart === 'undefined') { showAccountChartEmpty(canvas, 'Chart library is unavailable. Reload the page to try again.'); return; }
        prepareAccountChart(canvas);
        const context = canvas.getContext('2d');
        const gradient = context.createLinearGradient(0, 0, 320, 0);
        gradient.addColorStop(0, '#fb7185');
        gradient.addColorStop(1, '#e11d48');
        unpaidBalanceChartInstance = new Chart(context, {
          type: 'bar',
          data: { labels: dueMembers.map(member => member.name), datasets: [{ label: 'Outstanding balance', data: dueMembers.map(member => member.totalDue), backgroundColor: gradient, borderRadius: 5, maxBarThickness: 18 }] },
          options: {
            indexAxis: 'y', responsive: true, maintainAspectRatio: false,
            animation: { duration: instant ? 0 : 700, easing: 'easeOutQuart' },
            plugins: {
              legend: { display: false },
              tooltip: { callbacks: { label: context => ' Balance due: ' + formatCurrency(context.raw) + ' · ' + dueMembers[context.dataIndex].dueInstallments + ' unpaid installments' } }
            },
            scales: {
              x: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#94a3b8', callback: value => formatCurrency(value) } },
              y: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { size: 10, weight: '600' } } }
            }
          }
        });
      }

      // Initial Boot: Read Cache then Sync
      (function boot() {
        const saved = readCache();
        if (saved && saved.data) {
          cachedData = saved.data;
          hasInitialData = true;
          lastRenderedFingerprint = dataFingerprint(saved.data);
          renderDashboard(saved.data, true);
          updateFreshness('cached', saved.savedAt);
        }
        fetchDashboardData();
      })();

      function scheduleAutoSync() {
        if (autoSyncTimer) clearInterval(autoSyncTimer);
        const hidden = document.visibilityState !== 'visible';
        const interval = hidden ? BACKGROUND_SYNC_INTERVAL : AUTO_SYNC_INTERVAL;
        autoSyncTimer = setInterval(() => {
          const page = document.getElementById('page-accounts');
          if (!page || !page.classList.contains('active')) return;
          if (!hidden && document.visibilityState !== 'visible') return;
          fetchDashboardData();
        }, interval);
      }

      scheduleAutoSync();

      document.addEventListener('visibilitychange', () => {
        scheduleAutoSync();
        if (document.visibilityState === 'visible') {
          const page = document.getElementById('page-accounts');
          if (page && page.classList.contains('active') && Date.now() - lastSuccessAt > 10000) {
            fetchDashboardData();
          }
        }
      });

    })();


    // ============================================================
    // RESTORE LAST-VISITED PAGE AFTER REFRESH
    // switchPage() stores the page in localStorage; here we jump
    // straight back to it (no exit animation) so a browser refresh
    // lands on the SAME page the user was viewing, not the Home
    // page. Placed last so all helpers it needs are defined above.
    // ============================================================
    (function restoreLastPage() {
      try {
        const stored = localStorage.getItem('unionLastPage');
        const valid = ['home', 'rules', 'members', 'accounts'];
        if (!stored || !valid.includes(stored) || stored === 'home') return;

        const target = document.getElementById('page-' + stored);
        if (!target) return;

        // Swap active page straight away (no leave/enter animation)
        document.querySelectorAll('.page-content').forEach(p => p.classList.remove('active', 'leaving'));
        target.classList.add('active');

        // Update the dock / nav highlight
        document.querySelectorAll('.nav-btn').forEach(b => { b.classList.remove('active-link'); b.removeAttribute('aria-current'); });
        const navBtn = document.getElementById('nav-' + stored);
        if (navBtn) { navBtn.classList.add('active-link'); navBtn.setAttribute('aria-current', 'page'); }
        if (typeof window.moveDockIndicator === 'function') window.moveDockIndicator();

        // If the Accounts page was restored, re-render its charts at the right size
        if (stored === 'accounts' && typeof window.refreshAccountsCharts === 'function') {
          setTimeout(() => window.refreshAccountsCharts(), 120);
        }
        // Fetch live sheet data when accounts page is restored after reload
        if (stored === 'accounts' && typeof window.fetchAccountsDashboard === 'function') {
          setTimeout(() => window.fetchAccountsDashboard(), 150);
        }
      } catch (err) { /* localStorage may be unavailable - keep default Home page */ }
    })();

