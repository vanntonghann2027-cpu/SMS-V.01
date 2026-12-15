/* ==========================================================================
   Teacher Teaching Plan Report Module (ផែនការគ្រូបង្រៀន — គ.ក.អ.ច)
   ផែនការបង្រៀន៣ឆ្នាំ ១ឆ្នាំ និង៣ខែ តាមគ្រូមុខវិជ្ជា
   Attaches methods to ScoreManagementApp.prototype
   ========================================================================== */

(function (AppProto) {
  'use strict';

  // Official MoEYS GEIP Target Percentages by Implementation Year (Years 1–6)
  // ភាគរយក្រុមគោលដៅ តាមនិទ្ទេសនីមួយៗ (រង់ចាំក្រសួង Update ឆ្នាំទី៧+)
  const GEIP_TARGET_YEARS = {
    1: { year: 1, label: 'ឆ្នាំទី១', academic: '២០២២-២០២៣', A: 2,  B: 5,  C: 10, D: 10, E: 23, F: 50, ABC: 17, DEF: 83 },
    2: { year: 2, label: 'ឆ្នាំទី២', academic: '២០២៣-២០២៤', A: 4,  B: 6,  C: 14, D: 20, E: 26, F: 30, ABC: 24, DEF: 76 },
    3: { year: 3, label: 'ឆ្នាំទី៣', academic: '២០២៤-២០២៥', A: 8,  B: 15, C: 17, D: 30, E: 20, F: 10, ABC: 40, DEF: 60 },
    4: { year: 4, label: 'ឆ្នាំទី៤', academic: '២០២៥-២០២៦', A: 12, B: 20, C: 20, D: 38, E: 10, F: 0,  ABC: 52, DEF: 48 },
    5: { year: 5, label: 'ឆ្នាំទី៥', academic: '២០២៦-២០២៧', A: 16, B: 25, C: 25, D: 29, E: 5,  F: 0,  ABC: 66, DEF: 34 },
    6: { year: 6, label: 'ឆ្នាំទី៦', academic: '២០២៧-២០២៨', A: 20, B: 30, C: 30, D: 20, E: 0,  F: 0,  ABC: 80, DEF: 20 }
  };
  const MAX_DEFINED_TARGET_YEAR = 6;

  // 4 Quarters x 3 Months = 12 Months matching the official GEIP Teacher Plan form
  // Includes Cambodian academic-calendar effort weights (April Khmer New Year lighter) & period keys (m01..m12 + short)
  const QUARTER_MONTHS = [
    {
      quarter: 1,
      label: 'ត្រីមាសទី១',
      months: [
        { key: 'dec', label: 'ធ្នូ', periodKeys: ['m12', 'dec'], weight: 1.0 },
        { key: 'jan', label: 'មករា', periodKeys: ['m01', 'jan'], weight: 1.0 },
        { key: 'feb', label: 'កុម្ភៈ', periodKeys: ['m02', 'feb'], weight: 1.0 }
      ]
    },
    {
      quarter: 2,
      label: 'ត្រីមាសទី២',
      months: [
        { key: 'mar', label: 'មីនា', periodKeys: ['m03', 'mar'], weight: 1.05 },
        { key: 'apr', label: 'មេសា', periodKeys: ['m04', 'apr'], weight: 0.55 },
        { key: 'may', label: 'ឧសភា', periodKeys: ['m05', 'may'], weight: 1.05 }
      ]
    },
    {
      quarter: 3,
      label: 'ត្រីមាសទី៣',
      months: [
        { key: 'jun', label: 'មិថុនា', periodKeys: ['m06', 'jun'], weight: 1.05 },
        { key: 'jul', label: 'កក្កដា', periodKeys: ['m07', 'jul'], weight: 1.1 },
        { key: 'aug', label: 'សីហា', periodKeys: ['m08', 'aug'], weight: 1.2 }
      ]
    },
    {
      quarter: 4,
      label: 'ត្រីមាសទី៤',
      months: [
        { key: 'sep', label: 'កញ្ញា', periodKeys: ['m09', 'sep'], weight: 0.9 },
        { key: 'oct', label: 'តុលា', periodKeys: ['m10', 'oct'], weight: 0.9 },
        { key: 'nov', label: 'វិច្ឆិកា', periodKeys: ['m11', 'nov'], weight: 1.0 }
      ]
    }
  ];

  const ALL_MONTHS_ORDERED = QUARTER_MONTHS.reduce((acc, q) => {
    q.months.forEach((m, mIdx) => {
      acc.push({ ...m, quarter: q.quarter, monthIndex: acc.length, quarterMonthIdx: mIdx });
    });
    return acc;
  }, []);

  const GRADE_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const MENTION_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'ABC', 'DEF', 'សរុប'];

  function formatTeacherGenderInfo(rawGender) {
    const g = String(rawGender || '').trim();
    const u = g.toUpperCase();
    if (g === 'ស្រី' || g === 'ស' || u === 'F' || u === 'FEMALE') {
      return { label: 'ស្រី', isFemale: true, isMale: false };
    }
    if (g === 'ប្រុស' || g === 'ប' || u === 'M' || u === 'MALE') {
      return { label: 'ប្រុស', isFemale: false, isMale: true };
    }
    return { label: '—', isFemale: false, isMale: false };
  }

  // Semantic text palette shared across HTML preview, Print/PDF, and Excel exports
  // Clean white (no background fill) so blue normal planned & red normal actual numbers stand out crisply
  const MENTION_ROW_STYLE_MAP = {
    A:       { trCls: 'row-grade row-even', badgeCls: 'g-a',   fontHex: 'FF047857', bgHex: 'FFFFFFFF' },
    B:       { trCls: 'row-grade row-odd',  badgeCls: 'g-b',   fontHex: 'FF0369A1', bgHex: 'FFFFFFFF' },
    C:       { trCls: 'row-grade row-even', badgeCls: 'g-c',   fontHex: 'FF1D4ED8', bgHex: 'FFFFFFFF' },
    D:       { trCls: 'row-grade row-odd',  badgeCls: 'g-d',   fontHex: 'FFB45309', bgHex: 'FFFFFFFF' },
    E:       { trCls: 'row-grade row-even', badgeCls: 'g-e',   fontHex: 'FFC2410C', bgHex: 'FFFFFFFF' },
    F:       { trCls: 'row-grade row-odd',  badgeCls: 'g-f',   fontHex: 'FFDC2626', bgHex: 'FFFFFFFF' },
    ABC:     { trCls: 'row-abc',            badgeCls: 'g-abc', fontHex: 'FF0369A1', bgHex: 'FFFFFFFF' },
    DEF:     { trCls: 'row-def',            badgeCls: 'g-def', fontHex: 'FFBE123C', bgHex: 'FFFFFFFF' },
    'សរុប': { trCls: 'row-total',          badgeCls: 'g-tot', fontHex: 'FF0F172A', bgHex: 'FFFFFFFF' }
  };

  const AI_PLAN_STRATEGIES = [
    { id: 'smart_balanced', label: '⚖️ កើនឡើងសមាមាត្រតាមខែ (Balanced — ណែនាំ)' },
    { id: 'early_boost', label: '🚀 ជំរុញខ្លាំងដើមឆ្នាំ (Fast Start — កាត់បន្ថយ F, E លឿន)' },
    { id: 's_curve', label: '📈 កើនតាមកោងអក្សរ S (Progressive — ស្ទុះខ្លាំងពាក់កណ្ដាលឆ្នាំ)' },
    { id: 'adaptive', label: '🎯 សម្របតាមលទ្ធផលជាក់ស្ដែង (Adaptive — គណនាបន្តពីខែចុងក្រោយ)' }
  ];

  const AI_PLAN_HORIZONS = [
    { id: '12_months', label: 'ពេញ ១២ ខែ (ធ្នូ – វិច្ឆិកា • ទាំង ៤ ត្រីមាស)', activeCount: 12, fullTrajectoryLen: 12 },
    { id: '9_months', label: '៩ ខែសិក្សា (ធ្នូ – សីហា • ត្រីមាស ១–៣)', activeCount: 9, fullTrajectoryLen: 9 },
    { id: 'q1', label: 'ត្រីមាសទី១ (ធ្នូ, មករា, កុម្ភៈ)', activeCount: 3, fullTrajectoryLen: 9 },
    { id: 'q1_q2', label: 'ត្រីមាសទី១–២ (ធ្នូ – ឧសភា)', activeCount: 6, fullTrajectoryLen: 9 }
  ];

  const LS_TARGET_YEAR_KEY = 'sms_teacher_plan_target_year';
  const LS_AI_STRATEGY_KEY = 'sms_teacher_plan_ai_strategy';
  const LS_AI_HORIZON_KEY = 'sms_teacher_plan_ai_horizon';

  /**
   * Exact Largest Remainder Method (Hamilton's Method) apportionment for a subgroup.
   * Guarantees:
   *  - Sum of returned integer counts === groupTotal (ALWAYS)
   *  - Any key with weight <= 0 ALWAYS receives 0 (e.g. F=0% never receives a student)
   *  - Deterministic tie-breaking via tieOrder
   */
  function apportionGroupCounts(groupTotal, keys, weightMap, tieOrder) {
    const out = {};
    keys.forEach(k => { out[k] = 0; });
    const total = Math.max(0, Math.round(Number(groupTotal) || 0));
    if (total <= 0) return out;

    const eligible = keys.filter(k => (Number(weightMap && weightMap[k]) || 0) > 0);
    if (!eligible.length) {
      // Fallback if all weights were 0 but total > 0: put on first key in tieOrder
      const fallbackKey = (tieOrder && tieOrder[0]) || keys[0];
      if (fallbackKey) out[fallbackKey] = total;
      return out;
    }

    const weightSum = eligible.reduce((acc, k) => acc + Number(weightMap[k]), 0);
    const items = eligible.map(k => {
      const w = Number(weightMap[k]);
      const exact = (total * w) / weightSum;
      const base = Math.floor(exact + 1e-12);
      const rem = Math.max(0, exact - base);
      return { key: k, weight: w, base, rem };
    });

    let allocated = 0;
    items.forEach(it => {
      out[it.key] = it.base;
      allocated += it.base;
    });

    let leftover = total - allocated;
    const orderList = Array.isArray(tieOrder) ? tieOrder : keys;

    if (leftover > 0) {
      const ranked = items.slice().sort((a, b) => {
        if (Math.abs(b.rem - a.rem) > 1e-9) return b.rem - a.rem;
        if (b.weight !== a.weight) return b.weight - a.weight;
        return orderList.indexOf(a.key) - orderList.indexOf(b.key);
      });
      for (let i = 0; i < leftover; i++) {
        out[ranked[i % ranked.length].key]++;
      }
    } else if (leftover < 0) {
      let excess = -leftover;
      const rankedDown = items.slice().sort((a, b) => {
        if (Math.abs(a.rem - b.rem) > 1e-9) return a.rem - b.rem;
        return orderList.indexOf(b.key) - orderList.indexOf(a.key);
      });
      let guard = 0;
      while (excess > 0 && guard < 1000) {
        guard++;
        let changed = false;
        for (const it of rankedDown) {
          if (excess <= 0) break;
          if (out[it.key] > 0) {
            out[it.key]--;
            excess--;
            changed = true;
          }
        }
        if (!changed) break;
      }
    }
    return out;
  }

  /**
   * Builds a complete, mathematically verified mention counts object {A..F, ABC, DEF, សរុប}
   * guaranteeing A+B+C === ABC, D+E+F === DEF, and ABC+DEF === totalStudents.
   */
  function buildNormalizedMentionCounts(rawCounts) {
    const c = {
      A: Math.max(0, Math.round(Number(rawCounts && rawCounts.A) || 0)),
      B: Math.max(0, Math.round(Number(rawCounts && rawCounts.B) || 0)),
      C: Math.max(0, Math.round(Number(rawCounts && rawCounts.C) || 0)),
      D: Math.max(0, Math.round(Number(rawCounts && rawCounts.D) || 0)),
      E: Math.max(0, Math.round(Number(rawCounts && rawCounts.E) || 0)),
      F: Math.max(0, Math.round(Number(rawCounts && rawCounts.F) || 0))
    };
    c.ABC = c.A + c.B + c.C;
    c.DEF = c.D + c.E + c.F;
    c['សរុប'] = c.ABC + c.DEF;
    return c;
  }

  /**
   * Strictly reconciles any raw {A..F} mention distribution so that
   * A+B+C === ABC, D+E+F === DEF, and ABC+DEF === N (exact totalStudents).
   */
  function reconcileMentionCounts(rawCounts, totalStudents, referenceCounts) {
    const N = Math.max(0, Math.round(Number(totalStudents) || 0));
    if (N <= 0) {
      return buildNormalizedMentionCounts({});
    }
    const c = buildNormalizedMentionCounts(rawCounts || {});
    let sum = c['សរុប'];

    if (sum === N) return c;

    if (sum === 0) {
      if (referenceCounts && (Number(referenceCounts['សរុប']) || 0) > 0) {
        const app = apportionGroupCounts(N, GRADE_KEYS, referenceCounts, ['C', 'D', 'B', 'E', 'A', 'F']);
        return buildNormalizedMentionCounts(app);
      }
      const even = apportionGroupCounts(N, GRADE_KEYS, { A: 1, B: 1, C: 1, D: 1, E: 1, F: 1 }, ['C', 'D', 'B', 'E', 'A', 'F']);
      return buildNormalizedMentionCounts(even);
    }

    const diff = N - sum;
    if (Math.abs(diff) <= 4 && referenceCounts) {
      const ref = buildNormalizedMentionCounts(referenceCounts);
      const step = diff > 0 ? 1 : -1;
      let rem = Math.abs(diff);
      const prefOrder = ['C', 'D', 'B', 'E', 'A', 'F'];
      while (rem > 0) {
        let bestKey = null;
        let bestScore = -Infinity;
        for (const k of prefOrder) {
          if (step < 0 && c[k] <= 0) continue;
          // Prefer grades furthest behind reference (when adding) or furthest above reference (when subtracting)
          const gap = step > 0 ? (ref[k] - c[k]) : (c[k] - ref[k]);
          // Avoid pushing into a zero-target grade (like F=0) when adding if another grade is available
          const zeroPenalty = (step > 0 && ref[k] === 0 && c[k] === 0) ? -1000 : 0;
          const score = gap + zeroPenalty;
          if (score > bestScore) {
            bestScore = score;
            bestKey = k;
          }
        }
        if (!bestKey) break;
        c[bestKey] += step;
        rem--;
      }
      return buildNormalizedMentionCounts(c);
    }

    // Proportional rescaling if class size changed significantly
    const rescaled = apportionGroupCounts(N, GRADE_KEYS, c, ['C', 'D', 'B', 'E', 'A', 'F']);
    return buildNormalizedMentionCounts(rescaled);
  }

  /**
   * Converts {A..F} counts to cumulative survival array [S_A, S_B, S_C, S_D, S_E, S_F]
   * where S_k = count of students with grade >= k.
   */
  function countsToSurvival(c) {
    const sA = c.A;
    const sB = sA + c.B;
    const sC = sB + c.C; // === ABC
    const sD = sC + c.D;
    const sE = sD + c.E;
    const sF = sE + c.F; // === total
    return [sA, sB, sC, sD, sE, sF];
  }

  /**
   * Reconstructs exact {A..F, ABC, DEF, សរុប} counts from a monotonic cumulative survival array.
   */
  function survivalToCounts(surv, totalN) {
    const N = Math.max(0, Math.round(Number(totalN) || 0));
    const s = [0, 0, 0, 0, 0, N];
    for (let i = 0; i < 5; i++) {
      const prev = i === 0 ? 0 : s[i - 1];
      s[i] = Math.max(prev, Math.min(N, Math.round(Number(surv[i]) || 0)));
    }
    s[5] = N;
    return buildNormalizedMentionCounts({
      A: s[0],
      B: s[1] - s[0],
      C: s[2] - s[1],
      D: s[3] - s[2],
      E: s[4] - s[3],
      F: s[5] - s[4]
    });
  }

  const CORE_TEACHER_PLAN_SUBJECTS = [
    'kh', 'math', 'phy', 'chem', 'bio', 'geo_env', 'geo', 'his', 'moral', 'eng'
  ];
  const CORE_TEACHER_PLAN_SUBJECT_SET = new Set(CORE_TEACHER_PLAN_SUBJECTS);

  const SUBJECT_FALLBACK_NAMES = {
    kh: 'ភាសាខ្មែរ',
    math: 'គណិតវិទ្យា',
    phy: 'រូបវិទ្យា',
    chem: 'គីមីវិទ្យា',
    bio: 'ជីវវិទ្យា',
    his: 'ប្រវត្តិវិទ្យា',
    geo: 'ភូមិវិទ្យា',
    geo_env: 'ផែនដីវិទ្យា',
    moral: 'សីល-ពលរដ្ឋ',
    eng: 'ភាសាបរទេស',
    ict: 'ព័ត៌មានវិទ្យា',
    home_ec: 'គេហវិទ្យា',
    sport: 'អប់រំកាយ',
    life_skills: 'បំណិនជីវិត',
    economics: 'សេដ្ឋកិច្ច',
    art: 'សិល្បៈ',
    agriculture: 'កសិកម្ម',
    health_edu: 'អប់រំសុខភាព',
    library: 'បណ្ណាល័យ'
  };

  /**
   * Clamps a target year input to the valid defined GEIP range [1..MAX_DEFINED_TARGET_YEAR].
   */
  AppProto.normalizeTeacherPlanTargetYear = function (targetYear) {
    return Math.min(MAX_DEFINED_TARGET_YEAR, Math.max(1, parseInt(targetYear, 10) || 4));
  };

  /**
   * Returns 3 consecutive target year numbers anchored at startYear (capped at Year 6).
   * When following years from startYear are fewer than 3 (e.g. Year 5 or Year 6),
   * earlier target years are included to fill a complete 3-year window.
   * Example: 1 -> [1, 2, 3]; 4 -> [4, 5, 6]; 5 -> [4, 5, 6]; 6 -> [4, 5, 6].
   */
  AppProto.getTeacherPlanDisplayYears = function (startYear) {
    const selected = this.normalizeTeacherPlanTargetYear(startYear);
    const windowSize = Math.min(3, MAX_DEFINED_TARGET_YEAR);
    const windowStart = Math.max(1, Math.min(selected, MAX_DEFINED_TARGET_YEAR - windowSize + 1));
    const years = [];
    for (let y = windowStart; y < windowStart + windowSize; y++) {
      years.push(y);
    }
    return years;
  };

  AppProto.getTeacherPlanUiState = function () {
    if (!this.teacherPlanUiState) {
      let savedYear = 4;
      let savedStrategy = 'smart_balanced';
      let savedHorizon = '12_months';
      try {
        const raw = localStorage.getItem(LS_TARGET_YEAR_KEY);
        const parsed = parseInt(raw, 10);
        if (parsed >= 1 && parsed <= MAX_DEFINED_TARGET_YEAR) savedYear = parsed;
      } catch (_) { }
      try {
        const st = localStorage.getItem(LS_AI_STRATEGY_KEY);
        if (st && AI_PLAN_STRATEGIES.some(s => s.id === st)) savedStrategy = st;
      } catch (_) { }
      try {
        const hz = localStorage.getItem(LS_AI_HORIZON_KEY);
        if (hz && AI_PLAN_HORIZONS.some(h => h.id === hz)) savedHorizon = hz;
      } catch (_) { }
      this.teacherPlanUiState = {
        teacherId: '',
        targetYear: savedYear,
        autoFillMonthly: true,
        autoUpgradeClassTarget: true,
        showPlannedMonthly: true,
        aiStrategy: savedStrategy,
        aiHorizon: savedHorizon,
        aiRunning: false,
        lastAiMessage: '',
        lastAiNoteSuggestion: '',
        editorOpen: false,
        editorClassKey: '',
        noteText: '',
        searchQuery: '',
        scopeOnlyBlocks: true,
        coreSubjectsOnly: true
      };
    } else {
      try {
        const raw = localStorage.getItem(LS_TARGET_YEAR_KEY);
        const parsed = parseInt(raw, 10);
        if (parsed >= 1 && parsed <= MAX_DEFINED_TARGET_YEAR) {
          this.teacherPlanUiState.targetYear = parsed;
        }
      } catch (_) { }
    }
    return this.teacherPlanUiState;
  };

  /**
   * Computes mathematically exact target student counts and percentages for a given student total N and targetYear (1..6).
   * Uses Hierarchical Largest Remainder Method (Hamilton's Method) so that ALWAYS:
   *   A + B + C === ABC
   *   D + E + F === DEF
   *   ABC + DEF === A + B + C + D + E + F === N
   *   Any grade with 0% target (e.g., F in Years 4-6, E in Year 6) ALWAYS stays 0.
   */
  AppProto.computeTeacherPlanTargets = function (totalStudents, targetYear) {
    const y = Math.min(MAX_DEFINED_TARGET_YEAR, Math.max(1, parseInt(targetYear, 10) || 4));
    const spec = GEIP_TARGET_YEARS[y] || GEIP_TARGET_YEARS[4];
    const N = Math.max(0, Math.round(Number(totalStudents) || 0));

    const abcTarget = Math.max(0, Math.min(N, Math.round((N * spec.ABC) / 100)));
    const defTarget = Math.max(0, N - abcTarget);

    // Apportion ABC strictly across {A, B, C} (tie-breaker prefers C -> B -> A so ties stay realistic)
    const abcCounts = apportionGroupCounts(abcTarget, ['A', 'B', 'C'], spec, ['C', 'B', 'A']);
    // Apportion DEF strictly across {D, E, F} (tie-breaker prefers D -> E -> F; 0% grades stay 0)
    const defCounts = apportionGroupCounts(defTarget, ['D', 'E', 'F'], spec, ['D', 'E', 'F']);

    const counts = buildNormalizedMentionCounts({
      A: abcCounts.A,
      B: abcCounts.B,
      C: abcCounts.C,
      D: defCounts.D,
      E: defCounts.E,
      F: defCounts.F
    });

    const pcts = {
      A: spec.A,
      B: spec.B,
      C: spec.C,
      D: spec.D,
      E: spec.E,
      F: spec.F,
      ABC: spec.ABC,
      DEF: spec.DEF,
      'សរុប': 100
    };
    return { year: y, spec, counts, pcts };
  };

  AppProto.resolveTeacherPlanClassGradeKey = function (clsName, fallbackGradeKey = '') {
    const cleanCls = String(clsName || '').trim();
    if (!cleanCls) return fallbackGradeKey || 'grade_7';
    const normUpper = cleanCls.toUpperCase();
    const matchedStu = (this.students || []).find(
      s => s && !s.isDeleted && String(s.class || s.newClass || '').trim().toUpperCase() === normUpper
    );
    if (matchedStu && typeof this.studentMatchesGrade === 'function') {
      const allKeys = ['grade_7', 'grade_8', 'grade_9', 'grade_10', 'grade_11_sci', 'grade_11_soc', 'grade_12_sci', 'grade_12_soc'];
      const foundGk = allKeys.find(gk => this.studentMatchesGrade(matchedStu, gk));
      if (foundGk) return foundGk;
    }
    if (typeof this.getGradeKeyForClassName === 'function') {
      const resolved = this.getGradeKeyForClassName(cleanCls);
      if (resolved) return resolved;
    }
    if (fallbackGradeKey) return fallbackGradeKey;
    return typeof this.getGradeKeyFromClassName === 'function' ? this.getGradeKeyFromClassName(cleanCls) : 'grade_7';
  };

  AppProto.getTeacherPlanReportScope = function (f = null) {
    const gradeSel = document.getElementById('reportGradeSelect');
    const progSel = document.getElementById('reportProgramSelect');
    const classSel = document.getElementById('reportClassSelect');

    const gradeKey = String((f && f.gradeKey) || (gradeSel && gradeSel.value) || 'ALL').trim() || 'ALL';
    const program = String((f && f.program) || (progSel && progSel.value) || 'ALL').trim() || 'ALL';
    const classVal = String((f && f.classVal) || (classSel && classSel.value) || 'ALL').trim() || 'ALL';
    const isFiltered = (gradeKey !== 'ALL') || (program !== 'ALL') || (classVal !== 'ALL');

    let scopeLabel = 'គ្រប់កម្រិតថ្នាក់';
    if (classVal !== 'ALL') {
      scopeLabel = `ថ្នាក់ ${classVal}`;
    } else if (gradeKey !== 'ALL') {
      scopeLabel = CP_GRADE_LABELS_KH[gradeKey] || gradeKey;
    } else if (program !== 'ALL') {
      scopeLabel = program === 'general' ? 'ចំណេះទូទៅ' : (program === 'sci' ? 'វិទ្យាសាស្ត្រ' : (program === 'soc' ? 'វិទ្យាសាស្ត្រសង្គម' : program));
    }
    return { gradeKey, program, classVal, isFiltered, scopeLabel };
  };

  AppProto.blockMatchesTeacherPlanScope = function (block, scope) {
    if (!block || !scope || !scope.isFiltered) return true;
    const cls = String(block.className || '').trim();
    if (scope.classVal && scope.classVal !== 'ALL') {
      return cls.toUpperCase() === scope.classVal.toUpperCase();
    }
    if (scope.gradeKey && scope.gradeKey !== 'ALL') {
      return block.gradeKey === scope.gradeKey;
    }
    if (scope.program && scope.program !== 'ALL') {
      if (scope.program === 'general') return ['grade_7', 'grade_8', 'grade_9', 'grade_10'].includes(block.gradeKey);
      if (scope.program === 'sci') return block.gradeKey === 'grade_11_sci' || block.gradeKey === 'grade_12_sci';
      if (scope.program === 'soc') return block.gradeKey === 'grade_11_soc' || block.gradeKey === 'grade_12_soc';
    }
    return true;
  };

  AppProto.getScopedTeacherPlanCatalog = function (scope = null, { scopeOnlyBlocks = null, coreSubjectsOnly = null } = {}) {
    const sc = scope || this.getTeacherPlanReportScope();
    const ui = this.getTeacherPlanUiState();
    const onlyScoped = scopeOnlyBlocks !== null ? Boolean(scopeOnlyBlocks) : (ui.scopeOnlyBlocks !== false);
    const coreOnly = coreSubjectsOnly !== null ? Boolean(coreSubjectsOnly) : (ui.coreSubjectsOnly !== false);
    const fullCatalog = this.getTeacherPlanAssignmentsCatalog();

    return fullCatalog
      .map(t => {
        const baseBlocks = coreOnly
          ? (t.blocks || []).filter(b => CORE_TEACHER_PLAN_SUBJECT_SET.has(b.subjectCode))
          : (t.blocks || []);

        if (!sc.isFiltered) {
          if (coreOnly && baseBlocks.length === 0) return null;
          const distinctSubjects = Array.from(new Set(baseBlocks.map(b => b.subjectName)));
          return {
            ...t,
            allBlocks: t.blocks,
            blocks: baseBlocks,
            matchedBlocksCount: baseBlocks.length,
            subjectSummary: distinctSubjects.join(', ')
          };
        }

        const matchingBlocks = baseBlocks.filter(b => this.blockMatchesTeacherPlanScope(b, sc));
        if (matchingBlocks.length === 0) return null;
        const activeBlocks = onlyScoped ? matchingBlocks : baseBlocks;
        const distinctSubjects = Array.from(new Set(activeBlocks.map(b => b.subjectName)));
        return {
          ...t,
          allBlocks: t.blocks,
          blocks: activeBlocks,
          matchedBlocksCount: matchingBlocks.length,
          subjectSummary: distinctSubjects.join(', ')
        };
      })
      .filter(Boolean);
  };

  /**
   * Reads Teacher Management state and builds sorted teacher list with their deduplicated (class, subject) blocks.
   */
  AppProto.getTeacherPlanAssignmentsCatalog = function () {
    const tm = (typeof this.getTmState === 'function' ? this.getTmState() : this.teacherManagement) || {};
    const teachers = Array.isArray(tm.teachers) ? tm.teachers.slice() : [];
    const saAll = (tm.subjectAssignments && typeof tm.subjectAssignments === 'object') ? tm.subjectAssignments : {};

    const activeYr = String(this.activeYear || '2026-2027').trim();
    let saByClass = saAll[activeYr];
    if (!saByClass || Object.keys(saByClass).length === 0) {
      const yrKeys = Object.keys(saAll).filter(k => saAll[k] && Object.keys(saAll[k]).length > 0).sort().reverse();
      saByClass = yrKeys.length > 0 ? saAll[yrKeys[0]] : {};
    }

    const byTeacher = new Map();
    Object.entries(saByClass || {}).forEach(([clsName, subMap]) => {
      if (!subMap || typeof subMap !== 'object') return;
      const cleanCls = String(clsName || '').trim();
      if (!cleanCls) return;

      // Track per-teacher subjects in this class to deduplicate kh_dict/kh_essay/reading_speed when kh exists
      const classTeacherSubs = new Map();
      Object.entries(subMap).forEach(([subCode, info]) => {
        if (!info || !info.teacherId) return;
        const tid = String(info.teacherId).trim();
        if (!tid) return;
        if (!classTeacherSubs.has(tid)) classTeacherSubs.set(tid, []);
        classTeacherSubs.get(tid).push({
          subCode: String(subCode).trim(),
          gradeKey: this.resolveTeacherPlanClassGradeKey(cleanCls, info.gradeKey)
        });
      });

      classTeacherSubs.forEach((items, tid) => {
        const hasKh = items.some(it => it.subCode === 'kh');
        const seen = new Set();
        items.forEach(it => {
          let code = it.subCode;
          const isLower = ['grade_7', 'grade_8', 'grade_9'].includes(it.gradeKey);
          if (isLower && (code === 'kh_dict' || code === 'kh_essay' || code === 'reading_speed')) {
            if (hasKh) return;
            code = 'kh';
          }
          const dedupKey = `${cleanCls}__${code}`;
          if (seen.has(dedupKey)) return;
          seen.add(dedupKey);

          if (!byTeacher.has(tid)) byTeacher.set(tid, []);
          byTeacher.get(tid).push({
            className: cleanCls,
            subjectCode: code,
            gradeKey: it.gradeKey
          });
        });
      });
    });

    const resolveSubjectMeta = (gradeKey, subCode) => {
      const list = (typeof this.getActiveSubjectsForGrade === 'function'
        ? this.getActiveSubjectsForGrade(gradeKey, false)
        : []) || [];
      const found = list.find(s => s && s.code === subCode);
      if (found) {
        return {
          code: subCode,
          name: found.name || SUBJECT_FALLBACK_NAMES[subCode] || subCode,
          maxScore: Number(found.maxScore) > 0 ? Number(found.maxScore) : 50,
          order: Number(found.order) || 99
        };
      }
      const preset = (typeof GRADE_PRESETS !== 'undefined' && GRADE_PRESETS[gradeKey]) ? GRADE_PRESETS[gradeKey] : null;
      const pFound = preset && Array.isArray(preset.subjects) ? preset.subjects.find(s => s && s.code === subCode) : null;
      if (pFound) {
        return {
          code: subCode,
          name: pFound.name || SUBJECT_FALLBACK_NAMES[subCode] || subCode,
          maxScore: Number(pFound.maxScore) > 0 ? Number(pFound.maxScore) : 50,
          order: 99
        };
      }
      return {
        code: subCode,
        name: SUBJECT_FALLBACK_NAMES[subCode] || subCode,
        maxScore: 50,
        order: 99
      };
    };

    const teacherById = new Map();
    teachers.forEach(t => {
      if (t && t.id) teacherById.set(String(t.id).trim(), t);
    });

    const catalog = [];
    const seenTids = new Set();

    const pushTeacherEntry = (tid, tObj) => {
      const rawBlocks = byTeacher.get(tid) || [];
      const blocks = rawBlocks.map(b => {
        const subMeta = resolveSubjectMeta(b.gradeKey, b.subjectCode);
        return {
          ...b,
          subjectName: subMeta.name,
          maxScore: subMeta.maxScore,
          subjectOrder: subMeta.order
        };
      });
      // Sort by subjectOrder -> subjectName -> className (natural numeric)
      blocks.sort((a, b) =>
        (a.subjectOrder - b.subjectOrder) ||
        String(a.subjectName).localeCompare(String(b.subjectName), 'km') ||
        String(a.className).localeCompare(String(b.className), undefined, { numeric: true })
      );

      const distinctSubjects = Array.from(new Set(blocks.map(b => b.subjectName)));
      catalog.push({
        id: tid,
        name: (tObj && (tObj.khmerName || tObj.name)) || tid,
        phone: (tObj && tObj.phone) || '',
        gender: (tObj && tObj.gender) || '',
        specialty: (tObj && tObj.specialty) || '',
        blocks,
        subjectSummary: distinctSubjects.join(', ')
      });
      seenTids.add(tid);
    };

    teachers.forEach(t => {
      if (!t || !t.id) return;
      pushTeacherEntry(String(t.id).trim(), t);
    });
    // Include any teacherId referenced in subjectAssignments even if not found in teachers array
    byTeacher.forEach((_, tid) => {
      if (!seenTids.has(tid)) pushTeacherEntry(tid, teacherById.get(tid));
    });

    // Sort: teachers with assignments first (Khmer alphabetical), then unassigned teachers
    catalog.sort((a, b) => {
      const aHas = a.blocks.length > 0 ? 0 : 1;
      const bHas = b.blocks.length > 0 ? 0 : 1;
      if (aHas !== bHas) return aHas - bHas;
      return String(a.name).localeCompare(String(b.name), 'km');
    });

    return catalog;
  };

  /**
   * Computes subject-level mention counts (A..F, ABC, DEF, សរុប) for a class + subject + period.
   * Accepts either a single periodKey string or an array of candidate period keys (e.g. ['m12', 'dec']).
   */
  AppProto.computeClassSubjectPeriodMentions = function (students, periodKey, subObj, gradeKey, { treatMissingAsFIfTested = false } = {}) {
    const isLower = ['grade_7', 'grade_8', 'grade_9'].includes(gradeKey);
    const counts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, ABC: 0, DEF: 0, 'សរុប': 0 };
    let scoredCount = 0;

    const periodsToTry = Array.isArray(periodKey)
      ? periodKey
      : (periodKey === 'test_early' ? ['test_early', 'year_start_test'] : [periodKey]);

    const getVal = (stu) => {
      for (const pk of periodsToTry) {
        let v = this.getReportSubScore(stu, pk, subObj.code);
        if (v === null && isLower && subObj.code === 'kh') {
          const d = this.getReportSubScore(stu, pk, 'kh_dict');
          const e = this.getReportSubScore(stu, pk, 'kh_essay');
          if (d !== null || e !== null) {
            v = (d || 0) + (e || 0);
          }
        }
        if (v !== null) return v;
      }
      return null;
    };

    const vals = students.map(stu => getVal(stu));
    scoredCount = vals.filter(v => v !== null).length;
    const hasAnyScore = scoredCount > 0;

    if (!hasAnyScore) {
      return { hasAnyScore: false, scoredCount: 0, counts };
    }

    vals.forEach(v => {
      if (v === null) {
        if (treatMissingAsFIfTested) {
          counts.F++;
        }
        return;
      }
      const info = this.getSubjectMentionInfo(v, subObj);
      const m = info ? info.mention : 'F';
      if (counts[m] !== undefined) counts[m]++;
    });

    counts.ABC = counts.A + counts.B + counts.C;
    counts.DEF = counts.D + counts.E + counts.F;
    counts['សរុប'] = counts.ABC + counts.DEF;
    return { hasAnyScore: true, scoredCount, counts };
  };

  /**
   * Ensures this.teacherTeachingPlans exists and returns the academic-year bucket.
   */
  AppProto.getTeacherTeachingPlanYearStore = function (academicYear) {
    if (!this.teacherTeachingPlans || typeof this.teacherTeachingPlans !== 'object') {
      this.teacherTeachingPlans = {};
    }
    const yr = String(academicYear || this.activeYear || '2026-2027').trim() || '2026-2027';
    if (!this.teacherTeachingPlans[yr] || typeof this.teacherTeachingPlans[yr] !== 'object') {
      this.teacherTeachingPlans[yr] = {};
    }
    return this.teacherTeachingPlans[yr];
  };

  AppProto.makeTeacherPlanBlockKey = function (teacherId, className, subjectCode) {
    return `${String(teacherId || '').trim()}__${String(className || '').trim()}__${String(subjectCode || '').trim()}`;
  };

  /**
   * Retrieves a saved monthly planned map for a (teacher, class, subject) block and strictly reconciles
   * every saved month to exact totalStudents (guaranteeing A+B+C===ABC, D+E+F===DEF, ABC+DEF===totalStudents).
   */
  AppProto.getResolvedClassMonthlyPlanned = function (teacherId, className, subjectCode, totalStudents, targetCounts) {
    const store = this.getTeacherTeachingPlanYearStore();
    const key = this.makeTeacherPlanBlockKey(teacherId, className, subjectCode);
    const rec = store[key];
    if (!rec || !rec.months || typeof rec.months !== 'object') {
      return { record: null, months: {}, hasPlanned: false };
    }
    const months = {};
    let countMonths = 0;
    ALL_MONTHS_ORDERED.forEach(m => {
      const rawM = rec.months[m.key];
      if (!rawM || typeof rawM !== 'object') return;
      const hasAnyVal = GRADE_KEYS.some(g => rawM[g] !== undefined && rawM[g] !== null && rawM[g] !== '');
      if (!hasAnyVal) return;
      months[m.key] = reconcileMentionCounts(rawM, totalStudents, targetCounts);
      countMonths++;
    });
    return { record: rec, months, hasPlanned: countMonths > 0 };
  };

  /**
   * Determines how many months early (0..3) a class-subject can realistically reach its final target
   * based on its actual beginning-of-year test ABC ("តេស្ដដើមឆ្នាំតាមថ្នាក់ជាក់ស្ដែង") relative to target ABC.
   *   - High early ABC (>= 65% of target ABC, or remaining ABC gap <= 18% of class): 3 months early
   *   - Moderate early ABC (35%–64% of target ABC, or remaining ABC gap <= 35% of class): 2 months early
   *   - Low early ABC (15%–34% of target ABC): 1 month early
   *   - Very low early ABC (< 15% of target ABC) or no early-year test scores: 0 months early (full trajectory)
   */
  function computeEarlyTargetLeadMonths({ hasActualEarly, earlyAbc, targetAbc, totalStudents, trajectoryLen }) {
    const L = Math.max(1, Math.round(Number(trajectoryLen) || 12));
    const maxLead = Math.min(3, Math.max(0, L - 4));
    if (maxLead <= 0 || !hasActualEarly || totalStudents <= 0) {
      return { leadMonths: 0, readinessRatio: 0, abcGapPct: 100 };
    }
    const eAbc = Math.max(0, Number(earlyAbc) || 0);
    const tAbc = Math.max(0, Number(targetAbc) || 0);
    const readinessRatio = tAbc > 0 ? Math.min(1, eAbc / tAbc) : 1;
    const abcGapPct = Math.max(0, ((tAbc - eAbc) / totalStudents) * 100);

    let rawLead = 0;
    if (eAbc >= tAbc || readinessRatio >= 0.65 || abcGapPct <= 18) {
      rawLead = 3;
    } else if (readinessRatio >= 0.35 || abcGapPct <= 35) {
      rawLead = 2;
    } else if (readinessRatio >= 0.15) {
      rawLead = 1;
    } else {
      rawLead = 0;
    }
    return {
      leadMonths: Math.min(maxLead, rawLead),
      readinessRatio,
      abcGapPct
    };
  }

  /**
   * Computes a pedagogically realistic, mathematically exact monthly forecast ("គ្រោង")
   * from baseline (ដើមឆ្នាំ) -> end-of-year target (ចំនួនសិស្ស) using Cumulative Survival Optimal-Transport.
   * Dynamically reaches the final target up to 2–3 months early based on the actual beginning-of-year test ABC
   * for each class & subject, then sustains the target through the remaining months.
   * Guaranteed invariants for EVERY generated month:
   *   - A, B, C, D, E, F are integers >= 0
   *   - A + B + C === ABC
   *   - D + E + F === DEF
   *   - ABC + DEF === totalStudents
   *   - ABC increases smoothly & monotonically; F decreases smoothly & monotonically; never plans regression.
   */
  AppProto.computeSmartClassMonthlyPlan = function (cb, { strategy = 'smart_balanced', horizon = '12_months', existingMonths = null } = {}) {
    const N = Math.max(0, Math.round(Number(cb && cb.totalStudents) || 0));
    const hzSpec = AI_PLAN_HORIZONS.find(h => h.id === horizon) || AI_PLAN_HORIZONS[0];
    const activeCount = hzSpec.activeCount;
    const L = hzSpec.fullTrajectoryLen;

    if (N <= 0) {
      const zeroMonths = {};
      for (let i = 0; i < activeCount; i++) {
        zeroMonths[ALL_MONTHS_ORDERED[i].key] = buildNormalizedMentionCounts({});
      }
      return {
        months: zeroMonths,
        leadMonths: 0,
        targetReachIdx: Math.max(0, L - 1),
        targetReachMonthKey: ALL_MONTHS_ORDERED[Math.max(0, L - 1)].key,
        targetReachMonthLabel: ALL_MONTHS_ORDERED[Math.max(0, L - 1)].label,
        earlyAbcReadinessPct: 0,
        aiSummary: 'មិនទាន់មានសិស្សក្នុងថ្នាក់'
      };
    }

    // 1. Determine starting baseline distribution (A..F summing to N)
    const hasActualEarly = Boolean(cb && cb.early && cb.early.hasAnyScore && cb.early.counts);
    let baseCounts;
    if (hasActualEarly) {
      baseCounts = reconcileMentionCounts(cb.early.counts, N, cb.target && cb.target.counts);
    } else {
      // No early-year test scores yet -> synthesize a realistic prior-year baseline
      const prevYear = Math.max(1, (Number(cb.classTargetYear) || 4) - 1);
      if ((Number(cb.classTargetYear) || 4) <= 1) {
        const y0 = apportionGroupCounts(N, GRADE_KEYS, { A: 1, B: 3, C: 6, D: 10, E: 20, F: 60 }, ['F', 'E', 'D', 'C', 'B', 'A']);
        baseCounts = buildNormalizedMentionCounts(y0);
      } else {
        baseCounts = this.computeTeacherPlanTargets(N, prevYear).counts;
      }
    }

    // 2. Determine target distribution (reconciled to N) and guarantee non-regression on cumulative survival
    const rawTargetCounts = (cb.target && cb.target.counts)
      ? reconcileMentionCounts(cb.target.counts, N)
      : this.computeTeacherPlanTargets(N, cb.classTargetYear || 4).counts;

    const sBase = countsToSurvival(baseCounts);
    const sTargetRaw = countsToSurvival(rawTargetCounts);
    // Pointwise max preserves monotonicity 0 <= S_A <= S_B <= S_C <= S_D <= S_E <= N
    // and guarantees we never plan for strong classes to drop below their baseline.
    const sTarget = sBase.map((v, i) => (i === 5 ? N : Math.max(v, sTargetRaw[i])));
    const effTargetCounts = survivalToCounts(sTarget, N);

    // 3. Determine early-achievement lead time (0..3 months early) from actual class-subject early-year ABC
    const leadInfo = computeEarlyTargetLeadMonths({
      hasActualEarly,
      earlyAbc: baseCounts.ABC,
      targetAbc: effTargetCounts.ABC,
      totalStudents: N,
      trajectoryLen: L
    });
    const leadMonths = leadInfo.leadMonths;
    const targetReachIdx = Math.max(0, (L - 1) - leadMonths);

    // Helper: shaped progress curve p(u) in [0, 1]
    const shapeProgress = (u, strat) => {
      const clamped = Math.max(0, Math.min(1, u));
      if (clamped <= 0) return 0;
      if (clamped >= 1) return 1;
      if (strat === 'early_boost') {
        return 1 - Math.pow(1 - clamped, 1.45);
      }
      if (strat === 's_curve') {
        const a = Math.pow(clamped, 1.6);
        const b = Math.pow(1 - clamped, 1.6);
        return a / (a + b);
      }
      return clamped; // smart_balanced & adaptive linear segment
    };

    // Build cumulative calendar weights over the ramp segment [0..targetReachIdx]
    const weights = ALL_MONTHS_ORDERED.slice(0, L).map(m => Number(m.weight) || 1);
    const reachTotalWeight = weights.slice(0, targetReachIdx + 1).reduce((acc, w) => acc + w, 0) || (targetReachIdx + 1);

    const monthsOut = {};

    // Check for latest actual monthly result when using 'adaptive' strategy
    let anchorIdx = -1;
    let anchorSurv = null;
    if (strategy === 'adaptive' && cb.monthlyActuals) {
      for (let i = 0; i < Math.min(activeCount, L) - 1; i++) {
        const mk = ALL_MONTHS_ORDERED[i].key;
        const mRes = cb.monthlyActuals[mk];
        if (mRes && mRes.hasAnyScore && mRes.counts) {
          anchorIdx = i;
          const actNorm = reconcileMentionCounts(mRes.counts, N, effTargetCounts);
          anchorSurv = countsToSurvival(actNorm);
        }
      }
    }

    // Generate months 0 .. activeCount - 1
    let cumW = 0;
    for (let i = 0; i < activeCount; i++) {
      const mk = ALL_MONTHS_ORDERED[i].key;
      if (i <= targetReachIdx) {
        cumW += weights[i] || 1;
      }
      const u = i >= targetReachIdx ? 1 : Math.min(1, cumW / reachTotalWeight);

      if (anchorIdx >= 0 && i <= anchorIdx && existingMonths && existingMonths[mk]) {
        // Keep previously planned past months intact (reconciled to N)
        monthsOut[mk] = reconcileMentionCounts(existingMonths[mk], N, effTargetCounts);
        continue;
      }

      if (anchorIdx >= 0 && i > anchorIdx && anchorSurv) {
        // Re-forecast remaining months from latest actual anchor -> target (respecting early targetReachIdx)
        const adaptEndIdx = anchorIdx < targetReachIdx ? targetReachIdx : (L - 1);
        const sTargetAfterAnchor = anchorSurv.map((v, k) => (k === 5 ? N : Math.max(v, sTarget[k])));
        let uRem = 1;
        if (i < adaptEndIdx) {
          const remWeights = weights.slice(anchorIdx + 1, adaptEndIdx + 1);
          const remTotalW = remWeights.reduce((acc, w) => acc + w, 0) || (adaptEndIdx - anchorIdx);
          const remCumW = weights.slice(anchorIdx + 1, i + 1).reduce((acc, w) => acc + w, 0);
          uRem = remTotalW > 0 ? Math.min(1, remCumW / remTotalW) : 1;
        }
        const sInterp = anchorSurv.map((v, k) => (k === 5 ? N : Math.round(v + uRem * (sTargetAfterAnchor[k] - v))));
        monthsOut[mk] = survivalToCounts(sInterp, N);
      } else if (i >= targetReachIdx) {
        // Target achieved early -> sustain exact target counts through remaining months
        monthsOut[mk] = buildNormalizedMentionCounts(effTargetCounts);
      } else {
        const p = shapeProgress(u, strategy);
        const sInterp = sBase.map((v, k) => (k === 5 ? N : Math.round(v + p * (sTarget[k] - v))));
        monthsOut[mk] = survivalToCounts(sInterp, N);
      }
    }

    const lastKey = ALL_MONTHS_ORDERED[activeCount - 1].key;
    const endC = monthsOut[lastKey] || effTargetCounts;
    const basePct = N > 0 ? Math.round((baseCounts.ABC / N) * 100) : 0;
    const endPct = N > 0 ? Math.round((endC.ABC / N) * 100) : 0;
    const reachMonthObj = ALL_MONTHS_ORDERED[targetReachIdx] || ALL_MONTHS_ORDERED[L - 1];
    const leadNote = leadMonths > 0
      ? ` • សម្រេចគោលដៅមុន ${leadMonths} ខែ (ខែ${reachMonthObj.label})`
      : ` • សម្រេចគោលដៅខែ${reachMonthObj.label}`;
    const aiSummary = `ABC: ${baseCounts.ABC} (${basePct}%) → ${endC.ABC} (${endPct}%) • F: ${baseCounts.F} → ${endC.F} នាក់${leadNote}`;
    return {
      months: monthsOut,
      leadMonths,
      targetReachIdx,
      targetReachMonthKey: reachMonthObj.key,
      targetReachMonthLabel: reachMonthObj.label,
      earlyAbcReadinessPct: Math.round(leadInfo.readinessRatio * 100),
      aiSummary
    };
  };

  /**
   * Builds the raw class blocks metadata (baseline, target, actuals) for a teacher entry.
   */
  AppProto.buildTeacherPlanClassBlocks = function (tEntry, { activeTargetYear, autoUpgradeClassTarget, autoFillMonthly }) {
    const isFemaleStu = (s) => {
      const g = String((s && s.gender) || '').trim();
      return g === 'ស្រី' || g === 'ស' || g.toUpperCase() === 'F';
    };

    return (tEntry.blocks || []).map(b => {
      const students = this.getClassStudentPlanActualStudents(b.className);
      const totalStudents = students.length;
      const femaleStudents = students.filter(isFemaleStu).length;
      const subObj = { code: b.subjectCode, name: b.subjectName, maxScore: b.maxScore };

      // Baseline (ដើមឆ្នាំ)
      const earlyRes = this.computeClassSubjectPeriodMentions(students, 'test_early', subObj, b.gradeKey, {
        treatMissingAsFIfTested: true
      });

      // Class target year auto-upgrade:
      // - Never downgrade below school activeTargetYear
      // - If early ABC > target ABC -> upgrade until target ABC >= early ABC (capped at Year 6)
      let classTargetYear = activeTargetYear;
      let targetCalc = this.computeTeacherPlanTargets(totalStudents, classTargetYear);
      if (autoUpgradeClassTarget && earlyRes.hasAnyScore && totalStudents > 0) {
        const earlyAbcCount = Number(earlyRes.counts.ABC) || 0;
        while (classTargetYear < MAX_DEFINED_TARGET_YEAR && earlyAbcCount > targetCalc.counts.ABC) {
          classTargetYear++;
          targetCalc = this.computeTeacherPlanTargets(totalStudents, classTargetYear);
        }
      }

      // Monthly actuals (12 months, supporting both m01..m12 and jan..dec)
      const monthlyActuals = {};
      if (autoFillMonthly) {
        QUARTER_MONTHS.forEach(q => {
          q.months.forEach(m => {
            const mRes = this.computeClassSubjectPeriodMentions(students, m.periodKeys || [m.key], subObj, b.gradeKey, {
              treatMissingAsFIfTested: true
            });
            monthlyActuals[m.key] = mRes;
          });
        });
      }

      // Resolved saved monthly planned counts (reconciled to exact totalStudents)
      const plannedInfo = this.getResolvedClassMonthlyPlanned(
        tEntry.id,
        b.className,
        b.subjectCode,
        totalStudents,
        targetCalc.counts
      );

      return {
        teacherId: tEntry.id,
        blockKey: this.makeTeacherPlanBlockKey(tEntry.id, b.className, b.subjectCode),
        className: b.className,
        gradeKey: b.gradeKey,
        subjectCode: b.subjectCode,
        subjectName: b.subjectName,
        maxScore: b.maxScore,
        totalStudents,
        femaleStudents,
        early: earlyRes,
        classTargetYear,
        target: targetCalc,
        monthlyActuals,
        monthlyPlanned: plannedInfo.months,
        plannedRecord: plannedInfo.record,
        hasPlanned: plannedInfo.hasPlanned
      };
    });
  };

  /**
   * Direct browser fallback call to Gemini 2.5 Flash if server endpoint is unavailable
   * and the user has a Gemini API key saved in localStorage.
   */
  AppProto.callGeminiTeacherPlanDirect = async function (payload) {
    let apiKey = '';
    try { apiKey = (localStorage.getItem('sms_gemini_api_key') || '').trim(); } catch (_) { }
    if (!apiKey) return null;

    const promptText = [
      'You are an expert Cambodian MoEYS GEIP Pedagogical Planner.',
      'Generate realistic monthly planned student counts ("គ្រោង") for each class across the requested months.',
      'STRICT MATHEMATICAL RULES FOR EVERY CLASS AND EVERY MONTH:',
      '1. Each month must have non-negative integer counts for keys A, B, C, D, E, F.',
      '2. A + B + C + D + E + F MUST EQUAL totalStudents EXACTLY.',
      '3. Progression from baseline (early) to end-of-year target should be smooth and pedagogically realistic for Cambodia (April has Khmer New Year so progress in apr is slightly smaller; F should decrease steadily toward target F; ABC should increase steadily toward target ABC).',
      '4. Never plan for ABC to decrease below baseline ABC.',
      '5. EARLY TARGET ACHIEVEMENT: Respect each class\'s earlyLeadMonths and targetReachMonth (calculated from its actual beginning-of-year test ABC vs target ABC — classes with stronger early ABC reach the final target 2–3 months early). Reach the exact target distribution (or better if baseline already exceeded target) by targetReachMonth, and sustain that target distribution across all remaining months after targetReachMonth.',
      '6. Return ONLY valid JSON with shape: { "classes": [ { "blockKey": "...", "aiSummary": "short Khmer summary", "months": { "dec": {"A":0,"B":0,"C":0,"D":0,"E":0,"F":0}, ... } } ], "teacherNote": "1 concise Khmer pedagogical recommendation sentence" }.',
      'INPUT DATA:',
      JSON.stringify(payload)
    ].join('\n');

    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json'
        }
      })
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    const rawText = json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts && json.candidates[0].content.parts[0] && json.candidates[0].content.parts[0].text;
    if (!rawText) return null;
    const cleaned = String(rawText).replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    return JSON.parse(cleaned);
  };

  /**
   * Runs AI Auto-Planning (either built-in Smart AI Engine or Google Gemini 2.5 Flash with strict math verification)
   * for the currently selected teacher (or all assigned teachers in Smart AI mode).
   */
  AppProto.runAutoAiTeacherPlan = async function ({ useGemini = false, singleBlockKey = null } = {}) {
    const ui = this.collectTeacherPlanInputsFromDom();
    if (ui.aiRunning) return;

    const scope = this.getTeacherPlanReportScope();
    const catalog = this.getScopedTeacherPlanCatalog(scope);
    const activeTargetYear = this.normalizeTeacherPlanTargetYear(ui.targetYear);
    const strategy = ui.aiStrategy || 'smart_balanced';
    const horizon = ui.aiHorizon || '12_months';
    const hzSpec = AI_PLAN_HORIZONS.find(h => h.id === horizon) || AI_PLAN_HORIZONS[0];

    let targetTeachers;
    if (ui.teacherId === 'ALL_ASSIGNED') {
      if (useGemini) {
        this.showToast('សូមជ្រើសរើសគ្រូម្នាក់សម្រាប់ Gemini AI វិភាគស៊ីជម្រៅ ឬប្រើ «AI គ្រោងស្វ័យប្រវត្តិ» សម្រាប់គ្រូទាំងអស់!', 'warning');
        return;
      }
      targetTeachers = catalog.filter(t => t.blocks.length > 0);
    } else {
      const found = catalog.find(t => t.id === ui.teacherId);
      targetTeachers = found && found.blocks.length > 0 ? [found] : [];
    }

    if (!targetTeachers.length) {
      this.showToast('មិនមានថ្នាក់បង្រៀនសម្រាប់គ្រោងទេ! សូមពិនិត្យការចាត់តាំងគ្រូបង្រៀនជាមុនសិន។', 'warning');
      return;
    }

    const store = this.getTeacherTeachingPlanYearStore();
    const nowIso = new Date().toISOString();

    ui.aiRunning = true;
    ui.lastAiMessage = useGemini ? 'កំពុងភ្ជាប់ Google Gemini AI ដើម្បីវិភាគ និងគ្រោងចំនួនសិស្ស...' : 'កំពុងគណនាផែនការគ្រោងដោយ AI...';
    this.renderTeacherPlanOptionsView();

    let geminiUsed = false;
    let geminiFallbackReason = '';
    let plannedBlocksCount = 0;
    let geminiTeacherNote = '';

    try {
      for (const tEntry of targetTeachers) {
        let blocks = this.buildTeacherPlanClassBlocks(tEntry, {
          activeTargetYear,
          autoUpgradeClassTarget: ui.autoUpgradeClassTarget,
          autoFillMonthly: true
        });
        if (singleBlockKey) {
          blocks = blocks.filter(cb => cb.blockKey === singleBlockKey);
        }
        if (!blocks.length) continue;

        // Always compute mathematically exact Smart AI baselines first (also serves as reference/fallback for Gemini)
        const smartByBlockKey = {};
        blocks.forEach(cb => {
          const existingRec = store[cb.blockKey];
          smartByBlockKey[cb.blockKey] = this.computeSmartClassMonthlyPlan(cb, {
            strategy,
            horizon,
            existingMonths: existingRec && existingRec.months
          });
        });

        let geminiMap = null;
        if (useGemini) {
          const activeMonths = ALL_MONTHS_ORDERED.slice(0, hzSpec.activeCount).map(m => ({ key: m.key, label: m.label }));
          const reqPayload = {
            teacherName: tEntry.name,
            academicYear: this.activeYear || '2026-2027',
            strategy,
            horizon,
            fullTrajectoryLen: hzSpec.fullTrajectoryLen,
            activeMonths,
            classes: blocks.map(cb => {
              const sm = smartByBlockKey[cb.blockKey] || {};
              return {
                blockKey: cb.blockKey,
                className: cb.className,
                subjectName: cb.subjectName,
                subjectCode: cb.subjectCode,
                totalStudents: cb.totalStudents,
                targetYear: cb.classTargetYear,
                baseline: cb.early && cb.early.hasAnyScore ? cb.early.counts : null,
                target: cb.target.counts,
                earlyLeadMonths: sm.leadMonths || 0,
                targetReachMonth: sm.targetReachMonthKey || '',
                monthlyActuals: Object.entries(cb.monthlyActuals || {}).reduce((acc, [mk, mr]) => {
                  if (mr && mr.hasAnyScore) acc[mk] = mr.counts;
                  return acc;
                }, {})
              };
            })
          };

          // 1. Try local server endpoint /api/ai-teacher-plan (uses data/ai_stt_config.json geminiApiKey safely)
          try {
            let localKey = '';
            try { localKey = (localStorage.getItem('sms_gemini_api_key') || '').trim(); } catch (_) { }
            const srvResp = await fetch('/api/ai-teacher-plan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...reqPayload, geminiApiKey: localKey })
            });
            if (srvResp.ok) {
              const srvData = await srvResp.json();
              if (srvData && srvData.status === 'ok' && srvData.plan && Array.isArray(srvData.plan.classes)) {
                geminiMap = new Map();
                srvData.plan.classes.forEach(item => {
                  if (item && item.blockKey) geminiMap.set(item.blockKey, item);
                });
                if (srvData.plan.teacherNote) geminiTeacherNote = String(srvData.plan.teacherNote).trim();
                geminiUsed = true;
              } else if (srvData && srvData.reason) {
                geminiFallbackReason = srvData.reason;
              }
            } else if (srvResp.status === 404 || srvResp.status === 405 || srvResp.status === 501) {
              // 2. Older server.py still running -> try direct browser Gemini API call if key exists in localStorage
              const directPlan = await this.callGeminiTeacherPlanDirect(reqPayload);
              if (directPlan && Array.isArray(directPlan.classes)) {
                geminiMap = new Map();
                directPlan.classes.forEach(item => {
                  if (item && item.blockKey) geminiMap.set(item.blockKey, item);
                });
                if (directPlan.teacherNote) geminiTeacherNote = String(directPlan.teacherNote).trim();
                geminiUsed = true;
              } else {
                geminiFallbackReason = 'no_direct_key';
              }
            } else {
              geminiFallbackReason = `http_${srvResp.status}`;
            }
          } catch (err) {
            // Network/server error -> try direct Gemini fallback if online & key in localStorage
            try {
              const directPlan = await this.callGeminiTeacherPlanDirect(reqPayload);
              if (directPlan && Array.isArray(directPlan.classes)) {
                geminiMap = new Map();
                directPlan.classes.forEach(item => {
                  if (item && item.blockKey) geminiMap.set(item.blockKey, item);
                });
                if (directPlan.teacherNote) geminiTeacherNote = String(directPlan.teacherNote).trim();
                geminiUsed = true;
              } else {
                geminiFallbackReason = err && err.message ? err.message : 'offline';
              }
            } catch (_) {
              geminiFallbackReason = 'offline';
            }
          }
        }

        // Save strictly reconciled months into store
        blocks.forEach(cb => {
          const smartRes = smartByBlockKey[cb.blockKey];
          const gemItem = geminiMap ? geminiMap.get(cb.blockKey) : null;
          const finalMonths = {};

          for (let i = 0; i < hzSpec.activeCount; i++) {
            const mk = ALL_MONTHS_ORDERED[i].key;
            const smartMonth = smartRes.months[mk] || cb.target.counts;
            if (gemItem && gemItem.months && gemItem.months[mk]) {
              // Strict math reconciliation guarantees Gemini output ALWAYS sums to exact totalStudents
              finalMonths[mk] = reconcileMentionCounts(gemItem.months[mk], cb.totalStudents, smartMonth);
            } else {
              finalMonths[mk] = reconcileMentionCounts(smartMonth, cb.totalStudents, cb.target.counts);
            }
          }

          store[cb.blockKey] = {
            teacherId: tEntry.id,
            className: cb.className,
            subjectCode: cb.subjectCode,
            subjectName: cb.subjectName,
            targetYear: cb.classTargetYear,
            totalStudents: cb.totalStudents,
            strategy: geminiUsed && gemItem ? 'gemini' : strategy,
            horizon,
            source: geminiUsed && gemItem ? 'gemini_ai' : 'smart_ai',
            earlyLeadMonths: smartRes.leadMonths || 0,
            targetReachMonth: smartRes.targetReachMonthKey || '',
            aiSummary: (gemItem && gemItem.aiSummary) ? String(gemItem.aiSummary).trim() : smartRes.aiSummary,
            updatedAt: nowIso,
            months: finalMonths
          };
          plannedBlocksCount++;
        });
      }

      ui.showPlannedMonthly = true;
      if (geminiTeacherNote) {
        ui.lastAiNoteSuggestion = geminiTeacherNote;
      }

      const engineLabel = useGemini
        ? (geminiUsed ? '🌟 Gemini 2.5 Flash AI' : '⚡ Smart AI (ប្រើ Offline Fallback)')
        : '🤖 Smart AI Engine';
      ui.lastAiMessage = `${engineLabel} បានគ្រោងចំនួនសិស្សរួចរាល់ ${plannedBlocksCount} ថ្នាក់ (${hzSpec.label}) • ផ្ទៀងផ្ទាត់បូកគ្រប់ ១០០%`;

      if (typeof this.saveState === 'function') {
        this.saveState(true);
      }

      if (useGemini && !geminiUsed && geminiFallbackReason) {
        this.showToast(`បានគ្រោងរួចរាល់ ${plannedBlocksCount} ថ្នាក់ដោយ Smart AI (Gemini មិនអាចភ្ជាប់បាន៖ ${geminiFallbackReason})`, 'info');
      } else {
        this.showToast(`✅ ${engineLabel} បានគ្រោងចំនួនសិស្ស ${plannedBlocksCount} ថ្នាក់ ត្រឹមត្រូវ ១០០%!`, 'success');
      }
    } finally {
      ui.aiRunning = false;
      this.renderTeacherPlanOptionsView();
      if (typeof this.previewReport === 'function') {
        this.previewReport({ scroll: false });
      }
    }
  };

  /**
   * Clears saved AI planned counts for the selected teacher (or all assigned teachers).
   */
  AppProto.clearAiTeacherPlans = function (singleBlockKey = null) {
    const ui = this.collectTeacherPlanInputsFromDom();
    const scope = this.getTeacherPlanReportScope();
    const store = this.getTeacherTeachingPlanYearStore();
    let removed = 0;

    if (singleBlockKey) {
      if (store[singleBlockKey]) {
        delete store[singleBlockKey];
        removed = 1;
      }
    } else if (ui.teacherId === 'ALL_ASSIGNED') {
      if (scope.isFiltered) {
        const scopedCatalog = this.getScopedTeacherPlanCatalog(scope);
        const scopedKeys = new Set();
        scopedCatalog.forEach(t => {
          (t.blocks || []).forEach(b => {
            scopedKeys.add(this.makeTeacherPlanBlockKey(t.id, b.className, b.subjectCode));
          });
        });
        scopedKeys.forEach(k => {
          if (store[k]) {
            delete store[k];
            removed++;
          }
        });
      } else {
        const keys = Object.keys(store);
        removed = keys.length;
        keys.forEach(k => delete store[k]);
      }
    } else if (ui.teacherId) {
      const scopedCatalog = this.getScopedTeacherPlanCatalog(scope);
      const tEntry = scopedCatalog.find(t => t.id === ui.teacherId);
      if (scope.isFiltered && tEntry) {
        (tEntry.blocks || []).forEach(b => {
          const k = this.makeTeacherPlanBlockKey(tEntry.id, b.className, b.subjectCode);
          if (store[k]) {
            delete store[k];
            removed++;
          }
        });
      } else {
        const prefix = `${String(ui.teacherId).trim()}__`;
        Object.keys(store).forEach(k => {
          if (k.startsWith(prefix)) {
            delete store[k];
            removed++;
          }
        });
      }
    }

    ui.lastAiMessage = removed > 0 ? `បានសម្អាតចំនួនគ្រោងចំនួន ${removed} ថ្នាក់រួចរាល់` : '';
    ui.lastAiNoteSuggestion = '';
    if (typeof this.saveState === 'function') this.saveState(true);
    this.renderTeacherPlanOptionsView();
    const pCard = document.getElementById('reportPreviewCard');
    if (pCard && pCard.style.display !== 'none' && typeof this.previewReport === 'function') {
      this.previewReport({ scroll: false });
    }
    this.showToast(
      removed > 0 ? `🗑️ បានសម្អាតចំនួនគ្រោង (${removed} ថ្នាក់) រួចរាល់!` : 'មិនមានទិន្នន័យគ្រោងសម្រាប់សម្អាតទេ។',
      removed > 0 ? 'success' : 'info'
    );
  };

  /**
   * Renders the collapsible inline manual editor for fine-tuning monthly planned ("គ្រោង") numbers.
   */
  AppProto.buildTeacherPlanEditorHtml = function (selectedEntry, ui, activeTargetYear) {
    if (!ui.editorOpen || !selectedEntry || !selectedEntry.blocks.length) return '';
    const esc = (v) => this.escapeReportHtml(v);
    const blocks = this.buildTeacherPlanClassBlocks(selectedEntry, {
      activeTargetYear,
      autoUpgradeClassTarget: ui.autoUpgradeClassTarget,
      autoFillMonthly: false
    });
    if (!blocks.length) return '';

    if (!ui.editorClassKey || !blocks.some(b => b.blockKey === ui.editorClassKey)) {
      ui.editorClassKey = blocks[0].blockKey;
    }
    const cb = blocks.find(b => b.blockKey === ui.editorClassKey) || blocks[0];
    const store = this.getTeacherTeachingPlanYearStore();
    const savedRec = store[cb.blockKey];
    const rawMonths = (savedRec && savedRec.months) ? savedRec.months : {};
    const N = cb.totalStudents;

    const clsOptions = blocks.map(b => {
      const hasP = b.hasPlanned ? '✅' : '⚪';
      return `<option value="${esc(b.blockKey)}" ${b.blockKey === cb.blockKey ? 'selected' : ''}>${hasP} ថ្នាក់ ${esc(b.className)} — ${esc(b.subjectName)} (${b.totalStudents} នាក់ • គោលដៅ${esc(GEIP_TARGET_YEARS[b.classTargetYear].label)})</option>`;
    }).join('');

    const headerCells = [
      '<th style="padding:5px 6px; border:1px solid #cbd5e1; background:#e2e8f0; min-width:52px;">និទ្ទេស</th>',
      '<th style="padding:5px 4px; border:1px solid #cbd5e1; background:#fef2f2; color:#b91c1c; min-width:44px;">ដើមឆ្នាំ</th>',
      ...ALL_MONTHS_ORDERED.map(m => `<th style="padding:5px 3px; border:1px solid #cbd5e1; background:#eff6ff; color:#1d4ed8; min-width:44px;">${esc(m.label)}</th>`),
      '<th style="padding:5px 4px; border:1px solid #cbd5e1; background:#dcfce7; color:#166534; min-width:50px;">ចុងឆ្នាំ</th>'
    ].join('');

    const gradeRows = GRADE_KEYS.map(g => {
      const earlyVal = cb.early && cb.early.hasAnyScore ? cb.early.counts[g] : '';
      const targetVal = cb.target.counts[g];
      const monthInputs = ALL_MONTHS_ORDERED.map(m => {
        const mObj = rawMonths[m.key];
        const v = (mObj && mObj[g] !== undefined && mObj[g] !== null && mObj[g] !== '') ? mObj[g] : '';
        return `<td style="padding:2px; border:1px solid #cbd5e1; background:#fff;">
          <input type="number" min="0" max="${N}" class="tp-edit-cell"
            data-bkey="${esc(cb.blockKey)}" data-mkey="${esc(m.key)}" data-grade="${g}"
            value="${v === '' ? '' : esc(v)}"
            style="width:40px; text-align:center; padding:3px 2px; border:1px solid #e2e8f0; border-radius:4px; font-size:0.8rem; color:#1d4ed8; font-weight:600;">
        </td>`;
      }).join('');
      return `<tr>
        <td style="padding:4px; border:1px solid #cbd5e1; font-weight:700; background:#f8fafc;">${g}</td>
        <td style="padding:4px; border:1px solid #cbd5e1; color:#dc2626; font-weight:600; background:#fff7f7;">${earlyVal === '' ? '—' : earlyVal}</td>
        ${monthInputs}
        <td style="padding:4px; border:1px solid #cbd5e1; color:#166534; font-weight:700; background:#f0fdf4;">${targetVal}</td>
      </tr>`;
    }).join('');

    const buildSummaryCalcRow = (rowKey, labelBg, labelColor) => {
      const earlyVal = cb.early && cb.early.hasAnyScore ? cb.early.counts[rowKey] : (rowKey === 'សរុប' ? N : '');
      const targetVal = cb.target.counts[rowKey];
      const monthCells = ALL_MONTHS_ORDERED.map(m => {
        const mObj = rawMonths[m.key];
        const hasAny = mObj && GRADE_KEYS.some(g => mObj[g] !== undefined && mObj[g] !== null && mObj[g] !== '');
        if (!hasAny) {
          return `<td class="tp-edit-sum" data-mkey="${esc(m.key)}" data-row="${esc(rowKey)}" style="padding:4px; border:1px solid #cbd5e1; color:#94a3b8; font-size:0.78rem;">—</td>`;
        }
        const norm = buildNormalizedMentionCounts(mObj);
        const val = norm[rowKey];
        const isMismatch = (rowKey === 'សរុប' && val !== N);
        const cellStyle = isMismatch
          ? 'background:#fee2e2; color:#b91c1c; font-weight:800;'
          : `background:${labelBg}; color:${labelColor}; font-weight:700;`;
        return `<td class="tp-edit-sum" data-mkey="${esc(m.key)}" data-row="${esc(rowKey)}" style="padding:4px; border:1px solid #cbd5e1; ${cellStyle}" title="${isMismatch ? `មិនគ្រប់ចំនួនសិស្ស (${val}/${N})` : 'គ្រប់ចំនួនត្រឹមត្រូវ'}">${val}${isMismatch ? '!' : ''}</td>`;
      }).join('');
      return `<tr>
        <td style="padding:4px; border:1px solid #cbd5e1; font-weight:700; background:${labelBg}; color:${labelColor};">${esc(rowKey)}</td>
        <td style="padding:4px; border:1px solid #cbd5e1; color:#dc2626; font-weight:700; background:#fff7f7;">${earlyVal === '' ? '—' : earlyVal}</td>
        ${monthCells}
        <td style="padding:4px; border:1px solid #cbd5e1; color:#166534; font-weight:700; background:#f0fdf4;">${targetVal}</td>
      </tr>`;
    };

    return `
      <div style="border:1.5px solid #c7d2fe; border-radius:10px; background:#ffffff; padding:12px; display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; flex:1;">
            <span style="font-weight:700; font-size:0.85rem; color:#312e81;"><i class="ri-edit-box-line"></i> កែសម្រួលចំនួន «គ្រោង» តាមខែ៖</span>
            <select id="tpEditorClassSelect" style="padding:6px 9px; border:1px solid #a5b4fc; border-radius:6px; font-family:inherit; font-size:0.83rem; background:#f8fafc; min-width:250px;">
              ${clsOptions}
            </select>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            <button type="button" id="btnTpEditorAiOne" style="background:#4f46e5; color:#fff; border:none; padding:5px 10px; border-radius:6px; font-size:0.8rem; font-weight:600; cursor:pointer;">🤖 AI គ្រោងថ្នាក់នេះ</button>
            <button type="button" id="btnTpEditorFixSums" style="background:#0f766e; color:#fff; border:none; padding:5px 10px; border-radius:6px; font-size:0.8rem; font-weight:600; cursor:pointer;">⚖️ សម្រួលឲ្យគ្រប់ ${N} នាក់</button>
            <button type="button" id="btnTpEditorClearOne" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; padding:5px 9px; border-radius:6px; font-size:0.8rem; font-weight:600; cursor:pointer;">🗑️ សម្អាតថ្នាក់នេះ</button>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; text-align:center; font-size:0.8rem;">
            <thead><tr>${headerCells}</tr></thead>
            <tbody>
              ${gradeRows}
              ${buildSummaryCalcRow('ABC', '#eff6ff', '#1d4ed8')}
              ${buildSummaryCalcRow('DEF', '#fff7ed', '#c2410c')}
              ${buildSummaryCalcRow('សរុប', '#f1f5f9', '#0f172a')}
            </tbody>
          </table>
        </div>
        <div style="font-size:0.77rem; color:#64748b;">
          💡 លោកគ្រូ/អ្នកគ្រូអាចកែលេខ A–F តាមខែណាមួយក៏បាន ហើយ ABC, DEF និងសរុបនឹងគណនាស្វ័យប្រវត្តិភ្លាមៗ (សិស្សសរុបក្នុងថ្នាក់ = <strong>${N} នាក់</strong>)។
        </div>
      </div>`;
  };

  /**
   * Renders the Teacher Teaching Plan Options Panel inside #teacherPlanOptionsBlock
   */
  AppProto.renderTeacherPlanOptionsView = function () {
    const block = document.getElementById('teacherPlanOptionsBlock');
    if (!block) return;

    const esc = (v) => this.escapeReportHtml(v);
    const ui = this.getTeacherPlanUiState();
    const scope = this.getTeacherPlanReportScope();
    const catalog = this.getScopedTeacherPlanCatalog(scope);
    const assignedTeachers = catalog.filter(t => t.blocks.length > 0);

    // Ensure valid default selected teacher within the active grade/class scope
    const validIds = new Set(catalog.map(t => t.id));
    if (!ui.teacherId || (ui.teacherId !== 'ALL_ASSIGNED' && !validIds.has(ui.teacherId))) {
      ui.teacherId = assignedTeachers.length > 0
        ? assignedTeachers[0].id
        : (catalog.length > 0 ? catalog[0].id : '');
    }
    if (ui.teacherId === 'ALL_ASSIGNED' && assignedTeachers.length === 0) {
      ui.teacherId = catalog.length > 0 ? catalog[0].id : '';
    }

    const activeTargetYear = this.normalizeTeacherPlanTargetYear(ui.targetYear);
    const displayYears = this.getTeacherPlanDisplayYears(activeTargetYear);
    const usedEarlierYears = displayYears[0] < activeTargetYear;
    const rangeSummaryLbl = displayYears.map(y => GEIP_TARGET_YEARS[y].label).join(', ');
    const yearSummaryNote = usedEarlierYears
      ? `បង្ហាញ <strong>${this.toKhmerNum(displayYears.length)}ឆ្នាំ</strong> (${rangeSummaryLbl}) — <em>គោលដៅកំពុងអនុវត្ត៖ ${GEIP_TARGET_YEARS[activeTargetYear].label} (យកឆ្នាំគោលដៅចាស់បំពេញឲ្យគ្រប់ ៣ឆ្នាំ)</em>`
      : `បង្ហាញ <strong>${this.toKhmerNum(displayYears.length)}ឆ្នាំ</strong> (${rangeSummaryLbl})`;

    const targetYearOptionsHtml = [1, 2, 3, 4, 5, 6].map(y => {
      const yrs = this.getTeacherPlanDisplayYears(y);
      const spec = GEIP_TARGET_YEARS[y];
      const rangeLbl = yrs.map(n => GEIP_TARGET_YEARS[n].label).join(', ');
      const countLbl = `${this.toKhmerNum(yrs.length)}ឆ្នាំ`;
      return `<option value="${y}" ${y === activeTargetYear ? 'selected' : ''}>គោលដៅ ${spec.label} — បង្ហាញ ${countLbl} (${rangeLbl}) • ABC ${spec.ABC}%</option>`;
    }).join('');

    const q = String(ui.searchQuery || '').trim().toLowerCase();
    const filteredCatalog = q
      ? catalog.filter(t =>
        String(t.name).toLowerCase().includes(q) ||
        String(t.phone).toLowerCase().includes(q) ||
        String(t.subjectSummary).toLowerCase().includes(q)
      )
      : catalog;

    const allAssignedOptionText = scope.isFiltered
      ? `-- បោះពុម្ពគ្រូទាំងអស់នៃ ${scope.scopeLabel} (${assignedTeachers.length} នាក់) --`
      : `-- គ្រូមុខវិជ្ជាទាំងអស់ដែលបានចាត់តាំង (${assignedTeachers.length} នាក់) --`;

    const teacherOptionsHtml = [
      assignedTeachers.length > 0
        ? `<option value="ALL_ASSIGNED" ${ui.teacherId === 'ALL_ASSIGNED' ? 'selected' : ''}>${esc(allAssignedOptionText)}</option>`
        : '',
      ...(filteredCatalog.length > 0
        ? filteredCatalog.map(t => {
          const clsTag = t.blocks.length > 0
            ? `${t.blocks.length} ថ្នាក់ (${t.subjectSummary})`
            : 'មិនទាន់ចាត់តាំងថ្នាក់';
          return `<option value="${esc(t.id)}" ${t.id === ui.teacherId ? 'selected' : ''}>${esc(t.name)} — ${esc(clsTag)}</option>`;
        })
        : ['<option value="">-- មិនមានគ្រូបង្រៀនក្នុងកម្រិតថ្នាក់នេះទេ --</option>'])
    ].join('');

    // Build compact reference preview table of selected target years
    const refTableHtml = `
      <div style="overflow-x:auto; border:1.5px solid #93c5fd; border-radius:10px; background:#fff; box-shadow:0 1px 4px rgba(37,99,235,0.08);">
        <table style="width:100%; border-collapse:collapse; font-size:0.84rem; text-align:center; line-height:1.55;">
          <thead>
            <tr style="background:#dbeafe; color:#1e3a8a;">
              <th style="padding:8px 10px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; min-width:136px; text-align:left; font-weight:800;">ឆ្នាំគោលដៅ (៣ឆ្នាំ)</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#047857; font-weight:800;">A</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#0369a1; font-weight:800;">B</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#1d4ed8; font-weight:800;">C</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#b45309; font-weight:800;">D</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#c2410c; font-weight:800;">E</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #93c5fd; color:#dc2626; font-weight:800;">F</th>
              <th style="padding:8px 9px; border-bottom:1.5px solid #7dd3fc; border-right:1px solid #bfdbfe; background:#e0f2fe; color:#0369a1; font-weight:800;">ABC</th>
              <th style="padding:8px 9px; border-bottom:1.5px solid #fda4af; background:#ffe4e6; color:#be123c; font-weight:800;">DEF</th>
            </tr>
          </thead>
          <tbody>
            ${displayYears.map((y, idx) => {
              const s = GEIP_TARGET_YEARS[y];
              const isCurrent = y === activeTargetYear;
              const rowBg = isCurrent ? '#eff6ff' : (idx % 2 === 1 ? '#f8fafc' : '#ffffff');
              const rowBorder = isCurrent ? 'border-left:4px solid #2563eb;' : '';
              return `
                <tr style="background:${rowBg}; ${isCurrent ? 'font-weight:700;' : ''}">
                  <td style="padding:7px 10px; border-bottom:1px solid #e2e8f0; border-right:1px solid #cbd5e1; text-align:left; ${rowBorder}">
                    <span style="color:${isCurrent ? '#1e3a8a' : '#0f172a'}; font-weight:${isCurrent ? '800' : '600'};">${esc(s.label)}</span>
                    ${isCurrent ? '<span style="font-size:0.72rem; background:#2563eb; color:#fff; padding:1px 7px; border-radius:999px; margin-left:6px; font-weight:700;">★ កំពុងអនុវត្ត</span>' : ''}
                  </td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#047857; font-weight:600;">${s.A}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#0369a1; font-weight:600;">${s.B}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#1d4ed8; font-weight:600;">${s.C}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#b45309; font-weight:600;">${s.D}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#c2410c; font-weight:600;">${s.E}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #cbd5e1; color:#dc2626; font-weight:600;">${s.F}%</td>
                  <td style="padding:7px 9px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; background:${isCurrent ? '#dbeafe' : '#f0f9ff'}; color:#0369a1; font-weight:800;">${s.ABC}%</td>
                  <td style="padding:7px 9px; border-bottom:1px solid #e2e8f0; background:${isCurrent ? '#fecdd3' : '#fff1f2'}; color:#be123c; font-weight:800;">${s.DEF}%</td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;

    const selectedEntry = catalog.find(t => t.id === ui.teacherId);
    const selGender = selectedEntry ? formatTeacherGenderInfo(selectedEntry.gender) : null;
    const teacherSelectLabel = scope.isFiltered
      ? `ជ្រើសរើសគ្រូមុខវិជ្ជា (${assignedTeachers.length} នាក់ • ${scope.scopeLabel})`
      : `ជ្រើសរើសគ្រូមុខវិជ្ជា (${assignedTeachers.length} នាក់មានថ្នាក់បង្រៀន)`;

    const teacherBadge = ui.teacherId === 'ALL_ASSIGNED'
      ? `<span>បានជ្រើសរើស៖ <strong>${scope.isFiltered ? `គ្រូទាំងអស់នៃ ${esc(scope.scopeLabel)} (${assignedTeachers.length} នាក់)` : `គ្រូទាំងអស់ (${assignedTeachers.length} នាក់)`}</strong> — អាចបោះពុម្ព/នាំចេញ Excel បានភ្លាម</span>`
      : (selectedEntry
        ? `<span>គ្រូ៖ <strong>${esc(selectedEntry.name)}</strong> • ភេទ៖ <strong>${esc(selGender ? selGender.label : '—')}</strong> • ទូរស័ព្ទ៖ <strong>${esc(selectedEntry.phone || '—')}</strong> • ចំនួនថ្នាក់បង្រៀន៖ <strong>${selectedEntry.blocks.length} ថ្នាក់</strong> ${selectedEntry.subjectSummary ? `(${esc(selectedEntry.subjectSummary)})` : ''}</span>`
        : `<span style="color:#b45309;">${scope.isFiltered ? `មិនមានគ្រូបង្រៀនក្នុង ${esc(scope.scopeLabel)} ទេ! សូមពិនិត្យការចាត់តាំងគ្រូបង្រៀន ឬជ្រើសរើស «ទាំងអស់»។` : 'មិនទាន់មានទិន្នន័យចាត់តាំងគ្រូមុខវិជ្ជាទេ! សូមចូលទៅ «ការចាត់តាំងគ្រូបង្រៀន» ជាមុនសិន។'}</span>`);

    // Compute AI planning status summary for selected teacher(s)
    const store = this.getTeacherTeachingPlanYearStore();
    let totalBlocksScope = 0;
    let plannedBlocksScope = 0;
    const scopeTeachers = ui.teacherId === 'ALL_ASSIGNED'
      ? assignedTeachers
      : (selectedEntry ? [selectedEntry] : []);
    scopeTeachers.forEach(t => {
      (t.blocks || []).forEach(b => {
        totalBlocksScope++;
        const k = this.makeTeacherPlanBlockKey(t.id, b.className, b.subjectCode);
        if (store[k] && store[k].months && Object.keys(store[k].months).length > 0) {
          plannedBlocksScope++;
        }
      });
    });

    const aiStatusBadge = plannedBlocksScope > 0
      ? `<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 9px; border-radius:999px; background:#dcfce7; color:#166534; font-weight:700; font-size:0.78rem;">✅ បានគ្រោង ${plannedBlocksScope}/${totalBlocksScope} ថ្នាក់ (បូកគ្រប់ ១០០%)</span>`
      : `<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 9px; border-radius:999px; background:#f1f5f9; color:#475569; font-weight:600; font-size:0.78rem;">⚪ មិនទាន់គ្រោងចំនួនតាមខែទេ</span>`;

    const aiStrategyOptions = AI_PLAN_STRATEGIES.map(s =>
      `<option value="${esc(s.id)}" ${s.id === ui.aiStrategy ? 'selected' : ''}>${esc(s.label)}</option>`
    ).join('');

    const aiHorizonOptions = AI_PLAN_HORIZONS.map(h =>
      `<option value="${esc(h.id)}" ${h.id === ui.aiHorizon ? 'selected' : ''}>${esc(h.label)}</option>`
    ).join('');

    const isAllMode = ui.teacherId === 'ALL_ASSIGNED';
    const editorDrawerHtml = !isAllMode ? this.buildTeacherPlanEditorHtml(selectedEntry, ui, activeTargetYear) : '';

    const aiPanelHtml = `
      <div style="display:flex; flex-direction:column; gap:10px; padding:12px 14px; background:linear-gradient(135deg, #f5f3ff 0%, #eff6ff 100%); border:1.5px solid #c7d2fe; border-radius:10px;">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="font-weight:800; font-size:0.9rem; color:#3730a3;">
              <i class="ri-sparkling-2-fill" style="color:#7c3aed;"></i> AI គ្រោងចំនួនសិស្សតាមខែស្វ័យប្រវត្តិ (ប៊ិកខៀវ «គ្រោង»)
            </span>
            ${aiStatusBadge}
          </div>
          <label class="report-check" style="margin:0; font-size:0.83rem; color:#1e3a8a;">
            <input type="checkbox" id="chkTpShowPlannedMonthly" ${ui.showPlannedMonthly !== false ? 'checked' : ''}>
            <span>បង្ហាញលេខ «គ្រោង» ក្នុងរបាយការណ៍ / Excel</span>
          </label>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap:10px; align-items:end;">
          <div class="report-field" style="margin:0;">
            <label for="tpAiStrategySelect" style="font-weight:700; font-size:0.82rem; color:#4338ca;">យុទ្ធសាស្ត្រគ្រោង AI</label>
            <select id="tpAiStrategySelect" style="width:100%; padding:7px 9px; border:1px solid #a5b4fc; border-radius:7px; font-family:inherit; background:#fff; font-size:0.83rem;">
              ${aiStrategyOptions}
            </select>
          </div>
          <div class="report-field" style="margin:0;">
            <label for="tpAiHorizonSelect" style="font-weight:700; font-size:0.82rem; color:#4338ca;">រយៈពេលខែដែលត្រូវគ្រោង</label>
            <select id="tpAiHorizonSelect" style="width:100%; padding:7px 9px; border:1px solid #a5b4fc; border-radius:7px; font-family:inherit; background:#fff; font-size:0.83rem;">
              ${aiHorizonOptions}
            </select>
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
          <button type="button" id="btnTpAiAutoPlan" ${ui.aiRunning ? 'disabled' : ''}
            style="background:linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color:#fff; border:none; padding:8px 14px; border-radius:8px; font-family:inherit; font-size:0.85rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(79,70,229,0.28);">
            <i class="ri-magic-line"></i> ${ui.aiRunning ? 'កំពុងគ្រោង...' : (isAllMode ? `🤖 AI គ្រោងស្វ័យប្រវត្តិ (គ្រូទាំង ${assignedTeachers.length} នាក់)` : '🤖 AI គ្រោងចំនួនស្វ័យប្រវត្តិ')}
          </button>

          <button type="button" id="btnTpGeminiAutoPlan" ${(ui.aiRunning || isAllMode) ? 'disabled' : ''}
            title="${isAllMode ? 'សូមជ្រើសរើសគ្រូម្នាក់ដើម្បីប្រើ Gemini AI វិភាគស៊ីជម្រៅ' : 'ប្រើ Google Gemini 2.5 Flash វិភាគតាមមុខវិជ្ជា ថ្នាក់រៀន និងប្រតិទិនសិក្សាខ្មែរ'}"
            style="background:${isAllMode ? '#cbd5e1' : 'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)'}; color:#fff; border:none; padding:8px 13px; border-radius:8px; font-family:inherit; font-size:0.84rem; font-weight:700; cursor:${isAllMode ? 'not-allowed' : 'pointer'}; display:inline-flex; align-items:center; gap:6px;">
            <i class="ri-sparkling-line"></i> ✨ Gemini AI វិភាគ &amp; គ្រោង
          </button>

          ${!isAllMode ? `
            <button type="button" id="btnTpToggleEditor"
              style="background:#fff; color:#3730a3; border:1px solid #a5b4fc; padding:7px 12px; border-radius:8px; font-family:inherit; font-size:0.83rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">
              <i class="ri-edit-2-line"></i> ${ui.editorOpen ? 'បិទតារាងកែសម្រួល' : 'កែសម្រួលចំនួនគ្រោង'}
            </button>` : ''}

          <button type="button" id="btnTpClearAiPlan" ${plannedBlocksScope === 0 ? 'disabled' : ''}
            style="background:${plannedBlocksScope === 0 ? '#f1f5f9' : '#fef2f2'}; color:${plannedBlocksScope === 0 ? '#94a3b8' : '#dc2626'}; border:1px solid ${plannedBlocksScope === 0 ? '#e2e8f0' : '#fecaca'}; padding:7px 11px; border-radius:8px; font-family:inherit; font-size:0.82rem; font-weight:700; cursor:${plannedBlocksScope === 0 ? 'not-allowed' : 'pointer'}; display:inline-flex; align-items:center; gap:5px;">
            <i class="ri-delete-bin-line"></i> សម្អាតគ្រោង
          </button>
        </div>

        ${ui.lastAiMessage ? `<div style="font-size:0.8rem; color:#3730a3; background:rgba(255,255,255,0.75); border:1px solid #ddd6fe; border-radius:6px; padding:6px 10px;"><i class="ri-check-double-line" style="color:#16a34a;"></i> ${esc(ui.lastAiMessage)}</div>` : ''}
        <div style="font-size:0.77rem; color:#4338ca;">
          🎯 ការគ្រោងស្វ័យប្រវត្តិគណនាការសម្រេចគោលដៅចុងក្រោយ <strong>មុន ១–៣ ខែ</strong> ដោយយោងតាមលទ្ធផល <strong>ABC តេស្ដដើមឆ្នាំតាមថ្នាក់ និងមុខវិជ្ជាជាក់ស្ដែង</strong> (ABC ដើមឆ្នាំខ្ពស់ → សម្រេចមុន ៣ ខែ • មធ្យម → មុន ២ ខែ)។
        </div>

        ${ui.lastAiNoteSuggestion ? `
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; font-size:0.8rem; color:#0f766e; background:#f0fdfa; border:1px solid #99f6e4; border-radius:6px; padding:6px 10px;">
            <span><strong>💡 យោបល់ Gemini AI៖</strong> ${esc(ui.lastAiNoteSuggestion)}</span>
            <button type="button" id="btnTpApplyAiNote" style="background:#0d9488; color:#fff; border:none; padding:3px 9px; border-radius:5px; font-size:0.77rem; font-weight:600; cursor:pointer;">ដាក់ចូលកំណត់សម្គាល់</button>
          </div>` : ''}

        ${editorDrawerHtml}
      </div>`;

    block.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; padding:14px 16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px;">
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap:12px; align-items:end;">
          <div class="report-field" style="margin:0;">
            <label for="tpTargetYearSelect" style="font-weight:700; font-size:0.86rem; color:#1e3a8a;">
              <i class="ri-flag-2-line"></i> ឆ្នាំគោលដៅដែលសាលាកំពុងអនុវត្ត
            </label>
            <select id="tpTargetYearSelect" style="width:100%; padding:8px 10px; border:1.5px solid #93c5fd; border-radius:7px; font-family:inherit; background:#fff; font-weight:600;">
              ${targetYearOptionsHtml}
            </select>
          </div>

          <div class="report-field" style="margin:0;">
            <label for="tpTeacherSelect" style="font-weight:700; font-size:0.86rem; color:#0f172a;">
              <i class="ri-user-star-line"></i> ${esc(teacherSelectLabel)}
            </label>
            <select id="tpTeacherSelect" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:inherit; background:#fff;">
              ${teacherOptionsHtml}
            </select>
          </div>

          <div class="report-field" style="margin:0;">
            <label for="tpTeacherSearchInput" style="font-weight:700; font-size:0.86rem; color:#475569;">
              <i class="ri-search-line"></i> ស្វែងរកឈ្មោះគ្រូ ឬមុខវិជ្ជា
            </label>
            <input type="text" id="tpTeacherSearchInput" value="${esc(ui.searchQuery || '')}"
              placeholder="វាយឈ្មោះគ្រូ ឬមុខវិជ្ជា..."
              style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:inherit; background:#fff;">
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding:8px 12px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; font-size:0.84rem; color:#1e40af;">
          <div><i class="ri-information-line"></i> ${yearSummaryNote}</div>
          <div style="color:#0f172a;">${teacherBadge}</div>
        </div>

        ${refTableHtml}

        ${aiPanelHtml}

        <div style="display:flex; flex-wrap:wrap; gap:16px; align-items:center; padding-top:2px;">
          <label class="report-check" style="margin:0; font-size:0.86rem; color:#0f766e; font-weight:600;">
            <input type="checkbox" id="chkTpCoreSubjectsOnly" ${ui.coreSubjectsOnly !== false ? 'checked' : ''}>
            <span>ជ្រើសតែ ១០ មុខវិជ្ជាគោលប៉ុណ្ណោះ (ខ្មែរ, គណិត, រូប, គីមី, ជីវៈ, ផែនដី, ភូមិ, ប្រវត្តិ, សីល-ពលរដ្ឋ, អង់គ្លេស)</span>
          </label>
          ${scope.isFiltered ? `
            <label class="report-check" style="margin:0; font-size:0.86rem; color:#1e3a8a; font-weight:600;">
              <input type="checkbox" id="chkTpScopeOnlyBlocks" ${ui.scopeOnlyBlocks !== false ? 'checked' : ''}>
              <span>បង្ហាញ/បោះពុម្ពតែថ្នាក់ក្នុង ${esc(scope.scopeLabel)} ប៉ុណ្ណោះ (ប្រសិនបើដោះធីក នឹងបង្ហាញគ្រប់ថ្នាក់របស់គ្រូ)</span>
            </label>` : ''}
          <label class="report-check" style="margin:0; font-size:0.86rem;">
            <input type="checkbox" id="chkTpAutoFillMonthly" ${ui.autoFillMonthly ? 'checked' : ''}>
            <span>បំពេញលទ្ធផល «ជាក់ស្ដែង» តាមខែស្វ័យប្រវត្តិ (បើមានពិន្ទុប្រចាំខែក្នុងប្រព័ន្ធ)</span>
          </label>
          <label class="report-check" style="margin:0; font-size:0.86rem;">
            <input type="checkbox" id="chkTpAutoUpgradeClass" ${ui.autoUpgradeClassTarget ? 'checked' : ''}>
            <span>ដំឡើងគោលដៅថ្នាក់ស្វ័យប្រវត្តិ (បើដើមឆ្នាំ ABC ធំជាងគោលដៅសាលា → យកឆ្នាំដែលមាន ABC ស្មើ ឬខ្ពស់ជាង; បើស្មើ ឬតូចជាង → រក្សាឆ្នាំសាលា)</span>
          </label>
        </div>

        <div class="report-field" style="margin:0;">
          <label for="tpNoteInput" style="font-weight:600; font-size:0.84rem; color:#475569;">កំណត់សម្គាល់ក្នុងតារាងសង្ខេប (បើមាន)</label>
          <input type="text" id="tpNoteInput" value="${esc(ui.noteText || '')}"
            placeholder="ទុកទទេ ឬបញ្ចូលកំណត់សម្គាល់សម្រាប់បង្ហាញក្នុងប្រអប់កំណត់សម្គាល់..."
            style="width:100%; padding:7px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:inherit; background:#fff;">
        </div>
      </div>
    `;

    // Bind events
    const yearSel = block.querySelector('#tpTargetYearSelect');
    if (yearSel) {
      yearSel.addEventListener('change', () => {
        const y = parseInt(yearSel.value, 10) || 4;
        ui.targetYear = Math.min(MAX_DEFINED_TARGET_YEAR, Math.max(1, y));
        try { localStorage.setItem(LS_TARGET_YEAR_KEY, String(ui.targetYear)); } catch (_) { }
        this.renderTeacherPlanOptionsView();
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') {
          this.previewReport({ scroll: false });
        }
      });
    }

    const teacherSel = block.querySelector('#tpTeacherSelect');
    if (teacherSel) {
      teacherSel.addEventListener('change', () => {
        ui.teacherId = teacherSel.value;
        ui.editorClassKey = '';
        ui.lastAiNoteSuggestion = '';
        this.renderTeacherPlanOptionsView();
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') {
          this.previewReport({ scroll: false });
        }
      });
    }

    const searchIn = block.querySelector('#tpTeacherSearchInput');
    if (searchIn) {
      searchIn.addEventListener('input', () => {
        ui.searchQuery = searchIn.value;
        const pos = searchIn.selectionStart || searchIn.value.length;
        const q2 = String(ui.searchQuery || '').trim().toLowerCase();
        const filt = q2
          ? catalog.filter(t =>
            String(t.name).toLowerCase().includes(q2) ||
            String(t.phone).toLowerCase().includes(q2) ||
            String(t.subjectSummary).toLowerCase().includes(q2)
          )
          : catalog;
        if (teacherSel) {
          const allOptText = scope.isFiltered
            ? `-- បោះពុម្ពគ្រូទាំងអស់នៃ ${scope.scopeLabel} (${assignedTeachers.length} នាក់) --`
            : `-- គ្រូមុខវិជ្ជាទាំងអស់ដែលបានចាត់តាំង (${assignedTeachers.length} នាក់) --`;
          const opts = [
            (!q2 && assignedTeachers.length > 0)
              ? `<option value="ALL_ASSIGNED" ${ui.teacherId === 'ALL_ASSIGNED' ? 'selected' : ''}>${esc(allOptText)}</option>`
              : '',
            ...filt.map(t => {
              const clsTag = t.blocks.length > 0
                ? `${t.blocks.length} ថ្នាក់ (${t.subjectSummary})`
                : 'មិនទាន់ចាត់តាំងថ្នាក់';
              return `<option value="${esc(t.id)}" ${t.id === ui.teacherId ? 'selected' : ''}>${esc(t.name)} — ${esc(clsTag)}</option>`;
            })
          ].join('');
          teacherSel.innerHTML = opts;
          if (filt.length > 0 && !filt.some(t => t.id === ui.teacherId) && ui.teacherId !== 'ALL_ASSIGNED') {
            ui.teacherId = filt[0].id;
            teacherSel.value = ui.teacherId;
          }
        }
        try { searchIn.setSelectionRange(pos, pos); } catch (_) { }
      });
    }

    const aiStrategySel = block.querySelector('#tpAiStrategySelect');
    if (aiStrategySel) {
      aiStrategySel.addEventListener('change', () => {
        ui.aiStrategy = aiStrategySel.value;
        try { localStorage.setItem(LS_AI_STRATEGY_KEY, ui.aiStrategy); } catch (_) { }
      });
    }

    const aiHorizonSel = block.querySelector('#tpAiHorizonSelect');
    if (aiHorizonSel) {
      aiHorizonSel.addEventListener('change', () => {
        ui.aiHorizon = aiHorizonSel.value;
        try { localStorage.setItem(LS_AI_HORIZON_KEY, ui.aiHorizon); } catch (_) { }
      });
    }

    const chkShowPlanned = block.querySelector('#chkTpShowPlannedMonthly');
    if (chkShowPlanned) {
      chkShowPlanned.addEventListener('change', () => {
        ui.showPlannedMonthly = chkShowPlanned.checked;
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') this.previewReport({ scroll: false });
      });
    }

    const btnAiAuto = block.querySelector('#btnTpAiAutoPlan');
    if (btnAiAuto) {
      btnAiAuto.addEventListener('click', () => {
        this.runAutoAiTeacherPlan({ useGemini: false });
      });
    }

    const btnGeminiAuto = block.querySelector('#btnTpGeminiAutoPlan');
    if (btnGeminiAuto) {
      btnGeminiAuto.addEventListener('click', () => {
        this.runAutoAiTeacherPlan({ useGemini: true });
      });
    }

    const btnToggleEditor = block.querySelector('#btnTpToggleEditor');
    if (btnToggleEditor) {
      btnToggleEditor.addEventListener('click', () => {
        ui.editorOpen = !ui.editorOpen;
        this.renderTeacherPlanOptionsView();
      });
    }

    const btnClearAi = block.querySelector('#btnTpClearAiPlan');
    if (btnClearAi) {
      btnClearAi.addEventListener('click', () => {
        this.clearAiTeacherPlans(null);
      });
    }

    const btnApplyAiNote = block.querySelector('#btnTpApplyAiNote');
    if (btnApplyAiNote) {
      btnApplyAiNote.addEventListener('click', () => {
        if (ui.lastAiNoteSuggestion) {
          ui.noteText = ui.lastAiNoteSuggestion;
          const noteInputEl = block.querySelector('#tpNoteInput');
          if (noteInputEl) noteInputEl.value = ui.noteText;
          const pCard = document.getElementById('reportPreviewCard');
          if (pCard && pCard.style.display !== 'none') this.previewReport({ scroll: false });
          this.showToast('បានដាក់យោបល់ AI ចូលប្រអប់កំណត់សម្គាល់រួចរាល់!', 'success');
        }
      });
    }

    // Bind inline editor events
    const editorClsSel = block.querySelector('#tpEditorClassSelect');
    if (editorClsSel) {
      editorClsSel.addEventListener('change', () => {
        ui.editorClassKey = editorClsSel.value;
        this.renderTeacherPlanOptionsView();
      });
    }

    const btnEditorAiOne = block.querySelector('#btnTpEditorAiOne');
    if (btnEditorAiOne) {
      btnEditorAiOne.addEventListener('click', () => {
        this.runAutoAiTeacherPlan({ useGemini: false, singleBlockKey: ui.editorClassKey });
      });
    }

    const btnEditorClearOne = block.querySelector('#btnTpEditorClearOne');
    if (btnEditorClearOne) {
      btnEditorClearOne.addEventListener('click', () => {
        this.clearAiTeacherPlans(ui.editorClassKey);
      });
    }

    const btnEditorFixSums = block.querySelector('#btnTpEditorFixSums');
    if (btnEditorFixSums && selectedEntry) {
      btnEditorFixSums.addEventListener('click', () => {
        const blocksNow = this.buildTeacherPlanClassBlocks(selectedEntry, {
          activeTargetYear,
          autoUpgradeClassTarget: ui.autoUpgradeClassTarget,
          autoFillMonthly: false
        });
        const curCb = blocksNow.find(b => b.blockKey === ui.editorClassKey);
        if (!curCb) return;
        const st = this.getTeacherTeachingPlanYearStore();
        const rec = st[curCb.blockKey];
        if (!rec || !rec.months) return;
        let fixedCount = 0;
        ALL_MONTHS_ORDERED.forEach(m => {
          if (rec.months[m.key]) {
            rec.months[m.key] = reconcileMentionCounts(rec.months[m.key], curCb.totalStudents, curCb.target.counts);
            fixedCount++;
          }
        });
        rec.totalStudents = curCb.totalStudents;
        rec.updatedAt = new Date().toISOString();
        if (typeof this.saveState === 'function') this.saveState(true);
        this.renderTeacherPlanOptionsView();
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') this.previewReport({ scroll: false });
        this.showToast(`⚖️ បានសម្រួលចំនួនសិស្សគ្រប់ ${curCb.totalStudents} នាក់ (${fixedCount} ខែ) ត្រឹមត្រូវ ១០០%!`, 'success');
      });
    }

    block.querySelectorAll('.tp-edit-cell').forEach(inp => {
      inp.addEventListener('change', () => {
        const bKey = inp.getAttribute('data-bkey');
        const mKey = inp.getAttribute('data-mkey');
        const grade = inp.getAttribute('data-grade');
        if (!bKey || !mKey || !grade || !selectedEntry) return;

        const blocksNow = this.buildTeacherPlanClassBlocks(selectedEntry, {
          activeTargetYear,
          autoUpgradeClassTarget: ui.autoUpgradeClassTarget,
          autoFillMonthly: false
        });
        const curCb = blocksNow.find(b => b.blockKey === bKey);
        if (!curCb) return;

        const st = this.getTeacherTeachingPlanYearStore();
        if (!st[bKey]) {
          st[bKey] = {
            teacherId: selectedEntry.id,
            className: curCb.className,
            subjectCode: curCb.subjectCode,
            subjectName: curCb.subjectName,
            targetYear: curCb.classTargetYear,
            totalStudents: curCb.totalStudents,
            strategy: 'manual',
            horizon: ui.aiHorizon || '12_months',
            source: 'manual',
            updatedAt: new Date().toISOString(),
            months: {}
          };
        }
        if (!st[bKey].months) st[bKey].months = {};
        if (!st[bKey].months[mKey]) {
          st[bKey].months[mKey] = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
        }
        const rawStr = String(inp.value || '').trim();
        const numVal = rawStr === '' ? 0 : Math.max(0, Math.round(Number(rawStr) || 0));
        st[bKey].months[mKey][grade] = numVal;
        const norm = buildNormalizedMentionCounts(st[bKey].months[mKey]);
        st[bKey].months[mKey] = norm;
        st[bKey].source = 'manual';
        st[bKey].updatedAt = new Date().toISOString();

        // Update live ABC / DEF / សរុប cells for this month column without losing focus
        ['ABC', 'DEF', 'សរុប'].forEach(rk => {
          const td = block.querySelector(`.tp-edit-sum[data-mkey="${mKey}"][data-row="${rk}"]`);
          if (td) {
            const isMis = rk === 'សរុប' && norm[rk] !== curCb.totalStudents;
            td.textContent = isMis ? `${norm[rk]}!` : String(norm[rk]);
            if (rk === 'សរុប') {
              td.style.background = isMis ? '#fee2e2' : '#f1f5f9';
              td.style.color = isMis ? '#b91c1c' : '#0f172a';
            }
          }
        });

        ui.showPlannedMonthly = true;
        if (typeof this.saveState === 'function') this.saveState(true);
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') this.previewReport({ scroll: false });
      });
    });

    const chkCoreOnly = block.querySelector('#chkTpCoreSubjectsOnly');
    if (chkCoreOnly) {
      chkCoreOnly.addEventListener('change', () => {
        ui.coreSubjectsOnly = chkCoreOnly.checked;
        ui.editorClassKey = '';
        this.renderTeacherPlanOptionsView();
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') this.previewReport({ scroll: false });
      });
    }

    const chkScopeOnly = block.querySelector('#chkTpScopeOnlyBlocks');
    if (chkScopeOnly) {
      chkScopeOnly.addEventListener('change', () => {
        ui.scopeOnlyBlocks = chkScopeOnly.checked;
        ui.editorClassKey = '';
        this.renderTeacherPlanOptionsView();
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') this.previewReport({ scroll: false });
      });
    }

    const chkMonthly = block.querySelector('#chkTpAutoFillMonthly');
    if (chkMonthly) {
      chkMonthly.addEventListener('change', () => {
        ui.autoFillMonthly = chkMonthly.checked;
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') this.previewReport({ scroll: false });
      });
    }

    const chkUpgrade = block.querySelector('#chkTpAutoUpgradeClass');
    if (chkUpgrade) {
      chkUpgrade.addEventListener('change', () => {
        ui.autoUpgradeClassTarget = chkUpgrade.checked;
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') this.previewReport({ scroll: false });
      });
    }

    const noteIn = block.querySelector('#tpNoteInput');
    if (noteIn) {
      noteIn.addEventListener('change', () => {
        ui.noteText = noteIn.value.trim();
        const pCard = document.getElementById('reportPreviewCard');
        if (pCard && pCard.style.display !== 'none') this.previewReport({ scroll: false });
      });
    }
  };

  AppProto.collectTeacherPlanInputsFromDom = function () {
    const ui = this.getTeacherPlanUiState();
    const yearSel = document.getElementById('tpTargetYearSelect');
    const teacherSel = document.getElementById('tpTeacherSelect');
    const chkMonthly = document.getElementById('chkTpAutoFillMonthly');
    const chkUpgrade = document.getElementById('chkTpAutoUpgradeClass');
    const chkShowPlanned = document.getElementById('chkTpShowPlannedMonthly');
    const chkCoreOnly = document.getElementById('chkTpCoreSubjectsOnly');
    const chkScopeOnly = document.getElementById('chkTpScopeOnlyBlocks');
    const aiStrategySel = document.getElementById('tpAiStrategySelect');
    const aiHorizonSel = document.getElementById('tpAiHorizonSelect');
    const noteIn = document.getElementById('tpNoteInput');

    if (yearSel) {
      ui.targetYear = Math.min(MAX_DEFINED_TARGET_YEAR, Math.max(1, parseInt(yearSel.value, 10) || 4));
    }
    if (teacherSel && teacherSel.value) ui.teacherId = teacherSel.value;
    if (chkCoreOnly) ui.coreSubjectsOnly = Boolean(chkCoreOnly.checked);
    if (chkScopeOnly) ui.scopeOnlyBlocks = Boolean(chkScopeOnly.checked);
    if (chkMonthly) ui.autoFillMonthly = Boolean(chkMonthly.checked);
    if (chkUpgrade) ui.autoUpgradeClassTarget = Boolean(chkUpgrade.checked);
    if (chkShowPlanned) ui.showPlannedMonthly = Boolean(chkShowPlanned.checked);
    if (aiStrategySel && aiStrategySel.value) ui.aiStrategy = aiStrategySel.value;
    if (aiHorizonSel && aiHorizonSel.value) ui.aiHorizon = aiHorizonSel.value;
    if (noteIn) ui.noteText = noteIn.value.trim();
    return ui;
  };

  /**
   * Builds complete report data for Teacher Teaching Plan (1 teacher or all assigned teachers).
   */
  AppProto.buildTeacherTeachingPlanReportData = function (f) {
    const ui = this.collectTeacherPlanInputsFromDom();
    const scope = this.getTeacherPlanReportScope(f);
    const catalog = this.getScopedTeacherPlanCatalog(scope);
    const activeTargetYear = this.normalizeTeacherPlanTargetYear(ui.targetYear);
    const displayYears = this.getTeacherPlanDisplayYears(activeTargetYear);

    let selectedTeachers;
    if (ui.teacherId === 'ALL_ASSIGNED') {
      selectedTeachers = catalog.filter(t => t.blocks.length > 0);
    } else {
      const found = catalog.find(t => t.id === ui.teacherId) || catalog.find(t => t.blocks.length > 0) || catalog[0];
      selectedTeachers = found ? [found] : [];
    }

    const teacherPlans = selectedTeachers.map(tEntry => {
      const classBlocks = this.buildTeacherPlanClassBlocks(tEntry, {
        activeTargetYear,
        autoUpgradeClassTarget: ui.autoUpgradeClassTarget,
        autoFillMonthly: ui.autoFillMonthly
      });

      const totalStudentSeats = classBlocks.reduce((acc, cb) => acc + cb.totalStudents, 0);
      const totalFemaleSeats = classBlocks.reduce((acc, cb) => acc + (cb.femaleStudents || 0), 0);
      const summaryByYear = displayYears.map(y => this.computeTeacherPlanTargets(totalStudentSeats, y));

      return {
        teacherId: tEntry.id,
        teacherName: tEntry.name,
        gender: tEntry.gender || '',
        phone: tEntry.phone || '',
        classCount: classBlocks.length,
        totalStudents: totalStudentSeats,
        totalFemaleStudents: totalFemaleSeats,
        displayYears,
        summaryByYear,
        classBlocks,
        noteText: ui.noteText || ''
      };
    });

    const yearKh = this.toKhmerNum(this.activeYear || '2026-2027').replace(/\s*-\s*/, '-');
    const title = 'ផែនការបង្រៀន៣ឆ្នាំ ១ឆ្នាំ និង៣ខែ តាមគ្រូមុខវិជ្ជា';

    return {
      title,
      subtitle: `ឆ្នាំសិក្សា ${yearKh}`,
      isTeacherTeachingPlan: true,
      teacherPlanMeta: {
        academicYear: this.activeYear || '2026-2027',
        academicYearKh: yearKh,
        targetYear: activeTargetYear,
        displayYears,
        autoFillMonthly: ui.autoFillMonthly,
        autoUpgradeClassTarget: ui.autoUpgradeClassTarget,
        showPlannedMonthly: ui.showPlannedMonthly !== false,
        teacherPlans,
        generatedAt: new Date()
      },
      columns: ['និទ្ទេស'],
      rows: teacherPlans.length > 0 ? [['ok']] : [],
      footer: null,
      cards: null,
      filters: f,
      emptyText: 'មិនទាន់មានទិន្នន័យចាត់តាំងគ្រូមុខវិជ្ជាទេ សូមពិនិត្យការចាត់តាំងគ្រូបង្រៀនជាមុនសិន។',
      summary: teacherPlans.length === 1
        ? `គ្រូ៖ ${teacherPlans[0].teacherName} | ចំនួនថ្នាក់៖ ${teacherPlans[0].classCount} | សិស្សសរុប៖ ${teacherPlans[0].totalStudents} នាក់ (ស្រី ${teacherPlans[0].totalFemaleStudents} នាក់)`
        : `គ្រូសរុប៖ ${teacherPlans.length} នាក់`
    };
  };

  /**
   * Formats print timestamp matching PDF footer: DD/MM/YYYY-hh:mm AM/PM
   */
  function formatFooterTimestamp(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    let h = d.getHours();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}-${pad(h)}:${pad(d.getMinutes())} ${ampm}`;
  }

  /**
   * Builds multi-page A4 Portrait HTML (.csr-page-sheet per page) matching the official PDF layout.
   */
  AppProto.buildTeacherTeachingPlanHtml = function (data) {
    const esc = (v) => this.escapeReportHtml(v);
    const meta = data.teacherPlanMeta || {};
    const plans = meta.teacherPlans || [];
    const f = data.filters || {};

    if (!plans.length) {
      return `<div style="text-align:center; padding:2.5rem; color:#64748b;">${esc(data.emptyText || 'មិនមានទិន្នន័យ')}</div>`;
    }

    const dividerUri = typeof this.getKhmerHeaderDivider === 'function' ? this.getKhmerHeaderDivider() : '';

    const signDateVal = (f.signDate) || new Date().toISOString().slice(0, 10);
    let lunarLine = 'ថ្ងៃ................ខែ...............ឆ្នាំមមី អដ្ឋស័ក ព.ស. ២៥៧០';
    let solarLine = 'ស្រីស្នំ, ថ្ងៃទី..........ខែ...........ឆ្នាំ ២០២៦';
    try {
      const l = this.getKhmerLunarDate(signDateVal);
      if (l) lunarLine = l.replace('ពុទ្ធសករាជ', 'ព.ស.');
    } catch (_) { }
    try {
      const sol = this.formatKhmerDocSolarDate(signDateVal, 'ស្រីស្នំ');
      if (sol) solarLine = sol;
    } catch (_) { }

    const showDate = f.showDate !== false;
    const timestampStr = formatFooterTimestamp(meta.generatedAt);

    // Inline stylesheet scoped to .tp-doc so BOTH preview modal AND print popup render identically
    const scopedStyle = `
      <style>
        .tp-page-sheet, .tp-page-sheet * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .tp-page-sheet {
          display: flex;
          flex-direction: column;
          min-height: 274mm;
          box-sizing: border-box;
          font-family: 'Khmer OS Siemreap', 'Siemreap', 'Kantumruy Pro', sans-serif;
          color: #0f172a;
          font-size: 8.3pt;
          line-height: 1.38;
        }
        @media print {
          .tp-page-sheet {
            min-height: 270mm !important;
            height: auto !important;
            page-break-after: always !important;
            break-after: page !important;
          }
          .tp-page-sheet:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
        }
        .tp-page-body { flex: 1 1 auto; }
        .tp-moul { font-family: 'Khmer OS Muol Light', 'Moul', serif; font-weight: 400; }
        .tp-motto-center {
          text-align: center;
          line-height: 1.38;
          margin-bottom: 0;
        }
        .tp-kingdom { font-size: 11.8pt; color: #0f172a; }
        .tp-motto { font-size: 10pt; color: #0f172a; }
        .tp-motto-center img.tp-divider {
          height: 10px;
          max-width: 155px;
          display: block;
          margin: 1px auto 0;
          object-fit: contain;
        }
        .tp-school-left {
          text-align: left;
          margin-top: -10px;
          margin-bottom: 2px;
        }
        .tp-school-box {
          display: inline-block;
          text-align: left;
          font-size: 8.6pt;
          line-height: 1.42;
          color: #0f172a;
        }
        .tp-title-block { text-align: center; margin: 1px 0 4px; }
        .tp-title-main { font-size: 10.6pt; line-height: 1.44; color: #1e3a8a; }
        .tp-title-sub { font-size: 9.3pt; line-height: 1.4; color: #334155; }
        .tp-info-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin: 2px 0 4px;
          padding: 3.5px 9px;
          background: transparent;
          border: 1px solid #94a3b8;
          border-left: 3px solid #2563eb;
          border-radius: 4px;
          font-size: 8.4pt;
          line-height: 1.42;
          color: #0f172a;
        }
        .tp-info-bar strong { color: #0f172a; }
        .tp-info-pill {
          display: inline-block;
          background: transparent;
          color: #1d4ed8;
          border: 1px solid #94a3b8;
          border-radius: 4px;
          padding: 0 5px;
          font-weight: 700;
        }
        .tp-gender-pill {
          display: inline-block;
          border-radius: 4px;
          padding: 0 6px;
          font-weight: 700;
          border: 1px solid #94a3b8;
          background: transparent;
          color: #334155;
        }
        .tp-gender-pill.is-female { background: transparent; color: #be123c; border-color: #fda4af; }
        .tp-gender-pill.is-male { background: transparent; color: #1d4ed8; border-color: #93c5fd; }
        table.tp-summary-tbl {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 4px;
          font-size: 8.2pt;
          line-height: 1.4;
          border: 1.2px solid #475569;
          font-variant-numeric: tabular-nums;
          background: transparent;
        }
        table.tp-summary-tbl th, table.tp-summary-tbl td {
          border: 0.8px solid #94a3b8;
          padding: 2.2px 4px;
          text-align: center;
          vertical-align: middle;
          overflow: visible;
          line-height: 1.4;
          background: transparent;
        }
        table.tp-summary-tbl th.tp-sum-th-navy {
          background: transparent;
          color: #1e3a8a;
          font-weight: 700;
        }
        table.tp-summary-tbl th.tp-sum-th-yr {
          background: transparent;
          color: #0f172a;
          font-weight: 700;
        }
        table.tp-summary-tbl th.tp-sum-th-active {
          background: transparent;
          color: #1e3a8a;
          font-weight: 800;
          border-left: 1.5px solid #2563eb;
          border-right: 1.5px solid #2563eb;
          border-top: 1.5px solid #2563eb;
          line-height: 1.36;
          padding: 2.5px 4px;
        }
        .tp-active-pill {
          display: inline-block;
          font-size: 6.3pt;
          font-weight: 700;
          background: transparent;
          color: #1d4ed8;
          border: 1px solid #2563eb;
          border-radius: 999px;
          padding: 0px 5px;
          margin-left: 4px;
          line-height: 1.38;
          vertical-align: middle;
        }
        table.tp-summary-tbl th.tp-sum-sub {
          background: transparent;
          color: #1e293b;
          font-weight: 700;
          font-size: 7.8pt;
          padding: 2px 4px;
        }
        table.tp-summary-tbl th.tp-sum-sub-active {
          background: transparent;
          color: #1e3a8a;
          font-weight: 700;
          font-size: 7.8pt;
          padding: 2px 4px;
        }
        table.tp-summary-tbl td.tp-sum-act-l,
        table.tp-summary-tbl th.tp-sum-act-l {
          border-left: 1.5px solid #2563eb;
        }
        table.tp-summary-tbl td.tp-sum-act-r,
        table.tp-summary-tbl th.tp-sum-act-r {
          border-right: 1.5px solid #2563eb;
        }
        table.tp-summary-tbl tr.row-even td { background: transparent; color: #0f172a; font-weight: 600; }
        table.tp-summary-tbl tr.row-odd td { background: transparent; color: #0f172a; font-weight: 600; }
        table.tp-summary-tbl tr.row-even td.tp-sum-act,
        table.tp-summary-tbl tr.row-odd td.tp-sum-act { background: transparent; font-weight: 700; color: #1e3a8a; }
        table.tp-summary-tbl tr.row-abc td {
          background: transparent;
          color: #0369a1;
          font-weight: 700;
          border-top: 1.25px solid #475569;
        }
        table.tp-summary-tbl tr.row-abc td.tp-sum-act { background: transparent; color: #0369a1; font-weight: 800; }
        table.tp-summary-tbl tr.row-def td {
          background: transparent;
          color: #be123c;
          font-weight: 700;
        }
        table.tp-summary-tbl tr.row-def td.tp-sum-act { background: transparent; color: #be123c; font-weight: 800; }
        table.tp-summary-tbl tr.row-total td {
          background: transparent;
          color: #0f172a;
          font-weight: 800;
          border-top: 1.3px solid #334155;
          border-bottom: 1.3px solid #334155;
        }
        table.tp-summary-tbl tr.row-total td.tp-sum-act { background: transparent; color: #0f172a; }
        .tp-grade-lbl { font-weight: 800; }
        table.tp-summary-tbl td.tp-grade-lbl.g-a, table.tp-grid-tbl td.tp-grade-lbl.g-a, table.tp-grid-tbl td.tp-tgt-cell.g-a { color: #047857; }
        table.tp-summary-tbl td.tp-grade-lbl.g-b, table.tp-grid-tbl td.tp-grade-lbl.g-b, table.tp-grid-tbl td.tp-tgt-cell.g-b { color: #0369a1; }
        table.tp-summary-tbl td.tp-grade-lbl.g-c, table.tp-grid-tbl td.tp-grade-lbl.g-c, table.tp-grid-tbl td.tp-tgt-cell.g-c { color: #1d4ed8; }
        table.tp-summary-tbl td.tp-grade-lbl.g-d, table.tp-grid-tbl td.tp-grade-lbl.g-d, table.tp-grid-tbl td.tp-tgt-cell.g-d { color: #b45309; }
        table.tp-summary-tbl td.tp-grade-lbl.g-e, table.tp-grid-tbl td.tp-grade-lbl.g-e, table.tp-grid-tbl td.tp-tgt-cell.g-e { color: #c2410c; }
        table.tp-summary-tbl td.tp-grade-lbl.g-f, table.tp-grid-tbl td.tp-grade-lbl.g-f, table.tp-grid-tbl td.tp-tgt-cell.g-f { color: #dc2626; }
        table.tp-summary-tbl td.tp-grade-lbl.g-abc, table.tp-grid-tbl td.tp-grade-lbl.g-abc, table.tp-grid-tbl td.tp-tgt-cell.g-abc { color: #0369a1; }
        table.tp-summary-tbl td.tp-grade-lbl.g-def, table.tp-grid-tbl td.tp-grade-lbl.g-def, table.tp-grid-tbl td.tp-tgt-cell.g-def { color: #be123c; }
        table.tp-summary-tbl td.tp-grade-lbl.g-tot, table.tp-grid-tbl td.tp-grade-lbl.g-tot, table.tp-grid-tbl td.tp-tgt-cell.g-tot { color: #0f172a; }
        .tp-legend-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 9px;
          padding: 2px 8px;
          margin-bottom: 4px;
          background: transparent;
          border: 1px solid #cbd5e1;
          border-radius: 4px;
          font-size: 7.1pt;
          line-height: 1.38;
          color: #1e293b;
        }
        .tp-legend-bar .tp-legend-title { font-weight: 700; color: #1e3a8a; }
        .tp-legend-item { display: inline-flex; align-items: center; gap: 3.5px; font-weight: 500; }
        .tp-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; }
        .tp-cls-block {
          margin-top: 4px;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .tp-cls-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 2.5px 8px;
          background: transparent;
          border: 1.1px solid #64748b;
          border-bottom: none;
          border-left: 3px solid #2563eb;
          border-radius: 4px 4px 0 0;
          font-size: 8.2pt;
          line-height: 1.4;
          color: #0f172a;
        }
        .tp-cls-bar-left {
          display: flex;
          flex-wrap: wrap;
          gap: 11px;
          align-items: center;
        }
        .tp-cls-bar strong { color: #0f172a; }
        .tp-cls-tag {
          display: inline-block;
          background: transparent;
          color: #1e40af;
          border: 1px solid #93c5fd;
          border-radius: 4px;
          padding: 0 5px;
          font-weight: 800;
          font-size: 8pt;
          line-height: 1.38;
        }
        .tp-upgrade-pill {
          display: inline-block;
          font-size: 6.8pt;
          font-weight: 700;
          color: #1d4ed8;
          background: transparent;
          border: 1px solid #60a5fa;
          border-radius: 999px;
          padding: 0 5px;
          margin-left: 4px;
          line-height: 1.38;
        }
        table.tp-grid-tbl {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          font-size: 7.4pt;
          margin-bottom: 1px;
          border: 1.2px solid #475569;
          font-variant-numeric: tabular-nums;
          background: transparent;
        }
        table.tp-grid-tbl th, table.tp-grid-tbl td {
          border: 0.75px solid #94a3b8;
          padding: 1.5px 0.5px;
          text-align: center;
          vertical-align: middle;
          overflow: visible;
          line-height: 1.36;
          background: transparent;
        }
        table.tp-grid-tbl thead {
          display: table-header-group;
        }
        table.tp-grid-tbl th.tp-gth-navy {
          background: transparent;
          color: #0f172a;
          font-weight: 800;
        }
        table.tp-grid-tbl th.tp-gth-early {
          background: transparent;
          color: #dc2626;
          font-weight: 800;
          border-right: 1.4px solid #64748b;
        }
        table.tp-grid-tbl th.tp-gth-q1,
        table.tp-grid-tbl th.tp-gth-q2,
        table.tp-grid-tbl th.tp-gth-q3,
        table.tp-grid-tbl th.tp-gth-q4 {
          background: transparent;
          color: #0f172a;
          font-size: 7.2pt;
          font-weight: 800;
          height: 18px;
          line-height: 1.38;
          border-left: 1.4px solid #475569;
          padding: 1px 0;
        }
        table.tp-grid-tbl th.tp-gth-m-a,
        table.tp-grid-tbl th.tp-gth-m-b {
          background: transparent;
          color: #0f172a;
          font-weight: 700;
          padding: 1px 0.5px;
          line-height: 1.24;
        }
        table.tp-grid-tbl th.tp-gth-plan { background: transparent; color: #1d4ed8; font-weight: 700; padding: 1px 0; }
        table.tp-grid-tbl th.tp-gth-act { background: transparent; color: #dc2626; font-weight: 700; padding: 1px 0; }
        table.tp-grid-tbl th.tp-gth-tgt { background: transparent; color: #0f172a; font-weight: 800; padding: 1px 0; }
        table.tp-grid-tbl th.tp-q-start,
        table.tp-grid-tbl td.tp-q-start { border-left: 1.4px solid #475569; }
        table.tp-grid-tbl th.tp-tgt-start,
        table.tp-grid-tbl td.tp-tgt-start { border-left: 1.15px solid #64748b; }
        table.tp-grid-tbl tr.row-even td { background: transparent; color: #0f172a; }
        table.tp-grid-tbl tr.row-odd td { background: transparent; color: #0f172a; }
        table.tp-grid-tbl tr.row-grade td.tp-tgt-cell { font-weight: 700; }
        table.tp-grid-tbl tr.row-abc td {
          background: transparent;
          color: #0369a1;
          font-weight: 800;
          border-top: 1.25px solid #475569;
        }
        table.tp-grid-tbl tr.row-def td {
          background: transparent;
          color: #be123c;
          font-weight: 800;
        }
        table.tp-grid-tbl tr.row-total td {
          background: transparent;
          color: #0f172a;
          font-weight: 800;
          border-top: 1.3px solid #334155;
          border-bottom: 1.3px solid #334155;
        }
        table.tp-grid-tbl tbody tr td.tp-early-cell {
          background: transparent;
          font-family: 'Khmer OS Siemreap', 'Siemreap', 'Kantumruy Pro', sans-serif;
          font-style: normal;
          font-weight: 400;
          color: #dc2626;
          border-right: 1.4px solid #64748b;
        }
        table.tp-grid-tbl tbody tr.row-abc td.tp-early-cell,
        table.tp-grid-tbl tbody tr.row-def td.tp-early-cell,
        table.tp-grid-tbl tbody tr.row-total td.tp-early-cell {
          font-weight: 700;
          color: #dc2626;
        }
        table.tp-grid-tbl tbody tr td.tp-plan-cell {
          background: transparent;
          font-family: 'Khmer OS Siemreap', 'Siemreap', 'Kantumruy Pro', sans-serif;
          font-size: 7.4pt;
          font-style: normal;
          font-weight: 400;
          line-height: 1.36;
          color: #1d4ed8;
          font-variant-numeric: tabular-nums;
        }
        table.tp-grid-tbl tbody tr.row-abc td.tp-plan-cell,
        table.tp-grid-tbl tbody tr.row-def td.tp-plan-cell,
        table.tp-grid-tbl tbody tr.row-total td.tp-plan-cell {
          font-weight: 700;
          color: #1d4ed8;
        }
        table.tp-grid-tbl tbody tr td.tp-act-cell {
          background: transparent;
          font-family: 'Khmer OS Siemreap', 'Siemreap', 'Kantumruy Pro', sans-serif;
          font-style: normal;
          font-weight: 400;
          color: #dc2626;
        }
        table.tp-grid-tbl tbody tr.row-abc td.tp-act-cell,
        table.tp-grid-tbl tbody tr.row-def td.tp-act-cell,
        table.tp-grid-tbl tbody tr.row-total td.tp-act-cell {
          font-weight: 700;
          color: #dc2626;
        }
        table.tp-grid-tbl td.tp-pct-cell { font-size: 6.8pt; }
        .tp-vtxt {
          display: inline-block;
          writing-mode: vertical-rl;
          transform: rotate(180deg);
          white-space: nowrap;
          line-height: 1.28;
          font-size: 6.5pt;
          padding: 1.5px 0;
        }
        .tp-vtxt-bold {
          font-weight: 700;
          font-size: 6.6pt;
        }
        .tp-sign-section {
          margin-top: 8px;
          page-break-inside: avoid;
          break-inside: avoid;
          font-size: 8.5pt;
          line-height: 1.45;
        }
        .tp-sign-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 0 12px;
        }
        .tp-sign-left { text-align: center; min-width: 180px; margin-top: 22px; }
        .tp-sign-right { text-align: center; min-width: 240px; }
        .tp-sign-bottom { text-align: center; margin-top: 6px; }
        .tp-page-footer {
          margin-top: auto;
          padding-top: 4px;
          border-top: 0.75px solid #cbd5e1;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 7.4pt;
          color: #475569;
        }
      </style>`;

    // Colgroup for the 34-column per-class table (fits cleanly in 194mm A4 printable width)
    const buildGridColGroup = () => {
      const cols = [
        '<col style="width:4.4%;">', // និទ្ទេស
        '<col style="width:3.8%;">'  // ដើមឆ្នាំ
      ];
      // 4 quarters * (6 month sub-cols + 2 target cols) = 32 cols -> total remaining 91.8% => 22.95% per quarter
      // Per quarter: 6 * 2.75% = 16.5%, count 3.05%, pct 3.40% => 22.95%
      for (let q = 0; q < 4; q++) {
        for (let m = 0; m < 6; m++) cols.push('<col style="width:2.75%;">');
        cols.push('<col style="width:3.05%;">');
        cols.push('<col style="width:3.40%;">');
      }
      return `<colgroup>${cols.join('')}</colgroup>`;
    };

    const buildGridThead = () => {
      const qRowCells = [
        '<th rowspan="3" class="tp-gth-navy" style="height:82px;"><span class="tp-vtxt tp-vtxt-bold">និទ្ទេស</span></th>',
        '<th rowspan="3" class="tp-gth-early" style="height:82px;"><span class="tp-vtxt tp-vtxt-bold">ដើមឆ្នាំ</span></th>'
      ];
      const monthRowCells = [];
      const subRowCells = [];
      QUARTER_MONTHS.forEach((q, qIdx) => {
        qRowCells.push(`<th colspan="8" class="tp-gth-q${qIdx + 1}">${esc(q.label)}</th>`);
        const mCls = qIdx % 2 === 0 ? 'tp-gth-m-a' : 'tp-gth-m-b';
        q.months.forEach((m, mIdx) => {
          const qStartCls = mIdx === 0 ? ' tp-q-start' : '';
          monthRowCells.push(`<th colspan="2" class="${mCls}${qStartCls}" style="height:24px; font-size:6.5pt; line-height:1.24;">ចុងខែ<br>${esc(m.label)}</th>`);
          subRowCells.push(`<th class="tp-gth-plan${qStartCls}" style="height:40px;"><span class="tp-vtxt">គ្រោង</span></th>`);
          subRowCells.push('<th class="tp-gth-act" style="height:40px;"><span class="tp-vtxt">ជាក់ស្ដែង</span></th>');
        });
        monthRowCells.push('<th rowspan="2" class="tp-gth-tgt tp-tgt-start" style="height:64px;"><span class="tp-vtxt tp-vtxt-bold">ចំនួនសិស្ស</span></th>');
        monthRowCells.push('<th rowspan="2" class="tp-gth-tgt" style="height:64px;"><span class="tp-vtxt tp-vtxt-bold">ភាគរយចុងឆ្នាំ</span></th>');
      });
      return `<thead><tr>${qRowCells.join('')}</tr><tr>${monthRowCells.join('')}</tr><tr>${subRowCells.join('')}</tr></thead>`;
    };

    const buildClassBlockHtml = (cb) => {
      const targetBadge = cb.classTargetYear !== meta.targetYear
        ? `<span class="tp-upgrade-pill">គោលដៅ${esc(GEIP_TARGET_YEARS[cb.classTargetYear].label)}</span>`
        : '';
      const infoBar = `
        <div class="tp-cls-bar">
          <div class="tp-cls-bar-left">
            <span>មុខវិជ្ជា៖&nbsp;<strong>${esc(cb.subjectName)}</strong></span>
            <span>ថ្នាក់ទី&nbsp;<span class="tp-cls-tag">${esc(cb.className)}</span>${targetBadge}</span>
            <span>សិស្សសរុប&nbsp;<strong>${cb.totalStudents}</strong>&nbsp;នាក់</span>
            <span>ស្រី&nbsp;<strong>${cb.femaleStudents}</strong>&nbsp;នាក់</span>
          </div>
          <div style="color:#475569; font-size:8pt;">ហត្ថលេខា..........................</div>
        </div>`;

      const rowsHtml = MENTION_ROWS.map(mKey => {
        const metaRow = MENTION_ROW_STYLE_MAP[mKey] || MENTION_ROW_STYLE_MAP.A;

        const earlyVal = cb.early && cb.early.hasAnyScore
          ? cb.early.counts[mKey]
          : (mKey === 'សរុប' ? cb.totalStudents : '');

        const cells = [
          `<td class="tp-grade-lbl ${metaRow.badgeCls}">${esc(mKey)}</td>`,
          `<td class="tp-early-cell">${earlyVal === '' ? '' : esc(earlyVal)}</td>`
        ];

        const tCnt = cb.target.counts[mKey];
        const tPct = cb.target.pcts[mKey];

        QUARTER_MONTHS.forEach(q => {
          q.months.forEach((m, mIdx) => {
            const qStartCls = mIdx === 0 ? ' tp-q-start' : '';
            const pObj = (meta.showPlannedMonthly !== false && cb.monthlyPlanned) ? cb.monthlyPlanned[m.key] : null;
            const planVal = (pObj && pObj[mKey] !== undefined && pObj[mKey] !== null) ? pObj[mKey] : '';
            const mRes = cb.monthlyActuals && cb.monthlyActuals[m.key];
            const actVal = (mRes && mRes.hasAnyScore) ? mRes.counts[mKey] : '';
            cells.push(`<td class="tp-plan-cell${qStartCls}">${planVal === '' ? '' : esc(planVal)}</td>`);
            cells.push(`<td class="tp-act-cell">${actVal === '' ? '' : esc(actVal)}</td>`);
          });
          cells.push(`<td class="tp-tgt-cell tp-tgt-start ${metaRow.badgeCls}">${esc(tCnt)}</td>`);
          cells.push(`<td class="tp-tgt-cell tp-pct-cell ${metaRow.badgeCls}">${esc(tPct)}%</td>`);
        });

        return `<tr class="${metaRow.trCls}">${cells.join('')}</tr>`;
      }).join('');

      return `
        <div class="tp-cls-block">
          ${infoBar}
          <table class="tp-grid-tbl">
            ${buildGridColGroup()}
            ${buildGridThead()}
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    };

    const buildSummaryTableHtml = (plan) => {
      const yrs = plan.displayYears || [4, 5, 6];
      const activeYr = Number(meta.targetYear) || yrs[0];
      const topHeaders = [
        '<th rowspan="2" class="tp-sum-th-navy" style="width:54px;">និទ្ទេស</th>',
        ...yrs.map(y => {
          const isAct = y === activeYr;
          const lbl = esc(GEIP_TARGET_YEARS[y].label);
          return isAct
            ? `<th colspan="2" class="tp-sum-th-active tp-sum-act-l tp-sum-act-r">${lbl}<span class="tp-active-pill">កំពុងអនុវត្ត</span></th>`
            : `<th colspan="2" class="tp-sum-th-yr">${lbl}</th>`;
        }),
        '<th rowspan="2" class="tp-sum-th-navy">កំណត់សម្គាល់</th>'
      ];
      const subHeaders = [];
      yrs.forEach(y => {
        const isAct = y === activeYr;
        const subCls = isAct ? 'tp-sum-sub-active' : 'tp-sum-sub';
        subHeaders.push(`<th class="${subCls}${isAct ? ' tp-sum-act-l' : ''}" style="width:52px;">ចំនួន</th>`);
        subHeaders.push(`<th class="${subCls}${isAct ? ' tp-sum-act-r' : ''}" style="width:54px;">ភាគរយ</th>`);
      });

      const bodyRows = MENTION_ROWS.map((mKey, rIdx) => {
        const metaRow = MENTION_ROW_STYLE_MAP[mKey] || MENTION_ROW_STYLE_MAP.A;
        const tds = [`<td class="tp-grade-lbl ${metaRow.badgeCls}">${esc(mKey)}</td>`];
        plan.summaryByYear.forEach((yrObj, yIdx) => {
          const isAct = yrs[yIdx] === activeYr;
          const cntVal = yrObj.counts[mKey];
          const pctVal = yrObj.pcts[mKey];
          tds.push(`<td class="${isAct ? 'tp-sum-act tp-sum-act-l' : ''}">${esc(cntVal)}</td>`);
          tds.push(`<td class="${isAct ? 'tp-sum-act tp-sum-act-r' : ''}">${esc(pctVal)}%</td>`);
        });
        if (rIdx === 0 && plan.noteText) {
          tds.push(`<td style="text-align:left; padding-left:6px; color:#0f172a;">${esc(plan.noteText)}</td>`);
        } else {
          tds.push('<td></td>');
        }
        return `<tr class="${metaRow.trCls}">${tds.join('')}</tr>`;
      }).join('');

      const legendHtml = `
        <div class="tp-legend-bar">
          <span class="tp-legend-title">សម្គាល់ពណ៌៖</span>
          <span class="tp-legend-item"><i class="tp-dot" style="background:#1d4ed8;"></i> គ្រោងប្រចាំខែ (ពណ៌ខៀវ • អក្សរធម្មតា)</span>
          <span class="tp-legend-item"><i class="tp-dot" style="background:#dc2626;"></i> ដើមឆ្នាំ / ជាក់ស្ដែង (ពណ៌ក្រហម • អក្សរធម្មតា)</span>
          <span class="tp-legend-item"><i class="tp-dot" style="background:#047857;"></i> ចំនួនសិស្ស &amp; ភាគរយចុងឆ្នាំ (ពណ៌តាមនិទ្ទេស A–F)</span>
        </div>`;

      return `
        <table class="tp-summary-tbl">
          <thead>
            <tr>${topHeaders.join('')}</tr>
            <tr>${subHeaders.join('')}</tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
        ${legendHtml}`;
    };

    const buildDocHeaderHtml = (plan) => {
      const clsCountStr = String(plan.classCount).padStart(2, '0');
      const femCount = Number(plan.totalFemaleStudents) || 0;
      const gInfo = formatTeacherGenderInfo(plan.gender);
      const gCls = gInfo.isFemale ? 'is-female' : (gInfo.isMale ? 'is-male' : '');
      return `
        <div class="tp-motto-center">
          <div class="tp-moul tp-kingdom">ព្រះរាជាណាចក្រកម្ពុជា</div>
          <div class="tp-moul tp-motto">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
          ${dividerUri ? `<img class="tp-divider" src="${dividerUri}" alt="">` : ''}
        </div>
        <div class="tp-school-left">
          <div class="tp-school-box">
            <div class="tp-moul">មន្ទីរអប់រំយុវជន និងកីឡា ខេត្តសៀមរាប</div>
            <div class="tp-moul">វិទ្យាល័យ ២៨ មករា</div>
          </div>
        </div>
        <div class="tp-title-block">
          <div class="tp-moul tp-title-main">${esc(data.title)}</div>
          <div class="tp-moul tp-title-sub">ឆ្នាំសិក្សា ${esc(meta.academicYearKh || '២០២៦-២០២៧')}</div>
        </div>
        <div class="tp-info-bar">
          <div>ឈ្មោះគ្រូមុខវិជ្ជា៖&nbsp;<strong class="tp-moul" style="font-size:8.9pt; color:#1e3a8a;">${esc(plan.teacherName)}</strong></div>
          <div>ភេទ៖&nbsp;<span class="tp-gender-pill ${gCls}">${esc(gInfo.label)}</span></div>
          <div>លេខទូរស័ព្ទ៖&nbsp;<strong>${esc(plan.phone || '—')}</strong></div>
          <div>ចំនួនថ្នាក់៖&nbsp;<span class="tp-info-pill">${esc(clsCountStr)} ថ្នាក់</span></div>
          <div>សិស្សសរុប៖&nbsp;<span class="tp-info-pill">${plan.totalStudents} នាក់</span>&nbsp;(ស្រី&nbsp;<strong>${femCount} នាក់</strong>)</div>
        </div>`;
    };

    const buildSignatureHtml = (plan) => `
      <div class="tp-sign-section">
        <div class="tp-sign-top">
          <div class="tp-sign-left">
            <div>បានឃើញ និងពិនិត្យត្រឹមត្រូវ</div>
            <div class="tp-moul" style="font-size:9pt; margin-top:2px;">នាយករងបច្ចេកទេស</div>
          </div>
          <div class="tp-sign-right">
            ${showDate ? `<div>${esc(lunarLine)}</div><div>${esc(solarLine)}</div>` : ''}
            <div style="margin-top:2px;">ហត្ថលេខានិងឈ្មោះគ្រូមុខវិជ្ជា</div>
            <div style="height:34px;"></div>
            <div class="tp-moul" style="font-size:9.3pt;">${esc(plan.teacherName)}</div>
          </div>
        </div>
        <div class="tp-sign-bottom">
          <div>បានឃើញ និង ឯកភាព</div>
          <div class="tp-moul" style="font-size:9.2pt; margin-top:2px;">គណៈកម្មការគ្រប់គ្រងសាលារៀន</div>
        </div>
      </div>`;

    const buildPageFooterHtml = (pageNum) => `
      <div class="tp-page-footer">
        <div>កាលបរិច្ឆេទ៖ ${esc(timestampStr)}</div>
        <div>ទំព័រទី ${pageNum}</div>
        <div>ទម្រង់៖ សម្រាប់គ្រូមុខវិជ្ជា</div>
      </div>`;

    // Paginate each teacher cleanly (every class block includes its own 34-column rotated header):
    // - Page 1: Header + Summary Table + up to 2 class blocks (or 1 block + signature if total <= 1)
    // - Middle pages: up to 3 class blocks per page
    // - Last page: up to 3 class blocks + signatures
    const allPageHtmls = [];

    plans.forEach((plan, pIdx) => {
      const blocks = plan.classBlocks || [];
      const pages = [];

      if (blocks.length === 0) {
        pages.push({ isFirst: true, blocks: [], hasSig: true });
      } else if (blocks.length === 1) {
        pages.push({ isFirst: true, blocks: [blocks[0]], hasSig: true });
      } else if (blocks.length === 2) {
        // Balanced 2-page layout: avoids an almost-blank signature-only page 2
        pages.push({ isFirst: true, blocks: [blocks[0]], hasSig: false });
        pages.push({ isFirst: false, blocks: [blocks[1]], hasSig: true });
      } else {
        // Page 1 gets first 2 blocks
        pages.push({ isFirst: true, blocks: blocks.slice(0, 2), hasSig: false });
        let idx = 2;
        while (idx < blocks.length) {
          const remaining = blocks.length - idx;
          if (remaining <= 3) {
            pages.push({ isFirst: false, blocks: blocks.slice(idx), hasSig: true });
            idx = blocks.length;
          } else {
            const take = 3;
            pages.push({ isFirst: false, blocks: blocks.slice(idx, idx + take), hasSig: false });
            idx += take;
          }
        }
      }

      pages.forEach((pg, pageIdx) => {
        const pageNum = pageIdx + 1;
        const pageLabel = plans.length > 1
          ? `${plan.teacherName} • ទំព័រ ${pageNum}/${pages.length}`
          : `ទំព័រទី ${pageNum}/${pages.length}`;

        let bodyContent = '';
        if (pg.isFirst) {
          bodyContent += buildDocHeaderHtml(plan);
          bodyContent += buildSummaryTableHtml(plan);
        }

        if (pg.blocks.length > 0) {
          // Render the full 34-column rotated table header on every single class block
          pg.blocks.forEach(cb => {
            bodyContent += buildClassBlockHtml(cb);
          });
        }

        if (pg.hasSig) {
          bodyContent += buildSignatureHtml(plan);
        }

        const styleOnce = (pIdx === 0 && pageIdx === 0) ? scopedStyle : '';
        allPageHtmls.push(`
          <div class="csr-page-sheet tp-page-sheet" data-page-label="${esc(pageLabel)}" data-page-title="${esc(data.title)}">
            ${styleOnce}
            <div class="tp-page-body">${bodyContent}</div>
            ${buildPageFooterHtml(pageNum)}
          </div>`);
      });
    });

    return allPageHtmls.join('');
  };

  /**
   * Exports Teacher Teaching Plan(s) to Excel (.xlsx) via ExcelJS with exact official formatting.
   */
  AppProto.exportTeacherTeachingPlanExcel = async function (data) {
    if (typeof ExcelJS === 'undefined') {
      this.showToast('មិនមានបណ្ណាល័យ ExcelJS ឡើយ!', 'error');
      return;
    }
    const meta = (data && data.teacherPlanMeta) || {};
    const plans = meta.teacherPlans || [];
    if (!plans.length) {
      this.showToast('មិនមានទិន្នន័យគ្រូមុខវិជ្ជាសម្រាប់នាំចេញទេ!', 'warning');
      return;
    }

    const f = (data && data.filters) || {};
    const signDateVal = (f.signDate) || new Date().toISOString().slice(0, 10);
    let lunarLine = 'ថ្ងៃ................ខែ...............ឆ្នាំមមី អដ្ឋស័ក ព.ស. ២៥៧០';
    let solarLine = 'ស្រីស្នំ, ថ្ងៃទី..........ខែ...........ឆ្នាំ ២០២៦';
    try {
      const l = this.getKhmerLunarDate(signDateVal);
      if (l) lunarLine = l.replace('ពុទ្ធសករាជ', 'ព.ស.');
    } catch (_) { }
    try {
      const sol = this.formatKhmerDocSolarDate(signDateVal, 'ស្រីស្នំ');
      if (sol) solarLine = sol;
    } catch (_) { }
    const showDate = f.showDate !== false;
    const timestampStr = formatFooterTimestamp(meta.generatedAt);

    const wb = new ExcelJS.Workbook();
    wb.creator = 'SMS-V.01';

    const FONT_MUOL = 'Khmer OS Muol Light';
    const FONT_SIEMREAP = 'Khmer OS Siemreap';
    const BLACK = { argb: 'FF0F172A' };
    const NAVY = { argb: 'FF1E3A8A' };
    const ROYAL = { argb: 'FF1D4ED8' };
    const RED = { argb: 'FFDC2626' };
    const DARK_RED = { argb: 'FFBE123C' };
    const BLUE = { argb: 'FF1D4ED8' };
    const BORDER_SLATE = { argb: 'FF94A3B8' };
    const THIN_BORDER = {
      top: { style: 'thin', color: BORDER_SLATE },
      left: { style: 'thin', color: BORDER_SLATE },
      bottom: { style: 'thin', color: BORDER_SLATE },
      right: { style: 'thin', color: BORDER_SLATE }
    };

    const dividerUri = typeof this.getKhmerHeaderDivider === 'function' ? this.getKhmerHeaderDivider() : '';
    let dividerImgId = null;
    try {
      if (dividerUri && dividerUri.startsWith('data:image/')) {
        dividerImgId = wb.addImage({ base64: dividerUri, extension: dividerUri.includes('png') ? 'png' : 'jpeg' });
      }
    } catch (_) { }

    const usedNames = new Set();
    const safeSheetName = (raw) => {
      let base = String(raw || 'ផែនការគ្រូ').replace(/[\\\/\*?:[\]]/g, '').trim() || 'ផែនការគ្រូ';
      if (base.length > 28) base = base.slice(0, 28);
      let name = base;
      let idx = 2;
      while (usedNames.has(name)) {
        name = `${base.slice(0, 25)}_${idx++}`;
      }
      usedNames.add(name);
      return name;
    };

    plans.forEach(plan => {
      const ws = wb.addWorksheet(safeSheetName(plan.teacherName), {
        views: [{ showGridLines: true }],
        pageSetup: {
          paperSize: 9,
          orientation: 'portrait',
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 0,
          margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.45, header: 0.15, footer: 0.2 }
        },
        headerFooter: {
          oddFooter: `&Lកាលបរិច្ឆេទ៖ ${timestampStr}&Cទំព័រទី &P&Rទម្រង់៖ សម្រាប់គ្រូមុខវិជ្ជា`
        }
      });

      // 34 columns for exact alignment of the 1-year / 3-month class grid
      const TOTAL_COLS = 34;
      ws.columns = [
        { width: 5.2 }, // Col 1: និទ្ទេស
        { width: 4.4 }, // Col 2: ដើមឆ្នាំ
        ...Array(32).fill(0).map((_, i) => {
          const mod = i % 8;
          if (mod === 6) return { width: 3.6 }; // ចំនួនសិស្ស
          if (mod === 7) return { width: 4.2 }; // ភាគរយចុងឆ្នាំ
          return { width: 3.1 }; // គ្រោង / ជាក់ស្ដែង
        })
      ];

      const styleRange = (r1, c1, r2, c2, opts = {}) => {
        for (let r = r1; r <= r2; r++) {
          for (let c = c1; c <= c2; c++) {
            const cell = ws.getCell(r, c);
            if (opts.font) cell.font = opts.font;
            if (opts.alignment) cell.alignment = opts.alignment;
            if (opts.fill) cell.fill = opts.fill;
            if (opts.border) cell.border = opts.border;
          }
        }
      };

      // Top Header (Rows 1–7): Centered Kingdom/Motto (larger Kingdom) + Left School Lines
      ws.mergeCells(1, 1, 1, TOTAL_COLS);
      ws.getCell(1, 1).value = 'ព្រះរាជាណាចក្រកម្ពុជា';
      styleRange(1, 1, 1, TOTAL_COLS, { font: { name: FONT_MUOL, size: 12.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(1).height = 24;

      ws.mergeCells(2, 1, 2, TOTAL_COLS);
      ws.getCell(2, 1).value = 'ជាតិ សាសនា ព្រះមហាក្សត្រ';
      styleRange(2, 1, 2, TOTAL_COLS, { font: { name: FONT_MUOL, size: 10.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(2).height = 20;

      if (dividerImgId !== null) {
        ws.addImage(dividerImgId, { tl: { col: 14.3, row: 2.1 }, ext: { width: 140, height: 12 } });
      }
      ws.getRow(3).height = 15;

      ws.mergeCells(4, 1, 4, 15);
      ws.getCell(4, 1).value = 'មន្ទីរអប់រំយុវជន និងកីឡា ខេត្តសៀមរាប';
      styleRange(4, 1, 4, 15, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'left', vertical: 'middle' } });
      ws.getRow(4).height = 17;

      ws.mergeCells(5, 1, 5, 15);
      ws.getCell(5, 1).value = 'វិទ្យាល័យ ២៨ មករា';
      styleRange(5, 1, 5, 15, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'left', vertical: 'middle' } });
      ws.getRow(5).height = 17;

      // Title (Rows 6–7)
      ws.mergeCells(6, 1, 6, TOTAL_COLS);
      ws.getCell(6, 1).value = data.title;
      styleRange(6, 1, 6, TOTAL_COLS, { font: { name: FONT_MUOL, size: 11.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(6).height = 22;

      ws.mergeCells(7, 1, 7, TOTAL_COLS);
      ws.getCell(7, 1).value = `ឆ្នាំសិក្សា ${meta.academicYearKh || '២០២៦-២០២៧'}`;
      styleRange(7, 1, 7, TOTAL_COLS, { font: { name: FONT_MUOL, size: 10.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(7).height = 20;

      // Teacher Info Row (Row 8)
      const femCount = Number(plan.totalFemaleStudents) || 0;
      const gInfo = formatTeacherGenderInfo(plan.gender);
      ws.mergeCells(8, 1, 8, 9);
      ws.getCell(8, 1).value = `ឈ្មោះគ្រូមុខវិជ្ជា៖   ${plan.teacherName}`;
      styleRange(8, 1, 8, 9, { font: { name: FONT_SIEMREAP, size: 9.2, bold: true, color: NAVY }, alignment: { horizontal: 'left', vertical: 'middle' }, border: THIN_BORDER });

      ws.mergeCells(8, 10, 8, 13);
      ws.getCell(8, 10).value = `ភេទ៖ ${gInfo.label}`;
      styleRange(8, 10, 8, 13, { font: { name: FONT_SIEMREAP, size: 9, bold: true, color: gInfo.isFemale ? DARK_RED : (gInfo.isMale ? ROYAL : BLACK) }, alignment: { horizontal: 'center', vertical: 'middle' }, border: THIN_BORDER });

      ws.mergeCells(8, 14, 8, 19);
      ws.getCell(8, 14).value = `លេខទូរស័ព្ទ៖  ${plan.phone || '—'}`;
      styleRange(8, 14, 8, 19, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'left', vertical: 'middle' }, border: THIN_BORDER });

      ws.mergeCells(8, 20, 8, 24);
      ws.getCell(8, 20).value = `ចំនួនថ្នាក់៖  ${String(plan.classCount).padStart(2, '0')} ថ្នាក់`;
      styleRange(8, 20, 8, 24, { font: { name: FONT_SIEMREAP, size: 9, bold: true, color: ROYAL }, alignment: { horizontal: 'center', vertical: 'middle' }, border: THIN_BORDER });

      ws.mergeCells(8, 25, 8, TOTAL_COLS);
      ws.getCell(8, 25).value = `សិស្សសរុប៖  ${plan.totalStudents} នាក់ (ស្រី ${femCount} នាក់)`;
      styleRange(8, 25, 8, TOTAL_COLS, { font: { name: FONT_SIEMREAP, size: 9, bold: true, color: NAVY }, alignment: { horizontal: 'right', vertical: 'middle' }, border: THIN_BORDER });
      ws.getRow(8).height = 24;

      // Top Summary Table (Rows 9–19)
      // Each year occupies 4 grid cols (2 cols for ចំនួន + 2 cols for ភាគរយ)
      const yrs = plan.displayYears || [4, 5, 6];
      const activeYr = Number(meta.targetYear) || yrs[0];
      const sumHeadR1 = 9;
      const sumHeadR2 = 10;

      ws.mergeCells(sumHeadR1, 1, sumHeadR2, 2);
      ws.getCell(sumHeadR1, 1).value = 'និទ្ទេស';
      styleRange(sumHeadR1, 1, sumHeadR2, 2, {
        font: { name: FONT_SIEMREAP, size: 9.2, bold: true, color: NAVY },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: THIN_BORDER
      });

      let curCol = 3;
      const yrColRanges = [];
      yrs.forEach(y => {
        const cStart = curCol;
        const isAct = y === activeYr;
        ws.mergeCells(sumHeadR1, cStart, sumHeadR1, cStart + 3);
        ws.getCell(sumHeadR1, cStart).value = isAct ? `${GEIP_TARGET_YEARS[y].label} ★ កំពុងអនុវត្ត` : GEIP_TARGET_YEARS[y].label;
        ws.mergeCells(sumHeadR2, cStart, sumHeadR2, cStart + 1);
        ws.getCell(sumHeadR2, cStart).value = 'ចំនួន';
        ws.mergeCells(sumHeadR2, cStart + 2, sumHeadR2, cStart + 3);
        ws.getCell(sumHeadR2, cStart + 2).value = 'ភាគរយ';
        styleRange(sumHeadR1, cStart, sumHeadR1, cStart + 3, {
          font: { name: FONT_SIEMREAP, size: 9, bold: true, color: isAct ? NAVY : BLACK },
          alignment: { horizontal: 'center', vertical: 'middle' },
          border: THIN_BORDER
        });
        styleRange(sumHeadR2, cStart, sumHeadR2, cStart + 3, {
          font: { name: FONT_SIEMREAP, size: 8.8, bold: true, color: isAct ? NAVY : BLACK },
          alignment: { horizontal: 'center', vertical: 'middle' },
          border: THIN_BORDER
        });
        yrColRanges.push({ y, isAct, cCnt: cStart, cPct: cStart + 2 });
        curCol += 4;
      });

      const noteStartCol = curCol;
      ws.mergeCells(sumHeadR1, noteStartCol, sumHeadR2, TOTAL_COLS);
      ws.getCell(sumHeadR1, noteStartCol).value = 'កំណត់សម្គាល់';
      styleRange(sumHeadR1, noteStartCol, sumHeadR2, TOTAL_COLS, {
        font: { name: FONT_SIEMREAP, size: 9.2, bold: true, color: NAVY },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: THIN_BORDER
      });
      ws.getRow(sumHeadR1).height = 24;
      ws.getRow(sumHeadR2).height = 21;

      let curRow = 11;
      MENTION_ROWS.forEach((mKey, rIdx) => {
        const metaRow = MENTION_ROW_STYLE_MAP[mKey] || MENTION_ROW_STYLE_MAP.A;
        const isSummaryRow = (mKey === 'ABC' || mKey === 'DEF' || mKey === 'សរុប');
        const rowFontColor = isSummaryRow ? { argb: metaRow.fontHex } : BLACK;

        ws.mergeCells(curRow, 1, curRow, 2);
        ws.getCell(curRow, 1).value = mKey;

        yrColRanges.forEach((yrInfo, yIdx) => {
          const yrObj = plan.summaryByYear[yIdx];
          ws.mergeCells(curRow, yrInfo.cCnt, curRow, yrInfo.cCnt + 1);
          ws.getCell(curRow, yrInfo.cCnt).value = yrObj.counts[mKey];
          ws.mergeCells(curRow, yrInfo.cPct, curRow, yrInfo.cPct + 1);
          ws.getCell(curRow, yrInfo.cPct).value = `${yrObj.pcts[mKey]}%`;
        });

        ws.mergeCells(curRow, noteStartCol, curRow, TOTAL_COLS);
        if (rIdx === 0 && plan.noteText) {
          ws.getCell(curRow, noteStartCol).value = plan.noteText;
        }

        styleRange(curRow, 1, curRow, TOTAL_COLS, {
          font: { name: FONT_SIEMREAP, size: 9.2, bold: isSummaryRow, color: rowFontColor },
          alignment: { horizontal: 'center', vertical: 'middle' },
          border: THIN_BORDER
        });
        ws.getCell(curRow, 1).font = { name: FONT_SIEMREAP, size: 9.2, bold: true, color: { argb: metaRow.fontHex } };

        yrColRanges.forEach((yrInfo) => {
          if (yrInfo.isAct) {
            styleRange(curRow, yrInfo.cCnt, curRow, yrInfo.cPct + 1, {
              font: { name: FONT_SIEMREAP, size: 9.2, bold: true, color: isSummaryRow ? rowFontColor : NAVY }
            });
          }
        });

        if (rIdx === 0 && plan.noteText) {
          ws.getCell(curRow, noteStartCol).alignment = { horizontal: 'left', vertical: 'middle' };
        }
        ws.getRow(curRow).height = 21;
        curRow++;
      });

      // Compact Color Legend Row (Row 20)
      ws.mergeCells(curRow, 1, curRow, TOTAL_COLS);
      ws.getCell(curRow, 1).value = 'សម្គាល់ពណ៌៖   ● គ្រោងប្រចាំខែ (ពណ៌ខៀវ • អក្សរធម្មតា)   ● ដើមឆ្នាំ / ជាក់ស្ដែង (ពណ៌ក្រហម • អក្សរធម្មតា)   ● ចំនួនសិស្ស & ភាគរយចុងឆ្នាំ (ពណ៌តាមនិទ្ទេស A–F)';
      styleRange(curRow, 1, curRow, TOTAL_COLS, {
        font: { name: FONT_SIEMREAP, size: 8, bold: false, color: NAVY },
        alignment: { horizontal: 'left', vertical: 'middle' }
      });
      ws.getRow(curRow).height = 19;
      curRow++;

      // Helper to write the 34-column 3-row structured Quarter + Month + Plan/Actual header block
      const writeGridHeader = () => {
        const rQ = curRow;
        const r1 = curRow + 1;
        const r2 = curRow + 2;
        ws.mergeCells(rQ, 1, r2, 1);
        ws.getCell(rQ, 1).value = 'និទ្ទេស';
        ws.mergeCells(rQ, 2, r2, 2);
        ws.getCell(rQ, 2).value = 'ដើមឆ្នាំ';

        styleRange(rQ, 1, r2, 1, {
          font: { name: FONT_SIEMREAP, size: 8.4, bold: true, color: BLACK },
          alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
          border: THIN_BORDER
        });
        styleRange(rQ, 2, r2, 2, {
          font: { name: FONT_SIEMREAP, size: 8.4, bold: true, color: RED },
          alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
          border: THIN_BORDER
        });

        let c = 3;
        QUARTER_MONTHS.forEach((q) => {
          const qStartCol = c;
          ws.mergeCells(rQ, qStartCol, rQ, qStartCol + 7);
          ws.getCell(rQ, qStartCol).value = q.label;
          styleRange(rQ, qStartCol, rQ, qStartCol + 7, {
            font: { name: FONT_SIEMREAP, size: 8.4, bold: true, color: BLACK },
            alignment: { horizontal: 'center', vertical: 'middle' },
            border: THIN_BORDER
          });

          q.months.forEach(m => {
            ws.mergeCells(r1, c, r1, c + 1);
            ws.getCell(r1, c).value = `ចុងខែ\n${m.label}`;
            styleRange(r1, c, r1, c + 1, {
              font: { name: FONT_SIEMREAP, size: 7.8, bold: true, color: BLACK },
              alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
              border: THIN_BORDER
            });
            ws.getCell(r2, c).value = 'គ្រោង';
            styleRange(r2, c, r2, c, {
              font: { name: FONT_SIEMREAP, size: 7.6, bold: true, color: BLUE },
              alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
              border: THIN_BORDER
            });
            ws.getCell(r2, c + 1).value = 'ជាក់ស្ដែង';
            styleRange(r2, c + 1, r2, c + 1, {
              font: { name: FONT_SIEMREAP, size: 7.6, bold: true, color: RED },
              alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
              border: THIN_BORDER
            });
            c += 2;
          });

          ws.mergeCells(r1, c, r2, c);
          ws.getCell(r1, c).value = 'ចំនួនសិស្ស';
          ws.mergeCells(r1, c + 1, r2, c + 1);
          ws.getCell(r1, c + 1).value = 'ភាគរយចុងឆ្នាំ';
          styleRange(r1, c, r2, c + 1, {
            font: { name: FONT_SIEMREAP, size: 8, bold: true, color: BLACK },
            alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
            border: THIN_BORDER
          });
          c += 2;
        });

        ws.getRow(rQ).height = 22;
        ws.getRow(r1).height = 30;
        ws.getRow(r2).height = 52;
        curRow += 3;
      };

      // Per-Class Blocks (every class block includes its own rotated 34-column header)
      const classBlocks = plan.classBlocks || [];
      const totalBlocks = classBlocks.length;
      classBlocks.forEach((cb, idx) => {
        // Class Info Bar
        const targetLabelSuffix = cb.classTargetYear !== meta.targetYear
          ? ` (គោលដៅ${GEIP_TARGET_YEARS[cb.classTargetYear].label})`
          : '';
        ws.mergeCells(curRow, 1, curRow, 7);
        ws.getCell(curRow, 1).value = `មុខវិជ្ជា៖   ${cb.subjectName}`;
        ws.mergeCells(curRow, 8, curRow, 15);
        ws.getCell(curRow, 8).value = `ថ្នាក់ទី   ${cb.className}${targetLabelSuffix}`;
        ws.mergeCells(curRow, 16, curRow, 20);
        ws.getCell(curRow, 16).value = `សិស្សសរុប  ${cb.totalStudents} នាក់`;
        ws.mergeCells(curRow, 21, curRow, 25);
        ws.getCell(curRow, 21).value = `ស្រី   ${cb.femaleStudents} នាក់`;
        ws.mergeCells(curRow, 26, curRow, TOTAL_COLS);
        ws.getCell(curRow, 26).value = 'ហត្ថលេខា..........................';

        styleRange(curRow, 1, curRow, TOTAL_COLS, {
          font: { name: FONT_SIEMREAP, size: 9, bold: false, color: BLACK },
          alignment: { horizontal: 'left', vertical: 'middle' },
          border: THIN_BORDER
        });
        ws.getCell(curRow, 1).font = { name: FONT_SIEMREAP, size: 9, bold: true, color: NAVY };
        ws.getCell(curRow, 8).font = { name: FONT_SIEMREAP, size: 9, bold: true, color: ROYAL };
        ws.getCell(curRow, 26).alignment = { horizontal: 'right', vertical: 'middle' };
        ws.getRow(curRow).height = 23;
        curRow++;

        // Write rotated 34-column header for every class block
        writeGridHeader();

        // 9 Mention Rows (A..F, ABC, DEF, សរុប)
        MENTION_ROWS.forEach(mKey => {
          const metaRow = MENTION_ROW_STYLE_MAP[mKey] || MENTION_ROW_STYLE_MAP.A;
          const isSummaryRow = (mKey === 'ABC' || mKey === 'DEF' || mKey === 'សរុប');
          const rowFontColor = isSummaryRow ? { argb: metaRow.fontHex } : BLACK;
          const isTot = mKey === 'សរុប';
          const earlyVal = cb.early && cb.early.hasAnyScore
            ? cb.early.counts[mKey]
            : (isTot ? cb.totalStudents : '');

          ws.getCell(curRow, 1).value = mKey;
          ws.getCell(curRow, 2).value = earlyVal;

          let c = 3;
          const tCnt = cb.target.counts[mKey];
          const tPct = cb.target.pcts[mKey];
          const plannedCols = [];
          const actualCols = [];
          const targetCols = [];
          QUARTER_MONTHS.forEach(q => {
            q.months.forEach(m => {
              const pObj = (meta.showPlannedMonthly !== false && cb.monthlyPlanned) ? cb.monthlyPlanned[m.key] : null;
              const planVal = (pObj && pObj[mKey] !== undefined && pObj[mKey] !== null) ? pObj[mKey] : '';
              const mRes = cb.monthlyActuals && cb.monthlyActuals[m.key];
              const actVal = (mRes && mRes.hasAnyScore) ? mRes.counts[mKey] : '';
              ws.getCell(curRow, c).value = planVal;
              if (planVal !== '') plannedCols.push(c);
              ws.getCell(curRow, c + 1).value = actVal;
              if (actVal !== '') actualCols.push(c + 1);
              c += 2;
            });
            ws.getCell(curRow, c).value = tCnt;
            ws.getCell(curRow, c + 1).value = `${tPct}%`;
            targetCols.push(c, c + 1);
            c += 2;
          });

          styleRange(curRow, 1, curRow, TOTAL_COLS, {
            font: { name: FONT_SIEMREAP, size: 8.8, bold: isSummaryRow, color: rowFontColor },
            alignment: { horizontal: 'center', vertical: 'middle' },
            border: THIN_BORDER
          });
          ws.getCell(curRow, 1).font = { name: FONT_SIEMREAP, size: 8.8, bold: true, color: { argb: metaRow.fontHex } };
          ws.getCell(curRow, 2).font = { name: FONT_SIEMREAP, size: 8.8, bold: isSummaryRow, color: RED };

          plannedCols.forEach(pc => {
            ws.getCell(curRow, pc).font = { name: FONT_SIEMREAP, size: 8.8, bold: isSummaryRow, color: BLUE };
          });
          actualCols.forEach(ac => {
            ws.getCell(curRow, ac).font = { name: FONT_SIEMREAP, size: 8.8, bold: isSummaryRow, color: RED };
          });
          targetCols.forEach(tc => {
            ws.getCell(curRow, tc).font = {
              name: FONT_SIEMREAP,
              size: 8.6,
              bold: true,
              color: { argb: metaRow.fontHex }
            };
          });
          ws.getRow(curRow).height = 20.5;
          curRow++;
        });

        curRow++; // 1 spacer row between classes

        // Keep each class block's header + 9 rows intact on the same Excel print page
        // (Matches HTML/PDF pagination: 2 blocks => 1 + 1+sig; 3+ blocks => 2 on Page 1, then 3 per page)
        const shouldBreakAfterTwoTotal = (totalBlocks === 2 && idx === 0);
        const shouldBreakAfterPage1 = (totalBlocks >= 3 && idx === 1);
        const shouldBreakAfterMiddlePage = (totalBlocks >= 3 && idx > 1 && (idx - 1) % 3 === 0 && idx < totalBlocks - 1);
        if (shouldBreakAfterTwoTotal || shouldBreakAfterPage1 || shouldBreakAfterMiddlePage) {
          try { ws.getRow(curRow - 1).addPageBreak(); } catch (_) { }
        }
      });

      // Signature Section
      if (showDate) {
        ws.mergeCells(curRow, 18, curRow, TOTAL_COLS);
        ws.getCell(curRow, 18).value = lunarLine;
        styleRange(curRow, 18, curRow, TOTAL_COLS, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
        ws.getRow(curRow).height = 18;
        curRow++;

        ws.mergeCells(curRow, 18, curRow, TOTAL_COLS);
        ws.getCell(curRow, 18).value = solarLine;
        styleRange(curRow, 18, curRow, TOTAL_COLS, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
        ws.getRow(curRow).height = 18;
        curRow++;
      }

      ws.mergeCells(curRow, 18, curRow, TOTAL_COLS);
      ws.getCell(curRow, 18).value = 'ហត្ថលេខានិងឈ្មោះគ្រូមុខវិជ្ជា';
      styleRange(curRow, 18, curRow, TOTAL_COLS, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 18;
      curRow++;

      ws.mergeCells(curRow, 1, curRow, 14);
      ws.getCell(curRow, 1).value = 'បានឃើញ និងពិនិត្យត្រឹមត្រូវ';
      styleRange(curRow, 1, curRow, 14, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 18;
      curRow++;

      ws.mergeCells(curRow, 1, curRow, 14);
      ws.getCell(curRow, 1).value = 'នាយករងបច្ចេកទេស';
      styleRange(curRow, 1, curRow, 14, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 19;
      curRow++;

      ws.mergeCells(curRow, 18, curRow, TOTAL_COLS);
      ws.getCell(curRow, 18).value = plan.teacherName;
      styleRange(curRow, 18, curRow, TOTAL_COLS, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 20;
      curRow += 2;

      ws.mergeCells(curRow, 8, curRow, 27);
      ws.getCell(curRow, 8).value = 'បានឃើញ និង ឯកភាព';
      styleRange(curRow, 8, curRow, 27, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 18;
      curRow++;

      ws.mergeCells(curRow, 8, curRow, 27);
      ws.getCell(curRow, 8).value = 'គណៈកម្មការគ្រប់គ្រងសាលារៀន';
      styleRange(curRow, 8, curRow, 27, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 20;
    });

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const yrTag = String(meta.academicYear || '2026-2027').replace(/\s+/g, '');
    const nameSuffix = plans.length === 1 ? plans[0].teacherName : `គ្រូទាំងអស់_${plans.length}នាក់`;
    a.href = url;
    a.download = `ផែនការគ្រូបង្រៀន_ឆ្នាំទី${meta.targetYear || 4}_${nameSuffix}_${yrTag}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    this.showToast(`បាននាំចេញផែនការគ្រូបង្រៀន (${plans.length} នាក់) ជា Excel ជោគជ័យ!`, 'success');
  };

  /* ==========================================================================
     Homeroom Class Teaching Plan Report Module (ផែនការថ្នាក់រៀន — គ.ក.អ.ច)
     ផែនការបង្រៀន៣ឆ្នាំ ១ឆ្នាំ និង៣ខែ តាមថ្នាក់រៀន (ទម្រង់៖ សម្រាប់គ្រូទទួលបន្ទុកថ្នាក់)
     Shares the exact same GEIP target math, AI planner, and teacherTeachingPlans
     store so Subject Teachers and Homeroom Teachers stay 100% synchronized.
     ========================================================================== */

  // Canonical 10 core GEIP subjects in exact official Class Plan PDF order
  const CORE_CLASS_PLAN_SUBJECTS = [
    'kh', 'math', 'phy', 'chem', 'bio', 'his', 'geo_env', 'geo', 'moral', 'eng'
  ];
  const LS_CP_CORE_ONLY_KEY = 'sms_class_plan_core_only';
  const CP_GRADE_LABELS_KH = {
    ALL: 'គ្រប់កម្រិតថ្នាក់',
    grade_7: 'ថ្នាក់ទី៧',
    grade_8: 'ថ្នាក់ទី៨',
    grade_9: 'ថ្នាក់ទី៩',
    grade_10: 'ថ្នាក់ទី១០',
    grade_11_sci: 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ',
    grade_11_soc: 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រសង្គម',
    grade_12_sci: 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ',
    grade_12_soc: 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រសង្គម'
  };

  /**
   * Resolves the ordered list of target classes for Class Teaching Plan (ផែនការថ្នាក់រៀន).
   * When classVal === 'ALL', returns ALL classes belonging to the selected grade level (and program).
   */
  AppProto.getResolvedClassTeachingPlanTargetClasses = function (f) {
    const gradeSel = document.getElementById('reportGradeSelect');
    const progSel = document.getElementById('reportProgramSelect');
    const classSel = document.getElementById('reportClassSelect');

    const gradeKey = String((f && f.gradeKey) || (gradeSel && gradeSel.value) || 'ALL').trim() || 'ALL';
    const program = String((f && f.program) || (progSel && progSel.value) || 'ALL').trim() || 'ALL';
    const rawCls = String((f && f.classVal) || (classSel && classSel.value) || 'ALL').trim() || 'ALL';
    const gradeLabel = CP_GRADE_LABELS_KH[gradeKey] || gradeKey;

    if (rawCls && rawCls !== 'ALL') {
      return {
        isAllClasses: false,
        gradeKey,
        program,
        gradeLabel,
        classes: [rawCls]
      };
    }

    const validStudents = (this.students || []).filter(s =>
      s &&
      !(typeof this.isIncompleteLateStudent === 'function' && this.isIncompleteLateStudent(s)) &&
      !(typeof this.isGuestStudent === 'function' && this.isGuestStudent(s))
    );

    let classes = [];
    if (gradeKey === 'ALL') {
      const allGradeKeys = typeof this.getReportGradeKeys === 'function'
        ? this.getReportGradeKeys()
        : ['grade_7', 'grade_8', 'grade_9', 'grade_10', 'grade_11_sci', 'grade_11_soc', 'grade_12_sci', 'grade_12_soc'];
      allGradeKeys.forEach(gk => {
        if (typeof this.getClassListForGradeKey === 'function') {
          classes.push(...(this.getClassListForGradeKey(gk) || []));
        }
      });
      classes.push(...validStudents.map(s => String(s.class || s.newClass || '').trim()).filter(Boolean));
    } else {
      if (typeof this.getClassListForGradeKey === 'function') {
        classes.push(...(this.getClassListForGradeKey(gradeKey) || []));
      }
      classes.push(
        ...validStudents
          .filter(s => typeof this.studentMatchesGrade === 'function' ? this.studentMatchesGrade(s, gradeKey) : true)
          .map(s => String(s.class || s.newClass || '').trim())
          .filter(Boolean)
      );
    }

    // Also include options currently populated in #reportClassSelect when matching the DOM grade selector
    if (classSel && (!gradeSel || gradeSel.value === gradeKey)) {
      Array.from(classSel.options || []).forEach(opt => {
        const v = String((opt && opt.value) || '').trim();
        if (v && v !== 'ALL') classes.push(v);
      });
    }

    classes = Array.from(new Set(classes.map(c => String(c || '').trim()).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    // Respect RBAC allowed classes if logged in as a homeroom teacher
    if (typeof this.isHomeroomTeacherUser === 'function' && this.isHomeroomTeacherUser()) {
      const allowedSet = new Set(
        ((typeof this.getAllowedClassesForCurrentUser === 'function' && this.getAllowedClassesForCurrentUser()) || [])
          .map(c => String(c || '').trim().toUpperCase())
      );
      if (allowedSet.size > 0) {
        classes = classes.filter(c => allowedSet.has(c.toUpperCase()));
      }
    }

    // Filter by program when gradeKey === 'ALL' and a specific program (general / sci / soc) is selected
    if (gradeKey === 'ALL' && program && program !== 'ALL') {
      classes = classes.filter(c => {
        let gk = '';
        if (typeof this.getGradeKeyForClassName === 'function') gk = this.getGradeKeyForClassName(c) || '';
        if (!gk) {
          const sampleStu = validStudents.find(s => String(s.class || s.newClass || '').trim() === c);
          if (sampleStu && typeof this.getStudentGradeKeyForReport === 'function') {
            gk = this.getStudentGradeKeyForReport(sampleStu) || '';
          }
        }
        if (program === 'sci') return gk === 'grade_11_sci' || gk === 'grade_12_sci';
        if (program === 'soc') return gk === 'grade_11_soc' || gk === 'grade_12_soc';
        if (program === 'general') return ['grade_7', 'grade_8', 'grade_9', 'grade_10'].includes(gk);
        return true;
      });
    }

    // Prefer populated classes if at least one class in the scope has students
    const populated = classes.filter(c => this.getClassStudentPlanActualStudents(c).length > 0);
    if (populated.length > 0) {
      classes = populated;
    }

    return {
      isAllClasses: true,
      gradeKey,
      program,
      gradeLabel,
      classes
    };
  };

  AppProto.getClassTeachingPlanUiState = function () {
    if (!this.classTeachingPlanUiState) {
      let savedYear = 4;
      let savedStrategy = 'smart_balanced';
      let savedHorizon = '12_months';
      let savedCoreOnly = true;
      try {
        const raw = localStorage.getItem(LS_TARGET_YEAR_KEY);
        const parsed = parseInt(raw, 10);
        if (parsed >= 1 && parsed <= MAX_DEFINED_TARGET_YEAR) savedYear = parsed;
      } catch (_) { }
      try {
        const st = localStorage.getItem(LS_AI_STRATEGY_KEY);
        if (st && AI_PLAN_STRATEGIES.some(s => s.id === st)) savedStrategy = st;
      } catch (_) { }
      try {
        const hz = localStorage.getItem(LS_AI_HORIZON_KEY);
        if (hz && AI_PLAN_HORIZONS.some(h => h.id === hz)) savedHorizon = hz;
      } catch (_) { }
      try {
        const co = localStorage.getItem(LS_CP_CORE_ONLY_KEY);
        if (co === '0' || co === 'false') savedCoreOnly = false;
      } catch (_) { }

      this.classTeachingPlanUiState = {
        targetYear: savedYear,
        autoFillMonthly: true,
        autoUpgradeSubjectTarget: true,
        showPlannedMonthly: true,
        coreSubjectsOnly: savedCoreOnly,
        aiStrategy: savedStrategy,
        aiHorizon: savedHorizon,
        aiRunning: false,
        lastAiMessage: '',
        lastAiNoteSuggestion: '',
        editorOpen: false,
        editorSubjectKey: '',
        activeClassName: '',
        noteByClass: {},
        homeroomOverrideByClass: {}
      };
    } else {
      // Keep school targetYear synced if user changed it in Subject Teacher Plan
      try {
        const raw = localStorage.getItem(LS_TARGET_YEAR_KEY);
        const parsed = parseInt(raw, 10);
        if (parsed >= 1 && parsed <= MAX_DEFINED_TARGET_YEAR) {
          this.classTeachingPlanUiState.targetYear = parsed;
        }
      } catch (_) { }
    }
    return this.classTeachingPlanUiState;
  };

  /**
   * Resolves homeroom teacher info (name, phone, teacherId) for a class,
   * respecting per-class manual edits if entered in the Class Plan UI.
   */
  AppProto.resolveClassPlanHomeroomInfo = function (clsName, { ignoreOverride = false } = {}) {
    const cleanCls = String(clsName || '').trim();
    const ui = this.getClassTeachingPlanUiState();
    let teacherId = '';
    let name = '';
    let phone = '';
    let gender = '';

    if (cleanCls && typeof this.getAssignedHomeroomTeacher === 'function') {
      const assigned = this.getAssignedHomeroomTeacher(cleanCls, this.activeYear || '2026-2027');
      if (assigned) {
        teacherId = assigned.teacherId || '';
        name = assigned.name || '';
        phone = assigned.phone || '';
        if (assigned.gender) gender = assigned.gender;
      }
    }
    if (!name && cleanCls && typeof this.getAssignedHomeroomTeacherName === 'function') {
      name = this.getAssignedHomeroomTeacherName(cleanCls) || '';
    }
    if (teacherId || name) {
      const tm = (typeof this.getTmState === 'function' ? this.getTmState() : this.teacherManagement) || {};
      const teachers = Array.isArray(tm.teachers) ? tm.teachers : [];
      const matched = (teacherId && teachers.find(t => t && String(t.id || '').trim() === String(teacherId).trim()))
        || (name && teachers.find(t => t && String(t.khmerName || t.name || '').trim() === String(name).trim()));
      if (matched) {
        if (!phone && matched.phone) phone = matched.phone;
        if (!gender && matched.gender) gender = matched.gender;
      }
    }

    if (!ignoreOverride) {
      const ov = (ui.homeroomOverrideByClass && cleanCls) ? ui.homeroomOverrideByClass[cleanCls] : null;
      if (ov && typeof ov === 'object') {
        if (ov.name !== undefined) name = ov.name;
        if (ov.phone !== undefined) phone = ov.phone;
        if (ov.gender !== undefined) gender = ov.gender;
      }
    }

    return { teacherId, name: String(name || '').trim(), phone: String(phone || '').trim(), gender: String(gender || '').trim() };
  };

  /**
   * Looks up saved monthly planned counts ("គ្រោង") for a class + subject from the shared
   * teacherTeachingPlans store (checking exact teacherId key first, then class+subject fallback).
   */
  AppProto.resolveClassPlanSavedMonthly = function (teacherId, clsName, subjectCode, totalStudents, targetCounts) {
    const store = this.getTeacherTeachingPlanYearStore();
    const primaryTid = String(teacherId || '').trim() || 'UNASSIGNED';
    const primaryKey = this.makeTeacherPlanBlockKey(primaryTid, clsName, subjectCode);
    const cleanClsUpper = String(clsName || '').trim().toUpperCase();
    const cleanSub = String(subjectCode || '').trim();

    let foundKey = null;
    let rec = store[primaryKey];
    if (rec && rec.months && typeof rec.months === 'object') {
      foundKey = primaryKey;
    } else {
      // Fallback: match any existing record for the same (className, subjectCode)
      const suffix = `__${String(clsName || '').trim()}__${cleanSub}`;
      for (const [k, v] of Object.entries(store)) {
        if (!v || !v.months || typeof v.months !== 'object') continue;
        const matchRec = String(v.className || '').trim().toUpperCase() === cleanClsUpper && String(v.subjectCode || '').trim() === cleanSub;
        const matchKey = k.endsWith(suffix);
        if (matchRec || matchKey) {
          rec = v;
          foundKey = k;
          break;
        }
      }
    }

    if (!rec || !rec.months || typeof rec.months !== 'object') {
      return { record: null, blockKey: primaryKey, primaryKey, months: {}, hasPlanned: false };
    }

    const months = {};
    let countMonths = 0;
    ALL_MONTHS_ORDERED.forEach(m => {
      const rawM = rec.months[m.key];
      if (!rawM || typeof rawM !== 'object') return;
      const hasAnyVal = GRADE_KEYS.some(g => rawM[g] !== undefined && rawM[g] !== null && rawM[g] !== '');
      if (!hasAnyVal) return;
      months[m.key] = reconcileMentionCounts(rawM, totalStudents, targetCounts);
      countMonths++;
    });

    return {
      record: rec,
      blockKey: foundKey || primaryKey,
      primaryKey,
      months,
      hasPlanned: countMonths > 0
    };
  };

  /**
   * Builds all per-subject blocks for a single class (e.g. 7A) with subject teacher info,
   * early-year baseline, end-of-year targets (with optional auto-upgrade), monthly actuals,
   * and reconciled monthly planned ("គ្រោង") counts.
   */
  AppProto.buildClassTeachingPlanSubjectBlocks = function (clsName, {
    activeTargetYear = 4,
    autoUpgradeSubjectTarget = true,
    autoFillMonthly = true,
    coreSubjectsOnly = true
  } = {}) {
    const cleanCls = String(clsName || '').trim();
    const isFemaleStu = (s) => {
      const g = String((s && s.gender) || '').trim();
      return g === 'ស្រី' || g === 'ស' || g.toUpperCase() === 'F';
    };

    const students = this.getClassStudentPlanActualStudents(cleanCls);
    const totalStudents = students.length;
    const femaleStudents = students.filter(isFemaleStu).length;

    const tm = (typeof this.getTmState === 'function' ? this.getTmState() : this.teacherManagement) || {};
    const teachers = Array.isArray(tm.teachers) ? tm.teachers : [];
    const teacherById = new Map();
    teachers.forEach(t => {
      if (t && t.id) teacherById.set(String(t.id).trim(), t);
    });

    const saAll = (tm.subjectAssignments && typeof tm.subjectAssignments === 'object') ? tm.subjectAssignments : {};
    const activeYr = String(this.activeYear || '2026-2027').trim();
    let saByClass = saAll[activeYr];
    if (!saByClass || Object.keys(saByClass).length === 0) {
      const yrKeys = Object.keys(saAll).filter(k => saAll[k] && Object.keys(saAll[k]).length > 0).sort().reverse();
      saByClass = yrKeys.length > 0 ? saAll[yrKeys[0]] : {};
    }
    const clsSubMap = (saByClass && (saByClass[cleanCls] || saByClass[cleanCls.toUpperCase()])) || {};

    // Determine exact gradeKey (respecting Science / Social track for Grades 11-12)
    let gradeKey = '';
    for (const info of Object.values(clsSubMap)) {
      if (info && info.gradeKey) {
        gradeKey = info.gradeKey;
        break;
      }
    }
    if (!gradeKey && students.length > 0 && typeof this.getStudentGradeKeyForReport === 'function') {
      gradeKey = this.getStudentGradeKeyForReport(students[0]);
    }
    if (!gradeKey && typeof this.getGradeKeyForClassName === 'function') {
      gradeKey = this.getGradeKeyForClassName(cleanCls);
    }
    if (!gradeKey) {
      const gSel = document.getElementById('reportGradeSelect');
      gradeKey = (gSel && gSel.value && gSel.value !== 'ALL') ? gSel.value : 'grade_7';
    }

    const isLower = ['grade_7', 'grade_8', 'grade_9'].includes(gradeKey);

    // Curriculum metadata lookup
    const currList = (typeof this.getActiveSubjectsForGrade === 'function'
      ? this.getActiveSubjectsForGrade(gradeKey, false)
      : []) || [];
    const presetList = (typeof GRADE_PRESETS !== 'undefined' && GRADE_PRESETS[gradeKey] && Array.isArray(GRADE_PRESETS[gradeKey].subjects))
      ? GRADE_PRESETS[gradeKey].subjects
      : [];

    const resolveSubjectMeta = (subCode) => {
      const found = currList.find(s => s && s.code === subCode);
      if (found) {
        return {
          code: subCode,
          name: found.name || SUBJECT_FALLBACK_NAMES[subCode] || subCode,
          maxScore: Number(found.maxScore) > 0 ? Number(found.maxScore) : 50,
          order: Number(found.order) || 99
        };
      }
      const pFound = presetList.find(s => s && s.code === subCode);
      if (pFound) {
        return {
          code: subCode,
          name: pFound.name || SUBJECT_FALLBACK_NAMES[subCode] || subCode,
          maxScore: Number(pFound.maxScore) > 0 ? Number(pFound.maxScore) : 50,
          order: Number(pFound.order) || 99
        };
      }
      return {
        code: subCode,
        name: SUBJECT_FALLBACK_NAMES[subCode] || subCode,
        maxScore: 50,
        order: 99
      };
    };

    // Helper: resolve assigned subject teacher for a given subCode in this class
    const resolveSubjectTeacher = (subCode) => {
      let info = clsSubMap[subCode];
      if ((!info || !info.teacherId) && isLower && subCode === 'kh') {
        info = clsSubMap.kh_essay || clsSubMap.kh_dict || clsSubMap.reading_speed || info;
      }
      const tid = (info && info.teacherId) ? String(info.teacherId).trim() : '';
      const tObj = tid ? teacherById.get(tid) : null;
      return {
        teacherId: tid,
        teacherName: tObj ? String(tObj.khmerName || tObj.name || '').trim() : '',
        teacherGender: tObj ? String(tObj.gender || '').trim() : '',
        teacherPhone: tObj ? String(tObj.phone || '').trim() : ''
      };
    };

    // Collect candidate subject codes (deduplicating kh_dict/kh_essay/reading_speed into kh for Grades 7-9)
    const candidateCodes = [];
    const seenCodes = new Set();
    const addCode = (rawCode) => {
      let code = String(rawCode || '').trim();
      if (!code) return;
      if (isLower && (code === 'kh_dict' || code === 'kh_essay' || code === 'reading_speed')) {
        code = 'kh';
      }
      if (seenCodes.has(code)) return;
      seenCodes.add(code);
      candidateCodes.push(code);
    };

    CORE_CLASS_PLAN_SUBJECTS.forEach(c => addCode(c));
    Object.keys(clsSubMap).forEach(c => addCode(c));

    // Order: exact CORE_CLASS_PLAN_SUBJECTS order first, then remaining subjects by curriculum order
    candidateCodes.sort((a, b) => {
      const ia = CORE_CLASS_PLAN_SUBJECTS.indexOf(a);
      const ib = CORE_CLASS_PLAN_SUBJECTS.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      const ma = resolveSubjectMeta(a);
      const mb = resolveSubjectMeta(b);
      return (ma.order - mb.order) || String(ma.name).localeCompare(String(mb.name), 'km');
    });

    const subjectBlocks = [];
    candidateCodes.forEach(subCode => {
      const isCore = CORE_CLASS_PLAN_SUBJECTS.includes(subCode);
      const subMeta = resolveSubjectMeta(subCode);
      const subObj = { code: subMeta.code, name: subMeta.name, maxScore: subMeta.maxScore };
      const tInfo = resolveSubjectTeacher(subCode);

      const earlyRes = this.computeClassSubjectPeriodMentions(students, 'test_early', subObj, gradeKey, {
        treatMissingAsFIfTested: true
      });

      const monthlyActuals = {};
      let hasAnyMonthlyScore = false;
      if (autoFillMonthly || !isCore) {
        QUARTER_MONTHS.forEach(q => {
          q.months.forEach(m => {
            const mRes = this.computeClassSubjectPeriodMentions(students, m.periodKeys || [m.key], subObj, gradeKey, {
              treatMissingAsFIfTested: true
            });
            if (mRes && mRes.hasAnyScore) hasAnyMonthlyScore = true;
            if (autoFillMonthly) monthlyActuals[m.key] = mRes;
          });
        });
      }

      // If coreSubjectsOnly is enabled, keep the 10 core subjects + any extra subject that actually has scores
      if (coreSubjectsOnly && !isCore && !earlyRes.hasAnyScore && !hasAnyMonthlyScore) {
        return;
      }

      // Per-subject target year auto-upgrade (identical rule to Subject Teacher Plan)
      let subjectTargetYear = activeTargetYear;
      let targetCalc = this.computeTeacherPlanTargets(totalStudents, subjectTargetYear);
      if (autoUpgradeSubjectTarget && earlyRes.hasAnyScore && totalStudents > 0) {
        const earlyAbcCount = Number(earlyRes.counts.ABC) || 0;
        while (subjectTargetYear < MAX_DEFINED_TARGET_YEAR && earlyAbcCount > targetCalc.counts.ABC) {
          subjectTargetYear++;
          targetCalc = this.computeTeacherPlanTargets(totalStudents, subjectTargetYear);
        }
      }

      const plannedInfo = this.resolveClassPlanSavedMonthly(
        tInfo.teacherId,
        cleanCls,
        subCode,
        totalStudents,
        targetCalc.counts
      );

      subjectBlocks.push({
        blockKey: plannedInfo.primaryKey,
        resolvedStoreKey: plannedInfo.blockKey,
        className: cleanCls,
        gradeKey,
        subjectCode: subCode,
        subjectName: subMeta.name,
        maxScore: subMeta.maxScore,
        teacherId: tInfo.teacherId,
        teacherName: tInfo.teacherName,
        teacherGender: tInfo.teacherGender,
        teacherPhone: tInfo.teacherPhone,
        totalStudents,
        femaleStudents,
        early: earlyRes,
        classTargetYear: subjectTargetYear,
        subjectTargetYear,
        target: targetCalc,
        monthlyActuals,
        monthlyPlanned: plannedInfo.months,
        plannedRecord: plannedInfo.record,
        hasPlanned: plannedInfo.hasPlanned
      });
    });

    return {
      className: cleanCls,
      gradeKey,
      students,
      totalStudents,
      femaleStudents,
      subjectBlocks
    };
  };

  /**
   * Runs AI Auto-Planning (Smart AI Engine or Google Gemini 2.5 Flash) for all subjects
   * of the selected class (or ALL classes of the selected grade level when clsName === 'ALL').
   * Saves into the shared teacherTeachingPlans store so Subject Teacher Plan sees it instantly.
   */
  AppProto.runAutoAiClassTeachingPlan = async function (clsName, { useGemini = false, singleBlockKey = null } = {}) {
    this.collectClassTeachingPlanInputsFromDom();
    const ui = this.getClassTeachingPlanUiState();
    if (ui.aiRunning) return;

    const cleanCls = String(clsName || ui.activeClassName || 'ALL').trim() || 'ALL';
    const isAllMode = cleanCls === 'ALL';

    if (isAllMode && useGemini) {
      this.showToast('សូមជ្រើសរើសថ្នាក់មួយជាក់លាក់សម្រាប់ Gemini AI វិភាគស៊ីជម្រៅ ឬប្រើ «AI គ្រោងស្វ័យប្រវត្តិ» សម្រាប់គ្រប់ថ្នាក់ទាំងអស់!', 'warning');
      return;
    }

    const scopeInfo = this.getResolvedClassTeachingPlanTargetClasses({ classVal: cleanCls });
    const targetClasses = scopeInfo.classes || [];
    if (!targetClasses.length) {
      this.showToast('មិនមានថ្នាក់រៀនក្នុងកម្រិតថ្នាក់ដែលបានជ្រើសរើសទេ!', 'warning');
      return;
    }

    const activeTargetYear = this.normalizeTeacherPlanTargetYear(ui.targetYear);
    const strategy = ui.aiStrategy || 'smart_balanced';
    const horizon = ui.aiHorizon || '12_months';
    const hzSpec = AI_PLAN_HORIZONS.find(h => h.id === horizon) || AI_PLAN_HORIZONS[0];

    const blocksByClass = [];
    let totalCandidateBlocks = 0;
    targetClasses.forEach(cName => {
      const built = this.buildClassTeachingPlanSubjectBlocks(cName, {
        activeTargetYear,
        autoUpgradeSubjectTarget: ui.autoUpgradeSubjectTarget,
        autoFillMonthly: true,
        coreSubjectsOnly: ui.coreSubjectsOnly !== false
      });
      let clsBlocks = built.subjectBlocks || [];
      if (singleBlockKey) {
        clsBlocks = clsBlocks.filter(b => b.blockKey === singleBlockKey || b.resolvedStoreKey === singleBlockKey);
      }
      if (clsBlocks.length > 0) {
        blocksByClass.push({ className: cName, blocks: clsBlocks });
        totalCandidateBlocks += clsBlocks.length;
      }
    });

    if (totalCandidateBlocks === 0) {
      this.showToast('មិនមានមុខវិជ្ជាសម្រាប់គ្រោងទេ!', 'warning');
      return;
    }

    const store = this.getTeacherTeachingPlanYearStore();
    const nowIso = new Date().toISOString();
    const scopeTitle = isAllMode
      ? `${scopeInfo.gradeLabel} (${blocksByClass.length} ថ្នាក់)`
      : `ថ្នាក់ ${cleanCls}`;

    ui.aiRunning = true;
    ui.lastAiMessage = useGemini
      ? `កំពុងភ្ជាប់ Google Gemini AI ដើម្បីវិភាគ និងគ្រោងចំនួនសិស្ស ${scopeTitle}...`
      : `កំពុងគណនាផែនការគ្រោងដោយ AI សម្រាប់ ${scopeTitle}...`;
    const optBlock = document.getElementById('homeroomReportOptionsBlock');
    if (optBlock) this.renderClassTeachingPlanOptionsView(optBlock, cleanCls);

    let geminiUsed = false;
    let geminiFallbackReason = '';
    let plannedCount = 0;
    let geminiNote = '';

    try {
      for (const grp of blocksByClass) {
        const cName = grp.className;
        const blocks = grp.blocks;
        const hrInfo = this.resolveClassPlanHomeroomInfo(cName);

        const smartByBlockKey = {};
        blocks.forEach(cb => {
          const existingRec = store[cb.resolvedStoreKey] || store[cb.blockKey];
          smartByBlockKey[cb.blockKey] = this.computeSmartClassMonthlyPlan(cb, {
            strategy,
            horizon,
            existingMonths: existingRec && existingRec.months
          });
        });

        let geminiMap = null;
        if (useGemini && !isAllMode) {
          const activeMonths = ALL_MONTHS_ORDERED.slice(0, hzSpec.activeCount).map(m => ({ key: m.key, label: m.label }));
          const reqPayload = {
            teacherName: hrInfo.name ? `គ្រូបន្ទុកថ្នាក់ ${hrInfo.name} (ថ្នាក់ ${cName})` : `ថ្នាក់ ${cName}`,
            academicYear: this.activeYear || '2026-2027',
            strategy,
            horizon,
            fullTrajectoryLen: hzSpec.fullTrajectoryLen,
            activeMonths,
            classes: blocks.map(cb => {
              const sm = smartByBlockKey[cb.blockKey] || {};
              return {
                blockKey: cb.blockKey,
                className: cb.className,
                subjectName: cb.subjectName,
                subjectCode: cb.subjectCode,
                totalStudents: cb.totalStudents,
                targetYear: cb.subjectTargetYear,
                baseline: cb.early && cb.early.hasAnyScore ? cb.early.counts : null,
                target: cb.target.counts,
                earlyLeadMonths: sm.leadMonths || 0,
                targetReachMonth: sm.targetReachMonthKey || '',
                monthlyActuals: Object.entries(cb.monthlyActuals || {}).reduce((acc, [mk, mr]) => {
                  if (mr && mr.hasAnyScore) acc[mk] = mr.counts;
                  return acc;
                }, {})
              };
            })
          };

          try {
            let localKey = '';
            try { localKey = (localStorage.getItem('sms_gemini_api_key') || '').trim(); } catch (_) { }
            const srvResp = await fetch('/api/ai-teacher-plan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...reqPayload, geminiApiKey: localKey })
            });
            if (srvResp.ok) {
              const srvData = await srvResp.json();
              if (srvData && srvData.status === 'ok' && srvData.plan && Array.isArray(srvData.plan.classes)) {
                geminiMap = new Map();
                srvData.plan.classes.forEach(item => {
                  if (item && item.blockKey) geminiMap.set(item.blockKey, item);
                });
                if (srvData.plan.teacherNote) geminiNote = String(srvData.plan.teacherNote).trim();
                geminiUsed = true;
              } else if (srvData && srvData.reason) {
                geminiFallbackReason = srvData.reason;
              }
            } else if (srvResp.status === 404 || srvResp.status === 405 || srvResp.status === 501) {
              const directPlan = await this.callGeminiTeacherPlanDirect(reqPayload);
              if (directPlan && Array.isArray(directPlan.classes)) {
                geminiMap = new Map();
                directPlan.classes.forEach(item => {
                  if (item && item.blockKey) geminiMap.set(item.blockKey, item);
                });
                if (directPlan.teacherNote) geminiNote = String(directPlan.teacherNote).trim();
                geminiUsed = true;
              } else {
                geminiFallbackReason = 'no_direct_key';
              }
            } else {
              geminiFallbackReason = `http_${srvResp.status}`;
            }
          } catch (err) {
            try {
              const directPlan = await this.callGeminiTeacherPlanDirect(reqPayload);
              if (directPlan && Array.isArray(directPlan.classes)) {
                geminiMap = new Map();
                directPlan.classes.forEach(item => {
                  if (item && item.blockKey) geminiMap.set(item.blockKey, item);
                });
                if (directPlan.teacherNote) geminiNote = String(directPlan.teacherNote).trim();
                geminiUsed = true;
              } else {
                geminiFallbackReason = err && err.message ? err.message : 'offline';
              }
            } catch (_) {
              geminiFallbackReason = 'offline';
            }
          }
        }

        blocks.forEach(cb => {
          const smartRes = smartByBlockKey[cb.blockKey];
          const gemItem = geminiMap ? geminiMap.get(cb.blockKey) : null;
          const finalMonths = {};

          for (let i = 0; i < hzSpec.activeCount; i++) {
            const mk = ALL_MONTHS_ORDERED[i].key;
            const smartMonth = smartRes.months[mk] || cb.target.counts;
            if (gemItem && gemItem.months && gemItem.months[mk]) {
              finalMonths[mk] = reconcileMentionCounts(gemItem.months[mk], cb.totalStudents, smartMonth);
            } else {
              finalMonths[mk] = reconcileMentionCounts(smartMonth, cb.totalStudents, cb.target.counts);
            }
          }

          // Remove stale fallback key if saving under a newly assigned teacherId key
          if (cb.resolvedStoreKey && cb.resolvedStoreKey !== cb.blockKey && store[cb.resolvedStoreKey]) {
            delete store[cb.resolvedStoreKey];
          }

          store[cb.blockKey] = {
            teacherId: cb.teacherId || 'UNASSIGNED',
            className: cb.className,
            subjectCode: cb.subjectCode,
            subjectName: cb.subjectName,
            targetYear: cb.subjectTargetYear,
            totalStudents: cb.totalStudents,
            strategy: geminiUsed && gemItem ? 'gemini' : strategy,
            horizon,
            source: geminiUsed && gemItem ? 'gemini_ai' : 'smart_ai',
            earlyLeadMonths: smartRes.leadMonths || 0,
            targetReachMonth: smartRes.targetReachMonthKey || '',
            aiSummary: (gemItem && gemItem.aiSummary) ? String(gemItem.aiSummary).trim() : smartRes.aiSummary,
            updatedAt: nowIso,
            months: finalMonths
          };
          plannedCount++;
        });
      }

      ui.showPlannedMonthly = true;
      if (geminiNote) ui.lastAiNoteSuggestion = geminiNote;

      const engineLabel = useGemini
        ? (geminiUsed ? '🌟 Gemini 2.5 Flash AI' : '⚡ Smart AI (ប្រើ Offline Fallback)')
        : '🤖 Smart AI Engine';
      ui.lastAiMessage = isAllMode
        ? `${engineLabel} បានគ្រោងចំនួនសិស្ស ${scopeInfo.gradeLabel} ចំនួន ${blocksByClass.length} ថ្នាក់ (${plannedCount} មុខវិជ្ជា • ${hzSpec.label}) • ផ្ទៀងផ្ទាត់បូកគ្រប់ ១០០%`
        : `${engineLabel} បានគ្រោងចំនួនសិស្សថ្នាក់ ${cleanCls} រួចរាល់ ${plannedCount} មុខវិជ្ជា (${hzSpec.label}) • ផ្ទៀងផ្ទាត់បូកគ្រប់ ១០០%`;

      if (typeof this.saveState === 'function') {
        this.saveState(true);
      }

      if (useGemini && !geminiUsed && geminiFallbackReason) {
        this.showToast(`បានគ្រោងរួចរាល់ ${plannedCount} មុខវិជ្ជាដោយ Smart AI (Gemini មិនអាចភ្ជាប់បាន៖ ${geminiFallbackReason})`, 'info');
      } else {
        this.showToast(`✅ ${engineLabel} បានគ្រោងចំនួនសិស្ស ${plannedCount} មុខវិជ្ជា (${scopeTitle}) ត្រឹមត្រូវ ១០០%!`, 'success');
      }
    } finally {
      ui.aiRunning = false;
      const blk = document.getElementById('homeroomReportOptionsBlock');
      if (blk) this.renderClassTeachingPlanOptionsView(blk, cleanCls);
      if (typeof this.previewReport === 'function') {
        this.previewReport({ scroll: false });
      }
    }
  };

  /**
   * Clears saved monthly planned counts for the selected class (or all classes in the selected grade level when clsName === 'ALL').
   */
  AppProto.clearAiClassTeachingPlans = function (clsName, singleBlockKey = null) {
    this.collectClassTeachingPlanInputsFromDom();
    const ui = this.getClassTeachingPlanUiState();
    const cleanCls = String(clsName || ui.activeClassName || 'ALL').trim() || 'ALL';
    const isAllMode = cleanCls === 'ALL';
    const store = this.getTeacherTeachingPlanYearStore();
    let removed = 0;

    if (singleBlockKey) {
      if (store[singleBlockKey]) {
        delete store[singleBlockKey];
        removed = 1;
      }
    } else if (isAllMode) {
      const targetClasses = this.getResolvedClassTeachingPlanTargetClasses({ classVal: 'ALL' }).classes || [];
      const upperSet = new Set(targetClasses.map(c => String(c).trim().toUpperCase()));
      const tokens = targetClasses.map(c => `__${String(c).trim()}__`);
      Object.keys(store).forEach(k => {
        const rec = store[k];
        const recCls = rec ? String(rec.className || '').trim().toUpperCase() : '';
        if ((recCls && upperSet.has(recCls)) || tokens.some(tok => k.includes(tok))) {
          delete store[k];
          removed++;
        }
      });
    } else if (cleanCls) {
      const targetUpper = cleanCls.toUpperCase();
      const token = `__${cleanCls}__`;
      Object.keys(store).forEach(k => {
        const rec = store[k];
        const matchCls = (rec && String(rec.className || '').trim().toUpperCase() === targetUpper) || k.includes(token);
        if (matchCls) {
          delete store[k];
          removed++;
        }
      });
    }

    ui.lastAiMessage = removed > 0
      ? (isAllMode ? `បានសម្អាតចំនួនគ្រោងសរុប ${removed} មុខវិជ្ជារួចរាល់` : `បានសម្អាតចំនួនគ្រោងថ្នាក់ ${cleanCls} ចំនួន ${removed} មុខវិជ្ជារួចរាល់`)
      : '';
    ui.lastAiNoteSuggestion = '';
    if (typeof this.saveState === 'function') this.saveState(true);
    const blk = document.getElementById('homeroomReportOptionsBlock');
    if (blk) this.renderClassTeachingPlanOptionsView(blk, cleanCls);
    const pCard = document.getElementById('reportPreviewCard');
    if (pCard && pCard.style.display !== 'none' && typeof this.previewReport === 'function') {
      this.previewReport({ scroll: false });
    }
    this.showToast(
      removed > 0 ? `🗑️ បានសម្អាតចំនួនគ្រោង (${removed} មុខវិជ្ជា) រួចរាល់!` : 'មិនមានទិន្នន័យគ្រោងសម្រាប់សម្អាតទេ។',
      removed > 0 ? 'success' : 'info'
    );
  };

  /**
   * Renders the collapsible inline manual editor for fine-tuning monthly planned ("គ្រោង") numbers per subject in a class.
   */
  AppProto.buildClassTeachingPlanEditorHtml = function (clsName, subjectBlocks, ui) {
    if (!ui.editorOpen || !subjectBlocks || !subjectBlocks.length) return '';
    const esc = (v) => this.escapeReportHtml(v);

    if (!ui.editorSubjectKey || !subjectBlocks.some(b => b.blockKey === ui.editorSubjectKey)) {
      ui.editorSubjectKey = subjectBlocks[0].blockKey;
    }
    const cb = subjectBlocks.find(b => b.blockKey === ui.editorSubjectKey) || subjectBlocks[0];
    const store = this.getTeacherTeachingPlanYearStore();
    const savedRec = store[cb.resolvedStoreKey] || store[cb.blockKey];
    const rawMonths = (savedRec && savedRec.months) ? savedRec.months : {};
    const N = cb.totalStudents;

    const subOptions = subjectBlocks.map(b => {
      const hasP = b.hasPlanned ? '✅' : '⚪';
      const tLbl = b.teacherName ? ` • គ្រូ៖ ${b.teacherName}` : '';
      return `<option value="${esc(b.blockKey)}" ${b.blockKey === cb.blockKey ? 'selected' : ''}>${hasP} ${esc(b.subjectName)}${esc(tLbl)} (គោលដៅ${esc(GEIP_TARGET_YEARS[b.subjectTargetYear].label)})</option>`;
    }).join('');

    const headerCells = [
      '<th style="padding:5px 6px; border:1px solid #cbd5e1; background:#e2e8f0; min-width:52px;">និទ្ទេស</th>',
      '<th style="padding:5px 4px; border:1px solid #cbd5e1; background:#fef2f2; color:#b91c1c; min-width:44px;">ដើមឆ្នាំ</th>',
      ...ALL_MONTHS_ORDERED.map(m => `<th style="padding:5px 3px; border:1px solid #cbd5e1; background:#eff6ff; color:#1d4ed8; min-width:44px;">${esc(m.label)}</th>`),
      '<th style="padding:5px 4px; border:1px solid #cbd5e1; background:#dcfce7; color:#166534; min-width:50px;">ចុងឆ្នាំ</th>'
    ].join('');

    const gradeRows = GRADE_KEYS.map(g => {
      const earlyVal = cb.early && cb.early.hasAnyScore ? cb.early.counts[g] : '';
      const targetVal = cb.target.counts[g];
      const monthInputs = ALL_MONTHS_ORDERED.map(m => {
        const mObj = rawMonths[m.key];
        const v = (mObj && mObj[g] !== undefined && mObj[g] !== null && mObj[g] !== '') ? mObj[g] : '';
        return `<td style="padding:2px; border:1px solid #cbd5e1; background:#fff;">
          <input type="number" min="0" max="${N}" class="cp-edit-cell"
            data-bkey="${esc(cb.blockKey)}" data-mkey="${esc(m.key)}" data-grade="${g}"
            value="${v === '' ? '' : esc(v)}"
            style="width:40px; text-align:center; padding:3px 2px; border:1px solid #e2e8f0; border-radius:4px; font-size:0.8rem; color:#1d4ed8; font-weight:600;">
        </td>`;
      }).join('');
      return `<tr>
        <td style="padding:4px; border:1px solid #cbd5e1; font-weight:700; background:#f8fafc;">${g}</td>
        <td style="padding:4px; border:1px solid #cbd5e1; color:#dc2626; font-weight:600; background:#fff7f7;">${earlyVal === '' ? '—' : earlyVal}</td>
        ${monthInputs}
        <td style="padding:4px; border:1px solid #cbd5e1; color:#166534; font-weight:700; background:#f0fdf4;">${targetVal}</td>
      </tr>`;
    }).join('');

    const buildSummaryCalcRow = (rowKey, labelBg, labelColor) => {
      const earlyVal = cb.early && cb.early.hasAnyScore ? cb.early.counts[rowKey] : (rowKey === 'សរុប' ? N : '');
      const targetVal = cb.target.counts[rowKey];
      const monthCells = ALL_MONTHS_ORDERED.map(m => {
        const mObj = rawMonths[m.key];
        const hasAny = mObj && GRADE_KEYS.some(g => mObj[g] !== undefined && mObj[g] !== null && mObj[g] !== '');
        if (!hasAny) {
          return `<td class="cp-edit-sum" data-mkey="${esc(m.key)}" data-row="${esc(rowKey)}" style="padding:4px; border:1px solid #cbd5e1; color:#94a3b8; font-size:0.78rem;">—</td>`;
        }
        const norm = buildNormalizedMentionCounts(mObj);
        const val = norm[rowKey];
        const isMismatch = (rowKey === 'សរុប' && val !== N);
        const cellStyle = isMismatch
          ? 'background:#fee2e2; color:#b91c1c; font-weight:800;'
          : `background:${labelBg}; color:${labelColor}; font-weight:700;`;
        return `<td class="cp-edit-sum" data-mkey="${esc(m.key)}" data-row="${esc(rowKey)}" style="padding:4px; border:1px solid #cbd5e1; ${cellStyle}" title="${isMismatch ? `មិនគ្រប់ចំនួនសិស្ស (${val}/${N})` : 'គ្រប់ចំនួនត្រឹមត្រូវ'}">${val}${isMismatch ? '!' : ''}</td>`;
      }).join('');
      return `<tr>
        <td style="padding:4px; border:1px solid #cbd5e1; font-weight:700; background:${labelBg}; color:${labelColor};">${esc(rowKey)}</td>
        <td style="padding:4px; border:1px solid #cbd5e1; color:#dc2626; font-weight:700; background:#fff7f7;">${earlyVal === '' ? '—' : earlyVal}</td>
        ${monthCells}
        <td style="padding:4px; border:1px solid #cbd5e1; color:#166534; font-weight:700; background:#f0fdf4;">${targetVal}</td>
      </tr>`;
    };

    return `
      <div style="border:1.5px solid #c7d2fe; border-radius:10px; background:#ffffff; padding:12px; display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; flex:1;">
            <span style="font-weight:700; font-size:0.85rem; color:#312e81;"><i class="ri-edit-box-line"></i> កែសម្រួលចំនួន «គ្រោង» តាមមុខវិជ្ជា៖</span>
            <select id="cpEditorSubjectSelect" style="padding:6px 9px; border:1px solid #a5b4fc; border-radius:6px; font-family:inherit; font-size:0.83rem; background:#f8fafc; min-width:260px;">
              ${subOptions}
            </select>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            <button type="button" id="btnCpEditorAiOne" style="background:#4f46e5; color:#fff; border:none; padding:5px 10px; border-radius:6px; font-size:0.8rem; font-weight:600; cursor:pointer;">🤖 AI គ្រោងមុខវិជ្ជានេះ</button>
            <button type="button" id="btnCpEditorFixSums" style="background:#0f766e; color:#fff; border:none; padding:5px 10px; border-radius:6px; font-size:0.8rem; font-weight:600; cursor:pointer;">⚖️ សម្រួលឲ្យគ្រប់ ${N} នាក់</button>
            <button type="button" id="btnCpEditorClearOne" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; padding:5px 9px; border-radius:6px; font-size:0.8rem; font-weight:600; cursor:pointer;">🗑️ សម្អាតមុខវិជ្ជានេះ</button>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; text-align:center; font-size:0.8rem;">
            <thead><tr>${headerCells}</tr></thead>
            <tbody>
              ${gradeRows}
              ${buildSummaryCalcRow('ABC', '#eff6ff', '#1d4ed8')}
              ${buildSummaryCalcRow('DEF', '#fff7ed', '#c2410c')}
              ${buildSummaryCalcRow('សរុប', '#f1f5f9', '#0f172a')}
            </tbody>
          </table>
        </div>
        <div style="font-size:0.77rem; color:#64748b;">
          💡 លោកគ្រូ/អ្នកគ្រូអាចកែលេខ A–F តាមខែណាមួយក៏បាន ហើយ ABC, DEF និងសរុបនឹងគណនាស្វ័យប្រវត្តិភ្លាមៗ (សិស្សសរុបថ្នាក់ ${esc(clsName)} = <strong>${N} នាក់</strong> • ទិន្នន័យត្រូវបានភ្ជាប់ស្វ័យប្រវត្តិជាមួយផែនការគ្រូមុខវិជ្ជា)។
        </div>
      </div>`;
  };

  /**
   * Renders the Class Teaching Plan options panel inside #homeroomReportOptionsBlock
   * when itemKey === 'class_teaching_plan'.
   */
  AppProto.renderClassTeachingPlanOptionsView = function (block, clsName) {
    if (!block) return;
    const esc = (v) => this.escapeReportHtml(v);
    const ui = this.getClassTeachingPlanUiState();
    const cleanCls = String(clsName || 'ALL').trim() || 'ALL';
    const isAllMode = cleanCls === 'ALL';
    if (ui.activeClassName !== cleanCls) {
      ui.activeClassName = cleanCls;
      ui.editorSubjectKey = '';
      ui.lastAiMessage = '';
      ui.lastAiNoteSuggestion = '';
    }

    const activeTargetYear = this.normalizeTeacherPlanTargetYear(ui.targetYear);
    const displayYears = this.getTeacherPlanDisplayYears(activeTargetYear);
    const usedEarlierYears = displayYears[0] < activeTargetYear;
    const rangeSummaryLbl = displayYears.map(y => GEIP_TARGET_YEARS[y].label).join(', ');
    const yearSummaryNote = usedEarlierYears
      ? `បង្ហាញ <strong>${this.toKhmerNum(displayYears.length)}ឆ្នាំ</strong> (${rangeSummaryLbl}) — <em>គោលដៅកំពុងអនុវត្ត៖ ${GEIP_TARGET_YEARS[activeTargetYear].label} (យកឆ្នាំគោលដៅចាស់បំពេញឲ្យគ្រប់ ៣ឆ្នាំ)</em>`
      : `បង្ហាញ <strong>${this.toKhmerNum(displayYears.length)}ឆ្នាំ</strong> (${rangeSummaryLbl})`;

    const targetYearOptionsHtml = [1, 2, 3, 4, 5, 6].map(y => {
      const yrs = this.getTeacherPlanDisplayYears(y);
      const spec = GEIP_TARGET_YEARS[y];
      const rangeLbl = yrs.map(n => GEIP_TARGET_YEARS[n].label).join(', ');
      const countLbl = `${this.toKhmerNum(yrs.length)}ឆ្នាំ`;
      return `<option value="${y}" ${y === activeTargetYear ? 'selected' : ''}>គោលដៅ ${spec.label} — បង្ហាញ ${countLbl} (${rangeLbl}) • ABC ${spec.ABC}%</option>`;
    }).join('');

    const scopeInfo = this.getResolvedClassTeachingPlanTargetClasses({ classVal: cleanCls });
    const targetClasses = scopeInfo.classes || [];

    let hrInfo = { name: '', phone: '', gender: '' };
    let subjectBlocks = [];
    let totalSubjects = 0;
    let plannedSubjects = 0;
    let totalStudentsScope = 0;
    let femaleStudentsScope = 0;

    if (isAllMode) {
      targetClasses.forEach(cName => {
        const b = this.buildClassTeachingPlanSubjectBlocks(cName, {
          activeTargetYear,
          autoUpgradeSubjectTarget: ui.autoUpgradeSubjectTarget,
          autoFillMonthly: false,
          coreSubjectsOnly: ui.coreSubjectsOnly !== false
        });
        totalStudentsScope += b.totalStudents;
        femaleStudentsScope += b.femaleStudents;
        const sbs = b.subjectBlocks || [];
        totalSubjects += sbs.length;
        plannedSubjects += sbs.filter(x => x.hasPlanned).length;
      });
    } else {
      hrInfo = this.resolveClassPlanHomeroomInfo(cleanCls);
      const built = this.buildClassTeachingPlanSubjectBlocks(cleanCls, {
        activeTargetYear,
        autoUpgradeSubjectTarget: ui.autoUpgradeSubjectTarget,
        autoFillMonthly: false,
        coreSubjectsOnly: ui.coreSubjectsOnly !== false
      });
      subjectBlocks = built.subjectBlocks || [];
      totalSubjects = subjectBlocks.length;
      plannedSubjects = subjectBlocks.filter(b => b.hasPlanned).length;
      totalStudentsScope = built.totalStudents;
      femaleStudentsScope = built.femaleStudents;
    }

    const noteKey = isAllMode ? '__ALL__' : cleanCls;
    const noteVal = (ui.noteByClass && ui.noteByClass[noteKey]) || '';

    const refTableHtml = `
      <div style="overflow-x:auto; border:1.5px solid #93c5fd; border-radius:10px; background:#fff; box-shadow:0 1px 4px rgba(37,99,235,0.08);">
        <table style="width:100%; border-collapse:collapse; font-size:0.84rem; text-align:center; line-height:1.55;">
          <thead>
            <tr style="background:#dbeafe; color:#1e3a8a;">
              <th style="padding:8px 10px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; min-width:136px; text-align:left; font-weight:800;">ឆ្នាំគោលដៅ (៣ឆ្នាំ)</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#047857; font-weight:800;">A</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#0369a1; font-weight:800;">B</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#1d4ed8; font-weight:800;">C</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#b45309; font-weight:800;">D</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #bfdbfe; color:#c2410c; font-weight:800;">E</th>
              <th style="padding:8px 6px; border-bottom:1.5px solid #93c5fd; border-right:1px solid #93c5fd; color:#dc2626; font-weight:800;">F</th>
              <th style="padding:8px 9px; border-bottom:1.5px solid #7dd3fc; border-right:1px solid #bfdbfe; background:#e0f2fe; color:#0369a1; font-weight:800;">ABC</th>
              <th style="padding:8px 9px; border-bottom:1.5px solid #fda4af; background:#ffe4e6; color:#be123c; font-weight:800;">DEF</th>
            </tr>
          </thead>
          <tbody>
            ${displayYears.map((y, idx) => {
              const s = GEIP_TARGET_YEARS[y];
              const isCurrent = y === activeTargetYear;
              const rowBg = isCurrent ? '#eff6ff' : (idx % 2 === 1 ? '#f8fafc' : '#ffffff');
              const rowBorder = isCurrent ? 'border-left:4px solid #2563eb;' : '';
              return `
                <tr style="background:${rowBg}; ${isCurrent ? 'font-weight:700;' : ''}">
                  <td style="padding:7px 10px; border-bottom:1px solid #e2e8f0; border-right:1px solid #cbd5e1; text-align:left; ${rowBorder}">
                    <span style="color:${isCurrent ? '#1e3a8a' : '#0f172a'}; font-weight:${isCurrent ? '800' : '600'};">${esc(s.label)}</span>
                    ${isCurrent ? '<span style="font-size:0.72rem; background:#2563eb; color:#fff; padding:1px 7px; border-radius:999px; margin-left:6px; font-weight:700;">★ កំពុងអនុវត្ត</span>' : ''}
                  </td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#047857; font-weight:600;">${s.A}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#0369a1; font-weight:600;">${s.B}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#1d4ed8; font-weight:600;">${s.C}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#b45309; font-weight:600;">${s.D}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; color:#c2410c; font-weight:600;">${s.E}%</td>
                  <td style="padding:7px 6px; border-bottom:1px solid #e2e8f0; border-right:1px solid #cbd5e1; color:#dc2626; font-weight:600;">${s.F}%</td>
                  <td style="padding:7px 9px; border-bottom:1px solid #e2e8f0; border-right:1px solid #e2e8f0; background:${isCurrent ? '#dbeafe' : '#f0f9ff'}; color:#0369a1; font-weight:800;">${s.ABC}%</td>
                  <td style="padding:7px 9px; border-bottom:1px solid #e2e8f0; background:${isCurrent ? '#fecdd3' : '#fff1f2'}; color:#be123c; font-weight:800;">${s.DEF}%</td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;

    const classListPreview = targetClasses.length > 10
      ? `${targetClasses.slice(0, 10).join(', ')} ...`
      : targetClasses.join(', ');
    const classBadge = isAllMode
      ? `<span>គ្រប់ថ្នាក់នៃ<strong>${esc(scopeInfo.gradeLabel)}</strong>៖ <strong>${targetClasses.length} ថ្នាក់</strong> ${classListPreview ? `(${esc(classListPreview)})` : ''} • សិស្សសរុប៖ <strong>${totalStudentsScope} នាក់</strong> (ស្រី <strong>${femaleStudentsScope} នាក់</strong>) • Excel បង្កើត ១ Sheet/ថ្នាក់</span>`
      : `<span>ថ្នាក់ទី <strong>${esc(cleanCls)}</strong> • សិស្សសរុប៖ <strong>${totalStudentsScope} នាក់</strong> (ស្រី <strong>${femaleStudentsScope} នាក់</strong>) • មុខវិជ្ជា៖ <strong>${totalSubjects} មុខវិជ្ជា</strong></span>`;

    const aiStatusBadge = plannedSubjects > 0
      ? `<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 9px; border-radius:999px; background:#dcfce7; color:#166534; font-weight:700; font-size:0.78rem;">✅ បានគ្រោង ${plannedSubjects}/${totalSubjects} មុខវិជ្ជា${isAllMode ? ` (${targetClasses.length} ថ្នាក់)` : ''} (បូកគ្រប់ ១០០%)</span>`
      : `<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 9px; border-radius:999px; background:#f1f5f9; color:#475569; font-weight:600; font-size:0.78rem;">⚪ មិនទាន់គ្រោងចំនួនតាមខែទេ</span>`;

    const aiStrategyOptions = AI_PLAN_STRATEGIES.map(s =>
      `<option value="${esc(s.id)}" ${s.id === ui.aiStrategy ? 'selected' : ''}>${esc(s.label)}</option>`
    ).join('');

    const aiHorizonOptions = AI_PLAN_HORIZONS.map(h =>
      `<option value="${esc(h.id)}" ${h.id === ui.aiHorizon ? 'selected' : ''}>${esc(h.label)}</option>`
    ).join('');

    const editorDrawerHtml = !isAllMode ? this.buildClassTeachingPlanEditorHtml(cleanCls, subjectBlocks, ui) : '';

    const aiPanelHtml = `
      <div style="display:flex; flex-direction:column; gap:10px; padding:12px 14px; background:linear-gradient(135deg, #f5f3ff 0%, #eff6ff 100%); border:1.5px solid #c7d2fe; border-radius:10px;">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="font-weight:800; font-size:0.9rem; color:#3730a3;">
              <i class="ri-sparkling-2-fill" style="color:#7c3aed;"></i> AI គ្រោងចំនួនសិស្សតាមខែស្វ័យប្រវត្តិ (ប៊ិកខៀវ «គ្រោង» • ភ្ជាប់ជាមួយផែនការគ្រូមុខវិជ្ជា)
            </span>
            ${aiStatusBadge}
          </div>
          <label class="report-check" style="margin:0; font-size:0.83rem; color:#1e3a8a;">
            <input type="checkbox" id="chkCpShowPlannedMonthly" ${ui.showPlannedMonthly !== false ? 'checked' : ''}>
            <span>បង្ហាញលេខ «គ្រោង» ក្នុងរបាយការណ៍ / Excel</span>
          </label>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap:10px; align-items:end;">
          <div class="report-field" style="margin:0;">
            <label for="cpAiStrategySelect" style="font-weight:700; font-size:0.82rem; color:#4338ca;">យុទ្ធសាស្ត្រគ្រោង AI</label>
            <select id="cpAiStrategySelect" style="width:100%; padding:7px 9px; border:1px solid #a5b4fc; border-radius:7px; font-family:inherit; background:#fff; font-size:0.83rem;">
              ${aiStrategyOptions}
            </select>
          </div>
          <div class="report-field" style="margin:0;">
            <label for="cpAiHorizonSelect" style="font-weight:700; font-size:0.82rem; color:#4338ca;">រយៈពេលខែដែលត្រូវគ្រោង</label>
            <select id="cpAiHorizonSelect" style="width:100%; padding:7px 9px; border:1px solid #a5b4fc; border-radius:7px; font-family:inherit; background:#fff; font-size:0.83rem;">
              ${aiHorizonOptions}
            </select>
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
          <button type="button" id="btnCpAiAutoPlan" ${ui.aiRunning ? 'disabled' : ''}
            style="background:linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color:#fff; border:none; padding:8px 14px; border-radius:8px; font-family:inherit; font-size:0.85rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(79,70,229,0.28);">
            <i class="ri-magic-line"></i> ${ui.aiRunning ? 'កំពុងគ្រោង...' : (isAllMode ? `🤖 AI គ្រោងស្វ័យប្រវត្តិ (ទាំង ${targetClasses.length} ថ្នាក់ • ${totalSubjects} មុខវិជ្ជា)` : `🤖 AI គ្រោងចំនួនស្វ័យប្រវត្តិ (ទាំង ${totalSubjects} មុខវិជ្ជា)`)}
          </button>

          <button type="button" id="btnCpGeminiAutoPlan" ${(ui.aiRunning || isAllMode) ? 'disabled' : ''}
            title="${isAllMode ? 'សូមជ្រើសរើសថ្នាក់មួយជាក់លាក់ដើម្បីប្រើ Gemini AI វិភាគស៊ីជម្រៅ' : 'ប្រើ Google Gemini 2.5 Flash វិភាគតាមមុខវិជ្ជាទាំងអស់ក្នុងថ្នាក់ និងប្រតិទិនសិក្សាខ្មែរ'}"
            style="background:${isAllMode ? '#cbd5e1' : 'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)'}; color:#fff; border:none; padding:8px 13px; border-radius:8px; font-family:inherit; font-size:0.84rem; font-weight:700; cursor:${isAllMode ? 'not-allowed' : 'pointer'}; display:inline-flex; align-items:center; gap:6px;">
            <i class="ri-sparkling-line"></i> ✨ Gemini AI វិភាគ &amp; គ្រោង
          </button>

          ${!isAllMode ? `
            <button type="button" id="btnCpToggleEditor"
              style="background:#fff; color:#3730a3; border:1px solid #a5b4fc; padding:7px 12px; border-radius:8px; font-family:inherit; font-size:0.83rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">
              <i class="ri-edit-2-line"></i> ${ui.editorOpen ? 'បិទតារាងកែសម្រួល' : 'កែសម្រួលចំនួនគ្រោង'}
            </button>` : ''}

          <button type="button" id="btnCpClearAiPlan" ${plannedSubjects === 0 ? 'disabled' : ''}
            style="background:${plannedSubjects === 0 ? '#f1f5f9' : '#fef2f2'}; color:${plannedSubjects === 0 ? '#94a3b8' : '#dc2626'}; border:1px solid ${plannedSubjects === 0 ? '#e2e8f0' : '#fecaca'}; padding:7px 11px; border-radius:8px; font-family:inherit; font-size:0.82rem; font-weight:700; cursor:${plannedSubjects === 0 ? 'not-allowed' : 'pointer'}; display:inline-flex; align-items:center; gap:5px;">
            <i class="ri-delete-bin-line"></i> សម្អាតគ្រោង
          </button>
        </div>

        ${ui.lastAiMessage ? `<div style="font-size:0.8rem; color:#3730a3; background:rgba(255,255,255,0.75); border:1px solid #ddd6fe; border-radius:6px; padding:6px 10px;"><i class="ri-check-double-line" style="color:#16a34a;"></i> ${esc(ui.lastAiMessage)}</div>` : ''}
        <div style="font-size:0.77rem; color:#4338ca;">
          🎯 ការគ្រោងស្វ័យប្រវត្តិគណនាការសម្រេចគោលដៅចុងក្រោយ <strong>មុន ១–៣ ខែ</strong> ដោយយោងតាមលទ្ធផល <strong>ABC តេស្ដដើមឆ្នាំតាមថ្នាក់ និងមុខវិជ្ជាជាក់ស្ដែង</strong> (ABC ដើមឆ្នាំខ្ពស់ → សម្រេចមុន ៣ ខែ • មធ្យម → មុន ២ ខែ)។
        </div>

        ${ui.lastAiNoteSuggestion ? `
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; font-size:0.8rem; color:#0f766e; background:#f0fdfa; border:1px solid #99f6e4; border-radius:6px; padding:6px 10px;">
            <span><strong>💡 យោបល់ Gemini AI៖</strong> ${esc(ui.lastAiNoteSuggestion)}</span>
            <button type="button" id="btnCpApplyAiNote" style="background:#0d9488; color:#fff; border:none; padding:3px 9px; border-radius:5px; font-size:0.77rem; font-weight:600; cursor:pointer;">ដាក់ចូលកំណត់សម្គាល់</button>
          </div>` : ''}

        ${editorDrawerHtml}
      </div>`;

    block.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; padding:14px 16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px;">
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:12px; align-items:end;">
          <div class="report-field" style="margin:0;">
            <label for="cpTargetYearSelect" style="font-weight:700; font-size:0.86rem; color:#1e3a8a;">
              <i class="ri-flag-2-line"></i> ឆ្នាំគោលដៅដែលសាលាកំពុងអនុវត្ត
            </label>
            <select id="cpTargetYearSelect" style="width:100%; padding:8px 10px; border:1.5px solid #93c5fd; border-radius:7px; font-family:inherit; background:#fff; font-weight:600;">
              ${targetYearOptionsHtml}
            </select>
          </div>

          <div class="report-field" style="margin:0;">
            <label for="cpHomeroomTeacherInput" style="font-weight:700; font-size:0.86rem; color:#0f172a;">
              <i class="ri-user-star-line"></i> ឈ្មោះគ្រូបន្ទុកថ្នាក់
            </label>
            <input type="text" id="cpHomeroomTeacherInput" value="${isAllMode ? '' : esc(hrInfo.name)}" ${isAllMode ? 'disabled' : ''}
              placeholder="${isAllMode ? `ទាញស្វ័យប្រវត្តិតាមថ្នាក់នីមួយៗ (${targetClasses.length} ថ្នាក់)` : 'ឈ្មោះគ្រូបន្ទុកថ្នាក់...'}"
              style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:inherit; background:${isAllMode ? '#f1f5f9' : '#fff'}; color:${isAllMode ? '#64748b' : '#0f172a'};">
          </div>

          <div class="report-field" style="margin:0;">
            <label for="cpHomeroomPhoneInput" style="font-weight:700; font-size:0.86rem; color:#475569;">
              <i class="ri-phone-line"></i> លេខទូរស័ព្ទគ្រូបន្ទុកថ្នាក់
            </label>
            <input type="text" id="cpHomeroomPhoneInput" value="${isAllMode ? '' : esc(hrInfo.phone)}" ${isAllMode ? 'disabled' : ''}
              placeholder="${isAllMode ? 'ទាញលេខទូរស័ព្ទស្វ័យប្រវត្តិតាមថ្នាក់' : 'ឧ. 085207557'}"
              style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:inherit; background:${isAllMode ? '#f1f5f9' : '#fff'}; color:${isAllMode ? '#64748b' : '#0f172a'};">
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding:8px 12px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; font-size:0.84rem; color:#1e40af;">
          <div><i class="ri-information-line"></i> ${yearSummaryNote}</div>
          <div style="color:#0f172a;">${classBadge}</div>
        </div>

        ${refTableHtml}

        ${aiPanelHtml}

        <div style="display:flex; flex-wrap:wrap; gap:14px; align-items:center; padding-top:2px;">
          <label class="report-check" style="margin:0; font-size:0.85rem;">
            <input type="checkbox" id="chkCpAutoFillMonthly" ${ui.autoFillMonthly ? 'checked' : ''}>
            <span>បំពេញលទ្ធផល «ជាក់ស្ដែង» តាមខែស្វ័យប្រវត្តិ (បើមានពិន្ទុប្រចាំខែក្នុងប្រព័ន្ធ)</span>
          </label>
          <label class="report-check" style="margin:0; font-size:0.85rem;">
            <input type="checkbox" id="chkCpAutoUpgradeSubject" ${ui.autoUpgradeSubjectTarget ? 'checked' : ''}>
            <span>ដំឡើងគោលដៅមុខវិជ្ជាស្វ័យប្រវត្តិ (បើដើមឆ្នាំ ABC ធំជាងគោលដៅសាលា → យកឆ្នាំដែលមាន ABC ស្មើ ឬខ្ពស់ជាង)</span>
          </label>
          <label class="report-check" style="margin:0; font-size:0.85rem;">
            <input type="checkbox" id="chkCpCoreSubjectsOnly" ${ui.coreSubjectsOnly !== false ? 'checked' : ''}>
            <span>បង្ហាញតែមុខវិជ្ជាស្នូល ១០ មុខវិជ្ជា (និងមុខវិជ្ជាមានពិន្ទុ)</span>
          </label>
        </div>

        <div class="report-field" style="margin:0;">
          <label for="cpNoteInput" style="font-weight:600; font-size:0.84rem; color:#475569;">កំណត់សម្គាល់ក្នុងតារាងសង្ខេប (បើមាន)</label>
          <input type="text" id="cpNoteInput" value="${esc(noteVal)}"
            placeholder="ទុកទទេ ឬបញ្ចូលកំណត់សម្គាល់សម្រាប់បង្ហាញក្នុងប្រអប់កំណត់សម្គាល់..."
            style="width:100%; padding:7px 10px; border:1px solid #cbd5e1; border-radius:7px; font-family:inherit; background:#fff;">
        </div>
      </div>`;

    const refreshPreviewIfOpen = () => {
      const pCard = document.getElementById('reportPreviewCard');
      if (pCard && pCard.style.display !== 'none' && typeof this.previewReport === 'function') {
        this.previewReport({ scroll: false });
      }
    };

    // Bind events
    const yearSel = block.querySelector('#cpTargetYearSelect');
    if (yearSel) {
      yearSel.addEventListener('change', () => {
        const y = parseInt(yearSel.value, 10) || 4;
        ui.targetYear = Math.min(MAX_DEFINED_TARGET_YEAR, Math.max(1, y));
        try { localStorage.setItem(LS_TARGET_YEAR_KEY, String(ui.targetYear)); } catch (_) { }
        this.renderClassTeachingPlanOptionsView(block, cleanCls);
        refreshPreviewIfOpen();
      });
    }

    const hrNameIn = block.querySelector('#cpHomeroomTeacherInput');
    if (hrNameIn && !isAllMode) {
      hrNameIn.addEventListener('change', () => {
        if (!ui.homeroomOverrideByClass) ui.homeroomOverrideByClass = {};
        const prev = ui.homeroomOverrideByClass[cleanCls] || {};
        ui.homeroomOverrideByClass[cleanCls] = { ...prev, name: hrNameIn.value.trim() };
        refreshPreviewIfOpen();
      });
    }

    const hrPhoneIn = block.querySelector('#cpHomeroomPhoneInput');
    if (hrPhoneIn && !isAllMode) {
      hrPhoneIn.addEventListener('change', () => {
        if (!ui.homeroomOverrideByClass) ui.homeroomOverrideByClass = {};
        const prev = ui.homeroomOverrideByClass[cleanCls] || {};
        ui.homeroomOverrideByClass[cleanCls] = { ...prev, phone: hrPhoneIn.value.trim() };
        refreshPreviewIfOpen();
      });
    }

    const aiStrategySel = block.querySelector('#cpAiStrategySelect');
    if (aiStrategySel) {
      aiStrategySel.addEventListener('change', () => {
        ui.aiStrategy = aiStrategySel.value;
        try { localStorage.setItem(LS_AI_STRATEGY_KEY, ui.aiStrategy); } catch (_) { }
      });
    }

    const aiHorizonSel = block.querySelector('#cpAiHorizonSelect');
    if (aiHorizonSel) {
      aiHorizonSel.addEventListener('change', () => {
        ui.aiHorizon = aiHorizonSel.value;
        try { localStorage.setItem(LS_AI_HORIZON_KEY, ui.aiHorizon); } catch (_) { }
      });
    }

    const chkShowPlanned = block.querySelector('#chkCpShowPlannedMonthly');
    if (chkShowPlanned) {
      chkShowPlanned.addEventListener('change', () => {
        ui.showPlannedMonthly = chkShowPlanned.checked;
        refreshPreviewIfOpen();
      });
    }

    const btnAiAuto = block.querySelector('#btnCpAiAutoPlan');
    if (btnAiAuto) {
      btnAiAuto.addEventListener('click', () => {
        this.runAutoAiClassTeachingPlan(cleanCls, { useGemini: false });
      });
    }

    const btnGeminiAuto = block.querySelector('#btnCpGeminiAutoPlan');
    if (btnGeminiAuto) {
      btnGeminiAuto.addEventListener('click', () => {
        this.runAutoAiClassTeachingPlan(cleanCls, { useGemini: true });
      });
    }

    const btnToggleEditor = block.querySelector('#btnCpToggleEditor');
    if (btnToggleEditor) {
      btnToggleEditor.addEventListener('click', () => {
        ui.editorOpen = !ui.editorOpen;
        this.renderClassTeachingPlanOptionsView(block, cleanCls);
      });
    }

    const btnClearAi = block.querySelector('#btnCpClearAiPlan');
    if (btnClearAi) {
      btnClearAi.addEventListener('click', () => {
        this.clearAiClassTeachingPlans(cleanCls, null);
      });
    }

    const btnApplyAiNote = block.querySelector('#btnCpApplyAiNote');
    if (btnApplyAiNote) {
      btnApplyAiNote.addEventListener('click', () => {
        if (ui.lastAiNoteSuggestion) {
          if (!ui.noteByClass) ui.noteByClass = {};
          ui.noteByClass[noteKey] = ui.lastAiNoteSuggestion;
          const noteInputEl = block.querySelector('#cpNoteInput');
          if (noteInputEl) noteInputEl.value = ui.lastAiNoteSuggestion;
          refreshPreviewIfOpen();
          this.showToast('បានដាក់យោបល់ AI ចូលប្រអប់កំណត់សម្គាល់រួចរាល់!', 'success');
        }
      });
    }

    // Inline editor events
    const editorSubSel = block.querySelector('#cpEditorSubjectSelect');
    if (editorSubSel) {
      editorSubSel.addEventListener('change', () => {
        ui.editorSubjectKey = editorSubSel.value;
        this.renderClassTeachingPlanOptionsView(block, cleanCls);
      });
    }

    const btnEditorAiOne = block.querySelector('#btnCpEditorAiOne');
    if (btnEditorAiOne) {
      btnEditorAiOne.addEventListener('click', () => {
        this.runAutoAiClassTeachingPlan(cleanCls, { useGemini: false, singleBlockKey: ui.editorSubjectKey });
      });
    }

    const btnEditorClearOne = block.querySelector('#btnCpEditorClearOne');
    if (btnEditorClearOne) {
      btnEditorClearOne.addEventListener('click', () => {
        const curCb = subjectBlocks.find(b => b.blockKey === ui.editorSubjectKey);
        this.clearAiClassTeachingPlans(cleanCls, (curCb && curCb.resolvedStoreKey) || ui.editorSubjectKey);
      });
    }

    const btnEditorFixSums = block.querySelector('#btnCpEditorFixSums');
    if (btnEditorFixSums) {
      btnEditorFixSums.addEventListener('click', () => {
        const curCb = subjectBlocks.find(b => b.blockKey === ui.editorSubjectKey);
        if (!curCb) return;
        const st = this.getTeacherTeachingPlanYearStore();
        const storeKey = (st[curCb.resolvedStoreKey] && curCb.resolvedStoreKey) || curCb.blockKey;
        const rec = st[storeKey];
        if (!rec || !rec.months) return;
        let fixedCount = 0;
        ALL_MONTHS_ORDERED.forEach(m => {
          if (rec.months[m.key]) {
            rec.months[m.key] = reconcileMentionCounts(rec.months[m.key], curCb.totalStudents, curCb.target.counts);
            fixedCount++;
          }
        });
        rec.totalStudents = curCb.totalStudents;
        rec.updatedAt = new Date().toISOString();
        if (typeof this.saveState === 'function') this.saveState(true);
        this.renderClassTeachingPlanOptionsView(block, cleanCls);
        refreshPreviewIfOpen();
        this.showToast(`⚖️ បានសម្រួលចំនួនសិស្សគ្រប់ ${curCb.totalStudents} នាក់ (${fixedCount} ខែ) ត្រឹមត្រូវ ១០០%!`, 'success');
      });
    }

    block.querySelectorAll('.cp-edit-cell').forEach(inp => {
      inp.addEventListener('change', () => {
        const bKey = inp.getAttribute('data-bkey');
        const mKey = inp.getAttribute('data-mkey');
        const grade = inp.getAttribute('data-grade');
        if (!bKey || !mKey || !grade) return;

        const curCb = subjectBlocks.find(b => b.blockKey === bKey);
        if (!curCb) return;

        const st = this.getTeacherTeachingPlanYearStore();
        if (curCb.resolvedStoreKey && curCb.resolvedStoreKey !== bKey && st[curCb.resolvedStoreKey] && !st[bKey]) {
          st[bKey] = st[curCb.resolvedStoreKey];
          delete st[curCb.resolvedStoreKey];
        }
        if (!st[bKey]) {
          st[bKey] = {
            teacherId: curCb.teacherId || 'UNASSIGNED',
            className: curCb.className,
            subjectCode: curCb.subjectCode,
            subjectName: curCb.subjectName,
            targetYear: curCb.subjectTargetYear,
            totalStudents: curCb.totalStudents,
            strategy: 'manual',
            horizon: ui.aiHorizon || '12_months',
            source: 'manual',
            updatedAt: new Date().toISOString(),
            months: {}
          };
        }
        if (!st[bKey].months) st[bKey].months = {};
        if (!st[bKey].months[mKey]) {
          st[bKey].months[mKey] = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
        }
        const rawStr = String(inp.value || '').trim();
        const numVal = rawStr === '' ? 0 : Math.max(0, Math.round(Number(rawStr) || 0));
        st[bKey].months[mKey][grade] = numVal;
        const norm = buildNormalizedMentionCounts(st[bKey].months[mKey]);
        st[bKey].months[mKey] = norm;
        st[bKey].source = 'manual';
        st[bKey].updatedAt = new Date().toISOString();

        ['ABC', 'DEF', 'សរុប'].forEach(rk => {
          const td = block.querySelector(`.cp-edit-sum[data-mkey="${mKey}"][data-row="${rk}"]`);
          if (td) {
            const isMis = rk === 'សរុប' && norm[rk] !== curCb.totalStudents;
            td.textContent = isMis ? `${norm[rk]}!` : String(norm[rk]);
            if (rk === 'សរុប') {
              td.style.background = isMis ? '#fee2e2' : '#f1f5f9';
              td.style.color = isMis ? '#b91c1c' : '#0f172a';
            }
          }
        });

        ui.showPlannedMonthly = true;
        if (typeof this.saveState === 'function') this.saveState(true);
        refreshPreviewIfOpen();
      });
    });

    const chkMonthly = block.querySelector('#chkCpAutoFillMonthly');
    if (chkMonthly) {
      chkMonthly.addEventListener('change', () => {
        ui.autoFillMonthly = chkMonthly.checked;
        refreshPreviewIfOpen();
      });
    }

    const chkUpgrade = block.querySelector('#chkCpAutoUpgradeSubject');
    if (chkUpgrade) {
      chkUpgrade.addEventListener('change', () => {
        ui.autoUpgradeSubjectTarget = chkUpgrade.checked;
        this.renderClassTeachingPlanOptionsView(block, cleanCls);
        refreshPreviewIfOpen();
      });
    }

    const chkCoreOnly = block.querySelector('#chkCpCoreSubjectsOnly');
    if (chkCoreOnly) {
      chkCoreOnly.addEventListener('change', () => {
        ui.coreSubjectsOnly = chkCoreOnly.checked;
        try { localStorage.setItem(LS_CP_CORE_ONLY_KEY, ui.coreSubjectsOnly ? '1' : '0'); } catch (_) { }
        ui.editorSubjectKey = '';
        this.renderClassTeachingPlanOptionsView(block, cleanCls);
        refreshPreviewIfOpen();
      });
    }

    const noteIn = block.querySelector('#cpNoteInput');
    if (noteIn) {
      noteIn.addEventListener('change', () => {
        if (!ui.noteByClass) ui.noteByClass = {};
        ui.noteByClass[noteKey] = noteIn.value.trim();
        refreshPreviewIfOpen();
      });
    }
  };

  AppProto.collectClassTeachingPlanInputsFromDom = function () {
    const ui = this.getClassTeachingPlanUiState();
    const block = document.getElementById('homeroomReportOptionsBlock');
    if (!block || block.getAttribute('data-item-key') !== 'class_teaching_plan') return ui;
    const clsName = String(block.getAttribute('data-class-name') || ui.activeClassName || 'ALL').trim() || 'ALL';
    const isAllMode = clsName === 'ALL';

    const yearSel = block.querySelector('#cpTargetYearSelect');
    const hrNameIn = block.querySelector('#cpHomeroomTeacherInput');
    const hrPhoneIn = block.querySelector('#cpHomeroomPhoneInput');
    const chkMonthly = block.querySelector('#chkCpAutoFillMonthly');
    const chkUpgrade = block.querySelector('#chkCpAutoUpgradeSubject');
    const chkCoreOnly = block.querySelector('#chkCpCoreSubjectsOnly');
    const chkShowPlanned = block.querySelector('#chkCpShowPlannedMonthly');
    const aiStrategySel = block.querySelector('#cpAiStrategySelect');
    const aiHorizonSel = block.querySelector('#cpAiHorizonSelect');
    const noteIn = block.querySelector('#cpNoteInput');

    if (yearSel) {
      ui.targetYear = Math.min(MAX_DEFINED_TARGET_YEAR, Math.max(1, parseInt(yearSel.value, 10) || 4));
    }
    if (clsName) {
      ui.activeClassName = clsName;
      if (!isAllMode && (hrNameIn || hrPhoneIn)) {
        if (!ui.homeroomOverrideByClass) ui.homeroomOverrideByClass = {};
        const autoHr = this.resolveClassPlanHomeroomInfo(clsName, { ignoreOverride: true });
        const nextOv = { ...(ui.homeroomOverrideByClass[clsName] || {}) };
        if (hrNameIn && !hrNameIn.disabled) {
          const val = hrNameIn.value.trim();
          if (val !== autoHr.name) nextOv.name = val;
          else delete nextOv.name;
        }
        if (hrPhoneIn && !hrPhoneIn.disabled) {
          const val = hrPhoneIn.value.trim();
          if (val !== autoHr.phone) nextOv.phone = val;
          else delete nextOv.phone;
        }
        if (Object.keys(nextOv).length > 0) ui.homeroomOverrideByClass[clsName] = nextOv;
        else delete ui.homeroomOverrideByClass[clsName];
      }
      if (noteIn) {
        if (!ui.noteByClass) ui.noteByClass = {};
        ui.noteByClass[isAllMode ? '__ALL__' : clsName] = noteIn.value.trim();
      }
    }
    if (chkMonthly) ui.autoFillMonthly = Boolean(chkMonthly.checked);
    if (chkUpgrade) ui.autoUpgradeSubjectTarget = Boolean(chkUpgrade.checked);
    if (chkCoreOnly) ui.coreSubjectsOnly = Boolean(chkCoreOnly.checked);
    if (chkShowPlanned) ui.showPlannedMonthly = Boolean(chkShowPlanned.checked);
    if (aiStrategySel && aiStrategySel.value) ui.aiStrategy = aiStrategySel.value;
    if (aiHorizonSel && aiHorizonSel.value) ui.aiHorizon = aiHorizonSel.value;
    return ui;
  };

  /**
   * Builds complete report data for Class Teaching Plan (ផែនការថ្នាក់រៀន) — supports 1 specific class
   * OR ALL classes of the selected grade level when classVal === 'ALL'.
   */
  AppProto.buildClassTeachingPlanReportData = function (f) {
    const ui = this.collectClassTeachingPlanInputsFromDom();
    const scopeInfo = this.getResolvedClassTeachingPlanTargetClasses(f);
    const targetClasses = scopeInfo.classes || [];

    const activeTargetYear = this.normalizeTeacherPlanTargetYear(ui.targetYear);
    const displayYears = this.getTeacherPlanDisplayYears(activeTargetYear);
    const sharedAllNote = (ui.noteByClass && ui.noteByClass.__ALL__) || '';

    const classPlans = targetClasses.map(cName => {
      const hrInfo = this.resolveClassPlanHomeroomInfo(cName);
      const built = this.buildClassTeachingPlanSubjectBlocks(cName, {
        activeTargetYear,
        autoUpgradeSubjectTarget: ui.autoUpgradeSubjectTarget,
        autoFillMonthly: ui.autoFillMonthly,
        coreSubjectsOnly: ui.coreSubjectsOnly !== false
      });
      const summaryByYear = displayYears.map(y => this.computeTeacherPlanTargets(built.totalStudents, y));
      const clsNote = (ui.noteByClass && ui.noteByClass[cName]) || (scopeInfo.isAllClasses ? sharedAllNote : '');
      return {
        className: cName,
        gradeKey: built.gradeKey,
        homeroomTeacherName: hrInfo.name,
        homeroomTeacherGender: hrInfo.gender || '',
        homeroomTeacherPhone: hrInfo.phone,
        totalStudents: built.totalStudents,
        femaleStudents: built.femaleStudents,
        displayYears,
        summaryByYear,
        subjectBlocks: built.subjectBlocks,
        noteText: clsNote
      };
    });

    const firstPlan = classPlans[0] || null;
    const totalStudentsAll = classPlans.reduce((acc, p) => acc + p.totalStudents, 0);
    const femaleStudentsAll = classPlans.reduce((acc, p) => acc + p.femaleStudents, 0);

    const yearKh = this.toKhmerNum(this.activeYear || '2026-2027').replace(/\s*-\s*/, '-');
    const title = 'ផែនការបង្រៀន៣ឆ្នាំ ១ឆ្នាំ និង៣ខែ តាមថ្នាក់រៀន';

    const summaryText = classPlans.length > 1
      ? `${scopeInfo.gradeLabel}៖ ${classPlans.length} ថ្នាក់ (${classPlans.map(p => p.className).join(', ')}) | សិស្សសរុប៖ ${totalStudentsAll} នាក់ (ស្រី ${femaleStudentsAll} នាក់)`
      : (firstPlan
        ? `ថ្នាក់ទី ${firstPlan.className} | គ្រូបន្ទុកថ្នាក់៖ ${firstPlan.homeroomTeacherName || '—'} | សិស្សសរុប៖ ${firstPlan.totalStudents} នាក់ (ស្រី ${firstPlan.femaleStudents} នាក់) | មុខវិជ្ជា៖ ${firstPlan.subjectBlocks.length}`
        : 'មិនមានថ្នាក់រៀនក្នុងកម្រិតថ្នាក់ដែលបានជ្រើសរើសទេ');

    return {
      title,
      subtitle: `ឆ្នាំសិក្សា ${yearKh}`,
      isClassTeachingPlan: true,
      classPlanMeta: {
        academicYear: this.activeYear || '2026-2027',
        academicYearKh: yearKh,
        targetYear: activeTargetYear,
        displayYears,
        isAllClasses: scopeInfo.isAllClasses,
        scopeGradeKey: scopeInfo.gradeKey,
        scopeGradeLabel: scopeInfo.gradeLabel,
        classPlans,
        // Keep single-class top-level fields populated from firstPlan for full backwards compatibility
        className: firstPlan ? firstPlan.className : '',
        gradeKey: firstPlan ? firstPlan.gradeKey : scopeInfo.gradeKey,
        homeroomTeacherName: firstPlan ? firstPlan.homeroomTeacherName : '',
        homeroomTeacherGender: firstPlan ? firstPlan.homeroomTeacherGender : '',
        homeroomTeacherPhone: firstPlan ? firstPlan.homeroomTeacherPhone : '',
        totalStudents: firstPlan ? firstPlan.totalStudents : 0,
        femaleStudents: firstPlan ? firstPlan.femaleStudents : 0,
        summaryByYear: firstPlan ? firstPlan.summaryByYear : [],
        subjectBlocks: firstPlan ? firstPlan.subjectBlocks : [],
        noteText: firstPlan ? firstPlan.noteText : '',
        autoFillMonthly: ui.autoFillMonthly,
        autoUpgradeSubjectTarget: ui.autoUpgradeSubjectTarget,
        showPlannedMonthly: ui.showPlannedMonthly !== false,
        generatedAt: new Date()
      },
      columns: ['និទ្ទេស'],
      rows: classPlans.length > 0 ? [['ok']] : [],
      footer: null,
      cards: null,
      filters: f,
      emptyText: 'មិនមានថ្នាក់រៀនក្នុងកម្រិតថ្នាក់ដែលបានជ្រើសរើសទេ សូមពិនិត្យបញ្ជីថ្នាក់រៀនជាមុនសិន។',
      summary: summaryText
    };
  };

  /**
   * Builds multi-page A4 Portrait HTML (.csr-page-sheet per page) matching the official
   * Homeroom Teacher Class Plan PDF layout (ទម្រង់៖សម្រាប់គ្រូទទួលបន្ទុកថ្នាក់).
   * Supports rendering 1 specific class or ALL classes of the selected grade level.
   */
  AppProto.buildClassTeachingPlanHtml = function (data) {
    const esc = (v) => this.escapeReportHtml(v);
    const meta = data.classPlanMeta || {};
    const f = data.filters || {};
    const plans = Array.isArray(meta.classPlans) && meta.classPlans.length > 0
      ? meta.classPlans
      : (meta.className ? [meta] : []);

    if (!plans.length) {
      return `<div style="text-align:center; padding:2.5rem; color:#64748b;">${esc(data.emptyText || 'មិនមានទិន្នន័យ')}</div>`;
    }

    const dividerUri = typeof this.getKhmerHeaderDivider === 'function' ? this.getKhmerHeaderDivider() : '';

    const signDateVal = (f.signDate) || new Date().toISOString().slice(0, 10);
    let lunarLine = 'ថ្ងៃ................ខែ...............ឆ្នាំមមី អដ្ឋស័ក ព.ស. ២៥៧០';
    let solarLine = 'ស្រីស្នំ,ថ្ងៃទី..........ខែ...........ឆ្នាំ២០២៦';
    try {
      const l = this.getKhmerLunarDate(signDateVal);
      if (l) lunarLine = l.replace('ពុទ្ធសករាជ', 'ព.ស.');
    } catch (_) { }
    try {
      const sol = this.formatKhmerDocSolarDate(signDateVal, 'ស្រីស្នំ');
      if (sol) solarLine = sol;
    } catch (_) { }

    const showDate = f.showDate !== false;
    const timestampStr = formatFooterTimestamp(meta.generatedAt);

    const scopedStyle = `
      <style>
        .cp-page-sheet, .cp-page-sheet * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .cp-page-sheet {
          display: flex;
          flex-direction: column;
          min-height: 274mm;
          box-sizing: border-box;
          font-family: 'Khmer OS Siemreap', 'Siemreap', 'Kantumruy Pro', sans-serif;
          color: #0f172a;
          font-size: 8.3pt;
          line-height: 1.38;
        }
        @media print {
          .cp-page-sheet {
            min-height: 270mm !important;
            height: auto !important;
            page-break-after: always !important;
            break-after: page !important;
          }
          .cp-page-sheet:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
        }
        .cp-page-body { flex: 1 1 auto; }
        .cp-moul { font-family: 'Khmer OS Muol Light', 'Moul', serif; font-weight: 400; }
        .cp-motto-center {
          text-align: center;
          line-height: 1.38;
          margin-bottom: 0;
        }
        .cp-kingdom { font-size: 12.5pt; color: #0f172a; }
        .cp-motto { font-size: 10pt; color: #0f172a; }
        .cp-motto-center img.cp-divider {
          height: 10px;
          max-width: 155px;
          display: block;
          margin: 1px auto 0;
          object-fit: contain;
        }
        .cp-school-left {
          text-align: left;
          margin-top: -10px;
          margin-bottom: 2px;
        }
        .cp-school-box {
          display: inline-block;
          text-align: left;
          font-size: 8.6pt;
          line-height: 1.42;
          color: #0f172a;
        }
        .cp-title-block { text-align: center; margin: 1px 0 3px; }
        .cp-title-main { font-size: 10.5pt; line-height: 1.42; color: #1e3a8a; }
        .cp-title-sub { font-size: 9.2pt; line-height: 1.38; color: #334155; }
        .cp-info-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin: 2px 0 4px;
          padding: 3px 9px;
          background: transparent;
          border: 1px solid #94a3b8;
          border-left: 3px solid #2563eb;
          border-radius: 4px;
          font-size: 8.3pt;
          line-height: 1.4;
          color: #0f172a;
        }
        .cp-info-pill {
          display: inline-block;
          background: transparent;
          color: #1d4ed8;
          border: 1px solid #94a3b8;
          border-radius: 4px;
          padding: 0 5px;
          font-weight: 700;
        }
        .cp-gender-pill {
          display: inline-block;
          border-radius: 4px;
          padding: 0 5.5px;
          font-weight: 700;
          border: 1px solid #94a3b8;
          background: transparent;
          color: #334155;
        }
        .cp-gender-pill.is-female { background: transparent; color: #be123c; border-color: #fda4af; }
        .cp-gender-pill.is-male { background: transparent; color: #1d4ed8; border-color: #93c5fd; }
        table.cp-summary-tbl {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 3px;
          font-size: 8.1pt;
          line-height: 1.38;
          border: 1.2px solid #475569;
          font-variant-numeric: tabular-nums;
          background: transparent;
        }
        table.cp-summary-tbl th, table.cp-summary-tbl td {
          border: 0.8px solid #94a3b8;
          padding: 2px 4px;
          text-align: center;
          vertical-align: middle;
          overflow: visible;
          line-height: 1.38;
          background: transparent;
        }
        table.cp-summary-tbl th.cp-sum-th-navy {
          background: transparent;
          color: #1e3a8a;
          font-weight: 700;
        }
        table.cp-summary-tbl th.cp-sum-th-yr {
          background: transparent;
          color: #0f172a;
          font-weight: 700;
        }
        table.cp-summary-tbl th.cp-sum-th-active {
          background: transparent;
          color: #1e3a8a;
          font-weight: 800;
          border-left: 1.5px solid #2563eb;
          border-right: 1.5px solid #2563eb;
          border-top: 1.5px solid #2563eb;
          line-height: 1.35;
          padding: 2px 4px;
        }
        .cp-active-pill {
          display: inline-block;
          font-size: 6.2pt;
          font-weight: 700;
          background: transparent;
          color: #1d4ed8;
          border: 1px solid #2563eb;
          border-radius: 999px;
          padding: 0px 5px;
          margin-left: 4px;
          line-height: 1.38;
          vertical-align: middle;
        }
        table.cp-summary-tbl th.cp-sum-sub {
          background: transparent;
          color: #1e293b;
          font-weight: 700;
          font-size: 7.7pt;
          padding: 2px 4px;
        }
        table.cp-summary-tbl th.cp-sum-sub-active {
          background: transparent;
          color: #1e3a8a;
          font-weight: 700;
          font-size: 7.7pt;
          padding: 2px 4px;
        }
        table.cp-summary-tbl td.cp-sum-act-l,
        table.cp-summary-tbl th.cp-sum-act-l { border-left: 1.5px solid #2563eb; }
        table.cp-summary-tbl td.cp-sum-act-r,
        table.cp-summary-tbl th.cp-sum-act-r { border-right: 1.5px solid #2563eb; }
        table.cp-summary-tbl tr.row-even td { background: transparent; color: #0f172a; font-weight: 600; }
        table.cp-summary-tbl tr.row-odd td { background: transparent; color: #0f172a; font-weight: 600; }
        table.cp-summary-tbl tr.row-even td.cp-sum-act,
        table.cp-summary-tbl tr.row-odd td.cp-sum-act { background: transparent; font-weight: 700; color: #1e3a8a; }
        table.cp-summary-tbl tr.row-abc td {
          background: transparent;
          color: #0369a1;
          font-weight: 700;
          border-top: 1.25px solid #475569;
        }
        table.cp-summary-tbl tr.row-abc td.cp-sum-act { background: transparent; color: #0369a1; font-weight: 800; }
        table.cp-summary-tbl tr.row-def td {
          background: transparent;
          color: #be123c;
          font-weight: 700;
        }
        table.cp-summary-tbl tr.row-def td.cp-sum-act { background: transparent; color: #be123c; font-weight: 800; }
        table.cp-summary-tbl tr.row-total td {
          background: transparent;
          color: #0f172a;
          font-weight: 800;
          border-top: 1.3px solid #334155;
          border-bottom: 1.3px solid #334155;
        }
        table.cp-summary-tbl tr.row-total td.cp-sum-act { background: transparent; color: #0f172a; }
        .cp-grade-lbl { font-weight: 800; }
        table.cp-summary-tbl td.cp-grade-lbl.g-a, table.cp-grid-tbl td.cp-grade-lbl.g-a, table.cp-grid-tbl td.cp-tgt-cell.g-a { color: #047857; }
        table.cp-summary-tbl td.cp-grade-lbl.g-b, table.cp-grid-tbl td.cp-grade-lbl.g-b, table.cp-grid-tbl td.cp-tgt-cell.g-b { color: #0369a1; }
        table.cp-summary-tbl td.cp-grade-lbl.g-c, table.cp-grid-tbl td.cp-grade-lbl.g-c, table.cp-grid-tbl td.cp-tgt-cell.g-c { color: #1d4ed8; }
        table.cp-summary-tbl td.cp-grade-lbl.g-d, table.cp-grid-tbl td.cp-grade-lbl.g-d, table.cp-grid-tbl td.cp-tgt-cell.g-d { color: #b45309; }
        table.cp-summary-tbl td.cp-grade-lbl.g-e, table.cp-grid-tbl td.cp-grade-lbl.g-e, table.cp-grid-tbl td.cp-tgt-cell.g-e { color: #c2410c; }
        table.cp-summary-tbl td.cp-grade-lbl.g-f, table.cp-grid-tbl td.cp-grade-lbl.g-f, table.cp-grid-tbl td.cp-tgt-cell.g-f { color: #dc2626; }
        table.cp-summary-tbl td.cp-grade-lbl.g-abc, table.cp-grid-tbl td.cp-grade-lbl.g-abc, table.cp-grid-tbl td.cp-tgt-cell.g-abc { color: #0369a1; }
        table.cp-summary-tbl td.cp-grade-lbl.g-def, table.cp-grid-tbl td.cp-grade-lbl.g-def, table.cp-grid-tbl td.cp-tgt-cell.g-def { color: #be123c; }
        table.cp-summary-tbl td.cp-grade-lbl.g-tot, table.cp-grid-tbl td.cp-grade-lbl.g-tot, table.cp-grid-tbl td.cp-tgt-cell.g-tot { color: #0f172a; }
        .cp-legend-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 9px;
          padding: 2px 8px;
          margin-bottom: 4px;
          background: transparent;
          border: 1px solid #cbd5e1;
          border-radius: 4px;
          font-size: 7pt;
          line-height: 1.36;
          color: #1e293b;
        }
        .cp-legend-bar .cp-legend-title { font-weight: 700; color: #1e3a8a; }
        .cp-legend-item { display: inline-flex; align-items: center; gap: 3.5px; font-weight: 500; }
        .cp-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; }
        .cp-sub-block {
          margin-top: 4px;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .cp-sub-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          border: 1.1px solid #64748b;
          border-bottom: none;
          border-left: 3px solid #2563eb;
          border-radius: 4px 4px 0 0;
          padding: 2px 8px;
          font-size: 8.1pt;
          line-height: 1.38;
          background: transparent;
          color: #0f172a;
        }
        .cp-sub-bar-left {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 11px;
        }
        .cp-sub-tag {
          display: inline-block;
          background: transparent;
          color: #1e40af;
          border: 1px solid #93c5fd;
          border-radius: 4px;
          padding: 0 5px;
          font-weight: 800;
          font-size: 7.9pt;
          line-height: 1.38;
        }
        .cp-upgrade-pill {
          display: inline-block;
          font-size: 6.7pt;
          font-weight: 700;
          color: #1d4ed8;
          background: transparent;
          border: 1px solid #60a5fa;
          border-radius: 999px;
          padding: 0 5px;
          margin-left: 4px;
          line-height: 1.38;
        }
        table.cp-grid-tbl {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          font-size: 7.3pt;
          margin-bottom: 1px;
          border: 1.2px solid #475569;
          font-variant-numeric: tabular-nums;
          background: transparent;
        }
        table.cp-grid-tbl th, table.cp-grid-tbl td {
          border: 0.75px solid #94a3b8;
          padding: 1.4px 0.5px;
          text-align: center;
          vertical-align: middle;
          overflow: visible;
          line-height: 1.35;
          background: transparent;
        }
        table.cp-grid-tbl thead { display: table-header-group; }
        table.cp-grid-tbl th.cp-gth-navy {
          background: transparent;
          color: #0f172a;
          font-weight: 800;
        }
        table.cp-grid-tbl th.cp-gth-early {
          background: transparent;
          color: #dc2626;
          font-weight: 800;
          border-right: 1.4px solid #64748b;
        }
        table.cp-grid-tbl th.cp-gth-q1,
        table.cp-grid-tbl th.cp-gth-q2,
        table.cp-grid-tbl th.cp-gth-q3,
        table.cp-grid-tbl th.cp-gth-q4 {
          background: transparent;
          color: #0f172a;
          font-size: 7.1pt;
          font-weight: 800;
          height: 17px;
          line-height: 1.36;
          border-left: 1.4px solid #475569;
          padding: 1px 0;
        }
        table.cp-grid-tbl th.cp-gth-m-a,
        table.cp-grid-tbl th.cp-gth-m-b {
          background: transparent;
          color: #0f172a;
          font-weight: 700;
          padding: 1px 0.5px;
          line-height: 1.22;
        }
        table.cp-grid-tbl th.cp-gth-plan { background: transparent; color: #1d4ed8; font-weight: 700; padding: 1px 0; }
        table.cp-grid-tbl th.cp-gth-act { background: transparent; color: #dc2626; font-weight: 700; padding: 1px 0; }
        table.cp-grid-tbl th.cp-gth-tgt { background: transparent; color: #0f172a; font-weight: 800; padding: 1px 0; }
        table.cp-grid-tbl th.cp-q-start,
        table.cp-grid-tbl td.cp-q-start { border-left: 1.4px solid #475569; }
        table.cp-grid-tbl th.cp-tgt-start,
        table.cp-grid-tbl td.cp-tgt-start { border-left: 1.15px solid #64748b; }
        table.cp-grid-tbl tr.row-even td { background: transparent; color: #0f172a; }
        table.cp-grid-tbl tr.row-odd td { background: transparent; color: #0f172a; }
        table.cp-grid-tbl tr.row-grade td.cp-tgt-cell { font-weight: 700; }
        table.cp-grid-tbl tr.row-abc td {
          background: transparent;
          color: #0369a1;
          font-weight: 800;
          border-top: 1.25px solid #475569;
        }
        table.cp-grid-tbl tr.row-def td {
          background: transparent;
          color: #be123c;
          font-weight: 800;
        }
        table.cp-grid-tbl tr.row-total td {
          background: transparent;
          color: #0f172a;
          font-weight: 800;
          border-top: 1.3px solid #334155;
          border-bottom: 1.3px solid #334155;
        }
        table.cp-grid-tbl tbody tr td.cp-early-cell {
          background: transparent;
          font-family: 'Khmer OS Siemreap', 'Siemreap', 'Kantumruy Pro', sans-serif;
          font-style: normal;
          font-weight: 400;
          color: #dc2626;
          border-right: 1.4px solid #64748b;
        }
        table.cp-grid-tbl tbody tr.row-abc td.cp-early-cell,
        table.cp-grid-tbl tbody tr.row-def td.cp-early-cell,
        table.cp-grid-tbl tbody tr.row-total td.cp-early-cell {
          font-weight: 700;
          color: #dc2626;
        }
        table.cp-grid-tbl tbody tr td.cp-plan-cell {
          background: transparent;
          font-family: 'Khmer OS Siemreap', 'Siemreap', 'Kantumruy Pro', sans-serif;
          font-size: 7.3pt;
          font-style: normal;
          font-weight: 400;
          line-height: 1.35;
          color: #1d4ed8;
          font-variant-numeric: tabular-nums;
        }
        table.cp-grid-tbl tbody tr.row-abc td.cp-plan-cell,
        table.cp-grid-tbl tbody tr.row-def td.cp-plan-cell,
        table.cp-grid-tbl tbody tr.row-total td.cp-plan-cell {
          font-weight: 700;
          color: #1d4ed8;
        }
        table.cp-grid-tbl tbody tr td.cp-act-cell {
          background: transparent;
          font-family: 'Khmer OS Siemreap', 'Siemreap', 'Kantumruy Pro', sans-serif;
          font-style: normal;
          font-weight: 400;
          color: #dc2626;
        }
        table.cp-grid-tbl tbody tr.row-abc td.cp-act-cell,
        table.cp-grid-tbl tbody tr.row-def td.cp-act-cell,
        table.cp-grid-tbl tbody tr.row-total td.cp-act-cell {
          font-weight: 700;
          color: #dc2626;
        }
        table.cp-grid-tbl td.cp-pct-cell { font-size: 6.7pt; }
        .cp-vtxt {
          display: inline-block;
          writing-mode: vertical-rl;
          transform: rotate(180deg);
          white-space: nowrap;
          line-height: 1.26;
          font-size: 6.4pt;
          padding: 1.5px 0;
        }
        .cp-vtxt-bold {
          font-weight: 700;
          font-size: 6.5pt;
        }
        .cp-sign-section {
          margin-top: 7px;
          page-break-inside: avoid;
          break-inside: avoid;
          font-size: 8.4pt;
          line-height: 1.44;
        }
        .cp-sign-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 0 12px;
        }
        .cp-sign-left { text-align: center; min-width: 180px; margin-top: 22px; }
        .cp-sign-right { text-align: center; min-width: 245px; }
        .cp-sign-bottom { text-align: center; margin-top: 6px; }
        .cp-page-footer {
          margin-top: auto;
          padding-top: 4px;
          border-top: 0.75px solid #cbd5e1;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 7.4pt;
          color: #475569;
        }
      </style>`;

    const buildGridColGroup = () => {
      const cols = [
        '<col style="width:4.4%;">', // និទ្ទេស
        '<col style="width:3.8%;">'  // ដើមឆ្នាំ
      ];
      for (let q = 0; q < 4; q++) {
        for (let m = 0; m < 6; m++) cols.push('<col style="width:2.75%;">');
        cols.push('<col style="width:3.05%;">');
        cols.push('<col style="width:3.40%;">');
      }
      return `<colgroup>${cols.join('')}</colgroup>`;
    };

    const buildGridThead = () => {
      const qRowCells = [
        '<th rowspan="3" class="cp-gth-navy" style="height:80px;"><span class="cp-vtxt cp-vtxt-bold">និទ្ទេស</span></th>',
        '<th rowspan="3" class="cp-gth-early" style="height:80px;"><span class="cp-vtxt cp-vtxt-bold">ដើមឆ្នាំ</span></th>'
      ];
      const monthRowCells = [];
      const subRowCells = [];
      QUARTER_MONTHS.forEach((q, qIdx) => {
        qRowCells.push(`<th colspan="8" class="cp-gth-q${qIdx + 1}">${esc(q.label)}</th>`);
        const mCls = qIdx % 2 === 0 ? 'cp-gth-m-a' : 'cp-gth-m-b';
        q.months.forEach((m, mIdx) => {
          const qStartCls = mIdx === 0 ? ' cp-q-start' : '';
          monthRowCells.push(`<th colspan="2" class="${mCls}${qStartCls}" style="height:23px; font-size:6.4pt; line-height:1.22;">ចុងខែ<br>${esc(m.label)}</th>`);
          subRowCells.push(`<th class="cp-gth-plan${qStartCls}" style="height:40px;"><span class="cp-vtxt">គ្រោង</span></th>`);
          subRowCells.push('<th class="cp-gth-act" style="height:40px;"><span class="cp-vtxt">ជាក់ស្ដែង</span></th>');
        });
        monthRowCells.push('<th rowspan="2" class="cp-gth-tgt cp-tgt-start" style="height:63px;"><span class="cp-vtxt cp-vtxt-bold">ចំនួនសិស្ស</span></th>');
        monthRowCells.push('<th rowspan="2" class="cp-gth-tgt" style="height:63px;"><span class="cp-vtxt cp-vtxt-bold">ភាគរយចុងឆ្នាំ</span></th>');
      });
      return `<thead><tr>${qRowCells.join('')}</tr><tr>${monthRowCells.join('')}</tr><tr>${subRowCells.join('')}</tr></thead>`;
    };

    const buildSubjectBlockHtml = (cb) => {
      const targetBadge = cb.subjectTargetYear !== meta.targetYear
        ? `<span class="cp-upgrade-pill">គោលដៅ${esc(GEIP_TARGET_YEARS[cb.subjectTargetYear].label)}</span>`
        : '';

      const subG = formatTeacherGenderInfo(cb.teacherGender);
      const subGCls = subG.isFemale ? 'is-female' : (subG.isMale ? 'is-male' : '');
      const infoBar = `
        <div class="cp-sub-bar">
          <div class="cp-sub-bar-left">
            <span>មុខវិជ្ជា៖&nbsp;<span class="cp-sub-tag">${esc(cb.subjectName)}</span>${targetBadge}</span>
            <span>ឈ្មោះគ្រូបង្រៀន៖&nbsp;<strong class="cp-moul" style="font-size:8.1pt; color:#1e3a8a;">${esc(cb.teacherName || '........................')}</strong></span>
            <span>ភេទ៖&nbsp;<span class="cp-gender-pill ${subGCls}" style="font-size:7.6pt;">${esc(subG.label)}</span></span>
            <span>លេខទូរស័ព្ទ៖&nbsp;<strong>${esc(cb.teacherPhone || '—')}</strong></span>
          </div>
          <div style="color:#475569; font-size:7.8pt;">ហត្ថលេខា........................</div>
        </div>`;

      const rowsHtml = MENTION_ROWS.map(mKey => {
        const metaRow = MENTION_ROW_STYLE_MAP[mKey] || MENTION_ROW_STYLE_MAP.A;

        const earlyVal = cb.early && cb.early.hasAnyScore
          ? cb.early.counts[mKey]
          : (mKey === 'សរុប' ? cb.totalStudents : '');

        const cells = [
          `<td class="cp-grade-lbl ${metaRow.badgeCls}">${esc(mKey)}</td>`,
          `<td class="cp-early-cell">${earlyVal === '' ? '' : esc(earlyVal)}</td>`
        ];

        const tCnt = cb.target.counts[mKey];
        const tPct = cb.target.pcts[mKey];

        QUARTER_MONTHS.forEach(q => {
          q.months.forEach((m, mIdx) => {
            const qStartCls = mIdx === 0 ? ' cp-q-start' : '';
            const pObj = (meta.showPlannedMonthly !== false && cb.monthlyPlanned) ? cb.monthlyPlanned[m.key] : null;
            const planVal = (pObj && pObj[mKey] !== undefined && pObj[mKey] !== null) ? pObj[mKey] : '';
            const mRes = cb.monthlyActuals && cb.monthlyActuals[m.key];
            const actVal = (mRes && mRes.hasAnyScore) ? mRes.counts[mKey] : '';
            cells.push(`<td class="cp-plan-cell${qStartCls}">${planVal === '' ? '' : esc(planVal)}</td>`);
            cells.push(`<td class="cp-act-cell">${actVal === '' ? '' : esc(actVal)}</td>`);
          });
          cells.push(`<td class="cp-tgt-cell cp-tgt-start ${metaRow.badgeCls}">${esc(tCnt)}</td>`);
          cells.push(`<td class="cp-tgt-cell cp-pct-cell ${metaRow.badgeCls}">${esc(tPct)}%</td>`);
        });

        return `<tr class="${metaRow.trCls}">${cells.join('')}</tr>`;
      }).join('');

      return `
        <div class="cp-sub-block">
          ${infoBar}
          <table class="cp-grid-tbl">
            ${buildGridColGroup()}
            ${buildGridThead()}
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    };

    const buildSummaryTableHtml = (cPlan) => {
      const yrs = cPlan.displayYears || meta.displayYears || [4, 5, 6];
      const activeYr = Number(meta.targetYear) || yrs[0];
      const topHeaders = [
        '<th rowspan="2" class="cp-sum-th-navy" style="width:52px;">និទ្ទេស</th>',
        ...yrs.map(y => {
          const isAct = y === activeYr;
          const lbl = esc(GEIP_TARGET_YEARS[y].label);
          return isAct
            ? `<th colspan="2" class="cp-sum-th-active cp-sum-act-l cp-sum-act-r">${lbl}<span class="cp-active-pill">កំពុងអនុវត្ត</span></th>`
            : `<th colspan="2" class="cp-sum-th-yr">${lbl}</th>`;
        }),
        '<th rowspan="2" class="cp-sum-th-navy">កំណត់សម្គាល់</th>'
      ];
      const subHeaders = [];
      yrs.forEach(y => {
        const isAct = y === activeYr;
        const subCls = isAct ? 'cp-sum-sub-active' : 'cp-sum-sub';
        subHeaders.push(`<th class="${subCls}${isAct ? ' cp-sum-act-l' : ''}" style="width:50px;">ចំនួន</th>`);
        subHeaders.push(`<th class="${subCls}${isAct ? ' cp-sum-act-r' : ''}" style="width:52px;">ភាគរយ</th>`);
      });

      const bodyRows = MENTION_ROWS.map((mKey, rIdx) => {
        const metaRow = MENTION_ROW_STYLE_MAP[mKey] || MENTION_ROW_STYLE_MAP.A;
        const tds = [`<td class="cp-grade-lbl ${metaRow.badgeCls}">${esc(mKey)}</td>`];
        (cPlan.summaryByYear || []).forEach((yrObj, yIdx) => {
          const isAct = yrs[yIdx] === activeYr;
          const cntVal = yrObj.counts[mKey];
          const pctVal = yrObj.pcts[mKey];
          tds.push(`<td class="${isAct ? 'cp-sum-act cp-sum-act-l' : ''}">${esc(cntVal)}</td>`);
          tds.push(`<td class="${isAct ? 'cp-sum-act cp-sum-act-r' : ''}">${esc(pctVal)}%</td>`);
        });
        if (rIdx === 0 && cPlan.noteText) {
          tds.push(`<td style="text-align:left; padding-left:6px; color:#0f172a;">${esc(cPlan.noteText)}</td>`);
        } else {
          tds.push('<td></td>');
        }
        return `<tr class="${metaRow.trCls}">${tds.join('')}</tr>`;
      }).join('');

      const legendHtml = `
        <div class="cp-legend-bar">
          <span class="cp-legend-title">សម្គាល់ពណ៌៖</span>
          <span class="cp-legend-item"><i class="cp-dot" style="background:#1d4ed8;"></i> គ្រោងប្រចាំខែ (ពណ៌ខៀវ • អក្សរធម្មតា)</span>
          <span class="cp-legend-item"><i class="cp-dot" style="background:#dc2626;"></i> ដើមឆ្នាំ / ជាក់ស្ដែង (ពណ៌ក្រហម • អក្សរធម្មតា)</span>
          <span class="cp-legend-item"><i class="cp-dot" style="background:#047857;"></i> ចំនួនសិស្ស &amp; ភាគរយចុងឆ្នាំ (ពណ៌តាមនិទ្ទេស A–F)</span>
        </div>`;

      return `
        <table class="cp-summary-tbl">
          <thead>
            <tr>${topHeaders.join('')}</tr>
            <tr>${subHeaders.join('')}</tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
        ${legendHtml}`;
    };

    const buildDocHeaderHtml = (cPlan) => {
      const hrG = formatTeacherGenderInfo(cPlan.homeroomTeacherGender);
      const hrGCls = hrG.isFemale ? 'is-female' : (hrG.isMale ? 'is-male' : '');
      return `
      <div class="cp-motto-center">
        <div class="cp-moul cp-kingdom">ព្រះរាជាណាចក្រកម្ពុជា</div>
        <div class="cp-moul cp-motto">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
        ${dividerUri ? `<img class="cp-divider" src="${dividerUri}" alt="">` : ''}
      </div>
      <div class="cp-school-left">
        <div class="cp-school-box">
          <div class="cp-moul">មន្ទីរអប់រំយុវជន និងកីឡា ខេត្តសៀមរាប</div>
          <div class="cp-moul">វិទ្យាល័យ ២៨ មករា</div>
        </div>
      </div>
      <div class="cp-title-block">
        <div class="cp-moul cp-title-main">${esc(data.title)}</div>
        <div class="cp-moul cp-title-sub">ឆ្នាំសិក្សា ${esc(meta.academicYearKh || '២០២៦-២០២៧')}</div>
      </div>
      <div class="cp-info-bar">
        <div>ឈ្មោះគ្រូបន្ទុកថ្នាក់៖&nbsp;<strong class="cp-moul" style="font-size:8.8pt; color:#1e3a8a;">${esc(cPlan.homeroomTeacherName || '........................')}</strong></div>
        <div>ភេទ៖&nbsp;<span class="cp-gender-pill ${hrGCls}">${esc(hrG.label)}</span></div>
        <div>លេខទូរស័ព្ទ៖&nbsp;<strong>${esc(cPlan.homeroomTeacherPhone || '—')}</strong></div>
        <div>ថ្នាក់ទី&nbsp;<span class="cp-info-pill">${esc(cPlan.className)}</span></div>
        <div>សិស្សសរុប&nbsp;<span class="cp-info-pill">${cPlan.totalStudents} នាក់</span>&nbsp;(ស្រី&nbsp;<strong>${cPlan.femaleStudents} នាក់</strong>)</div>
      </div>`;
    };

    const buildSignatureHtml = (cPlan) => `
      <div class="cp-sign-section">
        <div class="cp-sign-top">
          <div class="cp-sign-left">
            <div>បានឃើញ និងពិនិត្យត្រឹមត្រូវ</div>
            <div class="cp-moul" style="font-size:9pt; margin-top:2px;">នាយករងបច្ចេកទេស</div>
          </div>
          <div class="cp-sign-right">
            ${showDate ? `<div>${esc(lunarLine)}</div><div>${esc(solarLine)}</div>` : ''}
            <div style="margin-top:2px;">ហត្ថលេខានិងឈ្មោះគ្រូបន្ទុកថ្នាក់</div>
            <div style="height:34px;"></div>
            <div class="cp-moul" style="font-size:9.3pt;">${esc(cPlan.homeroomTeacherName || '')}</div>
          </div>
        </div>
        <div class="cp-sign-bottom">
          <div>បានឃើញ និង ឯកភាព</div>
          <div class="cp-moul" style="font-size:9.2pt; margin-top:2px;">គណៈកម្មការគ្រប់គ្រងសាលារៀន</div>
        </div>
      </div>`;

    const buildPageFooterHtml = (pageNum) => `
      <div class="cp-page-footer">
        <div>កាលបរិច្ឆេទ៖ ${esc(timestampStr)}</div>
        <div>ទំព័រទី ${pageNum}</div>
        <div>ទម្រង់៖សម្រាប់គ្រូទទួលបន្ទុកថ្នាក់</div>
      </div>`;

    // Paginate each class cleanly without splitting any subject block mid-table:
    // - Page 1: Header + Summary Table + 2 subject blocks (or 1 block + signature if total <= 1)
    // - Middle pages: 3 subject blocks per page
    // - Last page: up to 3 subject blocks + Signature Block (e.g. 10 subjects => 2 + 3 + 3 + 2+sig = 4 pages per class)
    const allPageHtmls = [];

    plans.forEach((cPlan, pIdx) => {
      const blocks = cPlan.subjectBlocks || [];
      const pages = [];
      if (blocks.length === 0) {
        pages.push({ isFirst: true, blocks: [], hasSig: true });
      } else if (blocks.length === 1) {
        pages.push({ isFirst: true, blocks: [blocks[0]], hasSig: true });
      } else if (blocks.length === 2) {
        pages.push({ isFirst: true, blocks: [blocks[0]], hasSig: false });
        pages.push({ isFirst: false, blocks: [blocks[1]], hasSig: true });
      } else {
        pages.push({ isFirst: true, blocks: blocks.slice(0, 2), hasSig: false });
        let idx = 2;
        while (idx < blocks.length) {
          const remaining = blocks.length - idx;
          if (remaining <= 3) {
            pages.push({ isFirst: false, blocks: blocks.slice(idx), hasSig: true });
            idx = blocks.length;
          } else {
            pages.push({ isFirst: false, blocks: blocks.slice(idx, idx + 3), hasSig: false });
            idx += 3;
          }
        }
      }

      pages.forEach((pg, pageIdx) => {
        const pageNum = pageIdx + 1;
        const pageLabel = plans.length > 1
          ? `ថ្នាក់ទី ${cPlan.className} (${pIdx + 1}/${plans.length}) • ទំព័រ ${pageNum}/${pages.length}`
          : `ថ្នាក់ទី ${cPlan.className} • ទំព័រ ${pageNum}/${pages.length}`;
        let bodyContent = '';
        if (pg.isFirst) {
          bodyContent += buildDocHeaderHtml(cPlan);
          bodyContent += buildSummaryTableHtml(cPlan);
        }
        pg.blocks.forEach(cb => {
          bodyContent += buildSubjectBlockHtml(cb);
        });
        if (pg.hasSig) {
          bodyContent += buildSignatureHtml(cPlan);
        }
        const styleOnce = (pIdx === 0 && pageIdx === 0) ? scopedStyle : '';
        allPageHtmls.push(`
          <div class="csr-page-sheet cp-page-sheet" data-page-label="${esc(pageLabel)}" data-page-title="${esc(data.title)}">
            ${styleOnce}
            <div class="cp-page-body">${bodyContent}</div>
            ${buildPageFooterHtml(pageNum)}
          </div>`);
      });
    });

    return allPageHtmls.join('');
  };

  /**
   * Exports Homeroom Class Teaching Plan(s) to Excel (.xlsx) via ExcelJS matching the official PDF layout.
   * When multiple classes are selected ("ទាំងអស់"), creates 1 dedicated worksheet per class.
   */
  AppProto.exportClassTeachingPlanExcel = async function (data) {
    if (typeof ExcelJS === 'undefined') {
      this.showToast('មិនមានបណ្ណាល័យ ExcelJS ឡើយ!', 'error');
      return;
    }
    const meta = (data && data.classPlanMeta) || {};
    const plans = Array.isArray(meta.classPlans) && meta.classPlans.length > 0
      ? meta.classPlans
      : (meta.className ? [meta] : []);
    if (!plans.length) {
      this.showToast('មិនមានថ្នាក់រៀនសម្រាប់នាំចេញទេ!', 'warning');
      return;
    }

    const f = (data && data.filters) || {};
    const signDateVal = (f.signDate) || new Date().toISOString().slice(0, 10);
    let lunarLine = 'ថ្ងៃ................ខែ...............ឆ្នាំមមី អដ្ឋស័ក ព.ស. ២៥៧០';
    let solarLine = 'ស្រីស្នំ,ថ្ងៃទី..........ខែ...........ឆ្នាំ២០២៦';
    try {
      const l = this.getKhmerLunarDate(signDateVal);
      if (l) lunarLine = l.replace('ពុទ្ធសករាជ', 'ព.ស.');
    } catch (_) { }
    try {
      const sol = this.formatKhmerDocSolarDate(signDateVal, 'ស្រីស្នំ');
      if (sol) solarLine = sol;
    } catch (_) { }
    const showDate = f.showDate !== false;
    const timestampStr = formatFooterTimestamp(meta.generatedAt);

    const wb = new ExcelJS.Workbook();
    wb.creator = 'SMS-V.01';

    const FONT_MUOL = 'Khmer OS Muol Light';
    const FONT_SIEMREAP = 'Khmer OS Siemreap';
    const BLACK = { argb: 'FF0F172A' };
    const NAVY = { argb: 'FF1E3A8A' };
    const ROYAL = { argb: 'FF1D4ED8' };
    const RED = { argb: 'FFDC2626' };
    const DARK_RED = { argb: 'FFBE123C' };
    const BLUE = { argb: 'FF1D4ED8' };
    const BORDER_SLATE = { argb: 'FF94A3B8' };
    const THIN_BORDER = {
      top: { style: 'thin', color: BORDER_SLATE },
      left: { style: 'thin', color: BORDER_SLATE },
      bottom: { style: 'thin', color: BORDER_SLATE },
      right: { style: 'thin', color: BORDER_SLATE }
    };

    const dividerUri = typeof this.getKhmerHeaderDivider === 'function' ? this.getKhmerHeaderDivider() : '';
    let dividerImgId = null;
    try {
      if (dividerUri && dividerUri.startsWith('data:image/')) {
        dividerImgId = wb.addImage({ base64: dividerUri, extension: dividerUri.includes('png') ? 'png' : 'jpeg' });
      }
    } catch (_) { }

    const usedSheetNames = new Set();
    const safeClassSheetName = (clsLabel) => {
      let base = String(`ផែនការថ្នាក់_${clsLabel}`).replace(/[\\\/\*?:[\]]/g, '').trim() || 'ផែនការថ្នាក់រៀន';
      if (base.length > 28) base = base.slice(0, 28);
      let name = base;
      let idx = 2;
      while (usedSheetNames.has(name)) {
        name = `${base.slice(0, 25)}_${idx++}`;
      }
      usedSheetNames.add(name);
      return name;
    };

    plans.forEach(cPlan => {
      const ws = wb.addWorksheet(safeClassSheetName(cPlan.className), {
        views: [{ showGridLines: true }],
        pageSetup: {
          paperSize: 9,
          orientation: 'portrait',
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 0,
          margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.45, header: 0.15, footer: 0.2 }
        },
        headerFooter: {
          oddFooter: `&Lកាលបរិច្ឆេទ៖ ${timestampStr}&Cទំព័រទី &P&Rទម្រង់៖សម្រាប់គ្រូទទួលបន្ទុកថ្នាក់`
        }
      });

      const TOTAL_COLS = 34;
      ws.columns = [
        { width: 5.2 }, // Col 1: និទ្ទេស
        { width: 4.4 }, // Col 2: ដើមឆ្នាំ
        ...Array(32).fill(0).map((_, i) => {
          const mod = i % 8;
          if (mod === 6) return { width: 3.6 }; // ចំនួនសិស្ស
          if (mod === 7) return { width: 4.2 }; // ភាគរយចុងឆ្នាំ
          return { width: 3.1 }; // គ្រោង / ជាក់ស្ដែង
        })
      ];

      const styleRange = (r1, c1, r2, c2, opts = {}) => {
        for (let r = r1; r <= r2; r++) {
          for (let c = c1; c <= c2; c++) {
            const cell = ws.getCell(r, c);
            if (opts.font) cell.font = opts.font;
            if (opts.alignment) cell.alignment = opts.alignment;
            if (opts.fill) cell.fill = opts.fill;
            if (opts.border) cell.border = opts.border;
          }
        }
      };

      // Header Rows 1–5: Centered Kingdom/Motto (largest Kingdom) + Left Department & School Lines
      ws.mergeCells(1, 1, 1, TOTAL_COLS);
      ws.getCell(1, 1).value = 'ព្រះរាជាណាចក្រកម្ពុជា';
      styleRange(1, 1, 1, TOTAL_COLS, { font: { name: FONT_MUOL, size: 13, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(1).height = 25;

      ws.mergeCells(2, 1, 2, TOTAL_COLS);
      ws.getCell(2, 1).value = 'ជាតិ សាសនា ព្រះមហាក្សត្រ';
      styleRange(2, 1, 2, TOTAL_COLS, { font: { name: FONT_MUOL, size: 10.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(2).height = 20;

      if (dividerImgId !== null) {
        ws.addImage(dividerImgId, { tl: { col: 14.3, row: 2.1 }, ext: { width: 140, height: 12 } });
      }
      ws.getRow(3).height = 15;

      ws.mergeCells(4, 1, 4, 20);
      ws.getCell(4, 1).value = 'មន្ទីរអប់រំយុវជន និងកីឡា ខេត្តសៀមរាប';
      styleRange(4, 1, 4, 20, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'left', vertical: 'middle' } });
      ws.getRow(4).height = 17;

      ws.mergeCells(5, 1, 5, 18);
      ws.getCell(5, 1).value = 'វិទ្យាល័យ ២៨ មករា';
      styleRange(5, 1, 5, 18, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'left', vertical: 'middle' } });
      ws.getRow(5).height = 17;

      // Title Rows 6–7
      ws.mergeCells(6, 1, 6, TOTAL_COLS);
      ws.getCell(6, 1).value = data.title;
      styleRange(6, 1, 6, TOTAL_COLS, { font: { name: FONT_MUOL, size: 11.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(6).height = 22;

      ws.mergeCells(7, 1, 7, TOTAL_COLS);
      ws.getCell(7, 1).value = `ឆ្នាំសិក្សា ${meta.academicYearKh || '២០២៦-២០២៧'}`;
      styleRange(7, 1, 7, TOTAL_COLS, { font: { name: FONT_MUOL, size: 10, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(7).height = 19;

      // Homeroom Teacher Info Row (Row 8)
      const hrG = formatTeacherGenderInfo(cPlan.homeroomTeacherGender);
      ws.mergeCells(8, 1, 8, 9);
      ws.getCell(8, 1).value = `ឈ្មោះគ្រូបន្ទុកថ្នាក់៖   ${cPlan.homeroomTeacherName || '........................'}`;
      styleRange(8, 1, 8, 9, { font: { name: FONT_SIEMREAP, size: 9, bold: true, color: NAVY }, alignment: { horizontal: 'left', vertical: 'middle' }, border: THIN_BORDER });

      ws.mergeCells(8, 10, 8, 13);
      ws.getCell(8, 10).value = `ភេទ៖ ${hrG.label}`;
      styleRange(8, 10, 8, 13, { font: { name: FONT_SIEMREAP, size: 9, bold: true, color: hrG.isFemale ? DARK_RED : (hrG.isMale ? ROYAL : BLACK) }, alignment: { horizontal: 'center', vertical: 'middle' }, border: THIN_BORDER });

      ws.mergeCells(8, 14, 8, 19);
      ws.getCell(8, 14).value = `លេខទូរស័ព្ទ៖  ${cPlan.homeroomTeacherPhone || '—'}`;
      styleRange(8, 14, 8, 19, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'left', vertical: 'middle' }, border: THIN_BORDER });

      ws.mergeCells(8, 20, 8, 24);
      ws.getCell(8, 20).value = `ថ្នាក់ទី   ${cPlan.className}`;
      styleRange(8, 20, 8, 24, { font: { name: FONT_SIEMREAP, size: 9, bold: true, color: ROYAL }, alignment: { horizontal: 'center', vertical: 'middle' }, border: THIN_BORDER });

      ws.mergeCells(8, 25, 8, TOTAL_COLS);
      ws.getCell(8, 25).value = `សិស្សសរុប  ${cPlan.totalStudents} នាក់  (ស្រី ${cPlan.femaleStudents} នាក់)`;
      styleRange(8, 25, 8, TOTAL_COLS, { font: { name: FONT_SIEMREAP, size: 9, bold: true, color: NAVY }, alignment: { horizontal: 'right', vertical: 'middle' }, border: THIN_BORDER });
      ws.getRow(8).height = 24;

      // Top Summary Table (Rows 9–19)
      const yrs = cPlan.displayYears || meta.displayYears || [4, 5, 6];
      const activeYr = Number(meta.targetYear) || yrs[0];
      const sumHeadR1 = 9;
      const sumHeadR2 = 10;

      ws.mergeCells(sumHeadR1, 1, sumHeadR2, 2);
      ws.getCell(sumHeadR1, 1).value = 'និទ្ទេស';
      styleRange(sumHeadR1, 1, sumHeadR2, 2, {
        font: { name: FONT_SIEMREAP, size: 9, bold: true, color: NAVY },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: THIN_BORDER
      });

      let curCol = 3;
      const yrColRanges = [];
      yrs.forEach(y => {
        const cStart = curCol;
        const isAct = y === activeYr;
        ws.mergeCells(sumHeadR1, cStart, sumHeadR1, cStart + 3);
        ws.getCell(sumHeadR1, cStart).value = isAct ? `${GEIP_TARGET_YEARS[y].label} ★ កំពុងអនុវត្ត` : GEIP_TARGET_YEARS[y].label;
        ws.mergeCells(sumHeadR2, cStart, sumHeadR2, cStart + 1);
        ws.getCell(sumHeadR2, cStart).value = 'ចំនួន';
        ws.mergeCells(sumHeadR2, cStart + 2, sumHeadR2, cStart + 3);
        ws.getCell(sumHeadR2, cStart + 2).value = 'ភាគរយ';
        styleRange(sumHeadR1, cStart, sumHeadR1, cStart + 3, {
          font: { name: FONT_SIEMREAP, size: 9, bold: true, color: isAct ? NAVY : BLACK },
          alignment: { horizontal: 'center', vertical: 'middle' },
          border: THIN_BORDER
        });
        styleRange(sumHeadR2, cStart, sumHeadR2, cStart + 3, {
          font: { name: FONT_SIEMREAP, size: 8.6, bold: true, color: isAct ? NAVY : BLACK },
          alignment: { horizontal: 'center', vertical: 'middle' },
          border: THIN_BORDER
        });
        yrColRanges.push({ y, isAct, cCnt: cStart, cPct: cStart + 2 });
        curCol += 4;
      });

      const noteStartCol = curCol;
      ws.mergeCells(sumHeadR1, noteStartCol, sumHeadR2, TOTAL_COLS);
      ws.getCell(sumHeadR1, noteStartCol).value = 'កំណត់សម្គាល់';
      styleRange(sumHeadR1, noteStartCol, sumHeadR2, TOTAL_COLS, {
        font: { name: FONT_SIEMREAP, size: 9, bold: true, color: NAVY },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: THIN_BORDER
      });
      ws.getRow(sumHeadR1).height = 24;
      ws.getRow(sumHeadR2).height = 21;

      let curRow = 11;
      MENTION_ROWS.forEach((mKey, rIdx) => {
        const metaRow = MENTION_ROW_STYLE_MAP[mKey] || MENTION_ROW_STYLE_MAP.A;
        const isSummaryRow = (mKey === 'ABC' || mKey === 'DEF' || mKey === 'សរុប');
        const rowFontColor = isSummaryRow ? { argb: metaRow.fontHex } : BLACK;

        ws.mergeCells(curRow, 1, curRow, 2);
        ws.getCell(curRow, 1).value = mKey;

        yrColRanges.forEach((yrInfo, yIdx) => {
          const yrObj = (cPlan.summaryByYear || [])[yIdx];
          ws.mergeCells(curRow, yrInfo.cCnt, curRow, yrInfo.cCnt + 1);
          ws.getCell(curRow, yrInfo.cCnt).value = yrObj ? yrObj.counts[mKey] : '';
          ws.mergeCells(curRow, yrInfo.cPct, curRow, yrInfo.cPct + 1);
          ws.getCell(curRow, yrInfo.cPct).value = yrObj ? `${yrObj.pcts[mKey]}%` : '';
        });

        ws.mergeCells(curRow, noteStartCol, curRow, TOTAL_COLS);
        if (rIdx === 0 && cPlan.noteText) {
          ws.getCell(curRow, noteStartCol).value = cPlan.noteText;
        }

        styleRange(curRow, 1, curRow, TOTAL_COLS, {
          font: { name: FONT_SIEMREAP, size: 9, bold: isSummaryRow, color: rowFontColor },
          alignment: { horizontal: 'center', vertical: 'middle' },
          border: THIN_BORDER
        });
        ws.getCell(curRow, 1).font = { name: FONT_SIEMREAP, size: 9, bold: true, color: { argb: metaRow.fontHex } };

        yrColRanges.forEach((yrInfo) => {
          if (yrInfo.isAct) {
            styleRange(curRow, yrInfo.cCnt, curRow, yrInfo.cPct + 1, {
              font: { name: FONT_SIEMREAP, size: 9, bold: true, color: isSummaryRow ? rowFontColor : NAVY }
            });
          }
        });

        if (rIdx === 0 && cPlan.noteText) {
          ws.getCell(curRow, noteStartCol).alignment = { horizontal: 'left', vertical: 'middle' };
        }
        ws.getRow(curRow).height = 20.5;
        curRow++;
      });

      // Compact Color Legend Row
      ws.mergeCells(curRow, 1, curRow, TOTAL_COLS);
      ws.getCell(curRow, 1).value = 'សម្គាល់ពណ៌៖   ● គ្រោងប្រចាំខែ (ពណ៌ខៀវ • អក្សរធម្មតា)   ● ដើមឆ្នាំ / ជាក់ស្ដែង (ពណ៌ក្រហម • អក្សរធម្មតា)   ● ចំនួនសិស្ស & ភាគរយចុងឆ្នាំ (ពណ៌តាមនិទ្ទេស A–F)';
      styleRange(curRow, 1, curRow, TOTAL_COLS, {
        font: { name: FONT_SIEMREAP, size: 8, bold: false, color: NAVY },
        alignment: { horizontal: 'left', vertical: 'middle' }
      });
      ws.getRow(curRow).height = 19;
      curRow++;

      const writeGridHeader = () => {
        const rQ = curRow;
        const r1 = curRow + 1;
        const r2 = curRow + 2;
        ws.mergeCells(rQ, 1, r2, 1);
        ws.getCell(rQ, 1).value = 'និទ្ទេស';
        ws.mergeCells(rQ, 2, r2, 2);
        ws.getCell(rQ, 2).value = 'ដើមឆ្នាំ';

        styleRange(rQ, 1, r2, 1, {
          font: { name: FONT_SIEMREAP, size: 8.4, bold: true, color: BLACK },
          alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
          border: THIN_BORDER
        });
        styleRange(rQ, 2, r2, 2, {
          font: { name: FONT_SIEMREAP, size: 8.4, bold: true, color: RED },
          alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
          border: THIN_BORDER
        });

        let c = 3;
        QUARTER_MONTHS.forEach((q) => {
          const qStartCol = c;
          ws.mergeCells(rQ, qStartCol, rQ, qStartCol + 7);
          ws.getCell(rQ, qStartCol).value = q.label;
          styleRange(rQ, qStartCol, rQ, qStartCol + 7, {
            font: { name: FONT_SIEMREAP, size: 8.4, bold: true, color: BLACK },
            alignment: { horizontal: 'center', vertical: 'middle' },
            border: THIN_BORDER
          });

          q.months.forEach(m => {
            ws.mergeCells(r1, c, r1, c + 1);
            ws.getCell(r1, c).value = `ចុងខែ\n${m.label}`;
            styleRange(r1, c, r1, c + 1, {
              font: { name: FONT_SIEMREAP, size: 7.8, bold: true, color: BLACK },
              alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
              border: THIN_BORDER
            });
            ws.getCell(r2, c).value = 'គ្រោង';
            styleRange(r2, c, r2, c, {
              font: { name: FONT_SIEMREAP, size: 7.6, bold: true, color: BLUE },
              alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
              border: THIN_BORDER
            });
            ws.getCell(r2, c + 1).value = 'ជាក់ស្ដែង';
            styleRange(r2, c + 1, r2, c + 1, {
              font: { name: FONT_SIEMREAP, size: 7.6, bold: true, color: RED },
              alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
              border: THIN_BORDER
            });
            c += 2;
          });

          ws.mergeCells(r1, c, r2, c);
          ws.getCell(r1, c).value = 'ចំនួនសិស្ស';
          ws.mergeCells(r1, c + 1, r2, c + 1);
          ws.getCell(r1, c + 1).value = 'ភាគរយចុងឆ្នាំ';
          styleRange(r1, c, r2, c + 1, {
            font: { name: FONT_SIEMREAP, size: 8, bold: true, color: BLACK },
            alignment: { horizontal: 'center', vertical: 'middle', textRotation: 90 },
            border: THIN_BORDER
          });
          c += 2;
        });

        ws.getRow(rQ).height = 22;
        ws.getRow(r1).height = 30;
        ws.getRow(r2).height = 52;
        curRow += 3;
      };

      const subjectBlocks = cPlan.subjectBlocks || [];
      const totalBlocks = subjectBlocks.length;
      subjectBlocks.forEach((cb, idx) => {
        const targetSuffix = cb.subjectTargetYear !== meta.targetYear
          ? ` (គោលដៅ${GEIP_TARGET_YEARS[cb.subjectTargetYear].label})`
          : '';

        // Bordered Subject Info Row (matches PDF bordered header bar)
        const subG = formatTeacherGenderInfo(cb.teacherGender);
        ws.mergeCells(curRow, 1, curRow, 7);
        ws.getCell(curRow, 1).value = `មុខវិជ្ជា៖   ${cb.subjectName}${targetSuffix}`;
        ws.mergeCells(curRow, 8, curRow, 15);
        ws.getCell(curRow, 8).value = `ឈ្មោះគ្រូបង្រៀន៖   ${cb.teacherName || '........................'}`;
        ws.mergeCells(curRow, 16, curRow, 19);
        ws.getCell(curRow, 16).value = `ភេទ៖ ${subG.label}`;
        ws.mergeCells(curRow, 20, curRow, 25);
        ws.getCell(curRow, 20).value = `លេខទូរស័ព្ទ៖  ${cb.teacherPhone || '—'}`;
        ws.mergeCells(curRow, 26, curRow, TOTAL_COLS);
        ws.getCell(curRow, 26).value = 'ហត្ថលេខា........................';

        styleRange(curRow, 1, curRow, TOTAL_COLS, {
          font: { name: FONT_SIEMREAP, size: 8.8, bold: false, color: BLACK },
          alignment: { horizontal: 'left', vertical: 'middle' },
          border: THIN_BORDER
        });
        ws.getCell(curRow, 1).font = { name: FONT_SIEMREAP, size: 8.8, bold: true, color: ROYAL };
        ws.getCell(curRow, 8).font = { name: FONT_SIEMREAP, size: 8.8, bold: true, color: NAVY };
        ws.getCell(curRow, 16).font = { name: FONT_SIEMREAP, size: 8.8, bold: true, color: subG.isFemale ? DARK_RED : (subG.isMale ? ROYAL : BLACK) };
        ws.getCell(curRow, 16).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getCell(curRow, 26).alignment = { horizontal: 'right', vertical: 'middle' };
        ws.getRow(curRow).height = 23;
        curRow++;

        writeGridHeader();

        MENTION_ROWS.forEach(mKey => {
          const metaRow = MENTION_ROW_STYLE_MAP[mKey] || MENTION_ROW_STYLE_MAP.A;
          const isSummaryRow = (mKey === 'ABC' || mKey === 'DEF' || mKey === 'សរុប');
          const rowFontColor = isSummaryRow ? { argb: metaRow.fontHex } : BLACK;
          const isTot = mKey === 'សរុប';
          const earlyVal = cb.early && cb.early.hasAnyScore
            ? cb.early.counts[mKey]
            : (isTot ? cb.totalStudents : '');

          ws.getCell(curRow, 1).value = mKey;
          ws.getCell(curRow, 2).value = earlyVal;

          let c = 3;
          const tCnt = cb.target.counts[mKey];
          const tPct = cb.target.pcts[mKey];
          const plannedCols = [];
          const actualCols = [];
          const targetCols = [];
          QUARTER_MONTHS.forEach(q => {
            q.months.forEach(m => {
              const pObj = (meta.showPlannedMonthly !== false && cb.monthlyPlanned) ? cb.monthlyPlanned[m.key] : null;
              const planVal = (pObj && pObj[mKey] !== undefined && pObj[mKey] !== null) ? pObj[mKey] : '';
              const mRes = cb.monthlyActuals && cb.monthlyActuals[m.key];
              const actVal = (mRes && mRes.hasAnyScore) ? mRes.counts[mKey] : '';
              ws.getCell(curRow, c).value = planVal;
              if (planVal !== '') plannedCols.push(c);
              ws.getCell(curRow, c + 1).value = actVal;
              if (actVal !== '') actualCols.push(c + 1);
              c += 2;
            });
            ws.getCell(curRow, c).value = tCnt;
            ws.getCell(curRow, c + 1).value = `${tPct}%`;
            targetCols.push(c, c + 1);
            c += 2;
          });

          styleRange(curRow, 1, curRow, TOTAL_COLS, {
            font: { name: FONT_SIEMREAP, size: 8.8, bold: isSummaryRow, color: rowFontColor },
            alignment: { horizontal: 'center', vertical: 'middle' },
            border: THIN_BORDER
          });
          ws.getCell(curRow, 1).font = { name: FONT_SIEMREAP, size: 8.8, bold: true, color: { argb: metaRow.fontHex } };
          ws.getCell(curRow, 2).font = { name: FONT_SIEMREAP, size: 8.8, bold: isSummaryRow, color: RED };

          plannedCols.forEach(pc => {
            ws.getCell(curRow, pc).font = { name: FONT_SIEMREAP, size: 8.8, bold: isSummaryRow, color: BLUE };
          });
          actualCols.forEach(ac => {
            ws.getCell(curRow, ac).font = { name: FONT_SIEMREAP, size: 8.8, bold: isSummaryRow, color: RED };
          });
          targetCols.forEach(tc => {
            ws.getCell(curRow, tc).font = {
              name: FONT_SIEMREAP,
              size: 8.6,
              bold: true,
              color: { argb: metaRow.fontHex }
            };
          });
          ws.getRow(curRow).height = 20.5;
          curRow++;
        });

        curRow++; // spacer row between subjects

        // Match HTML pagination: 2 subjects => 1 + 1+sig; 3+ subjects => 2 on Page 1, then 3 per page
        const shouldBreakAfterTwoTotal = (totalBlocks === 2 && idx === 0);
        const shouldBreakAfterPage1 = (totalBlocks >= 3 && idx === 1);
        const shouldBreakAfterMiddlePage = (totalBlocks >= 3 && idx > 1 && (idx - 1) % 3 === 0 && idx < totalBlocks - 1);
        if (shouldBreakAfterTwoTotal || shouldBreakAfterPage1 || shouldBreakAfterMiddlePage) {
          try { ws.getRow(curRow - 1).addPageBreak(); } catch (_) { }
        }
      });

      // Signature Section
      if (showDate) {
        ws.mergeCells(curRow, 18, curRow, TOTAL_COLS);
        ws.getCell(curRow, 18).value = lunarLine;
        styleRange(curRow, 18, curRow, TOTAL_COLS, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
        ws.getRow(curRow).height = 18;
        curRow++;

        ws.mergeCells(curRow, 18, curRow, TOTAL_COLS);
        ws.getCell(curRow, 18).value = solarLine;
        styleRange(curRow, 18, curRow, TOTAL_COLS, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
        ws.getRow(curRow).height = 18;
        curRow++;
      }

      ws.mergeCells(curRow, 18, curRow, TOTAL_COLS);
      ws.getCell(curRow, 18).value = 'ហត្ថលេខានិងឈ្មោះគ្រូបន្ទុកថ្នាក់';
      styleRange(curRow, 18, curRow, TOTAL_COLS, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 18;
      curRow++;

      ws.mergeCells(curRow, 1, curRow, 14);
      ws.getCell(curRow, 1).value = 'បានឃើញ និងពិនិត្យត្រឹមត្រូវ';
      styleRange(curRow, 1, curRow, 14, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 18;
      curRow++;

      ws.mergeCells(curRow, 1, curRow, 14);
      ws.getCell(curRow, 1).value = 'នាយករងបច្ចេកទេស';
      styleRange(curRow, 1, curRow, 14, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 19;
      curRow++;

      ws.mergeCells(curRow, 18, curRow, TOTAL_COLS);
      ws.getCell(curRow, 18).value = cPlan.homeroomTeacherName || '';
      styleRange(curRow, 18, curRow, TOTAL_COLS, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 20;
      curRow += 2;

      ws.mergeCells(curRow, 8, curRow, 27);
      ws.getCell(curRow, 8).value = 'បានឃើញ និង ឯកភាព';
      styleRange(curRow, 8, curRow, 27, { font: { name: FONT_SIEMREAP, size: 9, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 18;
      curRow++;

      ws.mergeCells(curRow, 8, curRow, 27);
      ws.getCell(curRow, 8).value = 'គណៈកម្មការគ្រប់គ្រងសាលារៀន';
      styleRange(curRow, 8, curRow, 27, { font: { name: FONT_MUOL, size: 9.5, color: BLACK }, alignment: { horizontal: 'center', vertical: 'middle' } });
      ws.getRow(curRow).height = 20;
    });

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const yrTag = String(meta.academicYear || '2026-2027').replace(/\s+/g, '');
    const fileScopeTag = plans.length > 1
      ? `${String(meta.scopeGradeLabel || 'គ្រប់ថ្នាក់').replace(/\s+/g, '')}_${plans.length}ថ្នាក់`
      : `ថ្នាក់${plans[0].className}`;
    a.href = url;
    a.download = `ផែនការថ្នាក់រៀន_${fileScopeTag}_ឆ្នាំទី${meta.targetYear || 4}_${yrTag}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    const toastLabel = plans.length > 1
      ? `${meta.scopeGradeLabel || 'គ្រប់ថ្នាក់'} • ${plans.length} ថ្នាក់`
      : `ថ្នាក់ ${plans[0].className}`;
    this.showToast(`បាននាំចេញផែនការថ្នាក់រៀន (${toastLabel}) ជា Excel ជោគជ័យ!`, 'success');
  };

})(ScoreManagementApp.prototype);
