/**
 * SMS -> SIS Student Profile Excel Sync & Export Module
 * Reads an official SIS Student Profile .xlsx workbook (preserving all 17 sheets,
 * formatting, comments, data validations, and SIS Class/Grade Level), matches students
 * against SMS by exact or fuzzy Khmer name (with DOB disambiguation), highlights any
 * SIS vs SMS class mismatches (showing actual SMS class without modifying SIS Class),
 * updates fields from SMS, and exports a ready-to-upload SIS .xlsx file.
 */
(function (window) {
  'use strict';

  const COL = {
    NO: 1,                  // A: No.
    STUDENT_ID: 2,          // B: Student ID (KEEP SIS ID!)
    FAMILY_NAME: 3,         // C: Family name
    GIVEN_NAME: 4,          // D: Given name
    LATIN_NAME: 5,          // E: Name in latin
    GRADE_LEVEL: 6,         // F: Grade Level (DO NOT MODIFY)
    CLASS: 7,               // G: Class (DO NOT MODIFY)
    STATUS: 8,              // H: Status
    DOB: 9,                 // I: Date of birth
    POB: 10,                // J: Place of birth
    PHONE: 11,              // K: Phone number
    GENDER: 12,             // L: Gender (Male / Female)
    STUDENT_TYPE: 13,       // M: Student Type
    ENROLLMENT_DATE: 14,    // N: Enrollment Date
    MAJOR: 15,              // O: Major
    MIDTERM_TRANSFER: 16,   // P: Mid-term transfer
    BIRTH_CERT_ID: 17,      // Q: Birth certificate ID
    ORPHAN: 26,             // Z: Orphan
    POOR: 27,               // AA: Poor
    DISABLED: 28,           // AB: Disabled
    SCHOLARSHIP: 30,        // AD: Scholarship
    WEIGHT: 31,             // AE: Weight
    HEIGHT: 32,             // AF: Height
    PERM_CITY: 35,          // AI: Permanent City/Province
    PERM_DIST: 36,          // AJ: Permanent District
    PERM_WARD: 37,          // AK: Permanent Ward/Commune
    PERM_VILLAGE: 38,       // AL: Permanent Group/Village
    CURR_CITY: 40,          // AN: Current City/Province
    CURR_DIST: 41,          // AO: Current District
    CURR_WARD: 42,          // AP: Current Ward/Commune
    CURR_VILLAGE: 43,       // AQ: Current Group/Village
    FATHER_NAME: 45,        // AS: Father's full name
    FATHER_JOB: 47,         // AU: Father's occupation
    FATHER_PHONE: 48,       // AV: Father's phone number
    MOTHER_NAME: 51,        // AY: Mother's full name
    MOTHER_JOB: 53,         // BA: Mother's occupation
    MOTHER_PHONE: 54,       // BB: Mother's phone number
    PROTECTOR_NAME: 57,     // BE: Protector's full name
    PROTECTOR_JOB: 59,      // BG: Protector's occupation
    PROTECTOR_PHONE: 60,    // BH: Protector's phone number
    SIS_ERROR: 63           // BK: SIS Import Error message (present in SIS Error files)
  };

  // Khmer diacritics/modifiers often typed inconsistently between systems
  const KHMER_LOOSE_RE = /[\u17B6-\u17D3\u17DD\u200B\u200C\u200D\s]+/g;
  const KHMER_SUB_RE = /[\u17C9\u17CA\u17CB\u17CC\u17CD\u17CE\u17CF\u17D0\u17D1\u17D3\u200B\u200C\u200D]/g;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cellText(cell) {
    if (!cell || cell.value == null) return '';
    const v = cell.value;
    if (typeof v === 'string') return v.trim();
    if (typeof v === 'number') return String(v);
    if (v instanceof Date) {
      const dd = String(v.getDate()).padStart(2, '0');
      const mm = String(v.getMonth() + 1).padStart(2, '0');
      const yyyy = v.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    }
    if (typeof v === 'object') {
      if (Array.isArray(v.richText)) return v.richText.map(r => r.text || '').join('').trim();
      if (v.result != null) return String(v.result).trim();
      if (v.text != null) return String(v.text).trim();
    }
    return String(v).trim();
  }

  function normalizeSpaces(s) {
    return String(s || '').replace(/[\u200B\u200C\u200D]/g, '').replace(/\s+/g, ' ').trim();
  }

  function normalizeDob(dob) {
    const s = normalizeSpaces(dob);
    if (!s) return '';
    let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (m) return `${m[3].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[1]}`;
    m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (m) return `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[3]}`;
    return s;
  }

  function smsGenderToSis(g) {
    const s = normalizeSpaces(g).toLowerCase();
    if (s === 'ប្រុស' || s === 'ប' || s === 'male' || s === 'm') return 'Male';
    if (s === 'ស្រី' || s === 'ស' || s === 'female' || s === 'f') return 'Female';
    return '';
  }

  function splitKhmerName(student) {
    const ln = normalizeSpaces(student.lastName);
    const fn = normalizeSpaces(student.firstName);
    if (ln && fn) return { familyName: ln, givenName: fn };
    const full = normalizeSpaces(student.khmerName);
    if (!full) return { familyName: ln, givenName: fn };
    const idx = full.indexOf(' ');
    if (idx === -1) return { familyName: full, givenName: '' };
    return {
      familyName: full.slice(0, idx).trim(),
      givenName: full.slice(idx + 1).trim()
    };
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= n; j++) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev; prev = curr; curr = tmp;
    }
    return prev[n];
  }

  function similarity(a, b) {
    if (!a && !b) return 1;
    if (!a || !b) return 0;
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    return 1 - (levenshtein(a, b) / maxLen);
  }

  function khmerNameSimilarity(nameA, nameB) {
    const a = normalizeSpaces(nameA);
    const b = normalizeSpaces(nameB);
    if (!a || !b) return 0;
    if (a === b) return 1;
    const rawSim = similarity(a, b);
    const aSub = a.replace(KHMER_SUB_RE, '');
    const bSub = b.replace(KHMER_SUB_RE, '');
    const subSim = similarity(aSub, bSub);
    const aCons = a.replace(KHMER_LOOSE_RE, '');
    const bCons = b.replace(KHMER_LOOSE_RE, '');
    const consSim = (aCons && bCons) ? similarity(aCons, bCons) : 0;
    return Math.max(rawSim, subSim * 0.98, consSim * 0.92);
  }

  function extractGradeNum(clsOrGrade) {
    const s = normalizeSpaces(clsOrGrade)
      .replace(/[០-៩]/g, ch => String('០១២៣៤៥៦៧៨៩'.indexOf(ch)));
    const m = s.match(/(\d{1,2})/);
    return m ? m[1] : '';
  }

  /**
   * Clean and validate Cambodian phone numbers so SIS never rejects with
   * "Unrecognized carrier. Please enter a valid phone number".
   * - Converts Khmer digits to ASCII digits
   * - Strips spaces, dashes, dots, parentheses, zero-width chars
   * - Normalizes +855 / 855 country code to leading 0
   * - Validates exact Cambodian carrier prefixes & 9-digit vs 10-digit lengths
   * Returns cleaned digits string if valid, or '' if invalid/unrecognized.
   */
  function sanitizeCambodiaPhone(raw) {
    let s = normalizeSpaces(raw)
      .replace(/[០-៩]/g, ch => String('០១២៣៤៥៦៧៨៩'.indexOf(ch)));
    if (!s) return '';
    // Keep only leading + and digits
    s = s.replace(/[\s\-().\/_,]+/g, '');
    if (s.startsWith('+855')) {
      s = '0' + s.slice(4);
    } else if (s.startsWith('855') && s.length >= 11 && s.length <= 12) {
      s = '0' + s.slice(3);
    }
    if (!/^\d+$/.test(s)) return '';
    // 10-digit Cambodian mobile prefixes: 031, 071, 076, 088, 096, 097
    if (/^0(31|71|76|88|96|97)\d{7}$/.test(s)) return s;
    // 9-digit Cambodian mobile & landline prefixes
    if (/^0(1[0-9]|2[3-6]|3[2-6]|4[2-4]|5[2-5]|6[0-9]|7[02-57-9]|8[013-79]|9[023589])\d{6}$/.test(s)) return s;
    return '';
  }

  const SMSSisSync = {
    app: null,
    workbook: null,
    fileName: '',
    sheetName: 'Student',
    lookups: { cities: [], districtsByCity: {}, wardsByDistrict: {} },
    rows: [],
    options: {
      updateBasic: true,
      updateStudentPhone: false,
      updatePersonal: true,
      updateAddress: true,
      updateParents: true
    },
    filterMode: 'all',
    filterClass: 'all',
    searchQuery: '',
    editingRowIdx: null,
    stylesInjected: false,

    injectStyles() {
      if (this.stylesInjected) return;
      this.stylesInjected = true;
      const style = document.createElement('style');
      style.id = 'sis-sync-styles';
      style.textContent = `
        .sis-wrap { display: flex; flex-direction: column; gap: 1rem; padding-bottom: 2rem; }
        .sis-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.15rem 1.25rem; box-shadow: 0 1px 3px rgba(15,23,42,0.04); }
        .sis-upload-zone {
          border: 2px dashed #94a3b8; border-radius: 14px; padding: 1.75rem 1.25rem;
          text-align: center; background: linear-gradient(135deg, #f8fafc 0%, #f0fdfa 100%);
          cursor: pointer; transition: all 0.2s ease;
        }
        .sis-upload-zone:hover, .sis-upload-zone.dragover {
          border-color: #0d9488; background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%);
        }
        .sis-upload-icon { font-size: 2.3rem; color: #0d9488; margin-bottom: 0.35rem; }
        .sis-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); gap: 0.75rem; }
        .sis-kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 0.85rem 1rem; display: flex; flex-direction: column; gap: 0.2rem; }
        .sis-kpi-label { font-size: 0.78rem; color: #64748b; font-weight: 600; }
        .sis-kpi-val { font-size: 1.45rem; font-weight: 800; color: #0f172a; }
        .sis-kpi.ok { background: #ecfdf5; border-color: #a7f3d0; } .sis-kpi.ok .sis-kpi-val { color: #047857; }
        .sis-kpi.warn { background: #fffbeb; border-color: #fde68a; } .sis-kpi.warn .sis-kpi-val { color: #b45309; }
        .sis-kpi.purple { background: #f5f3ff; border-color: #ddd6fe; } .sis-kpi.purple .sis-kpi-val { color: #6d28d9; }
        .sis-kpi.err { background: #fef2f2; border-color: #fecaca; } .sis-kpi.err .sis-kpi-val { color: #b91c1c; }
        .sis-controls { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; }
        .sis-opt-group { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }
        .sis-opt-chk { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.84rem; font-weight: 600; color: #334155; cursor: pointer; background: #f1f5f9; padding: 0.35rem 0.65rem; border-radius: 8px; }
        .sis-pills { display: flex; flex-wrap: wrap; gap: 0.4rem; }
        .sis-pill { border: 1px solid #cbd5e1; background: #fff; color: #334155; padding: 0.35rem 0.75rem; border-radius: 999px; font-size: 0.8rem; font-weight: 600; cursor: pointer; transition: all 0.15s; }
        .sis-pill:hover { background: #f1f5f9; }
        .sis-pill.active { background: #0f766e; border-color: #0f766e; color: #fff; }
        .sis-table-wrap { overflow-x: auto; max-height: 62vh; overflow-y: auto; border: 1px solid #e2e8f0; border-radius: 10px; }
        .sis-table { width: 100%; border-collapse: collapse; font-size: 0.83rem; }
        .sis-table th { position: sticky; top: 0; background: #f8fafc; color: #334155; font-weight: 700; text-align: left; padding: 0.6rem 0.65rem; border-bottom: 2px solid #e2e8f0; white-space: nowrap; z-index: 2; }
        .sis-table td { padding: 0.55rem 0.65rem; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
        .sis-table tr:hover td { background: #f8fafc; }
        .sis-table tr.row-mismatch td { background: #faf5ff; }
        .sis-table tr.row-fuzzy td { background: #fffbeb; }
        .sis-table tr.row-unmatched td { background: #fef2f2; }
        .sis-badge { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.18rem 0.5rem; border-radius: 999px; font-size: 0.74rem; font-weight: 700; white-space: nowrap; }
        .sis-badge.exact { background: #d1fae5; color: #065f46; }
        .sis-badge.fuzzy { background: #fef3c7; color: #92400e; }
        .sis-badge.unmatched { background: #fee2e2; color: #991b1b; }
        .sis-badge.cls-ok { background: #e0f2fe; color: #075985; }
        .sis-badge.cls-diff { background: #ede9fe; color: #5b21b6; border: 1px solid #c4b5fd; }
        .sis-badge.field-tag { background: #f1f5f9; color: #475569; font-weight: 600; font-size: 0.71rem; }
        .sis-diff-old { color: #94a3b8; text-decoration: line-through; font-size: 0.78rem; }
        .sis-diff-new { color: #0f766e; font-weight: 700; }
        .sis-btn { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.55rem 1rem; border-radius: 10px; font-size: 0.85rem; font-weight: 700; cursor: pointer; border: none; transition: all 0.15s; }
        .sis-btn-primary { background: linear-gradient(135deg, #0d9488, #0f766e); color: #fff; box-shadow: 0 2px 6px rgba(13,148,136,0.25); }
        .sis-btn-primary:hover { filter: brightness(1.06); }
        .sis-btn-secondary { background: #f5f3ff; color: #5b21b6; border: 1px solid #c4b5fd; }
        .sis-btn-secondary:hover { background: #ede9fe; }
        .sis-btn-ghost { background: #f1f5f9; color: #334155; }
        .sis-btn-ghost:hover { background: #e2e8f0; }
        .sis-btn-xs { padding: 0.22rem 0.5rem; font-size: 0.74rem; border-radius: 6px; }
        .sis-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.45); z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 1rem; }
        .sis-modal { background: #fff; border-radius: 14px; width: 100%; max-width: 620px; max-height: 82vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.22); }
        .sis-modal-head { padding: 0.9rem 1.15rem; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; font-weight: 700; }
        .sis-modal-body { padding: 0.9rem 1.15rem; overflow-y: auto; display: flex; flex-direction: column; gap: 0.65rem; }
        .sis-cand-item { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.55rem 0.75rem; border: 1px solid #e2e8f0; border-radius: 9px; cursor: pointer; }
        .sis-cand-item:hover { background: #f0fdfa; border-color: #14b8a6; }
      `;
      document.head.appendChild(style);
    },

    render(app) {
      if (app) this.app = app;
      this.injectStyles();
      const panel = document.getElementById('sisSyncPanel');
      if (!panel) return;

      const smsCount = this.getActiveSmsStudents().length;

      if (!this.workbook) {
        panel.innerHTML = `
          <div class="sis-wrap">
            <div class="sis-card">
              <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem;">
                <div>
                  <h3 style="margin:0; font-size:1.05rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:0.45rem;">
                    <i class="ri-file-excel-2-line" style="color:#0d9488;"></i>
                    ផ្ទេរ និង Update ព័ត៌មានសិស្សពី SMS ទៅប្រព័ន្ធ SIS (Excel)
                  </h3>
                  <p style="margin:0.2rem 0 0; font-size:0.82rem; color:#64748b;">
                    ផ្ទុកឯកសារ Excel ទម្រង់ SIS (Sheet <code>Student</code>) — ប្រព័ន្ធនឹងផ្គូផ្គងឈ្មោះដូច ឬប្រហាក់ប្រហែល យកទិន្នន័យពី SMS ទៅ Update ដោយ<strong>រក្សាទុកថ្នាក់ SIS ដដែល</strong> និងបង្ហាញ<strong>ថ្នាក់ជាក់ស្ដែង</strong>បើខុសថ្នាក់។
                  </p>
                </div>
                <span class="sis-badge cls-ok"><i class="ri-database-2-line"></i> សិស្សក្នុង SMS: ${smsCount} នាក់</span>
              </div>

              <div class="sis-upload-zone" id="sisDropZone">
                <div class="sis-upload-icon"><i class="ri-upload-cloud-2-line"></i></div>
                <div style="font-size:0.98rem; font-weight:700; color:#0f172a;">ចុចជ្រើសរើស ឬអូសទម្លាក់ឯកសារ Excel SIS (.xlsx) មកទីនេះ</div>
                <div style="font-size:0.8rem; color:#64748b; margin-top:0.3rem;">
                  គាំទ្រឯកសារ SIS ដើម (STUDENT PROFILE) — រក្សាទុកទម្រង់ ១៧ Sheets, ពណ៌, Student ID និងថ្នាក់ SIS ដើម 100%
                </div>
                <input type="file" id="sisFileInput" accept=".xlsx" style="display:none;" />
              </div>
            </div>
          </div>
        `;
        this.bindUploadEvents();
        return;
      }

      this.renderWorkspace(panel);
    },

    bindUploadEvents() {
      const zone = document.getElementById('sisDropZone');
      const input = document.getElementById('sisFileInput');
      if (!zone || !input) return;

      zone.addEventListener('click', () => input.click());
      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('dragover');
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) this.handleFileUpload(file);
      });
      input.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) this.handleFileUpload(file);
      });
    },

    getActiveSmsStudents() {
      const list = (this.app && Array.isArray(this.app.students)) ? this.app.students : [];
      return list.filter(s => s && normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`));
    },

    async handleFileUpload(file) {
      if (typeof ExcelJS === 'undefined') {
        alert('មិនអាចផ្ទុកបណ្ណាល័យ ExcelJS បានទេ។ សូម Refresh ទំព័រម្តងទៀត។');
        return;
      }
      try {
        const buf = await file.arrayBuffer();
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(buf);

        let studentSheet = wb.getWorksheet('Student');
        if (!studentSheet) {
          studentSheet = wb.worksheets.find(ws => {
            const r4 = ws.getRow(4);
            const c2 = cellText(r4.getCell(2)).toLowerCase();
            const c3 = cellText(r4.getCell(3)).toLowerCase();
            return c2.includes('student id') || c3.includes('family name');
          }) || wb.worksheets[0];
        }
        if (!studentSheet) {
          alert('រកមិនឃើញ Sheet "Student" ក្នុងឯកសារ Excel នេះទេ។');
          return;
        }

        this.originalBuffer = buf;
        this.workbook = wb;
        this.fileName = file.name;
        this.sheetName = studentSheet.name;
        this.parseLookups(wb);
        this.matchAllRows(studentSheet);
        this.filterMode = 'all';
        this.filterClass = 'all';
        this.searchQuery = '';
        this.render(this.app);
      } catch (err) {
        console.error('SIS Excel parse error:', err);
        alert('មានបញ្ហាក្នុងការអានឯកសារ Excel: ' + (err.message || err));
      }
    },

    parseLookups(wb) {
      const cities = [];
      const districtsByCity = {};
      const wardsByDistrict = {};
      const disables = [];
      const orphans = [];
      const poors = [];

      const readList = (sheetName, arr) => {
        const ws = wb.getWorksheet(sheetName);
        if (!ws) return;
        ws.eachRow((row, rn) => {
          if (rn < 2) return;
          const name = cellText(row.getCell(2));
          if (name) arr.push(name);
        });
      };

      readList('City', cities);
      readList('Disable', disables);
      readList('Orphan', orphans);
      readList('Poor', poors);

      const distWs = wb.getWorksheet('District');
      if (distWs) {
        let curCity = '';
        distWs.eachRow((row, rn) => {
          if (rn < 2) return;
          const c = cellText(row.getCell(2));
          if (c) curCity = c;
          const d = cellText(row.getCell(3));
          if (curCity && d) {
            if (!districtsByCity[curCity]) districtsByCity[curCity] = [];
            districtsByCity[curCity].push(d);
          }
        });
      }

      const wardWs = wb.getWorksheet('Ward');
      if (wardWs) {
        let curDist = '';
        wardWs.eachRow((row, rn) => {
          if (rn < 2) return;
          const d = cellText(row.getCell(2));
          if (d) curDist = d;
          const w = cellText(row.getCell(3));
          if (curDist && w) {
            if (!wardsByDistrict[curDist]) wardsByDistrict[curDist] = [];
            wardsByDistrict[curDist].push(w);
          }
        });
      }

      this.lookups = { cities, districtsByCity, wardsByDistrict, disables, orphans, poors };
    },

    resolveSisAddress(student) {
      const res = { city: '', district: '', ward: '', village: '' };
      const geo = window.CambodiaGeoHelper;
      const pCode = normalizeSpaces(student.provinceCode || student.pobProvinceCode);
      const dCode = normalizeSpaces(student.districtCode || student.pobDistrictCode);
      const cCode = normalizeSpaces(student.communeCode || student.pobCommuneCode);
      const vCode = normalizeSpaces(student.villageCode || student.pobVillageCode);

      // Normalize common Khmer typos in address text (e.g. ស្រីស្មំ -> ស្រីស្នំ)
      const rawAddr = normalizeSpaces(student.address || student.birthPlace || student.pob)
        .replace(/ស្រីស្មំ/g, 'ស្រីស្នំ');

      // Extract explicit administrative tokens from text FIRST so wrong legacy codes
      // (e.g. 1710 ក្រុងសៀមរាប instead of 1712 ស្រុកស្រីស្នំ) never override accurate text.
      const provMatch = rawAddr.match(/(?:ខេត្ត|រាជធានី)\s*([^,،]+)/);
      const distMatch = rawAddr.match(/(?:ស្រុក|ក្រុង|ខណ្ឌ)\s*([^,،]+)/);
      const commMatch = rawAddr.match(/(?:ឃុំ|សង្កាត់)\s*([^,،]+)/);
      const vilMatch = rawAddr.match(/ភូមិ\s*([^,،]+)/);

      if (vilMatch) res.village = normalizeSpaces(vilMatch[1]);

      if (geo && Array.isArray(geo.data)) {
        const normCode = c => String(c || '').replace(/^0+/, '');
        const cleanTok = s => normalizeSpaces(s).replace(/\s+/g, '');

        // 1. Resolve Province
        let prov = null;
        if (provMatch) {
          const pTok = cleanTok(provMatch[1]);
          prov = geo.data.find(p => cleanTok(p.n) === pTok)
            || geo.data.find(p => cleanTok(p.n).includes(pTok) || pTok.includes(cleanTok(p.n)));
        }
        if (!prov && pCode) {
          prov = geo.data.find(p => normCode(p.c) === normCode(pCode));
        }
        if (!prov && rawAddr) {
          prov = geo.data.find(p => rawAddr.includes(p.n.replace(/^(ខេត្ត|រាជធានី)/, '').trim()));
        }

        if (prov) {
          res.city = prov.n;

          // 2. Resolve District (prefer explicit ស្រុក/ក្រុង/ខណ្ឌ token from text)
          let dist = null;
          if (distMatch) {
            const dTok = cleanTok(distMatch[1]);
            dist = (prov.d || []).find(d => cleanTok(d.n) === dTok)
              || (prov.d || []).find(d => cleanTok(d.n).includes(dTok) || dTok.includes(cleanTok(d.n)));
          }
          // If no district token matched, infer district from explicit commune token
          if (!dist && commMatch) {
            const cmTok = cleanTok(commMatch[1]);
            for (const d of (prov.d || [])) {
              const foundCm = (d.cm || []).find(cm => cleanTok(cm.n) === cmTok);
              if (foundCm) { dist = d; break; }
            }
          }
          if (!dist && dCode) {
            dist = (prov.d || []).find(d => normCode(d.c) === normCode(dCode));
          }

          if (dist) {
            res.district = dist.t ? `${dist.t}${dist.n}` : dist.n;

            // 3. Resolve Commune/Ward (prefer explicit ឃុំ/សង្កាត់ token from text)
            let comm = null;
            if (commMatch) {
              const cmTok = cleanTok(commMatch[1]);
              comm = (dist.cm || []).find(cm => cleanTok(cm.n) === cmTok)
                || (dist.cm || []).find(cm => cleanTok(cm.n).includes(cmTok) || cmTok.includes(cleanTok(cm.n)));
            }
            if (!comm && cCode) {
              comm = (dist.cm || []).find(cm => normCode(cm.c) === normCode(cCode));
            }

            if (comm) {
              res.ward = comm.n;
              if (!res.village && vCode) {
                const vil = (comm.v || []).find(v => normCode(v.c) === normCode(vCode));
                if (vil) res.village = vil.n;
              }
            }
          }
        }
      }

      // Strictly match against SIS lookup dropdown values (never write invalid dropdown values!)
      const { cities, districtsByCity, wardsByDistrict } = this.lookups;
      if (cities && cities.length) {
        if (res.city) {
          const hit = cities.find(c => c === res.city) || cities.find(c => c.includes(res.city) || res.city.includes(c));
          res.city = hit || '';
        }
        if (res.city && res.district && districtsByCity[res.city]) {
          const dList = districtsByCity[res.city];
          const bare = res.district.replace(/^(ស្រុក|ក្រុង|ខណ្ឌ)\s*/, '');
          const hit = dList.find(d => d === res.district)
            || dList.find(d => d.replace(/\s+/g, '') === res.district.replace(/\s+/g, ''))
            || dList.find(d => d.replace(/^(ស្រុក|ក្រុង|ខណ្ឌ)\s*/, '') === bare);
          res.district = hit || '';
        } else {
          res.district = '';
        }
        if (res.district && res.ward && wardsByDistrict[res.district]) {
          const wList = wardsByDistrict[res.district];
          const bare = res.ward.replace(/^(ឃុំ|សង្កាត់)\s*/, '');
          const hit = wList.find(w => w === res.ward)
            || wList.find(w => w.replace(/\s+/g, '') === bare.replace(/\s+/g, ''));
          res.ward = hit || '';
        } else {
          res.ward = '';
        }
      }

      return res;
    },

    matchAllRows(ws) {
      const smsList = this.getActiveSmsStudents();
      const smsByGrade = new Map();
      smsList.forEach(s => {
        const gNum = extractGradeNum(s.class);
        if (!smsByGrade.has(gNum)) smsByGrade.set(gNum, []);
        smsByGrade.get(gNum).push(s);
      });

      const rows = [];
      const rowCount = ws.rowCount;
      for (let rn = 5; rn <= rowCount; rn++) {
        const row = ws.getRow(rn);
        const sisId = cellText(row.getCell(COL.STUDENT_ID));
        const sisFam = normalizeSpaces(cellText(row.getCell(COL.FAMILY_NAME)));
        const sisGiv = normalizeSpaces(cellText(row.getCell(COL.GIVEN_NAME)));
        const sisFullName = normalizeSpaces(`${sisFam} ${sisGiv}`);
        if (!sisId && !sisFullName) continue;

        const sisClass = normalizeSpaces(cellText(row.getCell(COL.CLASS)));
        const sisGrade = normalizeSpaces(cellText(row.getCell(COL.GRADE_LEVEL)));
        const sisDob = normalizeDob(cellText(row.getCell(COL.DOB)));
        const sisGender = normalizeSpaces(cellText(row.getCell(COL.GENDER)));

        rows.push({
          rowNumber: rn,
          sisNo: cellText(row.getCell(COL.NO)),
          sisId,
          sisFamilyName: sisFam,
          sisGivenName: sisGiv,
          sisFullName,
          sisGrade,
          sisClass,
          sisDob,
          sisGender,
          sisPob: cellText(row.getCell(COL.POB)),
          sisPhone: cellText(row.getCell(COL.PHONE)),
          sisFatherName: cellText(row.getCell(COL.FATHER_NAME)),
          sisMotherName: cellText(row.getCell(COL.MOTHER_NAME)),
          sisPermCity: cellText(row.getCell(COL.PERM_CITY)),
          sisError: normalizeSpaces(cellText(row.getCell(COL.SIS_ERROR))),
          smsStudent: null,
          matchType: 'unmatched',
          matchScore: 0,
          selected: false,
          changedFields: [],
          classMismatch: false
        });
      }

      // Track already-matched SMS students so one SMS student is NEVER assigned to two SIS rows
      const usedSmsIds = new Set();

      // Pass 1: Exact Name Matches (strictly within same grade level)
      for (const item of rows) {
        const sisGradeNum = extractGradeNum(item.sisClass || item.sisGrade);
        const pool = sisGradeNum ? (smsByGrade.get(sisGradeNum) || []) : smsList;

        const exactCands = pool.filter(s => {
          if (usedSmsIds.has(String(s.id))) return false;
          const sName = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
          return sName === item.sisFullName;
        });

        if (exactCands.length > 0) {
          const matched = exactCands.length === 1
            ? exactCands[0]
            : (exactCands.find(s => normalizeDob(s.dob) === item.sisDob && normalizeSpaces(s.class) === item.sisClass)
              || exactCands.find(s => normalizeDob(s.dob) === item.sisDob)
              || exactCands.find(s => normalizeSpaces(s.class) === item.sisClass)
              || exactCands[0]);
          item.smsStudent = matched;
          item.matchType = 'exact';
          item.matchScore = 1.0;
          item.selected = true;
          usedSmsIds.add(String(matched.id));
        }
      }

      // Pass 2: Fuzzy / Similar Name Matches (only against UNUSED SMS students in the same grade)
      for (const item of rows) {
        if (item.smsStudent) continue;
        const sisGradeNum = extractGradeNum(item.sisClass || item.sisGrade);
        const pool = sisGradeNum ? (smsByGrade.get(sisGradeNum) || []) : smsList;

        let bestCand = null;
        let bestTotal = 0;
        let bestNameSim = 0;

        for (const s of pool) {
          if (usedSmsIds.has(String(s.id))) continue;
          const sName = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
          const nameSim = khmerNameSimilarity(item.sisFullName, sName);
          if (nameSim < 0.65) continue;

          const sDob = normalizeDob(s.dob);
          const dobMatch = Boolean(item.sisDob && sDob && item.sisDob === sDob);
          const sameClass = Boolean(item.sisClass && normalizeSpaces(s.class) === item.sisClass);

          // Require strong name similarity (>= 78%), or moderate similarity (>= 65%) + exact DOB
          if (nameSim < 0.78 && !dobMatch) continue;

          const total = nameSim + (dobMatch ? 0.25 : 0) + (sameClass ? 0.05 : 0);
          if (total > bestTotal) {
            bestTotal = total;
            bestNameSim = nameSim;
            bestCand = s;
          }
        }

        if (bestCand) {
          item.smsStudent = bestCand;
          item.matchType = 'fuzzy';
          item.matchScore = bestNameSim;
          item.selected = true;
          usedSmsIds.add(String(bestCand.id));
        }
      }

      for (const item of rows) {
        this.recomputeRowDiffs(item);
      }
      this.rows = rows;
    },

    recomputeRowDiffs(item) {
      const s = item.smsStudent;
      if (!s) {
        item.changedFields = [];
        item.classMismatch = false;
        return;
      }

      const smsClass = normalizeSpaces(s.class);
      item.classMismatch = Boolean(item.sisClass && smsClass && item.sisClass.toUpperCase() !== smsClass.toUpperCase());

      const fields = [];
      const { familyName, givenName } = splitKhmerName(s);
      const smsDob = normalizeDob(s.dob);
      const smsGender = smsGenderToSis(s.gender);
      const smsPob = normalizeSpaces(s.birthPlace || s.pob);
      const smsPhone = normalizeSpaces(s.studentPhone || s.phone);

      if (this.options.updateBasic) {
        if (familyName && familyName !== item.sisFamilyName) fields.push('នាមត្រកូល');
        if (givenName && givenName !== item.sisGivenName) fields.push('នាមខ្លួន');
        if (normalizeSpaces(s.latinName)) fields.push('ឈ្មោះឡាតាំង');
        if (smsDob && smsDob !== item.sisDob) fields.push('ថ្ងៃកំណើត');
        if (smsGender && smsGender !== item.sisGender) fields.push('ភេទ');
        if (smsPob && smsPob !== item.sisPob) fields.push('ទីកន្លែងកំណើត');
      }
      if (this.options.updateStudentPhone) {
        if (smsPhone && smsPhone !== item.sisPhone) fields.push('ទូរស័ព្ទសិស្ស');
      }
      if (this.options.updatePersonal) {
        if (normalizeSpaces(s.birthCertNo) || normalizeSpaces(s.orphan) || normalizeSpaces(s.idPoor)
          || normalizeSpaces(s.disability) || normalizeSpaces(s.scholarship)
          || normalizeSpaces(s.weight) || normalizeSpaces(s.height)) {
          fields.push('ព័ត៌មានផ្ទាល់ខ្លួន');
        }
      }
      if (this.options.updateAddress) {
        const addr = this.resolveSisAddress(s);
        if (addr.city || addr.district || addr.ward || addr.village) {
          fields.push('អាសយដ្ឋាន');
        }
      }
      if (this.options.updateParents) {
        if (normalizeSpaces(s.fatherName) || normalizeSpaces(s.fatherJob) || normalizeSpaces(s.fatherPhone)
          || normalizeSpaces(s.motherName) || normalizeSpaces(s.motherJob) || normalizeSpaces(s.motherPhone)
          || normalizeSpaces(s.caregiverName)) {
          fields.push('ឪពុកម្ដាយ');
        }
      }
      item.changedFields = fields;
    },

    getFilteredRows() {
      const q = normalizeSpaces(this.searchQuery).toLowerCase();
      return this.rows.filter(r => {
        if (this.filterClass !== 'all' && r.sisClass !== this.filterClass) return false;
        if (this.filterMode === 'exact' && r.matchType !== 'exact') return false;
        if (this.filterMode === 'fuzzy' && r.matchType !== 'fuzzy') return false;
        if (this.filterMode === 'mismatch' && !r.classMismatch) return false;
        if (this.filterMode === 'unmatched' && r.matchType !== 'unmatched') return false;
        if (this.filterMode === 'changed' && (!r.smsStudent || r.changedFields.length === 0)) return false;
        if (q) {
          const smsName = r.smsStudent ? normalizeSpaces(r.smsStudent.khmerName) : '';
          const smsCls = r.smsStudent ? normalizeSpaces(r.smsStudent.class) : '';
          const hay = `${r.sisId} ${r.sisFullName} ${smsName} ${r.sisClass} ${smsCls} ${r.sisDob}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    },

    renderWorkspace(panel) {
      const total = this.rows.length;
      const exactCount = this.rows.filter(r => r.matchType === 'exact').length;
      const fuzzyCount = this.rows.filter(r => r.matchType === 'fuzzy').length;
      const mismatchCount = this.rows.filter(r => r.classMismatch).length;
      const unmatchedCount = this.rows.filter(r => r.matchType === 'unmatched').length;
      const selectedCount = this.rows.filter(r => r.selected && r.smsStudent).length;

      const sisErrorCount = this.rows.filter(r => r.sisError).length;
      const sisClasses = Array.from(new Set(this.rows.map(r => r.sisClass).filter(Boolean))).sort();
      const filtered = this.getFilteredRows();

      panel.innerHTML = `
        <div class="sis-wrap">
          <!-- Top Bar -->
          <div class="sis-card">
            <div class="sis-controls">
              <div>
                <h3 style="margin:0; font-size:1.02rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:0.45rem;">
                  <i class="ri-file-excel-2-fill" style="color:#0d9488;"></i>
                  ${escapeHtml(this.fileName)}
                  <span class="sis-badge cls-ok">Sheet: ${escapeHtml(this.sheetName)}</span>
                </h3>
                <p style="margin:0.2rem 0 0; font-size:0.79rem; color:#64748b;">
                  ទិន្នន័យយកតាមប្រព័ន្ធ SMS • <strong>ថ្នាក់ក្នុង SIS មិនត្រូវបានផ្លាស់ប្តូរទេ</strong> (គ្រាន់តែបង្ហាញ <strong>ថ្នាក់ជាក់ស្ដែង</strong> សម្រាប់សិស្សខុសថ្នាក់)
                </p>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center;">
                <button type="button" class="sis-btn sis-btn-ghost" id="sisChangeFileBtn">
                  <i class="ri-folder-open-line"></i> ប្តូរឯកសារ Excel
                </button>
                <button type="button" class="sis-btn sis-btn-secondary" id="sisExportMismatchBtn" ${mismatchCount === 0 && unmatchedCount === 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
                  <i class="ri-alert-line"></i> របាយការណ៍ខុសថ្នាក់ (${mismatchCount})
                </button>
                <button type="button" class="sis-btn sis-btn-primary" id="sisExportExcelBtn">
                  <i class="ri-download-2-line"></i> ទាញយក Excel SIS (${selectedCount} នាក់)
                </button>
                <input type="file" id="sisFileInputHidden" accept=".xlsx" style="display:none;" />
              </div>
            </div>

            <!-- KPI Cards -->
            ${sisErrorCount > 0 ? `
              <div style="margin-top:0.8rem; padding:0.65rem 0.9rem; border-radius:10px; background:#fef2f2; border:1px solid #fecaca; color:#991b1b; font-size:0.82rem; display:flex; align-items:center; gap:0.5rem;">
                <i class="ri-error-warning-fill" style="font-size:1.1rem;"></i>
                <span>រកឃើញ SIS Error File (<strong>${sisErrorCount} ជួរ</strong> នៅ Column BK) — ពេលទាញយក Excel ប្រព័ន្ធនឹង<strong>លុបលេខទូរស័ព្ទស្ទួន/មានរួចហើយ</strong> និង<strong>សម្អាត Column BK</strong> ដោយស្វ័យប្រវត្តិ!</span>
              </div>
            ` : ''}
            <div class="sis-kpi-grid" style="margin-top:0.95rem;">
              <div class="sis-kpi">
                <span class="sis-kpi-label">សរុបក្នុង SIS Excel</span>
                <span class="sis-kpi-val">${total}</span>
              </div>
              <div class="sis-kpi ok">
                <span class="sis-kpi-label">ឈ្មោះដូចគ្នា 100%</span>
                <span class="sis-kpi-val">${exactCount}</span>
              </div>
              <div class="sis-kpi warn">
                <span class="sis-kpi-label">ឈ្មោះប្រហាក់ប្រហែល</span>
                <span class="sis-kpi-val">${fuzzyCount}</span>
              </div>
              <div class="sis-kpi purple">
                <span class="sis-kpi-label">ខុសថ្នាក់ (SIS ≠ ជាក់ស្ដែង)</span>
                <span class="sis-kpi-val">${mismatchCount}</span>
              </div>
              <div class="sis-kpi err">
                <span class="sis-kpi-label">រកមិនឃើញក្នុង SMS</span>
                <span class="sis-kpi-val">${unmatchedCount}</span>
              </div>
            </div>
          </div>

          <!-- Options & Filter Bar -->
          <div class="sis-card" style="display:flex; flex-direction:column; gap:0.8rem;">
            <div class="sis-controls">
              <div class="sis-opt-group">
                <span style="font-size:0.82rem; font-weight:700; color:#475569;">ទិន្នន័យត្រូវ Update ពី SMS៖</span>
                <label class="sis-opt-chk">
                  <input type="checkbox" id="sisOptBasic" ${this.options.updateBasic ? 'checked' : ''} /> ឈ្មោះ ភេទ ថ្ងៃកំណើត ទីកន្លែងកំណើត
                </label>
                <label class="sis-opt-chk" title="SIS តម្រូវឱ្យលេខទូរស័ព្ទសិស្ស (Col K) មិនស្ទួនទូទាំងប្រព័ន្ធ — បិទជាលំនាំដើមដើម្បីជៀសវាង Error 'Phone number is already existed'">
                  <input type="checkbox" id="sisOptStudentPhone" ${this.options.updateStudentPhone ? 'checked' : ''} /> ទូរស័ព្ទសិស្ស (Col K)
                </label>
                <label class="sis-opt-chk">
                  <input type="checkbox" id="sisOptPersonal" ${this.options.updatePersonal ? 'checked' : ''} /> ព័ត៌មានផ្ទាល់ខ្លួន
                </label>
                <label class="sis-opt-chk">
                  <input type="checkbox" id="sisOptAddress" ${this.options.updateAddress ? 'checked' : ''} /> អាសយដ្ឋាន
                </label>
                <label class="sis-opt-chk">
                  <input type="checkbox" id="sisOptParents" ${this.options.updateParents ? 'checked' : ''} /> ព័ត៌មានឪពុកម្ដាយ
                </label>
              </div>
            </div>

            <div class="sis-controls">
              <div class="sis-pills" id="sisFilterPills">
                <button type="button" class="sis-pill ${this.filterMode === 'all' ? 'active' : ''}" data-filter="all">ទាំងអស់ (${total})</button>
                <button type="button" class="sis-pill ${this.filterMode === 'exact' ? 'active' : ''}" data-filter="exact">ដូចគ្នា 100% (${exactCount})</button>
                <button type="button" class="sis-pill ${this.filterMode === 'fuzzy' ? 'active' : ''}" data-filter="fuzzy">ប្រហាក់ប្រហែល (${fuzzyCount})</button>
                <button type="button" class="sis-pill ${this.filterMode === 'mismatch' ? 'active' : ''}" data-filter="mismatch">ខុសថ្នាក់ (${mismatchCount})</button>
                <button type="button" class="sis-pill ${this.filterMode === 'unmatched' ? 'active' : ''}" data-filter="unmatched">រកមិនឃើញ (${unmatchedCount})</button>
              </div>
              <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
                <select id="sisClassFilter" class="form-input" style="padding:0.35rem 0.65rem; font-size:0.82rem; width:auto;">
                  <option value="all">គ្រប់ថ្នាក់ SIS</option>
                  ${sisClasses.map(c => `<option value="${escapeHtml(c)}" ${this.filterClass === c ? 'selected' : ''}>ថ្នាក់ ${escapeHtml(c)}</option>`).join('')}
                </select>
                <input type="text" id="sisSearchInput" class="form-input" placeholder="ស្វែងរកឈ្មោះ, ID, ថ្នាក់..." value="${escapeHtml(this.searchQuery)}" style="padding:0.35rem 0.7rem; font-size:0.82rem; width:210px;" />
              </div>
            </div>

            <!-- Table -->
            <div class="sis-table-wrap">
              <table class="sis-table">
                <thead>
                  <tr>
                    <th style="width:36px;"><input type="checkbox" id="sisToggleAllChk" title="ជ្រើស/ដកទាំងអស់" /></th>
                    <th>ជួរ</th>
                    <th>SIS Student ID</th>
                    <th>ឈ្មោះក្នុង SIS → ឈ្មោះ SMS</th>
                    <th>ថ្នាក់ SIS</th>
                    <th>ថ្នាក់ជាក់ស្ដែង (SMS)</th>
                    <th>ភេទ / ថ្ងៃកំណើត</th>
                    <th>ទិន្នន័យ Update</th>
                    <th>ស្ថានភាព</th>
                    <th>សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.length === 0 ? `
                    <tr><td colspan="10" style="text-align:center; padding:2rem; color:#64748b;">មិនមានទិន្នន័យត្រូវតាមលក្ខខណ្ឌស្វែងរកទេ</td></tr>
                  ` : filtered.map(r => this.renderRowHtml(r)).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;

      this.bindWorkspaceEvents();
    },

    renderRowHtml(r) {
      const idx = this.rows.indexOf(r);
      const s = r.smsStudent;
      const rowCls = r.matchType === 'unmatched'
        ? 'row-unmatched'
        : (r.classMismatch ? 'row-mismatch' : (r.matchType === 'fuzzy' ? 'row-fuzzy' : ''));

      let nameHtml = `<strong>${escapeHtml(r.sisFullName)}</strong>`;
      if (s) {
        const smsFull = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
        if (smsFull && smsFull !== r.sisFullName) {
          nameHtml = `<div class="sis-diff-old">${escapeHtml(r.sisFullName)}</div><div class="sis-diff-new">${escapeHtml(smsFull)}</div>`;
        }
      }

      const smsClass = s ? normalizeSpaces(s.class) : '';
      let actualClsHtml = '<span style="color:#94a3b8;">—</span>';
      if (s) {
        if (r.classMismatch) {
          actualClsHtml = `<span class="sis-badge cls-diff"><i class="ri-error-warning-line"></i> ថ្នាក់ជាក់ស្ដែង: ${escapeHtml(smsClass)}</span>`;
        } else {
          actualClsHtml = `<span class="sis-badge cls-ok">${escapeHtml(smsClass)}</span>`;
        }
      }

      let dobGenderHtml = `<div>${escapeHtml(r.sisGender || '—')} • ${escapeHtml(r.sisDob || '—')}</div>`;
      if (s) {
        const smsDob = normalizeDob(s.dob);
        const smsG = smsGenderToSis(s.gender);
        const dobDiff = smsDob && smsDob !== r.sisDob;
        const gDiff = smsG && smsG !== r.sisGender;
        if (dobDiff || gDiff) {
          dobGenderHtml = `
            <div class="sis-diff-old">${escapeHtml(r.sisGender || '—')} • ${escapeHtml(r.sisDob || '—')}</div>
            <div class="sis-diff-new">${escapeHtml(smsG || r.sisGender || '—')} • ${escapeHtml(smsDob || r.sisDob || '—')}</div>
          `;
        }
      }

      let statusBadge = '<span class="sis-badge unmatched">រកមិនឃើញ</span>';
      if (r.matchType === 'exact') {
        statusBadge = '<span class="sis-badge exact">ដូចគ្នា 100%</span>';
      } else if (r.matchType === 'fuzzy') {
        const pct = Math.round(r.matchScore * 100);
        statusBadge = `<span class="sis-badge fuzzy">ប្រហាក់ប្រហែល ${pct}%</span>`;
      } else if (r.matchType === 'manual') {
        statusBadge = '<span class="sis-badge exact" style="background:#dbeafe;color:#1e40af;">ជ្រើសដោយដៃ</span>';
      }

      const tagsHtml = r.changedFields.length
        ? r.changedFields.map(f => `<span class="sis-badge field-tag">${escapeHtml(f)}</span>`).join(' ')
        : '<span style="color:#94a3b8; font-size:0.75rem;">—</span>';

      return `
        <tr class="${rowCls}" data-row-idx="${idx}">
          <td><input type="checkbox" class="sis-row-chk" data-idx="${idx}" ${r.selected && s ? 'checked' : ''} ${!s ? 'disabled' : ''} /></td>
          <td style="color:#64748b;">${r.rowNumber}</td>
          <td style="font-family:monospace; font-size:0.79rem;">${escapeHtml(r.sisId)}</td>
          <td>${nameHtml}</td>
          <td><strong>${escapeHtml(r.sisClass || '—')}</strong></td>
          <td>${actualClsHtml}</td>
          <td>${dobGenderHtml}</td>
          <td style="max-width:210px;"><div style="display:flex; flex-wrap:wrap; gap:0.2rem;">${tagsHtml}</div></td>
          <td>${statusBadge}</td>
          <td>
            <button type="button" class="sis-btn sis-btn-ghost sis-btn-xs sis-rematch-btn" data-idx="${idx}" title="ជ្រើសរើសសិស្ស SMS ដោយដៃ">
              <i class="ri-user-search-line"></i> ផ្គូផ្គង
            </button>
          </td>
        </tr>
      `;
    },

    bindWorkspaceEvents() {
      const changeBtn = document.getElementById('sisChangeFileBtn');
      const hiddenInput = document.getElementById('sisFileInputHidden');
      if (changeBtn && hiddenInput) {
        changeBtn.addEventListener('click', () => hiddenInput.click());
        hiddenInput.addEventListener('change', (e) => {
          const f = e.target.files && e.target.files[0];
          if (f) this.handleFileUpload(f);
        });
      }

      const optMap = [
        ['sisOptBasic', 'updateBasic'],
        ['sisOptStudentPhone', 'updateStudentPhone'],
        ['sisOptPersonal', 'updatePersonal'],
        ['sisOptAddress', 'updateAddress'],
        ['sisOptParents', 'updateParents']
      ];
      optMap.forEach(([id, key]) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('change', () => {
            this.options[key] = el.checked;
            this.rows.forEach(r => this.recomputeRowDiffs(r));
            this.render(this.app);
          });
        }
      });

      const pills = document.getElementById('sisFilterPills');
      if (pills) {
        pills.querySelectorAll('.sis-pill').forEach(btn => {
          btn.addEventListener('click', () => {
            this.filterMode = btn.dataset.filter || 'all';
            this.render(this.app);
          });
        });
      }

      const clsSel = document.getElementById('sisClassFilter');
      if (clsSel) {
        clsSel.addEventListener('change', () => {
          this.filterClass = clsSel.value;
          this.render(this.app);
        });
      }

      const searchInp = document.getElementById('sisSearchInput');
      if (searchInp) {
        searchInp.addEventListener('input', () => {
          this.searchQuery = searchInp.value;
          const pos = searchInp.selectionStart;
          this.render(this.app);
          const nextInp = document.getElementById('sisSearchInput');
          if (nextInp) {
            nextInp.focus();
            try { nextInp.setSelectionRange(pos, pos); } catch (_) {}
          }
        });
      }

      const toggleAll = document.getElementById('sisToggleAllChk');
      if (toggleAll) {
        const visible = this.getFilteredRows().filter(r => r.smsStudent);
        toggleAll.checked = visible.length > 0 && visible.every(r => r.selected);
        toggleAll.addEventListener('change', () => {
          visible.forEach(r => { r.selected = toggleAll.checked; });
          this.render(this.app);
        });
      }

      document.querySelectorAll('.sis-row-chk').forEach(chk => {
        chk.addEventListener('change', () => {
          const idx = Number(chk.dataset.idx);
          if (this.rows[idx]) this.rows[idx].selected = chk.checked;
          const btn = document.getElementById('sisExportExcelBtn');
          if (btn) {
            const cnt = this.rows.filter(r => r.selected && r.smsStudent).length;
            btn.innerHTML = `<i class="ri-download-2-line"></i> ទាញយក Excel SIS (${cnt} នាក់)`;
          }
        });
      });

      document.querySelectorAll('.sis-rematch-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.openRematchModal(Number(btn.dataset.idx));
        });
      });

      const exportBtn = document.getElementById('sisExportExcelBtn');
      if (exportBtn) {
        exportBtn.addEventListener('click', () => this.exportUpdatedSisExcel());
      }

      const mismatchBtn = document.getElementById('sisExportMismatchBtn');
      if (mismatchBtn) {
        mismatchBtn.addEventListener('click', () => this.exportMismatchReport());
      }
    },

    openRematchModal(rowIdx) {
      const item = this.rows[rowIdx];
      if (!item) return;

      const existing = document.getElementById('sisRematchModal');
      if (existing) existing.remove();

      const allSmsList = this.getActiveSmsStudents();
      const sisGradeNum = extractGradeNum(item.sisClass || item.sisGrade);
      const sameGradeSms = sisGradeNum
        ? allSmsList.filter(s => extractGradeNum(s.class) === sisGradeNum)
        : allSmsList;
      let onlySameGrade = Boolean(sisGradeNum);

      const backdrop = document.createElement('div');
      backdrop.id = 'sisRematchModal';
      backdrop.className = 'sis-modal-backdrop';

      const renderCandidates = (query) => {
        const q = normalizeSpaces(query).toLowerCase();
        const sourceList = onlySameGrade ? sameGradeSms : allSmsList;
        const scored = sourceList.map(s => {
          const name = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
          const sim = khmerNameSimilarity(item.sisFullName, name);
          const dobBonus = (item.sisDob && normalizeDob(s.dob) === item.sisDob) ? 0.3 : 0;
          return { s, name, score: sim + dobBonus, sim };
        }).filter(x => {
          if (!q) return true;
          return `${x.name} ${x.s.class || ''} ${x.s.dob || ''} ${x.s.id || ''}`.toLowerCase().includes(q);
        }).sort((a, b) => b.score - a.score).slice(0, 30);

        const listEl = backdrop.querySelector('#sisCandList');
        if (!listEl) return;
        listEl.innerHTML = scored.map(x => `
          <div class="sis-cand-item" data-sms-id="${escapeHtml(x.s.id)}">
            <div>
              <div style="font-weight:700; color:#0f172a;">${escapeHtml(x.name)}</div>
              <div style="font-size:0.77rem; color:#64748b;">
                ថ្នាក់ជាក់ស្ដែង: <strong>${escapeHtml(x.s.class || '—')}</strong> • ${escapeHtml(x.s.gender || '—')} • ${escapeHtml(normalizeDob(x.s.dob) || '—')} • ID: ${escapeHtml(x.s.id)}
              </div>
            </div>
            <span class="sis-badge ${x.sim >= 0.99 ? 'exact' : 'fuzzy'}">${Math.round(x.sim * 100)}%</span>
          </div>
        `).join('') || '<div style="text-align:center;color:#64748b;padding:1rem;">រកមិនឃើញសិស្ស</div>';

        listEl.querySelectorAll('.sis-cand-item').forEach(el => {
          el.addEventListener('click', () => {
            const sid = el.dataset.smsId;
            const found = allSmsList.find(st => String(st.id) === String(sid));
            if (found) {
              item.smsStudent = found;
              item.matchType = 'manual';
              item.matchScore = 1;
              item.selected = true;
              this.recomputeRowDiffs(item);
              backdrop.remove();
              this.render(this.app);
            }
          });
        });
      };

      backdrop.innerHTML = `
        <div class="sis-modal">
          <div class="sis-modal-head">
            <span>ផ្គូផ្គងសិស្ស៖ ${escapeHtml(item.sisFullName)} (SIS ថ្នាក់ ${escapeHtml(item.sisClass)})</span>
            <button type="button" class="sis-btn sis-btn-ghost sis-btn-xs" id="sisModalCloseBtn"><i class="ri-close-line"></i></button>
          </div>
          <div class="sis-modal-body">
            <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
              <input type="text" id="sisCandSearch" class="form-input" placeholder="វាយឈ្មោះ ឬថ្នាក់សិស្សក្នុង SMS ដើម្បីស្វែងរក..." style="flex:1; min-width:200px; padding:0.45rem 0.7rem; font-size:0.85rem;" />
              ${sisGradeNum ? `<label style="display:inline-flex;align-items:center;gap:0.3rem;font-size:0.8rem;font-weight:600;color:#334155;cursor:pointer;"><input type="checkbox" id="sisSameGradeChk" checked /> តែថ្នាក់ទី${escapeHtml(sisGradeNum)}</label>` : ''}
              <button type="button" class="sis-btn sis-btn-ghost sis-btn-xs" id="sisUnlinkBtn" style="color:#b91c1c;">ដកការផ្គូផ្គង</button>
            </div>
            <div id="sisCandList" style="display:flex; flex-direction:column; gap:0.4rem;"></div>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
      renderCandidates('');

      backdrop.querySelector('#sisModalCloseBtn').addEventListener('click', () => backdrop.remove());
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
      backdrop.querySelector('#sisCandSearch').addEventListener('input', (e) => renderCandidates(e.target.value));
      const sameGradeChk = backdrop.querySelector('#sisSameGradeChk');
      if (sameGradeChk) {
        sameGradeChk.addEventListener('change', () => {
          onlySameGrade = sameGradeChk.checked;
          renderCandidates(backdrop.querySelector('#sisCandSearch').value);
        });
      }
      backdrop.querySelector('#sisUnlinkBtn').addEventListener('click', () => {
        item.smsStudent = null;
        item.matchType = 'unmatched';
        item.matchScore = 0;
        item.selected = false;
        this.recomputeRowDiffs(item);
        backdrop.remove();
        this.render(this.app);
      });
    },

    mapOrphan(val) {
      const s = normalizeSpaces(val).toLowerCase();
      if (!s) return '';
      if (s.includes('ទាំងពីរ') || s === 'both') return 'Both';
      if (s.includes('ឪពុក') || s === 'father') return 'Father';
      if (s.includes('ម្ដាយ') || s.includes('ម្តាយ') || s === 'mother') return 'Mother';
      if (s === 'none' || s.includes('គ្មាន')) return 'None';
      return '';
    },

    mapPoor(val) {
      const s = normalizeSpaces(val).toLowerCase();
      if (!s) return '';
      if (s.includes('1') || s.includes('១')) return 'Poor 1';
      if (s.includes('2') || s.includes('២')) return 'Poor 2';
      return '';
    },

    mapYesNo(val) {
      const s = normalizeSpaces(val).toLowerCase();
      if (!s) return '';
      if (s === 'yes' || s === 'true' || s === 'បាទ' || s === 'ចាស' || s === 'មាន') return 'Yes';
      if (s === 'no' || s === 'false' || s === 'ទេ' || s === 'គ្មាន') return 'No';
      return '';
    },

    mapDisabled(val) {
      const s = normalizeSpaces(val);
      if (!s) return '';
      const list = (this.lookups && this.lookups.disables) || [];
      if (!list.length) return '';
      return list.find(d => d === s) || list.find(d => s.includes(d)) || '';
    },

    arrayBufferToBase64(buffer) {
      const bytes = new Uint8Array(buffer);
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
      }
      return btoa(binary);
    },

    async exportUpdatedSisExcel() {
      if (!this.originalBuffer) return;

      const updates = [];
      const addPatch = (rowNumber, colIdx, value) => {
        const v = normalizeSpaces(value);
        if (!v) return;
        updates.push({ row: rowNumber, col: colIdx, value: v });
      };
      const addClear = (rowNumber, colIdx) => {
        updates.push({ row: rowNumber, col: colIdx, clear: true });
      };

      // Build school-wide student phone frequency map across ALL grades in SMS.
      // SIS requires Student Phone (Col K) to be globally unique across all students;
      // if siblings in different grades (e.g. 8B & 11B) share the same studentPhone,
      // skip writing Col K so SIS never rejects with "Phone number is already existed."
      const schoolStudentPhoneCount = new Map();
      for (const st of this.getActiveSmsStudents()) {
        const p = sanitizeCambodiaPhone(st.studentPhone || st.phone);
        if (p) schoolStudentPhoneCount.set(p, (schoolStudentPhoneCount.get(p) || 0) + 1);
      }

      // Pre-seed usedStudentPhones with existing valid phones from untouched SIS rows
      // so we never write a duplicate student phone (Col K) across any two rows.
      const usedStudentPhones = new Set();
      for (const item of this.rows) {
        if (!item.selected || !item.smsStudent || !this.options.updateStudentPhone) {
          const existingP = sanitizeCambodiaPhone(item.sisPhone);
          if (existingP) usedStudentPhones.add(existingP);
        }
      }

      let updatedCount = 0;
      let skippedInvalidPhones = 0;
      let skippedDupPhones = 0;
      let clearedErrorPhones = 0;

      for (const item of this.rows) {
        const rn = item.rowNumber;
        const errLower = (item.sisError || '').toLowerCase();

        // Always clear Column BK (SIS Error column) if this is an SIS Error file
        if (item.sisError) {
          addClear(rn, COL.SIS_ERROR);
        }

        // If SIS reported "Phone number is already existed" / "Phone number is duplicate" on this row,
        // clear Col K (Student Phone) and do NOT re-write it.
        const phoneBlockedBySis = errLower.includes('already existed')
          || (errLower.includes('phone number is duplicate') && !errLower.includes("father's"));
        if (phoneBlockedBySis) {
          addClear(rn, COL.PHONE);
          clearedErrorPhones++;
        }

        if (!item.selected || !item.smsStudent) continue;
        const s = item.smsStudent;

        // NOTE: NEVER touch COL.STUDENT_ID (B), COL.GRADE_LEVEL (F), or COL.CLASS (G)!
        if (this.options.updateBasic) {
          const { familyName, givenName } = splitKhmerName(s);
          addPatch(rn, COL.FAMILY_NAME, familyName);
          addPatch(rn, COL.GIVEN_NAME, givenName);
          addPatch(rn, COL.LATIN_NAME, s.latinName);
          addPatch(rn, COL.DOB, normalizeDob(s.dob));
          addPatch(rn, COL.POB, s.birthPlace || s.pob);
          addPatch(rn, COL.GENDER, smsGenderToSis(s.gender));
        }

        if (this.options.updateStudentPhone && !phoneBlockedBySis) {
          const rawStuPhone = normalizeSpaces(s.studentPhone || s.phone);
          const cleanStuPhone = sanitizeCambodiaPhone(rawStuPhone);
          if (cleanStuPhone) {
            const sharedAcrossSchool = (schoolStudentPhoneCount.get(cleanStuPhone) || 0) > 1;
            if (usedStudentPhones.has(cleanStuPhone) || sharedAcrossSchool) {
              skippedDupPhones++;
              // If the original workbook already had this duplicate phone in Col K, clear it
              if (sanitizeCambodiaPhone(item.sisPhone) === cleanStuPhone) {
                addClear(rn, COL.PHONE);
              }
            } else {
              usedStudentPhones.add(cleanStuPhone);
              addPatch(rn, COL.PHONE, cleanStuPhone);
            }
          } else if (rawStuPhone) {
            skippedInvalidPhones++;
          }
        }

        if (this.options.updatePersonal) {
          addPatch(rn, COL.BIRTH_CERT_ID, s.birthCertNo);
          addPatch(rn, COL.ORPHAN, this.mapOrphan(s.orphan));
          addPatch(rn, COL.POOR, this.mapPoor(s.idPoor));
          addPatch(rn, COL.DISABLED, this.mapDisabled(s.disability));
          addPatch(rn, COL.SCHOLARSHIP, this.mapYesNo(s.scholarship));
          addPatch(rn, COL.WEIGHT, s.weight);
          addPatch(rn, COL.HEIGHT, s.height);
        }

        if (this.options.updateAddress) {
          const addr = this.resolveSisAddress(s);
          addPatch(rn, COL.PERM_CITY, addr.city);
          addPatch(rn, COL.PERM_DIST, addr.district);
          addPatch(rn, COL.PERM_WARD, addr.ward);
          addPatch(rn, COL.PERM_VILLAGE, addr.village);
          addPatch(rn, COL.CURR_CITY, addr.city);
          addPatch(rn, COL.CURR_DIST, addr.district);
          addPatch(rn, COL.CURR_WARD, addr.ward);
          addPatch(rn, COL.CURR_VILLAGE, addr.village);
        }

        if (this.options.updateParents) {
          addPatch(rn, COL.FATHER_NAME, s.fatherName);
          addPatch(rn, COL.FATHER_JOB, s.fatherJob);

          const rawFatherPhone = normalizeSpaces(s.fatherPhone);
          const cleanFatherPhone = sanitizeCambodiaPhone(rawFatherPhone);
          if (cleanFatherPhone) {
            addPatch(rn, COL.FATHER_PHONE, cleanFatherPhone);
          } else if (rawFatherPhone) {
            skippedInvalidPhones++;
          }

          addPatch(rn, COL.MOTHER_NAME, s.motherName);
          addPatch(rn, COL.MOTHER_JOB, s.motherJob);

          const rawMotherPhone = normalizeSpaces(s.motherPhone);
          const cleanMotherPhone = sanitizeCambodiaPhone(rawMotherPhone);
          if (cleanMotherPhone) {
            if (cleanFatherPhone && cleanMotherPhone === cleanFatherPhone) {
              // SIS rejects when father's phone equals mother's phone
              skippedDupPhones++;
            } else {
              addPatch(rn, COL.MOTHER_PHONE, cleanMotherPhone);
            }
          } else if (rawMotherPhone) {
            skippedInvalidPhones++;
          }

          const protName = normalizeSpaces(s.caregiverName);
          if (protName) {
            addPatch(rn, COL.PROTECTOR_NAME, protName);
            addPatch(rn, COL.PROTECTOR_JOB, s.caregiverJob || s.guardianJob);
            const rawProtPhone = normalizeSpaces(s.caregiverPhone);
            const cleanProtPhone = sanitizeCambodiaPhone(rawProtPhone);
            if (cleanProtPhone) {
              addPatch(rn, COL.PROTECTOR_PHONE, cleanProtPhone);
            } else if (rawProtPhone) {
              skippedInvalidPhones++;
            }
          }
        }

        updatedCount++;
      }

      try {
        const res = await fetch('/api/sis-patch-xlsx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            originalBase64: this.arrayBufferToBase64(this.originalBuffer),
            sheetName: this.sheetName,
            updates
          })
        });
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(errText || `HTTP ${res.status}`);
        }
        const patchedBuf = await res.arrayBuffer();
        const baseName = this.fileName.replace(/\.xlsx$/i, '');
        const outName = `${baseName}_SMS_Updated.xlsx`;
        this.triggerDownload(patchedBuf, outName);
        if (this.app && typeof this.app.showToast === 'function') {
          const notes = [];
          if (clearedErrorPhones) notes.push(`លុបលេខមានរួចហើយក្នុង SIS ${clearedErrorPhones}`);
          if (skippedDupPhones) notes.push(`រំលងលេខទូរស័ព្ទស្ទួន ${skippedDupPhones}`);
          if (skippedInvalidPhones) notes.push(`រំលងលេខទូរស័ព្ទមិនត្រឹមត្រូវ ${skippedInvalidPhones}`);
          const suffix = notes.length ? ` (${notes.join(', ')})` : '';
          this.app.showToast(`បានទាញយកឯកសារ SIS ដើមដែល Update រួច (${updatedCount} នាក់)${suffix}!`, 'success');
        }
      } catch (err) {
        console.error('Export SIS Excel error:', err);
        alert('មិនអាច Export ឯកសារ Excel បានទេ: ' + (err.message || err));
      }
    },

    async exportMismatchReport() {
      if (typeof ExcelJS === 'undefined') return;
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('សិស្សខុសថ្នាក់ SIS vs SMS');

      ws.columns = [
        { header: 'ល.រ', key: 'no', width: 7 },
        { header: 'SIS Student ID', key: 'sisId', width: 16 },
        { header: 'ឈ្មោះក្នុង SIS', key: 'sisName', width: 24 },
        { header: 'ឈ្មោះក្នុង SMS', key: 'smsName', width: 24 },
        { header: 'ថ្នាក់ក្នុង SIS', key: 'sisClass', width: 14 },
        { header: 'ថ្នាក់ជាក់ស្ដែង (SMS)', key: 'smsClass', width: 20 },
        { header: 'ភេទ (SMS)', key: 'gender', width: 12 },
        { header: 'ថ្ងៃខែឆ្នាំកំណើត (SMS)', key: 'dob', width: 18 },
        { header: 'ស្ថានភាពផ្គូផ្គង', key: 'status', width: 22 }
      ];

      ws.getRow(1).font = { name: 'Khmer OS Siemreap', bold: true, size: 11 };
      ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } };

      const targetRows = this.rows.filter(r => r.classMismatch || r.matchType === 'unmatched');
      targetRows.forEach((r, i) => {
        const s = r.smsStudent;
        const row = ws.addRow({
          no: i + 1,
          sisId: r.sisId,
          sisName: r.sisFullName,
          smsName: s ? normalizeSpaces(s.khmerName) : '—',
          sisClass: r.sisClass,
          smsClass: s ? normalizeSpaces(s.class) : 'រកមិនឃើញក្នុង SMS',
          gender: s ? normalizeSpaces(s.gender) : r.sisGender,
          dob: s ? normalizeDob(s.dob) : r.sisDob,
          status: r.matchType === 'unmatched'
            ? 'រកមិនឃើញក្នុង SMS'
            : `ខុសថ្នាក់ (ថ្នាក់ជាក់ស្ដែង: ${normalizeSpaces(s.class)})`
        });
        row.font = { name: 'Khmer OS Siemreap', size: 10 };
      });

      const buf = await wb.xlsx.writeBuffer();
      const baseName = this.fileName.replace(/\.xlsx$/i, '');
      this.triggerDownload(buf, `${baseName}_Class_Mismatch_Report.xlsx`);
    },

    triggerDownload(buffer, fileName) {
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 500);
    }
  };

  window.SMSSisSync = SMSSisSync;
})(window);
