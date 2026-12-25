/* ==========================================================================
   SMS Cambodia - Live Active Users & Device Presence Monitor (Admin)
   --------------------------------------------------------------------------
   - Sends lightweight heartbeat every 25s to Supabase `sms_app_state`
     key `active_user_presence_v1` with user info + Device name (Computer / Phone)
   - On localhost/LAN, queries `/api/device-info` to capture exact Computer Name
   - On Chrome/Edge/Android, uses `navigator.userAgentData.getHighEntropyValues`
     + User-Agent parsing to capture exact Phone model / OS / Browser
   - Admin-only live header pill (`🟢 X កំពុងប្រើ`) & Monitor Modal
   ========================================================================== */
(function () {
  'use strict';

  const PRESENCE_KEY = 'active_user_presence_v1';
  const DEVICE_ID_LS_KEY = 'sms_presence_device_id_v1';
  const ACTIVE_WINDOW_MS = 2 * 60 * 1000; // 2 minutes = Online/Active now
  const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
  const PRUNE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
  const HEARTBEAT_MS = 25000;

  let cachedDeviceInfo = null;
  let presenceMap = {};
  let heartbeatTimer = null;
  let pollTimer = null;
  let activeTab = 'online'; // 'online' | 'recent'
  let searchQuery = '';
  let usageFilter = 'all'; // 'all' | 'used' | 'never' | 'online'
  let usageSearchQuery = '';
  let cachedAlertsList = [];

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getOrCreateDeviceId() {
    try {
      let id = localStorage.getItem(DEVICE_ID_LS_KEY);
      if (id && id.length >= 8) return id;
      id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
      localStorage.setItem(DEVICE_ID_LS_KEY, id);
      return id;
    } catch (_) {
      return 'dev_' + Math.random().toString(36).slice(2, 10);
    }
  }

  function detectBrowser(ua) {
    if (/Edg\//i.test(ua)) return 'Edge';
    if (/OPR\/|Opera/i.test(ua)) return 'Opera';
    if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Chrome';
    if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Safari';
    if (/Firefox\//i.test(ua)) return 'Firefox';
    return 'Browser';
  }

  async function detectDeviceInfo() {
    if (cachedDeviceInfo) return cachedDeviceInfo;
    const ua = navigator.userAgent || '';
    const browserName = detectBrowser(ua);
    let deviceType = 'desktop';
    let osName = 'Computer';
    let deviceName = '';

    // 1. Try high-entropy Client Hints (gives exact Android phone model & OS on Chrome/Edge)
    let chModel = '';
    let chPlatform = '';
    try {
      if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
        const vals = await navigator.userAgentData.getHighEntropyValues(['model', 'platform', 'platformVersion']);
        chModel = String(vals.model || '').trim();
        chPlatform = String(vals.platform || '').trim();
      }
    } catch (_) { }

    if (/iPhone/i.test(ua)) {
      deviceType = 'mobile';
      const m = ua.match(/iPhone OS (\d+[_\.]\d+)/i);
      const ver = m ? m[1].replace('_', '.') : '';
      osName = ver ? `iOS ${ver}` : 'iOS';
      deviceName = `iPhone (${osName})`;
    } else if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      deviceType = 'tablet';
      osName = 'iPadOS';
      deviceName = 'iPad';
    } else if (/Android/i.test(ua)) {
      deviceType = /Mobile/i.test(ua) ? 'mobile' : 'tablet';
      const vMatch = ua.match(/Android\s+([\d.]+)/i);
      osName = vMatch ? `Android ${vMatch[1]}` : 'Android';
      let model = chModel;
      if (!model) {
        const mMatch = ua.match(/Android[^;]*;\s*([^;)]+?)(?:\s+Build\/|\))/i);
        if (mMatch && mMatch[1]) {
          const raw = mMatch[1].trim();
          if (raw && raw !== 'K' && raw.toLowerCase() !== 'wv') model = raw;
        }
      }
      deviceName = model ? `${model} (${osName})` : `Android Phone (${osName})`;
    } else {
      deviceType = 'desktop';
      if (/Mac OS X|Macintosh/i.test(ua) || /macOS/i.test(chPlatform)) {
        osName = 'macOS';
        deviceName = 'MacBook / Mac (macOS)';
      } else if (/Windows/i.test(ua) || /Windows/i.test(chPlatform)) {
        osName = 'Windows';
        deviceName = 'Windows PC';
      } else if (/CrOS/i.test(ua)) {
        osName = 'ChromeOS';
        deviceName = 'Chromebook';
      } else if (/Linux/i.test(ua)) {
        osName = 'Linux';
        deviceName = 'Linux PC';
      } else {
        deviceName = 'Desktop Computer';
      }

      // On localhost / LAN server, fetch real computer hostname (e.g. "Admin's MacBook Pro" / "DESKTOP-XXXX")
      const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname) || /^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(window.location.hostname);
      if (isLocal) {
        try {
          const r = await fetch('/api/device-info', { cache: 'no-store' });
          if (r && r.ok) {
            const j = await r.json();
            if (j && j.hostname) {
              deviceName = `${j.hostname} (${osName})`;
            }
          }
        } catch (_) { }
      }
    }

    cachedDeviceInfo = {
      deviceId: getOrCreateDeviceId(),
      deviceType,
      deviceName,
      osName,
      browserName,
      appMode: 'Desktop'
    };
    return cachedDeviceInfo;
  }

  function getRoleLabel(role) {
    if (role === 'admin') return 'អ្នកគ្រប់គ្រង (Admin)';
    if (role === 'homeroom_teacher') return 'គ្រូបន្ទុកថ្នាក់';
    if (role === 'subject_teacher') return 'គ្រូមុខវិជ្ជា';
    return role || 'អ្នកប្រើប្រាស់';
  }

  function formatRelativeTime(iso) {
    if (!iso) return '-';
    const ts = Date.parse(iso);
    if (!Number.isFinite(ts)) return '-';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 15) return 'ឥឡូវនេះ';
    if (diffSec < 60) return `${diffSec} វិនាទីមុន`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} នាទីមុន`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} ម៉ោងមុន`;
    const diffDay = Math.floor(diffHr / 24);
    return `${diffDay} ថ្ងៃមុន`;
  }

  function formatClock(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  }

  function isEntryOnline(entry) {
    if (!entry || entry.offline) return false;
    const ts = Date.parse(entry.lastSeenAt || '');
    return Number.isFinite(ts) && (Date.now() - ts) <= ACTIVE_WINDOW_MS;
  }

  function isEntryRecent(entry) {
    if (!entry) return false;
    const ts = Date.parse(entry.lastSeenAt || '');
    return Number.isFinite(ts) && (Date.now() - ts) <= RECENT_WINDOW_MS;
  }

  async function sendPresenceHeartbeat({ offline = false } = {}) {
    const app = window.app;
    if (!app || typeof app.supabaseFetch !== 'function') return;
    const cfg = app.getSupabaseConfig ? app.getSupabaseConfig() : null;
    if (!cfg || !cfg.url || !cfg.key) return;
    const user = (typeof app.getCurrentUserAccount === 'function') ? app.getCurrentUserAccount() : null;
    if (!user || !user.username) return;

    try {
      const dev = await detectDeviceInfo();
      const nowIso = new Date().toISOString();

      // Pull latest presence map to merge cleanly without overwriting other active devices
      let merged = {};
      const getRes = await app.supabaseFetch(
        `/rest/v1/sms_app_state?key=eq.${encodeURIComponent(PRESENCE_KEY)}&select=value`,
        { method: 'GET' },
        cfg
      );
      if (getRes && getRes.ok) {
        const rows = await getRes.json();
        if (Array.isArray(rows) && rows[0] && rows[0].value && typeof rows[0].value === 'object') {
          merged = { ...rows[0].value };
        }
      }

      // Prune very old entries (> 7 days)
      const nowMs = Date.now();
      Object.keys(merged).forEach(k => {
        const ts = Date.parse((merged[k] && merged[k].lastSeenAt) || '');
        if (!Number.isFinite(ts) || (nowMs - ts) > PRUNE_WINDOW_MS) {
          delete merged[k];
        }
      });

      const entryKey = `${dev.deviceId}__${String(user.username).toLowerCase()}`;
      if (offline) {
        if (merged[entryKey]) {
          merged[entryKey] = { ...merged[entryKey], offline: true, lastSeenAt: nowIso };
        }
      } else {
        merged[entryKey] = {
          deviceId: dev.deviceId,
          username: String(user.username).toLowerCase(),
          displayName: user.displayName || user.username,
          role: user.role || 'subject_teacher',
          deviceType: dev.deviceType,
          deviceName: dev.deviceName,
          osName: dev.osName,
          browserName: dev.browserName,
          appMode: 'Desktop',
          offline: false,
          lastSeenAt: nowIso
        };
      }

      presenceMap = merged;
      updateHeaderPillUI();

      await app.supabaseFetch('/rest/v1/sms_app_state?on_conflict=key', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{ key: PRESENCE_KEY, value: merged, updated_at: nowIso }])
      }, cfg);
    } catch (_) { }
  }

  async function fetchPresenceFromCloud() {
    const app = window.app;
    if (!app || typeof app.supabaseFetch !== 'function') return presenceMap;
    const cfg = app.getSupabaseConfig ? app.getSupabaseConfig() : null;
    if (!cfg || !cfg.url || !cfg.key) return presenceMap;
    try {
      const res = await app.supabaseFetch(
        `/rest/v1/sms_app_state?key=eq.${encodeURIComponent(PRESENCE_KEY)}&select=value`,
        { method: 'GET' },
        cfg
      );
      if (res && res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0] && rows[0].value && typeof rows[0].value === 'object') {
          presenceMap = rows[0].value;
          updateHeaderPillUI();
          const modal = document.getElementById('smsActiveUsersModal');
          if (modal && modal.classList.contains('open')) {
            renderIntoContainer('smsActiveUsersModalBody');
          }
          const inlineTab = document.getElementById('sisAccViewActive');
          if (inlineTab && inlineTab.style.display !== 'none') {
            renderIntoContainer('sisAccViewActive');
          }
          const usageTab = document.getElementById('sisAccViewUsage');
          if (usageTab && usageTab.style.display !== 'none') {
            renderUsageTab('sisAccViewUsage');
          }
        }
      }
    } catch (_) { }
    return presenceMap;
  }

  function isAdminNow() {
    const app = window.app;
    return Boolean(app && typeof app.isAdminUser === 'function' && app.isAdminUser());
  }

  function getSortedEntries() {
    const all = Object.values(presenceMap || {}).filter(e => e && e.username);
    all.sort((a, b) => {
      const oa = isEntryOnline(a) ? 1 : 0;
      const ob = isEntryOnline(b) ? 1 : 0;
      if (oa !== ob) return ob - oa;
      return (Date.parse(b.lastSeenAt || 0) || 0) - (Date.parse(a.lastSeenAt || 0) || 0);
    });
    return all;
  }

  function updateHeaderPillUI() {
    const onlineCount = getSortedEntries().filter(isEntryOnline).length;
    const countEl = document.getElementById('activeUsersOnlineCount');
    if (countEl) countEl.textContent = String(onlineCount);
    const btn = document.getElementById('btnActiveUsersMonitor');
    if (btn) btn.style.display = 'none';
  }

  function injectStylesAndModal() {
    if (!document.getElementById('smsActivePresenceStyles')) {
      const st = document.createElement('style');
      st.id = 'smsActivePresenceStyles';
      st.textContent = `
        .sms-presence-pill {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 0.36rem 0.72rem; border-radius: 999px;
          border: 1.5px solid #86efac; background: #f0fdf4; color: #166534;
          font-size: 0.8rem; font-weight: 700; cursor: pointer; font-family: inherit;
          transition: all 0.15s ease;
        }
        .sms-presence-pill:hover { background: #dcfce7; border-color: #4ade80; }
        .sms-presence-dot {
          width: 8px; height: 8px; border-radius: 50%; background: #16a34a;
          box-shadow: 0 0 0 3px rgba(22,163,74,0.22);
        }
        .sms-presence-backdrop {
          position: fixed; inset: 0; background: rgba(15,23,42,0.55);
          z-index: 9992; display: none; align-items: center; justify-content: center; padding: 1rem;
        }
        .sms-presence-backdrop.open { display: flex; }
        .sms-presence-card {
          background: #fff; border-radius: 14px; width: 100%; max-width: 980px; max-height: 88vh;
          display: flex; flex-direction: column; overflow: hidden;
          box-shadow: 0 24px 60px rgba(0,0,0,0.28);
        }
        .sms-presence-table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
        .sms-presence-table th, .sms-presence-table td {
          border-bottom: 1px solid #e2e8f0; padding: 0.55rem 0.65rem; text-align: left; vertical-align: middle;
        }
        .sms-presence-table th { background: #f8fafc; color: #334155; font-weight: 700; position: sticky; top: 0; z-index: 1; }
        .sms-presence-badge-on {
          display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px; border-radius: 999px;
          background: #dcfce7; color: #166534; font-weight: 700; font-size: 0.75rem;
        }
        .sms-presence-badge-off {
          display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px; border-radius: 999px;
          background: #f1f5f9; color: #64748b; font-weight: 600; font-size: 0.75rem;
        }
        .sms-presence-tab {
          padding: 0.45rem 0.85rem; border-radius: 8px; border: 1.5px solid #e2e8f0;
          background: #fff; color: #475569; font-weight: 700; font-size: 0.82rem; cursor: pointer; font-family: inherit;
        }
        .sms-presence-tab.active { background: #1e3a8a; color: #fff; border-color: #1e3a8a; }
      `;
      document.head.appendChild(st);
    }

    if (!document.getElementById('smsActiveUsersModal')) {
      const modal = document.createElement('div');
      modal.id = 'smsActiveUsersModal';
      modal.className = 'sms-presence-backdrop';
      modal.innerHTML = `
        <div class="sms-presence-card">
          <div style="display:flex; align-items:center; justify-content:space-between; padding:0.9rem 1.25rem; background:linear-gradient(135deg,#0f766e,#16a34a); color:#fff;">
            <h3 style="margin:0; font-size:1.05rem; display:flex; align-items:center; gap:0.5rem;">
              <i class="ri-radar-line"></i> តាមដានអ្នកប្រើប្រាស់កំពុង Active &amp; ឈ្មោះឧបករណ៍ (Live)
            </h3>
            <button type="button" id="btnCloseActiveUsersModal" style="background:none; border:none; color:#fff; font-size:1.5rem; cursor:pointer;">&times;</button>
          </div>
          <div style="padding:0.9rem 1.25rem; overflow-y:auto; flex:1;" id="smsActiveUsersModalBody"></div>
        </div>
      `;
      document.body.appendChild(modal);
      document.getElementById('btnCloseActiveUsersModal').addEventListener('click', () => modal.classList.remove('open'));
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
    }
  }

  function renderIntoContainer(containerId = 'sisAccViewActive') {
    const body = document.getElementById(containerId);
    if (!body) return;

    const all = getSortedEntries();
    const online = all.filter(isEntryOnline);
    const recent = all.filter(isEntryRecent);
    const mobileOnline = online.filter(e => e.deviceType === 'mobile' || e.deviceType === 'tablet').length;
    const desktopOnline = online.filter(e => e.deviceType === 'desktop').length;

    const baseList = activeTab === 'online' ? online : recent;
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? baseList.filter(e =>
          `${e.displayName} ${e.username} ${e.deviceName} ${e.osName} ${e.browserName} ${getRoleLabel(e.role)}`
            .toLowerCase()
            .includes(q)
        )
      : baseList;

    body.innerHTML = `
      <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:0.65rem; margin-bottom:0.85rem;">
        <div style="padding:0.7rem 0.9rem; border-radius:10px; background:#f0fdf4; border:1px solid #86efac;">
          <div style="font-size:0.76rem; color:#15803d; font-weight:700;">🟢 កំពុង Active ឥឡូវនេះ</div>
          <div style="font-size:1.45rem; font-weight:800; color:#166534;">${online.length} <span style="font-size:0.8rem; font-weight:600;">ឧបករណ៍</span></div>
        </div>
        <div style="padding:0.7rem 0.9rem; border-radius:10px; background:#eff6ff; border:1px solid #93c5fd;">
          <div style="font-size:0.76rem; color:#1d4ed8; font-weight:700;">📱 តាមទូរស័ព្ទ / Tablet</div>
          <div style="font-size:1.45rem; font-weight:800; color:#1e3a8a;">${mobileOnline}</div>
        </div>
        <div style="padding:0.7rem 0.9rem; border-radius:10px; background:#fefce8; border:1px solid #fde047;">
          <div style="font-size:0.76rem; color:#a16207; font-weight:700;">💻 តាមកុំព្យូទ័រ</div>
          <div style="font-size:1.45rem; font-weight:800; color:#854d0e;">${desktopOnline}</div>
        </div>
        <div style="padding:0.7rem 0.9rem; border-radius:10px; background:#f8fafc; border:1px solid #cbd5e1;">
          <div style="font-size:0.76rem; color:#475569; font-weight:700;">🕒 សកម្មក្នុង ២៤ ម៉ោង</div>
          <div style="font-size:1.45rem; font-weight:800; color:#0f172a;">${recent.length}</div>
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
        <button type="button" class="sms-presence-tab ${activeTab === 'online' ? 'active' : ''}" data-ptab="online">
          🟢 កំពុង Active (${online.length})
        </button>
        <button type="button" class="sms-presence-tab ${activeTab === 'recent' ? 'active' : ''}" data-ptab="recent">
          🕒 ២៤ ម៉ោងចុងក្រោយ (${recent.length})
        </button>
        <input type="text" id="inpPresenceSearch" value="${esc(searchQuery)}" placeholder="ស្វែងរកឈ្មោះ ឬ ឈ្មោះឧបករណ៍..."
          style="flex:1; min-width:190px; padding:0.42rem 0.7rem; border:1.5px solid #cbd5e1; border-radius:8px; font-family:inherit; font-size:0.84rem;" />
        <button type="button" id="btnRefreshPresenceNow"
          style="padding:0.42rem 0.85rem; border-radius:8px; border:1.5px solid #0284c7; background:#e0f2fe; color:#0369a1; font-weight:700; font-size:0.82rem; cursor:pointer; font-family:inherit;">
          <i class="ri-refresh-line"></i> ធ្វើបច្ចុប្បន្នភាព
        </button>
      </div>

      <div style="border:1px solid #e2e8f0; border-radius:10px; overflow:auto; max-height:52vh;">
        <table class="sms-presence-table">
          <thead>
            <tr>
              <th style="width:40px;">#</th>
              <th>ស្ថានភាព</th>
              <th>អ្នកប្រើប្រាស់</th>
              <th>តួនាទី</th>
              <th>ប្រភេទ</th>
              <th>ឈ្មោះឧបករណ៍ (Device)</th>
              <th>កម្មវិធី / Browser</th>
              <th>សកម្មភាពចុងក្រោយ</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `
              <tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">មិនមានអ្នកប្រើប្រាស់សម្រាប់លក្ខខណ្ឌនេះទេ។</td></tr>
            ` : filtered.map((e, i) => {
              const on = isEntryOnline(e);
              const devIcon = e.deviceType === 'mobile' ? '📱 ទូរស័ព្ទ' : (e.deviceType === 'tablet' ? '📲 Tablet' : '💻 កុំព្យូទ័រ');
              return `
                <tr>
                  <td>${i + 1}</td>
                  <td>${on
                    ? '<span class="sms-presence-badge-on"><span style="width:7px;height:7px;border-radius:50%;background:#16a34a;"></span> កំពុង Active</span>'
                    : '<span class="sms-presence-badge-off">⚪ អសកម្ម</span>'}</td>
                  <td>
                    <div style="font-weight:700; color:#0f172a;">${esc(e.displayName || e.username)}</div>
                    <div style="font-size:0.74rem; color:#64748b;">@${esc(e.username)}</div>
                  </td>
                  <td>${esc(getRoleLabel(e.role))}</td>
                  <td style="font-weight:700; color:${e.deviceType === 'desktop' ? '#1e40af' : '#0f766e'};">${devIcon}</td>
                  <td style="font-weight:700; color:#0f172a;">${esc(e.deviceName || e.osName || '-')}</td>
                  <td style="font-size:0.78rem; color:#475569;">${esc(e.appMode || 'Desktop')} • ${esc(e.browserName || '')}</td>
                  <td>
                    <div style="font-weight:700; color:${on ? '#15803d' : '#64748b'};">${esc(formatRelativeTime(e.lastSeenAt))}</div>
                    <div style="font-size:0.72rem; color:#94a3b8;">${esc(formatClock(e.lastSeenAt))}</div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    body.querySelectorAll('.sms-presence-tab').forEach(b => {
      b.addEventListener('click', () => {
        activeTab = b.dataset.ptab;
        renderIntoContainer(containerId);
      });
    });
    const srch = body.querySelector('#inpPresenceSearch');
    if (srch) {
      srch.addEventListener('input', () => {
        searchQuery = srch.value;
        renderIntoContainer(containerId);
        const again = document.getElementById(containerId)?.querySelector('#inpPresenceSearch');
        if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
      });
    }
    const refBtn = body.querySelector('#btnRefreshPresenceNow');
    if (refBtn) {
      refBtn.addEventListener('click', async () => {
        refBtn.disabled = true;
        await fetchPresenceFromCloud();
        refBtn.disabled = false;
      });
    }
  }

  async function refreshUsageData(containerId = 'sisAccViewUsage') {
    const app = window.app;
    if (!app || typeof app.supabaseFetch !== 'function') {
      renderUsageTab(containerId);
      return;
    }
    const cfg = app.getSupabaseConfig ? app.getSupabaseConfig() : null;
    if (!cfg || !cfg.url || !cfg.key) {
      renderUsageTab(containerId);
      return;
    }
    try {
      await Promise.all([
        fetchPresenceFromCloud(),
        (async () => {
          const res = await app.supabaseFetch('/rest/v1/sms_app_state?key=eq.score_submission_alerts&select=value', { method: 'GET' }, cfg);
          if (res && res.ok) {
            const rows = await res.json();
            if (Array.isArray(rows) && rows[0] && Array.isArray(rows[0].value)) {
              cachedAlertsList = rows[0].value;
            }
          }
        })()
      ]);
    } catch (_) { }
    renderUsageTab(containerId);
  }

  function buildAllUsersUsageRows() {
    const app = window.app;
    const rawAccounts = (app && typeof app.normalizeUserAccounts === 'function')
      ? app.normalizeUserAccounts(app.userAccounts)
      : ((app && Array.isArray(app.userAccounts)) ? app.userAccounts : []);

    // Map latest presence by username
    const presenceByUser = new Map();
    Object.values(presenceMap || {}).forEach(e => {
      if (!e || !e.username) return;
      const u = String(e.username).trim().toLowerCase();
      const prev = presenceByUser.get(u);
      const tCur = Date.parse(e.lastSeenAt || 0) || 0;
      const tPrev = prev ? (Date.parse(prev.lastSeenAt || 0) || 0) : -1;
      if (!prev || (isEntryOnline(e) && !isEntryOnline(prev)) || tCur > tPrev) {
        presenceByUser.set(u, e);
      }
    });

    // Map latest score submission alert by actor displayName / username
    const alertByActor = new Map();
    (cachedAlertsList || []).forEach(al => {
      if (!al || !al.by) return;
      const key = String(al.by).trim().toLowerCase();
      const prev = alertByActor.get(key);
      const tCur = Date.parse(al.at || 0) || 0;
      const tPrev = prev ? (Date.parse(prev.at || 0) || 0) : -1;
      if (!prev || tCur > tPrev) alertByActor.set(key, al);
    });

    return rawAccounts.map(acc => {
      const uname = String(acc.username || '').trim().toLowerCase();
      const dName = String(acc.displayName || acc.username || '').trim();
      const isDefaultPw = (app && typeof app.isAccountUsingDefaultPassword === 'function')
        ? app.isAccountUsingDefaultPassword(acc)
        : Boolean(acc.isDefaultPassword);

      const pres = presenceByUser.get(uname) || null;
      const al = alertByActor.get(dName.toLowerCase()) || alertByActor.get(uname) || null;
      const isOnline = Boolean(pres && isEntryOnline(pres));

      // Determine latest known activity & device
      let lastAt = '';
      let deviceLabel = '—';
      let deviceType = '';
      let hasUsed = false;

      if (pres && pres.lastSeenAt) {
        hasUsed = true;
        lastAt = pres.lastSeenAt;
        deviceLabel = pres.deviceName || pres.osName || 'ឧបករណ៍';
        deviceType = pres.deviceType || 'desktop';
      }
      if (al && al.at) {
        hasUsed = true;
        const tAl = Date.parse(al.at) || 0;
        const tPres = Date.parse(lastAt) || 0;
        if (tAl > tPres) {
          lastAt = al.at;
          if (!pres) {
            const isDesk = String(al.source || '').includes('កុំព្យូទ័រ');
            deviceType = isDesk ? 'desktop' : 'mobile';
            deviceLabel = isDesk ? 'កុំព្យូទ័រ (បញ្ចូលពិន្ទុ)' : 'ទូរស័ព្ទ (បញ្ចូលពិន្ទុ)';
          }
        }
      }
      if (!isDefaultPw) {
        hasUsed = true;
        if (!lastAt && acc.updatedAt) lastAt = acc.updatedAt;
        if (deviceLabel === '—') deviceLabel = 'បានចូលប្ដូរពាក្យសម្ងាត់';
      }

      return {
        username: uname,
        displayName: dName,
        phone: acc.phone || '',
        role: acc.role || 'subject_teacher',
        isActive: acc.isActive !== false,
        isDefaultPw,
        isOnline,
        hasUsed,
        deviceType,
        deviceLabel,
        lastAt
      };
    }).sort((a, b) => {
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
      if (a.hasUsed !== b.hasUsed) return a.hasUsed ? -1 : 1;
      const ta = Date.parse(a.lastAt || 0) || 0;
      const tb = Date.parse(b.lastAt || 0) || 0;
      if (ta !== tb) return tb - ta;
      return a.displayName.localeCompare(b.displayName, 'km');
    });
  }

  function renderUsageTab(containerId = 'sisAccViewUsage') {
    const body = document.getElementById(containerId);
    if (!body) return;
    const rows = buildAllUsersUsageRows();
    const totalCount = rows.length;
    const usedCount = rows.filter(r => r.hasUsed).length;
    const neverCount = totalCount - usedCount;
    const onlineCount = rows.filter(r => r.isOnline).length;

    let filtered = rows;
    if (usageFilter === 'used') filtered = rows.filter(r => r.hasUsed);
    else if (usageFilter === 'never') filtered = rows.filter(r => !r.hasUsed);
    else if (usageFilter === 'online') filtered = rows.filter(r => r.isOnline);

    const q = usageSearchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(r =>
        `${r.displayName} ${r.username} ${r.phone} ${r.deviceLabel} ${getRoleLabel(r.role)}`.toLowerCase().includes(q)
      );
    }

    body.innerHTML = `
      <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:0.65rem; margin-bottom:0.85rem;">
        <div style="padding:0.7rem 0.9rem; border-radius:10px; background:#f8fafc; border:1px solid #cbd5e1;">
          <div style="font-size:0.76rem; color:#475569; font-weight:700;">👥 គណនីសរុប</div>
          <div style="font-size:1.45rem; font-weight:800; color:#0f172a;">${totalCount} <span style="font-size:0.8rem; font-weight:600;">នាក់</span></div>
        </div>
        <div style="padding:0.7rem 0.9rem; border-radius:10px; background:#f0fdf4; border:1px solid #86efac;">
          <div style="font-size:0.76rem; color:#15803d; font-weight:700;">✅ បានចូលប្រើប្រាស់ហើយ</div>
          <div style="font-size:1.45rem; font-weight:800; color:#166534;">${usedCount} <span style="font-size:0.8rem; font-weight:600;">នាក់</span></div>
        </div>
        <div style="padding:0.7rem 0.9rem; border-radius:10px; background:#fef2f2; border:1px solid #fca5a5;">
          <div style="font-size:0.76rem; color:#b91c1c; font-weight:700;">❌ មិនទាន់ចូលប្រើប្រាស់</div>
          <div style="font-size:1.45rem; font-weight:800; color:#dc2626;">${neverCount} <span style="font-size:0.8rem; font-weight:600;">នាក់</span></div>
        </div>
        <div style="padding:0.7rem 0.9rem; border-radius:10px; background:#eff6ff; border:1px solid #93c5fd;">
          <div style="font-size:0.76rem; color:#1d4ed8; font-weight:700;">🟢 កំពុង Active ឥឡូវ</div>
          <div style="font-size:1.45rem; font-weight:800; color:#1e3a8a;">${onlineCount} <span style="font-size:0.8rem; font-weight:600;">នាក់</span></div>
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
        <button type="button" class="sms-presence-tab ${usageFilter === 'all' ? 'active' : ''}" data-ufilter="all">ទាំងអស់ (${totalCount})</button>
        <button type="button" class="sms-presence-tab ${usageFilter === 'used' ? 'active' : ''}" data-ufilter="used">✅ បានចូលប្រើ (${usedCount})</button>
        <button type="button" class="sms-presence-tab ${usageFilter === 'never' ? 'active' : ''}" data-ufilter="never">❌ មិនទាន់ចូលប្រើ (${neverCount})</button>
        <button type="button" class="sms-presence-tab ${usageFilter === 'online' ? 'active' : ''}" data-ufilter="online">🟢 កំពុង Active (${onlineCount})</button>
        <input type="text" id="inpUsageSearch" value="${esc(usageSearchQuery)}" placeholder="ស្វែងរកឈ្មោះ អត្តលេខ ទូរស័ព្ទ..."
          style="flex:1; min-width:190px; padding:0.42rem 0.7rem; border:1.5px solid #cbd5e1; border-radius:8px; font-family:inherit; font-size:0.84rem;" />
        <button type="button" id="btnRefreshUsageNow"
          style="padding:0.42rem 0.85rem; border-radius:8px; border:1.5px solid #0284c7; background:#e0f2fe; color:#0369a1; font-weight:700; font-size:0.82rem; cursor:pointer; font-family:inherit;">
          <i class="ri-refresh-line"></i> ធ្វើបច្ចុប្បន្នភាព
        </button>
      </div>

      <div style="border:1px solid #e2e8f0; border-radius:10px; overflow:auto; max-height:58vh;">
        <table class="sms-presence-table">
          <thead>
            <tr>
              <th style="width:42px;">#</th>
              <th>អ្នកប្រើប្រាស់</th>
              <th>លេខទូរស័ព្ទ</th>
              <th>តួនាទី</th>
              <th>ស្ថានភាពចូលប្រើប្រាស់</th>
              <th>ពាក្យសម្ងាត់</th>
              <th>ឧបករណ៍ចុងក្រោយ</th>
              <th>សកម្មភាពចុងក្រោយ</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `
              <tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">មិនមានទិន្នន័យត្រូវបង្ហាញទេ។</td></tr>
            ` : filtered.map((r, i) => {
              const statusBadge = r.isOnline
                ? '<span class="sms-presence-badge-on"><span style="width:7px;height:7px;border-radius:50%;background:#16a34a;"></span> កំពុង Active</span>'
                : (r.hasUsed
                  ? '<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;background:#dbeafe;color:#1d4ed8;font-weight:700;font-size:0.75rem;">✅ បានចូលប្រើហើយ</span>'
                  : '<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;background:#fee2e2;color:#b91c1c;font-weight:700;font-size:0.75rem;">❌ មិនទាន់ចូលប្រើ</span>');
              const pwBadge = r.isDefaultPw
                ? '<span style="color:#d97706; font-weight:700; font-size:0.76rem;">⚠️ លំនាំដើម</span>'
                : '<span style="color:#15803d; font-weight:700; font-size:0.76rem;">🔒 បានប្ដូរថ្មី</span>';
              const devPrefix = r.deviceType === 'mobile' ? '📱 ' : (r.deviceType === 'tablet' ? '📲 ' : (r.deviceType === 'desktop' ? '💻 ' : ''));
              return `
                <tr>
                  <td>${i + 1}</td>
                  <td>
                    <div style="font-weight:700; color:#0f172a;">${esc(r.displayName)}</div>
                    <div style="font-size:0.74rem; color:#64748b;">@${esc(r.username)}</div>
                  </td>
                  <td style="font-size:0.82rem; color:#334155;">${esc(r.phone || '-')}</td>
                  <td>${esc(getRoleLabel(r.role))}</td>
                  <td>${statusBadge}</td>
                  <td>${pwBadge}</td>
                  <td style="font-weight:600; color:#334155;">${esc(devPrefix + r.deviceLabel)}</td>
                  <td>
                    ${r.lastAt
                      ? `<div style="font-weight:700; color:${r.isOnline ? '#15803d' : '#334155'};">${esc(formatRelativeTime(r.lastAt))}</div><div style="font-size:0.72rem; color:#94a3b8;">${esc(formatClock(r.lastAt))}</div>`
                      : '<span style="color:#94a3b8;">—</span>'}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    body.querySelectorAll('[data-ufilter]').forEach(b => {
      b.addEventListener('click', () => {
        usageFilter = b.dataset.ufilter;
        renderUsageTab(containerId);
      });
    });
    const srch = body.querySelector('#inpUsageSearch');
    if (srch) {
      srch.addEventListener('input', () => {
        usageSearchQuery = srch.value;
        renderUsageTab(containerId);
        const again = document.getElementById(containerId)?.querySelector('#inpUsageSearch');
        if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
      });
    }
    const refBtn = body.querySelector('#btnRefreshUsageNow');
    if (refBtn) {
      refBtn.addEventListener('click', async () => {
        refBtn.disabled = true;
        await refreshUsageData(containerId);
        refBtn.disabled = false;
      });
    }
  }

  function openMonitorModal() {
    if (!isAdminNow()) return;
    injectStylesAndModal();
    const modal = document.getElementById('smsActiveUsersModal');
    if (modal) modal.classList.add('open');
    renderIntoContainer('smsActiveUsersModalBody');
    fetchPresenceFromCloud();
  }

  function initActivePresence() {
    injectStylesAndModal();
    const btn = document.getElementById('btnActiveUsersMonitor');
    if (btn) {
      btn.addEventListener('click', openMonitorModal);
    }

    // Hook logout so device marks itself offline immediately
    const app = window.app;
    if (app && typeof app.logoutCurrentUser === 'function' && !app._presenceLogoutHooked) {
      app._presenceLogoutHooked = true;
      const origLogout = app.logoutCurrentUser.bind(app);
      app.logoutCurrentUser = function () {
        sendPresenceHeartbeat({ offline: true });
        return origLogout();
      };
    }

    setTimeout(() => {
      updateHeaderPillUI();
      sendPresenceHeartbeat();
      if (isAdminNow()) fetchPresenceFromCloud();
    }, 1500);

    clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendPresenceHeartbeat();
      }
    }, HEARTBEAT_MS);

    clearInterval(pollTimer);
    pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && isAdminNow()) {
        fetchPresenceFromCloud();
      }
    }, 15000);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        sendPresenceHeartbeat();
        if (isAdminNow()) fetchPresenceFromCloud();
      }
    });

    window.SMSActivePresence = {
      sendPresenceHeartbeat,
      fetchPresenceFromCloud,
      renderIntoContainer,
      renderUsageTab,
      refreshUsageData,
      openMonitorModal,
      updateHeaderPillUI
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initActivePresence, 400);
  });
})();
