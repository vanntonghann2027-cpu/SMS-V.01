/**
 * Score 20% + Exam (80%) Engine, Admin Config & Monthly 20% Report Module
 * -----------------------------------------------------------------------
 * Architecture (Zero Breaking Changes):
 * - 20% Score   : stored in scores[stuId][`${periodKey}__p20`][subKey]  (max = maxScore * 0.20)
 * - Exam Score  : stored in scores[stuId][`${periodKey}__exam`][subKey] (80% or 100%)
 * - Total Score : stored in scores[stuId][`${periodKey}`][subKey]       (read by all reports)
 *
 * Rules:
 * 1. Monthly periods (m01..m12) use 20% + Exam when score20Config.enabled is true.
 * 2. Semesters (sem1_exam, sem2_exam) use 20% + Exam ONLY when Admin enables sem1Enabled / sem2Enabled.
 * 3. Grade-level 80% threshold check (per period + gradeKey + subject):
 *    - If ANY student in that grade level has examScore > maxScore * 0.80,
 *      do NOT add 20% for that subject in that grade level (Total = Exam).
 *    - Otherwise (all students <= 80%), Total = min(maxScore, Exam + P20).
 * 4. Absent students (examScore is null/empty or <= 0): NEVER add 20% (Total stays 0 or empty).
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'sms_score_20_config_v1';
  const MONTHLY_PERIODS = ['m01', 'm02', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08', 'm09', 'm10', 'm11', 'm12'];
  const PERIOD_LABELS = {
    m01: 'ខែមករា',
    m02: 'ខែកុម្ភៈ',
    m03: 'ខែមីនា',
    m04: 'ខែមេសា',
    m05: 'ខែឧសភា',
    m06: 'ខែមិថុនា',
    m07: 'ខែកក្កដា',
    m08: 'ខែសីហា',
    m09: 'ខែកញ្ញា',
    m10: 'ខែតុលា',
    m11: 'ខែវិច្ឆិកា',
    m12: 'ខែធ្នូ',
    sem1_exam: 'ប្រឡងឆមាសទី១',
    sem2_exam: 'ប្រឡងឆមាសទី២'
  };
  const GRADE_LABELS = {
    grade_7: 'ថ្នាក់ទី៧',
    grade_8: 'ថ្នាក់ទី៨',
    grade_9: 'ថ្នាក់ទី៩',
    grade_10: 'ថ្នាក់ទី១០',
    grade_11_sci: 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ (11SC)',
    grade_11_soc: 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រសង្គម (11SS)',
    grade_12_sci: 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ (12SC)',
    grade_12_soc: 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រសង្គម (12SS)'
  };

  // 10 Core subjects: ភាសាខ្មែរ, គណិត, រូប, គីមី, ជីវ, ផែនដី, ភូមិ, ប្រវត្តិ, សីលធម៌-ពលរដ្ឋ, ភាសាបរទេស
  const CORE_SUBJECT_KEYS = new Set([
    'kh', 'kh_dict', 'kh_essay', 'dictation', 'essay', 'k', 'di', 'le',
    'math', 'm',
    'phy', 'p',
    'chem', 'c',
    'bio', 'b',
    'geo_env', 'earth', 'es',
    'geo', 'g',
    'his', 'hist', 'h',
    'moral', 'civics', 'mo',
    'eng', 'lag', 'fr', 'e'
  ]);

  function defaultConfig() {
    return {
      enabled: true,
      sem1Enabled: false,
      sem2Enabled: false,
      nonCoreEnabled: false,
      ratio: 0.20,
      examThresholdRatio: 0.80
    };
  }

  function normalizeConfig(raw) {
    const base = defaultConfig();
    if (!raw || typeof raw !== 'object') return base;
    return {
      enabled: raw.enabled !== false,
      sem1Enabled: Boolean(raw.sem1Enabled),
      sem2Enabled: Boolean(raw.sem2Enabled),
      nonCoreEnabled: Boolean(raw.nonCoreEnabled),
      ratio: (typeof raw.ratio === 'number' && raw.ratio > 0 && raw.ratio < 1) ? raw.ratio : 0.20,
      examThresholdRatio: (typeof raw.examThresholdRatio === 'number' && raw.examThresholdRatio > 0 && raw.examThresholdRatio <= 1) ? raw.examThresholdRatio : 0.80
    };
  }

  function round2(n) {
    return Math.round(Number(n) * 100) / 100;
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const Score20Manager = {
    // Active entry mode for Desktop Subject Table: 'total' | 'exam' | 'p20'
    subjectTableMode: 'total',

    getApp() {
      return window.app || window.smsApp || null;
    },

    getConfig() {
      const app = this.getApp();
      if (app && app.score20Config) {
        app.score20Config = normalizeConfig(app.score20Config);
        return app.score20Config;
      }
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        const cfg = normalizeConfig(saved);
        if (app) app.score20Config = cfg;
        return cfg;
      } catch (_) {
        const cfg = defaultConfig();
        if (app) app.score20Config = cfg;
        return cfg;
      }
    },

    saveConfig(partial) {
      const app = this.getApp();
      const next = normalizeConfig({ ...this.getConfig(), ...(partial || {}) });
      if (app) {
        app.score20Config = next;
        app.examMetaUpdatedAt = new Date().toISOString();
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (_) { }
      if (app && typeof app.saveState === 'function') {
        app.saveState();
      }
      this.updateSubjectTableModeBanner();
      return next;
    },

    isBasePeriod(periodKey) {
      const p = String(periodKey || '').trim();
      return MONTHLY_PERIODS.includes(p) || p === 'sem1_exam' || p === 'sem2_exam';
    },

    getBasePeriod(periodKey) {
      return String(periodKey || '').replace(/__(p20|exam)$/, '');
    },

    getP20PeriodKey(basePeriod) {
      return `${this.getBasePeriod(basePeriod)}__p20`;
    },

    getExamPeriodKey(basePeriod) {
      return `${this.getBasePeriod(basePeriod)}__exam`;
    },

    isCoreSubject(subOrCode) {
      if (!subOrCode) return true;
      if (typeof subOrCode === 'string') {
        return CORE_SUBJECT_KEYS.has(subOrCode.trim().toLowerCase());
      }
      const fk = String(subOrCode.fullKey || '').trim().toLowerCase();
      const cd = String(subOrCode.code || '').trim().toLowerCase();
      if (fk && CORE_SUBJECT_KEYS.has(fk)) return true;
      if (cd && CORE_SUBJECT_KEYS.has(cd)) return true;
      return false;
    },

    isPeriodEligible(periodKey) {
      const cfg = this.getConfig();
      if (!cfg.enabled) return false;
      const base = this.getBasePeriod(periodKey);
      if (MONTHLY_PERIODS.includes(base)) return true;
      if (base === 'sem1_exam') return Boolean(cfg.sem1Enabled);
      if (base === 'sem2_exam') return Boolean(cfg.sem2Enabled);
      return false;
    },

    isSubjectEligible(periodKey, subOrCode) {
      if (!this.isPeriodEligible(periodKey)) return false;
      if (subOrCode !== undefined && subOrCode !== null && subOrCode !== '') {
        if (!this.isCoreSubject(subOrCode) && !this.getConfig().nonCoreEnabled) {
          return false;
        }
      }
      return true;
    },

    getMax20ForSubject(maxScore) {
      const cfg = this.getConfig();
      const m = Number(maxScore) || 100;
      return round2(m * cfg.ratio);
    },

    getExam80LimitForSubject(maxScore) {
      const cfg = this.getConfig();
      const m = Number(maxScore) || 100;
      return round2(m * cfg.examThresholdRatio);
    },

    getEffectivePeriodKeyForMode(basePeriod, mode) {
      const base = this.getBasePeriod(basePeriod);
      const m = mode || this.subjectTableMode || 'total';
      if (m === 'p20') return this.getP20PeriodKey(base);
      if (m === 'exam') return this.getExamPeriodKey(base);
      return base;
    },

    readStudentScore(app, studentId, periodKey, sub) {
      if (!app || !app.scores || !app.scores[studentId] || !app.scores[studentId][periodKey]) return undefined;
      const rec = app.scores[studentId][periodKey];
      let val = app.getSubjectScore(rec, sub.fullKey);
      if (val === undefined && sub.code) val = app.getSubjectScore(rec, sub.code);
      if (val === undefined || val === null || val === '') return undefined;
      const num = Number(val);
      return Number.isFinite(num) ? num : undefined;
    },

    /**
     * Evaluate the 80% threshold status for a given (basePeriod, gradeKey, subject)
     * across ALL students in that grade level.
     */
    evaluateGradeSubjectStatus(basePeriod, gradeKey, sub) {
      const app = this.getApp();
      const base = this.getBasePeriod(basePeriod);
      const maxScore = Number(sub.maxScore) || 100;
      const max20 = this.getMax20ForSubject(maxScore);
      const limit80 = this.getExam80LimitForSubject(maxScore);
      const examPeriod = this.getExamPeriodKey(base);
      const p20Period = this.getP20PeriodKey(base);
      const isCore = this.isCoreSubject(sub);
      const nonCoreDisabled = !isCore && !this.getConfig().nonCoreEnabled;
      const eligible = this.isPeriodEligible(base) && !nonCoreDisabled;

      if (!app || !Array.isArray(app.students)) {
        return {
          eligible, isCore, nonCoreDisabled, maxScore, max20, limit80,
          hasAnyExam: false, hasAnyP20: false, hasOver80: false,
          maxExamFound: null, examCount: 0, p20Count: 0, over80Count: 0,
          over80StudentName: '', shouldAdd20: false
        };
      }

      const gradeStudents = app.students.filter(s => app.studentMatchesGrade(s, gradeKey));
      let hasAnyExam = false;
      let hasAnyP20 = false;
      let hasOver80 = false;
      let maxExamFound = null;
      let examCount = 0;
      let p20Count = 0;
      let over80Count = 0;
      let over80StudentName = '';

      for (const stu of gradeStudents) {
        const examVal = this.readStudentScore(app, stu.id, examPeriod, sub);
        const p20Val = this.readStudentScore(app, stu.id, p20Period, sub);

        if (examVal !== undefined) {
          hasAnyExam = true;
          examCount++;
          if (maxExamFound === null || examVal > maxExamFound) maxExamFound = examVal;
          if (examVal > limit80 + 0.0001) {
            hasOver80 = true;
            over80Count++;
            if (!over80StudentName) over80StudentName = `${stu.khmerName || stu.id} (${stu.class || ''}: ${examVal})`;
          }
        }
        if (p20Val !== undefined) {
          hasAnyP20 = true;
          p20Count++;
        }
      }

      const shouldAdd20 = eligible && hasAnyExam && !hasOver80;
      return {
        eligible, isCore, nonCoreDisabled, maxScore, max20, limit80,
        hasAnyExam, hasAnyP20, hasOver80,
        maxExamFound, examCount, p20Count, over80Count,
        over80StudentName, shouldAdd20
      };
    },

    /**
     * Recalculate Final Total (`basePeriod`) from `__exam` and `__p20`
     * for one (basePeriod, gradeKey, subject).
     *
     * Rules enforced:
     * - If NO exam scores exist in `__exam` for this grade+subject, do NOT overwrite existing Total scores.
     * - Absent student (`examVal === undefined` or `examVal <= 0`): NEVER add 20%.
     * - If ANY student in gradeKey has `examVal > maxScore * 0.80`: NEVER add 20% (Total = examVal).
     * - Otherwise (eligible && !hasOver80 && examVal > 0): Total = min(maxScore, examVal + p20Val).
     */
    recalculateGradeSubject(basePeriod, gradeKey, sub) {
      const app = this.getApp();
      if (!app || !Array.isArray(app.students)) return { updated: 0, status: null };

      const base = this.getBasePeriod(basePeriod);
      const examPeriod = this.getExamPeriodKey(base);
      const p20Period = this.getP20PeriodKey(base);
      const status = this.evaluateGradeSubjectStatus(base, gradeKey, sub);

      if (!status.hasAnyExam) {
        return { updated: 0, status };
      }

      const gradeStudents = app.students.filter(s => app.studentMatchesGrade(s, gradeKey));
      let updated = 0;

      for (const stu of gradeStudents) {
        const examVal = this.readStudentScore(app, stu.id, examPeriod, sub);
        if (examVal === undefined) continue;

        let finalVal;
        if (examVal <= 0) {
          // Absent / zero exam score -> do NOT add 20%
          finalVal = 0;
        } else if (status.shouldAdd20) {
          const rawP20 = this.readStudentScore(app, stu.id, p20Period, sub);
          const p20Clamped = rawP20 !== undefined ? Math.max(0, Math.min(status.max20, rawP20)) : 0;
          finalVal = round2(Math.min(status.maxScore, examVal + p20Clamped));
        } else {
          // Either 20% disabled for this period OR at least 1 student in grade > 80%
          finalVal = round2(Math.min(status.maxScore, examVal));
        }

        app.setSubjectScore(stu.id, base, sub.fullKey, finalVal);
        if (sub.code) app.setSubjectScore(stu.id, base, sub.code, finalVal);
        updated++;
      }

      return { updated, status };
    },

    /**
     * Recalculate all subjects in a grade (or all grades) for a given basePeriod.
     */
    recalculatePeriod(basePeriod, targetGradeKey = 'ALL', options = {}) {
      const app = this.getApp();
      if (!app) return { updated: 0, subjectsProcessed: 0 };

      const base = this.getBasePeriod(basePeriod);
      if (!this.isBasePeriod(base)) return { updated: 0, subjectsProcessed: 0 };

      const gradeKeys = targetGradeKey && targetGradeKey !== 'ALL'
        ? [targetGradeKey]
        : Object.keys(GRADE_LABELS);

      let totalUpdated = 0;
      let subjectsProcessed = 0;
      const touchedStuIds = new Set();

      for (const gk of gradeKeys) {
        const subs = app.getMatrixSubjectsForGrade ? app.getMatrixSubjectsForGrade(gk) : [];
        const isG789 = ['grade_7', 'grade_8', 'grade_9'].includes(gk);
        for (const sub of subs) {
          // For G7-9 Khmer total (`kh`), recompute after essay & dict
          if (isG789 && (sub.fullKey === 'kh' || sub.code === 'K')) continue;
          const res = this.recalculateGradeSubject(base, gk, sub);
          if (res.updated > 0) {
            totalUpdated += res.updated;
            subjectsProcessed++;
          }
        }
        if (isG789) {
          const gradeStudents = app.students.filter(s => app.studentMatchesGrade(s, gk));
          const khSub = subs.find(s => s.fullKey === 'kh' || s.code === 'K');
          for (const stu of gradeStudents) {
            // If kh_essay / kh_dict were entered in __exam, autoCalcKhmerScore sums them into kh
            if (typeof app.autoCalcKhmerScore === 'function') {
              app.autoCalcKhmerScore(stu.id, this.getExamPeriodKey(base), gk);
              app.autoCalcKhmerScore(stu.id, this.getP20PeriodKey(base), gk);
              app.autoCalcKhmerScore(stu.id, base, gk);
            }
            touchedStuIds.add(stu.id);
          }
          // Also support direct `kh` __exam + __p20 if school entered combined Khmer score directly
          if (khSub) {
            const khExamRecHasDirect = gradeStudents.some(stu => {
              const eRec = (app.scores[stu.id] && app.scores[stu.id][this.getExamPeriodKey(base)]) || {};
              return eRec.kh !== undefined && eRec.kh_essay === undefined && eRec.kh_dict === undefined;
            });
            if (khExamRecHasDirect) {
              const khRes = this.recalculateGradeSubject(base, gk, khSub);
              totalUpdated += khRes.updated;
            }
          }
        } else {
          app.students.filter(s => app.studentMatchesGrade(s, gk)).forEach(stu => touchedStuIds.add(stu.id));
        }
      }

      if (totalUpdated > 0) {
        touchedStuIds.forEach(sid => {
          if (typeof app.syncExamScoresToGradeSheet === 'function') {
            app.syncExamScoresToGradeSheet(sid, base);
          }
        });
        if (!options.skipSave && typeof app.saveState === 'function') {
          app.saveState();
        }
      }

      return { updated: totalUpdated, subjectsProcessed };
    },

    /**
     * Helper: Copy existing scores from `basePeriod` -> `${basePeriod}__exam`
     * for students who do not yet have an `__exam` score (useful when migrating an already-entered month).
     */
    migrateExistingToExam(basePeriod, targetGradeKey = 'ALL') {
      const app = this.getApp();
      if (!app || !Array.isArray(app.students)) return 0;
      const base = this.getBasePeriod(basePeriod);
      const examPeriod = this.getExamPeriodKey(base);
      const gradeKeys = targetGradeKey && targetGradeKey !== 'ALL' ? [targetGradeKey] : Object.keys(GRADE_LABELS);
      let copied = 0;

      for (const gk of gradeKeys) {
        const subs = app.getMatrixSubjectsForGrade ? app.getMatrixSubjectsForGrade(gk) : [];
        const gradeStudents = app.students.filter(s => app.studentMatchesGrade(s, gk));
        for (const stu of gradeStudents) {
          for (const sub of subs) {
            const curTotal = this.readStudentScore(app, stu.id, base, sub);
            const curExam = this.readStudentScore(app, stu.id, examPeriod, sub);
            if (curTotal !== undefined && curExam === undefined) {
              app.setSubjectScore(stu.id, examPeriod, sub.fullKey, curTotal);
              if (sub.code) app.setSubjectScore(stu.id, examPeriod, sub.code, curTotal);
              copied++;
            }
          }
        }
      }

      if (copied > 0 && typeof app.saveState === 'function') {
        app.saveState();
      }
      return copied;
    },

    /**
     * Switch Desktop Subject Table Mode ('total' | 'exam' | 'p20')
     */
    setSubjectTableMode(mode) {
      if (!['total', 'exam', 'p20'].includes(mode)) mode = 'total';
      this.subjectTableMode = mode;
      document.querySelectorAll('.score20-mode-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
      });
      this.updateSubjectTableModeBanner();
      const app = this.getApp();
      if (app && typeof app.renderExamSubjectScoresTable === 'function') {
        app.renderExamSubjectScoresTable();
      }
    },

    updateSubjectTableModeBanner() {
      const banner = document.getElementById('score20SubjectModeBanner');
      if (!banner) return;
      const app = this.getApp();
      const gradeKey = (app && app.examScoreSubjectGradeSelect) ? app.examScoreSubjectGradeSelect.value : 'grade_7';
      const periodKey = app && typeof app.getActiveScoringPeriod === 'function'
        ? app.getActiveScoringPeriod(gradeKey)
        : 'm12';
      const base = this.getBasePeriod(periodKey);
      const eligible = this.isPeriodEligible(base);
      const pLabel = PERIOD_LABELS[base] || base;

      if (this.subjectTableMode === 'p20') {
        banner.style.display = 'flex';
        banner.style.background = '#fefce8';
        banner.style.borderColor = '#fde047';
        banner.style.color = '#854d0e';
        banner.innerHTML = eligible
          ? `<i class="ri-percent-line"></i> <span>កំពុងបញ្ចូល <strong>ពិន្ទុ ២០% (${escHtml(pLabel)})</strong> — ពិន្ទុពេញស្វ័យប្រវត្តិ = 20% នៃមុខវិជ្ជានីមួយៗ។ ពេលចុច «រក្សាទុក» ប្រព័ន្ធនឹងបូកជាមួយពិន្ទុប្រឡងដោយស្វ័យប្រវត្តិ។</span>`
          : `<i class="ri-alert-line"></i> <span>ចំណាំ៖ ប្រព័ន្ធពិន្ទុ ២០% ត្រូវបាន <strong>បិទ</strong> សម្រាប់ <strong>${escHtml(pLabel)}</strong>។ Admin អាចបើកក្នុងប៊ូតុង «ពិន្ទុ ២០% &amp; របាយការណ៍»។</span>`;
      } else if (this.subjectTableMode === 'exam') {
        banner.style.display = 'flex';
        banner.style.background = '#eff6ff';
        banner.style.borderColor = '#93c5fd';
        banner.style.color = '#1e40af';
        banner.innerHTML = `<i class="ri-file-edit-line"></i> <span>កំពុងបញ្ចូល <strong>ពិន្ទុប្រឡង (${escHtml(pLabel)})</strong> — បើសិស្សណាម្នាក់ក្នុងកម្រិតថ្នាក់មានពិន្ទុ &gt; 80% ប្រព័ន្ធនឹង <strong>មិនបូក ២០%</strong> សម្រាប់មុខវិជ្ជានោះទេ (សិស្សអវត្តមាន/0 មិនបូក ២០% ទេ)។</span>`;
      } else {
        if (eligible) {
          banner.style.display = 'flex';
          banner.style.background = '#f0fdf4';
          banner.style.borderColor = '#86efac';
          banner.style.color = '#166534';
          banner.innerHTML = `<i class="ri-checkbox-circle-line"></i> <span>កំពុងបង្ហាញ <strong>ពិន្ទុសរុប (${escHtml(pLabel)})</strong> — ប្រើសម្រាប់ចំណាត់ថ្នាក់ និងរបាយការណ៍ទាំងអស់។ ប្តូរទៅ «ពិន្ទុ ២០%» ឬ «ពិន្ទុប្រឡង» ខាងលើដើម្បីបញ្ចូលបំបែក។</span>`;
        } else {
          banner.style.display = 'none';
        }
      }
    },

    /**
     * Inject Mode Switcher Bar into Desktop Subject Score View & Create Manager/Report Modal
     */
    initUI() {
      this.injectSubjectModeBar();
      this.injectManagerModal();
    },

    injectSubjectModeBar() {
      const subView = document.getElementById('scoreSubViewSubject');
      if (!subView || document.getElementById('score20SubjectModeBar')) return;
      const tableWrap = subView.querySelector('.data-table-container');
      if (!tableWrap) return;

      const bar = document.createElement('div');
      bar.id = 'score20SubjectModeBar';
      bar.style.cssText = 'display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem; margin-bottom:0.65rem; padding:0.55rem 0.75rem; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px;';
      bar.innerHTML = `
        <span style="font-weight:700; font-size:0.86rem; color:#334155; margin-right:0.25rem;">
          <i class="ri-stack-line"></i> ប្រភេទតារាងពិន្ទុ៖
        </span>
        <button type="button" class="score20-mode-btn active" data-mode="total"
          style="padding:0.35rem 0.75rem; border-radius:6px; border:1.5px solid #cbd5e1; background:#fff; font-weight:700; font-size:0.84rem; cursor:pointer; font-family:inherit;">
          📘 ពិន្ទុសរុប (Total)
        </button>
        <button type="button" class="score20-mode-btn" data-mode="exam"
          style="padding:0.35rem 0.75rem; border-radius:6px; border:1.5px solid #cbd5e1; background:#fff; font-weight:700; font-size:0.84rem; cursor:pointer; font-family:inherit;">
          📝 ពិន្ទុប្រឡង (Exam)
        </button>
        <button type="button" class="score20-mode-btn" data-mode="p20"
          style="padding:0.35rem 0.75rem; border-radius:6px; border:1.5px solid #cbd5e1; background:#fff; font-weight:700; font-size:0.84rem; cursor:pointer; font-family:inherit;">
          💯 ពិន្ទុ ២០% (20%)
        </button>
        <button type="button" id="btnRecalc20Quick"
          style="margin-left:auto; padding:0.35rem 0.75rem; border-radius:6px; border:1.5px solid #16a34a; background:#f0fdf4; color:#15803d; font-weight:700; font-size:0.82rem; cursor:pointer; font-family:inherit;"
          title="គណនាពិន្ទុសរុប = ពិន្ទុប្រឡង + ២០% (ពិនិត្យលក្ខខណ្ឌ ៨០% តាមកម្រិតថ្នាក់)">
          <i class="ri-refresh-line"></i> គណនាពិន្ទុសរុបឡើងវិញ
        </button>
      `;

      const banner = document.createElement('div');
      banner.id = 'score20SubjectModeBanner';
      banner.style.cssText = 'display:none; align-items:center; gap:0.5rem; margin-bottom:0.65rem; padding:0.55rem 0.85rem; border-radius:8px; border:1px solid #86efac; font-size:0.85rem; font-weight:600;';

      const style = document.createElement('style');
      style.textContent = `
        .score20-mode-btn.active[data-mode="total"] { background:#1d4ed8 !important; color:#fff !important; border-color:#1d4ed8 !important; }
        .score20-mode-btn.active[data-mode="exam"]  { background:#0284c7 !important; color:#fff !important; border-color:#0284c7 !important; }
        .score20-mode-btn.active[data-mode="p20"]   { background:#ca8a04 !important; color:#fff !important; border-color:#ca8a04 !important; }
        .score20-modal-backdrop { position:fixed; inset:0; background:rgba(15,23,42,0.55); z-index:9990; display:none; align-items:center; justify-content:center; padding:1rem; }
        .score20-modal-backdrop.open { display:flex; }
        .score20-modal-card { background:#fff; border-radius:14px; width:100%; max-width:1080px; max-height:92vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 20px 50px rgba(0,0,0,0.28); }
        .score20-tab-btn { padding:0.5rem 0.95rem; border:none; border-bottom:3px solid transparent; background:none; font-weight:700; font-size:0.88rem; color:#64748b; cursor:pointer; font-family:inherit; }
        .score20-tab-btn.active { color:#1d4ed8; border-bottom-color:#1d4ed8; }
        .score20-switch-row { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:0.8rem 1rem; border:1px solid #e2e8f0; border-radius:10px; background:#f8fafc; margin-bottom:0.65rem; }
        .score20-report-table { width:100%; border-collapse:collapse; font-size:0.82rem; }
        .score20-report-table th, .score20-report-table td { border:1px solid #cbd5e1; padding:0.35rem 0.45rem; text-align:center; }
        .score20-report-table th { background:#1e3a8a; color:#fff; font-weight:700; position:sticky; top:0; z-index:2; }
        .score20-report-table td.left { text-align:left; }
        .score20-badge-ok { display:inline-block; padding:2px 7px; border-radius:999px; background:#dcfce7; color:#166534; font-weight:700; font-size:0.75rem; }
        .score20-badge-lock { display:inline-block; padding:2px 7px; border-radius:999px; background:#fee2e2; color:#991b1b; font-weight:700; font-size:0.75rem; }
        .score20-badge-muted { display:inline-block; padding:2px 7px; border-radius:999px; background:#f1f5f9; color:#64748b; font-weight:700; font-size:0.75rem; }
      `;
      document.head.appendChild(style);

      tableWrap.parentNode.insertBefore(bar, tableWrap);
      tableWrap.parentNode.insertBefore(banner, tableWrap);

      bar.querySelectorAll('.score20-mode-btn').forEach(btn => {
        btn.addEventListener('click', () => this.setSubjectTableMode(btn.dataset.mode));
      });

      const recalcBtn = document.getElementById('btnRecalc20Quick');
      if (recalcBtn) {
        recalcBtn.addEventListener('click', () => {
          const app = this.getApp();
          if (!app) return;
          const gk = app.examScoreSubjectGradeSelect ? app.examScoreSubjectGradeSelect.value : 'grade_7';
          const pk = app.getActiveScoringPeriod ? app.getActiveScoringPeriod(gk) : 'm12';
          const res = this.recalculatePeriod(pk, gk);
          app.renderExamSubjectScoresTable();
          app.showToast(`🔄 គណនាពិន្ទុសរុបឡើងវិញរួចរាល់ (${res.updated} ខ្ទង់)!`, 'success');
        });
      }

      this.updateSubjectTableModeBanner();
    },

    injectManagerModal() {
      if (document.getElementById('score20ManagerModal')) return;
      const modal = document.createElement('div');
      modal.id = 'score20ManagerModal';
      modal.className = 'score20-modal-backdrop';
      modal.innerHTML = `
        <div class="score20-modal-card">
          <div style="display:flex; align-items:center; justify-content:space-between; padding:0.9rem 1.25rem; background:linear-gradient(135deg,#1e3a8a,#2563eb); color:#fff;">
            <h3 style="margin:0; font-size:1.05rem; display:flex; align-items:center; gap:0.5rem;">
              <i class="ri-percent-line"></i> គ្រប់គ្រងពិន្ទុ ២០% ពិន្ទុប្រឡង (៨០%) &amp; របាយការណ៍ប្រចាំខែ
            </h3>
            <button type="button" id="btnCloseScore20Modal" style="background:none; border:none; color:#fff; font-size:1.45rem; cursor:pointer;">&times;</button>
          </div>

          <div style="display:flex; gap:0.25rem; padding:0 1rem; border-bottom:1px solid #e2e8f0; background:#f8fafc;">
            <button type="button" class="score20-tab-btn active" data-s20tab="report">📊 របាយការណ៍ពិន្ទុ ២០% ប្រចាំខែ</button>
            <button type="button" class="score20-tab-btn" data-s20tab="audit">🔍 ត្រួតពិនិត្យ ៨០% តាមកម្រិតថ្នាក់</button>
            <button type="button" class="score20-tab-btn" data-s20tab="settings">⚙️ កំណត់ប្រព័ន្ធ (Admin)</button>
          </div>

          <div style="padding:1rem 1.25rem; overflow-y:auto; flex:1;">
            <!-- TAB 1: Monthly 20% Report -->
            <div id="score20TabReport">
              <div style="display:flex; flex-wrap:wrap; gap:0.6rem; align-items:flex-end; margin-bottom:0.85rem; padding:0.7rem; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px;">
                <div>
                  <label style="display:block; font-size:0.78rem; font-weight:700; color:#475569; margin-bottom:2px;">ខែ / សម័យប្រឡង</label>
                  <select id="s20ReportPeriod" class="exam-input-orange" style="min-width:145px;">
                    ${Object.entries(PERIOD_LABELS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block; font-size:0.78rem; font-weight:700; color:#475569; margin-bottom:2px;">កម្រិតថ្នាក់</label>
                  <select id="s20ReportGrade" class="exam-input-orange" style="min-width:155px;">
                    ${Object.entries(GRADE_LABELS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block; font-size:0.78rem; font-weight:700; color:#475569; margin-bottom:2px;">ថ្នាក់</label>
                  <select id="s20ReportClass" class="exam-input-orange" style="min-width:115px;">
                    <option value="ALL">-- គ្រប់ថ្នាក់ --</option>
                  </select>
                </div>
                <div>
                  <label style="display:block; font-size:0.78rem; font-weight:700; color:#475569; margin-bottom:2px;">ទម្រង់បង្ហាញ</label>
                  <select id="s20ReportViewMode" class="exam-input-orange" style="min-width:170px;">
                    <option value="p20_only">💯 ពិន្ទុ ២០% សុទ្ធ</option>
                    <option value="compare">📋 ប្រៀបធៀប (ប្រឡង + ២០% = សរុប)</option>
                  </select>
                </div>
                <div style="margin-left:auto; display:flex; gap:0.45rem;">
                  <button type="button" id="btnS20PrintReport" class="btn btn-outline" style="padding:0.45rem 0.85rem; border-color:#0284c7; color:#0369a1; font-weight:700; border-radius:7px;">
                    <i class="ri-printer-line"></i> បោះពុម្ព
                  </button>
                  <button type="button" id="btnS20ExportExcel" class="btn btn-primary" style="padding:0.45rem 0.85rem; background:#15803d; border:none; color:#fff; font-weight:700; border-radius:7px;">
                    <i class="ri-file-excel-2-line"></i> ទាញយក Excel
                  </button>
                </div>
              </div>
              <div id="s20ReportSummary" style="margin-bottom:0.6rem; font-size:0.84rem; color:#334155;"></div>
              <div id="s20ReportTableWrap" style="max-height:52vh; overflow:auto; border:1px solid #cbd5e1; border-radius:8px;"></div>
            </div>

            <!-- TAB 2: 80% Threshold Audit -->
            <div id="score20TabAudit" style="display:none;">
              <div style="display:flex; flex-wrap:wrap; gap:0.65rem; align-items:center; margin-bottom:0.85rem;">
                <select id="s20AuditPeriod" class="exam-input-orange">
                  ${Object.entries(PERIOD_LABELS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
                </select>
                <select id="s20AuditGrade" class="exam-input-orange">
                  ${Object.entries(GRADE_LABELS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
                </select>
                <button type="button" id="btnS20AuditRecalc" class="btn btn-primary" style="background:#16a34a; border:none; color:#fff; padding:0.45rem 0.9rem; border-radius:7px; font-weight:700;">
                  <i class="ri-refresh-line"></i> គណនាពិន្ទុសរុបឡើងវិញ
                </button>
              </div>
              <div id="s20AuditBody"></div>
            </div>

            <!-- TAB 3: Admin Settings -->
            <div id="score20TabSettings" style="display:none;">
              <div class="score20-switch-row">
                <div>
                  <div style="font-weight:700; color:#1e293b;">បើកដំណើរការប្រព័ន្ធពិន្ទុ ២០% + ពិន្ទុប្រឡង (៨០%)</div>
                  <div style="font-size:0.8rem; color:#64748b;">អនុវត្តសម្រាប់ខែប្រចាំខែ (មករា–ធ្នូ) ទាំងលើ Desktop និងទូរស័ព្ទ។ សិស្សអវត្តមាន (0 ឬទទេ) មិនបូក ២០% ទេ។</div>
                </div>
                <input type="checkbox" id="chkS20MasterEnabled" style="width:20px; height:20px; accent-color:#16a34a; cursor:pointer;" />
              </div>

              <div class="score20-switch-row">
                <div>
                  <div style="font-weight:700; color:#1e293b;">ប្រឡងឆមាសទី១ (sem1_exam) — ត្រូវការពិន្ទុ ២០% ដែរឬទេ?</div>
                  <div style="font-size:0.8rem; color:#64748b;">បិទ = ប្រឡងឆមាសទី១ ប្រើពិន្ទុប្រឡង ១០០% សុទ្ធ • បើក = បូកពិន្ទុ ២០% ឆមាសទី១ (តាមលក្ខខណ្ឌ ៨០%)</div>
                </div>
                <input type="checkbox" id="chkS20Sem1Enabled" style="width:20px; height:20px; accent-color:#2563eb; cursor:pointer;" />
              </div>

              <div class="score20-switch-row">
                <div>
                  <div style="font-weight:700; color:#1e293b;">ប្រឡងឆមាសទី២ (sem2_exam) — ត្រូវការពិន្ទុ ២០% ដែរឬទេ?</div>
                  <div style="font-size:0.8rem; color:#64748b;">បិទ = ប្រឡងឆមាសទី២ ប្រើពិន្ទុប្រឡង ១០០% សុទ្ធ • បើក = បូកពិន្ទុ ២០% ឆមាសទី២ (តាមលក្ខខណ្ឌ ៨០%)</div>
                </div>
                <input type="checkbox" id="chkS20Sem2Enabled" style="width:20px; height:20px; accent-color:#2563eb; cursor:pointer;" />
              </div>

              <div class="score20-switch-row">
                <div>
                  <div style="font-weight:700; color:#1e293b;">មុខវិជ្ជាក្រៅពីមុខវិជ្ជាគោល (ICT, គេហវិទ្យា, អប់រំកាយ, បំណិនជីវិត...) — ត្រូវការពិន្ទុ ២០% ដែរឬទេ?</div>
                  <div style="font-size:0.8rem; color:#64748b;">បិទ = មុខវិជ្ជាក្រៅគោលប្រើពិន្ទុ ១០០% សុទ្ធ (មិនបូក ២០% និងមិនបង្ហាញផ្ទាំង ២០% លើទូរស័ព្ទ) • បើក = ប្រើពិន្ទុ ២០% + ប្រឡង (៨០%)</div>
                </div>
                <input type="checkbox" id="chkS20NonCoreEnabled" style="width:20px; height:20px; accent-color:#ca8a04; cursor:pointer;" />
              </div>

              <div style="padding:0.9rem 1rem; border:1px solid #fed7aa; background:#fff7ed; border-radius:10px; margin-top:0.85rem;">
                <div style="font-weight:700; color:#9a3412; margin-bottom:0.35rem;">
                  <i class="ri-tools-line"></i> ឧបករណ៍ជំនួយ (សម្រាប់ខែដែលបានបញ្ចូលពិន្ទុប្រឡងរួចហើយ)
                </div>
                <div style="font-size:0.8rem; color:#7c2d12; margin-bottom:0.65rem;">
                  ប្រសិនបើខែណាមួយបានបញ្ចូលពិន្ទុប្រឡងរួចក្នុងប្រព័ន្ធចាស់ (មុនបើកប្រព័ន្ធ ២០%) សូមចុចប៊ូតុងខាងក្រោមដើម្បីចម្លងពិន្ទុដើមនោះទុកជា <strong>ពិន្ទុប្រឡង (__exam)</strong> រួចទើបបូក ២០%។
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center;">
                  <select id="s20MigratePeriod" class="exam-input-orange">
                    ${Object.entries(PERIOD_LABELS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
                  </select>
                  <button type="button" id="btnS20MigrateExam" class="btn btn-outline" style="border-color:#ea580c; color:#c2410c; font-weight:700; padding:0.42rem 0.85rem; border-radius:7px;">
                    <i class="ri-file-copy-line"></i> ផ្ទេរពិន្ទុដើម &rarr; ពិន្ទុប្រឡង (__exam)
                  </button>
                  <button type="button" id="btnS20RecalcAllGrades" class="btn btn-primary" style="background:#15803d; border:none; color:#fff; font-weight:700; padding:0.42rem 0.85rem; border-radius:7px;">
                    <i class="ri-calculator-line"></i> គណនាពិន្ទុសរុបគ្រប់កម្រិតថ្នាក់
                  </button>
                </div>
              </div>

              <div style="display:flex; justify-content:flex-end; margin-top:1rem;">
                <button type="button" id="btnSaveS20Settings" class="btn btn-primary" style="background:#1d4ed8; border:none; color:#fff; font-weight:700; padding:0.55rem 1.25rem; border-radius:8px;">
                  <i class="ri-save-line"></i> រក្សាទុកការកំណត់
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById('btnCloseScore20Modal').addEventListener('click', () => this.closeModal());
      modal.addEventListener('click', (e) => { if (e.target === modal) this.closeModal(); });

      modal.querySelectorAll('.score20-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => this.switchModalTab(btn.dataset.s20tab));
      });

      document.getElementById('s20ReportPeriod').addEventListener('change', () => this.renderMonthlyReport());
      document.getElementById('s20ReportGrade').addEventListener('change', () => {
        this.populateReportClasses();
        this.renderMonthlyReport();
      });
      document.getElementById('s20ReportClass').addEventListener('change', () => this.renderMonthlyReport());
      document.getElementById('s20ReportViewMode').addEventListener('change', () => this.renderMonthlyReport());
      document.getElementById('btnS20PrintReport').addEventListener('click', () => this.printMonthlyReport());
      document.getElementById('btnS20ExportExcel').addEventListener('click', () => this.exportMonthlyReportExcel());

      document.getElementById('s20AuditPeriod').addEventListener('change', () => this.renderAuditTab());
      document.getElementById('s20AuditGrade').addEventListener('change', () => this.renderAuditTab());
      document.getElementById('btnS20AuditRecalc').addEventListener('click', () => {
        const pk = document.getElementById('s20AuditPeriod').value;
        const gk = document.getElementById('s20AuditGrade').value;
        const res = this.recalculatePeriod(pk, gk);
        const app = this.getApp();
        if (app) {
          app.renderExamSubjectScoresTable();
          app.showToast(`🔄 គណនាពិន្ទុសរុបឡើងវិញជោគជ័យ (${res.updated} ខ្ទង់)!`, 'success');
        }
        this.renderAuditTab();
      });

      document.getElementById('btnSaveS20Settings').addEventListener('click', () => {
        const next = this.saveConfig({
          enabled: document.getElementById('chkS20MasterEnabled').checked,
          sem1Enabled: document.getElementById('chkS20Sem1Enabled').checked,
          sem2Enabled: document.getElementById('chkS20Sem2Enabled').checked,
          nonCoreEnabled: document.getElementById('chkS20NonCoreEnabled').checked
        });
        if (window.SMSScoreLockSchedule && typeof window.SMSScoreLockSchedule.setNonCoreScore20Enabled === 'function') {
          window.SMSScoreLockSchedule.setNonCoreScore20Enabled(next.nonCoreEnabled, { silent: true, skipScore20Sync: true });
        }
        const app = this.getApp();
        if (app) {
          if (typeof app.renderExamSubjectScoresTable === 'function') app.renderExamSubjectScoresTable();
          app.showToast('✅ បានរក្សាទុកការកំណត់ប្រព័ន្ធពិន្ទុ ២០% រួចរាល់! (Sync ទៅទូរស័ព្ទភ្លាមៗ)', 'success');
        }
        this.renderAuditTab();
        this.renderMonthlyReport();
        return next;
      });

      document.getElementById('btnS20MigrateExam').addEventListener('click', () => {
        const pk = document.getElementById('s20MigratePeriod').value;
        const pLabel = PERIOD_LABELS[pk] || pk;
        if (!confirm(`តើអ្នកចង់ចម្លងពិន្ទុដែលមានស្រាប់ក្នុង «${pLabel}» ទៅទុកជាពិន្ទុប្រឡង (__exam) មែនទេ?\n(នឹងមិនលុបពិន្ទុ __exam ដែលមានស្រាប់ទេ)`)) return;
        const count = this.migrateExistingToExam(pk, 'ALL');
        const app = this.getApp();
        if (app) app.showToast(`📥 បានផ្ទេរពិន្ទុប្រឡងចំនួន ${count} ខ្ទង់ សម្រាប់ ${pLabel}!`, 'success');
        this.renderAuditTab();
        this.renderMonthlyReport();
      });

      document.getElementById('btnS20RecalcAllGrades').addEventListener('click', () => {
        const pk = document.getElementById('s20MigratePeriod').value;
        const res = this.recalculatePeriod(pk, 'ALL');
        const app = this.getApp();
        if (app) {
          app.renderExamSubjectScoresTable();
          app.showToast(`🔄 គណនាពិន្ទុសរុបគ្រប់កម្រិតថ្នាក់រួចរាល់ (${res.updated} ខ្ទង់)!`, 'success');
        }
        this.renderAuditTab();
        this.renderMonthlyReport();
      });
    },

    openModal(defaultTab = 'report') {
      this.initUI();
      const app = this.getApp();
      const curGrade = (app && app.examScoreSubjectGradeSelect) ? app.examScoreSubjectGradeSelect.value : 'grade_7';
      const rawPeriod = (app && app.getActiveScoringPeriod) ? app.getActiveScoringPeriod(curGrade) : 'm12';
      const curPeriod = PERIOD_LABELS[this.getBasePeriod(rawPeriod)] ? this.getBasePeriod(rawPeriod) : 'm12';

      ['s20ReportPeriod', 's20AuditPeriod', 's20MigratePeriod'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = curPeriod;
      });
      ['s20ReportGrade', 's20AuditGrade'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = curGrade;
      });

      const cfg = this.getConfig();
      const chkMaster = document.getElementById('chkS20MasterEnabled');
      const chkSem1 = document.getElementById('chkS20Sem1Enabled');
      const chkSem2 = document.getElementById('chkS20Sem2Enabled');
      const chkNonCore = document.getElementById('chkS20NonCoreEnabled');
      if (chkMaster) chkMaster.checked = Boolean(cfg.enabled);
      if (chkSem1) chkSem1.checked = Boolean(cfg.sem1Enabled);
      if (chkSem2) chkSem2.checked = Boolean(cfg.sem2Enabled);
      if (chkNonCore) chkNonCore.checked = Boolean(cfg.nonCoreEnabled);

      this.populateReportClasses();
      this.switchModalTab(defaultTab);
      document.getElementById('score20ManagerModal').classList.add('open');
    },

    closeModal() {
      const m = document.getElementById('score20ManagerModal');
      if (m) m.classList.remove('open');
    },

    switchModalTab(tabName) {
      document.querySelectorAll('.score20-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.s20tab === tabName);
      });
      document.getElementById('score20TabReport').style.display = tabName === 'report' ? 'block' : 'none';
      document.getElementById('score20TabAudit').style.display = tabName === 'audit' ? 'block' : 'none';
      document.getElementById('score20TabSettings').style.display = tabName === 'settings' ? 'block' : 'none';

      if (tabName === 'report') this.renderMonthlyReport();
      if (tabName === 'audit') this.renderAuditTab();
    },

    populateReportClasses() {
      const app = this.getApp();
      const clsSel = document.getElementById('s20ReportClass');
      if (!app || !clsSel) return;
      const gk = document.getElementById('s20ReportGrade').value;
      const gradeStudents = (app.students || []).filter(s => app.studentMatchesGrade(s, gk));
      const classes = [...new Set(gradeStudents.map(s => s.class))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'km', { numeric: true }));
      const cur = clsSel.value;
      clsSel.innerHTML = '<option value="ALL">-- គ្រប់ថ្នាក់ --</option>' +
        classes.map(c => `<option value="${escHtml(c)}" ${c === cur ? 'selected' : ''}>ថ្នាក់ ${escHtml(c)}</option>`).join('');
    },

    renderAuditTab() {
      const app = this.getApp();
      const body = document.getElementById('s20AuditBody');
      if (!app || !body) return;

      const pk = document.getElementById('s20AuditPeriod').value;
      const gk = document.getElementById('s20AuditGrade').value;
      const subs = app.getMatrixSubjectsForGrade ? app.getMatrixSubjectsForGrade(gk) : [];
      const eligible = this.isPeriodEligible(pk);

      let html = `
        <div style="margin-bottom:0.7rem; padding:0.6rem 0.85rem; border-radius:8px; background:${eligible ? '#f0fdf4' : '#fef2f2'}; border:1px solid ${eligible ? '#86efac' : '#fecaca'}; font-size:0.84rem; font-weight:700; color:${eligible ? '#166534' : '#991b1b'};">
          ${eligible
            ? `✅ ប្រព័ន្ធពិន្ទុ ២០% កំពុងបើកសម្រាប់ ${escHtml(PERIOD_LABELS[pk] || pk)} (${escHtml(GRADE_LABELS[gk] || gk)})`
            : `🔒 ប្រព័ន្ធពិន្ទុ ២០% ត្រូវបានបិទសម្រាប់ ${escHtml(PERIOD_LABELS[pk] || pk)}`}
        </div>
        <table class="score20-report-table">
          <thead>
            <tr>
              <th>មុខវិជ្ជា</th>
              <th>ពិន្ទុពេញ</th>
              <th>២០% ពេញ</th>
              <th>កម្រិត ៨០%</th>
              <th>ពិន្ទុប្រឡងខ្ពស់បំផុតក្នុងកម្រិតថ្នាក់</th>
              <th>មានពិន្ទុ ២០%</th>
              <th>មានពិន្ទុប្រឡង</th>
              <th>លទ្ធផលត្រួតពិនិត្យ</th>
            </tr>
          </thead>
          <tbody>
      `;

      subs.forEach(sub => {
        const st = this.evaluateGradeSubjectStatus(pk, gk, sub);
        let badge = '<span class="score20-badge-muted">មិនទាន់មានពិន្ទុប្រឡង</span>';
        if (st.nonCoreDisabled) {
          badge = '<span class="score20-badge-muted">🔒 បិទ ២០% (ក្រៅគោល)</span>';
        } else if (!eligible) {
          badge = '<span class="score20-badge-muted">បានបិទ ២០%</span>';
        } else if (st.hasAnyExam && st.hasOver80) {
          badge = `<span class="score20-badge-lock" title="សិស្សលើស ៨០%: ${escHtml(st.over80StudentName)}">🔒 លើស ៨០% (${st.over80Count} នាក់) — មិនបូក ២០%</span>`;
        } else if (st.hasAnyExam) {
          badge = '<span class="score20-badge-ok">✅ ប្រឡង + ២០%</span>';
        }
        const nonCoreTag = st.isCore ? '' : ' <span style="font-size:0.7rem; color:#64748b; font-weight:600;">(ក្រៅគោល)</span>';
        html += `
          <tr>
            <td class="left" style="font-weight:700;">${escHtml(sub.name)}${nonCoreTag}</td>
            <td>${st.maxScore}</td>
            <td style="font-weight:700; color:#a16207;">${st.max20}</td>
            <td style="font-weight:700; color:#1d4ed8;">${st.limit80}</td>
            <td style="font-weight:700; color:${st.hasOver80 ? '#dc2626' : '#0f172a'};">${st.maxExamFound !== null ? st.maxExamFound : '-'}</td>
            <td>${st.p20Count} នាក់</td>
            <td>${st.examCount} នាក់</td>
            <td>${badge}</td>
          </tr>
        `;
      });

      html += '</tbody></table>';
      body.innerHTML = html;
    },

    buildMonthlyReportData() {
      const app = this.getApp();
      const pk = document.getElementById('s20ReportPeriod').value;
      const gk = document.getElementById('s20ReportGrade').value;
      const cls = document.getElementById('s20ReportClass').value;
      const viewMode = document.getElementById('s20ReportViewMode').value;

      const subs = app && app.getMatrixSubjectsForGrade ? app.getMatrixSubjectsForGrade(gk) : [];
      const students = (app && Array.isArray(app.students) ? app.students : []).filter(s => {
        return app.studentMatchesGrade(s, gk) && (cls === 'ALL' || s.class === cls);
      });

      const p20Key = this.getP20PeriodKey(pk);
      const examKey = this.getExamPeriodKey(pk);
      const statusMap = {};
      subs.forEach(sub => {
        statusMap[sub.fullKey] = this.evaluateGradeSubjectStatus(pk, gk, sub);
      });

      return { pk, gk, cls, viewMode, subs, students, p20Key, examKey, statusMap };
    },

    renderMonthlyReport() {
      const app = this.getApp();
      const wrap = document.getElementById('s20ReportTableWrap');
      const sumEl = document.getElementById('s20ReportSummary');
      if (!app || !wrap) return;

      const { pk, gk, cls, viewMode, subs, students, p20Key, examKey, statusMap } = this.buildMonthlyReportData();
      const pLabel = PERIOD_LABELS[pk] || pk;
      const gLabel = GRADE_LABELS[gk] || gk;

      if (sumEl) {
        const eligible = this.isPeriodEligible(pk);
        sumEl.innerHTML = `
          <strong>${escHtml(pLabel)}</strong> • ${escHtml(gLabel)} ${cls !== 'ALL' ? `• ថ្នាក់ ${escHtml(cls)}` : '(គ្រប់ថ្នាក់)'} • សិស្សសរុប៖ <strong>${students.length} នាក់</strong>
          ${eligible ? '<span class="score20-badge-ok" style="margin-left:6px;">បើក ២០%</span>' : '<span class="score20-badge-muted" style="margin-left:6px;">បិទ ២០%</span>'}
        `;
      }

      if (!students.length) {
        wrap.innerHTML = '<div style="padding:2rem; text-align:center; color:#64748b;">មិនមានទិន្នន័យសិស្សសម្រាប់លក្ខខណ្ឌនេះទេ។</div>';
        return;
      }

      let html = '<table class="score20-report-table"><thead><tr>';
      html += '<th style="width:42px;">ល.រ</th><th style="min-width:155px;">គោត្តនាម-នាម</th><th style="width:45px;">ភេទ</th><th style="width:55px;">ថ្នាក់</th>';
      subs.forEach(sub => {
        const st = statusMap[sub.fullKey];
        const subNote = st.nonCoreDisabled
          ? `🔒បិទ ២០%`
          : (viewMode === 'p20_only'
            ? `(${st.max20})`
            : (st.hasOver80 ? `🔒100%` : `80%+20%`));
        html += `<th style="min-width:${viewMode === 'compare' ? '92px' : '60px'};">${escHtml(sub.name)}<br><span style="font-size:0.7rem; font-weight:normal; opacity:0.9;">${subNote}</span></th>`;
      });
      html += `<th style="min-width:72px;">សរុប ${viewMode === 'p20_only' ? '២០%' : ''}</th></tr></thead><tbody>`;

      students.forEach((stu, idx) => {
        let rowSum = 0;
        html += `<tr>
          <td>${idx + 1}</td>
          <td class="left" style="font-weight:600;">${escHtml(stu.khmerName || stu.id)}</td>
          <td>${escHtml(stu.gender || '')}</td>
          <td>${escHtml(stu.class || '')}</td>`;

        subs.forEach(sub => {
          const p20Val = this.readStudentScore(app, stu.id, p20Key, sub);
          if (viewMode === 'p20_only') {
            if (p20Val !== undefined) rowSum += p20Val;
            html += `<td style="font-weight:${p20Val !== undefined ? '700' : '400'}; color:${p20Val !== undefined ? '#854d0e' : '#94a3b8'};">${p20Val !== undefined ? p20Val : '-'}</td>`;
          } else {
            const examVal = this.readStudentScore(app, stu.id, examKey, sub);
            const totVal = this.readStudentScore(app, stu.id, pk, sub);
            if (totVal !== undefined) rowSum += totVal;
            const eTxt = examVal !== undefined ? examVal : '-';
            const pTxt = p20Val !== undefined ? p20Val : '-';
            const tTxt = totVal !== undefined ? totVal : '-';
            html += `<td style="font-size:0.75rem;">
              <span style="color:#0369a1;">${eTxt}</span>+<span style="color:#a16207;">${pTxt}</span>=<strong>${tTxt}</strong>
            </td>`;
          }
        });

        html += `<td style="font-weight:800; color:#1e3a8a;">${round2(rowSum)}</td></tr>`;
      });

      html += '</tbody></table>';
      wrap.innerHTML = html;
    },

    printMonthlyReport() {
      const wrap = document.getElementById('s20ReportTableWrap');
      if (!wrap) return;
      const { pk, gk, cls, viewMode } = this.buildMonthlyReportData();
      const pLabel = PERIOD_LABELS[pk] || pk;
      const gLabel = GRADE_LABELS[gk] || gk;
      const title = viewMode === 'p20_only'
        ? `របាយការណ៍ពិន្ទុ ២០% ប្រចាំ${pLabel}`
        : `របាយការណ៍ផ្ទៀងផ្ទាត់ពិន្ទុប្រឡង + ២០% = ពិន្ទុសរុប (${pLabel})`;

      const win = window.open('', '_blank', 'width=1100,height=780');
      if (!win) return;
      win.document.write(`<!DOCTYPE html><html lang="km"><head><meta charset="utf-8"><title>${escHtml(title)}</title>
        <style>
          @page { size: A4 landscape; margin: 10mm; }
          body { font-family: 'Khmer OS Siemreap', 'Battambang', Arial, sans-serif; color: #0f172a; margin: 0; }
          h2 { text-align:center; margin: 0 0 4px; font-size: 15pt; }
          .sub { text-align:center; margin-bottom: 10px; font-size: 10.5pt; color: #334155; }
          table { width:100%; border-collapse:collapse; font-size: 9pt; }
          th, td { border: 1px solid #334155; padding: 4px 5px; text-align:center; }
          th { background: #e2e8f0 !important; color: #0f172a !important; font-weight:700; }
          td.left { text-align:left; }
        </style>
      </head><body>
        <h2>${escHtml(title)}</h2>
        <div class="sub">${escHtml(gLabel)} ${cls !== 'ALL' ? `— ថ្នាក់ ${escHtml(cls)}` : '— គ្រប់ថ្នាក់'}</div>
        ${wrap.innerHTML}
        <script>window.onload = function(){ window.print(); };</script>
      </body></html>`);
      win.document.close();
    },

    async exportMonthlyReportExcel() {
      const app = this.getApp();
      if (!app) return;
      if (typeof ExcelJS === 'undefined') {
        app.showToast('មិនរកឃើញបណ្ណាល័យ ExcelJS ទេ!', 'error');
        return;
      }

      const { pk, gk, cls, viewMode, subs, students, p20Key, examKey, statusMap } = this.buildMonthlyReportData();
      const pLabel = PERIOD_LABELS[pk] || pk;
      const gLabel = GRADE_LABELS[gk] || gk;

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet(`P20_${pk}`);

      const headers = ['ល.រ', 'អត្តលេខ', 'គោត្តនាម-នាម', 'ភេទ', 'ថ្នាក់'];
      subs.forEach(sub => {
        const st = statusMap[sub.fullKey];
        if (viewMode === 'p20_only') {
          headers.push(`${sub.name} (20%=${st.max20})`);
        } else {
          headers.push(`${sub.name} (ប្រឡង)`);
          headers.push(`${sub.name} (20%)`);
          headers.push(`${sub.name} (សរុប)`);
        }
      });
      headers.push(viewMode === 'p20_only' ? 'សរុប ២០%' : 'សរុបពិន្ទុ');

      ws.addRow([`របាយការណ៍ពិន្ទុ ២០% — ${pLabel} — ${gLabel}${cls !== 'ALL' ? ` (ថ្នាក់ ${cls})` : ''}`]);
      ws.addRow(headers);

      const headerRow = ws.getRow(2);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      headerRow.alignment = { horizontal: 'center', vertical: 'middle' };

      students.forEach((stu, idx) => {
        const row = [idx + 1, stu.id || '', stu.khmerName || '', stu.gender || '', stu.class || ''];
        let sum = 0;
        subs.forEach(sub => {
          const p20Val = this.readStudentScore(app, stu.id, p20Key, sub);
          if (viewMode === 'p20_only') {
            row.push(p20Val !== undefined ? p20Val : '');
            if (p20Val !== undefined) sum += p20Val;
          } else {
            const examVal = this.readStudentScore(app, stu.id, examKey, sub);
            const totVal = this.readStudentScore(app, stu.id, pk, sub);
            row.push(examVal !== undefined ? examVal : '');
            row.push(p20Val !== undefined ? p20Val : '');
            row.push(totVal !== undefined ? totVal : '');
            if (totVal !== undefined) sum += totVal;
          }
        });
        row.push(round2(sum));
        ws.addRow(row);
      });

      ws.columns.forEach((col, i) => {
        col.width = i === 2 ? 24 : (i === 1 ? 14 : 11);
      });

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Score20_${pk}_${gk}${cls !== 'ALL' ? '_' + cls : ''}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      app.showToast('📥 ទាញយករបាយការណ៍ Excel ជោគជ័យ!', 'success');
    }
  };

  window.Score20Manager = Score20Manager;

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => Score20Manager.initUI(), 300);
  });
})();
