/**
 * Department Excel Verification Module (ផ្ទៀងផ្ទាត់តាម File Excel សម្រាប់មន្ទីរ)
 * Uploads a multi-sheet Department Excel student list (e.g. 12B, 12C, 12D, 12E, 12F),
 * compares every student's Name, Gender, DOB, From-Class, and Diploma info against
 * the live SMS database, highlights exact character & date differences, detects
 * formatting anomalies, allows selective sync from Excel -> SMS, and exports a
 * formatted Khmer Excel verification report.
 */
(function (window) {
  'use strict';

  const KHMER_DIACRITICS_RE = /[\u17C6-\u17D3\u17DD\u200B\u200C\u200D]/g;
  const KHMER_VOWELS_RE = /[\u17B6-\u17D3\u17DD\u200B\u200C\u200D\s]+/g;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeSpaces(s) {
    return String(s == null ? '' : s)
      .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function toArabicDigits(s) {
    return String(s == null ? '' : s).replace(/[០-៩]/g, ch => String('០១២៣៤៥៦៧៨៩'.indexOf(ch)));
  }

  function hasKhmerDigits(s) {
    return /[០-៩]/.test(String(s == null ? '' : s));
  }

  function normalizeGender(g) {
    const s = normalizeSpaces(g);
    if (!s) return '';
    if (s === 'ស' || s === 'ស្រី' || /^f(emale)?$/i.test(s)) return 'ស';
    if (s === 'ប' || s === 'ប្រុស' || /^m(ale)?$/i.test(s)) return 'ប';
    return s;
  }

  function fullGenderLabel(g) {
    const n = normalizeGender(g);
    if (n === 'ស') return 'ស្រី';
    if (n === 'ប') return 'ប្រុស';
    return normalizeSpaces(g);
  }

  function formatDateDMY(dateObj) {
    if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) return '';
    // ExcelJS stores dates as UTC midnight; use UTC parts to prevent timezone shift
    const dd = String(dateObj.getUTCDate()).padStart(2, '0');
    const mm = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = dateObj.getUTCFullYear();
    if (yyyy < 1950 || yyyy > 2040) return '';
    return `${dd}/${mm}/${yyyy}`;
  }

  function excelSerialToDMY(serial) {
    if (typeof serial !== 'number' || !isFinite(serial) || serial < 15000 || serial > 65000) return '';
    const utcDays = Math.floor(serial - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    return formatDateDMY(d);
  }

  function normalizeDob(raw) {
    if (raw instanceof Date) return formatDateDMY(raw);
    if (typeof raw === 'number') {
      const fromSerial = excelSerialToDMY(raw);
      if (fromSerial) return fromSerial;
    }
    const s = toArabicDigits(normalizeSpaces(raw));
    if (!s || s === '0' || s === '00/00/0000') return '';
    let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (m) return `${m[3].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[1]}`;
    m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (m) return `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[3]}`;
    return s;
  }

  function isDayMonthSwapped(dob1, dob2) {
    const a = normalizeDob(dob1);
    const b = normalizeDob(dob2);
    if (!a || !b || a === b) return false;
    const p1 = a.split('/');
    const p2 = b.split('/');
    if (p1.length !== 3 || p2.length !== 3) return false;
    return p1[2] === p2[2] && p1[0] === p2[1] && p1[1] === p2[0];
  }

  function cellText(cell) {
    if (!cell || cell.value == null) return '';
    const v = cell.value;
    if (typeof v === 'string') return normalizeSpaces(v);
    if (typeof v === 'number') return String(v);
    if (v instanceof Date) return formatDateDMY(v);
    if (typeof v === 'object') {
      if (Array.isArray(v.richText)) {
        return normalizeSpaces(v.richText.map(r => r.text || '').join(''));
      }
      if (v.result != null) {
        if (v.result instanceof Date) return formatDateDMY(v.result);
        if (typeof v.result === 'object' && v.result.error) return '';
        return normalizeSpaces(String(v.result));
      }
      if (v.text != null) return normalizeSpaces(String(v.text));
    }
    return normalizeSpaces(String(v));
  }

  function cellDobText(cell) {
    if (!cell || cell.value == null) return '';
    const v = cell.value;
    if (v instanceof Date) return formatDateDMY(v);
    if (typeof v === 'number') return normalizeDob(v);
    if (typeof v === 'object' && v.result != null) {
      if (v.result instanceof Date) return formatDateDMY(v.result);
      if (typeof v.result === 'number') return normalizeDob(v.result);
    }
    return normalizeDob(cellText(cell));
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev; prev = curr; curr = tmp;
    }
    return prev[n];
  }

  function khmerNameSimilarity(a, b) {
    const s1 = normalizeSpaces(a);
    const s2 = normalizeSpaces(b);
    if (!s1 || !s2) return 0;
    if (s1 === s2) return 1;
    const maxLen = Math.max(s1.length, s2.length);
    const rawSim = 1 - levenshtein(s1, s2) / maxLen;

    const d1 = s1.replace(KHMER_DIACRITICS_RE, '');
    const d2 = s2.replace(KHMER_DIACRITICS_RE, '');
    const dSim = d1 && d2 ? 1 - levenshtein(d1, d2) / Math.max(d1.length, d2.length) : 0;

    const l1 = s1.replace(KHMER_VOWELS_RE, '');
    const l2 = s2.replace(KHMER_VOWELS_RE, '');
    const lSim = l1 && l2 ? 1 - levenshtein(l1, l2) / Math.max(l1.length, l2.length) : 0;

    return Math.max(rawSim, dSim * 0.96, lSim * 0.9);
  }

  function splitKhmerName(fullName) {
    const clean = normalizeSpaces(fullName);
    if (!clean) return { lastName: '', firstName: '' };
    const idx = clean.indexOf(' ');
    if (idx === -1) return { lastName: clean, firstName: '' };
    return {
      lastName: clean.slice(0, idx).trim(),
      firstName: clean.slice(idx + 1).trim()
    };
  }

  function extractClassFromSheet(sheetName, topRowsText) {
    // 1. Check sheet name directly (e.g. "12B", "12C", "7A", "ថ្នាក់ 12B")
    const sn = toArabicDigits(normalizeSpaces(sheetName)).toUpperCase();
    let m = sn.match(/\b(7|8|9|10|11|12)\s*([A-Z])\b/);
    if (m) return `${m[1]}${m[2]}`;

    // 2. Check header rows for "ថ្នាក់ទី"
    for (const line of topRowsText) {
      const clean = toArabicDigits(normalizeSpaces(line)).toUpperCase();
      if (clean.includes('ថ្នាក់')) {
        m = clean.match(/(7|8|9|10|11|12)\s*([A-Z])/);
        if (m) return `${m[1]}${m[2]}`;
      }
    }
    return normalizeSpaces(sheetName);
  }

  function highlightDiffHtml(baseStr, otherStr) {
    const a = normalizeSpaces(baseStr);
    const b = normalizeSpaces(otherStr);
    if (!a) return '<span style="color:#94a3b8;">—</span>';
    if (!b || a === b) return escapeHtml(a);

    // Character-level LCS diff to highlight exact differing Khmer characters
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
        else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0, j = 0;
    let out = '';
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        out += escapeHtml(a[i]);
        i++; j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        out += `<mark class="dev-diff-mark">${escapeHtml(a[i])}</mark>`;
        i++;
      } else {
        j++;
      }
    }
    while (i < m) {
      out += `<mark class="dev-diff-mark">${escapeHtml(a[i])}</mark>`;
      i++;
    }
    return out;
  }

  function detectFormatWarnings(rec) {
    const warnings = [];
    if (rec.name.includes(':')) {
      warnings.push('ប្រើសញ្ញា ":" ជំនួស "ៈ"');
    }
    if (rec.name.includes('ះ')) {
      warnings.push('ពិនិត្យស្រៈ "ះ" ក្នុងឈ្មោះ');
    }
    if (/ចន្ទ័|រ័ត្ថ/.test(rec.name)) {
      warnings.push('ពិនិត្យអក្ខរាវិរុទ្ធឈ្មោះ');
    }
    if (hasKhmerDigits(rec.roomRaw) || hasKhmerDigits(rec.deskRaw)) {
      warnings.push(`បន្ទប់/លេខតុប្រើលេខខ្មែរ (${rec.roomRaw}/${rec.deskRaw})`);
    }
    if (rec.diplomaSession && /^\d\s+/.test(toArabicDigits(rec.diplomaSession))) {
      warnings.push(`សម័យប្រឡងខ្វះលេខ 0 ខាងមុខ (${rec.diplomaSession})`);
    }
    if (rec.diplomaCenter && /\.\s+/.test(rec.diplomaCenter)) {
      warnings.push(`មានដកឃ្លាលើសក្នុង ម.ប្រឡង (${rec.diplomaCenter})`);
    }
    return warnings;
  }

  const SMSDeptExcelVerify = {
    app: null,
    fileName: '',
    sheetSummaries: [],
    rows: [],
    filterClass: 'all',
    filterStatus: 'all',
    searchQuery: '',
    syncFields: {
      name: true,
      dob: true,
      gender: false,
      fromClass: false,
      diploma: false
    },
    isParsing: false,
    errorMsg: '',
    _styleInjected: false,

    injectStyles() {
      if (this._styleInjected) return;
      this._styleInjected = true;
      const css = `
        .dev-wrap { display: flex; flex-direction: column; gap: 1rem; padding-bottom: 2rem; }
        .dev-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.15rem 1.25rem; box-shadow: 0 1px 3px rgba(15,23,42,0.04); }
        .dev-header-banner { background: linear-gradient(135deg, #ecfdf5 0%, #f0f9ff 100%); border: 1px solid #a7f3d0; border-radius: 14px; padding: 1.1rem 1.25rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; }
        .dev-header-banner h3 { margin: 0 0 0.25rem 0; font-size: 1.08rem; color: #065f46; display: flex; align-items: center; gap: 0.45rem; }
        .dev-header-banner p { margin: 0; font-size: 0.85rem; color: #334155; }
        .dev-dropzone { border: 2px dashed #10b981; border-radius: 12px; background: #f8fafc; padding: 1.5rem 1rem; text-align: center; cursor: pointer; transition: all 0.18s ease; }
        .dev-dropzone:hover, .dev-dropzone.dragover { background: #ecfdf5; border-color: #059669; }
        .dev-dropzone i { font-size: 2rem; color: #059669; display: block; margin-bottom: 0.35rem; }
        .dev-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 0.7rem; }
        .dev-kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 11px; padding: 0.75rem 0.9rem; cursor: pointer; transition: all 0.15s ease; text-align: left; }
        .dev-kpi:hover { border-color: #94a3b8; transform: translateY(-1px); }
        .dev-kpi.active { border-color: #059669; background: #ecfdf5; box-shadow: 0 0 0 2px rgba(5,150,105,0.16); }
        .dev-kpi-num { font-size: 1.35rem; font-weight: 800; line-height: 1.2; }
        .dev-kpi-lbl { font-size: 0.78rem; color: #475569; margin-top: 0.2rem; font-weight: 600; }
        .dev-class-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 0.65rem; }
        .dev-class-pill { border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.65rem 0.85rem; background: #fff; cursor: pointer; transition: all 0.15s; }
        .dev-class-pill:hover { border-color: #10b981; }
        .dev-class-pill.active { border-color: #059669; background: #f0fdf4; box-shadow: 0 0 0 2px rgba(5,150,105,0.15); }
        .dev-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; justify-content: space-between; }
        .dev-toolbar-group { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
        .dev-table-wrap { overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 11px; max-height: 62vh; overflow-y: auto; }
        .dev-table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
        .dev-table th { position: sticky; top: 0; z-index: 2; background: #f1f5f9; color: #1e293b; font-weight: 700; padding: 0.6rem 0.55rem; text-align: left; border-bottom: 1px solid #cbd5e1; white-space: nowrap; }
        .dev-table td { padding: 0.52rem 0.55rem; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
        .dev-table tr:hover td { background: #f8fafc; }
        .dev-table tr.row-name-diff td { background: #fffbeb; }
        .dev-table tr.row-dob-diff td { background: #fff7ed; }
        .dev-table tr.row-missing td { background: #fef2f2; }
        .dev-badge { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.18rem 0.55rem; border-radius: 999px; font-size: 0.74rem; font-weight: 700; white-space: nowrap; }
        .dev-badge.ok { background: #dcfce7; color: #166534; }
        .dev-badge.name { background: #fef3c7; color: #92400e; }
        .dev-badge.dob { background: #ffedd5; color: #9a3412; }
        .dev-badge.other { background: #e0e7ff; color: #3730a3; }
        .dev-badge.missing { background: #fee2e2; color: #991b1b; }
        .dev-badge.warn { background: #f3e8ff; color: #6b21a8; }
        .dev-diff-mark { background: #fde047; color: #713f12; padding: 0 2px; border-radius: 3px; font-weight: 800; }
        .dev-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.8rem; }
        .dev-sync-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 11px; padding: 0.75rem 1rem; }
        .dev-check-opt { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.82rem; font-weight: 600; color: #1e293b; cursor: pointer; user-select: none; }
      `;
      const style = document.createElement('style');
      style.id = 'sms-dept-excel-verify-style';
      style.textContent = css;
      document.head.appendChild(style);
    },

    getActiveSmsStudents() {
      if (!this.app || !Array.isArray(this.app.students)) return [];
      return this.app.students.filter(s => s && s.class && s.studentStatus !== 'បោះបង់' && s.studentStatus !== 'ផ្ទេរចេញ');
    },

    async parseExcelFile(file) {
      const buf = await file.arrayBuffer();
      const parsedSheets = [];

      const isXlsx = /\.xlsx$/i.test(file.name);
      if (isXlsx && typeof ExcelJS !== 'undefined' && typeof ExcelJS.Workbook === 'function') {
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(buf);
        wb.eachSheet((ws) => {
          const sheetData = this.extractSheetFromExcelJS(ws);
          if (sheetData && sheetData.records.length > 0) {
            parsedSheets.push(sheetData);
          }
        });
      } else if (typeof XLSX !== 'undefined' && typeof XLSX.read === 'function') {
        const wb = XLSX.read(buf, { type: 'array', cellDates: true });
        for (const sheetName of wb.SheetNames) {
          const ws = wb.Sheets[sheetName];
          const sheetData = this.extractSheetFromSheetJS(ws, sheetName);
          if (sheetData && sheetData.records.length > 0) {
            parsedSheets.push(sheetData);
          }
        }
      } else {
        throw new Error('មិនមានបណ្ណាល័យ ExcelJS ឬ SheetJS សម្រាប់អានឯកសារ Excel ទេ។');
      }

      if (!parsedSheets.length) {
        throw new Error('រកមិនឃើញបញ្ជីឈ្មោះសិស្សក្នុងឯកសារ Excel នេះទេ។ សូមពិនិត្យទម្រង់តារាង (ត្រូវមានជួរឈរ គោត្តនាម.នាម)។');
      }
      return parsedSheets;
    },

    detectColumnsFromRows(rowsMatrix) {
      // Scan first 15 rows for header row containing "គោត្តនាម" or "ឈ្មោះ"
      let headerRowIdx = -1;
      for (let r = 0; r < Math.min(15, rowsMatrix.length); r++) {
        const joined = rowsMatrix[r].join(' ');
        if (joined.includes('គោត្តនាម') || (joined.includes('ឈ្មោះ') && (joined.includes('ភេទ') || joined.includes('កំណើត')))) {
          headerRowIdx = r;
          break;
        }
      }
      if (headerRowIdx === -1) return null;

      // Combine headerRowIdx and headerRowIdx + 1 (for 2-row merged headers like Department form)
      const h1 = rowsMatrix[headerRowIdx] || [];
      const h2 = rowsMatrix[headerRowIdx + 1] || [];
      const maxCols = Math.max(h1.length, h2.length, 11);

      const cols = {
        no: -1,
        fullName: -1,
        lastName: -1,
        firstName: -1,
        gender: -1,
        dob: -1,
        fromClass: -1,
        repeat: -1,
        diplomaSession: -1,
        diplomaCenter: -1,
        diplomaRoom: -1,
        diplomaDesk: -1,
        note: -1
      };

      let hasSubHeader = false;
      for (let c = 0; c < maxCols; c++) {
        const t1 = normalizeSpaces(h1[c] || '');
        const t2 = normalizeSpaces(h2[c] || '');
        if (t2 && (t2.includes('សម័យ') || t2.includes('ប្រឡង') || t2.includes('បន្ទប់') || t2.includes('លេខតុ'))) {
          hasSubHeader = true;
        }
        const combined = `${t1} ${t2}`.trim();
        if (cols.no === -1 && (t1 === 'ល.រ' || t1.includes('ល.រ'))) cols.no = c;
        else if (cols.fullName === -1 && (t1.includes('គោត្តនាម') && t1.includes('នាម') || t1.includes('ឈ្មោះសិស្ស'))) cols.fullName = c;
        else if (cols.lastName === -1 && t1 === 'គោត្តនាម') cols.lastName = c;
        else if (cols.firstName === -1 && (t1 === 'នាម' || t1 === 'ឈ្មោះ')) cols.firstName = c;
        else if (cols.gender === -1 && t1.includes('ភេទ')) cols.gender = c;
        else if (cols.dob === -1 && (t1.includes('ថ្ងៃខែឆ្នាំកំណើត') || t1.includes('ថ្ងៃកំណើត') || t1.includes('កំណើត'))) cols.dob = c;
        else if (cols.fromClass === -1 && (t1.includes('ឡើងពី') || t1.includes('ថ្នាក់ចាស់'))) cols.fromClass = c;
        else if (cols.repeat === -1 && t1.includes('ត្រួត')) cols.repeat = c;
        else if (cols.diplomaSession === -1 && combined.includes('សម័យប្រឡង')) cols.diplomaSession = c;
        else if (cols.diplomaCenter === -1 && (combined.includes('ម.ប្រឡង') || combined.includes('មណ្ឌល'))) cols.diplomaCenter = c;
        else if (cols.diplomaRoom === -1 && combined.includes('បន្ទប់')) cols.diplomaRoom = c;
        else if (cols.diplomaDesk === -1 && combined.includes('លេខតុ')) cols.diplomaDesk = c;
        else if (cols.note === -1 && (t1.includes('ផ្សេង') || t1.includes('កំណត់សម្គាល់'))) cols.note = c;
      }

      if (cols.fullName === -1 && cols.lastName === -1) return null;
      const dataStartRow = headerRowIdx + (hasSubHeader ? 2 : 1);
      return { cols, headerRowIdx, dataStartRow };
    },

    extractSheetFromExcelJS(ws) {
      const rowsMatrix = [];
      const dobMatrix = [];
      const rowCount = ws.rowCount || 0;
      const colCount = Math.min(Math.max(ws.columnCount || 11, 11), 25);

      for (let r = 1; r <= rowCount; r++) {
        const row = ws.getRow(r);
        const vals = [];
        const dobs = [];
        for (let c = 1; c <= colCount; c++) {
          const cell = row.getCell(c);
          vals.push(cellText(cell));
          dobs.push(cellDobText(cell));
        }
        rowsMatrix.push(vals);
        dobMatrix.push(dobs);
      }
      return this.buildSheetRecords(ws.name, rowsMatrix, dobMatrix);
    },

    extractSheetFromSheetJS(ws, sheetName) {
      const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
      const rowsMatrix = rawRows.map(r => (Array.isArray(r) ? r.map(v => {
        if (v instanceof Date) return formatDateDMY(v);
        return normalizeSpaces(v == null ? '' : String(v));
      }) : []));
      const dobMatrix = rawRows.map(r => (Array.isArray(r) ? r.map(v => normalizeDob(v)) : []));
      return this.buildSheetRecords(sheetName, rowsMatrix, dobMatrix);
    },

    buildSheetRecords(sheetName, rowsMatrix, dobMatrix) {
      const detected = this.detectColumnsFromRows(rowsMatrix);
      if (!detected) return null;

      const { cols, headerRowIdx, dataStartRow } = detected;
      const topLines = rowsMatrix.slice(0, headerRowIdx + 1).map(r => r.join(' '));
      const className = extractClassFromSheet(sheetName, topLines);

      // Parse declared total/female in header if present
      let declaredTotal = null;
      let declaredFemale = null;
      for (const line of topLines) {
        const clean = toArabicDigits(line);
        const mt = clean.match(/សិស្សសរុប\s*[:៖]?\s*(\d+)/);
        if (mt) declaredTotal = parseInt(mt[1], 10);
        const mf = clean.match(/សិស្សស្រី\s*[:៖]?\s*(\d+)/);
        if (mf) declaredFemale = parseInt(mf[1], 10);
      }

      const records = [];
      for (let r = dataStartRow; r < rowsMatrix.length; r++) {
        const row = rowsMatrix[r] || [];
        const joined = row.join(' ');
        if (
          joined.includes('បានបញ្ឈប់ត្រឹម') ||
          joined.includes('គ្រូបន្ទុកថ្នាក់') ||
          joined.includes('នាយកសាលា') ||
          joined.includes('ប្រធានមន្ទីរ')
        ) {
          break;
        }

        let name = '';
        if (cols.fullName !== -1) {
          name = normalizeSpaces(row[cols.fullName] || '');
        } else {
          const ln = normalizeSpaces(row[cols.lastName] || '');
          const fn = cols.firstName !== -1 ? normalizeSpaces(row[cols.firstName] || '') : '';
          name = normalizeSpaces(`${ln} ${fn}`);
        }
        if (!name) continue;

        const noRaw = cols.no !== -1 ? toArabicDigits(normalizeSpaces(row[cols.no] || '')) : '';
        const no = parseInt(noRaw, 10) || (records.length + 1);
        const genderRaw = cols.gender !== -1 ? normalizeSpaces(row[cols.gender] || '') : '';
        const dob = cols.dob !== -1 ? normalizeDob((dobMatrix[r] && dobMatrix[r][cols.dob]) || row[cols.dob] || '') : '';
        const fromClass = cols.fromClass !== -1 ? toArabicDigits(normalizeSpaces(row[cols.fromClass] || '')).toUpperCase() : '';
        const repeat = cols.repeat !== -1 ? normalizeSpaces(row[cols.repeat] || '') : '';
        const diplomaSession = cols.diplomaSession !== -1 ? normalizeSpaces(row[cols.diplomaSession] || '') : '';
        const diplomaCenter = cols.diplomaCenter !== -1 ? normalizeSpaces(row[cols.diplomaCenter] || '') : '';
        const roomRaw = cols.diplomaRoom !== -1 ? normalizeSpaces(row[cols.diplomaRoom] || '') : '';
        const deskRaw = cols.diplomaDesk !== -1 ? normalizeSpaces(row[cols.diplomaDesk] || '') : '';
        const diplomaRoom = toArabicDigits(roomRaw);
        const diplomaDesk = toArabicDigits(deskRaw);
        const note = cols.note !== -1 ? normalizeSpaces(row[cols.note] || '') : '';

        const rec = {
          sheetName,
          className,
          excelRowNum: r + 1,
          no,
          name,
          genderRaw,
          genderNorm: normalizeGender(genderRaw),
          dob,
          fromClass,
          repeat,
          diplomaSession,
          diplomaCenter,
          roomRaw,
          deskRaw,
          diplomaRoom,
          diplomaDesk,
          note
        };
        rec.formatWarnings = detectFormatWarnings(rec);
        records.push(rec);
      }

      return {
        sheetName,
        className,
        declaredTotal,
        declaredFemale,
        records
      };
    },

    runVerification(parsedSheets) {
      const allActiveSms = this.getActiveSmsStudents();
      const smsByClass = new Map();
      const smsAllByName = new Map();

      for (const s of allActiveSms) {
        const cls = toArabicDigits(normalizeSpaces(s.class)).toUpperCase();
        if (!smsByClass.has(cls)) smsByClass.set(cls, []);
        smsByClass.get(cls).push(s);

        const nm = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
        if (nm) {
          if (!smsAllByName.has(nm)) smsAllByName.set(nm, []);
          smsAllByName.get(nm).push(s);
        }
      }

      // Track duplicate names across the entire Excel workbook
      const excelNameOccurrences = new Map();
      for (const sh of parsedSheets) {
        for (const rec of sh.records) {
          const arr = excelNameOccurrences.get(rec.name) || [];
          arr.push(`${sh.className} #${rec.no}`);
          excelNameOccurrences.set(rec.name, arr);
        }
      }

      const allRows = [];
      const summaries = [];

      for (const sh of parsedSheets) {
        const cls = toArabicDigits(normalizeSpaces(sh.className)).toUpperCase();
        const dbList = smsByClass.get(cls) || [];
        const usedDbIds = new Set();

        const sheetMatches = new Array(sh.records.length).fill(null);

        // Pass 1: Exact name match within the same class
        for (let i = 0; i < sh.records.length; i++) {
          const rec = sh.records[i];
          const cands = dbList.filter(s => {
            if (usedDbIds.has(s.id)) return false;
            const sName = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
            return sName === rec.name;
          });
          if (!cands.length) continue;

          cands.sort((a, b) => {
            const sa = (normalizeDob(a.dob) === rec.dob ? 2 : 0) + (normalizeGender(a.gender) === rec.genderNorm ? 1 : 0);
            const sb = (normalizeDob(b.dob) === rec.dob ? 2 : 0) + (normalizeGender(b.gender) === rec.genderNorm ? 1 : 0);
            return sb - sa;
          });
          sheetMatches[i] = { student: cands[0], matchType: 'exact', sim: 1 };
          usedDbIds.add(cands[0].id);
        }

        // Pass 2: Fuzzy match within the same class (remaining unmatched Excel vs remaining unmatched SMS)
        const unmatchedExcelIdxs = [];
        for (let i = 0; i < sh.records.length; i++) {
          if (!sheetMatches[i]) unmatchedExcelIdxs.push(i);
        }

        const pairCandidates = [];
        for (const idx of unmatchedExcelIdxs) {
          const rec = sh.records[idx];
          for (const s of dbList) {
            if (usedDbIds.has(s.id)) continue;
            const sName = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
            const sim = khmerNameSimilarity(rec.name, sName);
            const dobEq = Boolean(rec.dob && normalizeDob(s.dob) === rec.dob);
            const deskEq = Boolean(
              rec.diplomaDesk && rec.diplomaCenter &&
              toArabicDigits(normalizeSpaces(s.diplomaDesk)) === rec.diplomaDesk &&
              normalizeSpaces(s.diplomaCenter) === rec.diplomaCenter
            );
            const genderEq = Boolean(rec.genderNorm && normalizeGender(s.gender) === rec.genderNorm);

            const score = sim + (dobEq ? 0.45 : 0) + (deskEq ? 0.35 : 0) + (genderEq ? 0.05 : 0);
            if (sim >= 0.58 || (dobEq && sim >= 0.4) || (deskEq && sim >= 0.4)) {
              pairCandidates.push({ idx, student: s, sim, score });
            }
          }
        }
        pairCandidates.sort((a, b) => b.score - a.score);

        for (const cand of pairCandidates) {
          if (sheetMatches[cand.idx] || usedDbIds.has(cand.student.id)) continue;
          sheetMatches[cand.idx] = { student: cand.student, matchType: 'fuzzy', sim: cand.sim };
          usedDbIds.add(cand.student.id);
        }

        let nameDiffCnt = 0;
        let dobDiffCnt = 0;
        let otherDiffCnt = 0;
        let exactOkCnt = 0;
        let excelOnlyCnt = 0;
        let formatWarnCnt = 0;

        for (let i = 0; i < sh.records.length; i++) {
          const rec = sh.records[i];
          const dupLocs = excelNameOccurrences.get(rec.name) || [];
          const warnings = [...rec.formatWarnings];
          if (dupLocs.length > 1) {
            warnings.push(`ឈ្មោះស្ទួនក្នុង Excel (${dupLocs.join(', ')})`);
          }
          if (warnings.length) formatWarnCnt++;

          const matched = sheetMatches[i];
          if (matched) {
            const stu = matched.student;
            const smsName = normalizeSpaces(stu.khmerName || `${stu.lastName || ''} ${stu.firstName || ''}`);
            const smsDob = normalizeDob(stu.dob);
            const smsGender = normalizeGender(stu.gender);
            const smsFromClass = toArabicDigits(normalizeSpaces(stu.fromClass)).toUpperCase();
            const smsSess = normalizeSpaces(stu.diplomaSession);
            const smsCenter = normalizeSpaces(stu.diplomaCenter);
            const smsRoom = toArabicDigits(normalizeSpaces(stu.diplomaRoom));
            const smsDesk = toArabicDigits(normalizeSpaces(stu.diplomaDesk));

            const nameDiff = rec.name !== smsName;
            const dobDiff = Boolean(rec.dob && smsDob !== rec.dob);
            const genderDiff = Boolean(rec.genderNorm && smsGender !== rec.genderNorm);
            const fromClassDiff = Boolean(rec.fromClass && smsFromClass !== rec.fromClass);
            const diplomaDiffs = [];
            if (rec.diplomaSession && toArabicDigits(rec.diplomaSession) !== toArabicDigits(smsSess)) {
              diplomaDiffs.push(`សម័យ: ${rec.diplomaSession} ↔ ${smsSess || '—'}`);
            }
            if (rec.diplomaCenter && normalizeSpaces(rec.diplomaCenter).replace(/\.\s+/g, '.') !== normalizeSpaces(smsCenter).replace(/\.\s+/g, '.')) {
              diplomaDiffs.push(`ម.ប្រឡង: ${rec.diplomaCenter} ↔ ${smsCenter || '—'}`);
            }
            if (rec.diplomaRoom && rec.diplomaRoom !== smsRoom) {
              diplomaDiffs.push(`បន្ទប់: ${rec.diplomaRoom} ↔ ${smsRoom || '—'}`);
            }
            if (rec.diplomaDesk && rec.diplomaDesk !== smsDesk) {
              diplomaDiffs.push(`លេខតុ: ${rec.diplomaDesk} ↔ ${smsDesk || '—'}`);
            }
            const hasOtherDiff = genderDiff || fromClassDiff || diplomaDiffs.length > 0;

            if (nameDiff) nameDiffCnt++;
            if (dobDiff) dobDiffCnt++;
            if (hasOtherDiff) otherDiffCnt++;
            if (!nameDiff && !dobDiff && !hasOtherDiff) exactOkCnt++;

            allRows.push({
              rowKey: `${cls}::ex::${i}`,
              className: cls,
              no: rec.no,
              kind: 'matched',
              excel: rec,
              smsStudent: stu,
              smsId: normalizeSpaces(stu.id),
              smsName,
              smsDob,
              smsGender,
              smsFromClass,
              nameDiff,
              dobDiff,
              dobSwapped: dobDiff && isDayMonthSwapped(rec.dob, smsDob),
              genderDiff,
              fromClassDiff,
              diplomaDiffs,
              hasOtherDiff,
              warnings,
              selected: nameDiff || dobDiff
            });
          } else {
            excelOnlyCnt++;
            const otherClsHits = (smsAllByName.get(rec.name) || []).map(x => x.class).filter(Boolean);
            allRows.push({
              rowKey: `${cls}::exonly::${i}`,
              className: cls,
              no: rec.no,
              kind: 'excel_only',
              excel: rec,
              smsStudent: null,
              smsId: '',
              smsName: '',
              smsDob: '',
              smsGender: '',
              smsFromClass: '',
              otherClassHint: otherClsHits.length ? otherClsHits.join(', ') : '',
              nameDiff: false,
              dobDiff: false,
              dobSwapped: false,
              genderDiff: false,
              fromClassDiff: false,
              diplomaDiffs: [],
              hasOtherDiff: false,
              warnings,
              selected: false
            });
          }
        }

        // Remaining SMS students in this class not in Excel
        const smsOnlyList = dbList.filter(s => !usedDbIds.has(s.id));
        for (let k = 0; k < smsOnlyList.length; k++) {
          const stu = smsOnlyList[k];
          const smsName = normalizeSpaces(stu.khmerName || `${stu.lastName || ''} ${stu.firstName || ''}`);
          allRows.push({
            rowKey: `${cls}::smsonly::${stu.id || k}`,
            className: cls,
            no: 999 + k,
            kind: 'sms_only',
            excel: null,
            smsStudent: stu,
            smsId: normalizeSpaces(stu.id),
            smsName,
            smsDob: normalizeDob(stu.dob),
            smsGender: normalizeGender(stu.gender),
            smsFromClass: toArabicDigits(normalizeSpaces(stu.fromClass)).toUpperCase(),
            nameDiff: false,
            dobDiff: false,
            dobSwapped: false,
            genderDiff: false,
            fromClassDiff: false,
            diplomaDiffs: [],
            hasOtherDiff: false,
            warnings: [],
            selected: false
          });
        }

        const excelFemale = sh.records.filter(r => r.genderNorm === 'ស').length;
        const smsFemale = dbList.filter(s => normalizeGender(s.gender) === 'ស').length;

        summaries.push({
          className: cls,
          sheetName: sh.sheetName,
          excelTotal: sh.records.length,
          excelFemale,
          declaredTotal: sh.declaredTotal,
          declaredFemale: sh.declaredFemale,
          smsTotal: dbList.length,
          smsFemale,
          exactOkCnt,
          nameDiffCnt,
          dobDiffCnt,
          otherDiffCnt,
          excelOnlyCnt,
          smsOnlyCnt: smsOnlyList.length,
          formatWarnCnt
        });
      }

      this.sheetSummaries = summaries;
      this.rows = allRows;
      this.filterClass = 'all';
      this.filterStatus = 'all';
      this.searchQuery = '';
    },

    getFilteredRows() {
      const q = normalizeSpaces(this.searchQuery).toLowerCase();
      return this.rows.filter(r => {
        if (this.filterClass !== 'all' && r.className !== this.filterClass) return false;
        if (this.filterStatus === 'ok' && !(r.kind === 'matched' && !r.nameDiff && !r.dobDiff && !r.hasOtherDiff)) return false;
        if (this.filterStatus === 'name_diff' && !r.nameDiff) return false;
        if (this.filterStatus === 'dob_diff' && !r.dobDiff) return false;
        if (this.filterStatus === 'other_diff' && !r.hasOtherDiff) return false;
        if (this.filterStatus === 'missing' && r.kind !== 'excel_only' && r.kind !== 'sms_only') return false;
        if (this.filterStatus === 'warnings' && !(r.warnings && r.warnings.length)) return false;
        if (this.filterStatus === 'any_diff' && !(r.nameDiff || r.dobDiff || r.hasOtherDiff || r.kind !== 'matched')) return false;
        if (q) {
          const hay = `${r.className} ${r.smsId} ${r.smsName} ${r.excel ? r.excel.name : ''} ${r.smsDob} ${r.excel ? r.excel.dob : ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    },

    async handleFileSelect(file) {
      if (!file) return;
      this.isParsing = true;
      this.errorMsg = '';
      this.fileName = file.name;
      this.render(this.app);

      try {
        const parsedSheets = await this.parseExcelFile(file);
        this.runVerification(parsedSheets);
        if (this.app && typeof this.app.showToast === 'function') {
          this.app.showToast(`បានផ្ទៀងផ្ទាត់ ${this.sheetSummaries.length} ថ្នាក់ (${this.rows.length} កំណត់ត្រា) រួចរាល់!`, 'success');
        }
      } catch (err) {
        console.error('Dept Excel verify error:', err);
        this.errorMsg = err && err.message ? err.message : 'មិនអាចអានឯកសារ Excel បានទេ។';
        this.sheetSummaries = [];
        this.rows = [];
      } finally {
        this.isParsing = false;
        this.render(this.app);
      }
    },

    async applySelectedUpdatesToSms() {
      const targets = this.rows.filter(r => r.selected && r.kind === 'matched' && r.smsStudent && r.excel);
      if (!targets.length) {
        alert('សូមធីកជ្រើសរើសសិស្សយ៉ាងតិច ១ នាក់ ដើម្បីកែសម្រួលចូលប្រព័ន្ធ SMS។');
        return;
      }
      const f = this.syncFields;
      if (!f.name && !f.dob && !f.gender && !f.fromClass && !f.diploma) {
        alert('សូមធីកជ្រើសរើសព័ត៌មានយ៉ាងតិច ១ មុខ (ឧ. ឈ្មោះ ឬ ថ្ងៃខែឆ្នាំកំណើត) ដើម្បីអនុវត្តការកែសម្រួល។');
        return;
      }

      const fieldLabels = [];
      if (f.name) fieldLabels.push('ឈ្មោះសិស្ស');
      if (f.dob) fieldLabels.push('ថ្ងៃខែឆ្នាំកំណើត');
      if (f.gender) fieldLabels.push('ភេទ');
      if (f.fromClass) fieldLabels.push('ឡើងពីថ្នាក់');
      if (f.diploma) fieldLabels.push('ព័ត៌មានសញ្ញាបត្រ');

      const ok = confirm(
        `តើអ្នកពិតជាចង់កែសម្រួល (${fieldLabels.join(', ')}) របស់សិស្សចំនួន ${targets.length} នាក់ ក្នុងប្រព័ន្ធ SMS ឱ្យត្រូវតាមឯកសារ Excel មន្ទីរមែនទេ?`
      );
      if (!ok) return;

      let updatedCount = 0;
      const nowIso = new Date().toISOString();

      for (const r of targets) {
        const stu = r.smsStudent;
        const ex = r.excel;
        let changed = false;

        if (f.name && ex.name && r.nameDiff) {
          const parts = splitKhmerName(ex.name);
          stu.khmerName = ex.name;
          stu.lastName = parts.lastName;
          stu.firstName = parts.firstName;
          r.smsName = ex.name;
          r.nameDiff = false;
          changed = true;
        }
        if (f.dob && ex.dob && r.dobDiff) {
          stu.dob = ex.dob;
          r.smsDob = ex.dob;
          r.dobDiff = false;
          r.dobSwapped = false;
          changed = true;
        }
        if (f.gender && ex.genderNorm && r.genderDiff) {
          stu.gender = fullGenderLabel(ex.genderNorm);
          r.smsGender = ex.genderNorm;
          r.genderDiff = false;
          changed = true;
        }
        if (f.fromClass && ex.fromClass && r.fromClassDiff) {
          stu.fromClass = ex.fromClass;
          r.smsFromClass = ex.fromClass;
          r.fromClassDiff = false;
          changed = true;
        }
        if (f.diploma && r.diplomaDiffs.length > 0) {
          if (ex.diplomaSession) stu.diplomaSession = ex.diplomaSession;
          if (ex.diplomaCenter) stu.diplomaCenter = ex.diplomaCenter;
          if (ex.diplomaRoom) stu.diplomaRoom = ex.diplomaRoom;
          if (ex.diplomaDesk) stu.diplomaDesk = ex.diplomaDesk;
          r.diplomaDiffs = [];
          changed = true;
        }

        if (changed) {
          stu.updatedAt = nowIso;
          r.hasOtherDiff = r.genderDiff || r.fromClassDiff || r.diplomaDiffs.length > 0;
          if (!r.nameDiff && !r.dobDiff && !r.hasOtherDiff) {
            r.selected = false;
          }
          updatedCount++;
        }
      }

      // Recompute sheet summary counters
      for (const sm of this.sheetSummaries) {
        const clsRows = this.rows.filter(r => r.className === sm.className);
        sm.nameDiffCnt = clsRows.filter(r => r.nameDiff).length;
        sm.dobDiffCnt = clsRows.filter(r => r.dobDiff).length;
        sm.otherDiffCnt = clsRows.filter(r => r.hasOtherDiff).length;
        sm.exactOkCnt = clsRows.filter(r => r.kind === 'matched' && !r.nameDiff && !r.dobDiff && !r.hasOtherDiff).length;
      }

      if (updatedCount > 0 && this.app) {
        if (typeof this.app.persistStateNow === 'function') {
          await this.app.persistStateNow({ forceSQLiteBackup: true });
        } else if (typeof this.app.saveState === 'function') {
          await this.app.saveState(true);
        }
        if (typeof this.app.syncToSQLite === 'function') {
          try { await this.app.syncToSQLite(); } catch (_) {}
        }
        if (typeof this.app.renderStudentTable === 'function') {
          this.app.renderStudentTable();
        }
        if (typeof this.app.showToast === 'function') {
          this.app.showToast(`បានកែសម្រួល និងរក្សាទុកទិន្នន័យសិស្សចំនួន ${updatedCount} នាក់ ចូលប្រព័ន្ធ SMS រួចរាល់!`, 'success');
        }
      } else if (this.app && typeof this.app.showToast === 'function') {
        this.app.showToast('មិនមានទិន្នន័យខុសគ្នាដែលត្រូវកែសម្រួលសម្រាប់ជួរដែលបានជ្រើសទេ។', 'info');
      }

      this.render(this.app);
    },

    async exportReportExcel() {
      if (typeof ExcelJS === 'undefined') {
        alert('មិនមានបណ្ណាល័យ ExcelJS សម្រាប់នាំចេញរបាយការណ៍ទេ។');
        return;
      }
      const wb = new ExcelJS.Workbook();

      // Sheet 1: Summary by class
      const wsSum = wb.addWorksheet('សង្ខេបតាមថ្នាក់');
      wsSum.columns = [
        { header: 'ថ្នាក់', key: 'cls', width: 12 },
        { header: 'សិស្ស Excel', key: 'exTot', width: 13 },
        { header: 'ស្រី Excel', key: 'exFem', width: 12 },
        { header: 'សិស្ស SMS', key: 'smsTot', width: 13 },
        { header: 'ស្រី SMS', key: 'smsFem', width: 12 },
        { header: 'ត្រូវគ្នា ១០០%', key: 'ok', width: 14 },
        { header: 'ឈ្មោះខុសគ្នា', key: 'nameDiff', width: 14 },
        { header: 'ថ្ងៃកំណើតខុសគ្នា', key: 'dobDiff', width: 16 },
        { header: 'ខុសព័ត៌មានផ្សេង', key: 'otherDiff', width: 16 },
        { header: 'មានតែក្នុង Excel', key: 'exOnly', width: 16 },
        { header: 'មានតែក្នុង SMS', key: 'smsOnly', width: 16 }
      ];
      wsSum.getRow(1).font = { name: 'Khmer OS Siemreap', bold: true, size: 10.5 };
      wsSum.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };

      for (const sm of this.sheetSummaries) {
        const row = wsSum.addRow({
          cls: sm.className,
          exTot: sm.excelTotal,
          exFem: sm.excelFemale,
          smsTot: sm.smsTotal,
          smsFem: sm.smsFemale,
          ok: sm.exactOkCnt,
          nameDiff: sm.nameDiffCnt,
          dobDiff: sm.dobDiffCnt,
          otherDiff: sm.otherDiffCnt,
          exOnly: sm.excelOnlyCnt,
          smsOnly: sm.smsOnlyCnt
        });
        row.font = { name: 'Khmer OS Siemreap', size: 10 };
      }

      // Sheet 2: Detailed comparison
      const wsDet = wb.addWorksheet('លទ្ធផលផ្ទៀងផ្ទាត់លម្អិត');
      wsDet.columns = [
        { header: 'ថ្នាក់', key: 'cls', width: 10 },
        { header: 'ល.រ (Excel)', key: 'no', width: 11 },
        { header: 'អត្តលេខ SMS', key: 'id', width: 15 },
        { header: 'ឈ្មោះក្នុង Excel (មន្ទីរ)', key: 'exName', width: 24 },
        { header: 'ឈ្មោះក្នុងប្រព័ន្ធ SMS', key: 'smsName', width: 24 },
        { header: 'ភេទ (Excel / SMS)', key: 'gender', width: 16 },
        { header: 'ថ្ងៃកំណើត Excel', key: 'exDob', width: 15 },
        { header: 'ថ្ងៃកំណើត SMS', key: 'smsDob', width: 15 },
        { header: 'ស្ថានភាពផ្ទៀងផ្ទាត់', key: 'status', width: 28 },
        { header: 'កំណត់សម្គាល់ទម្រង់', key: 'warn', width: 32 }
      ];
      wsDet.getRow(1).font = { name: 'Khmer OS Siemreap', bold: true, size: 10.5 };
      wsDet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };

      for (const r of this.rows) {
        const statuses = [];
        if (r.kind === 'excel_only') statuses.push('មានតែក្នុង Excel');
        else if (r.kind === 'sms_only') statuses.push('មានតែក្នុង SMS');
        else {
          if (r.nameDiff) statuses.push('ឈ្មោះខុសគ្នា');
          if (r.dobDiff) statuses.push(r.dobSwapped ? 'ថ្ងៃកំណើតឆ្លាស់ថ្ងៃ/ខែ' : 'ថ្ងៃកំណើតខុសគ្នា');
          if (r.genderDiff) statuses.push('ភេទខុសគ្នា');
          if (r.fromClassDiff) statuses.push('ឡើងពីថ្នាក់ខុសគ្នា');
          if (r.diplomaDiffs.length) statuses.push('សញ្ញាបត្រខុសគ្នា');
          if (!statuses.length) statuses.push('ត្រូវគ្នា ១០០%');
        }

        const row = wsDet.addRow({
          cls: r.className,
          no: r.excel ? r.excel.no : '—',
          id: r.smsId || '—',
          exName: r.excel ? r.excel.name : '—',
          smsName: r.smsName || '—',
          gender: `${r.excel ? r.excel.genderNorm : '—'} / ${r.smsGender || '—'}`,
          exDob: r.excel ? r.excel.dob : '—',
          smsDob: r.smsDob || '—',
          status: statuses.join(', '),
          warn: (r.warnings || []).join('; ')
        });
        row.font = { name: 'Khmer OS Siemreap', size: 10 };
        if (r.kind !== 'matched') {
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
        } else if (r.nameDiff) {
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        } else if (r.dobDiff) {
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEDD5' } };
        }
      }

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const base = this.fileName ? this.fileName.replace(/\.(xlsx|xls)$/i, '') : 'Department';
      a.download = `របាយការណ៍ផ្ទៀងផ្ទាត់_${base}.xlsx`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 500);
    },

    render(appInstance) {
      if (appInstance) this.app = appInstance;
      this.injectStyles();
      const container = document.getElementById('deptExcelVerifyPanel');
      if (!container) return;

      const hasData = this.sheetSummaries.length > 0;
      const totalRows = this.rows.length;
      const okCount = this.rows.filter(r => r.kind === 'matched' && !r.nameDiff && !r.dobDiff && !r.hasOtherDiff).length;
      const nameDiffCount = this.rows.filter(r => r.nameDiff).length;
      const dobDiffCount = this.rows.filter(r => r.dobDiff).length;
      const otherDiffCount = this.rows.filter(r => r.hasOtherDiff).length;
      const missingCount = this.rows.filter(r => r.kind !== 'matched').length;
      const warnCount = this.rows.filter(r => r.warnings && r.warnings.length).length;
      const anyDiffCount = this.rows.filter(r => r.nameDiff || r.dobDiff || r.hasOtherDiff || r.kind !== 'matched').length;
      const selectedCount = this.rows.filter(r => r.selected && r.kind === 'matched').length;

      const filtered = this.getFilteredRows();

      container.innerHTML = `
        <div class="dev-wrap">
          <div class="dev-header-banner">
            <div>
              <h3><i class="ri-file-search-line"></i> ផ្ទៀងផ្ទាត់បញ្ជីឈ្មោះសិស្សតាម File Excel សម្រាប់មន្ទីរ</h3>
              <p>បញ្ចូលឯកសារ Excel ទម្រង់ផ្ញើទៅមន្ទីរ (គាំទ្រច្រើន Sheet ដូចជា 12B, 12C, 12D, 12E, 12F...) ដើម្បីផ្ទៀងផ្ទាត់ឈ្មោះ ថ្ងៃខែឆ្នាំកំណើត ភេទ និងព័ត៌មានសញ្ញាបត្រ ជាមួយប្រព័ន្ធ SMS ដោយស្វ័យប្រវត្តិ។</p>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              ${hasData ? `
                <button type="button" class="btn btn-outline btn-sm" id="devExportBtn" style="border-color:#059669;color:#065f46;">
                  <i class="ri-file-excel-2-line"></i> នាំចេញរបាយការណ៍ Excel
                </button>
                <button type="button" class="btn btn-outline btn-sm" id="devResetBtn">
                  <i class="ri-refresh-line"></i> ជ្រើសឯកសារថ្មី
                </button>
              ` : ''}
            </div>
          </div>

          <div class="dev-card">
            <div class="dev-dropzone" id="devDropzone">
              <input type="file" id="devFileInput" accept=".xlsx,.xls" style="display:none;" />
              <i class="${this.isParsing ? 'ri-loader-4-line ri-spin' : 'ri-file-excel-2-line'}"></i>
              <div style="font-weight:700;color:#0f172a;font-size:0.95rem;">
                ${this.isParsing
                  ? 'កំពុងអាន និងផ្ទៀងផ្ទាត់ឯកសារ Excel...'
                  : (this.fileName
                    ? `ឯកសារបច្ចុប្បន្ន៖ ${escapeHtml(this.fileName)} (ចុច ឬអូសទម្លាក់ដើម្បីប្ដូរឯកសារ)`
                    : 'ចុចជ្រើសរើស ឬអូសទម្លាក់ File Excel ទម្រង់មន្ទីរ (.xlsx / .xls) ចូលទីនេះ')}
              </div>
              <div style="font-size:0.8rem;color:#64748b;margin-top:0.25rem;">
                ប្រព័ន្ធនឹងអានគ្រប់ Sheet ថ្នាក់រៀនដោយស្វ័យប្រវត្តិ ហើយបង្ហាញចំណុចខុសគ្នារវាង Excel និង SMS ភ្លាមៗ
              </div>
            </div>
            ${this.errorMsg ? `<div style="margin-top:0.75rem;padding:0.65rem 0.9rem;border-radius:9px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:0.85rem;"><i class="ri-error-warning-line"></i> ${escapeHtml(this.errorMsg)}</div>` : ''}
          </div>

          ${hasData ? `
            <div class="dev-card">
              <div style="font-weight:700;font-size:0.9rem;color:#0f172a;margin-bottom:0.65rem;">
                <i class="ri-bar-chart-box-line" style="color:#059669;"></i> សង្ខេបលទ្ធផលផ្ទៀងផ្ទាត់ (ចុចលើប្រអប់ដើម្បីត្រងមើល)
              </div>
              <div class="dev-kpi-grid">
                <div class="dev-kpi ${this.filterStatus === 'all' ? 'active' : ''}" data-status="all">
                  <div class="dev-kpi-num" style="color:#0f172a;">${totalRows}</div>
                  <div class="dev-kpi-lbl">សរុបទាំងអស់</div>
                </div>
                <div class="dev-kpi ${this.filterStatus === 'ok' ? 'active' : ''}" data-status="ok">
                  <div class="dev-kpi-num" style="color:#16a34a;">${okCount}</div>
                  <div class="dev-kpi-lbl">ត្រូវគ្នា ១០០%</div>
                </div>
                <div class="dev-kpi ${this.filterStatus === 'any_diff' ? 'active' : ''}" data-status="any_diff">
                  <div class="dev-kpi-num" style="color:#dc2626;">${anyDiffCount}</div>
                  <div class="dev-kpi-lbl">មានចំណុចខុសគ្នាសរុប</div>
                </div>
                <div class="dev-kpi ${this.filterStatus === 'name_diff' ? 'active' : ''}" data-status="name_diff">
                  <div class="dev-kpi-num" style="color:#d97706;">${nameDiffCount}</div>
                  <div class="dev-kpi-lbl">ឈ្មោះខុសគ្នា</div>
                </div>
                <div class="dev-kpi ${this.filterStatus === 'dob_diff' ? 'active' : ''}" data-status="dob_diff">
                  <div class="dev-kpi-num" style="color:#ea580c;">${dobDiffCount}</div>
                  <div class="dev-kpi-lbl">ថ្ងៃកំណើតខុសគ្នា</div>
                </div>
                <div class="dev-kpi ${this.filterStatus === 'other_diff' ? 'active' : ''}" data-status="other_diff">
                  <div class="dev-kpi-num" style="color:#4f46e5;">${otherDiffCount}</div>
                  <div class="dev-kpi-lbl">ខុសភេទ/ថ្នាក់/សញ្ញាបត្រ</div>
                </div>
                <div class="dev-kpi ${this.filterStatus === 'missing' ? 'active' : ''}" data-status="missing">
                  <div class="dev-kpi-num" style="color:#b91c1c;">${missingCount}</div>
                  <div class="dev-kpi-lbl">បាត់/លើសសិស្ស</div>
                </div>
                <div class="dev-kpi ${this.filterStatus === 'warnings' ? 'active' : ''}" data-status="warnings">
                  <div class="dev-kpi-num" style="color:#7c3aed;">${warnCount}</div>
                  <div class="dev-kpi-lbl">កំណត់សម្គាល់ទម្រង់</div>
                </div>
              </div>
            </div>

            <div class="dev-card">
              <div style="font-weight:700;font-size:0.9rem;color:#0f172a;margin-bottom:0.65rem;">
                <i class="ri-building-2-line" style="color:#0284c7;"></i> ស្ថិតិតាមថ្នាក់ក្នុងឯកសារ Excel (${this.sheetSummaries.length} ថ្នាក់)
              </div>
              <div class="dev-class-grid">
                <div class="dev-class-pill ${this.filterClass === 'all' ? 'active' : ''}" data-cls="all">
                  <div style="font-weight:800;color:#0f172a;">គ្រប់ថ្នាក់ទាំងអស់</div>
                  <div style="font-size:0.78rem;color:#475569;margin-top:0.2rem;">
                    សរុប ${this.sheetSummaries.reduce((a, b) => a + b.excelTotal, 0)} នាក់ (ស្រី ${this.sheetSummaries.reduce((a, b) => a + b.excelFemale, 0)})
                  </div>
                </div>
                ${this.sheetSummaries.map(sm => {
                  const hasIssue = sm.nameDiffCnt > 0 || sm.dobDiffCnt > 0 || sm.otherDiffCnt > 0 || sm.excelOnlyCnt > 0 || sm.smsOnlyCnt > 0;
                  const countMismatch = sm.excelTotal !== sm.smsTotal || sm.excelFemale !== sm.smsFemale;
                  return `
                    <div class="dev-class-pill ${this.filterClass === sm.className ? 'active' : ''}" data-cls="${escapeHtml(sm.className)}">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong style="font-size:0.95rem;color:#0f172a;">ថ្នាក់ ${escapeHtml(sm.className)}</strong>
                        ${hasIssue
                          ? `<span class="dev-badge name">ខុស ${sm.nameDiffCnt + sm.dobDiffCnt + sm.otherDiffCnt + sm.excelOnlyCnt + sm.smsOnlyCnt}</span>`
                          : `<span class="dev-badge ok">១០០%</span>`}
                      </div>
                      <div style="font-size:0.77rem;color:${countMismatch ? '#b91c1c' : '#475569'};margin-top:0.25rem;">
                        Excel: <strong>${sm.excelTotal}</strong> (ស្រី ${sm.excelFemale}) • SMS: <strong>${sm.smsTotal}</strong> (ស្រី ${sm.smsFemale})
                      </div>
                      <div style="font-size:0.74rem;color:#64748b;margin-top:0.15rem;">
                        ឈ្មោះខុស: <strong>${sm.nameDiffCnt}</strong> • ថ្ងៃកំណើត: <strong>${sm.dobDiffCnt}</strong>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="dev-card" style="display:flex;flex-direction:column;gap:0.8rem;">
              <div class="dev-sync-bar">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.85rem;">
                  <span style="font-weight:700;font-size:0.84rem;color:#065f46;"><i class="ri-tools-line"></i> កែទិន្នន័យ SMS តាម Excel៖</span>
                  <label class="dev-check-opt"><input type="checkbox" id="devOptName" ${this.syncFields.name ? 'checked' : ''} /> ឈ្មោះ</label>
                  <label class="dev-check-opt"><input type="checkbox" id="devOptDob" ${this.syncFields.dob ? 'checked' : ''} /> ថ្ងៃកំណើត</label>
                  <label class="dev-check-opt"><input type="checkbox" id="devOptGender" ${this.syncFields.gender ? 'checked' : ''} /> ភេទ</label>
                  <label class="dev-check-opt"><input type="checkbox" id="devOptFromClass" ${this.syncFields.fromClass ? 'checked' : ''} /> ឡើងពីថ្នាក់</label>
                  <label class="dev-check-opt"><input type="checkbox" id="devOptDiploma" ${this.syncFields.diploma ? 'checked' : ''} /> សញ្ញាបត្រ</label>
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="devApplySyncBtn" ${selectedCount === 0 ? 'disabled' : ''}>
                  <i class="ri-save-3-line"></i> អនុវត្តកែក្នុង SMS (${selectedCount} នាក់)
                </button>
              </div>

              <div class="dev-toolbar">
                <div class="dev-toolbar-group">
                  <input type="text" id="devSearchInput" class="form-input" value="${escapeHtml(this.searchQuery)}" placeholder="ស្វែងរកឈ្មោះ អត្តលេខ ឬថ្ងៃខែឆ្នាំកំណើត..." style="min-width:250px;padding:0.42rem 0.7rem;font-size:0.84rem;" />
                  <select id="devStatusSelect" class="form-select" style="width:auto;padding:0.42rem 0.7rem;font-size:0.84rem;">
                    <option value="all" ${this.filterStatus === 'all' ? 'selected' : ''}>បង្ហាញទាំងអស់ (${totalRows})</option>
                    <option value="any_diff" ${this.filterStatus === 'any_diff' ? 'selected' : ''}>បង្ហាញតែចំណុចខុសគ្នា (${anyDiffCount})</option>
                    <option value="name_diff" ${this.filterStatus === 'name_diff' ? 'selected' : ''}>ឈ្មោះខុសគ្នា (${nameDiffCount})</option>
                    <option value="dob_diff" ${this.filterStatus === 'dob_diff' ? 'selected' : ''}>ថ្ងៃកំណើតខុសគ្នា (${dobDiffCount})</option>
                    <option value="other_diff" ${this.filterStatus === 'other_diff' ? 'selected' : ''}>ខុសភេទ/ថ្នាក់/សញ្ញាបត្រ (${otherDiffCount})</option>
                    <option value="missing" ${this.filterStatus === 'missing' ? 'selected' : ''}>បាត់/លើសសិស្ស (${missingCount})</option>
                    <option value="warnings" ${this.filterStatus === 'warnings' ? 'selected' : ''}>កំណត់សម្គាល់ទម្រង់ (${warnCount})</option>
                    <option value="ok" ${this.filterStatus === 'ok' ? 'selected' : ''}>ត្រូវគ្នា ១០០% (${okCount})</option>
                  </select>
                </div>
                <div class="dev-toolbar-group" style="font-size:0.82rem;color:#475569;">
                  បង្ហាញ <strong>${filtered.length}</strong> / ${totalRows} កំណត់ត្រា
                </div>
              </div>

              <div class="dev-table-wrap">
                <table class="dev-table">
                  <thead>
                    <tr>
                      <th style="width:34px;text-align:center;">
                        <input type="checkbox" id="devSelectAll" title="ជ្រើសទាំងអស់ដែលកំពុងបង្ហាញ" />
                      </th>
                      <th>ថ្នាក់</th>
                      <th>ល.រ</th>
                      <th>អត្តលេខ SMS</th>
                      <th>ឈ្មោះក្នុង Excel (មន្ទីរ)</th>
                      <th>ឈ្មោះក្នុងប្រព័ន្ធ SMS</th>
                      <th>ភេទ</th>
                      <th>ថ្ងៃកំណើត (Excel ↔ SMS)</th>
                      <th>ស្ថានភាព & កំណត់សម្គាល់</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered.length ? filtered.map(r => {
                      const rowCls = r.kind !== 'matched'
                        ? 'row-missing'
                        : (r.nameDiff ? 'row-name-diff' : (r.dobDiff ? 'row-dob-diff' : ''));
                      const badges = [];
                      if (r.kind === 'excel_only') {
                        badges.push('<span class="dev-badge missing">មានតែក្នុង Excel</span>');
                        if (r.otherClassHint) {
                          badges.push(`<span class="dev-badge other">ឃើញក្នុងថ្នាក់ ${escapeHtml(r.otherClassHint)}</span>`);
                        }
                      } else if (r.kind === 'sms_only') {
                        badges.push('<span class="dev-badge missing">មានតែក្នុង SMS</span>');
                      } else {
                        if (r.nameDiff) badges.push('<span class="dev-badge name">ឈ្មោះខុសគ្នា</span>');
                        if (r.dobDiff) badges.push(`<span class="dev-badge dob">${r.dobSwapped ? 'ឆ្លាស់ថ្ងៃ/ខែ' : 'ថ្ងៃកំណើតខុសគ្នា'}</span>`);
                        if (r.genderDiff) badges.push('<span class="dev-badge other">ភេទខុសគ្នា</span>');
                        if (r.fromClassDiff) badges.push(`<span class="dev-badge other">ឡើងពីថ្នាក់ (${escapeHtml(r.excel.fromClass)}↔${escapeHtml(r.smsFromClass || '—')})</span>`);
                        if (r.diplomaDiffs.length) badges.push(`<span class="dev-badge other" title="${escapeHtml(r.diplomaDiffs.join(' | '))}">សញ្ញាបត្រខុសគ្នា</span>`);
                        if (!badges.length) badges.push('<span class="dev-badge ok">ត្រូវគ្នា ១០០%</span>');
                      }
                      for (const w of (r.warnings || [])) {
                        badges.push(`<span class="dev-badge warn">${escapeHtml(w)}</span>`);
                      }

                      const exNameHtml = r.excel
                        ? (r.nameDiff ? highlightDiffHtml(r.excel.name, r.smsName) : escapeHtml(r.excel.name))
                        : '<span style="color:#94a3b8;">—</span>';
                      const smsNameHtml = r.smsName
                        ? (r.nameDiff ? highlightDiffHtml(r.smsName, r.excel ? r.excel.name : '') : escapeHtml(r.smsName))
                        : '<span style="color:#94a3b8;">—</span>';

                      const dobHtml = r.kind === 'matched'
                        ? (r.dobDiff
                          ? `<span class="dev-mono" style="color:#9a3412;font-weight:700;">${escapeHtml(r.excel.dob || '—')}</span> <span style="color:#94a3b8;">↔</span> <span class="dev-mono" style="color:#b91c1c;font-weight:700;">${escapeHtml(r.smsDob || '—')}</span>`
                          : `<span class="dev-mono">${escapeHtml(r.excel.dob || r.smsDob || '—')}</span>`)
                        : `<span class="dev-mono">${escapeHtml((r.excel ? r.excel.dob : r.smsDob) || '—')}</span>`;

                      const genderHtml = r.kind === 'matched' && r.genderDiff
                        ? `<strong style="color:#b91c1c;">${escapeHtml(r.excel.genderNorm)} ↔ ${escapeHtml(r.smsGender)}</strong>`
                        : escapeHtml((r.excel ? r.excel.genderNorm : r.smsGender) || '—');

                      return `
                        <tr class="${rowCls}">
                          <td style="text-align:center;">
                            ${r.kind === 'matched' && (r.nameDiff || r.dobDiff || r.hasOtherDiff)
                              ? `<input type="checkbox" class="dev-row-cb" data-key="${escapeHtml(r.rowKey)}" ${r.selected ? 'checked' : ''} />`
                              : ''}
                          </td>
                          <td><strong>${escapeHtml(r.className)}</strong></td>
                          <td class="dev-mono">${r.excel ? r.excel.no : '—'}</td>
                          <td class="dev-mono" style="color:#1d4ed8;">${escapeHtml(r.smsId || '—')}</td>
                          <td style="font-weight:600;">${exNameHtml}</td>
                          <td style="font-weight:600;">${smsNameHtml}</td>
                          <td style="text-align:center;">${genderHtml}</td>
                          <td>${dobHtml}</td>
                          <td><div style="display:flex;flex-wrap:wrap;gap:0.28rem;">${badges.join('')}</div></td>
                        </tr>
                      `;
                    }).join('') : `
                      <tr><td colspan="9" style="text-align:center;padding:1.5rem;color:#64748b;">មិនមានទិន្នន័យត្រូវនឹងលក្ខខណ្ឌត្រងទេ</td></tr>
                    `}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}
        </div>
      `;

      this.bindEvents(container);
    },

    bindEvents(container) {
      const dropzone = container.querySelector('#devDropzone');
      const fileInput = container.querySelector('#devFileInput');

      if (dropzone && fileInput) {
        dropzone.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (file) this.handleFileSelect(file);
        });
        dropzone.addEventListener('dragover', (e) => {
          e.preventDefault();
          dropzone.classList.add('dragover');
        });
        dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
        dropzone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropzone.classList.remove('dragover');
          const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (file) this.handleFileSelect(file);
        });
      }

      const resetBtn = container.querySelector('#devResetBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.fileName = '';
          this.sheetSummaries = [];
          this.rows = [];
          this.errorMsg = '';
          this.render(this.app);
        });
      }

      const exportBtn = container.querySelector('#devExportBtn');
      if (exportBtn) {
        exportBtn.addEventListener('click', () => this.exportReportExcel());
      }

      container.querySelectorAll('.dev-kpi[data-status]').forEach(el => {
        el.addEventListener('click', () => {
          this.filterStatus = el.dataset.status || 'all';
          this.render(this.app);
        });
      });

      container.querySelectorAll('.dev-class-pill[data-cls]').forEach(el => {
        el.addEventListener('click', () => {
          this.filterClass = el.dataset.cls || 'all';
          this.render(this.app);
        });
      });

      const searchInput = container.querySelector('#devSearchInput');
      if (searchInput) {
        searchInput.addEventListener('input', (e) => {
          this.searchQuery = e.target.value;
          const pos = e.target.selectionStart;
          this.render(this.app);
          const next = document.getElementById('devSearchInput');
          if (next) {
            next.focus();
            try { next.setSelectionRange(pos, pos); } catch (_) {}
          }
        });
      }

      const statusSel = container.querySelector('#devStatusSelect');
      if (statusSel) {
        statusSel.addEventListener('change', (e) => {
          this.filterStatus = e.target.value;
          this.render(this.app);
        });
      }

      const bindOpt = (id, key) => {
        const cb = container.querySelector(id);
        if (cb) cb.addEventListener('change', () => { this.syncFields[key] = cb.checked; });
      };
      bindOpt('#devOptName', 'name');
      bindOpt('#devOptDob', 'dob');
      bindOpt('#devOptGender', 'gender');
      bindOpt('#devOptFromClass', 'fromClass');
      bindOpt('#devOptDiploma', 'diploma');

      const selectAll = container.querySelector('#devSelectAll');
      if (selectAll) {
        selectAll.addEventListener('change', () => {
          const checked = selectAll.checked;
          const visibleKeys = new Set(this.getFilteredRows().map(r => r.rowKey));
          this.rows.forEach(r => {
            if (visibleKeys.has(r.rowKey) && r.kind === 'matched' && (r.nameDiff || r.dobDiff || r.hasOtherDiff)) {
              r.selected = checked;
            }
          });
          this.render(this.app);
        });
      }

      container.querySelectorAll('.dev-row-cb').forEach(cb => {
        cb.addEventListener('change', () => {
          const key = cb.dataset.key;
          const row = this.rows.find(r => r.rowKey === key);
          if (row) row.selected = cb.checked;
          const btn = container.querySelector('#devApplySyncBtn');
          if (btn) {
            const cnt = this.rows.filter(r => r.selected && r.kind === 'matched').length;
            btn.disabled = cnt === 0;
            btn.innerHTML = `<i class="ri-save-3-line"></i> អនុវត្តកែក្នុង SMS (${cnt} នាក់)`;
          }
        });
      });

      const applyBtn = container.querySelector('#devApplySyncBtn');
      if (applyBtn) {
        applyBtn.addEventListener('click', () => this.applySelectedUpdatesToSms());
      }
    }
  };

  window.SMSDeptExcelVerify = SMSDeptExcelVerify;
})(window);
