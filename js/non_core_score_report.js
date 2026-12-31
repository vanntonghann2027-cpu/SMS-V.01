/* ==========================================================================
   Non-Core Subject Score Entry Status Report Module
   (របាយការណ៍ស្ថានភាពបញ្ចូលពិន្ទុមុខវិជ្ជាក្រៅពីមុខវិជ្ជាគោល)
   - Rows: All Classes (គ្រប់ថ្នាក់)
   - Columns: Non-Core Subjects (មុខវិជ្ជាក្រៅពីមុខវិជ្ជាគោល)
   - Cell: Teacher Name (ឈ្មោះគ្រូ) + Status below (បានបញ្ចូល / ខ្វះ / មិនទាន់បញ្ចូល)
   Attaches directly to ScoreManagementApp.prototype
   ========================================================================== */

(function (AppProto) {
  'use strict';

  const CORE_SUBJECT_CODES = new Set([
    'kh', 'kh_dict', 'kh_essay', 'dictation', 'essay',
    'math', 'phy', 'chem', 'bio',
    'geo_env', 'earth',
    'geo', 'his', 'hist',
    'moral', 'civics',
    'eng', 'lag', 'fr'
  ]);

  const NON_CORE_ORDER = [
    'ict',
    'home_ec',
    'sport',
    'life_skills',
    'health_edu',
    'economics',
    'reading_speed',
    'art',
    'agriculture'
  ];

  const NON_CORE_DEFAULT_LABELS = {
    ict: 'ព័ត៌មានវិទ្យា',
    home_ec: 'គេហវិទ្យា',
    sport: 'អប់រំកាយ',
    life_skills: 'បំណិនជីវិត',
    health_edu: 'អប់រំសុខភាព',
    economics: 'សេដ្ឋកិច្ច',
    reading_speed: 'ល្បឿនអំណាន',
    art: 'សិល្បៈ',
    agriculture: 'កសិកម្ម'
  };

  const NON_CORE_SCORE_ALIASES = {
    ict: ['ict', 'IT', 'it', 'i', 'I', 'computer', 'ICT'],
    home_ec: ['home_ec', 'HE', 'he', 'HOME_EC'],
    sport: ['sport', 'SP', 'sp', 'SPORT'],
    life_skills: ['life_skills', 'life_skill', 'LS', 'ls', 'SK', 'sk', 'LIFE_SKILLS'],
    health_edu: ['health_edu', 'health', 'HC', 'hc', 'HEALTH_EDU', 'HEALTH'],
    economics: ['economics', 'econ', 'EC', 'ec', 'ECONOMICS'],
    reading_speed: ['reading_speed', 'reading', 'RD', 'rd', 'READING_SPEED'],
    art: ['art', 'ART'],
    agriculture: ['agriculture', 'agri', 'AG', 'ag', 'AGRICULTURE']
  };

  function isNonCoreSubjectCode(code) {
    const clean = String(code || '').trim().toLowerCase();
    return Boolean(clean) && !CORE_SUBJECT_CODES.has(clean);
  }

  function hasNumericScoreForNonCore(scoresMap, studentId, periodKey, subCode) {
    if (!scoresMap || !studentId) return false;
    const stuScores = scoresMap[studentId];
    if (!stuScores || typeof stuScores !== 'object') return false;
    const pObj = stuScores[periodKey];
    if (!pObj || typeof pObj !== 'object') return false;

    const codeLower = String(subCode || '').trim().toLowerCase();
    const aliases = NON_CORE_SCORE_ALIASES[codeLower] || [subCode, codeLower, codeLower.toUpperCase()];
    for (const k of aliases) {
      if (pObj[k] !== undefined && pObj[k] !== null && pObj[k] !== '') {
        const v = parseFloat(pObj[k]);
        if (!isNaN(v)) return true;
      }
    }
    return false;
  }

  function getEnabledNonCoreSubjectsForGrade(app, gradeKey) {
    const gk = gradeKey || 'grade_7';
    let list = [];
    if (app.curriculumConfigs && Array.isArray(app.curriculumConfigs[gk]) && app.curriculumConfigs[gk].length > 0) {
      list = app.curriculumConfigs[gk];
    } else if (typeof app.getActiveSubjectsForGrade === 'function') {
      list = app.getActiveSubjectsForGrade(gk, false) || [];
    } else if (typeof GRADE_PRESETS !== 'undefined' && GRADE_PRESETS[gk] && Array.isArray(GRADE_PRESETS[gk].subjects)) {
      list = GRADE_PRESETS[gk].subjects;
    }

    return list
      .filter(s => s && s.enabled !== false && isNonCoreSubjectCode(s.code))
      .map(s => ({
        code: String(s.code).trim().toLowerCase(),
        name: String(s.name || NON_CORE_DEFAULT_LABELS[String(s.code).trim().toLowerCase()] || s.code).trim()
      }));
  }

  function resolveTeacherMap(app) {
    const tm = (typeof app.getTeacherManagementState === 'function'
      ? app.getTeacherManagementState()
      : app.teacherManagement) || {};

    const teachersById = new Map();
    (Array.isArray(tm.teachers) ? tm.teachers : []).forEach(t => {
      if (!t) return;
      const tid = String(t.id || t.civilId || '').trim();
      if (tid) teachersById.set(tid, String(t.khmerName || t.latinName || tid).trim());
    });

    const saAll = (tm.subjectAssignments && typeof tm.subjectAssignments === 'object') ? tm.subjectAssignments : {};
    const activeYr = String(app.activeYear || '2026-2027').trim();
    let saByClass = saAll[activeYr];
    if (!saByClass || Object.keys(saByClass).length === 0) {
      const yrKeys = Object.keys(saAll).filter(k => saAll[k] && Object.keys(saAll[k]).length > 0).sort().reverse();
      saByClass = yrKeys.length > 0 ? saAll[yrKeys[0]] : {};
    }

    return { teachersById, saByClass: saByClass || {} };
  }

  function lookupTeacherName(saByClass, teachersById, className, subCode) {
    const cleanCls = String(className || '').trim();
    const clsMap = saByClass[cleanCls] || saByClass[cleanCls.toUpperCase()] || null;
    if (!clsMap || typeof clsMap !== 'object') return '';

    const codeLower = String(subCode || '').trim().toLowerCase();
    const candidates = [subCode, codeLower, ...(NON_CORE_SCORE_ALIASES[codeLower] || [])];
    // For reading_speed (ល្បឿនអំណាន), fallback to Khmer teacher if not separately assigned
    if (codeLower === 'reading_speed') {
      candidates.push('kh');
    }

    for (const key of candidates) {
      const rec = clsMap[key];
      if (rec && rec.teacherId) {
        const tid = String(rec.teacherId).trim();
        return teachersById.get(tid) || rec.teacherName || tid;
      }
      if (rec && rec.teacherName) {
        return String(rec.teacherName).trim();
      }
    }
    return '';
  }

  AppProto.buildNonCoreScoreStatusReportData = function (f, option) {
    const periodKey = (f && f.period) || this.currentPeriod || 'm12';
    const periodTitle = (typeof PERIOD_DEFINITIONS !== 'undefined' && PERIOD_DEFINITIONS[periodKey] && PERIOD_DEFINITIONS[periodKey].title)
      ? PERIOD_DEFINITIONS[periodKey].title
      : periodKey;

    const scopeLabel = [
      !f || f.gradeKey === 'ALL' ? 'គ្រប់កម្រិតថ្នាក់' : this.resolveGradeLabelFromKey(f.gradeKey),
      !f || f.classVal === 'ALL' ? '' : `ថ្នាក់ ${f.classVal}`
    ].filter(Boolean).join(' - ');

    const students = this.getReportStudents(f);
    const groups = this.groupReportStudents(students, 'by_class');
    const { teachersById, saByClass } = resolveTeacherMap(this);

    // 1. Collect all enabled non-core subjects across the matched classes
    const subjectMap = new Map(); // code -> { code, name }
    const classGradeMap = new Map();
    const classEnabledSetMap = new Map();

    groups.forEach(g => {
      const sampleStu = g.items[0];
      const gradeKey = sampleStu ? this.getStudentGradeKeyForReport(sampleStu) : this.getStandardGradeKey(g.key);
      classGradeMap.set(g.key, gradeKey);

      const enabledSubs = getEnabledNonCoreSubjectsForGrade(this, gradeKey);
      const enabledSet = new Set();
      enabledSubs.forEach(sub => {
        enabledSet.add(sub.code);
        if (!subjectMap.has(sub.code)) {
          subjectMap.set(sub.code, sub);
        }
      });
      classEnabledSetMap.set(g.key, enabledSet);
    });

    const nonCoreSubjects = Array.from(subjectMap.values()).sort((a, b) => {
      const ia = NON_CORE_ORDER.indexOf(a.code);
      const ib = NON_CORE_ORDER.indexOf(b.code);
      const oa = ia === -1 ? 999 : ia;
      const ob = ib === -1 ? 999 : ib;
      if (oa !== ob) return oa - ob;
      return a.name.localeCompare(b.name, 'km');
    });

    // 2. Build matrix rows
    let totalCells = 0;
    let completeCells = 0;
    let partialCells = 0;
    let missingCells = 0;

    const subjectTotals = {};
    nonCoreSubjects.forEach(sub => {
      subjectTotals[sub.code] = { applicable: 0, complete: 0, partial: 0, missing: 0 };
    });

    const matrixRows = [];
    groups.forEach(g => {
      const clsName = g.key;
      const stuList = g.items || [];
      const stuCount = stuList.length;
      const enabledSet = classEnabledSetMap.get(clsName) || new Set();

      let rowHasIncomplete = false;
      const cells = nonCoreSubjects.map(sub => {
        if (!enabledSet.has(sub.code)) {
          return {
            subCode: sub.code,
            subName: sub.name,
            applicable: false,
            teacherName: '',
            enteredCount: 0,
            totalCount: stuCount,
            missingCount: 0,
            status: 'na',
            statusLabel: '-'
          };
        }

        const teacherName = lookupTeacherName(saByClass, teachersById, clsName, sub.code);
        let enteredCount = 0;
        for (let i = 0; i < stuList.length; i++) {
          if (hasNumericScoreForNonCore(this.scores, stuList[i].id, periodKey, sub.code)) {
            enteredCount++;
          }
        }
        const missingCount = Math.max(0, stuCount - enteredCount);

        let status = 'missing';
        let statusLabel = 'មិនទាន់បញ្ចូល';
        if (stuCount > 0 && enteredCount >= stuCount) {
          status = 'complete';
          statusLabel = 'បានបញ្ចូល';
        } else if (enteredCount > 0) {
          status = 'partial';
          statusLabel = 'ខ្វះ';
          rowHasIncomplete = true;
        } else {
          status = 'missing';
          statusLabel = 'មិនទាន់បញ្ចូល';
          rowHasIncomplete = true;
        }

        return {
          subCode: sub.code,
          subName: sub.name,
          applicable: true,
          teacherName,
          enteredCount,
          totalCount: stuCount,
          missingCount,
          status,
          statusLabel
        };
      });

      if (option === 'incomplete' && !rowHasIncomplete) {
        return;
      }

      // Accumulate totals for visible rows
      cells.forEach(c => {
        if (!c.applicable) return;
        totalCells++;
        const st = subjectTotals[c.subCode];
        st.applicable++;
        if (c.status === 'complete') {
          completeCells++;
          st.complete++;
        } else if (c.status === 'partial') {
          partialCells++;
          st.partial++;
        } else {
          missingCells++;
          st.missing++;
        }
      });

      matrixRows.push({
        className: clsName,
        gradeKey: classGradeMap.get(clsName) || '',
        studentCount: stuCount,
        cells
      });
    });

    // Plain rows array for generic fallback compatibility
    const columns = ['ល.រ', 'ថ្នាក់', 'សិស្ស', ...nonCoreSubjects.map(s => s.name)];
    const rows = matrixRows.map((r, idx) => [
      idx + 1,
      r.className,
      r.studentCount,
      ...r.cells.map(c => {
        if (!c.applicable) return '-';
        const t = c.teacherName || 'មិនទាន់ចាត់តាំង';
        const st = c.status === 'complete'
          ? `បានបញ្ចូល (${c.enteredCount}/${c.totalCount})`
          : (c.status === 'partial'
            ? `ខ្វះ ${c.missingCount} (${c.enteredCount}/${c.totalCount})`
            : `មិនទាន់បញ្ចូល (0/${c.totalCount})`);
        return `${t}\n${st}`;
      })
    ]);

    return {
      isNonCoreScoreStatus: true,
      title: `របាយការណ៍ស្ថានភាពបញ្ចូលពិន្ទុមុខវិជ្ជាក្រៅពីមុខវិជ្ជាគោល (${periodTitle})`,
      subtitle: option === 'incomplete'
        ? `${scopeLabel} • បង្ហាញតែថ្នាក់ដែលមិនទាន់បញ្ចូល ឬ ខ្វះ`
        : `${scopeLabel} • គ្រប់ថ្នាក់`,
      columns,
      rows,
      filters: f,
      periodKey,
      periodTitle,
      option: option || 'all',
      nonCoreSubjects,
      matrixRows,
      subjectTotals,
      stats: {
        totalClasses: matrixRows.length,
        totalCells,
        completeCells,
        partialCells,
        missingCells,
        incompleteTotal: partialCells + missingCells
      },
      emptyText: option === 'incomplete'
        ? 'គ្រប់ថ្នាក់ទាំងអស់បានបញ្ចូលពិន្ទុមុខវិជ្ជាក្រៅពីមុខវិជ្ជាគោលរួចរាល់ហើយ!'
        : 'មិនមានទិន្នន័យថ្នាក់ ឬ មុខវិជ្ជាក្រៅពីមុខវិជ្ជាគោលត្រូវនឹងលក្ខខណ្ឌឡើយ។'
    };
  };

  AppProto.buildNonCoreScoreStatusTableHtml = function (data) {
    const esc = v => this.escapeReportHtml(v);
    const toKh = v => (typeof this.toKhmerNum === 'function' ? this.toKhmerNum(String(v)) : String(v));
    const subjects = data.nonCoreSubjects || [];
    const matrixRows = data.matrixRows || [];
    const stats = data.stats || { totalClasses: 0, totalCells: 0, completeCells: 0, partialCells: 0, missingCells: 0 };
    const subjectTotals = data.subjectTotals || {};

    if (!matrixRows.length || !subjects.length) {
      return `<div style="text-align:center; padding:2rem; color:#475569; font-size:10.5pt;">${esc(data.emptyText || 'មិនមានទិន្នន័យ')}</div>`;
    }

    const summaryBarHtml = `
      <div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:center; margin:6px 0 10px 0; font-size:8.8pt;">
        <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:999px; background:#f1f5f9; border:1px solid #cbd5e1; color:#1e293b; font-weight:700;">
          សរុបថ្នាក់៖ ${esc(toKh(stats.totalClasses))} ថ្នាក់ (${esc(toKh(stats.totalCells))} កញ្ចប់)
        </span>
        <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:999px; background:#dcfce7; border:1px solid #86efac; color:#166534; font-weight:700;">
          ✓ បានបញ្ចូល៖ ${esc(toKh(stats.completeCells))}
        </span>
        <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:999px; background:#fef3c7; border:1px solid #fcd34d; color:#92400e; font-weight:700;">
          ⚠ ខ្វះ៖ ${esc(toKh(stats.partialCells))}
        </span>
        <span style="display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:999px; background:#fee2e2; border:1px solid #fca5a5; color:#991b1b; font-weight:700;">
          ✕ មិនទាន់បញ្ចូល៖ ${esc(toKh(stats.missingCells))}
        </span>
      </div>
    `;

    const theadCols = subjects.map(sub => `
      <th style="text-align:center; vertical-align:middle; padding:5px 4px; background:#1e3a8a; color:#ffffff; border:1px solid #1e293b; font-weight:700; font-size:8.6pt; line-height:1.25;">
        ${esc(sub.name)}
      </th>
    `).join('');

    const bodyRowsHtml = matrixRows.map((r, idx) => {
      const cellsHtml = r.cells.map(c => {
        if (!c.applicable) {
          return `<td style="text-align:center; vertical-align:middle; border:1px solid #cbd5e1; padding:4px 3px; background:#f8fafc; color:#94a3b8; font-size:8pt;">—</td>`;
        }

        let bg = '#fef2f2';
        let badgeBg = '#fee2e2';
        let badgeFg = '#991b1b';
        let badgeBorder = '#fca5a5';
        let statusText = `មិនទាន់បញ្ចូល (0/${c.totalCount})`;

        if (c.status === 'complete') {
          bg = '#f0fdf4';
          badgeBg = '#dcfce7';
          badgeFg = '#166534';
          badgeBorder = '#86efac';
          statusText = `បានបញ្ចូល (${c.enteredCount}/${c.totalCount})`;
        } else if (c.status === 'partial') {
          bg = '#fffbeb';
          badgeBg = '#fef3c7';
          badgeFg = '#92400e';
          badgeBorder = '#fcd34d';
          statusText = `ខ្វះ ${c.missingCount} (${c.enteredCount}/${c.totalCount})`;
        }

        const teacherHtml = c.teacherName
          ? `<div style="font-weight:700; color:#0f172a; font-size:8.2pt; line-height:1.25; margin-bottom:2px;">${esc(c.teacherName)}</div>`
          : `<div style="font-style:italic; color:#64748b; font-size:7.6pt; line-height:1.2; margin-bottom:2px;">មិនទាន់ចាត់តាំង</div>`;

        return `
          <td style="text-align:center; vertical-align:middle; border:1px solid #cbd5e1; padding:4px 4px; background:${bg};">
            ${teacherHtml}
            <div style="display:inline-block; padding:1px 5px; border-radius:4px; background:${badgeBg}; color:${badgeFg}; border:1px solid ${badgeBorder}; font-weight:700; font-size:7.4pt; line-height:1.25; white-space:nowrap;">
              ${esc(statusText)}
            </div>
          </td>
        `;
      }).join('');

      return `
        <tr>
          <td style="text-align:center; vertical-align:middle; border:1px solid #cbd5e1; padding:4px 3px; font-weight:600; font-size:8.4pt; color:#334155;">${esc(toKh(idx + 1))}</td>
          <td style="text-align:center; vertical-align:middle; border:1px solid #cbd5e1; padding:4px 5px; font-weight:800; font-size:8.8pt; color:#0f172a; background:#f8fafc; white-space:nowrap;">${esc(r.className)}</td>
          <td style="text-align:center; vertical-align:middle; border:1px solid #cbd5e1; padding:4px 3px; font-weight:700; font-size:8.4pt; color:#334155;">${esc(toKh(r.studentCount))}</td>
          ${cellsHtml}
        </tr>
      `;
    }).join('');

    const footerCellsHtml = subjects.map(sub => {
      const st = subjectTotals[sub.code] || { applicable: 0, complete: 0, partial: 0, missing: 0 };
      return `
        <td style="text-align:center; vertical-align:middle; border:1px solid #94a3b8; padding:4px 3px; background:#f1f5f9; font-size:7.4pt; line-height:1.35; font-weight:700;">
          <div style="color:#166534;">បាន៖ ${esc(toKh(st.complete))}</div>
          <div style="color:#92400e;">ខ្វះ៖ ${esc(toKh(st.partial))}</div>
          <div style="color:#991b1b;">មិនទាន់៖ ${esc(toKh(st.missing))}</div>
        </td>
      `;
    }).join('');

    return `
      ${summaryBarHtml}
      <table class="doc-table" style="width:100%; border-collapse:collapse; table-layout:auto; margin-top:4px;">
        <thead>
          <tr>
            <th style="width:30px; text-align:center; vertical-align:middle; padding:5px 3px; background:#1e3a8a; color:#ffffff; border:1px solid #1e293b; font-weight:700; font-size:8.4pt;">ល.រ</th>
            <th style="width:54px; text-align:center; vertical-align:middle; padding:5px 4px; background:#1e3a8a; color:#ffffff; border:1px solid #1e293b; font-weight:700; font-size:8.4pt;">ថ្នាក់</th>
            <th style="width:40px; text-align:center; vertical-align:middle; padding:5px 3px; background:#1e3a8a; color:#ffffff; border:1px solid #1e293b; font-weight:700; font-size:8.4pt;">សិស្ស</th>
            ${theadCols}
          </tr>
        </thead>
        <tbody>
          ${bodyRowsHtml}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="text-align:center; vertical-align:middle; border:1px solid #94a3b8; padding:5px 4px; background:#e2e8f0; font-weight:800; font-size:8.4pt; color:#0f172a;">
              សរុបតាមមុខវិជ្ជា
            </td>
            ${footerCellsHtml}
          </tr>
        </tfoot>
      </table>
      <div style="margin-top:6px; font-size:8pt; color:#475569; text-align:left;">
        <strong>ចំណាំ៖</strong> «—» មានន័យថាមុខវិជ្ជានេះមិនមាននៅក្នុងកម្មវិធីសិក្សារបស់កម្រិតថ្នាក់នោះទេ។
      </div>
    `;
  };

  AppProto.exportNonCoreScoreStatusExcel = async function (data) {
    const subjects = data.nonCoreSubjects || [];
    const matrixRows = data.matrixRows || [];
    const subjectTotals = data.subjectTotals || {};
    const stats = data.stats || {};
    const safeTitle = `ស្ថានភាពបញ្ចូលពិន្ទុមុខវិជ្ជាក្រៅគោល_${data.periodKey || 'report'}`;

    if (typeof ExcelJS !== 'undefined' && typeof ExcelJS.Workbook === 'function') {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('NonCoreScoreStatus', {
        pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
      });

      const totalCols = 3 + subjects.length;

      // Title Row
      ws.mergeCells(1, 1, 1, totalCols);
      const titleCell = ws.getCell(1, 1);
      titleCell.value = data.title;
      titleCell.font = { name: 'Khmer OS Muol Light', size: 12, bold: true, color: { argb: 'FF1E3A8A' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      ws.getRow(1).height = 28;

      // Subtitle / Summary Row
      ws.mergeCells(2, 1, 2, totalCols);
      const subCell = ws.getCell(2, 1);
      subCell.value = `${data.subtitle || ''}  |  សរុបថ្នាក់៖ ${stats.totalClasses || 0}  •  បានបញ្ចូល៖ ${stats.completeCells || 0}  •  ខ្វះ៖ ${stats.partialCells || 0}  •  មិនទាន់បញ្ចូល៖ ${stats.missingCells || 0}`;
      subCell.font = { name: 'Khmer OS Siemreap', size: 10, bold: true, color: { argb: 'FF334155' } };
      subCell.alignment = { horizontal: 'center', vertical: 'middle' };
      ws.getRow(2).height = 22;

      // Header Row (Row 4)
      const headerRow = ws.getRow(4);
      headerRow.height = 28;
      const headers = ['ល.រ', 'ថ្នាក់', 'សិស្ស', ...subjects.map(s => s.name)];
      headers.forEach((h, i) => {
        const cell = headerRow.getCell(i + 1);
        cell.value = h;
        cell.font = { name: 'Khmer OS Siemreap', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FF1E293B' } },
          left: { style: 'thin', color: { argb: 'FF1E293B' } },
          bottom: { style: 'thin', color: { argb: 'FF1E293B' } },
          right: { style: 'thin', color: { argb: 'FF1E293B' } }
        };
      });

      const thinBorder = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };

      // Body Rows
      matrixRows.forEach((r, idx) => {
        const row = ws.getRow(5 + idx);
        row.height = 34;

        const c1 = row.getCell(1);
        c1.value = idx + 1;
        c1.font = { name: 'Khmer OS Siemreap', size: 9.5 };
        c1.alignment = { horizontal: 'center', vertical: 'middle' };
        c1.border = thinBorder;

        const c2 = row.getCell(2);
        c2.value = r.className;
        c2.font = { name: 'Khmer OS Siemreap', size: 10, bold: true };
        c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        c2.alignment = { horizontal: 'center', vertical: 'middle' };
        c2.border = thinBorder;

        const c3 = row.getCell(3);
        c3.value = r.studentCount;
        c3.font = { name: 'Khmer OS Siemreap', size: 9.5, bold: true };
        c3.alignment = { horizontal: 'center', vertical: 'middle' };
        c3.border = thinBorder;

        r.cells.forEach((c, ci) => {
          const cell = row.getCell(4 + ci);
          cell.border = thinBorder;
          cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

          if (!c.applicable) {
            cell.value = '—';
            cell.font = { name: 'Khmer OS Siemreap', size: 9, color: { argb: 'FF94A3B8' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
            return;
          }

          const tName = c.teacherName || 'មិនទាន់ចាត់តាំង';
          let statusTxt = `មិនទាន់បញ្ចូល (0/${c.totalCount})`;
          let fg = 'FFFEE2E2';
          let fontColor = 'FF991B1B';
          if (c.status === 'complete') {
            statusTxt = `បានបញ្ចូល (${c.enteredCount}/${c.totalCount})`;
            fg = 'FFDCFCE7';
            fontColor = 'FF166534';
          } else if (c.status === 'partial') {
            statusTxt = `ខ្វះ ${c.missingCount} (${c.enteredCount}/${c.totalCount})`;
            fg = 'FFFEF3C7';
            fontColor = 'FF92400E';
          }

          cell.value = `${tName}\n${statusTxt}`;
          cell.font = { name: 'Khmer OS Siemreap', size: 9, bold: true, color: { argb: fontColor } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fg } };
        });
      });

      // Footer Row
      const footIdx = 5 + matrixRows.length;
      const footRow = ws.getRow(footIdx);
      footRow.height = 42;
      ws.mergeCells(footIdx, 1, footIdx, 3);
      const footLabel = footRow.getCell(1);
      footLabel.value = 'សរុបតាមមុខវិជ្ជា';
      footLabel.font = { name: 'Khmer OS Siemreap', size: 9.5, bold: true };
      footLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      footLabel.alignment = { horizontal: 'center', vertical: 'middle' };
      footLabel.border = thinBorder;
      footRow.getCell(2).border = thinBorder;
      footRow.getCell(3).border = thinBorder;

      subjects.forEach((sub, ci) => {
        const st = subjectTotals[sub.code] || { complete: 0, partial: 0, missing: 0 };
        const cell = footRow.getCell(4 + ci);
        cell.value = `បាន៖ ${st.complete}\nខ្វះ៖ ${st.partial}\nមិនទាន់៖ ${st.missing}`;
        cell.font = { name: 'Khmer OS Siemreap', size: 8.5, bold: true, color: { argb: 'FF1E293B' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = thinBorder;
      });

      // Column widths
      ws.getColumn(1).width = 6;
      ws.getColumn(2).width = 10;
      ws.getColumn(3).width = 8;
      for (let i = 0; i < subjects.length; i++) {
        ws.getColumn(4 + i).width = 22;
      }

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeTitle}.xlsx`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 250);
      this.showToast(`បាននាំចេញរបាយការណ៍ជា Excel (${safeTitle}.xlsx) ជោគជ័យ!`, 'success');
      return;
    }

    // Fallback: SheetJS
    if (typeof XLSX !== 'undefined' && XLSX.utils) {
      const ws = XLSX.utils.aoa_to_sheet([data.columns, ...data.rows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'NonCoreScoreStatus');
      XLSX.writeFile(wb, `${safeTitle}.xlsx`);
      this.showToast(`បាននាំចេញរបាយការណ៍ជា Excel (${safeTitle}.xlsx) ជោគជ័យ!`, 'success');
    }
  };
})(ScoreManagementApp.prototype);
