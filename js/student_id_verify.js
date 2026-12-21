/**
 * School Student ID Verification & Sync Module (វិ.២៨ មករា)
 * Uploads an old academic year Excel database (e.g. DB-2025-2026.xlsx),
 * verifies and matches ONLY continuing វិ.២៨ មករា students and returning dropouts
 * (excluding transfer-in students and new intakes from other schools),
 * highlights ID mismatches, returning dropouts, and collisions,
 * lets the user safely apply old-year Student IDs into SMS (migrating all
 * scores, attendance, book lending, exam arrangements, and study plans),
 * and exports a verification Excel report.
 */
(function (window) {
  'use strict';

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

  function normalizeSpaces(s) {
    return String(s == null ? '' : s)
      .replace(/[\u200B\u200C\u200D]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function toArabicDigits(s) {
    return String(s == null ? '' : s).replace(/[០-៩]/g, ch => String('០១២៣៤៥៦៧៨៩'.indexOf(ch)));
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
      if (v.result != null) {
        if (v.result instanceof Date) {
          const dd = String(v.result.getDate()).padStart(2, '0');
          const mm = String(v.result.getMonth() + 1).padStart(2, '0');
          const yyyy = v.result.getFullYear();
          return `${dd}/${mm}/${yyyy}`;
        }
        if (typeof v.result === 'object' && v.result.error) return '';
        return String(v.result).trim();
      }
      if (v.text != null) return String(v.text).trim();
    }
    return String(v).trim();
  }

  function normalizeDob(dob) {
    const s = toArabicDigits(normalizeSpaces(dob));
    if (!s || s === '0' || s === '00/00/0000') return '';
    let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (m) return `${m[3].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[1]}`;
    m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (m) return `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[3]}`;
    return s;
  }

  function buildDobFromParts(d, m, y) {
    const dd = parseInt(toArabicDigits(d), 10);
    const mm = parseInt(toArabicDigits(m), 10);
    const yy = parseInt(toArabicDigits(y), 10);
    if (!dd || !mm || !yy || yy < 1980 || yy > 2035 || mm < 1 || mm > 12 || dd < 1 || dd > 31) return '';
    return `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yy}`;
  }

  function extractGradeNum(cls) {
    const s = toArabicDigits(normalizeSpaces(cls));
    const m = s.match(/(\d{1,2})/);
    return m ? parseInt(m[1], 10) : 0;
  }

  function isOwnSchoolName(raw) {
    const s = normalizeSpaces(raw);
    if (!s) return false;
    return /^(វិ\.?\s*២៨\s*មករា|វិទ្យាល័យ\s*២៨\s*មករា)$/.test(s) || s.includes('២៨មករា') || s.includes('២៨ មករា');
  }

  function isTransferInStudent(s) {
    if (!s) return false;
    const stType = normalizeSpaces(s.studentType);
    const stStatus = normalizeSpaces(s.studentStatus);
    const tf = normalizeSpaces(s.transferFrom);
    if (stType.includes('ផ្ទេរចូល') || stStatus.includes('ផ្ទេរចូល')) return true;
    if (tf && !isOwnSchoolName(tf)) return true;
    return false;
  }

  function isRepeaterStudent(s) {
    if (!s) return false;
    if (normalizeSpaces(s.repeatGrade)) return true;
    const stType = normalizeSpaces(s.studentType);
    if (stType.includes('ត្រួត')) return true;
    return false;
  }

  function isReturningDropoutTag(s) {
    if (!s) return false;
    const hay = `${normalizeSpaces(s.studentType)} ${normalizeSpaces(s.studentStatus)} ${normalizeSpaces(s.note)}`;
    return hay.includes('ចូលរៀនឡើងវិញ') || hay.includes('បោះបង់');
  }

  /**
   * Determine if an SMS student is eligible for old-year វិ.២៨ មករា Student ID verification:
   * - EXCLUDE transfer-in students (សិស្សផ្ទេរចូល)
   * - EXCLUDE dropped/transferred-out students & incomplete placeholder rows
   * - INCLUDE continuing វិ.២៨ មករា students (G8, G9, G11, G12, G10 from វិ.២៨ មករា, G7/G10 repeaters)
   * - For new G7/G10 from other schools: exclude normally, except allow exact-name+DOB check against old-year dropouts
   */
  function classifySmsStudent(s) {
    const stStatus = normalizeSpaces(s.studentStatus);
    if (stStatus === 'ឈប់រៀន' || stStatus === 'ផ្ទេរចេញ') {
      return { eligible: false, reason: 'inactive', label: stStatus };
    }
    if (isTransferInStudent(s)) {
      return { eligible: false, reason: 'transfer_in', label: 'សិស្សផ្ទេរចូល (មិនផ្ទៀងផ្ទាត់)' };
    }

    const gradeNum = extractGradeNum(s.class);
    const rep = isRepeaterStudent(s);
    const ret = isReturningDropoutTag(s);
    const prevSchool = normalizeSpaces(s.primarySchool || s.previousSchool || s.diplomaCenter);

    if (gradeNum === 7) {
      if (rep || ret || isOwnSchoolName(prevSchool)) {
        return { eligible: true, reason: rep ? 'repeater' : 'own_school', label: rep ? 'ត្រួតថ្នាក់ទី៧' : 'វិ.២៨ មករា' };
      }
      return { eligible: false, checkDropoutOnly: true, reason: 'new_primary', label: 'សិស្សថ្មីមកពីបឋមសិក្សា' };
    }

    if (gradeNum === 10) {
      if (rep || ret || isOwnSchoolName(prevSchool)) {
        return { eligible: true, reason: rep ? 'repeater' : 'own_school', label: rep ? 'ត្រួតថ្នាក់ទី១០' : 'ឡើងពីទី៩ វិ.២៨ មករា' };
      }
      return { eligible: false, checkDropoutOnly: true, reason: 'new_other_sec', label: 'សិស្សថ្មីមកពីអនុវិទ្យាល័យផ្សេង' };
    }

    // Grades 8, 9, 11, 12 (non-transfer) are continuing students of វិ.២៨ មករា
    if (gradeNum >= 8 && gradeNum <= 12) {
      return { eligible: true, reason: rep ? 'repeater' : 'continuing', label: 'សិស្ស វិ.២៨ មករា' };
    }

    return { eligible: false, reason: 'other', label: 'ផ្សេងៗ' };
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
    return 1 - (levenshtein(a, b) / Math.max(a.length, b.length));
  }

  function khmerNameSimilarity(nameA, nameB) {
    const a = normalizeSpaces(nameA);
    const b = normalizeSpaces(nameB);
    if (!a || !b) return 0;
    if (a === b) return 1;
    const rawSim = similarity(a, b);
    const subSim = similarity(a.replace(KHMER_SUB_RE, ''), b.replace(KHMER_SUB_RE, ''));
    const aCons = a.replace(KHMER_LOOSE_RE, '');
    const bCons = b.replace(KHMER_LOOSE_RE, '');
    const consSim = (aCons && bCons) ? similarity(aCons, bCons) : 0;
    return Math.max(rawSim, subSim * 0.98, consSim * 0.92);
  }

  function normalizeGender(g) {
    const s = normalizeSpaces(g).toLowerCase();
    if (s === 'ប្រុស' || s === 'ប' || s === 'male' || s === 'm') return 'M';
    if (s === 'ស្រី' || s === 'ស' || s === 'female' || s === 'f') return 'F';
    return '';
  }

  const SMSStudentIdVerify = {
    app: null,
    fileName: '',
    sheetName: '',
    oldRecords: [],
    rows: [],
    excludedStats: { transferIn: 0, newPrimary: 0, newOtherSec: 0, inactive: 0 },
    filterMode: 'all',
    filterGrade: 'all',
    searchQuery: '',
    stylesInjected: false,

    injectStyles() {
      if (this.stylesInjected) return;
      this.stylesInjected = true;
      const style = document.createElement('style');
      style.id = 'id-verify-styles';
      style.textContent = `
        .idv-wrap { display: flex; flex-direction: column; gap: 1rem; padding-bottom: 2rem; }
        .idv-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.15rem 1.25rem; box-shadow: 0 1px 3px rgba(15,23,42,0.04); }
        .idv-upload-zone {
          border: 2px dashed #94a3b8; border-radius: 14px; padding: 1.75rem 1.25rem;
          text-align: center; background: linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%);
          cursor: pointer; transition: all 0.2s ease;
        }
        .idv-upload-zone:hover, .idv-upload-zone.dragover {
          border-color: #2563eb; background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
        }
        .idv-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.7rem; }
        .idv-kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 0.8rem 0.95rem; display: flex; flex-direction: column; gap: 0.18rem; }
        .idv-kpi-label { font-size: 0.76rem; color: #64748b; font-weight: 600; }
        .idv-kpi-val { font-size: 1.4rem; font-weight: 800; color: #0f172a; }
        .idv-kpi.ok { background: #ecfdf5; border-color: #a7f3d0; } .idv-kpi.ok .idv-kpi-val { color: #047857; }
        .idv-kpi.update { background: #eff6ff; border-color: #bfdbfe; } .idv-kpi.update .idv-kpi-val { color: #1d4ed8; }
        .idv-kpi.dropout { background: #f5f3ff; border-color: #ddd6fe; } .idv-kpi.dropout .idv-kpi-val { color: #6d28d9; }
        .idv-kpi.warn { background: #fffbeb; border-color: #fde68a; } .idv-kpi.warn .idv-kpi-val { color: #b45309; }
        .idv-kpi.err { background: #fef2f2; border-color: #fecaca; } .idv-kpi.err .idv-kpi-val { color: #b91c1c; }
        .idv-controls { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.7rem; }
        .idv-pills { display: flex; flex-wrap: wrap; gap: 0.4rem; }
        .idv-pill { border: 1px solid #cbd5e1; background: #fff; color: #334155; padding: 0.34rem 0.75rem; border-radius: 999px; font-size: 0.79rem; font-weight: 600; cursor: pointer; transition: all 0.15s; }
        .idv-pill:hover { background: #f1f5f9; }
        .idv-pill.active { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
        .idv-table-wrap { overflow-x: auto; max-height: 60vh; overflow-y: auto; border: 1px solid #e2e8f0; border-radius: 10px; }
        .idv-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
        .idv-table th { position: sticky; top: 0; background: #f8fafc; color: #334155; font-weight: 700; text-align: left; padding: 0.58rem 0.65rem; border-bottom: 2px solid #e2e8f0; white-space: nowrap; z-index: 2; }
        .idv-table td { padding: 0.52rem 0.65rem; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
        .idv-table tr:hover td { background: #f8fafc; }
        .idv-table tr.row-update td { background: #eff6ff; }
        .idv-table tr.row-dropout td { background: #faf5ff; }
        .idv-table tr.row-unmatched td { background: #fef2f2; }
        .idv-badge { display: inline-flex; align-items: center; gap: 0.22rem; padding: 0.18rem 0.52rem; border-radius: 999px; font-size: 0.73rem; font-weight: 700; white-space: nowrap; }
        .idv-badge.same { background: #d1fae5; color: #065f46; }
        .idv-badge.diff { background: #dbeafe; color: #1e40af; }
        .idv-badge.fuzzy { background: #fef3c7; color: #92400e; }
        .idv-badge.dropout { background: #ede9fe; color: #5b21b6; border: 1px solid #c4b5fd; }
        .idv-badge.unmatched { background: #fee2e2; color: #991b1b; }
        .idv-badge.collision { background: #fecaca; color: #7f1d1d; border: 1px solid #f87171; }
        .idv-btn { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.52rem 0.95rem; border-radius: 10px; font-size: 0.84rem; font-weight: 700; cursor: pointer; border: none; transition: all 0.15s; }
        .idv-btn-primary { background: linear-gradient(135deg, #2563eb, #1d4ed8); color: #fff; box-shadow: 0 2px 6px rgba(37,99,235,0.25); }
        .idv-btn-primary:hover { filter: brightness(1.06); }
        .idv-btn-success { background: linear-gradient(135deg, #0d9488, #0f766e); color: #fff; }
        .idv-btn-ghost { background: #f1f5f9; color: #334155; }
        .idv-btn-ghost:hover { background: #e2e8f0; }
        .idv-btn-xs { padding: 0.22rem 0.5rem; font-size: 0.74rem; border-radius: 6px; }
        .idv-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.8rem; }
      `;
      document.head.appendChild(style);
    },

    render(app) {
      if (app) this.app = app;
      this.injectStyles();
      const panel = document.getElementById('studentIdVerifyPanel');
      if (!panel) return;

      if (!this.oldRecords.length) {
        const allValid = this.getValidSmsStudents();
        const eligibleCount = allValid.filter(s => classifySmsStudent(s).eligible).length;
        const transferCount = allValid.filter(s => isTransferInStudent(s)).length;

        panel.innerHTML = `
          <div class="idv-wrap">
            <div class="idv-card">
              <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem;">
                <div>
                  <h3 style="margin:0; font-size:1.05rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:0.45rem;">
                    <i class="ri-shield-check-line" style="color:#2563eb;"></i>
                    ផ្ទៀងផ្ទាត់ និងប្រើអត្តលេខសិស្សឆ្នាំសិក្សាចាស់ (វិ.២៨ មករា)
                  </h3>
                  <p style="margin:0.25rem 0 0; font-size:0.82rem; color:#64748b;">
                    ផ្ទុកឯកសារ Excel ទិន្នន័យឆ្នាំសិក្សាចាស់ (ឧ. <code>DB-2025-2026.xlsx</code>) — ប្រព័ន្ធនឹងផ្ទៀងផ្ទាត់<strong>តែសិស្ស វិ.២៨ មករា</strong> និង<strong>សិស្សបោះបង់ចូលរៀនឡើងវិញ</strong> ដោយ<strong>មិនផ្ទៀងផ្ទាត់សិស្សផ្ទេរចូល</strong>ឡើយ។
                  </p>
                </div>
                <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                  <span class="idv-badge diff">ត្រូវផ្ទៀងផ្ទាត់៖ ${eligibleCount} នាក់</span>
                  <span class="idv-badge fuzzy">សិស្សផ្ទេរចូល (រំលង)៖ ${transferCount} នាក់</span>
                </div>
              </div>

              <div class="idv-upload-zone" id="idvDropZone">
                <div style="font-size:2.3rem; color:#2563eb; margin-bottom:0.35rem;"><i class="ri-file-excel-2-line"></i></div>
                <div style="font-size:0.98rem; font-weight:700; color:#0f172a;">ចុចជ្រើសរើស ឬអូសទម្លាក់ឯកសារ Excel ឆ្នាំសិក្សាចាស់ (.xlsx) មកទីនេះ</div>
                <div style="font-size:0.8rem; color:#64748b; margin-top:0.3rem;">
                  គាំទ្រទម្រង់ <code>DB-2025-2026</code> (Column B: អត្តលេខ, C–D: នាមត្រកូល/នាមខ្លួន, E: ភេទ, F–H: ថ្ងៃខែឆ្នាំកំណើត, J–K: ថ្នាក់, CA: បោះបង់)
                </div>
                <input type="file" id="idvFileInput" accept=".xlsx" style="display:none;" />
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
      const zone = document.getElementById('idvDropZone');
      const input = document.getElementById('idvFileInput');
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

    getValidSmsStudents() {
      const list = (this.app && Array.isArray(this.app.students)) ? this.app.students : [];
      return list.filter(s => {
        if (!s) return false;
        if (this.app && typeof this.app.isIncompleteLateStudent === 'function' && this.app.isIncompleteLateStudent(s)) return false;
        const name = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
        return Boolean(name);
      });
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

        // Pick DB-* sheet or first sheet containing អត្តលេខ header
        let ws = wb.worksheets.find(s => /^DB[-_\s]/i.test(s.name));
        if (!ws) {
          ws = wb.worksheets.find(s => {
            const h1 = cellText(s.getRow(1).getCell(2));
            const h2 = cellText(s.getRow(2).getCell(2));
            return h1.includes('អត្តលេខ') || h2.includes('អត្តលេខ');
          }) || wb.worksheets[0];
        }
        if (!ws) {
          alert('រកមិនឃើញទិន្នន័យក្នុងឯកសារ Excel នេះទេ។');
          return;
        }

        const parsed = this.parseOldYearSheet(ws);
        if (!parsed.length) {
          alert('រកមិនឃើញបញ្ជីសិស្សដែលមានអត្តលេខក្នុងឯកសារ Excel នេះទេ។');
          return;
        }

        this.fileName = file.name;
        this.sheetName = ws.name;
        this.oldRecords = parsed;
        this.runVerification();
        this.filterMode = 'all';
        this.filterGrade = 'all';
        this.searchQuery = '';
        this.render(this.app);
      } catch (err) {
        console.error('Student ID verify Excel parse error:', err);
        alert('មានបញ្ហាក្នុងការអានឯកសារ Excel: ' + (err.message || err));
      }
    },

    parseOldYearSheet(ws) {
      // Detect column indices from Row 1 & Row 2 headers, with exact defaults for DB-2025-2026
      const colMap = {
        id: 2,         // B: អត្តលេខ
        lastName: 3,   // C: នាមត្រកូល
        firstName: 4,  // D: នាមខ្លួន
        gender: 5,     // E: ភេទ
        dobDay: 6,     // F: ថ្ងៃ
        dobMonth: 7,   // G: ខែ
        dobYear: 8,    // H: ឆ្នាំ
        grade: 10,     // J: ថ្នាក់ទី
        room: 11,      // K: បន្ទប់
        studentType: 13, // M: ប្រភេទសិស្ស
        fromSchool: 18,  // R: មកពីសាលា
        dropoutStatus: 79, // CA: ស្ថានភាព (បោះបង់)
        startStatus: 87,   // CI: ស្ថានភាពដើមឆ្នាំ
        fullClass: 93,     // CO: ថ្នាក់ពេញ
        fullDob: 94,       // CP: dd/mm/yyyy
        fullName: 95,      // CQ: ឈ្មោះពេញ
        sisId: 96          // CR: SSIS ID
      };

      const r1 = ws.getRow(1);
      const r2 = ws.getRow(2);
      const maxCol = Math.min(ws.columnCount || 105, 120);
      for (let c = 1; c <= maxCol; c++) {
        const h1 = normalizeSpaces(cellText(r1.getCell(c)));
        const h2 = normalizeSpaces(cellText(r2.getCell(c)));
        if (h1 === 'អត្តលេខ') colMap.id = c;
        else if (h2 === 'នាមត្រកូល') colMap.lastName = c;
        else if (h2 === 'នាមខ្លួន') colMap.firstName = c;
        else if (h1 === 'ភេទ') colMap.gender = c;
        else if (h2 === 'ថ្នាក់ទី') colMap.grade = c;
        else if (h2 === 'បន្ទប់') colMap.room = c;
        else if (h2 === 'ប្រភេទសិស្ស') colMap.studentType = c;
        else if (h2.includes('មកពីសាលា')) colMap.fromSchool = c;
        else if (h1.includes('ស្ថានភាពដើមឆ្នាំ')) colMap.startStatus = c;
        else if (h1.includes('ថ្នាក់ពេញ')) colMap.fullClass = c;
        else if (h1.includes('ឈ្មោះពេញ')) colMap.fullName = c;
        else if (h1.includes('SSIS ID')) colMap.sisId = c;
        else if (h1.includes('សិស្សបោះបង់') && h2 === 'ស្ថានភាព') colMap.dropoutStatus = c;
      }

      const records = [];
      const rowCount = ws.rowCount;
      for (let rn = 3; rn <= rowCount; rn++) {
        const row = ws.getRow(rn);
        const oldId = toArabicDigits(normalizeSpaces(cellText(row.getCell(colMap.id))));
        const ln = normalizeSpaces(cellText(row.getCell(colMap.lastName)));
        const fn = normalizeSpaces(cellText(row.getCell(colMap.firstName)));
        const cqName = normalizeSpaces(cellText(row.getCell(colMap.fullName)));
        const fullName = normalizeSpaces((ln || fn) ? `${ln} ${fn}` : cqName);
        if (!oldId || !fullName) continue;

        const gender = normalizeSpaces(cellText(row.getCell(colMap.gender)));
        const dobFromParts = buildDobFromParts(
          cellText(row.getCell(colMap.dobDay)),
          cellText(row.getCell(colMap.dobMonth)),
          cellText(row.getCell(colMap.dobYear))
        );
        const dob = dobFromParts || normalizeDob(cellText(row.getCell(colMap.fullDob)));

        const gr = toArabicDigits(normalizeSpaces(cellText(row.getCell(colMap.grade))));
        const rm = normalizeSpaces(cellText(row.getCell(colMap.room)));
        const fullCls = normalizeSpaces(cellText(row.getCell(colMap.fullClass))) || `${gr}${rm}`;

        const studentType = normalizeSpaces(cellText(row.getCell(colMap.studentType)));
        const fromSchool = normalizeSpaces(cellText(row.getCell(colMap.fromSchool)));
        const dropoutStatus = normalizeSpaces(cellText(row.getCell(colMap.dropoutStatus)));
        const startStatus = normalizeSpaces(cellText(row.getCell(colMap.startStatus)));
        const sisId = toArabicDigits(normalizeSpaces(cellText(row.getCell(colMap.sisId))));

        const isDropout = dropoutStatus.includes('បោះបង់')
          || dropoutStatus.includes('ឈប់')
          || startStatus.includes('បោះបង់')
          || startStatus.includes('ឈប់');

        records.push({
          idx: records.length,
          rowNumber: rn,
          oldId,
          lastName: ln,
          firstName: fn,
          fullName,
          gender,
          genderNorm: normalizeGender(gender),
          dob,
          oldClass: fullCls,
          oldGradeNum: extractGradeNum(fullCls || gr),
          studentType,
          fromSchool,
          dropoutStatus,
          startStatus,
          isDropout,
          sisId
        });
      }
      return records;
    },

    runVerification() {
      const allSms = this.getValidSmsStudents();
      const excludedStats = { transferIn: 0, newPrimary: 0, newOtherSec: 0, inactive: 0 };

      const eligibleItems = [];
      const dropoutCheckOnly = [];

      // Build map of all existing SMS IDs to detect collisions
      const smsIdToStudent = new Map();
      allSms.forEach(s => {
        const sid = normalizeSpaces(s.id);
        if (sid) smsIdToStudent.set(sid, s);
      });

      for (const s of allSms) {
        const clsInfo = classifySmsStudent(s);
        const smsName = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
        const smsDob = normalizeDob(s.dob);
        const smsGradeNum = extractGradeNum(s.class);

        if (clsInfo.eligible) {
          eligibleItems.push({
            smsStudent: s,
            smsId: normalizeSpaces(s.id),
            smsName,
            smsClass: normalizeSpaces(s.class),
            smsGradeNum,
            smsGender: normalizeSpaces(s.gender),
            smsGenderNorm: normalizeGender(s.gender),
            smsDob,
            categoryLabel: clsInfo.label,
            isRepeater: clsInfo.reason === 'repeater',
            oldRecord: null,
            manualNewId: '',
            matchType: 'unmatched',
            matchScore: 0,
            isReturningDropout: false,
            idStatus: 'unmatched', // 'same' | 'update' | 'manual_id' | 'collision' | 'unmatched'
            collisionOwner: '',
            selected: false
          });
        } else if (clsInfo.checkDropoutOnly) {
          if (clsInfo.reason === 'new_primary') excludedStats.newPrimary++;
          else if (clsInfo.reason === 'new_other_sec') excludedStats.newOtherSec++;
          dropoutCheckOnly.push({ s, smsName, smsDob, smsGradeNum });
        } else {
          if (clsInfo.reason === 'transfer_in') excludedStats.transferIn++;
          else if (clsInfo.reason === 'inactive') excludedStats.inactive++;
        }
      }

      const usedOldIdx = new Set();

      const gradeProgressBonus = (item, rec) => {
        if (!item.smsGradeNum || !rec.oldGradeNum) return 0;
        // Normal promotion: old grade + 1 === current grade (e.g. 7->8, 8->9, 9->10, 10->11, 11->12)
        if (!item.isRepeater && rec.oldGradeNum + 1 === item.smsGradeNum) return 0.12;
        // Repeater or returning dropout: same grade
        if ((item.isRepeater || rec.isDropout) && rec.oldGradeNum === item.smsGradeNum) return 0.12;
        // Returning dropout from 1-2 grades below
        if (rec.isDropout && rec.oldGradeNum <= item.smsGradeNum) return 0.06;
        return 0;
      };

      // Pass 0: Exact ID + Name sanity (or Exact Name match first)
      // Pass 1: Exact Khmer Name Match
      for (const item of eligibleItems) {
        const cands = this.oldRecords.filter(rec => !usedOldIdx.has(rec.idx) && rec.fullName === item.smsName);
        if (!cands.length) continue;

        let best = cands[0];
        if (cands.length > 1) {
          cands.sort((a, b) => {
            const scoreA = (a.oldId === item.smsId ? 2 : 0)
              + (item.smsDob && a.dob === item.smsDob ? 1 : 0)
              + gradeProgressBonus(item, a)
              + (item.smsGenderNorm && a.genderNorm === item.smsGenderNorm ? 0.05 : 0);
            const scoreB = (b.oldId === item.smsId ? 2 : 0)
              + (item.smsDob && b.dob === item.smsDob ? 1 : 0)
              + gradeProgressBonus(item, b)
              + (item.smsGenderNorm && b.genderNorm === item.smsGenderNorm ? 0.05 : 0);
            return scoreB - scoreA;
          });
          best = cands[0];
        }

        item.oldRecord = best;
        item.matchType = 'exact';
        item.matchScore = 1.0;
        usedOldIdx.add(best.idx);
      }

      // Pass 2: Fuzzy Khmer Name Match (unused old records only)
      for (const item of eligibleItems) {
        if (item.oldRecord) continue;
        let bestRec = null;
        let bestTotal = 0;
        let bestNameSim = 0;

        for (const rec of this.oldRecords) {
          if (usedOldIdx.has(rec.idx)) continue;
          const nameSim = khmerNameSimilarity(item.smsName, rec.fullName);
          if (nameSim < 0.65) continue;

          const dobMatch = Boolean(item.smsDob && rec.dob && item.smsDob === rec.dob);
          const idMatch = Boolean(item.smsId && rec.oldId === item.smsId);
          if (nameSim < 0.78 && !dobMatch && !idMatch) continue;

          // Avoid matching completely wrong grade unless DOB or ID matches
          const gDiff = (item.smsGradeNum && rec.oldGradeNum) ? (item.smsGradeNum - rec.oldGradeNum) : 0;
          if (!dobMatch && !idMatch && !rec.isDropout && (gDiff < 0 || gDiff > 1)) continue;

          const total = nameSim + (dobMatch ? 0.25 : 0) + (idMatch ? 0.5 : 0) + gradeProgressBonus(item, rec);
          if (total > bestTotal) {
            bestTotal = total;
            bestNameSim = nameSim;
            bestRec = rec;
          }
        }

        if (bestRec) {
          item.oldRecord = bestRec;
          item.matchType = 'fuzzy';
          item.matchScore = bestNameSim;
          usedOldIdx.add(bestRec.idx);
        }
      }

      // Pass 3: Also rescue any Returning Dropouts among new G7/G10 if they EXACTLY match
      // a dropout record (name + DOB) in the old-year Excel!
      const dropoutPool = this.oldRecords.filter(rec => !usedOldIdx.has(rec.idx) && rec.isDropout);
      if (dropoutPool.length) {
        for (const cand of dropoutCheckOnly) {
          const hit = dropoutPool.find(rec =>
            !usedOldIdx.has(rec.idx)
            && rec.fullName === cand.smsName
            && cand.smsDob && rec.dob && rec.dob === cand.smsDob
          );
          if (hit) {
            usedOldIdx.add(hit.idx);
            eligibleItems.push({
              smsStudent: cand.s,
              smsId: normalizeSpaces(cand.s.id),
              smsName: cand.smsName,
              smsClass: normalizeSpaces(cand.s.class),
              smsGradeNum: cand.smsGradeNum,
              smsGender: normalizeSpaces(cand.s.gender),
              smsGenderNorm: normalizeGender(cand.s.gender),
              smsDob: cand.smsDob,
              categoryLabel: 'បោះបង់ → ចូលរៀនឡើងវិញ',
              isRepeater: false,
              oldRecord: hit,
              matchType: 'exact',
              matchScore: 1.0,
              isReturningDropout: true,
              idStatus: 'update',
              collisionOwner: '',
              selected: false
            });
          }
        }
      }

      // Compute ID status & collision checks
      this.excludedStats = excludedStats;
      this.rows = eligibleItems.sort((a, b) =>
        a.smsClass.localeCompare(b.smsClass, undefined, { numeric: true }) || a.smsName.localeCompare(b.smsName, 'km')
      );
      this.recomputeAllIdStatuses(smsIdToStudent);
    },

    resolveLiveSmsStudent(item) {
      if (!item || !this.app || !Array.isArray(this.app.students)) return item ? item.smsStudent : null;
      const list = this.app.students;
      const targetId = normalizeSpaces(item.smsId);
      if (targetId) {
        const byId = list.find(s => s && normalizeSpaces(s.id) === targetId);
        if (byId) return byId;
      }
      if (item.smsStudent && list.includes(item.smsStudent)) {
        return item.smsStudent;
      }
      const targetName = normalizeSpaces(item.smsName);
      const targetClass = normalizeSpaces(item.smsClass);
      if (targetName) {
        const byNameCls = list.find(s => {
          if (!s) return false;
          const sName = normalizeSpaces(s.khmerName || `${s.lastName || ''} ${s.firstName || ''}`);
          return sName === targetName && (!targetClass || normalizeSpaces(s.class) === targetClass);
        });
        if (byNameCls) return byNameCls;
      }
      return item.smsStudent || null;
    },

    recomputeAllIdStatuses(existingMap) {
      const smsIdToStudent = existingMap || new Map();
      if (!existingMap) {
        this.getValidSmsStudents().forEach(s => {
          const sid = normalizeSpaces(s.id);
          if (sid) smsIdToStudent.set(sid, s);
        });
      }

      // Track target IDs across rows to prevent assigning the same new ID to two students
      const targetIdCounts = new Map();
      for (const item of this.rows) {
        const liveStu = this.resolveLiveSmsStudent(item);
        if (liveStu) item.smsStudent = liveStu;
        const targetId = item.oldRecord ? item.oldRecord.oldId : toArabicDigits(normalizeSpaces(item.manualNewId));
        if (targetId && targetId !== item.smsId) {
          targetIdCounts.set(targetId, (targetIdCounts.get(targetId) || 0) + 1);
        }
      }

      for (const item of this.rows) {
        const rec = item.oldRecord;
        const manualId = toArabicDigits(normalizeSpaces(item.manualNewId));

        if (!rec) {
          item.isReturningDropout = false;
          if (!manualId) {
            item.idStatus = 'unmatched';
            item.collisionOwner = '';
            item.selected = false;
          } else if (manualId === item.smsId) {
            item.idStatus = 'same';
            item.collisionOwner = '';
            item.selected = false;
          } else {
            const owner = smsIdToStudent.get(manualId);
            if (owner && normalizeSpaces(owner.id) !== normalizeSpaces(item.smsId)) {
              item.idStatus = 'collision';
              item.collisionOwner = `${normalizeSpaces(owner.khmerName)} (${normalizeSpaces(owner.class)})`;
              item.selected = false;
            } else if ((targetIdCounts.get(manualId) || 0) > 1) {
              item.idStatus = 'collision';
              item.collisionOwner = 'ជាន់អត្តលេខថ្មីជាមួយជួរផ្សេង';
              item.selected = false;
            } else {
              item.idStatus = 'manual_id';
              item.collisionOwner = '';
              item.selected = true;
            }
          }
          continue;
        }

        item.isReturningDropout = Boolean(rec.isDropout || isReturningDropoutTag(item.smsStudent));
        if (rec.oldId === item.smsId) {
          item.idStatus = 'same';
          item.collisionOwner = '';
          item.selected = false;
        } else {
          const owner = smsIdToStudent.get(rec.oldId);
          if (owner && normalizeSpaces(owner.id) !== normalizeSpaces(item.smsId)) {
            item.idStatus = 'collision';
            item.collisionOwner = `${normalizeSpaces(owner.khmerName)} (${normalizeSpaces(owner.class)})`;
            item.selected = false;
          } else if ((targetIdCounts.get(rec.oldId) || 0) > 1) {
            item.idStatus = 'collision';
            item.collisionOwner = 'ជាន់អត្តលេខជាមួយជួរផ្សេង';
            item.selected = false;
          } else {
            item.idStatus = 'update';
            item.collisionOwner = '';
            item.selected = true;
          }
        }
      }
    },

    getFilteredRows() {
      const q = normalizeSpaces(this.searchQuery).toLowerCase();
      return this.rows.filter(r => {
        if (this.filterGrade !== 'all' && String(r.smsGradeNum) !== this.filterGrade) return false;
        if (this.filterMode === 'update' && r.idStatus !== 'update' && r.idStatus !== 'manual_id') return false;
        if (this.filterMode === 'same' && r.idStatus !== 'same') return false;
        if (this.filterMode === 'dropout' && !r.isReturningDropout) return false;
        if (this.filterMode === 'fuzzy' && r.matchType !== 'fuzzy') return false;
        if (this.filterMode === 'collision' && r.idStatus !== 'collision') return false;
        if (this.filterMode === 'unmatched' && r.oldRecord !== null) return false;
        if (q) {
          const oldId = r.oldRecord ? r.oldRecord.oldId : (r.manualNewId || '');
          const oldName = r.oldRecord ? r.oldRecord.fullName : '';
          const oldCls = r.oldRecord ? r.oldRecord.oldClass : '';
          const hay = `${r.smsId} ${oldId} ${r.smsName} ${oldName} ${r.smsClass} ${oldCls} ${r.smsDob}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    },

    renderWorkspace(panel) {
      const total = this.rows.length;
      const sameCount = this.rows.filter(r => r.idStatus === 'same').length;
      const updateCount = this.rows.filter(r => r.idStatus === 'update' || r.idStatus === 'manual_id').length;
      const dropoutCount = this.rows.filter(r => r.isReturningDropout).length;
      const fuzzyCount = this.rows.filter(r => r.matchType === 'fuzzy').length;
      const collisionCount = this.rows.filter(r => r.idStatus === 'collision').length;
      const unmatchedCount = this.rows.filter(r => !r.oldRecord).length;
      const selectedCount = this.rows.filter(r => r.selected && (r.idStatus === 'update' || r.idStatus === 'manual_id')).length;
      const skippedTotal = this.excludedStats.transferIn + this.excludedStats.newPrimary + this.excludedStats.newOtherSec;

      const grades = Array.from(new Set(this.rows.map(r => r.smsGradeNum).filter(Boolean))).sort((a, b) => a - b);
      const filtered = this.getFilteredRows();

      panel.innerHTML = `
        <div class="idv-wrap">
          <div class="idv-card">
            <div class="idv-controls">
              <div>
                <h3 style="margin:0; font-size:1.02rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:0.45rem;">
                  <i class="ri-shield-check-fill" style="color:#2563eb;"></i>
                  ${escapeHtml(this.fileName)}
                  <span class="idv-badge diff">Sheet: ${escapeHtml(this.sheetName)} (${this.oldRecords.length} នាក់)</span>
                </h3>
                <p style="margin:0.2rem 0 0; font-size:0.79rem; color:#64748b;">
                  ផ្ទៀងផ្ទាត់តែសិស្ស <strong>វិ.២៨ មករា</strong> និង <strong>សិស្សបោះបង់ចូលរៀនឡើងវិញ</strong> •
                  បានរំលង <strong>សិស្សផ្ទេរចូល ${this.excludedStats.transferIn} នាក់</strong> និងសិស្សថ្មីមកពីសាលាផ្សេង ${this.excludedStats.newPrimary + this.excludedStats.newOtherSec} នាក់។
                </p>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center;">
                <button type="button" class="idv-btn idv-btn-ghost" id="idvChangeFileBtn">
                  <i class="ri-folder-open-line"></i> ប្តូរឯកសារ Excel
                </button>
                ${unmatchedCount > 0 ? `
                  <button type="button" class="idv-btn idv-btn-ghost" id="idvAutoGenBtn" style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;" title="បង្កើតអត្តលេខថ្មីជាបន្តបន្ទាប់សម្រាប់សិស្សដែលរកមិនឃើញក្នុងឆ្នាំចាស់">
                    <i class="ri-magic-line"></i> បង្កើតអត្តលេខថ្មី (រកមិនឃើញ)
                  </button>
                ` : ''}
                <button type="button" class="idv-btn idv-btn-success" id="idvExportExcelBtn">
                  <i class="ri-file-excel-2-line"></i> ទាញយករបាយការណ៍ផ្ទៀងផ្ទាត់
                </button>
                <button type="button" class="idv-btn idv-btn-primary" id="idvApplyBtn" ${selectedCount === 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
                  <i class="ri-check-double-line"></i> អនុវត្ត Update អត្តលេខ (${selectedCount} នាក់)
                </button>
                <input type="file" id="idvFileInputHidden" accept=".xlsx" style="display:none;" />
              </div>
            </div>

            <div class="idv-kpi-grid" style="margin-top:0.9rem;">
              <div class="idv-kpi">
                <span class="idv-kpi-label">សិស្សត្រូវផ្ទៀងផ្ទាត់ (វិ.២៨ មករា)</span>
                <span class="idv-kpi-val">${total}</span>
              </div>
              <div class="idv-kpi ok">
                <span class="idv-kpi-label">អត្តលេខត្រឹមត្រូវស្រាប់</span>
                <span class="idv-kpi-val">${sameCount}</span>
              </div>
              <div class="idv-kpi update">
                <span class="idv-kpi-label">ត្រូវ Update អត្តលេខ</span>
                <span class="idv-kpi-val">${updateCount}</span>
              </div>
              <div class="idv-kpi dropout">
                <span class="idv-kpi-label">បោះបង់ → ចូលរៀនឡើងវិញ</span>
                <span class="idv-kpi-val">${dropoutCount}</span>
              </div>
              <div class="idv-kpi err">
                <span class="idv-kpi-label">រកមិនឃើញក្នុងឆ្នាំចាស់</span>
                <span class="idv-kpi-val">${unmatchedCount}</span>
              </div>
              <div class="idv-kpi warn">
                <span class="idv-kpi-label">មិនផ្ទៀងផ្ទាត់ (ផ្ទេរចូល/សាលាផ្សេង)</span>
                <span class="idv-kpi-val">${skippedTotal}</span>
              </div>
            </div>
          </div>

          <div class="idv-card" style="display:flex; flex-direction:column; gap:0.75rem;">
            <div class="idv-controls">
              <div class="idv-pills" id="idvFilterPills">
                <button type="button" class="idv-pill ${this.filterMode === 'all' ? 'active' : ''}" data-filter="all">ទាំងអស់ (${total})</button>
                <button type="button" class="idv-pill ${this.filterMode === 'update' ? 'active' : ''}" data-filter="update">ត្រូវ Update (${updateCount})</button>
                <button type="button" class="idv-pill ${this.filterMode === 'same' ? 'active' : ''}" data-filter="same">អត្តលេខដូចគ្នា (${sameCount})</button>
                <button type="button" class="idv-pill ${this.filterMode === 'dropout' ? 'active' : ''}" data-filter="dropout">បោះបង់-ចូលរៀនវិញ (${dropoutCount})</button>
                <button type="button" class="idv-pill ${this.filterMode === 'fuzzy' ? 'active' : ''}" data-filter="fuzzy">ឈ្មោះប្រហាក់ប្រហែល (${fuzzyCount})</button>
                ${collisionCount ? `<button type="button" class="idv-pill ${this.filterMode === 'collision' ? 'active' : ''}" data-filter="collision">អត្តលេខជាន់គ្នា (${collisionCount})</button>` : ''}
                <button type="button" class="idv-pill ${this.filterMode === 'unmatched' ? 'active' : ''}" data-filter="unmatched">រកមិនឃើញ (${unmatchedCount})</button>
              </div>
              <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
                <select id="idvGradeFilter" class="form-input" style="padding:0.35rem 0.65rem; font-size:0.82rem; width:auto;">
                  <option value="all">គ្រប់កម្រិតថ្នាក់</option>
                  ${grades.map(g => `<option value="${g}" ${this.filterGrade === String(g) ? 'selected' : ''}>ថ្នាក់ទី${g}</option>`).join('')}
                </select>
                <input type="text" id="idvSearchInput" class="form-input" placeholder="ស្វែងរកឈ្មោះ, អត្តលេខ, ថ្នាក់..." value="${escapeHtml(this.searchQuery)}" style="padding:0.35rem 0.7rem; font-size:0.82rem; width:220px;" />
              </div>
            </div>

            <div class="idv-table-wrap">
              <table class="idv-table">
                <thead>
                  <tr>
                    <th style="width:34px;"><input type="checkbox" id="idvToggleAllChk" title="ជ្រើស/ដកទាំងអស់" /></th>
                    <th>ថ្នាក់ SMS</th>
                    <th>ឈ្មោះសិស្ស (SMS → ឆ្នាំចាស់)</th>
                    <th>ភេទ / ថ្ងៃកំណើត</th>
                    <th>អត្តលេខ SMS បច្ចុប្បន្ន</th>
                    <th>អត្តលេខឆ្នាំចាស់ / អត្តលេខថ្មី</th>
                    <th>ថ្នាក់ឆ្នាំចាស់</th>
                    <th>ស្ថានភាព</th>
                    <th>សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.length === 0 ? `
                    <tr><td colspan="9" style="text-align:center; padding:2rem; color:#64748b;">មិនមានទិន្នន័យត្រូវតាមលក្ខខណ្ឌស្វែងរកទេ</td></tr>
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
      const rec = r.oldRecord;
      const rowCls = r.idStatus === 'unmatched'
        ? 'row-unmatched'
        : (r.isReturningDropout ? 'row-dropout' : ((r.idStatus === 'update' || r.idStatus === 'manual_id') ? 'row-update' : ''));

      let nameHtml = `<strong>${escapeHtml(r.smsName)}</strong>`;
      if (rec && rec.fullName !== r.smsName) {
        nameHtml = `<strong>${escapeHtml(r.smsName)}</strong><div style="font-size:0.75rem;color:#64748b;">ឆ្នាំចាស់៖ ${escapeHtml(rec.fullName)}</div>`;
      }

      const oldIdHtml = rec
        ? `<span class="idv-mono" style="font-weight:700; color:${r.idStatus === 'same' ? '#047857' : (r.idStatus === 'collision' ? '#b91c1c' : '#1d4ed8')};">${escapeHtml(rec.oldId)}</span>`
        : `<input type="text" class="form-input idv-manual-id-input idv-mono" data-idx="${idx}" value="${escapeHtml(r.manualNewId || '')}" placeholder="វាយអត្តលេខថ្មី..." style="width:138px; padding:0.25rem 0.45rem; font-size:0.8rem; border-color:${r.idStatus === 'collision' ? '#ef4444' : (r.idStatus === 'manual_id' ? '#2563eb' : '#cbd5e1')}; background:#fff;" />`;

      const oldClsHtml = rec
        ? `<span>${escapeHtml(rec.oldClass || '—')}</span>${rec.isDropout ? ' <span class="idv-badge dropout">បោះបង់ឆ្នាំចាស់</span>' : ''}`
        : '<span style="color:#94a3b8;">—</span>';

      const badges = [];
      if (r.idStatus === 'same') {
        badges.push('<span class="idv-badge same">អត្តលេខដូចគ្នា</span>');
      } else if (r.idStatus === 'update') {
        badges.push('<span class="idv-badge diff">ត្រូវ Update អត្តលេខ</span>');
      } else if (r.idStatus === 'manual_id') {
        badges.push('<span class="idv-badge diff" style="background:#dbeafe;color:#1d4ed8;">ប្ដូរអត្តលេខថ្មី</span>');
      } else if (r.idStatus === 'collision') {
        badges.push(`<span class="idv-badge collision" title="ជាន់ជាមួយ ${escapeHtml(r.collisionOwner)}">ជាន់អត្តលេខ</span>`);
      } else {
        badges.push('<span class="idv-badge unmatched">រកមិនឃើញ</span>');
      }

      if (r.matchType === 'fuzzy') {
        badges.push(`<span class="idv-badge fuzzy">ប្រហាក់ប្រហែល ${Math.round(r.matchScore * 100)}%</span>`);
      } else if (r.matchType === 'manual') {
        badges.push('<span class="idv-badge diff" style="background:#e0e7ff;color:#3730a3;">ជ្រើសដោយដៃ</span>');
      }

      const canSelect = Boolean(r.idStatus === 'update' || r.idStatus === 'manual_id');

      return `
        <tr class="${rowCls}">
          <td><input type="checkbox" class="idv-row-chk" data-idx="${idx}" ${r.selected && canSelect ? 'checked' : ''} ${!canSelect ? 'disabled' : ''} /></td>
          <td><strong>${escapeHtml(r.smsClass)}</strong></td>
          <td>${nameHtml}</td>
          <td style="white-space:nowrap;">${escapeHtml(r.smsGender || '—')} • ${escapeHtml(r.smsDob || '—')}</td>
          <td class="idv-mono" style="color:${canSelect ? '#64748b; text-decoration:line-through;' : '#0f172a;'}">${escapeHtml(r.smsId)}</td>
          <td>${oldIdHtml}${r.collisionOwner ? `<div style="font-size:0.71rem;color:#b91c1c;">ជាន់៖ ${escapeHtml(r.collisionOwner)}</div>` : ''}</td>
          <td>${oldClsHtml}</td>
          <td><div style="display:flex; flex-wrap:wrap; gap:0.25rem;">${badges.join('')}</div></td>
          <td>
            <button type="button" class="idv-btn idv-btn-ghost idv-btn-xs idv-rematch-btn" data-idx="${idx}">
              <i class="ri-user-search-line"></i> ផ្គូផ្គង
            </button>
          </td>
        </tr>
      `;
    },

    bindWorkspaceEvents() {
      const changeBtn = document.getElementById('idvChangeFileBtn');
      const hiddenInput = document.getElementById('idvFileInputHidden');
      if (changeBtn && hiddenInput) {
        changeBtn.addEventListener('click', () => hiddenInput.click());
        hiddenInput.addEventListener('change', (e) => {
          const f = e.target.files && e.target.files[0];
          if (f) this.handleFileUpload(f);
        });
      }

      const pills = document.getElementById('idvFilterPills');
      if (pills) {
        pills.querySelectorAll('.idv-pill').forEach(btn => {
          btn.addEventListener('click', () => {
            this.filterMode = btn.dataset.filter || 'all';
            this.render(this.app);
          });
        });
      }

      const gradeSel = document.getElementById('idvGradeFilter');
      if (gradeSel) {
        gradeSel.addEventListener('change', () => {
          this.filterGrade = gradeSel.value;
          this.render(this.app);
        });
      }

      const searchInp = document.getElementById('idvSearchInput');
      if (searchInp) {
        searchInp.addEventListener('input', () => {
          this.searchQuery = searchInp.value;
          const pos = searchInp.selectionStart;
          this.render(this.app);
          const next = document.getElementById('idvSearchInput');
          if (next) {
            next.focus();
            try { next.setSelectionRange(pos, pos); } catch (_) {}
          }
        });
      }

      const toggleAll = document.getElementById('idvToggleAllChk');
      if (toggleAll) {
        const visibleUpdatable = this.getFilteredRows().filter(r => r.idStatus === 'update' || r.idStatus === 'manual_id');
        toggleAll.checked = visibleUpdatable.length > 0 && visibleUpdatable.every(r => r.selected);
        toggleAll.addEventListener('change', () => {
          visibleUpdatable.forEach(r => { r.selected = toggleAll.checked; });
          this.render(this.app);
        });
      }

      document.querySelectorAll('.idv-row-chk').forEach(chk => {
        chk.addEventListener('change', () => {
          const idx = Number(chk.dataset.idx);
          if (this.rows[idx]) this.rows[idx].selected = chk.checked;
          const btn = document.getElementById('idvApplyBtn');
          if (btn) {
            const cnt = this.rows.filter(r => r.selected && (r.idStatus === 'update' || r.idStatus === 'manual_id')).length;
            btn.disabled = cnt === 0;
            btn.style.opacity = cnt === 0 ? '0.5' : '';
            btn.style.cursor = cnt === 0 ? 'not-allowed' : '';
            btn.innerHTML = `<i class="ri-check-double-line"></i> អនុវត្ត Update អត្តលេខ (${cnt} នាក់)`;
          }
        });
      });

      document.querySelectorAll('.idv-manual-id-input').forEach(inp => {
        inp.addEventListener('change', () => {
          const idx = Number(inp.dataset.idx);
          if (!this.rows[idx]) return;
          this.rows[idx].manualNewId = toArabicDigits(normalizeSpaces(inp.value));
          this.recomputeAllIdStatuses();
          this.render(this.app);
        });
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            inp.blur();
          }
        });
      });

      const autoGenBtn = document.getElementById('idvAutoGenBtn');
      if (autoGenBtn) {
        autoGenBtn.addEventListener('click', () => this.autoGenerateIdsForUnmatched());
      }

      document.querySelectorAll('.idv-rematch-btn').forEach(btn => {
        btn.addEventListener('click', () => this.openRematchModal(Number(btn.dataset.idx)));
      });

      const applyBtn = document.getElementById('idvApplyBtn');
      if (applyBtn) {
        applyBtn.addEventListener('click', () => this.applySelectedIdUpdates());
      }

      const exportBtn = document.getElementById('idvExportExcelBtn');
      if (exportBtn) {
        exportBtn.addEventListener('click', () => this.exportVerificationExcel());
      }
    },

    openRematchModal(rowIdx) {
      const item = this.rows[rowIdx];
      if (!item) return;

      const existing = document.getElementById('idvRematchModal');
      if (existing) existing.remove();

      const backdrop = document.createElement('div');
      backdrop.id = 'idvRematchModal';
      backdrop.className = 'sis-modal-backdrop';
      backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:1rem;';

      const renderCandidates = (query) => {
        const q = normalizeSpaces(query).toLowerCase();
        const scored = this.oldRecords.map(rec => {
          const sim = khmerNameSimilarity(item.smsName, rec.fullName);
          const dobBonus = (item.smsDob && rec.dob === item.smsDob) ? 0.3 : 0;
          return { rec, score: sim + dobBonus, sim };
        }).filter(x => {
          if (!q) return true;
          return `${x.rec.fullName} ${x.rec.oldId} ${x.rec.oldClass} ${x.rec.dob}`.toLowerCase().includes(q);
        }).sort((a, b) => b.score - a.score).slice(0, 30);

        const listEl = backdrop.querySelector('#idvCandList');
        if (!listEl) return;
        listEl.innerHTML = scored.map(x => `
          <div class="idv-cand-item" data-rec-idx="${x.rec.idx}" style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;padding:0.55rem 0.75rem;border:1px solid #e2e8f0;border-radius:9px;cursor:pointer;">
            <div>
              <div style="font-weight:700;color:#0f172a;">${escapeHtml(x.rec.fullName)} <span class="idv-mono" style="color:#1d4ed8;">(${escapeHtml(x.rec.oldId)})</span></div>
              <div style="font-size:0.77rem;color:#64748b;">
                ថ្នាក់ឆ្នាំចាស់៖ <strong>${escapeHtml(x.rec.oldClass || '—')}</strong> • ${escapeHtml(x.rec.gender || '—')} • ${escapeHtml(x.rec.dob || '—')}
                ${x.rec.isDropout ? ' • <strong style="color:#6d28d9;">បោះបង់ឆ្នាំចាស់</strong>' : ''}
              </div>
            </div>
            <span class="idv-badge ${x.sim >= 0.99 ? 'same' : 'fuzzy'}">${Math.round(x.sim * 100)}%</span>
          </div>
        `).join('') || '<div style="text-align:center;color:#64748b;padding:1rem;">រកមិនឃើញសិស្ស</div>';

        listEl.querySelectorAll('.idv-cand-item').forEach(el => {
          el.addEventListener('click', () => {
            const recIdx = Number(el.dataset.recIdx);
            const found = this.oldRecords.find(r => r.idx === recIdx);
            if (found) {
              item.oldRecord = found;
              item.matchType = 'manual';
              item.matchScore = 1;
              this.recomputeAllIdStatuses();
              backdrop.remove();
              this.render(this.app);
            }
          });
        });
      };

      backdrop.innerHTML = `
        <div style="background:#fff;border-radius:14px;width:100%;max-width:620px;max-height:82vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.22);">
          <div style="padding:0.9rem 1.15rem;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;font-weight:700;">
            <span>ផ្គូផ្គងអត្តលេខ៖ ${escapeHtml(item.smsName)} (ថ្នាក់ ${escapeHtml(item.smsClass)})</span>
            <button type="button" class="idv-btn idv-btn-ghost idv-btn-xs" id="idvModalCloseBtn"><i class="ri-close-line"></i></button>
          </div>
          <div style="padding:0.9rem 1.15rem;overflow-y:auto;display:flex;flex-direction:column;gap:0.65rem;">
            <div style="display:flex;gap:0.5rem;align-items:center;">
              <input type="text" id="idvCandSearch" class="form-input" placeholder="វាយឈ្មោះ ឬអត្តលេខឆ្នាំចាស់ដើម្បីស្វែងរក..." style="flex:1;padding:0.45rem 0.7rem;font-size:0.85rem;" />
              <button type="button" class="idv-btn idv-btn-ghost idv-btn-xs" id="idvUnlinkBtn" style="color:#b91c1c;">ដកការផ្គូផ្គង</button>
            </div>
            <div id="idvCandList" style="display:flex;flex-direction:column;gap:0.4rem;"></div>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
      renderCandidates('');

      backdrop.querySelector('#idvModalCloseBtn').addEventListener('click', () => backdrop.remove());
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
      backdrop.querySelector('#idvCandSearch').addEventListener('input', (e) => renderCandidates(e.target.value));
      backdrop.querySelector('#idvUnlinkBtn').addEventListener('click', () => {
        item.oldRecord = null;
        item.matchType = 'unmatched';
        item.matchScore = 0;
        this.recomputeAllIdStatuses();
        backdrop.remove();
        this.render(this.app);
      });
    },

    migrateStudentIdInApp(oldId, newId) {
      const app = this.app;
      if (!app || !oldId || !newId || oldId === newId) return;

      // 1. scores
      if (app.scores && Object.prototype.hasOwnProperty.call(app.scores, oldId)) {
        if (!app.scores[newId]) {
          app.scores[newId] = app.scores[oldId];
        } else {
          app.scores[newId] = { ...app.scores[oldId], ...app.scores[newId] };
        }
        delete app.scores[oldId];
      }

      // 2. bookLending
      if (app.bookLending && Object.prototype.hasOwnProperty.call(app.bookLending, oldId)) {
        if (!app.bookLending[newId]) app.bookLending[newId] = app.bookLending[oldId];
        delete app.bookLending[oldId];
      }

      // 3. examArrangements & examArrangementsByPeriod
      if (Array.isArray(app.examArrangements)) {
        app.examArrangements.forEach(a => { if (a && String(a.studentId) === oldId) a.studentId = newId; });
      }
      if (app.examArrangementsByPeriod && typeof app.examArrangementsByPeriod === 'object') {
        Object.values(app.examArrangementsByPeriod).forEach(arr => {
          if (Array.isArray(arr)) {
            arr.forEach(a => { if (a && String(a.studentId) === oldId) a.studentId = newId; });
          }
        });
      }

      // 4. studentAttendance
      if (app.studentAttendance && typeof app.studentAttendance === 'object') {
        Object.values(app.studentAttendance).forEach(monthObj => {
          if (monthObj && typeof monthObj === 'object' && Object.prototype.hasOwnProperty.call(monthObj, oldId)) {
            if (!monthObj[newId]) monthObj[newId] = monthObj[oldId];
            delete monthObj[oldId];
          }
        });
      }

      // 5. studentStudyPlans
      if (app.studentStudyPlans && typeof app.studentStudyPlans === 'object') {
        Object.values(app.studentStudyPlans).forEach(clsObj => {
          if (clsObj && typeof clsObj === 'object' && Object.prototype.hasOwnProperty.call(clsObj, oldId)) {
            if (!clsObj[newId]) clsObj[newId] = clsObj[oldId];
            delete clsObj[oldId];
          }
        });
      }

      // 6. restoredStudentLog
      if (app.restoredStudentLog && Object.prototype.hasOwnProperty.call(app.restoredStudentLog, oldId)) {
        if (!app.restoredStudentLog[newId]) app.restoredStudentLog[newId] = app.restoredStudentLog[oldId];
        delete app.restoredStudentLog[oldId];
      }
    },

    autoGenerateIdsForUnmatched() {
      const visibleUnmatched = this.getFilteredRows().filter(r => !r.oldRecord);
      const targets = visibleUnmatched.length ? visibleUnmatched : this.rows.filter(r => !r.oldRecord);
      if (!targets.length) return;

      // Compute suggested next ID from highest numeric ID in old Excel
      let maxNum = 0;
      const usedSet = new Set();
      this.oldRecords.forEach(r => {
        if (/^\d+$/.test(r.oldId)) {
          usedSet.add(r.oldId);
          const n = parseInt(r.oldId, 10);
          if (n > maxNum) maxNum = n;
        }
      });
      this.getValidSmsStudents().forEach(s => {
        const sid = toArabicDigits(normalizeSpaces(s.id));
        if (sid) usedSet.add(sid);
      });
      this.rows.forEach(r => {
        const mid = toArabicDigits(normalizeSpaces(r.manualNewId));
        if (mid) usedSet.add(mid);
      });

      const suggested = maxNum > 0 ? String(maxNum + 1) : '226000001';
      const rawStart = prompt(
        `បញ្ចូលអត្តលេខចាប់ផ្ដើមសម្រាប់សិស្សរកមិនឃើញចំនួន ${targets.length} នាក់៖\n(ប្រព័ន្ធនឹងបង្កើនលេខជាបន្តបន្ទាប់ដោយស្វ័យប្រវត្តិ និងរំលងលេខដែលមានរួចហើយ)`,
        suggested
      );
      if (!rawStart) return;

      const cleanStart = toArabicDigits(normalizeSpaces(rawStart));
      if (!/^\d+$/.test(cleanStart)) {
        alert('សូមបញ្ចូលអត្តលេខជាតួលេខត្រឹមត្រូវ (ឧ. ' + suggested + ')');
        return;
      }

      const padLen = cleanStart.length;
      let cursor = parseInt(cleanStart, 10);
      let assigned = 0;
      for (const item of targets) {
        while (usedSet.has(String(cursor).padStart(padLen, '0'))) {
          cursor++;
        }
        const nextId = String(cursor).padStart(padLen, '0');
        item.manualNewId = nextId;
        usedSet.add(nextId);
        cursor++;
        assigned++;
      }

      this.recomputeAllIdStatuses();
      this.render(this.app);
      if (this.app && typeof this.app.showToast === 'function') {
        this.app.showToast(`បានបង្កើតអត្តលេខថ្មីសម្រាប់សិស្ស ${assigned} នាក់ — សូមពិនិត្យ រួចចុច "អនុវត្ត Update អត្តលេខ"!`, 'success');
      }
    },

    async applySelectedIdUpdates() {
      const targets = this.rows.filter(r => r.selected && (r.idStatus === 'update' || r.idStatus === 'manual_id'));
      if (!targets.length) return;

      const ok = confirm(
        `តើអ្នកពិតជាចង់ Update អត្តលេខសិស្សចំនួន ${targets.length} នាក់ មែនទេ?\n` +
        `(ពិន្ទុ អវត្តមាន ការខ្ចីសៀវភៅ និងប្លង់ប្រឡងរបស់សិស្សទាំងអស់នឹងត្រូវបានផ្ទេរតាមអត្តលេខថ្មីដោយស្វ័យប្រវត្តិ)`
      );
      if (!ok) return;

      if (this.app) this.app._idUpdateInProgress = true;
      let updated = 0;
      const nowIso = new Date().toISOString();
      try {
        for (const item of targets) {
          const liveStu = this.resolveLiveSmsStudent(item);
          if (!liveStu) continue;

          const oldId = normalizeSpaces(liveStu.id) || item.smsId;
          const newId = item.oldRecord ? item.oldRecord.oldId : toArabicDigits(normalizeSpaces(item.manualNewId));
          if (!newId || oldId === newId) continue;

          liveStu.id = newId;
          liveStu.geipId = newId;
          liveStu.updatedAt = nowIso;
          if (item.isReturningDropout && !normalizeSpaces(liveStu.studentType)) {
            liveStu.studentType = 'ចូលរៀនឡើងវិញ';
          }
          this.migrateStudentIdInApp(oldId, newId);
          item.smsStudent = liveStu;
          item.smsId = newId;
          if (!item.oldRecord) item.manualNewId = '';
          updated++;
        }

        this.recomputeAllIdStatuses();
        if (this.app) {
          if (updated > 0 && this.app._supabaseAutoSyncTimer) {
            clearTimeout(this.app._supabaseAutoSyncTimer);
            this.app._supabaseAutoSyncTimer = null;
          }
          if (typeof this.app.persistStateNow === 'function') {
            await this.app.persistStateNow({ forceSQLiteBackup: true, skipSupabaseAutoSync: true });
          } else if (typeof this.app.saveState === 'function') {
            await this.app.saveState(true);
          }
          if (typeof this.app.syncToSQLite === 'function') {
            try { await this.app.syncToSQLite(); } catch (_) {}
          }
          if (updated > 0 && typeof this.app.getSupabaseConfig === 'function' && typeof this.app.pushToSupabase === 'function') {
            const cfg = this.app.getSupabaseConfig();
            if (cfg && cfg.mode === 'supabase' && cfg.url && cfg.key) {
              try {
                const syncEpoch = 'id_verify_' + Date.now();
                const pushedOk = await this.app.pushToSupabase({
                  silent: true,
                  pruneStaleCloud: true,
                  bumpEpoch: syncEpoch,
                  forceFullScores: true
                });
                if (pushedOk) {
                  try {
                    localStorage.setItem('sms_cloud_sync_epoch', syncEpoch);
                  } catch (_) {}
                }
              } catch (syncErr) {
                console.warn('Student ID verify Supabase push warning:', syncErr);
              }
            }
          }
          if (typeof this.app.renderStudentTable === 'function') {
            this.app.renderStudentTable();
          }
        }
        this.render(this.app);

        if (this.app && typeof this.app.showToast === 'function') {
          this.app.showToast(`បានរក្សាទុក និង Update អត្តលេខសិស្សចំនួន ${updated} នាក់ ចូលប្រព័ន្ធ SMS រួចរាល់!`, 'success');
        }
      } finally {
        if (this.app) this.app._idUpdateInProgress = false;
      }
    },

    async exportVerificationExcel() {
      if (typeof ExcelJS === 'undefined') return;
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('ផ្ទៀងផ្ទាត់អត្តលេខ វិ.២៨ មករា');

      ws.columns = [
        { header: 'ល.រ', key: 'no', width: 7 },
        { header: 'ថ្នាក់បច្ចុប្បន្ន', key: 'smsClass', width: 14 },
        { header: 'ឈ្មោះសិស្ស (SMS)', key: 'smsName', width: 24 },
        { header: 'ភេទ', key: 'gender', width: 9 },
        { header: 'ថ្ងៃខែឆ្នាំកំណើត', key: 'dob', width: 15 },
        { header: 'អត្តលេខ SMS បច្ចុប្បន្ន', key: 'smsId', width: 18 },
        { header: 'អត្តលេខឆ្នាំចាស់', key: 'oldId', width: 18 },
        { header: 'ឈ្មោះឆ្នាំចាស់', key: 'oldName', width: 24 },
        { header: 'ថ្នាក់ឆ្នាំចាស់', key: 'oldClass', width: 13 },
        { header: 'បោះបង់ឆ្នាំចាស់', key: 'dropout', width: 16 },
        { header: 'ស្ថានភាពផ្ទៀងផ្ទាត់', key: 'status', width: 24 }
      ];

      ws.getRow(1).font = { name: 'Khmer OS Siemreap', bold: true, size: 10.5 };
      ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };

      const statusText = (r) => {
        if (r.idStatus === 'same') return 'អត្តលេខដូចគ្នា (ត្រឹមត្រូវ)';
        if (r.idStatus === 'update') return r.matchType === 'fuzzy' ? 'ត្រូវ Update (ឈ្មោះប្រហាក់ប្រហែល)' : 'ត្រូវ Update អត្តលេខ';
        if (r.idStatus === 'manual_id') return 'កំណត់អត្តលេខថ្មីដោយដៃ';
        if (r.idStatus === 'collision') return `ជាន់អត្តលេខ (${r.collisionOwner})`;
        return 'រកមិនឃើញក្នុងឆ្នាំចាស់';
      };

      this.rows.forEach((r, i) => {
        const row = ws.addRow({
          no: i + 1,
          smsClass: r.smsClass,
          smsName: r.smsName,
          gender: r.smsGender,
          dob: r.smsDob,
          smsId: r.smsId,
          oldId: r.oldRecord ? r.oldRecord.oldId : (r.manualNewId || ''),
          oldName: r.oldRecord ? r.oldRecord.fullName : '',
          oldClass: r.oldRecord ? r.oldRecord.oldClass : '',
          dropout: r.isReturningDropout ? 'បោះបង់ → ចូលរៀនវិញ' : '',
          status: statusText(r)
        });
        row.font = { name: 'Khmer OS Siemreap', size: 10 };
      });

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'របាយការណ៍ផ្ទៀងផ្ទាត់អត្តលេខ_វិ២៨មករា.xlsx';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 500);
    }
  };

  window.SMSStudentIdVerify = SMSStudentIdVerify;
})(window);
