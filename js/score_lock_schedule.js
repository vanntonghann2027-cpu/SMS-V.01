/* ==========================================================================
   SMS Cambodia - Admin Score Lock & Validity Date Schedule (SIS Style)
   Allows Admin to lock/unlock and set start/end validity dates per
   Class x Subject x Month, and syncs directly to Supabase `sms_app_state`
   under key `score_lock_schedule_meta` for instant enforcement on Mobile!
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'sms_score_lock_schedule_v1';

  const SEMESTERS = {
    sem1: {
      label: 'ឆមាសទី ១',
      periods: [
        { key: 'm11', label: 'វិច្ឆិកា' },
        { key: 'm12', label: 'ធ្នូ' },
        { key: 'm01', label: 'មករា' },
        { key: 'm02', label: 'កុម្ភៈ' },
        { key: 'sem1_exam', label: 'ប្រឡងឆមាស១' }
      ]
    },
    sem2: {
      label: 'ឆមាសទី ២',
      periods: [
        { key: 'm04', label: 'មេសា' },
        { key: 'm05', label: 'ឧសភា' },
        { key: 'm06', label: 'មិថុនា' },
        { key: 'sem2_exam', label: 'ប្រឡងឆមាស២' }
      ]
    }
  };

  const KHMER_MONTHS = [
    'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
    'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'
  ];
  const KHMER_WEEKDAYS = ['អា', 'ច', 'អ', 'ព', 'ព្រ', 'សុ', 'ស'];

  // 10 Core subjects: ភាសាខ្មែរ, គណិត, រូប, គីមី, ជីវ, ផែនដី, ភូមិ, ប្រវត្តិ, សីលធម៌-ពលរដ្ឋ, ភាសាបរទេស
  const CORE_SUBJECT_CODES = new Set([
    'kh', 'kh_dict', 'kh_essay', 'dictation', 'essay',
    'math', 'phy', 'chem', 'bio',
    'geo_env', 'earth',
    'geo', 'his', 'hist',
    'moral', 'civics',
    'eng', 'lag', 'fr'
  ]);

  function isCoreSubjectCode(subCode) {
    return CORE_SUBJECT_CODES.has(String(subCode || '').trim().toLowerCase());
  }

  let scheduleData = { byClass: {}, secretScoreEntryEnabled: true, score20EntryEnabled: true, nonCoreEntryEnabled: false, nonCoreScore20Enabled: false, updatedAt: '' };
  let activeSemester = 'sem1';

  function formatIsoDisplay(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  function formatRangeText(startDate, endDate) {
    if (startDate && endDate) return `${formatIsoDisplay(startDate)} - ${formatIsoDisplay(endDate)}`;
    if (startDate) return formatIsoDisplay(startDate);
    return '';
  }

  function pad2(n) {
    return n < 10 ? `0${n}` : String(n);
  }

  function toIsoDate(year, month0, day) {
    return `${year}-${pad2(month0 + 1)}-${pad2(day)}`;
  }

  function getIsoWeekNumber(dateObj) {
    const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }

  function injectScoreLockStyles() {
    if (document.getElementById('slsModernStyles')) return;
    const style = document.createElement('style');
    style.id = 'slsModernStyles';
    style.textContent = `
      .sls-month-header-btn {
        cursor: pointer;
        user-select: none;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .sls-month-header-btn:hover {
        background: #dbeafe !important;
        color: #1d4ed8 !important;
      }
      .sls-cell-wrap {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.15rem 0.2rem;
      }
      .sls-cell-lock-btn {
        border: none;
        background: transparent;
        cursor: pointer;
        padding: 0.2rem;
        border-radius: 6px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.2rem;
        transition: transform 0.12s ease, background 0.12s ease;
        flex-shrink: 0;
      }
      .sls-cell-lock-btn:hover {
        background: rgba(15, 23, 42, 0.06);
        transform: scale(1.08);
      }
      .sls-range-input {
        width: 100%;
        min-width: 155px;
        padding: 0.42rem 0.6rem;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 0.78rem;
        font-family: inherit;
        color: #334155;
        background: #ffffff;
        cursor: pointer;
        outline: none;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }
      .sls-range-input::placeholder {
        color: #94a3b8;
      }
      .sls-range-input:hover,
      .sls-range-input:focus {
        border-color: #2563eb;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
      }
      .sls-cal-popover {
        position: fixed;
        z-index: 10050;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        box-shadow: 0 18px 42px rgba(15, 23, 42, 0.22);
        padding: 0.85rem 1rem 0.75rem;
        display: none;
        width: 560px;
        max-width: calc(100vw - 20px);
        font-family: inherit;
      }
      .sls-cal-popover.open { display: block; }
      .sls-cal-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 0.65rem;
        padding: 0 0.25rem;
      }
      .sls-cal-nav-btn {
        border: none;
        background: transparent;
        color: #0f172a;
        font-size: 1.15rem;
        font-weight: 700;
        width: 30px;
        height: 30px;
        border-radius: 6px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .sls-cal-nav-btn:hover { background: #f1f5f9; }
      .sls-cal-titles {
        flex: 1;
        display: grid;
        grid-template-columns: 1fr 1fr;
        text-align: center;
        font-weight: 700;
        font-size: 0.94rem;
        color: #0f172a;
      }
      .sls-cal-months {
        display: grid;
        grid-template-columns: 1fr 1fr;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        overflow: hidden;
      }
      .sls-cal-month {
        padding: 0.5rem 0.55rem;
      }
      .sls-cal-month:first-child {
        border-right: 1px solid #e2e8f0;
      }
      .sls-cal-grid {
        display: grid;
        grid-template-columns: 28px repeat(7, 1fr);
        row-gap: 2px;
        align-items: center;
        text-align: center;
      }
      .sls-cal-dow {
        font-size: 0.78rem;
        font-weight: 700;
        color: #64748b;
        padding: 0.25rem 0;
      }
      .sls-cal-wk {
        font-size: 0.76rem;
        font-weight: 600;
        color: #22c55e;
        padding: 0.25rem 0;
      }
      .sls-cal-day {
        border: none;
        background: transparent;
        height: 30px;
        font-size: 0.82rem;
        font-family: Inter, inherit;
        color: #1e293b;
        cursor: pointer;
        border-radius: 6px;
        transition: background 0.1s ease, color 0.1s ease;
      }
      .sls-cal-day:hover { background: #e0f2fe; color: #0369a1; }
      .sls-cal-day.is-other { color: #cbd5e1; }
      .sls-cal-day.is-in-range { background: #dbeafe; color: #1e40af; border-radius: 0; }
      .sls-cal-day.is-start,
      .sls-cal-day.is-end {
        background: #1d4ed8 !important;
        color: #ffffff !important;
        font-weight: 700;
        border-radius: 6px;
      }
      .sls-cal-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 0.65rem;
        padding-top: 0.5rem;
        border-top: 1px solid #f1f5f9;
        font-size: 0.78rem;
        color: #475569;
      }
      .sls-bulk-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.48);
        z-index: 10020;
        display: none;
        align-items: flex-start;
        justify-content: center;
        padding-top: 7vh;
      }
      .sls-bulk-backdrop.open { display: flex; }
      .sls-bulk-card {
        background: #ffffff;
        border-radius: 12px;
        width: 100%;
        max-width: 560px;
        box-shadow: 0 22px 50px rgba(15, 23, 42, 0.25);
        overflow: hidden;
      }
      .sls-bulk-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 1rem 1.25rem;
        border-bottom: 1px solid #e2e8f0;
      }
      .sls-bulk-header h3 {
        margin: 0;
        font-size: 1.05rem;
        color: #0f172a;
        font-weight: 700;
      }
      .sls-bulk-body {
        padding: 1.1rem 1.25rem;
        display: grid;
        grid-template-columns: 1fr 1.35fr;
        gap: 0.9rem 1.25rem;
        align-items: start;
      }
      .sls-bulk-footer {
        display: flex;
        justify-content: flex-end;
        gap: 0.55rem;
        padding: 0.85rem 1.25rem;
        background: #f8fafc;
        border-top: 1px solid #e2e8f0;
      }
      @media (max-width: 640px) {
        .sls-cal-months { grid-template-columns: 1fr; }
        .sls-cal-month:first-child { border-right: none; border-bottom: 1px solid #e2e8f0; }
        .sls-cal-titles { grid-template-columns: 1fr; }
        .sls-bulk-body { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ---- Dual-Month Khmer Calendar Range Picker Popover ---- */
  const calState = {
    viewYear: new Date().getFullYear(),
    viewMonth0: new Date().getMonth(),
    startDate: '',
    endDate: '',
    hoverDate: '',
    pickingEnd: false,
    anchorEl: null,
    onSelect: null
  };

  function ensureCalendarPopover() {
    let pop = document.getElementById('slsDualCalendarPopover');
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'slsDualCalendarPopover';
    pop.className = 'sls-cal-popover';
    document.body.appendChild(pop);

    document.addEventListener('mousedown', (e) => {
      if (!pop.classList.contains('open')) return;
      if (pop.contains(e.target)) return;
      if (calState.anchorEl && calState.anchorEl.contains(e.target)) return;
      closeCalendarPopover();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && pop.classList.contains('open')) closeCalendarPopover();
    });
    return pop;
  }

  function closeCalendarPopover() {
    const pop = document.getElementById('slsDualCalendarPopover');
    if (pop) pop.classList.remove('open');
    calState.anchorEl = null;
    calState.pickingEnd = false;
    calState.hoverDate = '';
  }

  function buildSingleMonthHtml(year, month0) {
    const firstDay = new Date(year, month0, 1);
    const startDow = firstDay.getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(year, month0 + 1, 0).getDate();
    const prevMonthDays = new Date(year, month0, 0).getDate();

    const cells = [];
    // Leading days from previous month
    for (let i = startDow - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const dt = new Date(year, month0 - 1, d);
      cells.push({ iso: toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate()), day: d, other: true, dt });
    }
    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month0, d);
      cells.push({ iso: toIsoDate(year, month0, d), day: d, other: false, dt });
    }
    // Trailing days to complete 6 rows (42 cells)
    let nextDay = 1;
    while (cells.length < 42) {
      const dt = new Date(year, month0 + 1, nextDay);
      cells.push({ iso: toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate()), day: nextDay, other: true, dt });
      nextDay++;
    }

    const rangeA = calState.startDate;
    const rangeB = calState.pickingEnd && calState.hoverDate ? calState.hoverDate : calState.endDate;
    const lo = (rangeA && rangeB) ? (rangeA <= rangeB ? rangeA : rangeB) : rangeA;
    const hi = (rangeA && rangeB) ? (rangeA <= rangeB ? rangeB : rangeA) : rangeA;

    let html = '<div class="sls-cal-month"><div class="sls-cal-grid">';
    html += '<div></div>' + KHMER_WEEKDAYS.map(w => `<div class="sls-cal-dow">${w}</div>`).join('');

    for (let row = 0; row < 6; row++) {
      const rowCells = cells.slice(row * 7, row * 7 + 7);
      const wkNum = getIsoWeekNumber(rowCells[3].dt);
      html += `<div class="sls-cal-wk">${wkNum}</div>`;
      rowCells.forEach(c => {
        const cls = ['sls-cal-day'];
        if (c.other) cls.push('is-other');
        if (lo && hi && !c.other) {
          if (c.iso === lo) cls.push('is-start');
          else if (c.iso === hi) cls.push('is-end');
          else if (c.iso > lo && c.iso < hi) cls.push('is-in-range');
        }
        html += `<button type="button" class="${cls.join(' ')}" data-iso="${c.iso}">${c.day}</button>`;
      });
    }
    html += '</div></div>';
    return html;
  }

  function updateCalendarHoverHighlight() {
    const pop = document.getElementById('slsDualCalendarPopover');
    if (!pop) return;
    const rangeA = calState.startDate;
    const rangeB = calState.pickingEnd && calState.hoverDate ? calState.hoverDate : calState.endDate;
    const lo = (rangeA && rangeB) ? (rangeA <= rangeB ? rangeA : rangeB) : rangeA;
    const hi = (rangeA && rangeB) ? (rangeA <= rangeB ? rangeB : rangeA) : rangeA;

    pop.querySelectorAll('.sls-cal-day').forEach(btn => {
      if (btn.classList.contains('is-other')) return;
      const iso = btn.dataset.iso;
      btn.classList.remove('is-start', 'is-end', 'is-in-range');
      if (lo && hi) {
        if (iso === lo) btn.classList.add('is-start');
        else if (iso === hi) btn.classList.add('is-end');
        else if (iso > lo && iso < hi) btn.classList.add('is-in-range');
      }
    });
  }

  function renderCalendarPopover() {
    const pop = ensureCalendarPopover();
    const y1 = calState.viewYear;
    const m1 = calState.viewMonth0;
    const nextDt = new Date(y1, m1 + 1, 1);
    const y2 = nextDt.getFullYear();
    const m2 = nextDt.getMonth();

    const preview = calState.startDate
      ? (calState.endDate
        ? `ជួរកាលបរិច្ឆេទ៖ <strong>${formatRangeText(calState.startDate, calState.endDate)}</strong>`
        : `ថ្ងៃចាប់ផ្ដើម៖ <strong>${formatIsoDisplay(calState.startDate)}</strong> — សូមជ្រើសថ្ងៃផុតកំណត់`)
      : 'សូមចុចជ្រើសថ្ងៃចាប់ផ្ដើម និងថ្ងៃផុតកំណត់';

    pop.innerHTML = `
      <div class="sls-cal-topbar">
        <button type="button" class="sls-cal-nav-btn" id="slsCalPrev" title="ខែមុន">&#8249;</button>
        <div class="sls-cal-titles">
          <div>${KHMER_MONTHS[m1]} &nbsp;&nbsp; ${y1}</div>
          <div>${KHMER_MONTHS[m2]} &nbsp;&nbsp; ${y2}</div>
        </div>
        <button type="button" class="sls-cal-nav-btn" id="slsCalNext" title="ខែបន្ទាប់">&#8250;</button>
      </div>
      <div class="sls-cal-months">
        ${buildSingleMonthHtml(y1, m1)}
        ${buildSingleMonthHtml(y2, m2)}
      </div>
      <div class="sls-cal-footer">
        <div>${preview}</div>
        <div style="display:flex; gap:0.4rem;">
          <button type="button" id="slsCalClear" style="border:1px solid #cbd5e1; background:#fff; color:#475569; padding:0.25rem 0.65rem; border-radius:6px; font-size:0.76rem; font-weight:700; cursor:pointer; font-family:inherit;">សម្អាត</button>
          <button type="button" id="slsCalClose" style="border:none; background:#1d4ed8; color:#fff; padding:0.25rem 0.7rem; border-radius:6px; font-size:0.76rem; font-weight:700; cursor:pointer; font-family:inherit;">បិទ</button>
        </div>
      </div>
    `;

    pop.querySelector('#slsCalPrev').addEventListener('click', () => {
      const d = new Date(calState.viewYear, calState.viewMonth0 - 1, 1);
      calState.viewYear = d.getFullYear();
      calState.viewMonth0 = d.getMonth();
      renderCalendarPopover();
    });
    pop.querySelector('#slsCalNext').addEventListener('click', () => {
      const d = new Date(calState.viewYear, calState.viewMonth0 + 1, 1);
      calState.viewYear = d.getFullYear();
      calState.viewMonth0 = d.getMonth();
      renderCalendarPopover();
    });
    pop.querySelector('#slsCalClear').addEventListener('click', () => {
      calState.startDate = '';
      calState.endDate = '';
      calState.pickingEnd = false;
      if (typeof calState.onSelect === 'function') calState.onSelect('', '');
      closeCalendarPopover();
    });
    pop.querySelector('#slsCalClose').addEventListener('click', () => closeCalendarPopover());

    pop.querySelectorAll('.sls-cal-day').forEach(btn => {
      btn.addEventListener('mouseenter', () => {
        if (calState.pickingEnd) {
          calState.hoverDate = btn.dataset.iso;
          updateCalendarHoverHighlight();
        }
      });
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const picked = btn.dataset.iso;
        if (!calState.pickingEnd) {
          calState.startDate = picked;
          calState.endDate = '';
          calState.hoverDate = picked;
          calState.pickingEnd = true;
          renderCalendarPopover();
        } else {
          const s = picked < calState.startDate ? picked : calState.startDate;
          const eDate = picked < calState.startDate ? calState.startDate : picked;
          calState.startDate = s;
          calState.endDate = eDate;
          calState.pickingEnd = false;
          calState.hoverDate = '';
          if (typeof calState.onSelect === 'function') calState.onSelect(s, eDate);
          closeCalendarPopover();
        }
      });
    });
  }

  function openCalendarPopover(anchorEl, initStart, initEnd, onSelect) {
    const pop = ensureCalendarPopover();
    calState.anchorEl = anchorEl;
    calState.startDate = initStart || '';
    calState.endDate = initEnd || '';
    calState.pickingEnd = false;
    calState.hoverDate = '';
    calState.onSelect = onSelect;

    if (initStart && /^\d{4}-\d{2}-\d{2}$/.test(initStart)) {
      const [y, m] = initStart.split('-').map(Number);
      calState.viewYear = y;
      calState.viewMonth0 = m - 1;
    } else {
      const now = new Date();
      calState.viewYear = now.getFullYear();
      calState.viewMonth0 = now.getMonth();
    }

    renderCalendarPopover();
    pop.classList.add('open');

    // Smart viewport positioning below or above anchorEl
    const rect = anchorEl.getBoundingClientRect();
    const popW = pop.offsetWidth || 560;
    const popH = pop.offsetHeight || 340;
    let left = rect.left;
    if (left + popW > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popW - 12);
    }
    let top = rect.bottom + 6;
    if (top + popH > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popH - 6);
    }
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  /* ---- Bulk Month Config Modal (Click Month Header -> Apply to ALL Subjects) ---- */
  let bulkMonthCtx = null;

  function ensureBulkMonthModal() {
    let backdrop = document.getElementById('slsBulkMonthModal');
    if (backdrop) return backdrop;
    backdrop = document.createElement('div');
    backdrop.id = 'slsBulkMonthModal';
    backdrop.className = 'sls-bulk-backdrop';
    backdrop.innerHTML = `
      <div class="sls-bulk-card">
        <div class="sls-bulk-header">
          <h3>ការកំណត់រចនាសម្ព័ន្ធចាក់សោពិន្ទុ</h3>
          <button type="button" id="btnCloseSlsBulkModal" style="border:none; background:none; font-size:1.35rem; color:#64748b; cursor:pointer;">&times;</button>
        </div>
        <div class="sls-bulk-body">
          <div style="font-size:0.9rem; color:#334155;">ឆមាស៖ <strong id="slsBulkSemNum">1</strong></div>
          <div style="font-size:0.9rem; color:#334155;">ពិន្ទុប្រឡង៖ <strong id="slsBulkPeriodLabel">ធ្នូ</strong></div>

          <label style="display:inline-flex; align-items:center; gap:0.55rem; font-size:0.9rem; color:#1e293b; cursor:pointer; padding-top:0.35rem;">
            <span>ចាក់សោពិន្ទុបញ្ចូល</span>
            <input type="checkbox" id="chkSlsBulkLocked" style="width:18px; height:18px; accent-color:#dc2626; cursor:pointer;" />
          </label>

          <div>
            <div style="font-size:0.86rem; color:#334155; margin-bottom:0.35rem;">ពិន្ទុបញ្ចូលកាលបរិច្ឆេទ</div>
            <input type="text" id="inpSlsBulkDateRange" class="sls-range-input" readonly placeholder="ពិន្ទុបញ្ចូលកាលបរិច្ឆេទជួរ" />
          </div>
        </div>
        <div class="sls-bulk-footer">
          <button type="button" id="btnCancelSlsBulkModal" class="btn btn-outline" style="padding:0.45rem 0.95rem; border-radius:7px; font-weight:700;">បោះបង់</button>
          <button type="button" id="btnApplySlsBulkModal" class="btn btn-primary" style="padding:0.45rem 1.1rem; border-radius:7px; font-weight:700; background:#1d4ed8; border:none; color:#fff;">
            <i class="ri-check-double-line"></i> អនុវត្តគ្រប់មុខវិជ្ជា
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const closeBulk = () => {
      closeCalendarPopover();
      backdrop.classList.remove('open');
      bulkMonthCtx = null;
    };

    backdrop.querySelector('#btnCloseSlsBulkModal').addEventListener('click', closeBulk);
    backdrop.querySelector('#btnCancelSlsBulkModal').addEventListener('click', closeBulk);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeBulk();
    });

    const rangeInp = backdrop.querySelector('#inpSlsBulkDateRange');
    rangeInp.addEventListener('click', () => {
      if (!bulkMonthCtx) return;
      openCalendarPopover(rangeInp, bulkMonthCtx.startDate, bulkMonthCtx.endDate, (s, e) => {
        bulkMonthCtx.startDate = s;
        bulkMonthCtx.endDate = e;
        rangeInp.value = formatRangeText(s, e);
      });
    });

    backdrop.querySelector('#btnApplySlsBulkModal').addEventListener('click', () => {
      if (!bulkMonthCtx) return;
      const locked = backdrop.querySelector('#chkSlsBulkLocked').checked;
      const { className, subjects, periodKey, periodLabel, startDate, endDate } = bulkMonthCtx;
      subjects.forEach(sub => {
        setRule(className, sub.code, periodKey, { locked, startDate, endDate });
      });
      closeBulk();
      renderMatrixTable();
      if (window.app && typeof window.app.showToast === 'function') {
        const statusTxt = locked ? 'ចាក់សោ' : 'បើកបញ្ចូលពិន្ទុ';
        const rangeTxt = startDate && endDate ? ` (${formatRangeText(startDate, endDate)})` : '';
        window.app.showToast(`បានកំណត់ «${statusTxt}»${rangeTxt} ជូនគ្រប់មុខវិជ្ជា (${subjects.length} មុខវិជ្ជា) ក្នុងខែ${periodLabel}! សូមចុច «រក្សាទុក»។`, 'success');
      }
    });

    return backdrop;
  }

  function openBulkMonthModal(className, subjects, periodKey, periodLabel) {
    const backdrop = ensureBulkMonthModal();
    const rules = subjects.map(sub => getRule(className, sub.code, periodKey));
    const allLocked = rules.length > 0 && rules.every(r => r.locked);
    const firstWithDates = rules.find(r => r.startDate || r.endDate);

    bulkMonthCtx = {
      className,
      subjects,
      periodKey,
      periodLabel,
      startDate: firstWithDates ? firstWithDates.startDate : '',
      endDate: firstWithDates ? firstWithDates.endDate : ''
    };

    backdrop.querySelector('#slsBulkSemNum').textContent = activeSemester === 'sem2' ? '2' : '1';
    backdrop.querySelector('#slsBulkPeriodLabel').textContent = periodLabel;
    backdrop.querySelector('#chkSlsBulkLocked').checked = allLocked;
    backdrop.querySelector('#inpSlsBulkDateRange').value = formatRangeText(bulkMonthCtx.startDate, bulkMonthCtx.endDate);
    backdrop.classList.add('open');
  }

  function isSecretScoreEntryEnabled() {
    return scheduleData.secretScoreEntryEnabled !== false;
  }

  function isScore20EntryEnabled() {
    return scheduleData.score20EntryEnabled !== false;
  }

  function isNonCoreEntryEnabled() {
    return Boolean(scheduleData.nonCoreEntryEnabled);
  }

  function isNonCoreScore20Enabled() {
    return Boolean(scheduleData.nonCoreScore20Enabled);
  }

  function updateNonCoreScore20ToggleUI() {
    const enabled = isNonCoreScore20Enabled();
    const bar = document.getElementById('slsNonCoreScore20ToggleBar');
    const icon = document.getElementById('slsNonCoreScore20Icon');
    const desc = document.getElementById('slsNonCoreScore20StatusDesc');
    const modalBtn = document.getElementById('btnToggleNonCoreScore20Modal');
    if (bar) {
      bar.style.background = enabled ? '#fefce8' : '#fef2f2';
      bar.style.borderColor = enabled ? '#fde047' : '#fca5a5';
    }
    if (icon) {
      icon.style.background = enabled ? '#fef9c3' : '#fee2e2';
      icon.style.color = enabled ? '#a16207' : '#dc2626';
      icon.innerHTML = enabled ? '<i class="ri-percent-line"></i>' : '<i class="ri-lock-2-fill"></i>';
    }
    if (desc) {
      desc.style.color = enabled ? '#a16207' : '#b91c1c';
      desc.textContent = enabled
        ? '● កំពុងបើក — មុខវិជ្ជាក្រៅគោល (ICT, គេហវិទ្យា, អប់រំកាយ, បំណិនជីវិត...) ប្រើពិន្ទុ ២០% + ប្រឡង (៨០%)'
        : '● បានបិទ — មុខវិជ្ជាក្រៅគោលប្រើពិន្ទុ ១០០% សុទ្ធ (មិនបូក ២០% និងមិនបង្ហាញផ្ទាំង ២០% លើទូរស័ព្ទ)';
    }
    if (modalBtn) {
      modalBtn.style.background = enabled ? '#dc2626' : '#16a34a';
      modalBtn.style.color = '#fff';
      modalBtn.innerHTML = enabled
        ? '<i class="ri-lock-2-fill"></i> <span>បិទ ២០% មុខវិជ្ជាក្រៅគោល</span>'
        : '<i class="ri-lock-unlock-line"></i> <span>បើក ២០% មុខវិជ្ជាក្រៅគោល</span>';
    }
  }

  async function setNonCoreScore20Enabled(enabled, opts = {}) {
    const app = window.app;
    if (!opts.silent && app && typeof app.isAdminUser === 'function' && !app.isAdminUser()) {
      app.showToast('មានតែ Admin ប៉ុណ្ណោះដែលអាចបិទ ឬ បើកពិន្ទុ ២០% មុខវិជ្ជាក្រៅគោលបាន!', 'error');
      return false;
    }
    scheduleData.nonCoreScore20Enabled = Boolean(enabled);
    saveLocalSchedule();
    updateNonCoreScore20ToggleUI();
    if (!opts.skipScore20Sync && window.Score20Manager && typeof window.Score20Manager.saveConfig === 'function') {
      window.Score20Manager.saveConfig({ nonCoreEnabled: scheduleData.nonCoreScore20Enabled });
    }
    if (app && typeof app.renderExamSubjectScoresTable === 'function') {
      app.renderExamSubjectScoresTable();
    }
    const ok = await pushScheduleToCloud();
    if (!opts.silent && app && typeof app.showToast === 'function') {
      const msg = scheduleData.nonCoreScore20Enabled
        ? 'បានបើកពិន្ទុ ២០% សម្រាប់មុខវិជ្ជាក្រៅគោល (Desktop & Mobile) ជោគជ័យ!'
        : 'បានបិទពិន្ទុ ២០% សម្រាប់មុខវិជ្ជាក្រៅគោល (Desktop & Mobile) ជោគជ័យ!';
      app.showToast(ok ? msg : `${msg} (រក្សាទុកក្នុងម៉ាស៊ីន)`, scheduleData.nonCoreScore20Enabled ? 'success' : 'warning');
    }
    return true;
  }

  function updateNonCoreToggleUI() {
    const enabled = isNonCoreEntryEnabled();
    const bar = document.getElementById('slsNonCoreEntryToggleBar');
    const icon = document.getElementById('slsNonCoreEntryIcon');
    const desc = document.getElementById('slsNonCoreEntryStatusDesc');
    const modalBtn = document.getElementById('btnToggleNonCoreEntryModal');
    if (bar) {
      bar.style.background = enabled ? '#f0fdf4' : '#fef2f2';
      bar.style.borderColor = enabled ? '#86efac' : '#fca5a5';
    }
    if (icon) {
      icon.style.background = enabled ? '#dcfce7' : '#fee2e2';
      icon.style.color = enabled ? '#15803d' : '#dc2626';
      icon.innerHTML = enabled ? '<i class="ri-book-open-line"></i>' : '<i class="ri-lock-2-fill"></i>';
    }
    if (desc) {
      desc.style.color = enabled ? '#15803d' : '#b91c1c';
      desc.textContent = enabled
        ? '● កំពុងបើក — គ្រូអាចបញ្ចូលពិន្ទុមុខវិជ្ជាក្រៅគោល (ICT, គេហវិទ្យា, អប់រំកាយ, បំណិនជីវិត, សេដ្ឋកិច្ច, សិល្បៈ, កសិកម្ម...) បានភ្លាមៗ'
        : '● បានបិទ — បិទមុខវិជ្ជាក្រៅគោល (មិនប៉ះពាល់មុខវិជ្ជាគោល ១០ មុខវិជ្ជាទេ)';
    }
    if (modalBtn) {
      modalBtn.style.background = enabled ? '#dc2626' : '#16a34a';
      modalBtn.style.color = '#fff';
      modalBtn.innerHTML = enabled
        ? '<i class="ri-lock-2-fill"></i> <span>បិទមុខវិជ្ជាក្រៅគោល</span>'
        : '<i class="ri-lock-unlock-line"></i> <span>បើកមុខវិជ្ជាក្រៅគោល</span>';
    }
  }

  async function setNonCoreEntryEnabled(enabled) {
    const app = window.app;
    if (app && typeof app.isAdminUser === 'function' && !app.isAdminUser()) {
      app.showToast('មានតែ Admin ប៉ុណ្ណោះដែលអាចបិទ ឬ បើកមុខវិជ្ជាក្រៅគោលបាន!', 'error');
      return false;
    }
    scheduleData.nonCoreEntryEnabled = Boolean(enabled);
    saveLocalSchedule();
    updateNonCoreToggleUI();
    renderMatrixTable();
    const ok = await pushScheduleToCloud();
    if (app && typeof app.showToast === 'function') {
      const msg = scheduleData.nonCoreEntryEnabled
        ? 'បានបើកការបញ្ចូលពិន្ទុមុខវិជ្ជាក្រៅគោល (Desktop & Mobile) ជោគជ័យ!'
        : 'បានបិទការបញ្ចូលពិន្ទុមុខវិជ្ជាក្រៅគោល (Desktop & Mobile) ជោគជ័យ!';
      app.showToast(ok ? msg : `${msg} (រក្សាទុកក្នុងម៉ាស៊ីន)`, scheduleData.nonCoreEntryEnabled ? 'success' : 'warning');
    }
    return true;
  }

  function updateScore20ToggleUI() {
    const enabled = isScore20EntryEnabled();
    const bar = document.getElementById('slsScore20EntryToggleBar');
    const icon = document.getElementById('slsScore20EntryIcon');
    const desc = document.getElementById('slsScore20EntryStatusDesc');
    const modalBtn = document.getElementById('btnToggleScore20EntryModal');
    if (bar) {
      bar.style.background = enabled ? '#fefce8' : '#fef2f2';
      bar.style.borderColor = enabled ? '#fde047' : '#fca5a5';
    }
    if (icon) {
      icon.style.background = enabled ? '#fef9c3' : '#fee2e2';
      icon.style.color = enabled ? '#a16207' : '#dc2626';
      icon.innerHTML = enabled ? '<i class="ri-percent-line"></i>' : '<i class="ri-lock-2-fill"></i>';
    }
    if (desc) {
      desc.style.color = enabled ? '#a16207' : '#b91c1c';
      desc.textContent = enabled
        ? '● កំពុងបើក — លោកគ្រូ អ្នកគ្រូអាចបញ្ចូលពិន្ទុ ២០% បាន'
        : '● បានបិទ — បិទមិនឲ្យគ្រូបញ្ចូលពិន្ទុ ២០% (មានតែ Admin)';
    }
    if (modalBtn) {
      modalBtn.style.background = enabled ? '#dc2626' : '#16a34a';
      modalBtn.style.color = '#fff';
      modalBtn.innerHTML = enabled
        ? '<i class="ri-lock-2-fill"></i> <span>បិទការបញ្ចូលពិន្ទុ ២០%</span>'
        : '<i class="ri-lock-unlock-line"></i> <span>បើកការបញ្ចូលពិន្ទុ ២០%</span>';
    }
  }

  async function setScore20EntryEnabled(enabled) {
    const app = window.app;
    if (app && typeof app.isAdminUser === 'function' && !app.isAdminUser()) {
      app.showToast('មានតែ Admin ប៉ុណ្ណោះដែលអាចបិទ ឬ បើកការបញ្ចូលពិន្ទុ ២០% បាន!', 'error');
      return false;
    }
    scheduleData.score20EntryEnabled = Boolean(enabled);
    saveLocalSchedule();
    updateScore20ToggleUI();
    const ok = await pushScheduleToCloud();
    if (app && typeof app.showToast === 'function') {
      const msg = scheduleData.score20EntryEnabled
        ? 'បានបើកការបញ្ចូលពិន្ទុ ២០% (Desktop & Mobile) ជោគជ័យ!'
        : 'បានបិទការបញ្ចូលពិន្ទុ ២០% (Desktop & Mobile) ជោគជ័យ!';
      app.showToast(ok ? msg : `${msg} (រក្សាទុកក្នុងម៉ាស៊ីន)`, scheduleData.score20EntryEnabled ? 'success' : 'warning');
    }
    return true;
  }

  function updateSecretScoreToggleUI() {
    const enabled = isSecretScoreEntryEnabled();

    // 1. Modal toggle bar
    const bar = document.getElementById('slsSecretEntryToggleBar');
    const icon = document.getElementById('slsSecretEntryIcon');
    const desc = document.getElementById('slsSecretEntryStatusDesc');
    const modalBtn = document.getElementById('btnToggleSecretScoreEntryModal');
    if (bar) {
      bar.style.background = enabled ? '#f0fdf4' : '#fef2f2';
      bar.style.borderColor = enabled ? '#86efac' : '#fca5a5';
    }
    if (icon) {
      icon.style.background = enabled ? '#dcfce7' : '#fee2e2';
      icon.style.color = enabled ? '#15803d' : '#dc2626';
      icon.innerHTML = enabled ? '<i class="ri-key-2-line"></i>' : '<i class="ri-lock-2-fill"></i>';
    }
    if (desc) {
      desc.style.color = enabled ? '#15803d' : '#b91c1c';
      desc.textContent = enabled
        ? '● កំពុងបើក — លោកគ្រូ អ្នកគ្រូអាចបញ្ចូលពិន្ទុតាមអក្សរសម្ងាត់បាន'
        : '● បានបិទ — បិទមិនឲ្យគ្រូបញ្ចូលពិន្ទុតាមអក្សរសម្ងាត់ (មានតែ Admin)';
    }
    if (modalBtn) {
      modalBtn.style.background = enabled ? '#dc2626' : '#16a34a';
      modalBtn.style.color = '#fff';
      modalBtn.innerHTML = enabled
        ? '<i class="ri-lock-2-fill"></i> <span>បិទការបញ្ចូលតាមអក្សរសម្ងាត់</span>'
        : '<i class="ri-lock-unlock-line"></i> <span>បើកការបញ្ចូលតាមអក្សរសម្ងាត់</span>';
    }

    // 2. Quick toggle button inside Secret Code Score Entry view (Admin only)
    const quickBtn = document.getElementById('btnToggleSecretScoreEntryQuick');
    if (quickBtn) {
      quickBtn.style.background = enabled ? '#f0fdf4' : '#fef2f2';
      quickBtn.style.color = enabled ? '#15803d' : '#dc2626';
      quickBtn.style.border = enabled ? '1.5px solid #86efac' : '1.5px solid #fca5a5';
      quickBtn.innerHTML = enabled
        ? '<i class="ri-lock-unlock-line"></i> <span>អក្សរសម្ងាត់៖ កំពុងបើក (ចុចដើម្បីបិទ)</span>'
        : '<i class="ri-lock-2-fill"></i> <span>អក្សរសម្ងាត់៖ បានបិទ (ចុចដើម្បីបើក)</span>';
    }
  }

  async function setSecretScoreEntryEnabled(enabled) {
    const app = window.app;
    if (app && typeof app.isAdminUser === 'function' && !app.isAdminUser()) {
      app.showToast('មានតែ Admin ប៉ុណ្ណោះដែលអាចបិទ ឬ បើកការបញ្ចូលពិន្ទុដោយអក្សរសម្ងាត់បាន!', 'error');
      return false;
    }
    scheduleData.secretScoreEntryEnabled = Boolean(enabled);
    saveLocalSchedule();
    updateSecretScoreToggleUI();
    if (app && typeof app.applySidebarPermissions === 'function' && typeof app.getCurrentUserAccount === 'function') {
      const u = app.getCurrentUserAccount();
      if (u) app.applySidebarPermissions(u);
    }
    const ok = await pushScheduleToCloud();
    if (app && typeof app.showToast === 'function') {
      const msg = scheduleData.secretScoreEntryEnabled
        ? 'បានបើកការបញ្ចូលពិន្ទុដោយអក្សរសម្ងាត់ (Desktop & Mobile) ជោគជ័យ!'
        : 'បានបិទការបញ្ចូលពិន្ទុដោយអក្សរសម្ងាត់ (Desktop & Mobile) ជោគជ័យ!';
      app.showToast(ok ? msg : `${msg} (រក្សាទុកក្នុងម៉ាស៊ីន)`, scheduleData.secretScoreEntryEnabled ? 'success' : 'warning');
    }
    return true;
  }

  function loadLocalSchedule() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object' && raw.byClass) {
        scheduleData = { secretScoreEntryEnabled: true, score20EntryEnabled: true, nonCoreEntryEnabled: false, nonCoreScore20Enabled: false, ...raw };
      }
    } catch (_) {}
    return scheduleData;
  }

  function saveLocalSchedule() {
    try {
      scheduleData.updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scheduleData));
    } catch (_) {}
  }

  async function pullScheduleFromCloud() {
    if (!window.app || typeof window.app.supabaseFetch !== 'function') return;
    const cfg = window.app.getSupabaseConfig();
    if (!cfg || !cfg.url || !cfg.key) return;
    try {
      const res = await window.app.supabaseFetch(
        '/rest/v1/sms_app_state?key=eq.score_lock_schedule_meta&select=value',
        { method: 'GET' },
        cfg
      );
      if (res && res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0] && rows[0].value && rows[0].value.byClass) {
          scheduleData = { secretScoreEntryEnabled: true, score20EntryEnabled: true, nonCoreEntryEnabled: false, nonCoreScore20Enabled: false, ...rows[0].value };
          saveLocalSchedule();
          updateSecretScoreToggleUI();
          updateScore20ToggleUI();
          updateNonCoreToggleUI();
          updateNonCoreScore20ToggleUI();
          if (window.Score20Manager && typeof window.Score20Manager.saveConfig === 'function') {
            const curS20 = window.Score20Manager.getConfig();
            if (Boolean(curS20.nonCoreEnabled) !== Boolean(scheduleData.nonCoreScore20Enabled)) {
              window.Score20Manager.saveConfig({ nonCoreEnabled: Boolean(scheduleData.nonCoreScore20Enabled) });
            }
          }
          if (window.app && typeof window.app.applySidebarPermissions === 'function' && typeof window.app.getCurrentUserAccount === 'function') {
            const u = window.app.getCurrentUserAccount();
            if (u) window.app.applySidebarPermissions(u);
          }
        }
      }
    } catch (e) {
      console.warn('pullScheduleFromCloud warning:', e);
    }
  }

  async function pushScheduleToCloud() {
    if (!window.app || typeof window.app.supabaseFetch !== 'function') return false;
    const cfg = window.app.getSupabaseConfig();
    if (!cfg || !cfg.url || !cfg.key) return false;
    const nowIso = new Date().toISOString();
    scheduleData.updatedAt = nowIso;
    try {
      const res = await window.app.supabaseFetch('/rest/v1/sms_app_state?on_conflict=key', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{
          key: 'score_lock_schedule_meta',
          value: scheduleData,
          updated_at: nowIso
        }])
      }, cfg);
      if (res && res.ok) return true;
      const patchRes = await window.app.supabaseFetch('/rest/v1/sms_app_state?key=eq.score_lock_schedule_meta', {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({ value: scheduleData, updated_at: nowIso })
      }, cfg);
      return Boolean(patchRes && patchRes.ok);
    } catch (e) {
      console.warn('pushScheduleToCloud warning:', e);
      return false;
    }
  }

  function getClassesForGrade(gradeKey) {
    const app = window.app;
    if (!app) return [];
    const set = new Set();
    const gNumMatch = String(gradeKey || '').match(/grade_(\d+)/);
    const gNum = gNumMatch ? gNumMatch[1] : '';
    const isSoc = String(gradeKey || '').endsWith('_soc');
    const isSci = String(gradeKey || '').endsWith('_sci');

    // From classSections
    if (Array.isArray(app.classSections)) {
      app.classSections.forEach(cs => {
        const name = String(cs.name || cs.className || cs || '').trim();
        if (!name) return;
        if (cs.gradeKey && cs.gradeKey === gradeKey) {
          set.add(name);
        } else if (gNum && name.startsWith(gNum)) {
          const ct = String(cs.classType || '').toLowerCase();
          if (isSoc && !(/soc|សង្គម|ss/.test(ct))) return;
          if (isSci && (/soc|សង្គម|ss/.test(ct))) return;
          set.add(name);
        }
      });
    }

    // From students list
    if (Array.isArray(app.students)) {
      app.students.forEach(st => {
        if (!st || st.isDeleted) return;
        const cls = String(st.class || st.className || '').trim();
        if (!cls) return;
        if (typeof app.studentMatchesGrade === 'function' && app.studentMatchesGrade(st, gradeKey)) {
          set.add(cls);
        }
      });
    }

    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }

  function getSubjectsForGrade(gradeKey) {
    const app = window.app;
    if (app && app.curriculumConfigs && Array.isArray(app.curriculumConfigs[gradeKey]) && app.curriculumConfigs[gradeKey].length > 0) {
      return app.curriculumConfigs[gradeKey]
        .filter(s => s && s.enabled !== false)
        .map(s => ({ code: s.code, name: s.name || s.code }));
    }
    return [
      { code: 'kh', name: 'ភាសាខ្មែរ' },
      { code: 'math', name: 'គណិតវិទ្យា' },
      { code: 'phy', name: 'រូបវិទ្យា' },
      { code: 'chem', name: 'គីមីវិទ្យា' },
      { code: 'bio', name: 'ជីវវិទ្យា' },
      { code: 'hist', name: 'ប្រវត្តិវិទ្យា' },
      { code: 'geo', name: 'ភូមិវិទ្យា' },
      { code: 'moral', name: 'សីលធម៌-ពលរដ្ឋ' },
      { code: 'earth', name: 'ផែនដីវិទ្យា' },
      { code: 'eng', name: 'ភាសាអង់គ្លេស' }
    ];
  }

  function getRule(className, subCode, periodKey) {
    const r = scheduleData.byClass?.[className]?.[subCode]?.[periodKey];
    if (r && typeof r === 'object') {
      return {
        locked: Boolean(r.locked),
        startDate: r.startDate || '',
        endDate: r.endDate || ''
      };
    }
    // Default locked until Admin explicitly unlocks and sets start/end dates
    return { locked: true, startDate: '', endDate: '' };
  }

  function setRule(className, subCode, periodKey, patch) {
    if (!scheduleData.byClass) scheduleData.byClass = {};
    if (!scheduleData.byClass[className]) scheduleData.byClass[className] = {};
    if (!scheduleData.byClass[className][subCode]) scheduleData.byClass[className][subCode] = {};
    const prev = getRule(className, subCode, periodKey);
    scheduleData.byClass[className][subCode][periodKey] = { ...prev, ...patch };
  }

  function renderMatrixTable() {
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    const headEl = document.getElementById('slsTableHead');
    const bodyEl = document.getElementById('slsTableBody');
    if (!gradeEl || !classEl || !headEl || !bodyEl) return;

    const gradeKey = gradeEl.value || 'grade_9';
    const className = classEl.value || '';
    const sem = SEMESTERS[activeSemester] || SEMESTERS.sem1;
    const subjects = getSubjectsForGrade(gradeKey);

    injectScoreLockStyles();
    headEl.innerHTML = `
      <tr>
        <th rowspan="2" style="width:48px; text-align:center;">ល.រ</th>
        <th rowspan="2" style="min-width:150px;">មុខវិជ្ជា</th>
        <th colspan="${sem.periods.length}" style="text-align:center; background:#eff6ff; color:#1e40af;">${sem.label}</th>
      </tr>
      <tr>
        ${sem.periods.map(p => `
          <th class="sls-month-header-btn" data-period="${p.key}" data-label="${p.label}"
            title="ចុចលើខែនេះដើម្បីកំណត់កាលបរិច្ឆេទ ឬ ចាក់សោគ្រប់មុខវិជ្ជាតែម្តង"
            style="text-align:center; min-width:205px;">
            <span>${p.label}</span>
            <i class="ri-calendar-event-line" style="font-size:0.82rem; margin-left:4px; opacity:0.65;"></i>
          </th>
        `).join('')}
      </tr>
    `;

    headEl.querySelectorAll('.sls-month-header-btn').forEach(th => {
      th.addEventListener('click', () => {
        if (!className) return;
        openBulkMonthModal(className, subjects, th.dataset.period, th.dataset.label);
      });
    });

    if (!className) {
      bodyEl.innerHTML = `<tr><td colspan="${sem.periods.length + 2}" style="text-align:center; padding:1.5rem; color:#64748b;">មិនទាន់មានថ្នាក់រៀនក្នុងកម្រិតនេះទេ។</td></tr>`;
      return;
    }

    bodyEl.innerHTML = subjects.map((sub, idx) => `
      <tr>
        <td style="text-align:center; font-weight:700;">${idx + 1}</td>
        <td style="font-weight:700; color:#0f172a;">${sub.name}</td>
        ${sem.periods.map(p => {
          const rule = getRule(className, sub.code, p.key);
          const lockColor = rule.locked ? '#dc2626' : '#16a34a';
          const lockIcon = rule.locked ? 'ri-lock-2-fill' : 'ri-lock-unlock-fill';
          const lockTitle = rule.locked ? 'បានចាក់សោ (ចុចដើម្បីបើក)' : 'កំពុងបើក (ចុចដើម្បីចាក់សោ)';
          const rangeTxt = formatRangeText(rule.startDate, rule.endDate);
          return `
            <td style="padding:0.45rem 0.5rem;">
              <div class="sls-cell-wrap">
                <button type="button" class="sls-cell-lock-btn sls-lock-toggle" data-sub="${sub.code}" data-period="${p.key}"
                  title="${lockTitle}" style="color:${lockColor};">
                  <i class="${lockIcon}"></i>
                </button>
                <input type="text" class="sls-range-input" data-sub="${sub.code}" data-period="${p.key}"
                  value="${rangeTxt}" readonly placeholder="ពិន្ទុបញ្ចូលកាលបរិច្ឆេទជួរ"
                  title="${rangeTxt || 'ចុចដើម្បីជ្រើសជួរកាលបរិច្ឆេទ'}" />
              </div>
            </td>
          `;
        }).join('')}
      </tr>
    `).join('');

    bodyEl.querySelectorAll('.sls-lock-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = btn.dataset.sub;
        const period = btn.dataset.period;
        const cur = getRule(className, sub, period);
        setRule(className, sub, period, { locked: !cur.locked });
        renderMatrixTable();
      });
    });

    bodyEl.querySelectorAll('.sls-range-input').forEach(inp => {
      inp.addEventListener('click', () => {
        const sub = inp.dataset.sub;
        const period = inp.dataset.period;
        const cur = getRule(className, sub, period);
        openCalendarPopover(inp, cur.startDate, cur.endDate, (s, e) => {
          setRule(className, sub, period, { startDate: s, endDate: e });
          inp.value = formatRangeText(s, e);
        });
      });
    });
  }

  function populateClassDropdown() {
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    if (!gradeEl || !classEl) return;
    const classes = getClassesForGrade(gradeEl.value);
    classEl.innerHTML = classes.length
      ? classes.map(c => `<option value="${c}">${c}</option>`).join('')
      : '<option value="">គ្មានថ្នាក់</option>';
    renderMatrixTable();
  }

  function applyBulkLock(lockedVal) {
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    if (!gradeEl || !classEl || !classEl.value) return;
    const sem = SEMESTERS[activeSemester] || SEMESTERS.sem1;
    const subjects = getSubjectsForGrade(gradeEl.value);
    subjects.forEach(sub => {
      sem.periods.forEach(p => {
        setRule(classEl.value, sub.code, p.key, { locked: lockedVal });
      });
    });
    renderMatrixTable();
  }

  async function handleSaveSchedule() {
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    const applyAllEl = document.getElementById('slsApplyAllSameGrade');
    const saveBtn = document.getElementById('btnSaveScoreLockSchedule');
    if (!gradeEl || !classEl || !classEl.value) return;

    const sourceClass = classEl.value;
    if (applyAllEl && applyAllEl.checked) {
      const siblingClasses = getClassesForGrade(gradeEl.value);
      const sourceObj = JSON.parse(JSON.stringify(scheduleData.byClass[sourceClass] || {}));
      siblingClasses.forEach(cls => {
        scheduleData.byClass[cls] = JSON.parse(JSON.stringify(sourceObj));
      });
    }

    saveLocalSchedule();
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<i class="ri-loader-4-line"></i> កំពុងរក្សាទុក...';
    }
    try {
      await pushScheduleToCloud();
      if (window.app && typeof window.app.showToast === 'function') {
        window.app.showToast('រក្សាទុកការកំណត់ចាក់សោពិន្ទុជោគជ័យ!', 'success');
      }
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = '<i class="ri-save-line"></i> រក្សាទុក';
      }
    }
  }

  const SUB_LOCK_ALIASES = {
    kh_dict: ['kh_dict', 'kh'],
    kh_essay: ['kh_essay', 'kh'],
    hist: ['hist', 'his'],
    his: ['his', 'hist'],
    civics: ['civics', 'moral'],
    moral: ['moral', 'civics'],
    lag: ['lag', 'eng'],
    eng: ['eng', 'lag']
  };

  function getSubjectLockStatus(className, subCode, periodKey, isAdmin = false) {
    if (isAdmin) return { isLocked: false, reason: '', startDate: '', endDate: '' };
    // Non-core subjects (outside the 9 core subjects) follow the dedicated Non-Core toggle
    if (!isCoreSubjectCode(subCode)) {
      if (isNonCoreEntryEnabled()) {
        return { isLocked: false, reason: '', startDate: '', endDate: '' };
      }
      return {
        isLocked: true,
        reason: '🔒 ការបញ្ចូលពិន្ទុមុខវិជ្ជាក្រៅពីមុខវិជ្ជាគោល ត្រូវបានបិទដោយ Admin',
        startDate: '',
        endDate: ''
      };
    }
    const cls = String(className || '').trim();
    const byClass = (scheduleData && scheduleData.byClass) || {};
    const classRules = byClass[cls] || byClass[cls.toUpperCase()] || {};
    const candidates = SUB_LOCK_ALIASES[subCode] || [subCode];
    let rule = null;
    for (const c of candidates) {
      if (classRules[c] && classRules[c][periodKey]) {
        rule = classRules[c][periodKey];
        break;
      }
    }
    if (!rule || rule.locked) {
      return {
        isLocked: true,
        reason: 'មុខវិជ្ជានេះត្រូវបានចាក់សោដោយ Admin',
        startDate: (rule && rule.startDate) || '',
        endDate: (rule && rule.endDate) || ''
      };
    }
    if (!rule.startDate || !rule.endDate) {
      return {
        isLocked: true,
        reason: 'Admin មិនទាន់កំណត់កាលបរិច្ឆេទបញ្ចូលពិន្ទុ',
        startDate: rule.startDate || '',
        endDate: rule.endDate || ''
      };
    }
    const today = new Date().toISOString().slice(0, 10);
    if (today < rule.startDate) {
      return {
        isLocked: true,
        reason: `មិនទាន់ដល់កាលបរិច្ឆេទបញ្ចូលពិន្ទុ (ចាប់ផ្ដើម ${rule.startDate})`,
        startDate: rule.startDate,
        endDate: rule.endDate
      };
    }
    if (today > rule.endDate) {
      return {
        isLocked: true,
        reason: `ផុតកាលបរិច្ឆេទបញ្ចូលពិន្ទុហើយ (ផុតកំណត់ ${rule.endDate})`,
        startDate: rule.startDate,
        endDate: rule.endDate
      };
    }
    return { isLocked: false, reason: '', startDate: rule.startDate, endDate: rule.endDate };
  }

  function initScoreLockScheduleUI() {
    loadLocalSchedule();
    window.SMSScoreLockSchedule = {
      getSubjectLockStatus,
      pullScheduleFromCloud,
      isSecretScoreEntryEnabled,
      setSecretScoreEntryEnabled,
      updateSecretScoreToggleUI,
      isScore20EntryEnabled,
      setScore20EntryEnabled,
      updateScore20ToggleUI,
      isNonCoreEntryEnabled,
      setNonCoreEntryEnabled,
      updateNonCoreToggleUI,
      isNonCoreScore20Enabled,
      setNonCoreScore20Enabled,
      updateNonCoreScore20ToggleUI,
      isCoreSubjectCode
    };
    updateSecretScoreToggleUI();
    updateScore20ToggleUI();
    updateNonCoreToggleUI();
    updateNonCoreScore20ToggleUI();
    // Sync latest schedule from cloud automatically after boot so Desktop rules match Mobile
    setTimeout(() => { pullScheduleFromCloud(); }, 900);

    const modal = document.getElementById('scoreLockScheduleModal');
    const btnOpen = document.getElementById('btnOpenScoreLockSchedule');
    const btnClose = document.getElementById('btnCloseScoreLockSchedule');
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    const sem1Btn = document.getElementById('slsTabSem1');
    const sem2Btn = document.getElementById('slsTabSem2');
    const btnUnlockAll = document.getElementById('btnSlsUnlockAll');
    const btnLockAll = document.getElementById('btnSlsLockAll');
    const btnSave = document.getElementById('btnSaveScoreLockSchedule');
    const btnToggleSecretModal = document.getElementById('btnToggleSecretScoreEntryModal');
    const btnToggleSecretQuick = document.getElementById('btnToggleSecretScoreEntryQuick');
    const btnToggleScore20Modal = document.getElementById('btnToggleScore20EntryModal');
    const btnToggleNonCoreModal = document.getElementById('btnToggleNonCoreEntryModal');
    const btnToggleNonCoreScore20Modal = document.getElementById('btnToggleNonCoreScore20Modal');

    if (btnToggleSecretModal) {
      btnToggleSecretModal.addEventListener('click', () => {
        setSecretScoreEntryEnabled(!isSecretScoreEntryEnabled());
      });
    }
    if (btnToggleSecretQuick) {
      btnToggleSecretQuick.addEventListener('click', () => {
        setSecretScoreEntryEnabled(!isSecretScoreEntryEnabled());
      });
    }
    if (btnToggleScore20Modal) {
      btnToggleScore20Modal.addEventListener('click', () => {
        setScore20EntryEnabled(!isScore20EntryEnabled());
      });
    }
    if (btnToggleNonCoreModal) {
      btnToggleNonCoreModal.addEventListener('click', () => {
        setNonCoreEntryEnabled(!isNonCoreEntryEnabled());
      });
    }
    if (btnToggleNonCoreScore20Modal) {
      btnToggleNonCoreScore20Modal.addEventListener('click', () => {
        setNonCoreScore20Enabled(!isNonCoreScore20Enabled());
      });
    }

    if (!modal || !btnOpen) return;

    btnOpen.addEventListener('click', async () => {
      modal.style.display = 'flex';
      modal.classList.add('active');
      updateSecretScoreToggleUI();
      updateScore20ToggleUI();
      updateNonCoreToggleUI();
      updateNonCoreScore20ToggleUI();
      populateClassDropdown();
      await pullScheduleFromCloud();
      updateSecretScoreToggleUI();
      updateScore20ToggleUI();
      updateNonCoreToggleUI();
      updateNonCoreScore20ToggleUI();
      renderMatrixTable();
    });

    if (btnClose) {
      btnClose.addEventListener('click', () => {
        modal.style.display = 'none';
        modal.classList.remove('active');
      });
    }

    if (gradeEl) gradeEl.addEventListener('change', populateClassDropdown);
    if (classEl) classEl.addEventListener('change', renderMatrixTable);

    if (sem1Btn && sem2Btn) {
      sem1Btn.addEventListener('click', () => {
        activeSemester = 'sem1';
        sem1Btn.classList.add('btn-primary');
        sem1Btn.classList.remove('btn-outline');
        sem2Btn.classList.remove('btn-primary');
        sem2Btn.classList.add('btn-outline');
        renderMatrixTable();
      });
      sem2Btn.addEventListener('click', () => {
        activeSemester = 'sem2';
        sem2Btn.classList.add('btn-primary');
        sem2Btn.classList.remove('btn-outline');
        sem1Btn.classList.remove('btn-primary');
        sem1Btn.classList.add('btn-outline');
        renderMatrixTable();
      });
    }

    if (btnUnlockAll) btnUnlockAll.addEventListener('click', () => applyBulkLock(false));
    if (btnLockAll) btnLockAll.addEventListener('click', () => applyBulkLock(true));
    if (btnSave) btnSave.addEventListener('click', handleSaveSchedule);
  }

  document.addEventListener('DOMContentLoaded', initScoreLockScheduleUI);
})();
