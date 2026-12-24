/* ==========================================================================
   SMS Mobile App — Teacher Teaching Plan & Homeroom Class Plan Module
   របាយការណ៍ផែនការគ្រូមុខវិជ្ជា និង ផែនការគ្រូបន្ទុកថ្នាក់ (គ.ក.អ.ច / GEIP)
   - Mobile-first card & quarter-tab design (easy to view & edit on phones)
   - Supports Blank Template (ទម្រង់ទទេ) & Auto-Outline (ទម្រង់គ្រោងស្វ័យប្រវត្តិ)
   - Role-based visibility:
       * Subject Teacher only -> sees ONLY ផែនការគ្រូមុខវិជ្ជា
       * Homeroom + Subject Teacher -> sees BOTH ផែនការគ្រូមុខវិជ្ជា & ផែនការបន្ទុកថ្នាក់
       * Admin -> sees BOTH for any teacher or class
   - Syncs with localStorage, Supabase Cloud (sms_app_state: teacher_teaching_plans_meta),
     and Local Server (/api/teacher-plans) so Desktop & Mobile stay 100% synced.
   ========================================================================== */

(function (global) {
  'use strict';

  const GEIP_TARGET_YEARS = {
    1: { year: 1, label: 'ឆ្នាំទី១', academic: '២០២២-២០២៣', A: 2,  B: 5,  C: 10, D: 10, E: 23, F: 50, ABC: 17, DEF: 83 },
    2: { year: 2, label: 'ឆ្នាំទី២', academic: '២០២៣-២០២៤', A: 4,  B: 6,  C: 14, D: 20, E: 26, F: 30, ABC: 24, DEF: 76 },
    3: { year: 3, label: 'ឆ្នាំទី៣', academic: '២០២៤-២០២៥', A: 8,  B: 15, C: 17, D: 30, E: 20, F: 10, ABC: 40, DEF: 60 },
    4: { year: 4, label: 'ឆ្នាំទី៤', academic: '២០២៥-២០២៦', A: 12, B: 20, C: 20, D: 38, E: 10, F: 0,  ABC: 52, DEF: 48 },
    5: { year: 5, label: 'ឆ្នាំទី៥', academic: '២០២៦-២០២៧', A: 16, B: 25, C: 25, D: 29, E: 5,  F: 0,  ABC: 66, DEF: 34 },
    6: { year: 6, label: 'ឆ្នាំទី៦', academic: '២០២៧-២០២៨', A: 20, B: 30, C: 30, D: 20, E: 0,  F: 0,  ABC: 80, DEF: 20 }
  };
  const MAX_DEFINED_TARGET_YEAR = 6;

  const QUARTER_MONTHS = [
    {
      quarter: 1,
      label: 'ត្រីមាស ១',
      fullLabel: 'ត្រីមាសទី១ (ធ្នូ–កុម្ភៈ)',
      months: [
        { key: 'dec', label: 'ធ្នូ', periodKeys: ['m12', 'dec'], weight: 1.0 },
        { key: 'jan', label: 'មករា', periodKeys: ['m01', 'jan'], weight: 1.0 },
        { key: 'feb', label: 'កុម្ភៈ', periodKeys: ['m02', 'feb'], weight: 1.0 }
      ]
    },
    {
      quarter: 2,
      label: 'ត្រីមាស ២',
      fullLabel: 'ត្រីមាសទី២ (មីនា–ឧសភា)',
      months: [
        { key: 'mar', label: 'មីនា', periodKeys: ['m03', 'mar'], weight: 1.05 },
        { key: 'apr', label: 'មេសា', periodKeys: ['m04', 'apr'], weight: 0.55 },
        { key: 'may', label: 'ឧសភា', periodKeys: ['m05', 'may'], weight: 1.05 }
      ]
    },
    {
      quarter: 3,
      label: 'ត្រីមាស ៣',
      fullLabel: 'ត្រីមាសទី៣ (មិថុនា–សីហា)',
      months: [
        { key: 'jun', label: 'មិថុនា', periodKeys: ['m06', 'jun'], weight: 1.05 },
        { key: 'jul', label: 'កក្កដា', periodKeys: ['m07', 'jul'], weight: 1.1 },
        { key: 'aug', label: 'សីហា', periodKeys: ['m08', 'aug'], weight: 1.2 }
      ]
    },
    {
      quarter: 4,
      label: 'ត្រីមាស ៤',
      fullLabel: 'ត្រីមាសទី៤ (កញ្ញា–វិច្ឆិកា)',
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

  const CORE_SUBJECT_ORDER = [
    'kh', 'math', 'phy', 'chem', 'bio', 'his', 'geo_env', 'geo', 'moral', 'eng'
  ];
  const CORE_SUBJECT_SET = new Set(CORE_SUBJECT_ORDER);

  const SUBJECT_FALLBACK_NAMES = {
    kh: 'ភាសាខ្មែរ',
    math: 'គណិតវិទ្យា',
    phy: 'រូបវិទ្យា',
    chem: 'គីមីវិទ្យា',
    bio: 'ជីវវិទ្យា',
    his: 'ប្រវត្តិវិទ្យា',
    hist: 'ប្រវត្តិវិទ្យា',
    geo: 'ភូមិវិទ្យា',
    geo_env: 'ផែនដីវិទ្យា',
    earth: 'ផែនដីវិទ្យា',
    moral: 'សីល-ពលរដ្ឋ',
    civics: 'សីល-ពលរដ្ឋ',
    eng: 'ភាសាបរទេស',
    ict: 'ព័ត៌មានវិទ្យា',
    home_ec: 'គេហវិជ្ជា',
    sport: 'អប់រំកាយ',
    life_skills: 'បំណិនជីវិត',
    economics: 'សេដ្ឋកិច្ច',
    art: 'សិល្បៈ',
    agriculture: 'កសិកម្ម',
    health_edu: 'អប់រំសុខភាព',
    library: 'បណ្ណាល័យ'
  };

  const AI_STRATEGIES = [
    { id: 'smart_balanced', label: '⚖️ កើនសមាមាត្រ (Balanced)' },
    { id: 'early_boost', label: '🚀 ជំរុញដើមឆ្នាំ (Fast Start)' },
    { id: 's_curve', label: '📈 កោងអក្សរ S (S-Curve)' },
    { id: 'adaptive', label: '🎯 សម្របតាមជាក់ស្ដែង (Adaptive)' }
  ];

  const AI_HORIZONS = [
    { id: '12_months', label: '១២ ខែ (ធ្នូ–វិច្ឆិកា)', activeCount: 12, fullTrajectoryLen: 12 },
    { id: '9_months', label: '៩ ខែសិក្សា (ធ្នូ–សីហា)', activeCount: 9, fullTrajectoryLen: 9 },
    { id: 'q1', label: 'ត្រីមាសទី១ (ធ្នូ–កុម្ភៈ)', activeCount: 3, fullTrajectoryLen: 9 },
    { id: 'q1_q2', label: 'ត្រីមាស ១–២ (ធ្នូ–ឧសភា)', activeCount: 6, fullTrajectoryLen: 9 }
  ];

  const LS_PLANS_CACHE_KEY = 'sms_mobile_teacher_plans_v1';
  const LS_TARGET_YEAR_KEY = 'sms_teacher_plan_target_year';
  const LS_AI_STRATEGY_KEY = 'sms_teacher_plan_ai_strategy';
  const LS_AI_HORIZON_KEY = 'sms_teacher_plan_ai_horizon';

  // -------------------------------------------------------------------------
  // Exact GEIP Apportionment & Optimal-Transport Math (100% Parity w/ Desktop)
  // -------------------------------------------------------------------------
  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function apportionGroupCounts(groupTotal, keys, weightMap, tieOrder) {
    const out = {};
    keys.forEach(k => { out[k] = 0; });
    const total = Math.max(0, Math.round(Number(groupTotal) || 0));
    if (total <= 0) return out;

    const eligible = keys.filter(k => (Number(weightMap && weightMap[k]) || 0) > 0);
    if (!eligible.length) {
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

  function reconcileMentionCounts(rawCounts, totalStudents, referenceCounts) {
    const N = Math.max(0, Math.round(Number(totalStudents) || 0));
    if (N <= 0) return buildNormalizedMentionCounts({});
    const c = buildNormalizedMentionCounts(rawCounts || {});
    const sum = c['សរុប'];
    if (sum === N) return c;

    if (sum === 0) {
      if (referenceCounts && (Number(referenceCounts['សរុប']) || 0) > 0) {
        return buildNormalizedMentionCounts(apportionGroupCounts(N, GRADE_KEYS, referenceCounts, ['C', 'D', 'B', 'E', 'A', 'F']));
      }
      return buildNormalizedMentionCounts(apportionGroupCounts(N, GRADE_KEYS, { A: 1, B: 1, C: 1, D: 1, E: 1, F: 1 }, ['C', 'D', 'B', 'E', 'A', 'F']));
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
          const gap = step > 0 ? (ref[k] - c[k]) : (c[k] - ref[k]);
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

    return buildNormalizedMentionCounts(apportionGroupCounts(N, GRADE_KEYS, c, ['C', 'D', 'B', 'E', 'A', 'F']));
  }

  function countsToSurvival(c) {
    const sA = c.A;
    const sB = sA + c.B;
    const sC = sB + c.C;
    const sD = sC + c.D;
    const sE = sD + c.E;
    const sF = sE + c.F;
    return [sA, sB, sC, sD, sE, sF];
  }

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

  function computeTeacherPlanTargets(totalStudents, targetYear) {
    const y = Math.min(MAX_DEFINED_TARGET_YEAR, Math.max(1, parseInt(targetYear, 10) || 4));
    const spec = GEIP_TARGET_YEARS[y] || GEIP_TARGET_YEARS[4];
    const N = Math.max(0, Math.round(Number(totalStudents) || 0));
    const abcTarget = Math.max(0, Math.min(N, Math.round((N * spec.ABC) / 100)));
    const defTarget = Math.max(0, N - abcTarget);
    const abcCounts = apportionGroupCounts(abcTarget, ['A', 'B', 'C'], spec, ['C', 'B', 'A']);
    const defCounts = apportionGroupCounts(defTarget, ['D', 'E', 'F'], spec, ['D', 'E', 'F']);
    const counts = buildNormalizedMentionCounts({
      A: abcCounts.A, B: abcCounts.B, C: abcCounts.C,
      D: defCounts.D, E: defCounts.E, F: defCounts.F
    });
    return {
      year: y,
      spec,
      counts,
      pcts: { A: spec.A, B: spec.B, C: spec.C, D: spec.D, E: spec.E, F: spec.F, ABC: spec.ABC, DEF: spec.DEF, 'សរុប': 100 }
    };
  }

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
    if (eAbc >= tAbc || readinessRatio >= 0.65 || abcGapPct <= 18) rawLead = 3;
    else if (readinessRatio >= 0.35 || abcGapPct <= 35) rawLead = 2;
    else if (readinessRatio >= 0.15) rawLead = 1;
    return { leadMonths: Math.min(maxLead, rawLead), readinessRatio, abcGapPct };
  }

  function computeSmartClassMonthlyPlan(cb, { strategy = 'smart_balanced', horizon = '12_months', existingMonths = null } = {}) {
    const N = Math.max(0, Math.round(Number(cb && cb.totalStudents) || 0));
    const hzSpec = AI_HORIZONS.find(h => h.id === horizon) || AI_HORIZONS[0];
    const activeCount = hzSpec.activeCount;
    const L = hzSpec.fullTrajectoryLen;

    if (N <= 0) {
      const zeroMonths = {};
      for (let i = 0; i < activeCount; i++) {
        zeroMonths[ALL_MONTHS_ORDERED[i].key] = buildNormalizedMentionCounts({});
      }
      return { months: zeroMonths, leadMonths: 0, aiSummary: 'មិនទាន់មានសិស្សក្នុងថ្នាក់' };
    }

    const hasActualEarly = Boolean(cb && cb.early && cb.early.hasAnyScore && cb.early.counts);
    let baseCounts;
    if (hasActualEarly) {
      baseCounts = reconcileMentionCounts(cb.early.counts, N, cb.target && cb.target.counts);
    } else {
      const prevYear = Math.max(1, (Number(cb.classTargetYear) || 4) - 1);
      if ((Number(cb.classTargetYear) || 4) <= 1) {
        baseCounts = buildNormalizedMentionCounts(
          apportionGroupCounts(N, GRADE_KEYS, { A: 1, B: 3, C: 6, D: 10, E: 20, F: 60 }, ['F', 'E', 'D', 'C', 'B', 'A'])
        );
      } else {
        baseCounts = computeTeacherPlanTargets(N, prevYear).counts;
      }
    }

    const rawTargetCounts = (cb.target && cb.target.counts)
      ? reconcileMentionCounts(cb.target.counts, N)
      : computeTeacherPlanTargets(N, cb.classTargetYear || 4).counts;

    const sBase = countsToSurvival(baseCounts);
    const sTargetRaw = countsToSurvival(rawTargetCounts);
    const sTarget = sBase.map((v, i) => (i === 5 ? N : Math.max(v, sTargetRaw[i])));
    const effTargetCounts = survivalToCounts(sTarget, N);

    const leadInfo = computeEarlyTargetLeadMonths({
      hasActualEarly,
      earlyAbc: baseCounts.ABC,
      targetAbc: effTargetCounts.ABC,
      totalStudents: N,
      trajectoryLen: L
    });
    const leadMonths = leadInfo.leadMonths;
    const targetReachIdx = Math.max(0, (L - 1) - leadMonths);

    const shapeProgress = (u, strat) => {
      const clamped = Math.max(0, Math.min(1, u));
      if (clamped <= 0) return 0;
      if (clamped >= 1) return 1;
      if (strat === 'early_boost') return 1 - Math.pow(1 - clamped, 1.45);
      if (strat === 's_curve') {
        const a = Math.pow(clamped, 1.6);
        const b = Math.pow(1 - clamped, 1.6);
        return a / (a + b);
      }
      return clamped;
    };

    const weights = ALL_MONTHS_ORDERED.slice(0, L).map(m => Number(m.weight) || 1);
    const reachTotalWeight = weights.slice(0, targetReachIdx + 1).reduce((acc, w) => acc + w, 0) || (targetReachIdx + 1);

    let anchorIdx = -1;
    let anchorSurv = null;
    if (strategy === 'adaptive' && cb.monthlyActuals) {
      for (let i = 0; i < Math.min(activeCount, L) - 1; i++) {
        const mk = ALL_MONTHS_ORDERED[i].key;
        const mRes = cb.monthlyActuals[mk];
        if (mRes && mRes.hasAnyScore && mRes.counts) {
          anchorIdx = i;
          anchorSurv = countsToSurvival(reconcileMentionCounts(mRes.counts, N, effTargetCounts));
        }
      }
    }

    const monthsOut = {};
    let cumW = 0;
    for (let i = 0; i < activeCount; i++) {
      const mk = ALL_MONTHS_ORDERED[i].key;
      if (i <= targetReachIdx) cumW += weights[i] || 1;
      const u = i >= targetReachIdx ? 1 : Math.min(1, cumW / reachTotalWeight);

      if (anchorIdx >= 0 && i <= anchorIdx && existingMonths && existingMonths[mk]) {
        monthsOut[mk] = reconcileMentionCounts(existingMonths[mk], N, effTargetCounts);
        continue;
      }

      if (anchorIdx >= 0 && i > anchorIdx && anchorSurv) {
        const adaptEndIdx = anchorIdx < targetReachIdx ? targetReachIdx : (L - 1);
        const sTargetAfterAnchor = anchorSurv.map((v, k) => (k === 5 ? N : Math.max(v, sTarget[k])));
        let uRem = 1;
        if (i < adaptEndIdx) {
          const remTotalW = weights.slice(anchorIdx + 1, adaptEndIdx + 1).reduce((acc, w) => acc + w, 0) || (adaptEndIdx - anchorIdx);
          const remCumW = weights.slice(anchorIdx + 1, i + 1).reduce((acc, w) => acc + w, 0);
          uRem = remTotalW > 0 ? Math.min(1, remCumW / remTotalW) : 1;
        }
        const sInterp = anchorSurv.map((v, k) => (k === 5 ? N : Math.round(v + uRem * (sTargetAfterAnchor[k] - v))));
        monthsOut[mk] = survivalToCounts(sInterp, N);
      } else if (i >= targetReachIdx) {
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
      ? ` • សម្រេចមុន ${leadMonths} ខែ (ខែ${reachMonthObj.label})`
      : ` • សម្រេចខែ${reachMonthObj.label}`;
    return {
      months: monthsOut,
      leadMonths,
      targetReachMonthLabel: reachMonthObj.label,
      aiSummary: `ABC: ${baseCounts.ABC} (${basePct}%) → ${endC.ABC} (${endPct}%) • F: ${baseCounts.F} → ${endC.F}${leadNote}`
    };
  }

  function getMentionFromScore(scoreVal, maxScore) {
    if (scoreVal === '' || scoreVal === null || scoreVal === undefined) return null;
    const num = Number(scoreVal);
    if (!Number.isFinite(num)) return null;
    const max = Number(maxScore) > 0 ? Number(maxScore) : 50;
    const pct = (num / max) * 100;
    if (pct >= 90 - 1e-9) return 'A';
    if (pct >= 80 - 1e-9) return 'B';
    if (pct >= 70 - 1e-9) return 'C';
    if (pct >= 60 - 1e-9) return 'D';
    if (pct >= 50 - 1e-9) return 'E';
    return 'F';
  }

  function getDisplayYears(startYear) {
    const selected = Math.min(MAX_DEFINED_TARGET_YEAR, Math.max(1, parseInt(startYear, 10) || 4));
    const windowStart = Math.max(1, Math.min(selected, MAX_DEFINED_TARGET_YEAR - 2));
    return [windowStart, windowStart + 1, windowStart + 2];
  }

  function makeBlockKey(teacherId, className, subjectCode) {
    return `${String(teacherId || 'UNASSIGNED').trim()}__${String(className || '').trim()}__${String(subjectCode || '').trim()}`;
  }

  function normalizeSubCodeAlias(code) {
    const c = String(code || '').trim();
    if (c === 'hist') return 'his';
    if (c === 'earth') return 'geo_env';
    if (c === 'civics') return 'moral';
    return c;
  }

  function getSubjectAliasesForLookup(code) {
    const c = String(code || '').trim();
    const map = {
      kh: ['kh', 'K'],
      math: ['math', 'M'],
      phy: ['phy', 'P'],
      chem: ['chem', 'C'],
      bio: ['bio', 'B'],
      his: ['his', 'H', 'hist'],
      hist: ['his', 'H', 'hist'],
      geo: ['geo', 'G'],
      geo_env: ['geo_env', 'ES', 'earth'],
      earth: ['geo_env', 'ES', 'earth'],
      moral: ['moral', 'MO', 'civics'],
      civics: ['moral', 'MO', 'civics'],
      eng: ['eng', 'E'],
      ict: ['ict', 'IT'],
      home_ec: ['home_ec', 'HE'],
      sport: ['sport', 'SP']
    };
    return map[c] || [c];
  }

  // Exact Desktop GRADE_PRESETS fallback max scores (used only if curriculumConfigs not yet loaded)
  const FALLBACK_MAX_SCORES = {
    grade_7: { kh: 100, math: 100, phy: 50, chem: 50, bio: 50, his: 50, geo_env: 50, geo: 50, moral: 50, eng: 50 },
    grade_8: { kh: 100, math: 100, phy: 50, chem: 50, bio: 50, his: 50, geo_env: 50, geo: 50, moral: 50, eng: 50 },
    grade_9: { kh: 100, math: 100, phy: 35, chem: 25, bio: 35, his: 33, geo_env: 25, geo: 32, moral: 35, eng: 50 },
    grade_10: { kh: 150, math: 150, phy: 50, chem: 37, bio: 38, his: 37, geo_env: 25, geo: 38, moral: 38, eng: 50 },
    grade_11_sci: { kh: 75, math: 125, phy: 75, chem: 75, bio: 75, his: 50, geo_env: 50, geo: 50, moral: 50, eng: 50 },
    grade_11_soc: { kh: 125, math: 75, phy: 50, chem: 50, bio: 50, his: 75, geo_env: 50, geo: 75, moral: 75, eng: 50 },
    grade_12_sci: { kh: 75, math: 125, phy: 75, chem: 75, bio: 75, his: 50, geo_env: 50, geo: 50, moral: 50, eng: 50 },
    grade_12_soc: { kh: 125, math: 75, phy: 50, chem: 50, bio: 50, his: 75, geo_env: 50, geo: 75, moral: 75, eng: 50 }
  };

  const LEAVE_STATUS_SET = new Set(['ឈប់រៀន', 'ផ្ទេរចេញ', 'បោះបង់', 'ទៅសាលាផ្សេង', 'មរណភាព']);

  function isActualActivePlanStudent(s) {
    if (!s || typeof s !== 'object') return false;
    if (s.isDeleted === true || s.isDeleted === 'true') return false;
    const nameStr = String(s.khmerName || s.full_name || s.name || '').trim();
    const idStr = String(s.id || s.studentId || '').trim();
    const isLate = s.isLateEntry === true || s.isLateEntry === 'true' || idStr.startsWith('END-') || idStr.startsWith('END ');
    if (isLate && !nameStr) return false;
    if (!nameStr) return false;
    const cond = String(s.condition || '').trim();
    const st = String(s.studentStatus || s.status || '').trim();
    if (cond === 'សិស្សផ្ញើ' || st === 'សិស្សផ្ញើ' || s.isGuestStudent === true || s.isGuestStudent === 'true') return false;
    if (LEAVE_STATUS_SET.has(st)) return false;
    return true;
  }

  // -------------------------------------------------------------------------
  // Module State
  // -------------------------------------------------------------------------
  let host = null;
  const classScoresCache = new Map(); // className -> { studentId: { periodKey: { subCode: num } } }
  const classStudentsPlanCache = new Map(); // className -> filtered active students matching Desktop
  let localServerDataCache = null; // When running on localhost/LAN, matches Desktop /api/data 100%
  let localServerDataTried = false;
  let plansStore = {}; // { '2026-2027': { blockKey: { teacherId, className, subjectCode, months, mode, updatedAt, ... } } }
  let dirtyBlockKeys = new Set();
  let deletedBlockKeys = new Set();

  const ui = {
    mode: 'subject',          // 'subject' | 'homeroom'
    templateMode: 'auto',     // 'blank' | 'auto'
    targetYear: 4,
    aiStrategy: 'smart_balanced',
    aiHorizon: '12_months',
    autoUpgradeTarget: true,
    selectedTeacherId: '',    // admin can pick any teacher
    selectedClassName: '',    // homeroom/admin selected class
    activeQuarterByBlock: {}, // blockKey -> 1..4
    expandedBlockKey: '',
    loading: false,
    saving: false,
    lastSavedAt: '',
    currentBlocks: [],
    editorState: null         // { block, activeMonthKey, draftMonths }
  };

  function loadPersistedUiPrefs() {
    try {
      const y = parseInt(localStorage.getItem(LS_TARGET_YEAR_KEY), 10);
      if (y >= 1 && y <= MAX_DEFINED_TARGET_YEAR) ui.targetYear = y;
    } catch (_) { }
    try {
      const s = localStorage.getItem(LS_AI_STRATEGY_KEY);
      if (s && AI_STRATEGIES.some(x => x.id === s)) ui.aiStrategy = s;
    } catch (_) { }
    try {
      const h = localStorage.getItem(LS_AI_HORIZON_KEY);
      if (h && AI_HORIZONS.some(x => x.id === h)) ui.aiHorizon = h;
    } catch (_) { }
    try {
      const cached = JSON.parse(localStorage.getItem(LS_PLANS_CACHE_KEY) || 'null');
      if (cached && typeof cached === 'object') plansStore = cached;
    } catch (_) { }
  }

  function getActiveYear() {
    return (host && typeof host.getActiveYear === 'function' && host.getActiveYear()) || '2026-2027';
  }

  function getYearBucket() {
    const yr = getActiveYear();
    if (!plansStore || typeof plansStore !== 'object') plansStore = {};
    if (!plansStore[yr] || typeof plansStore[yr] !== 'object') plansStore[yr] = {};
    return plansStore[yr];
  }

  function cachePlansLocally() {
    try {
      localStorage.setItem(LS_PLANS_CACHE_KEY, JSON.stringify(plansStore));
    } catch (_) { }
  }

  function mergeRemotePlans(remote) {
    if (!remote || typeof remote !== 'object') return;
    Object.entries(remote).forEach(([yr, remoteBucket]) => {
      if (!remoteBucket || typeof remoteBucket !== 'object') return;
      if (!plansStore[yr] || typeof plansStore[yr] !== 'object') plansStore[yr] = {};
      const localBucket = plansStore[yr];
      Object.entries(remoteBucket).forEach(([bk, rRec]) => {
        if (!rRec || typeof rRec !== 'object') return;
        if (dirtyBlockKeys.has(bk) || deletedBlockKeys.has(bk)) return;
        const lRec = localBucket[bk];
        const rTs = Date.parse(rRec.updatedAt || '') || 0;
        const lTs = Date.parse((lRec && lRec.updatedAt) || '') || 0;
        if (!lRec || rTs >= lTs) {
          localBucket[bk] = rRec;
        }
      });
    });
    cachePlansLocally();
  }

  async function fetchSavedPlansFromCloudOrServer() {
    const cfg = host.getConfig();
    let loaded = false;

    // 1. Try Supabase Cloud (sms_app_state -> teacher_teaching_plans_meta)
    if (cfg && cfg.url && cfg.key) {
      try {
        const res = await host.supabaseFetch(
          cfg,
          `/rest/v1/sms_app_state?key=eq.teacher_teaching_plans_meta&select=value`,
          {},
          10000
        );
        if (res && res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows[0] && rows[0].value && typeof rows[0].value === 'object') {
            mergeRemotePlans(rows[0].value);
            loaded = true;
          }
        }
      } catch (e) {
        console.warn('Mobile teacher plans cloud fetch warning:', e);
      }
    }

    // 2. Also try local server (/api/teacher-plans) if running on LAN/localhost
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 2500);
      const res = await fetch('/api/teacher-plans', { cache: 'no-store', signal: controller.signal });
      clearTimeout(tid);
      if (res && res.ok) {
        const json = await res.json();
        if (json && json.teacherTeachingPlans && typeof json.teacherTeachingPlans === 'object') {
          mergeRemotePlans(json.teacherTeachingPlans);
          loaded = true;
        }
      }
    } catch (_) { }

    return loaded;
  }

  async function savePlansToCloudAndServer() {
    if (ui.saving) return;
    ui.saving = true;
    renderStickySaveBar();

    const yr = getActiveYear();
    const bucket = getYearBucket();
    const nowIso = new Date().toISOString();

    // Persist immediately to localStorage
    cachePlansLocally();

    const updatesPayload = {};
    const deletesList = Array.from(deletedBlockKeys);
    dirtyBlockKeys.forEach(bk => {
      if (bucket[bk]) updatesPayload[bk] = bucket[bk];
    });
    // If nothing explicitly marked dirty (e.g. user tapped Save anyway), include current visible blocks
    if (Object.keys(updatesPayload).length === 0 && deletesList.length === 0) {
      ui.currentBlocks.forEach(b => {
        if (bucket[b.blockKey]) updatesPayload[b.blockKey] = bucket[b.blockKey];
      });
    }

    let cloudOk = false;
    let localServerOk = false;

    // 1. Save to Supabase Cloud (read-merge-upsert so different teachers never overwrite each other)
    const cfg = host.getConfig();
    if (cfg && cfg.url && cfg.key) {
      try {
        let mergedRemote = {};
        const getRes = await host.supabaseFetch(
          cfg,
          `/rest/v1/sms_app_state?key=eq.teacher_teaching_plans_meta&select=value`,
          {},
          10000
        );
        if (getRes && getRes.ok) {
          const rows = await getRes.json();
          if (Array.isArray(rows) && rows[0] && rows[0].value && typeof rows[0].value === 'object') {
            mergedRemote = rows[0].value;
          }
        }
        if (!mergedRemote[yr] || typeof mergedRemote[yr] !== 'object') mergedRemote[yr] = {};
        Object.entries(updatesPayload).forEach(([bk, rec]) => {
          mergedRemote[yr][bk] = rec;
        });
        deletesList.forEach(bk => {
          delete mergedRemote[yr][bk];
        });

        const upsertRes = await host.supabaseFetch(
          cfg,
          `/rest/v1/sms_app_state?on_conflict=key`,
          {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: JSON.stringify([{ key: 'teacher_teaching_plans_meta', value: mergedRemote, updated_at: nowIso }])
          },
          12000
        );
        if (upsertRes && upsertRes.ok) {
          cloudOk = true;
          mergeRemotePlans(mergedRemote);
        }
      } catch (e) {
        console.warn('Mobile teacher plans cloud save warning:', e);
      }
    }

    // 2. Also save to local server (/api/teacher-plans) if reachable
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 3500);
      const res = await fetch('/api/teacher-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          academicYear: yr,
          updates: updatesPayload,
          deletes: deletesList
        }),
        signal: controller.signal
      });
      clearTimeout(tid);
      if (res && res.ok) localServerOk = true;
    } catch (_) { }

    dirtyBlockKeys.clear();
    deletedBlockKeys.clear();
    ui.saving = false;
    ui.lastSavedAt = new Date().toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit' });
    renderStickySaveBar();

    if (cloudOk && localServerOk) {
      host.showToast('✅ រក្សាទុកផែនការទៅ Cloud និងម៉ាស៊ីនមេជោគជ័យ!', '#16a34a');
    } else if (cloudOk) {
      host.showToast('✅ រក្សាទុកផែនការទៅ Cloud ជោគជ័យ!', '#16a34a');
    } else if (localServerOk) {
      host.showToast('✅ រក្សាទុកផែនការទៅម៉ាស៊ីនមេជោគជ័យ!', '#16a34a');
    } else {
      host.showToast('💾 បានរក្សាទុកក្នុងទូរស័ព្ទ (Offline) — នឹង Sync ពេលមានអ៊ីនធឺណិត', '#d97706');
    }
  }

  // -------------------------------------------------------------------------
  // Role-Based Access Helper (CRITICAL: Subject-only vs Homeroom+Subject vs Admin)
  // -------------------------------------------------------------------------
  function getUserPlanAccess(user) {
    const u = user || (host && host.getUser && host.getUser());
    if (!u) {
      return {
        canViewSubject: false,
        canViewHomeroom: false,
        isAdmin: false,
        isDualRole: false,
        homeroomClasses: [],
        teachingAssignments: []
      };
    }

    const isAdmin = u.role === 'admin';
    const homeroomClasses = Array.isArray(u.homeroomClasses)
      ? Array.from(new Set(u.homeroomClasses.map(c => String(c || '').trim()).filter(Boolean)))
      : [];
    const teachingAssignments = Array.isArray(u.teachingAssignments) ? u.teachingAssignments : [];

    if (isAdmin) {
      return {
        canViewSubject: true,
        canViewHomeroom: true,
        isAdmin: true,
        isDualRole: true,
        homeroomClasses,
        teachingAssignments
      };
    }

    const hasHomeroom = homeroomClasses.length > 0 || u.role === 'homeroom_teacher';
    const hasCoreTeaching = teachingAssignments.some(a => {
      let c = normalizeSubCodeAlias(a && (a.subCode || a.subjectCode));
      if (c === 'kh_dict' || c === 'kh_essay' || c === 'reading_speed') c = 'kh';
      return CORE_SUBJECT_SET.has(c);
    });

    // Rule requested by user:
    // - Subject Teacher NOT holding homeroom -> sees ONLY Subject Teacher Plan (canViewSubject=true, canViewHomeroom=false)
    // - Teacher who teaches core subjects AND holds homeroom -> sees BOTH (canViewSubject=true, canViewHomeroom=true)
    // - Homeroom Teacher without core subject assignments -> sees Homeroom Plan
    const canViewHomeroom = hasHomeroom;
    const canViewSubject = !hasHomeroom ? true : hasCoreTeaching;

    return {
      canViewSubject,
      canViewHomeroom,
      isAdmin: false,
      isDualRole: canViewSubject && canViewHomeroom,
      homeroomClasses,
      teachingAssignments
    };
  }

  // -------------------------------------------------------------------------
  // Teacher / Class Assignment Helpers (aligned with Desktop teacher_plan_report.js)
  // -------------------------------------------------------------------------
  function getLatestYearMap(byYearObj) {
    if (!byYearObj || typeof byYearObj !== 'object') return {};
    const yr = getActiveYear();
    if (byYearObj[yr] && Object.keys(byYearObj[yr]).length > 0) return byYearObj[yr];
    const keys = Object.keys(byYearObj).filter(k => byYearObj[k] && Object.keys(byYearObj[k]).length > 0).sort().reverse();
    return keys.length ? byYearObj[keys[0]] : {};
  }

  function getTeacherById(tid) {
    const tm = (host && host.getTeacherManagement && host.getTeacherManagement()) || {};
    const list = Array.isArray(tm.teachers) ? tm.teachers : [];
    return list.find(t => t && String(t.id || '').trim() === String(tid || '').trim()) || null;
  }

  function getSubjectName(code) {
    const c = String(code || '').trim();
    return (host && host.SUB_KH_NAMES && host.SUB_KH_NAMES[c]) || SUBJECT_FALLBACK_NAMES[c] || c;
  }

  function getSubjectBlocksForTeacher(teacherId) {
    const tid = String(teacherId || '').trim();
    const tm = (host && host.getTeacherManagement && host.getTeacherManagement()) || {};
    const saByClass = getLatestYearMap(tm.subjectAssignments);
    const blocks = [];

    Object.entries(saByClass).forEach(([clsName, subMap]) => {
      if (!subMap || typeof subMap !== 'object') return;
      const cleanCls = String(clsName || '').trim();
      if (!cleanCls) return;

      const items = [];
      Object.entries(subMap).forEach(([subCode, info]) => {
        if (!info || String(info.teacherId || '').trim() !== tid) return;
        items.push({
          subCode: normalizeSubCodeAlias(subCode),
          gradeKey: host.inferGradeKeyFromClassName(cleanCls, info.gradeKey || '')
        });
      });

      const hasKh = items.some(it => it.subCode === 'kh');
      const seen = new Set();
      items.forEach(it => {
        let code = it.subCode;
        const isLower = ['grade_7', 'grade_8', 'grade_9'].includes(it.gradeKey);
        if (isLower && (code === 'kh_dict' || code === 'kh_essay' || code === 'reading_speed')) {
          if (hasKh) return;
          code = 'kh';
        }
        // Only show the 10 core subjects in Subject Teacher Plan
        if (!CORE_SUBJECT_SET.has(code)) return;
        const dk = `${cleanCls}__${code}`;
        if (seen.has(dk)) return;
        seen.add(dk);
        blocks.push({
          teacherId: tid,
          className: cleanCls,
          gradeKey: it.gradeKey,
          subjectCode: code,
          subjectName: getSubjectName(code)
        });
      });
    });

    // Prioritize core subjects first, then natural class sort
    blocks.sort((a, b) => {
      const ia = CORE_SUBJECT_ORDER.indexOf(a.subjectCode);
      const ib = CORE_SUBJECT_ORDER.indexOf(b.subjectCode);
      const oa = ia >= 0 ? ia : 99;
      const ob = ib >= 0 ? ib : 99;
      if (oa !== ob) return oa - ob;
      return a.className.localeCompare(b.className, undefined, { numeric: true });
    });

    return blocks;
  }

  function getAllAssignedTeachersCatalog() {
    const tm = (host && host.getTeacherManagement && host.getTeacherManagement()) || {};
    const saByClass = getLatestYearMap(tm.subjectAssignments);
    const tidSet = new Set();
    Object.values(saByClass).forEach(subMap => {
      if (!subMap || typeof subMap !== 'object') return;
      Object.values(subMap).forEach(info => {
        if (info && info.teacherId) tidSet.add(String(info.teacherId).trim());
      });
    });

    const catalog = [];
    tidSet.forEach(tid => {
      const tObj = getTeacherById(tid);
      const blocks = getSubjectBlocksForTeacher(tid);
      if (blocks.length > 0) {
        catalog.push({
          id: tid,
          name: (tObj && (tObj.khmerName || tObj.fullName || tObj.name)) || tid,
          blocks
        });
      }
    });
    catalog.sort((a, b) => String(a.name).localeCompare(String(b.name), 'km'));
    return catalog;
  }

  function getAllClassesList() {
    const tm = (host && host.getTeacherManagement && host.getTeacherManagement()) || {};
    const hrByClass = getLatestYearMap(tm.homeroomAssignments);
    const saByClass = getLatestYearMap(tm.subjectAssignments);
    const set = new Set([...Object.keys(hrByClass || {}), ...Object.keys(saByClass || {})]);
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }

  function getHomeroomTeacherInfoForClass(className) {
    const cleanCls = String(className || '').trim();
    const tm = (host && host.getTeacherManagement && host.getTeacherManagement()) || {};
    const hrByClass = getLatestYearMap(tm.homeroomAssignments);
    const hrInfo = hrByClass[cleanCls] || null;
    const tid = hrInfo && hrInfo.teacherId ? String(hrInfo.teacherId).trim() : '';
    const tObj = tid ? getTeacherById(tid) : null;
    return {
      teacherId: tid,
      name: (tObj && (tObj.khmerName || tObj.fullName || tObj.name)) || (hrInfo && hrInfo.teacherName) || '',
      phone: (tObj && tObj.phone) || ''
    };
  }

  function getClassSubjectsForHomeroom(className) {
    const cleanCls = String(className || '').trim();
    const tm = (host && host.getTeacherManagement && host.getTeacherManagement()) || {};
    const saByClass = getLatestYearMap(tm.subjectAssignments);
    const classSubMap = saByClass[cleanCls] || {};
    const gradeKey = host.inferGradeKeyFromClassName(cleanCls, '');

    return CORE_SUBJECT_ORDER.map(subCode => {
      let assigned = classSubMap[subCode];
      if (!assigned) {
        for (const alias of getSubjectAliasesForLookup(subCode)) {
          if (classSubMap[alias]) { assigned = classSubMap[alias]; break; }
        }
      }
      const tid = assigned && assigned.teacherId ? String(assigned.teacherId).trim() : 'UNASSIGNED';
      const tObj = tid !== 'UNASSIGNED' ? getTeacherById(tid) : null;
      return {
        teacherId: tid,
        teacherName: (tObj && (tObj.khmerName || tObj.fullName || tObj.name)) || 'មិនទាន់ចាត់តាំង',
        className: cleanCls,
        gradeKey: (assigned && assigned.gradeKey) || gradeKey,
        subjectCode: subCode,
        subjectName: getSubjectName(subCode)
      };
    });
  }

  // -------------------------------------------------------------------------
  // Fetch Actual Students & Scores for a Class (100% Parity with Desktop)
  // - On localhost/LAN: reads /api/data directly if available (same source as Desktop)
  // - On GitHub Pages / Cloud: fetches filtered sms_students + PAGINATED sms_scores
  //   (avoids Supabase PostgREST 1,000-row silent truncation!)
  // -------------------------------------------------------------------------
  async function tryLoadLocalServerData() {
    if (localServerDataTried) return localServerDataCache;
    localServerDataTried = true;
    const h = (typeof window !== 'undefined' && window.location && window.location.hostname) || '';
    const isLocalHost = h === 'localhost' || h === '127.0.0.1' || /^192\.168\./.test(h) || /^10\./.test(h);
    if (!isLocalHost) return null;
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 3000);
      const res = await fetch('/api/data', { cache: 'no-store', signal: controller.signal });
      clearTimeout(tid);
      if (res && res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.students)) {
          localServerDataCache = json;
          if (json.curriculumConfigs && typeof host.applyCurriculumConfigs === 'function') {
            host.applyCurriculumConfigs(json.curriculumConfigs);
          }
          return localServerDataCache;
        }
      }
    } catch (_) { }
    return null;
  }

  async function fetchActivePlanStudentsForClass(className) {
    const cls = String(className || '').trim();
    if (!cls) return [];
    if (classStudentsPlanCache.has(cls)) return classStudentsPlanCache.get(cls);

    // 1. Localhost/LAN direct parity with Desktop /api/data
    const localData = await tryLoadLocalServerData();
    if (localData && Array.isArray(localData.students)) {
      const target = cls.toUpperCase();
      const filtered = localData.students
        .filter(s => isActualActivePlanStudent(s))
        .filter(s => String(s.class || s.newClass || '').trim().toUpperCase() === target)
        .map(s => ({
          id: s.id,
          full_name: s.khmerName || s.name || '',
          khmerName: s.khmerName || s.name || '',
          gender: s.gender || '',
          class_name: s.class || s.newClass || cls,
          classType: s.classType || ''
        }));
      classStudentsPlanCache.set(cls, filtered);
      return filtered;
    }

    // 2. Supabase Cloud: fetch full student_json so filtering (deleted/leave/guest/late) matches Desktop 100%
    const cfg = host.getConfig();
    if (cfg && cfg.url && cfg.key) {
      try {
        const res = await host.supabaseFetch(
          cfg,
          `/rest/v1/sms_students?class_name=eq.${encodeURIComponent(cls)}&select=id,full_name,gender,class_name,student_json&order=full_name.asc&limit=1000`,
          {},
          12000
        );
        if (res && res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows)) {
            const normalized = rows.map(r => {
              const j = (r && r.student_json && typeof r.student_json === 'object') ? r.student_json : {};
              return {
                ...j,
                id: r.id || j.id,
                full_name: r.full_name || j.khmerName || j.name || '',
                khmerName: j.khmerName || r.full_name || j.name || '',
                gender: r.gender || j.gender || '',
                class_name: r.class_name || j.class || j.newClass || cls,
                classType: j.classType || ''
              };
            });
            const filtered = normalized.filter(isActualActivePlanStudent);
            classStudentsPlanCache.set(cls, filtered);
            return filtered;
          }
        }
      } catch (e) {
        console.warn('Mobile plan students fetch warning:', e);
      }
    }

    // Fallback to host cache
    const fallbackRows = await host.fetchStudentsForClass(cls);
    const filtered = (Array.isArray(fallbackRows) ? fallbackRows : []).filter(isActualActivePlanStudent);
    classStudentsPlanCache.set(cls, filtered);
    return filtered;
  }

  async function fetchClassAllScores(className, students) {
    const cls = String(className || '').trim();
    if (!cls || !students || !students.length) return {};
    if (classScoresCache.has(cls)) return classScoresCache.get(cls);

    // 1. Localhost/LAN direct parity with Desktop /api/data
    const localData = await tryLoadLocalServerData();
    if (localData && localData.scores && typeof localData.scores === 'object') {
      const map = {};
      students.forEach(st => {
        const sid = String(st.id);
        if (localData.scores[sid]) map[sid] = localData.scores[sid];
      });
      classScoresCache.set(cls, map);
      return map;
    }

    // 2. Supabase Cloud with FULL 1,000-row pagination + canonical subject_code filter (5x faster, zero truncation!)
    const map = {};
    const cfg = host.getConfig();
    if (cfg && cfg.url && cfg.key) {
      try {
        const ids = students.map(st => `"${String(st.id).replace(/"/g, '')}"`).join(',');
        const planPeriods = [
          'test_early', 'year_start_test',
          'm01', 'm02', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08', 'm09', 'm10', 'm11', 'm12',
          'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'
        ].join(',');
        const planSubCodes = [
          'kh', 'K', 'kh_dict', 'kh_essay',
          'math', 'M', 'phy', 'P', 'chem', 'C', 'bio', 'B',
          'his', 'H', 'hist', 'geo', 'G', 'geo_env', 'ES', 'earth',
          'moral', 'MO', 'civics', 'eng', 'E', 'ict', 'IT', 'home_ec', 'HE', 'sport', 'SP'
        ].join(',');

        const pageSize = 1000;
        let offset = 0;
        while (offset < 20000) {
          const res = await host.supabaseFetch(
            cfg,
            `/rest/v1/sms_scores?student_id=in.(${encodeURIComponent(ids)})&period_key=in.(${planPeriods})&subject_code=in.(${planSubCodes})&select=student_id,period_key,subject_code,score&order=student_id.asc,period_key.asc,subject_code.asc&limit=${pageSize}&offset=${offset}`,
            {},
            15000
          );
          if (!res || !res.ok) break;
          const rows = await res.json();
          if (!Array.isArray(rows) || rows.length === 0) break;

          rows.forEach(r => {
            if (!r || !r.student_id || !r.period_key || !r.subject_code) return;
            const sid = String(r.student_id);
            if (!map[sid]) map[sid] = {};
            if (!map[sid][r.period_key]) map[sid][r.period_key] = {};
            map[sid][r.period_key][r.subject_code] = Number(r.score);
          });

          if (rows.length < pageSize) break;
          offset += pageSize;
        }
      } catch (e) {
        console.warn('Mobile teacher plan scores fetch warning:', e);
      }
    }

    classScoresCache.set(cls, map);
    return map;
  }

  function resolvePlanSubjectMaxScore(gradeKey, subCode, periodKey) {
    // 1. Exact synced curriculumConfigs from host (Desktop «គ្រប់គ្រងមុខវិជ្ជា និងមេគុណ»)
    const fromHost = host.getMaxScoreForGradeSubject(gradeKey, subCode, periodKey || '');
    if (Number.isFinite(fromHost) && fromHost > 0) {
      // Verify if host had curriculumConfigs loaded; otherwise check our exact grade preset table
      const hasCfg = typeof host.hasCurriculumConfig === 'function' ? host.hasCurriculumConfig(gradeKey) : false;
      if (hasCfg) return fromHost;
    }
    const normSub = normalizeSubCodeAlias(subCode);
    const preset = FALLBACK_MAX_SCORES[gradeKey] || FALLBACK_MAX_SCORES.grade_7;
    if (preset && preset[normSub]) return preset[normSub];
    return (Number.isFinite(fromHost) && fromHost > 0) ? fromHost : 50;
  }

  function computePeriodMentions(students, scoreMap, periodKeys, subCode, gradeKey) {
    const counts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, ABC: 0, DEF: 0, 'សរុប': 0 };
    if (!students || !students.length) return { hasAnyScore: false, scoredCount: 0, counts };

    const isLower = ['grade_7', 'grade_8', 'grade_9'].includes(gradeKey);
    const aliases = getSubjectAliasesForLookup(subCode);
    const maxScore = resolvePlanSubjectMaxScore(gradeKey, subCode, periodKeys[0] || '');

    const getVal = (sid) => {
      const sObj = scoreMap[String(sid)];
      if (!sObj) return null;
      for (const pk of periodKeys) {
        const pObj = sObj[pk];
        if (!pObj) continue;
        for (const al of aliases) {
          if (pObj[al] !== undefined && pObj[al] !== null && pObj[al] !== '') {
            const num = parseFloat(pObj[al]);
            if (!isNaN(num)) return num;
          }
        }
        if (isLower && subCode === 'kh') {
          const d = (pObj.kh_dict !== undefined && pObj.kh_dict !== null && pObj.kh_dict !== '') ? parseFloat(pObj.kh_dict) : null;
          const e = (pObj.kh_essay !== undefined && pObj.kh_essay !== null && pObj.kh_essay !== '') ? parseFloat(pObj.kh_essay) : null;
          if ((d !== null && !isNaN(d)) || (e !== null && !isNaN(e))) {
            return (Number.isFinite(d) ? d : 0) + (Number.isFinite(e) ? e : 0);
          }
        }
      }
      return null;
    };

    const vals = students.map(st => getVal(st.id));
    const scoredCount = vals.filter(v => v !== null && Number.isFinite(v)).length;
    if (scoredCount === 0) return { hasAnyScore: false, scoredCount: 0, counts };

    vals.forEach(v => {
      if (v === null || !Number.isFinite(v)) {
        counts.F++;
        return;
      }
      const m = getMentionFromScore(v, maxScore) || 'F';
      counts[m]++;
    });

    counts.ABC = counts.A + counts.B + counts.C;
    counts.DEF = counts.D + counts.E + counts.F;
    counts['សរុប'] = counts.ABC + counts.DEF;
    return { hasAnyScore: true, scoredCount, counts };
  }

  function resolveSavedMonthlyForBlock(teacherId, className, subjectCode, totalStudents, targetCounts) {
    const bucket = getYearBucket();
    const primaryKey = makeBlockKey(teacherId, className, subjectCode);
    const cleanClsUpper = String(className || '').trim().toUpperCase();
    const cleanSub = normalizeSubCodeAlias(subjectCode);

    let foundKey = primaryKey;
    let rec = bucket[primaryKey];
    if (!rec || !rec.months || typeof rec.months !== 'object') {
      const suffix = `__${String(className || '').trim()}__${cleanSub}`;
      for (const [k, v] of Object.entries(bucket)) {
        if (!v || !v.months || typeof v.months !== 'object') continue;
        const matchRec = String(v.className || '').trim().toUpperCase() === cleanClsUpper &&
          normalizeSubCodeAlias(v.subjectCode) === cleanSub;
        if (matchRec || k.endsWith(suffix)) {
          rec = v;
          foundKey = k;
          break;
        }
      }
    }

    if (!rec || !rec.months || typeof rec.months !== 'object') {
      return { record: null, blockKey: primaryKey, months: {}, hasPlanned: false };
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

    return { record: rec, blockKey: foundKey, months, hasPlanned: countMonths > 0 };
  }

  // -------------------------------------------------------------------------
  // Build View Blocks (Async: loads rosters & scores for visible classes)
  // -------------------------------------------------------------------------
  async function loadAndBuildCurrentBlocks() {
    const u = host.getUser();
    const access = getUserPlanAccess(u);

    let rawBlocks = [];
    if (ui.mode === 'homeroom' && access.canViewHomeroom) {
      const clsList = access.isAdmin ? getAllClassesList() : access.homeroomClasses;
      if (!ui.selectedClassName || !clsList.includes(ui.selectedClassName)) {
        ui.selectedClassName = clsList[0] || '';
      }
      if (ui.selectedClassName) {
        rawBlocks = getClassSubjectsForHomeroom(ui.selectedClassName);
      }
    } else {
      ui.mode = 'subject';
      let tid = u.teacherId || '';
      if (access.isAdmin) {
        const catalog = getAllAssignedTeachersCatalog();
        if (!ui.selectedTeacherId || !catalog.some(t => t.id === ui.selectedTeacherId)) {
          ui.selectedTeacherId = (catalog[0] && catalog[0].id) || '';
        }
        tid = ui.selectedTeacherId;
      }
      rawBlocks = tid ? getSubjectBlocksForTeacher(tid) : [];
    }

    // Fetch rosters & scores for distinct classes in parallel
    const distinctClasses = Array.from(new Set(rawBlocks.map(b => b.className)));
    const rosterMap = {};
    const scoreMapByClass = {};

    await Promise.all(distinctClasses.map(async (cls) => {
      const stus = await fetchActivePlanStudentsForClass(cls);
      rosterMap[cls] = Array.isArray(stus) ? stus : [];
      scoreMapByClass[cls] = await fetchClassAllScores(cls, rosterMap[cls]);
    }));

    const isFemale = (s) => {
      const g = String((s && s.gender) || '').trim();
      return g === 'ស្រី' || g === 'ស' || g.toUpperCase() === 'F';
    };

    const built = rawBlocks.map(b => {
      const students = rosterMap[b.className] || [];
      const totalStudents = students.length;
      const femaleStudents = students.filter(isFemale).length;

      // Auto-refine gradeKey for 11/12 based on actual students' classType
      let gradeKey = b.gradeKey;
      const gMatch = String(b.className || '').match(/^(\d+)/);
      if (gMatch && (gMatch[1] === '11' || gMatch[1] === '12') && students.length > 0) {
        const sample = students.find(st => st && st.classType);
        if (sample && sample.classType) {
          const isSoc = /សង្គម|soc|ss/i.test(String(sample.classType));
          gradeKey = `grade_${gMatch[1]}_${isSoc ? 'soc' : 'sci'}`;
        }
      }

      const sMap = scoreMapByClass[b.className] || {};
      const early = computePeriodMentions(students, sMap, ['test_early', 'year_start_test'], b.subjectCode, gradeKey);

      let classTargetYear = ui.targetYear;
      let target = computeTeacherPlanTargets(totalStudents, classTargetYear);
      if (ui.autoUpgradeTarget && early.hasAnyScore && totalStudents > 0) {
        const earlyAbc = Number(early.counts.ABC) || 0;
        while (classTargetYear < MAX_DEFINED_TARGET_YEAR && earlyAbc > target.counts.ABC) {
          classTargetYear++;
          target = computeTeacherPlanTargets(totalStudents, classTargetYear);
        }
      }

      const monthlyActuals = {};
      ALL_MONTHS_ORDERED.forEach(m => {
        monthlyActuals[m.key] = computePeriodMentions(students, sMap, m.periodKeys, b.subjectCode, gradeKey);
      });

      const saved = resolveSavedMonthlyForBlock(b.teacherId, b.className, b.subjectCode, totalStudents, target.counts);

      return {
        ...b,
        gradeKey,
        blockKey: saved.blockKey,
        totalStudents,
        femaleStudents,
        early,
        classTargetYear,
        target,
        monthlyActuals,
        monthlyPlanned: saved.months,
        plannedRecord: saved.record,
        hasPlanned: saved.hasPlanned
      };
    });

    ui.currentBlocks = built;
    return built;
  }

  // -------------------------------------------------------------------------
  // Actions: Auto-Outline, Blank Template, Single Block Edit
  // -------------------------------------------------------------------------
  function applyAutoOutlineToBlocks(blocksToPlan) {
    if (!blocksToPlan || !blocksToPlan.length) {
      host.showToast('មិនមានទិន្នន័យថ្នាក់/មុខវិជ្ជាសម្រាប់គ្រោងទេ!', '#d97706');
      return;
    }
    const bucket = getYearBucket();
    const nowIso = new Date().toISOString();
    let count = 0;

    blocksToPlan.forEach(cb => {
      if (cb.totalStudents <= 0) return;
      const res = computeSmartClassMonthlyPlan(cb, {
        strategy: ui.aiStrategy,
        horizon: ui.aiHorizon,
        existingMonths: cb.monthlyPlanned
      });
      const rec = {
        teacherId: cb.teacherId,
        className: cb.className,
        subjectCode: cb.subjectCode,
        subjectName: cb.subjectName,
        targetYear: cb.classTargetYear,
        strategy: ui.aiStrategy,
        horizon: ui.aiHorizon,
        mode: 'smart_ai',
        aiSummary: res.aiSummary,
        months: res.months,
        updatedAt: nowIso
      };
      bucket[cb.blockKey] = rec;
      cb.monthlyPlanned = res.months;
      cb.plannedRecord = rec;
      cb.hasPlanned = true;
      dirtyBlockKeys.add(cb.blockKey);
      deletedBlockKeys.delete(cb.blockKey);
      count++;
    });

    ui.templateMode = 'auto';
    cachePlansLocally();
    renderPlanBody();
    renderStickySaveBar();
    host.showToast(`🤖 បានគ្រោងស្វ័យប្រវត្តិ ${count} មុខវិជ្ជា/ថ្នាក់ រួចរាល់! សូមចុច «រក្សាទុក»`, '#2563eb');
  }

  function clearBlocksToBlank(blocksToClear) {
    if (!blocksToClear || !blocksToClear.length) return;
    const bucket = getYearBucket();
    let count = 0;

    blocksToClear.forEach(cb => {
      if (bucket[cb.blockKey]) {
        delete bucket[cb.blockKey];
        count++;
      }
      cb.monthlyPlanned = {};
      cb.plannedRecord = null;
      cb.hasPlanned = false;
      deletedBlockKeys.add(cb.blockKey);
      dirtyBlockKeys.delete(cb.blockKey);
    });

    cachePlansLocally();
    renderPlanBody();
    renderStickySaveBar();
    host.showToast(
      count > 0 ? `📝 បានប្ដូរជាទម្រង់ទទេ (${count} ផ្នែក) — ចុច «រក្សាទុក» ដើម្បីបញ្ជាក់` : '📝 ទម្រង់ទទេរួចរាល់ហើយ',
      '#475569'
    );
  }

  // -------------------------------------------------------------------------
  // Mobile Bottom-Sheet Monthly Editor
  // -------------------------------------------------------------------------
  function ensureEditorSheetDom() {
    if (document.getElementById('mtpEditorBackdrop')) return;
    const el = document.createElement('div');
    el.id = 'mtpEditorBackdrop';
    el.className = 'mtp-sheet-backdrop';
    el.innerHTML = `
      <div class="mtp-sheet-card" role="dialog" aria-modal="true">
        <div class="mtp-sheet-handle"></div>
        <div class="mtp-sheet-header">
          <div>
            <div class="mtp-sheet-title" id="mtpEditorTitle">កែលេខគ្រោងប្រចាំខែ</div>
            <div class="mtp-sheet-sub" id="mtpEditorSub"></div>
          </div>
          <button type="button" class="mtp-sheet-close" id="btnMtpEditorClose">&times;</button>
        </div>
        <div class="mtp-month-pills" id="mtpEditorMonths"></div>
        <div class="mtp-editor-grid" id="mtpEditorGrid"></div>
        <div class="mtp-editor-summary" id="mtpEditorSummary"></div>
        <div class="mtp-editor-tools">
          <button type="button" class="mtp-tool-btn" id="btnMtpReconcile"><i class="ri-scales-3-line"></i> សម្រួលឲ្យស្មើសិស្សសរុប</button>
          <button type="button" class="mtp-tool-btn" id="btnMtpCopyNext"><i class="ri-file-copy-line"></i> ចម្លងទៅខែបន្ទាប់</button>
          <button type="button" class="mtp-tool-btn danger" id="btnMtpClearMonth"><i class="ri-eraser-line"></i> លុបខែនេះ (ទទេ)</button>
        </div>
        <div class="mtp-editor-footer">
          <button type="button" class="mtp-btn-cancel" id="btnMtpEditorCancel">បោះបង់</button>
          <button type="button" class="mtp-btn-apply" id="btnMtpEditorApply"><i class="ri-check-line"></i> អនុវត្តការកែប្រែ</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    el.addEventListener('click', (e) => {
      if (e.target === el) closeMonthlyEditor();
    });
    document.getElementById('btnMtpEditorClose').addEventListener('click', closeMonthlyEditor);
    document.getElementById('btnMtpEditorCancel').addEventListener('click', closeMonthlyEditor);
    document.getElementById('btnMtpReconcile').addEventListener('click', () => {
      if (!ui.editorState) return;
      const { block, activeMonthKey, draftMonths } = ui.editorState;
      const cur = draftMonths[activeMonthKey] || { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
      draftMonths[activeMonthKey] = reconcileMentionCounts(cur, block.totalStudents, block.target.counts);
      renderMonthlyEditorBody();
    });
    document.getElementById('btnMtpCopyNext').addEventListener('click', () => {
      if (!ui.editorState) return;
      const { activeMonthKey, draftMonths } = ui.editorState;
      const idx = ALL_MONTHS_ORDERED.findIndex(m => m.key === activeMonthKey);
      if (idx < 0 || idx >= ALL_MONTHS_ORDERED.length - 1) {
        host.showToast('នេះជាខែចុងក្រោយហើយ (វិច្ឆិកា)', '#64748b');
        return;
      }
      const nextKey = ALL_MONTHS_ORDERED[idx + 1].key;
      const cur = draftMonths[activeMonthKey];
      if (!cur) {
        host.showToast('ខែនេះមិនទាន់មានលេខសម្រាប់ចម្លងទេ', '#d97706');
        return;
      }
      draftMonths[nextKey] = buildNormalizedMentionCounts(cur);
      ui.editorState.activeMonthKey = nextKey;
      renderMonthlyEditorBody();
      host.showToast(`📋 បានចម្លងទៅខែ${ALL_MONTHS_ORDERED[idx + 1].label}`, '#2563eb');
    });
    document.getElementById('btnMtpClearMonth').addEventListener('click', () => {
      if (!ui.editorState) return;
      delete ui.editorState.draftMonths[ui.editorState.activeMonthKey];
      renderMonthlyEditorBody();
    });
    document.getElementById('btnMtpEditorApply').addEventListener('click', commitMonthlyEditor);
  }

  function openMonthlyEditor(blockKey, initialMonthKey) {
    const block = ui.currentBlocks.find(b => b.blockKey === blockKey);
    if (!block) return;
    ensureEditorSheetDom();

    const draftMonths = {};
    ALL_MONTHS_ORDERED.forEach(m => {
      if (block.monthlyPlanned && block.monthlyPlanned[m.key]) {
        draftMonths[m.key] = { ...block.monthlyPlanned[m.key] };
      }
    });

    const activeQ = ui.activeQuarterByBlock[blockKey] || 1;
    const defaultMonth = initialMonthKey || QUARTER_MONTHS[activeQ - 1].months[0].key;

    ui.editorState = {
      block,
      activeMonthKey: defaultMonth,
      draftMonths
    };

    document.getElementById('mtpEditorTitle').textContent = `ថ្នាក់ ${block.className} • ${block.subjectName}`;
    document.getElementById('mtpEditorSub').textContent = `សិស្សសរុប ${block.totalStudents} នាក់ (ស្រី ${block.femaleStudents}) • គោលដៅឆ្នាំទី${block.classTargetYear}`;
    renderMonthlyEditorBody();
    document.getElementById('mtpEditorBackdrop').classList.add('open');
  }

  function closeMonthlyEditor() {
    ui.editorState = null;
    const el = document.getElementById('mtpEditorBackdrop');
    if (el) el.classList.remove('open');
  }

  function renderMonthlyEditorBody() {
    if (!ui.editorState) return;
    const { block, activeMonthKey, draftMonths } = ui.editorState;
    const cur = draftMonths[activeMonthKey] || { A: '', B: '', C: '', D: '', E: '', F: '' };
    const hasValues = GRADE_KEYS.some(g => cur[g] !== '' && cur[g] !== undefined && cur[g] !== null);

    // Month selector pills
    const pillsEl = document.getElementById('mtpEditorMonths');
    pillsEl.innerHTML = ALL_MONTHS_ORDERED.map(m => {
      const filled = Boolean(draftMonths[m.key]);
      const isAct = m.key === activeMonthKey;
      return `
        <button type="button" class="mtp-month-pill ${isAct ? 'active' : ''} ${filled ? 'has-val' : ''}" data-mk="${m.key}">
          ${m.label}${filled ? '<span class="mtp-dot"></span>' : ''}
        </button>
      `;
    }).join('');
    pillsEl.querySelectorAll('.mtp-month-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.editorState.activeMonthKey = btn.dataset.mk;
        renderMonthlyEditorBody();
      });
    });

    // Grade stepper grid
    const gradeMeta = {
      A: { cls: 'g-a', hint: `គោលដៅ ${block.target.counts.A}` },
      B: { cls: 'g-b', hint: `គោលដៅ ${block.target.counts.B}` },
      C: { cls: 'g-c', hint: `គោលដៅ ${block.target.counts.C}` },
      D: { cls: 'g-d', hint: `គោលដៅ ${block.target.counts.D}` },
      E: { cls: 'g-e', hint: `គោលដៅ ${block.target.counts.E}` },
      F: { cls: 'g-f', hint: `គោលដៅ ${block.target.counts.F}` }
    };

    const gridEl = document.getElementById('mtpEditorGrid');
    gridEl.innerHTML = GRADE_KEYS.map(g => {
      const v = cur[g] !== undefined && cur[g] !== null && cur[g] !== '' ? Number(cur[g]) : '';
      return `
        <div class="mtp-grade-input-card">
          <div class="mtp-grade-input-top">
            <span class="mtp-grade-badge ${gradeMeta[g].cls}">និទ្ទេស ${g}</span>
            <span class="mtp-grade-hint">${gradeMeta[g].hint}</span>
          </div>
          <div class="mtp-stepper">
            <button type="button" class="mtp-step-btn" data-g="${g}" data-delta="-1">−</button>
            <input type="number" inputmode="numeric" min="0" max="${block.totalStudents}" class="mtp-grade-num" data-g="${g}" value="${v}" placeholder="—" />
            <button type="button" class="mtp-step-btn" data-g="${g}" data-delta="1">+</button>
          </div>
        </div>
      `;
    }).join('');

    const updateFromInput = (g, val) => {
      if (!draftMonths[activeMonthKey]) {
        draftMonths[activeMonthKey] = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
      }
      draftMonths[activeMonthKey][g] = Math.max(0, Math.round(Number(val) || 0));
      renderMonthlyEditorSummary();
    };

    gridEl.querySelectorAll('.mtp-step-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = btn.dataset.g;
        const delta = Number(btn.dataset.delta);
        const inp = gridEl.querySelector(`.mtp-grade-num[data-g="${g}"]`);
        const next = Math.max(0, (parseInt(inp.value, 10) || 0) + delta);
        inp.value = next;
        updateFromInput(g, next);
      });
    });

    gridEl.querySelectorAll('.mtp-grade-num').forEach(inp => {
      inp.addEventListener('input', () => {
        const g = inp.dataset.g;
        if (inp.value === '') {
          if (draftMonths[activeMonthKey]) draftMonths[activeMonthKey][g] = 0;
          renderMonthlyEditorSummary();
          return;
        }
        updateFromInput(g, inp.value);
      });
    });

    renderMonthlyEditorSummary(hasValues);
  }

  function renderMonthlyEditorSummary() {
    if (!ui.editorState) return;
    const { block, activeMonthKey, draftMonths } = ui.editorState;
    const sumEl = document.getElementById('mtpEditorSummary');
    const raw = draftMonths[activeMonthKey];
    if (!raw) {
      sumEl.innerHTML = `<div class="mtp-sum-pill neutral">📝 ខែនេះទទេ — បញ្ចូលលេខ A–F ឬចុច «សម្រួលឲ្យស្មើសិស្សសរុប»</div>`;
      return;
    }
    const norm = buildNormalizedMentionCounts(raw);
    const total = norm['សរុប'];
    const N = block.totalStudents;
    const isMatch = total === N;
    const diff = N - total;
    sumEl.innerHTML = `
      <div class="mtp-sum-row">
        <span class="mtp-sum-chip abc">ABC: <strong>${norm.ABC}</strong> (${N > 0 ? Math.round((norm.ABC / N) * 100) : 0}%)</span>
        <span class="mtp-sum-chip def">DEF: <strong>${norm.DEF}</strong> (${N > 0 ? Math.round((norm.DEF / N) * 100) : 0}%)</span>
        <span class="mtp-sum-chip ${isMatch ? 'ok' : 'warn'}">
          សរុប: <strong>${total}/${N}</strong> ${isMatch ? '✓' : (diff > 0 ? `(ខ្វះ ${diff})` : `(លើស ${-diff})`)}
        </span>
      </div>
    `;
  }

  function commitMonthlyEditor() {
    if (!ui.editorState) return;
    const { block, draftMonths } = ui.editorState;
    const bucket = getYearBucket();

    const cleanedMonths = {};
    let countMonths = 0;
    ALL_MONTHS_ORDERED.forEach(m => {
      const raw = draftMonths[m.key];
      if (!raw) return;
      cleanedMonths[m.key] = reconcileMentionCounts(raw, block.totalStudents, block.target.counts);
      countMonths++;
    });

    if (countMonths > 0) {
      const rec = {
        teacherId: block.teacherId,
        className: block.className,
        subjectCode: block.subjectCode,
        subjectName: block.subjectName,
        targetYear: block.classTargetYear,
        strategy: ui.aiStrategy,
        horizon: ui.aiHorizon,
        mode: 'manual',
        months: cleanedMonths,
        updatedAt: new Date().toISOString()
      };
      bucket[block.blockKey] = rec;
      block.monthlyPlanned = cleanedMonths;
      block.plannedRecord = rec;
      block.hasPlanned = true;
      dirtyBlockKeys.add(block.blockKey);
      deletedBlockKeys.delete(block.blockKey);
    } else {
      delete bucket[block.blockKey];
      block.monthlyPlanned = {};
      block.plannedRecord = null;
      block.hasPlanned = false;
      deletedBlockKeys.add(block.blockKey);
      dirtyBlockKeys.delete(block.blockKey);
    }

    cachePlansLocally();
    closeMonthlyEditor();
    renderPlanBody();
    renderStickySaveBar();
    host.showToast('✅ បានអនុវត្តលេខគ្រោង! សូមចុច «រក្សាទុក» ដើម្បីរក្សាទុកជាអចិន្ត្រៃយ៍', '#16a34a');
  }

  // -------------------------------------------------------------------------
  // Mobile Print / PDF Summary (Respects Blank vs Auto-Outline)
  // -------------------------------------------------------------------------
  function printCurrentMobilePlan() {
    if (!ui.currentBlocks.length) {
      host.showToast('មិនមានទិន្នន័យសម្រាប់បោះពុម្ពទេ!', '#d97706');
      return;
    }
    const u = host.getUser();
    const isHomeroom = ui.mode === 'homeroom';
    const showPlanned = ui.templateMode !== 'blank';
    const titleText = isHomeroom
      ? `ផែនការបង្រៀន៣ឆ្នាំ ១ឆ្នាំ និង៣ខែ — គ្រូបន្ទុកថ្នាក់ ${ui.selectedClassName}`
      : `ផែនការបង្រៀន៣ឆ្នាំ ១ឆ្នាំ និង៣ខែ — គ្រូមុខវិជ្ជា (${u.name || ''})`;

    const tablesHtml = ui.currentBlocks.map(cb => {
      const rowsHtml = MENTION_ROWS.map(m => {
        const isSum = m === 'ABC' || m === 'DEF' || m === 'សរុប';
        const earlyVal = cb.early.hasAnyScore ? cb.early.counts[m] : '—';
        const targetVal = cb.target.counts[m];
        const monthCells = ALL_MONTHS_ORDERED.map(mo => {
          const pObj = showPlanned ? cb.monthlyPlanned[mo.key] : null;
          const aObj = cb.monthlyActuals[mo.key];
          const pTxt = pObj ? pObj[m] : '';
          const aTxt = (aObj && aObj.hasAnyScore) ? aObj.counts[m] : '';
          return `<td class="num-p">${pTxt}</td><td class="num-a">${aTxt}</td>`;
        }).join('');
        return `<tr class="${isSum ? 'sum-row' : ''}">
          <td class="lbl">${m}</td>
          <td>${earlyVal}</td>
          <td><b>${targetVal}</b></td>
          ${monthCells}
        </tr>`;
      }).join('');

      return `
        <div class="blk">
          <div class="blk-h">
            <span>ថ្នាក់ ${escHtml(cb.className)} • ${escHtml(cb.subjectName)}${isHomeroom && cb.teacherName ? ` (${escHtml(cb.teacherName)})` : ''}</span>
            <span>សិស្ស ${cb.totalStudents} នាក់ (ស្រី ${cb.femaleStudents}) • គោលដៅឆ្នាំទី${cb.classTargetYear}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th rowspan="2">និទ្ទេស</th>
                <th rowspan="2">ដើមឆ្នាំ</th>
                <th rowspan="2">គោលដៅ</th>
                ${ALL_MONTHS_ORDERED.map(mo => `<th colspan="2">${mo.label}</th>`).join('')}
              </tr>
              <tr>
                ${ALL_MONTHS_ORDERED.map(() => `<th class="sub-p">គ្រោង</th><th class="sub-a">ជាក់</th>`).join('')}
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      `;
    }).join('');

    const w = window.open('', '_blank');
    if (!w) {
      host.showToast('សូមអនុញ្ញាត Pop-up ដើម្បីបោះពុម្ព/រក្សាទុក PDF', '#d97706');
      return;
    }
    w.document.write(`<!DOCTYPE html><html lang="km"><head><meta charset="UTF-8"><title>${escHtml(titleText)}</title>
      <style>
        @page { size: A4 landscape; margin: 8mm; }
        body { font-family: 'Kantumruy Pro', 'Khmer OS Siemreap', sans-serif; font-size: 9pt; color: #0f172a; margin: 0; }
        h2 { text-align: center; margin: 0 0 6px; font-size: 12pt; color: #1e3a8a; }
        .sub { text-align: center; font-size: 8.5pt; color: #475569; margin-bottom: 10px; }
        .blk { margin-bottom: 12px; page-break-inside: avoid; }
        .blk-h { display: flex; justify-content: space-between; font-weight: 700; font-size: 9pt; background: #eff6ff; padding: 4px 8px; border: 1px solid #cbd5e1; border-bottom: none; }
        table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 7.8pt; }
        th, td { border: 1px solid #94a3b8; text-align: center; padding: 2px 1px; }
        th { background: #f8fafc; font-weight: 700; }
        .sub-p, .num-p { color: #1d4ed8; }
        .sub-a, .num-a { color: #dc2626; }
        .sum-row td { font-weight: 700; background: #f8fafc; }
        .lbl { font-weight: 700; }
      </style></head><body>
      <h2>${escHtml(titleText)}</h2>
      <div class="sub">ឆ្នាំសិក្សា ${escHtml(getActiveYear())} • ទម្រង់៖ ${showPlanned ? 'គ្រោងស្វ័យប្រវត្តិ / បានកែសម្រួល' : 'ទម្រង់ទទេ (សរសេរដៃ)'}</div>
      ${tablesHtml}
      <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };<\/script>
    </body></html>`);
    w.document.close();
  }

  // -------------------------------------------------------------------------
  // Main Mobile UI Renderer
  // -------------------------------------------------------------------------
  function renderPlanShell() {
    const u = host.getUser();
    const access = getUserPlanAccess(u);
    const subTitle = document.getElementById('sisSubTitle');
    const headerRight = document.getElementById('sisSubHeaderRight');
    const subBody = document.getElementById('sisSubBody');

    subTitle.textContent = ui.mode === 'homeroom' ? 'ផែនការគ្រូបន្ទុកថ្នាក់' : 'ផែនការគ្រូមុខវិជ្ជា';
    headerRight.innerHTML = `
      <button type="button" class="mtp-hdr-icon-btn" id="btnMtpPrint" title="បោះពុម្ព / PDF">
        <i class="ri-printer-line"></i>
      </button>
    `;
    document.getElementById('btnMtpPrint').addEventListener('click', printCurrentMobilePlan);

    // Role switcher shown ONLY when user has BOTH Subject & Homeroom access (Dual-role teacher or Admin)
    const modeSwitcherHtml = access.isDualRole ? `
      <div class="mtp-mode-tabs">
        <button type="button" class="mtp-mode-tab ${ui.mode === 'subject' ? 'active' : ''}" data-mode="subject">
          <i class="ri-book-open-line"></i> ផែនការគ្រូមុខវិជ្ជា
        </button>
        <button type="button" class="mtp-mode-tab ${ui.mode === 'homeroom' ? 'active' : ''}" data-mode="homeroom">
          <i class="ri-team-line"></i> ផែនការបន្ទុកថ្នាក់
        </button>
      </div>
    ` : '';

    // Context selector (Admin picks teacher/class; Homeroom with >1 class picks class)
    let contextSelectorHtml = '';
    if (ui.mode === 'subject' && access.isAdmin) {
      const catalog = getAllAssignedTeachersCatalog();
      contextSelectorHtml = `
        <div class="mtp-ctrl-row">
          <label class="mtp-ctrl-label"><i class="ri-user-3-line"></i> ជ្រើសរើសគ្រូបង្រៀន</label>
          <select id="mtpTeacherSelect" class="mtp-select">
            ${catalog.map(t => `<option value="${escHtml(t.id)}" ${t.id === ui.selectedTeacherId ? 'selected' : ''}>${escHtml(t.name)} (${t.blocks.length} ថ្នាក់/មុខវិជ្ជា)</option>`).join('')}
          </select>
        </div>
      `;
    } else if (ui.mode === 'homeroom') {
      const clsList = access.isAdmin ? getAllClassesList() : access.homeroomClasses;
      if (clsList.length > 1) {
        contextSelectorHtml = `
          <div class="mtp-ctrl-row">
            <label class="mtp-ctrl-label"><i class="ri-door-open-line"></i> ជ្រើសរើសថ្នាក់រៀន</label>
            <select id="mtpClassSelect" class="mtp-select">
              ${clsList.map(c => `<option value="${escHtml(c)}" ${c === ui.selectedClassName ? 'selected' : ''}>ថ្នាក់ ${escHtml(c)}</option>`).join('')}
            </select>
          </div>
        `;
      }
    }

    const yearSpec = GEIP_TARGET_YEARS[ui.targetYear] || GEIP_TARGET_YEARS[4];

    subBody.innerHTML = `
      <div class="mtp-wrap">
        ${modeSwitcherHtml}

        <!-- Controls Card: Template Mode (Blank vs Auto-Outline) + Target Year -->
        <div class="mtp-panel">
          ${contextSelectorHtml}

          <!-- Template Mode Toggle: ទម្រង់ទទេ vs ទម្រង់គ្រោងស្វ័យប្រវត្តិ -->
          <div class="mtp-template-switch">
            <button type="button" class="mtp-tpl-btn ${ui.templateMode === 'blank' ? 'active-blank' : ''}" data-tpl="blank">
              <i class="ri-file-list-line"></i>
              <div>
                <div class="mtp-tpl-title">ទម្រង់ទទេ</div>
                <div class="mtp-tpl-sub">បំពេញដោយដៃ / ទម្រង់ស្អាត</div>
              </div>
            </button>
            <button type="button" class="mtp-tpl-btn ${ui.templateMode === 'auto' ? 'active-auto' : ''}" data-tpl="auto">
              <i class="ri-sparkling-2-fill"></i>
              <div>
                <div class="mtp-tpl-title">គ្រោងស្វ័យប្រវត្តិ</div>
                <div class="mtp-tpl-sub">AI គណនាគោលដៅ GEIP</div>
              </div>
            </button>
          </div>

          <!-- GEIP Target Year Selector -->
          <div class="mtp-year-bar">
            <div class="mtp-year-left">
              <span class="mtp-year-lbl">🎯 គោលដៅ៖</span>
              <select id="mtpTargetYearSelect" class="mtp-mini-select">
                ${Object.values(GEIP_TARGET_YEARS).map(y => `
                  <option value="${y.year}" ${y.year === ui.targetYear ? 'selected' : ''}>${y.label} (${y.academic}) • ABC ${y.ABC}%</option>
                `).join('')}
              </select>
            </div>
            <span class="mtp-year-pill">ABC ${yearSpec.ABC}% / DEF ${yearSpec.DEF}%</span>
          </div>

          <!-- Auto-Outline Options (visible in Auto mode) -->
          <div id="mtpAutoControls" class="mtp-auto-box" style="display:${ui.templateMode === 'auto' ? 'block' : 'none'};">
            <div class="mtp-auto-grid">
              <select id="mtpStrategySelect" class="mtp-mini-select">
                ${AI_STRATEGIES.map(s => `<option value="${s.id}" ${s.id === ui.aiStrategy ? 'selected' : ''}>${s.label}</option>`).join('')}
              </select>
              <select id="mtpHorizonSelect" class="mtp-mini-select">
                ${AI_HORIZONS.map(h => `<option value="${h.id}" ${h.id === ui.aiHorizon ? 'selected' : ''}>${h.label}</option>`).join('')}
              </select>
            </div>
            <button type="button" class="mtp-btn-auto-run" id="btnMtpAutoAll">
              <i class="ri-magic-line"></i> បង្កើតគ្រោងស្វ័យប្រវត្តិទាំងអស់
            </button>
          </div>

          <!-- Blank Template Helper (visible in Blank mode) -->
          <div id="mtpBlankControls" class="mtp-blank-box" style="display:${ui.templateMode === 'blank' ? 'flex' : 'none'};">
            <div class="mtp-blank-hint">
              <i class="ri-edit-box-line"></i> កំពុងបង្ហាញ <strong>ទម្រង់ទទេ</strong> — ចុច <strong>«កែលេខគ្រោង»</strong> លើថ្នាក់ណាមួយដើម្បីបំពេញដោយដៃ ឬសម្អាតទាំងអស់។
            </div>
            <button type="button" class="mtp-btn-clear-all" id="btnMtpClearAll">
              <i class="ri-eraser-line"></i> សម្អាតជាទទេ
            </button>
          </div>
        </div>

        <!-- Body: Summary + Class/Subject Cards -->
        <div id="mtpPlanBody">
          <div class="mtp-loading-card">
            <i class="ri-loader-4-line spin-icon"></i>
            <div>កំពុងទាញទិន្នន័យសិស្ស និងពិន្ទុ...</div>
          </div>
        </div>
      </div>

      <!-- Sticky Bottom Save Bar -->
      <div class="mtp-save-bar" id="mtpSaveBar"></div>
    `;

    // Wire shell events
    subBody.querySelectorAll('.mtp-mode-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.mode;
        if (nextMode === ui.mode) return;
        ui.mode = nextMode;
        open(ui.mode, true);
      });
    });

    const tSel = document.getElementById('mtpTeacherSelect');
    if (tSel) {
      tSel.addEventListener('change', async () => {
        ui.selectedTeacherId = tSel.value;
        await refreshBlocksAndRender();
      });
    }

    const cSel = document.getElementById('mtpClassSelect');
    if (cSel) {
      cSel.addEventListener('change', async () => {
        ui.selectedClassName = cSel.value;
        await refreshBlocksAndRender();
      });
    }

    subBody.querySelectorAll('.mtp-tpl-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.templateMode = btn.dataset.tpl;
        subBody.querySelectorAll('.mtp-tpl-btn').forEach(b => {
          b.classList.remove('active-blank', 'active-auto');
        });
        btn.classList.add(ui.templateMode === 'blank' ? 'active-blank' : 'active-auto');
        document.getElementById('mtpAutoControls').style.display = ui.templateMode === 'auto' ? 'block' : 'none';
        document.getElementById('mtpBlankControls').style.display = ui.templateMode === 'blank' ? 'flex' : 'none';
        renderPlanBody();
      });
    });

    document.getElementById('mtpTargetYearSelect').addEventListener('change', async (e) => {
      ui.targetYear = parseInt(e.target.value, 10) || 4;
      try { localStorage.setItem(LS_TARGET_YEAR_KEY, String(ui.targetYear)); } catch (_) { }
      const sp = GEIP_TARGET_YEARS[ui.targetYear] || GEIP_TARGET_YEARS[4];
      const pill = subBody.querySelector('.mtp-year-pill');
      if (pill) pill.textContent = `ABC ${sp.ABC}% / DEF ${sp.DEF}%`;
      await refreshBlocksAndRender();
    });

    document.getElementById('mtpStrategySelect').addEventListener('change', (e) => {
      ui.aiStrategy = e.target.value;
      try { localStorage.setItem(LS_AI_STRATEGY_KEY, ui.aiStrategy); } catch (_) { }
    });

    document.getElementById('mtpHorizonSelect').addEventListener('change', (e) => {
      ui.aiHorizon = e.target.value;
      try { localStorage.setItem(LS_AI_HORIZON_KEY, ui.aiHorizon); } catch (_) { }
    });

    document.getElementById('btnMtpAutoAll').addEventListener('click', () => {
      applyAutoOutlineToBlocks(ui.currentBlocks);
    });

    document.getElementById('btnMtpClearAll').addEventListener('click', () => {
      clearBlocksToBlank(ui.currentBlocks);
    });

    renderStickySaveBar();
  }

  function renderStickySaveBar() {
    const bar = document.getElementById('mtpSaveBar');
    if (!bar) return;
    const dirtyCount = dirtyBlockKeys.size + deletedBlockKeys.size;
    const statusHtml = dirtyCount > 0
      ? `<span class="mtp-save-status dirty"><i class="ri-error-warning-line"></i> មានការកែប្រែ ${dirtyCount} ផ្នែកមិនទាន់រក្សាទុក</span>`
      : `<span class="mtp-save-status synced"><i class="ri-checkbox-circle-fill"></i> ${ui.lastSavedAt ? `រក្សាទុកចុងក្រោយ ${ui.lastSavedAt}` : 'ទិន្នន័យស៊ីងរួចរាល់'}</span>`;

    bar.innerHTML = `
      <div class="mtp-save-meta">${statusHtml}</div>
      <button type="button" class="mtp-save-btn ${dirtyCount > 0 ? 'has-dirty' : ''}" id="btnMtpSaveAll" ${ui.saving ? 'disabled' : ''}>
        <i class="${ui.saving ? 'ri-loader-4-line spin-icon' : 'ri-save-3-line'}"></i>
        <span>${ui.saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកផែនការ'}</span>
      </button>
    `;
    const btn = document.getElementById('btnMtpSaveAll');
    if (btn) btn.addEventListener('click', savePlansToCloudAndServer);
  }

  function renderPlanBody() {
    const bodyEl = document.getElementById('mtpPlanBody');
    if (!bodyEl) return;

    const blocks = ui.currentBlocks || [];
    if (!blocks.length) {
      bodyEl.innerHTML = `
        <div class="mtp-empty-card">
          <i class="ri-folder-open-line"></i>
          <div class="mtp-empty-title">មិនទាន់មានទិន្នន័យ${ui.mode === 'homeroom' ? 'ថ្នាក់បន្ទុក' : 'មុខវិជ្ជាបង្រៀន'}</div>
          <div class="mtp-empty-sub">សូមពិនិត្យការចាត់តាំងគ្រូបង្រៀន ឬគ្រូបន្ទុកថ្នាក់នៅលើប្រព័ន្ធ Desktop ជាមុនសិន។</div>
        </div>
      `;
      return;
    }

    // Overview KPI Banner
    const isHomeroom = ui.mode === 'homeroom';
    let overviewHtml = '';
    if (isHomeroom) {
      const hrInfo = getHomeroomTeacherInfoForClass(ui.selectedClassName);
      const first = blocks[0];
      const plannedCount = blocks.filter(b => b.hasPlanned).length;
      overviewHtml = `
        <div class="mtp-overview-card homeroom">
          <div class="mtp-ov-top">
            <div>
              <div class="mtp-ov-title">🏫 ថ្នាក់ទី ${escHtml(ui.selectedClassName)}</div>
              <div class="mtp-ov-sub">គ្រូបន្ទុកថ្នាក់៖ <strong>${escHtml(hrInfo.name || host.getUser().name || '—')}</strong></div>
            </div>
            <div class="mtp-ov-badge">${plannedCount}/${blocks.length} មុខវិជ្ជា</div>
          </div>
          <div class="mtp-ov-stats">
            <div class="mtp-stat-box"><span>សិស្សសរុប</span><strong>${first.totalStudents} នាក់</strong></div>
            <div class="mtp-stat-box"><span>សិស្សស្រី</span><strong style="color:#db2777;">${first.femaleStudents} នាក់</strong></div>
            <div class="mtp-stat-box"><span>មុខវិជ្ជាគោល</span><strong style="color:#1d4ed8;">${blocks.length}</strong></div>
          </div>
        </div>
      `;
    } else {
      const totalStu = blocks.reduce((acc, b) => acc + b.totalStudents, 0);
      const plannedCount = blocks.filter(b => b.hasPlanned).length;
      const u = host.getUser();
      const tObj = ui.selectedTeacherId ? getTeacherById(ui.selectedTeacherId) : null;
      const tName = (tObj && (tObj.khmerName || tObj.name)) || u.name || '';
      overviewHtml = `
        <div class="mtp-overview-card subject">
          <div class="mtp-ov-top">
            <div>
              <div class="mtp-ov-title">📘 ${escHtml(tName)}</div>
              <div class="mtp-ov-sub">ផែនការបង្រៀនតាមគ្រូមុខវិជ្ជា • ឆ្នាំសិក្សា ${escHtml(getActiveYear())}</div>
            </div>
            <div class="mtp-ov-badge">${plannedCount}/${blocks.length} បានគ្រោង</div>
          </div>
          <div class="mtp-ov-stats">
            <div class="mtp-stat-box"><span>ថ្នាក់/មុខវិជ្ជា</span><strong>${blocks.length}</strong></div>
            <div class="mtp-stat-box"><span>សិស្សសរុប</span><strong style="color:#1d4ed8;">${totalStu} នាក់</strong></div>
            <div class="mtp-stat-box"><span>គោលដៅ</span><strong style="color:#059669;">ឆ្នាំទី${ui.targetYear}</strong></div>
          </div>
        </div>
      `;
    }

    const cardsHtml = blocks.map(cb => renderBlockCardHtml(cb, isHomeroom)).join('');
    bodyEl.innerHTML = overviewHtml + cardsHtml;

    // Bind Quarter Tab clicks & Card Action buttons
    bodyEl.querySelectorAll('.mtp-q-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const bk = btn.dataset.bk;
        const q = Number(btn.dataset.q);
        ui.activeQuarterByBlock[bk] = q;
        const cb = ui.currentBlocks.find(x => x.blockKey === bk);
        const card = btn.closest('.mtp-card');
        if (cb && card) {
          card.querySelectorAll('.mtp-q-tab').forEach(t => t.classList.toggle('active', Number(t.dataset.q) === q));
          const tblWrap = card.querySelector('.mtp-q-table-wrap');
          if (tblWrap) tblWrap.innerHTML = renderQuarterTableHtml(cb, q);
          bindMonthHeaderClicks(card, bk);
        }
      });
    });

    bodyEl.querySelectorAll('.mtp-card').forEach(card => {
      const bk = card.dataset.bk;
      bindMonthHeaderClicks(card, bk);
    });

    bodyEl.querySelectorAll('.js-mtp-edit').forEach(btn => {
      btn.addEventListener('click', () => openMonthlyEditor(btn.dataset.bk));
    });
    bodyEl.querySelectorAll('.js-mtp-auto-one').forEach(btn => {
      btn.addEventListener('click', () => {
        const cb = ui.currentBlocks.find(x => x.blockKey === btn.dataset.bk);
        if (cb) applyAutoOutlineToBlocks([cb]);
      });
    });
    bodyEl.querySelectorAll('.js-mtp-clear-one').forEach(btn => {
      btn.addEventListener('click', () => {
        const cb = ui.currentBlocks.find(x => x.blockKey === btn.dataset.bk);
        if (cb) clearBlocksToBlank([cb]);
      });
    });
  }

  function bindMonthHeaderClicks(card, bk) {
    card.querySelectorAll('.js-mtp-month-tap').forEach(el => {
      el.addEventListener('click', () => openMonthlyEditor(bk, el.dataset.mk));
    });
  }

  function renderBlockCardHtml(cb, isHomeroom) {
    const N = cb.totalStudents;
    const earlyAbc = cb.early.hasAnyScore ? cb.early.counts.ABC : null;
    const earlyPct = (earlyAbc !== null && N > 0) ? Math.round((earlyAbc / N) * 100) : null;
    const targetAbc = cb.target.counts.ABC;
    const targetPct = N > 0 ? Math.round((targetAbc / N) * 100) : cb.target.pcts.ABC;

    const isBlankView = ui.templateMode === 'blank' && !(cb.plannedRecord && cb.plannedRecord.mode === 'manual');
    const statusPill = cb.hasPlanned && !isBlankView
      ? (cb.plannedRecord && cb.plannedRecord.mode === 'manual'
        ? `<span class="mtp-status-pill manual">✍️ កែដោយដៃ</span>`
        : `<span class="mtp-status-pill auto">🤖 គ្រោងស្វ័យប្រវត្តិ</span>`)
      : `<span class="mtp-status-pill blank">📝 ទម្រង់ទទេ</span>`;

    const upgradedTag = cb.classTargetYear > ui.targetYear
      ? `<span class="mtp-up-pill" title="ដំឡើងស្វ័យប្រវត្តិដោយសារ ABC ដើមឆ្នាំខ្ពស់">ឆ្នាំទី${cb.classTargetYear} ↑</span>`
      : `<span class="mtp-yr-pill">ឆ្នាំទី${cb.classTargetYear}</span>`;

    const activeQ = ui.activeQuarterByBlock[cb.blockKey] || 1;
    const displayYears = getDisplayYears(cb.classTargetYear);
    const threeYearHtml = displayYears.map(y => {
      const t = computeTeacherPlanTargets(N, y);
      const isCur = y === cb.classTargetYear;
      return `<div class="mtp-3yr-chip ${isCur ? 'is-cur' : ''}">
        <span>ឆ្នាំទី${y}</span>
        <strong>ABC ${t.counts.ABC} (${t.pcts.ABC}%)</strong>
      </div>`;
    }).join('');

    return `
      <div class="mtp-card" data-bk="${escHtml(cb.blockKey)}">
        <div class="mtp-card-head">
          <div class="mtp-card-title-wrap">
            <div class="mtp-card-title">
              ${isHomeroom ? escHtml(cb.subjectName) : `ថ្នាក់ ${escHtml(cb.className)} • ${escHtml(cb.subjectName)}`}
            </div>
            <div class="mtp-card-sub">
              ${isHomeroom ? `គ្រូ៖ <strong>${escHtml(cb.teacherName)}</strong> • ` : ''}សិស្ស ${N} នាក់ (ស្រី ${cb.femaleStudents})
            </div>
          </div>
          <div class="mtp-card-badges">
            ${upgradedTag}
            ${statusPill}
          </div>
        </div>

        <!-- Early vs Target ABC Progress Strip -->
        <div class="mtp-progress-strip">
          <div class="mtp-prog-labels">
            <span>ដើមឆ្នាំ ABC៖ <strong>${earlyAbc !== null ? `${earlyAbc} នាក់ (${earlyPct}%)` : 'មិនទាន់មានពិន្ទុ'}</strong></span>
            <span>គោលដៅ ABC៖ <strong style="color:#0369a1;">${targetAbc} នាក់ (${targetPct}%)</strong></span>
          </div>
          <div class="mtp-prog-track">
            <div class="mtp-prog-target" style="width:${Math.min(100, targetPct)}%;"></div>
            ${earlyPct !== null ? `<div class="mtp-prog-early" style="width:${Math.min(100, earlyPct)}%;"></div>` : ''}
          </div>
          <div class="mtp-3yr-row">${threeYearHtml}</div>
        </div>

        <!-- Quarter Selector Tabs (4 clean tabs so mobile table stays 100% readable) -->
        <div class="mtp-q-tabs">
          ${QUARTER_MONTHS.map(q => `
            <button type="button" class="mtp-q-tab ${q.quarter === activeQ ? 'active' : ''}" data-bk="${escHtml(cb.blockKey)}" data-q="${q.quarter}">
              ${q.label}
            </button>
          `).join('')}
        </div>

        <!-- Quarter Comparison Table -->
        <div class="mtp-q-table-wrap">
          ${renderQuarterTableHtml(cb, activeQ)}
        </div>

        <div class="mtp-legend-line">
          <span><i class="mtp-leg-dot blue"></i> លេខខៀវ = គ្រោង (ចុចលើឈ្មោះខែដើម្បីកែ)</span>
          <span><i class="mtp-leg-dot red"></i> លេខក្រហម = ជាក់ស្ដែង</span>
        </div>

        <!-- Card Quick Actions -->
        <div class="mtp-card-actions">
          <button type="button" class="mtp-act-btn edit js-mtp-edit" data-bk="${escHtml(cb.blockKey)}">
            <i class="ri-edit-2-line"></i> កែលេខគ្រោង
          </button>
          <button type="button" class="mtp-act-btn auto js-mtp-auto-one" data-bk="${escHtml(cb.blockKey)}">
            <i class="ri-magic-line"></i> គ្រោងស្វ័យប្រវត្តិ
          </button>
          <button type="button" class="mtp-act-btn blank js-mtp-clear-one" data-bk="${escHtml(cb.blockKey)}">
            <i class="ri-eraser-line"></i> ទទេ
          </button>
        </div>
      </div>
    `;
  }

  function renderQuarterTableHtml(cb, quarterNum) {
    const qSpec = QUARTER_MONTHS[(quarterNum || 1) - 1] || QUARTER_MONTHS[0];
    const showPlanned = ui.templateMode !== 'blank' || (cb.plannedRecord && cb.plannedRecord.mode === 'manual');

    const rowsHtml = MENTION_ROWS.map(m => {
      const rowCls = m === 'ABC' ? 'row-abc' : (m === 'DEF' ? 'row-def' : (m === 'សរុប' ? 'row-total' : ''));
      const badgeCls = m === 'A' ? 'g-a' : m === 'B' ? 'g-b' : m === 'C' ? 'g-c' : m === 'D' ? 'g-d' : m === 'E' ? 'g-e' : m === 'F' ? 'g-f' : '';
      const earlyTxt = cb.early.hasAnyScore ? cb.early.counts[m] : '—';
      const targetTxt = cb.target.counts[m];

      const monthCells = qSpec.months.map(mo => {
        const pObj = showPlanned ? cb.monthlyPlanned[mo.key] : null;
        const aObj = cb.monthlyActuals[mo.key];
        const pVal = pObj ? pObj[m] : null;
        const aVal = (aObj && aObj.hasAnyScore) ? aObj.counts[m] : null;

        return `
          <td class="mtp-m-cell js-mtp-month-tap" data-mk="${mo.key}">
            <span class="mtp-val-p">${pVal !== null ? pVal : '—'}</span>
            ${aVal !== null ? `<span class="mtp-val-a">${aVal}</span>` : ''}
          </td>
        `;
      }).join('');

      return `
        <tr class="${rowCls}">
          <td class="mtp-col-lbl">${badgeCls ? `<span class="mtp-g-tag ${badgeCls}">${m}</span>` : `<strong>${m}</strong>`}</td>
          <td class="mtp-col-early">${earlyTxt}</td>
          <td class="mtp-col-target">${targetTxt}</td>
          ${monthCells}
        </tr>
      `;
    }).join('');

    return `
      <table class="mtp-table">
        <thead>
          <tr>
            <th>និទ្ទេស</th>
            <th>ដើម</th>
            <th>គោលដៅ</th>
            ${qSpec.months.map(mo => `
              <th class="mtp-th-tap js-mtp-month-tap" data-mk="${mo.key}" title="ចុចដើម្បីកែខែ${mo.label}">
                ${mo.label} <i class="ri-pencil-line" style="font-size:0.65rem;opacity:0.7;"></i>
              </th>
            `).join('')}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
  }

  async function refreshBlocksAndRender() {
    const bodyEl = document.getElementById('mtpPlanBody');
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="mtp-loading-card">
          <i class="ri-loader-4-line spin-icon"></i>
          <div>កំពុងគណនាផែនការ និងទិន្នន័យសិស្ស...</div>
        </div>
      `;
    }
    await loadAndBuildCurrentBlocks();
    renderPlanBody();
    renderStickySaveBar();
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------
  async function open(initialMode = 'subject', keepCachedPlans = false) {
    if (!host) return;
    const u = host.getUser();
    if (!u) return;

    const access = getUserPlanAccess(u);
    if (initialMode === 'homeroom' && access.canViewHomeroom) {
      ui.mode = 'homeroom';
    } else if (initialMode === 'subject' && access.canViewSubject) {
      ui.mode = 'subject';
    } else if (access.canViewSubject) {
      ui.mode = 'subject';
    } else if (access.canViewHomeroom) {
      ui.mode = 'homeroom';
    } else {
      host.showToast('គណនីរបស់អ្នកមិនទាន់មានសិទ្ធិមើលផែនការទេ!', '#dc2626');
      return;
    }

    host.showSisView('sub');
    renderPlanShell();

    if (!keepCachedPlans) {
      await fetchSavedPlansFromCloudOrServer();
    }
    await refreshBlocksAndRender();
  }

  function init(hostBridge) {
    host = hostBridge;
    loadPersistedUiPrefs();
  }

  global.MobileTeacherPlan = {
    init,
    open,
    getUserPlanAccess,
    clearCache: () => {
      classScoresCache.clear();
      classStudentsPlanCache.clear();
      localServerDataCache = null;
      localServerDataTried = false;
    }
  };
})(window);
