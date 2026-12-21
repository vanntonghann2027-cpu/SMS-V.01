/* ==========================================================================
   Feeder School Intake Statistics Report Module
   (ស្ថិតិសិស្សថ្មី ថ្នាក់ទី៦ ឡើងទី៧ និង ថ្នាក់ទី៩ ឡើងទី១០ មកពីសាលាផ្សេងៗ)
   Attaches directly to ScoreManagementApp.prototype
   ========================================================================== */

(function (AppProto) {
  'use strict';

  function normSpaces(v) {
    return String(v == null ? '' : v)
      .replace(/[\u200B\u200C\u200D]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function toKhmerDigits(val) {
    const d = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
    return String(val ?? '').replace(/[0-9]/g, ch => d[Number(ch)]);
  }

  function isFemaleStudent(s) {
    const g = normSpaces(s && s.gender).toLowerCase();
    return g === 'ស្រី' || g === 'ស' || g === 'female' || g === 'f';
  }

  function isRepeaterStudent(s) {
    if (!s) return false;
    if (normSpaces(s.repeatGrade)) return true;
    if (normSpaces(s.studentType) === 'សិស្សត្រួតថ្នាក់') return true;
    return false;
  }

  function isActiveEnrolled(s) {
    if (!s) return false;
    const st = normSpaces(s.studentStatus);
    if (st === 'ឈប់រៀន' || st === 'ផ្ទេរចេញ') return false;
    return true;
  }

  function extractGradeNum(cls) {
    const s = normSpaces(cls).replace(/[០-៩]/g, ch => String('០១២៣៤៥៦៧៨៩'.indexOf(ch)));
    const m = s.match(/^(\d{1,2})/);
    return m ? parseInt(m[1], 10) : 0;
  }

  function normalizeFeederSchoolName(raw) {
    let s = normSpaces(raw);
    if (!s) return 'មិនទាន់បញ្ជាក់សាលាដើម';

    // Normalize own school variations -> វិ.២៨ មករា
    if (/^(វិ\.?\s*២៨\s*មករា|វិទ្យាល័យ\s*២៨\s*មករា)$/.test(s)) {
      return 'វិ.២៨ មករា';
    }

    // Normalize common primary school typos / abbreviations
    const fixes = [
      [/^បឋមសិក្សាស្លែងស្ពា$/, 'បឋមសិក្សាស្លែងស្ពាន'],
      [/^បឋម\.?\s*ស្លែងស្ពាន$/, 'បឋមសិក្សាស្លែងស្ពាន'],
      [/^បឋមសិក្សាងត្រាំសសរ$/, 'បឋមសិក្សាត្រាំសសរ'],
      [/^បឋម\.?\s*ត្រាំសសរ$/, 'បឋមសិក្សាត្រាំសសរ'],
      [/^បឋម\.?\s*ត្រុំ$/, 'បឋមសិក្សាត្រុំ'],
      [/^បឋម\.?\s*ជ្រោយ$/, 'បឋមសិក្សាជ្រោយ'],
      [/^បឋម\.?\s*ខ្វែក$/, 'បឋមសិក្សាខ្វែក'],
      [/^បឋម\.?\s*អំពៅដៀប$/, 'បឋមសិក្សាអំពៅដៀប'],
      [/^បឋម\.?\s*ច្រនៀង$/, 'បឋមសិក្សាច្រនៀង'],
      [/^បឋម\.?\s*ភ្នំដី$/, 'បឋមសិក្សាភ្នំដី'],
      [/^បឋម\.?\s*ល្បើក$/, 'បឋមសិក្សាល្បើក']
    ];
    for (const [re, rep] of fixes) {
      if (re.test(s)) {
        s = rep;
        break;
      }
    }
    return s;
  }

  function getStudentFeederSchool(s, gradeNum) {
    if (gradeNum === 7) {
      // Grade 7: primarySchool is cleanest, fallback to previousSchool / transferFrom
      return normalizeFeederSchoolName(s.primarySchool || s.previousSchool || s.transferFrom || '');
    }
    // Grade 10: primarySchool / previousSchool / diplomaCenter / transferFrom
    return normalizeFeederSchoolName(s.primarySchool || s.previousSchool || s.diplomaCenter || s.transferFrom || '');
  }

  function isOwnSchool(schoolName) {
    return schoolName === 'វិ.២៨ មករា';
  }

  function buildGradeSection(allStudents, gradeNum) {
    const gradeStudents = allStudents.filter(s => extractGradeNum(s.class) === gradeNum);
    const classes = Array.from(new Set(gradeStudents.map(s => normSpaces(s.class)).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    const newStudents = [];
    const repeatStudents = [];

    for (const s of gradeStudents) {
      if (isRepeaterStudent(s)) {
        repeatStudents.push(s);
      } else {
        newStudents.push(s);
      }
    }

    // Group new students by normalized feeder school
    const schoolMap = new Map();
    for (const s of newStudents) {
      const sch = getStudentFeederSchool(s, gradeNum);
      if (!schoolMap.has(sch)) {
        schoolMap.set(sch, {
          school: sch,
          isInternal: isOwnSchool(sch),
          hasTransfer: false,
          items: [],
          byClass: {}
        });
      }
      const entry = schoolMap.get(sch);
      entry.items.push(s);
      if (normSpaces(s.transferFrom)) entry.hasTransfer = true;
      const cls = normSpaces(s.class);
      if (cls) {
        if (!entry.byClass[cls]) entry.byClass[cls] = { total: 0, female: 0 };
        entry.byClass[cls].total++;
        if (isFemaleStudent(s)) entry.byClass[cls].female++;
      }
    }

    const totalNew = newStudents.length;
    const totalNewFemale = newStudents.filter(isFemaleStudent).length;

    const schoolRows = Array.from(schoolMap.values())
      .map(entry => {
        const total = entry.items.length;
        const female = entry.items.filter(isFemaleStudent).length;
        const male = total - female;
        const pct = totalNew ? ((total / totalNew) * 100).toFixed(1) : '0.0';
        let note = '';
        if (entry.isInternal) {
          note = 'សាលាក្នុង';
        } else if (entry.hasTransfer && gradeNum === 7) {
          note = 'ផ្ទេរចូល';
        }
        return {
          school: entry.school,
          isInternal: entry.isInternal,
          byClass: entry.byClass,
          total,
          female,
          male,
          pct,
          note
        };
      })
      .sort((a, b) => {
        // Put internal school first for Grade 10 (or sort by total descending)
        if (a.school === 'មិនទាន់បញ្ជាក់សាលាដើម') return 1;
        if (b.school === 'មិនទាន់បញ្ជាក់សាលាដើម') return -1;
        if (b.total !== a.total) return b.total - a.total;
        return a.school.localeCompare(b.school, 'km');
      });

    // External-only subtotal (excluding own school វិ.២៨ មករា)
    const externalSchools = schoolRows.filter(r => !r.isInternal);
    const externalTotal = externalSchools.reduce((acc, r) => acc + r.total, 0);
    const externalFemale = externalSchools.reduce((acc, r) => acc + r.female, 0);
    const externalByClass = {};
    classes.forEach(c => {
      externalByClass[c] = {
        total: externalSchools.reduce((acc, r) => acc + ((r.byClass[c] && r.byClass[c].total) || 0), 0),
        female: externalSchools.reduce((acc, r) => acc + ((r.byClass[c] && r.byClass[c].female) || 0), 0)
      };
    });

    // New students by class
    const newByClass = {};
    classes.forEach(c => {
      const list = newStudents.filter(s => normSpaces(s.class) === c);
      newByClass[c] = { total: list.length, female: list.filter(isFemaleStudent).length };
    });

    // Repeaters by class
    const repeatByClass = {};
    classes.forEach(c => {
      const list = repeatStudents.filter(s => normSpaces(s.class) === c);
      repeatByClass[c] = { total: list.length, female: list.filter(isFemaleStudent).length };
    });
    const repeatTotal = repeatStudents.length;
    const repeatFemale = repeatStudents.filter(isFemaleStudent).length;

    // Grand total (new + repeat)
    const allByClass = {};
    classes.forEach(c => {
      const list = gradeStudents.filter(s => normSpaces(s.class) === c);
      allByClass[c] = { total: list.length, female: list.filter(isFemaleStudent).length };
    });
    const grandTotal = gradeStudents.length;
    const grandFemale = gradeStudents.filter(isFemaleStudent).length;

    return {
      gradeNum,
      title: gradeNum === 7
        ? 'ស្ថិតិសិស្សថ្នាក់ទី៦ ឡើងទី៧ថ្មី តាមសាលាបឋមសិក្សាដើម'
        : 'ស្ថិតិសិស្សថ្នាក់ទី៩ ឡើងទី១០ថ្មី តាមគ្រឹះស្ថានមធ្យមសិក្សាដើម',
      shortTitle: gradeNum === 7 ? 'ទី៦ ឡើងទី៧ថ្មី' : 'ទី៩ ឡើងទី១០ថ្មី',
      classes,
      schoolRows,
      schoolCount: schoolRows.length,
      externalSchoolCount: externalSchools.length,
      hasInternal: schoolRows.some(r => r.isInternal),
      externalSummary: {
        byClass: externalByClass,
        total: externalTotal,
        female: externalFemale,
        male: externalTotal - externalFemale,
        pct: totalNew ? ((externalTotal / totalNew) * 100).toFixed(1) : '0.0'
      },
      newSummary: {
        byClass: newByClass,
        total: totalNew,
        female: totalNewFemale,
        male: totalNew - totalNewFemale
      },
      repeatSummary: {
        byClass: repeatByClass,
        total: repeatTotal,
        female: repeatFemale,
        male: repeatTotal - repeatFemale
      },
      grandSummary: {
        byClass: allByClass,
        total: grandTotal,
        female: grandFemale,
        male: grandTotal - grandFemale
      }
    };
  }

  AppProto.buildFeederSchoolStatsReportData = function (f, option) {
    const opt = ['both', 'grade7', 'grade10'].includes(option) ? option : 'both';
    const validStudents = (this.students || []).filter(s =>
      s && !this.isIncompleteLateStudent(s) && isActiveEnrolled(s)
    );

    const sections = [];
    if (opt === 'both' || opt === 'grade7') {
      sections.push(buildGradeSection(validStudents, 7));
    }
    if (opt === 'both' || opt === 'grade10') {
      sections.push(buildGradeSection(validStudents, 10));
    }

    let title = 'ស្ថិតិសិស្សថ្មី ថ្នាក់ទី៦ ឡើងទី៧ និង ថ្នាក់ទី៩ ឡើងទី១០ តាមសាលាដើម';
    if (opt === 'grade7') {
      title = 'ស្ថិតិសិស្សថ្នាក់ទី៦ ឡើងទី៧ថ្មី មកពីសាលាបឋមសិក្សាផ្សេងៗ';
    } else if (opt === 'grade10') {
      title = 'ស្ថិតិសិស្សថ្នាក់ទី៩ ឡើងទី១០ថ្មី មកពីគ្រឹះស្ថានមធ្យមសិក្សាផ្សេងៗ';
    }

    const totalNewAll = sections.reduce((acc, sec) => acc + sec.newSummary.total, 0);
    const totalNewFemaleAll = sections.reduce((acc, sec) => acc + sec.newSummary.female, 0);
    const totalExtAll = sections.reduce((acc, sec) => acc + sec.externalSummary.total, 0);
    const totalExtFemaleAll = sections.reduce((acc, sec) => acc + sec.externalSummary.female, 0);
    const totalSchoolsAll = sections.reduce((acc, sec) => acc + sec.schoolCount, 0);

    return {
      isFeederSchoolStats: true,
      feederOption: opt,
      title,
      subtitle: `ឆ្នាំសិក្សា ${this.activeYear || '២០២៥-២០២៦'}`,
      filters: f,
      sections,
      columns: ['ល.រ', 'ឈ្មោះសាលាដើម', 'សរុប', 'ស្រី', 'ប្រុស', 'ភាគរយ'],
      rows: sections.flatMap(sec => sec.schoolRows),
      summary: `សិស្សថ្មីសរុប៖ ${totalNewAll} នាក់ (ស្រី ${totalNewFemaleAll} នាក់) • មកពីសាលាផ្សេងៗ៖ ${totalExtAll} នាក់ (ស្រី ${totalExtFemaleAll} នាក់) • សាលាដើមសរុប៖ ${totalSchoolsAll} សាលា`,
      note: 'ចំណាំ៖ តួលេខក្នុងវង់ក្រចកតាមថ្នាក់នីមួយៗ គឺចំនួនសិស្សស្រី • សិស្សត្រួតថ្នាក់ត្រូវបានបង្ហាញដាច់ដោយឡែកនៅជួរខាងក្រោម ដើម្បីផ្ទៀងផ្ទាត់ជាមួយចំនួនសិស្សសរុបរួមតាមកម្រិតថ្នាក់។'
    };
  };

  AppProto.buildFeederSchoolStatsTableHtml = function (data) {
    const esc = v => this.escapeReportHtml(v);
    const sections = data.sections || [];
    if (!sections.length) {
      return '<div style="text-align:center; padding:2rem; color:#64748b;">មិនមានទិន្នន័យសិស្សថ្នាក់ទី៧ ឬ ថ្នាក់ទី១០ ឡើយ</div>';
    }

    const fmtCell = (obj) => {
      if (!obj || !obj.total) return '<span style="color:#cbd5e1;">-</span>';
      return `${obj.total} <span style="color:#64748b; font-size:0.86em;">(${obj.female})</span>`;
    };

    const renderSection = (sec, idx) => {
      const roman = sections.length > 1 ? (idx === 0 ? '១. ' : '២. ') : '';
      const clsCols = sec.classes;

      const bodyRows = sec.schoolRows.map((r, i) => `
        <tr style="${r.isInternal ? 'background:#f0fdfa;' : ''}">
          <td style="text-align:center;">${i + 1}</td>
          <td style="text-align:left; font-weight:${r.isInternal ? '700' : '600'};">
            ${esc(r.school)}
            ${r.isInternal ? '<span style="font-size:0.8em; color:#0f766e; font-weight:600;"> (សាលាក្នុង)</span>' : ''}
          </td>
          ${clsCols.map(c => `<td style="text-align:center; white-space:nowrap;">${fmtCell(r.byClass[c])}</td>`).join('')}
          <td style="text-align:center; font-weight:700; background:#f8fafc;">${r.total}</td>
          <td style="text-align:center; font-weight:700; color:#be185d;">${r.female}</td>
          <td style="text-align:center;">${r.male}</td>
          <td style="text-align:center;">${r.pct}%</td>
          <td style="text-align:center; font-size:0.86em; color:#475569;">${esc(r.note)}</td>
        </tr>
      `).join('');

      const extRow = sec.hasInternal ? `
        <tr style="background:#eff6ff; font-weight:700;">
          <td colspan="2" style="text-align:left; color:#1d4ed8;">ក្នុងនោះ៖ មកពីសាលាផ្សេងៗ (${sec.externalSchoolCount} សាលា)</td>
          ${clsCols.map(c => `<td style="text-align:center; white-space:nowrap;">${fmtCell(sec.externalSummary.byClass[c])}</td>`).join('')}
          <td style="text-align:center; color:#1d4ed8;">${sec.externalSummary.total}</td>
          <td style="text-align:center; color:#be185d;">${sec.externalSummary.female}</td>
          <td style="text-align:center;">${sec.externalSummary.male}</td>
          <td style="text-align:center; color:#1d4ed8;">${sec.externalSummary.pct}%</td>
          <td style="text-align:center; font-size:0.85em;">មិនរាប់វិ.២៨ មករា</td>
        </tr>
      ` : '';

      const newTotalRow = `
        <tr style="background:#ecfdf5; font-weight:800;">
          <td colspan="2" style="text-align:left; color:#065f46;">សរុបសិស្សថ្មី (${sec.shortTitle} • ${sec.schoolCount} សាលា)</td>
          ${clsCols.map(c => `<td style="text-align:center; white-space:nowrap;">${fmtCell(sec.newSummary.byClass[c])}</td>`).join('')}
          <td style="text-align:center; color:#065f46;">${sec.newSummary.total}</td>
          <td style="text-align:center; color:#be185d;">${sec.newSummary.female}</td>
          <td style="text-align:center;">${sec.newSummary.male}</td>
          <td style="text-align:center; color:#065f46;">100%</td>
          <td></td>
        </tr>
      `;

      const repeatRow = sec.repeatSummary.total > 0 ? `
        <tr style="background:#fffbeb; font-weight:600;">
          <td colspan="2" style="text-align:left; color:#92400e;">សិស្សត្រួតថ្នាក់ទី${toKhmerDigits(sec.gradeNum)}</td>
          ${clsCols.map(c => `<td style="text-align:center; white-space:nowrap;">${fmtCell(sec.repeatSummary.byClass[c])}</td>`).join('')}
          <td style="text-align:center; color:#92400e;">${sec.repeatSummary.total}</td>
          <td style="text-align:center; color:#be185d;">${sec.repeatSummary.female}</td>
          <td style="text-align:center;">${sec.repeatSummary.male}</td>
          <td style="text-align:center;">—</td>
          <td style="text-align:center; font-size:0.85em;">សិស្សត្រួតថ្នាក់</td>
        </tr>
      ` : '';

      const grandRow = `
        <tr style="background:#e2e8f0; font-weight:800;">
          <td colspan="2" style="text-align:left; color:#0f172a;">សរុបរួមសិស្សថ្នាក់ទី${toKhmerDigits(sec.gradeNum)}ទាំងអស់</td>
          ${clsCols.map(c => `<td style="text-align:center; white-space:nowrap;">${fmtCell(sec.grandSummary.byClass[c])}</td>`).join('')}
          <td style="text-align:center; color:#0f172a;">${sec.grandSummary.total}</td>
          <td style="text-align:center; color:#be185d;">${sec.grandSummary.female}</td>
          <td style="text-align:center;">${sec.grandSummary.male}</td>
          <td style="text-align:center;">—</td>
          <td></td>
        </tr>
      `;

      return `
        <div style="margin-bottom:${idx < sections.length - 1 ? '1.35rem' : '0.4rem'}; page-break-inside: avoid;">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.45rem;">
            <div style="font-family:'Khmer OS Muol Light', 'Moul', serif; font-size:10.5pt; color:#0f172a;">
              ${roman}${esc(sec.title)}
            </div>
            <div style="font-size:9pt; color:#475569; font-weight:600;">
              សាលាដើម៖ <strong>${sec.schoolCount}</strong> • សិស្សថ្មី៖ <strong style="color:#065f46;">${sec.newSummary.total} នាក់</strong> (ស្រី ${sec.newSummary.female})
              ${sec.hasInternal ? ` • សាលាផ្សេងៗ៖ <strong style="color:#1d4ed8;">${sec.externalSummary.total} នាក់</strong> (ស្រី ${sec.externalSummary.female})` : ''}
            </div>
          </div>
          <table class="pdf-table" style="width:100%; border-collapse:collapse; font-size:9pt;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th rowspan="2" style="width:36px; text-align:center;">ល.រ</th>
                <th rowspan="2" style="min-width:165px; text-align:left;">ឈ្មោះសាលាដើម</th>
                <th colspan="${clsCols.length}" style="text-align:center;">បែងចែកតាមថ្នាក់រៀន — សរុប (ស្រី)</th>
                <th colspan="4" style="text-align:center;">សរុបសិស្សថ្មី</th>
                <th rowspan="2" style="min-width:80px; text-align:center;">ផ្សេងៗ</th>
              </tr>
              <tr style="background:#f8fafc;">
                ${clsCols.map(c => `<th style="text-align:center; white-space:nowrap;">${esc(c)}</th>`).join('')}
                <th style="text-align:center; width:50px;">សរុប</th>
                <th style="text-align:center; width:46px;">ស្រី</th>
                <th style="text-align:center; width:46px;">ប្រុស</th>
                <th style="text-align:center; width:56px;">ភាគរយ</th>
              </tr>
            </thead>
            <tbody>
              ${bodyRows}
              ${extRow}
              ${newTotalRow}
              ${repeatRow}
              ${grandRow}
            </tbody>
          </table>
        </div>
      `;
    };

    let combinedCard = '';
    if (sections.length === 2) {
      const g7 = sections[0];
      const g10 = sections[1];
      const sumNew = g7.newSummary.total + g10.newSummary.total;
      const sumNewF = g7.newSummary.female + g10.newSummary.female;
      const sumExt = g7.externalSummary.total + g10.externalSummary.total;
      const sumExtF = g7.externalSummary.female + g10.externalSummary.female;
      const sumRep = g7.repeatSummary.total + g10.repeatSummary.total;
      const sumRepF = g7.repeatSummary.female + g10.repeatSummary.female;
      const sumAll = g7.grandSummary.total + g10.grandSummary.total;
      const sumAllF = g7.grandSummary.female + g10.grandSummary.female;

      combinedCard = `
        <div style="margin-top:0.85rem; page-break-inside: avoid;">
          <div style="font-family:'Khmer OS Muol Light', 'Moul', serif; font-size:10pt; color:#0f172a; margin-bottom:0.35rem;">
            ៣. សង្ខេបរួមសិស្សថ្មី ថ្នាក់ទី៦ ឡើងទី៧ និង ថ្នាក់ទី៩ ឡើងទី១០
          </div>
          <table class="pdf-table" style="width:100%; border-collapse:collapse; font-size:9pt;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="text-align:left;">កម្រិតថ្នាក់</th>
                <th style="text-align:center;">ចំនួនសាលាដើម</th>
                <th style="text-align:center;">សិស្សថ្មីសរុប (ស្រី)</th>
                <th style="text-align:center;">មកពីសាលាផ្សេងៗ (ស្រី)</th>
                <th style="text-align:center;">សិស្សត្រួតថ្នាក់ (ស្រី)</th>
                <th style="text-align:center;">សរុបរួមទាំងអស់ (ស្រី)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="font-weight:700;">ថ្នាក់ទី៦ ឡើងទី៧ថ្មី</td>
                <td style="text-align:center;">${g7.schoolCount} សាលា</td>
                <td style="text-align:center; font-weight:700; color:#065f46;">${g7.newSummary.total} (${g7.newSummary.female})</td>
                <td style="text-align:center; font-weight:700; color:#1d4ed8;">${g7.externalSummary.total} (${g7.externalSummary.female})</td>
                <td style="text-align:center;">${g7.repeatSummary.total} (${g7.repeatSummary.female})</td>
                <td style="text-align:center; font-weight:700;">${g7.grandSummary.total} (${g7.grandSummary.female})</td>
              </tr>
              <tr>
                <td style="font-weight:700;">ថ្នាក់ទី៩ ឡើងទី១០ថ្មី</td>
                <td style="text-align:center;">${g10.schoolCount} សាលា (ផ្សេងៗ ${g10.externalSchoolCount})</td>
                <td style="text-align:center; font-weight:700; color:#065f46;">${g10.newSummary.total} (${g10.newSummary.female})</td>
                <td style="text-align:center; font-weight:700; color:#1d4ed8;">${g10.externalSummary.total} (${g10.externalSummary.female})</td>
                <td style="text-align:center;">${g10.repeatSummary.total} (${g10.repeatSummary.female})</td>
                <td style="text-align:center; font-weight:700;">${g10.grandSummary.total} (${g10.grandSummary.female})</td>
              </tr>
              <tr style="background:#e2e8f0; font-weight:800;">
                <td>សរុបរួមទាំងពីរកម្រិត</td>
                <td style="text-align:center;">${g7.schoolCount + g10.schoolCount} សាលា</td>
                <td style="text-align:center; color:#065f46;">${sumNew} (${sumNewF})</td>
                <td style="text-align:center; color:#1d4ed8;">${sumExt} (${sumExtF})</td>
                <td style="text-align:center;">${sumRep} (${sumRepF})</td>
                <td style="text-align:center;">${sumAll} (${sumAllF})</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }

    return sections.map((sec, idx) => renderSection(sec, idx)).join('') + combinedCard;
  };

  AppProto.exportFeederSchoolStatsExcel = async function (data) {
    if (typeof ExcelJS === 'undefined') {
      alert('មិនអាចផ្ទុកបណ្ណាល័យ ExcelJS បានទេ។');
      return;
    }

    const wb = new ExcelJS.Workbook();
    const f = data.filters || {};
    const signDateVal = f.signDate || new Date().toISOString().slice(0, 10);
    let lunarText = '';
    try { lunarText = this.getKhmerLunarDate(signDateVal); } catch (_) { lunarText = ''; }
    const solarText = this.formatKhmerDocSolarDate ? this.formatKhmerDocSolarDate(signDateVal, 'ស្រីស្នំ') : '';
    const schoolYear = this.activeYear || '២០២៥-២០២៦';

    const borderThin = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } }
    };

    const fmtExcelCell = (obj) => {
      if (!obj || !obj.total) return '-';
      return `${obj.total} (${obj.female})`;
    };

    for (const sec of (data.sections || [])) {
      const ws = wb.addWorksheet(sec.shortTitle, {
        pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
      });

      const clsCols = sec.classes;
      const totalCols = 2 + clsCols.length + 5; // No, School, classes..., Total, F, M, %, Note

      // Column widths
      const colWidths = [6, 28, ...clsCols.map(() => 10.5), 9, 8, 8, 9.5, 16];
      colWidths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

      // Official MoEYS Header
      ws.mergeCells(1, 1, 1, totalCols);
      ws.getCell(1, 1).value = 'ព្រះរាជាណាចក្រកម្ពុជា';
      ws.getCell(1, 1).font = { name: 'Khmer OS Muol Light', size: 12 };
      ws.getCell(1, 1).alignment = { horizontal: 'center', vertical: 'middle' };

      ws.mergeCells(2, 1, 2, totalCols);
      ws.getCell(2, 1).value = 'ជាតិ សាសនា ព្រះមហាក្សត្រ';
      ws.getCell(2, 1).font = { name: 'Khmer OS Muol Light', size: 11 };
      ws.getCell(2, 1).alignment = { horizontal: 'center', vertical: 'middle' };

      ws.mergeCells(3, 1, 3, 5);
      ws.getCell(3, 1).value = 'មន្ទីរអប់រំ យុវជន និងកីឡាខេត្តសៀមរាប';
      ws.getCell(3, 1).font = { name: 'Khmer OS Siemreap', size: 10, bold: true };

      ws.mergeCells(4, 1, 4, 5);
      ws.getCell(4, 1).value = 'វិទ្យាល័យ ២៨ មករា';
      ws.getCell(4, 1).font = { name: 'Khmer OS Siemreap', size: 10, bold: true };

      ws.mergeCells(5, 1, 5, totalCols);
      ws.getCell(5, 1).value = sec.title;
      ws.getCell(5, 1).font = { name: 'Khmer OS Muol Light', size: 11.5 };
      ws.getCell(5, 1).alignment = { horizontal: 'center', vertical: 'middle' };

      ws.mergeCells(6, 1, 6, totalCols);
      ws.getCell(6, 1).value = `ឆ្នាំសិក្សា ${schoolYear}`;
      ws.getCell(6, 1).font = { name: 'Khmer OS Siemreap', size: 10, bold: true };
      ws.getCell(6, 1).alignment = { horizontal: 'center', vertical: 'middle' };

      // Table Header Rows (8 & 9)
      const r8 = 8;
      const r9 = 9;
      ws.mergeCells(r8, 1, r9, 1); ws.getCell(r8, 1).value = 'ល.រ';
      ws.mergeCells(r8, 2, r9, 2); ws.getCell(r8, 2).value = 'ឈ្មោះសាលាដើម';
      if (clsCols.length > 0) {
        ws.mergeCells(r8, 3, r8, 2 + clsCols.length);
        ws.getCell(r8, 3).value = 'បែងចែកតាមថ្នាក់រៀន — សរុប (ស្រី)';
      }
      const sumStart = 3 + clsCols.length;
      ws.mergeCells(r8, sumStart, r8, sumStart + 3);
      ws.getCell(r8, sumStart).value = 'សរុបសិស្សថ្មី';
      ws.mergeCells(r8, totalCols, r9, totalCols);
      ws.getCell(r8, totalCols).value = 'ផ្សេងៗ';

      clsCols.forEach((c, i) => { ws.getCell(r9, 3 + i).value = c; });
      ws.getCell(r9, sumStart).value = 'សរុប';
      ws.getCell(r9, sumStart + 1).value = 'ស្រី';
      ws.getCell(r9, sumStart + 2).value = 'ប្រុស';
      ws.getCell(r9, sumStart + 3).value = 'ភាគរយ';

      [r8, r9].forEach(rn => {
        ws.getRow(rn).height = 22;
        for (let c = 1; c <= totalCols; c++) {
          const cell = ws.getCell(rn, c);
          cell.font = { name: 'Khmer OS Siemreap', size: 9.5, bold: true };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
          cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          cell.border = borderThin;
        }
      });

      let curRow = 10;
      const addDataRow = (values, opts = {}) => {
        const row = ws.getRow(curRow);
        row.height = 20;
        values.forEach((val, idx) => {
          const cell = row.getCell(idx + 1);
          cell.value = val;
          cell.font = {
            name: 'Khmer OS Siemreap',
            size: 9.5,
            bold: Boolean(opts.bold || idx === sumStart - 1),
            color: opts.color ? { argb: opts.color } : undefined
          };
          cell.alignment = {
            horizontal: idx === 1 ? 'left' : 'center',
            vertical: 'middle'
          };
          if (opts.fill) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: opts.fill } };
          }
          cell.border = borderThin;
        });
        if (opts.mergeLabel) {
          ws.mergeCells(curRow, 1, curRow, 2);
          ws.getCell(curRow, 1).alignment = { horizontal: 'left', vertical: 'middle' };
        }
        curRow++;
      };

      sec.schoolRows.forEach((r, i) => {
        addDataRow([
          i + 1,
          r.school + (r.isInternal ? ' (សាលាក្នុង)' : ''),
          ...clsCols.map(c => fmtExcelCell(r.byClass[c])),
          r.total,
          r.female,
          r.male,
          `${r.pct}%`,
          r.note
        ], { fill: r.isInternal ? 'FFF0FDFA' : null });
      });

      if (sec.hasInternal) {
        addDataRow([
          `ក្នុងនោះ៖ មកពីសាលាផ្សេងៗ (${sec.externalSchoolCount} សាលា)`,
          '',
          ...clsCols.map(c => fmtExcelCell(sec.externalSummary.byClass[c])),
          sec.externalSummary.total,
          sec.externalSummary.female,
          sec.externalSummary.male,
          `${sec.externalSummary.pct}%`,
          'មិនរាប់វិ.២៨ មករា'
        ], { bold: true, fill: 'FFEFF6FF', color: 'FF1D4ED8', mergeLabel: true });
      }

      addDataRow([
        `សរុបសិស្សថ្មី (${sec.shortTitle} • ${sec.schoolCount} សាលា)`,
        '',
        ...clsCols.map(c => fmtExcelCell(sec.newSummary.byClass[c])),
        sec.newSummary.total,
        sec.newSummary.female,
        sec.newSummary.male,
        '100%',
        ''
      ], { bold: true, fill: 'FFECFDF5', color: 'FF065F46', mergeLabel: true });

      if (sec.repeatSummary.total > 0) {
        addDataRow([
          `សិស្សត្រួតថ្នាក់ទី${toKhmerDigits(sec.gradeNum)}`,
          '',
          ...clsCols.map(c => fmtExcelCell(sec.repeatSummary.byClass[c])),
          sec.repeatSummary.total,
          sec.repeatSummary.female,
          sec.repeatSummary.male,
          '-',
          'សិស្សត្រួតថ្នាក់'
        ], { bold: true, fill: 'FFFFFBEB', color: 'FF92400E', mergeLabel: true });
      }

      addDataRow([
        `សរុបរួមសិស្សថ្នាក់ទី${toKhmerDigits(sec.gradeNum)}ទាំងអស់`,
        '',
        ...clsCols.map(c => fmtExcelCell(sec.grandSummary.byClass[c])),
        sec.grandSummary.total,
        sec.grandSummary.female,
        sec.grandSummary.male,
        '-',
        ''
      ], { bold: true, fill: 'FFE2E8F0', mergeLabel: true });

      // Signature block
      curRow += 2;
      const rightColStart = Math.max(totalCols - 4, 3);
      ws.mergeCells(curRow, rightColStart, curRow, totalCols);
      ws.getCell(curRow, rightColStart).value = lunarText || '';
      ws.getCell(curRow, rightColStart).font = { name: 'Khmer OS Siemreap', size: 9.5 };
      ws.getCell(curRow, rightColStart).alignment = { horizontal: 'center' };

      ws.mergeCells(curRow + 1, rightColStart, curRow + 1, totalCols);
      ws.getCell(curRow + 1, rightColStart).value = solarText || '';
      ws.getCell(curRow + 1, rightColStart).font = { name: 'Khmer OS Siemreap', size: 9.5 };
      ws.getCell(curRow + 1, rightColStart).alignment = { horizontal: 'center' };

      ws.mergeCells(curRow + 2, 1, curRow + 2, 3);
      ws.getCell(curRow + 2, 1).value = 'បានឃើញ និងឯកភាព\nនាយកសាលា';
      ws.getCell(curRow + 2, 1).font = { name: 'Khmer OS Muol Light', size: 9.5 };
      ws.getCell(curRow + 2, 1).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

      ws.mergeCells(curRow + 2, rightColStart, curRow + 2, totalCols);
      ws.getCell(curRow + 2, rightColStart).value = 'អ្នកធ្វើតារាង';
      ws.getCell(curRow + 2, rightColStart).font = { name: 'Khmer OS Muol Light', size: 9.5 };
      ws.getCell(curRow + 2, rightColStart).alignment = { horizontal: 'center', vertical: 'middle' };
      ws.getRow(curRow + 2).height = 34;
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ស្ថិតិសិស្សថ្មី_ទី៦ឡើង៧_និង_ទី៩ឡើង១០_តាមសាលាដើម.xlsx`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 500);
  };
})(ScoreManagementApp.prototype);
