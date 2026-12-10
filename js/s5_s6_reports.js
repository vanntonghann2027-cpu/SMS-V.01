/* ==========================================================================
   MoEYS S5 & S6 Opening-of-School-Year Reports Module
   (របាយការណ៍ S5, S6 នាបវេសនកាល — ឧបសម្ព័ន្ធទី១ ដល់ ២១ + របាយការណ៍បវេសនកាល)
   Attaches directly to ScoreManagementApp.prototype
   ========================================================================== */

(function (AppProto) {
  'use strict';

  const S5S6_SHEET_DEFS = [
    { id: 'ALL', group: 'all', badge: '២៤ ទម្រង់', shortName: 'ទាំងអស់ (២៤ ទម្រង់)', title: 'របាយការណ៍ S5, S6 ទាំងអស់ (ឧបសម្ព័ន្ធទី១–២១ និងរបាយការណ៍បវេសនកាល)', landscape: true },
    { id: 'app1', group: 'student', badge: 'ឧបសម្ព័ន្ធទី១', shortName: 'ឧ.១ ទីតាំង និងចម្ងាយផ្លូវ', title: 'តារាងទីតាំង ចម្ងាយផ្លូវ នៃគ្រឹះស្ថានសិក្សា', landscape: true },
    { id: 'app2', group: 'student', badge: 'ឧបសម្ព័ន្ធទី២', shortName: 'ឧ.២ សិស្សថ្មី និងសិស្សត្រួត', title: 'តារាងស្ថិតិ ថ្នាក់ សិស្ស នាបវេសនកាល', landscape: true },
    { id: 'app2_1', group: 'student', badge: 'ឧបសម្ព័ន្ធទី២(1)', shortName: 'ឧ.២(1) សិស្សសរុបរួម និងបន្ទប់', title: 'តារាងស្ថិតិ ថ្នាក់ សិស្ស សរុបរួម នាបវេសនកាល', landscape: true },
    { id: 'app3', group: 'student', badge: 'ឧបសម្ព័ន្ធទី៣', shortName: 'ឧ.៣ សិស្សតាមអាយុ', title: 'តារាងស្ថិតិ សិស្សតាមអាយុ នៅគ្រឹះស្ថានមធ្យមសិក្សា នាបវេសនកាល', landscape: true },
    { id: 'app4', group: 'student', badge: 'ឧបសម្ព័ន្ធទី៤', shortName: 'ឧ.៤ សិស្សបោះបង់', title: 'តារាងស្ថិតិ ថ្នាក់ សិស្សបោះបង់ នាបវេសនកាល', landscape: true },
    { id: 'app5', group: 'student', badge: 'ឧបសម្ព័ន្ធទី៥', shortName: 'ឧ.៥ សិស្សផ្ទេរចូល', title: 'តារាងស្ថិតិ ថ្នាក់ សិស្សផ្ទេរការសិក្សាចូល នាបវេសនកាល', landscape: true },
    { id: 'app6', group: 'student', badge: 'ឧបសម្ព័ន្ធទី៦', shortName: 'ឧ.៦ សិស្សផ្ទេរចេញ', title: 'តារាងស្ថិតិ ថ្នាក់ សិស្សផ្ទេរការសិក្សាចេញ នាបវេសនកាល', landscape: true },
    { id: 'app7', group: 'student', badge: 'ឧបសម្ព័ន្ធទី៧', shortName: 'ឧ.៧ វិទ្យាសាស្ត្រ និងសង្គម', title: 'តារាងស្ថិតិ ថ្នាក់ សិស្សផ្នែកវិទ្យាសាស្ត្រ និងវិទ្យាសាស្ត្រសង្គម នៅវិទ្យាល័យ នាបវេសនកាល', landscape: true },
    { id: 'app8', group: 'infra', badge: 'ឧបសម្ព័ន្ធទី៨', shortName: 'ឧ.៨ អគារសិក្សា និងសាងសង់ថ្មី', title: 'តារាងស្ថានភាព អគារសិក្សា និងអគារសាងសង់ថ្មី នាបវេសនកាល', landscape: true },
    { id: 'app9', group: 'infra', badge: 'ឧបសម្ព័ន្ធទី៩', shortName: 'ឧ.៩ ជួសជុលអគារសិក្សា', title: 'តារាងជួសជុល អគារសិក្សា នាបវេសនកាល', landscape: true },
    { id: 'app10', group: 'infra', badge: 'ឧបសម្ព័ន្ធទី១០', shortName: 'ឧ.១០ បណ្ណាល័យ ពិសោធន៍ ICT', title: 'តារាងស្ថិតិ ផ្នែកបណ្ណាល័យ បន្ទប់ពិសោធន៍ និងបន្ទប់បច្ចេកវិទ្យា តាមគ្រឹះស្ថានមធ្យមសិក្សានាបវេសនកាល', landscape: true },
    { id: 'app11', group: 'infra', badge: 'ឧបសម្ព័ន្ធទី១១', shortName: 'ឧ.១១ អប់រំកាយ និងកីឡា', title: 'តារាងស្ថិតិ ផ្នែកអប់រំកាយ និងកីឡា នាបវេសនកាល', landscape: true },
    { id: 'app12', group: 'student', badge: 'ឧបសម្ព័ន្ធទី១២', shortName: 'ឧ.១២ ភាសាអង់គ្លេស', title: 'តារាងស្ថិតិ ថ្នាក់ សិស្សរៀនភាសាអង់គ្លេស នាបវេសនកាល', landscape: true },
    { id: 'app13', group: 'student', badge: 'ឧបសម្ព័ន្ធទី១៣', shortName: 'ឧ.១៣ ភាសាបារាំង', title: 'តារាងស្ថិតិ ថ្នាក់ សិស្សភាសាបារាំង នាបវេសនកាល', landscape: true },
    { id: 'app14', group: 'student', badge: 'ឧបសម្ព័ន្ធទី១៤', shortName: 'ឧ.១៤ ថ្នាក់ពីរភាសា', title: 'តារាងស្ថិតិ ថ្នាក់ សិស្សពីរភាសា នាបវេសនកាល', landscape: true },
    { id: 'app15', group: 'infra', badge: 'ឧបសម្ព័ន្ធទី១៥', shortName: 'ឧ.១៥ បង្គន់អនាម័យ និងទឹក', title: 'តារាងស្ថិតិ ផ្នែកបង្គន់អនាម័យ និងការផ្គត់ផ្គង់ទឹក នាបវេសនកាល', landscape: true },
    { id: 'app16', group: 'infra', badge: 'ឧបសម្ព័ន្ធទី១៦', shortName: 'ឧ.១៦ គ្រោះធម្មជាតិ ហានិភ័យ', title: 'តារាងស្ថិតិគ្រឹះស្ថានមធ្យមសិក្សា ទទួលរងគ្រោះធម្មជាតិ ជួបហានិភ័យ នាបវេសនកាល', landscape: false },
    { id: 'app17', group: 'staff', badge: 'ឧបសម្ព័ន្ធទី១៧', shortName: 'ឧ.១៧ ស្ថានភាពបុគ្គលិកសិក្សា', title: 'តារាងស្ថិតិ ស្ថានភាពមន្ត្រីអប់រំ និងបុគ្គលិកសិក្សា នាបវេសនកាល', landscape: true },
    { id: 'app18', group: 'infra', badge: 'ឧបសម្ព័ន្ធទី១៨', shortName: 'ឧ.១៨ អគារ និងម្ចាស់ជំនួយ', title: 'សំណង់អគារសិក្សា និងម្ចាស់ជំនួយ(អគារទាំងអស់) នាបវេសនកាល', landscape: true },
    { id: 'app19', group: 'student', badge: 'ឧបសម្ព័ន្ធទី១៩', shortName: 'ឧ.១៩ សិស្សក្រីក្រ (សមធម៌)', title: 'ស្ថិតិ សិស្សក្រីក្រ (ប័ណ្ណសមធម៌ និងគ្រួសារមានហានិភ័យ) នាបវេសនកាល', landscape: true },
    { id: 'app20', group: 'staff', badge: 'ឧបសម្ព័ន្ធទី២០', shortName: 'ឧ.២០ បុគ្គលិកតាមមុខវិជ្ជា', title: 'តារាងស្ថានភាព មន្ត្រីអប់រំ និងបុគ្គលិកសិក្សាតាមមុខវិជ្ជា នាបវេសនកាល', landscape: true },
    { id: 'app21', group: 'staff', badge: 'ឧបសម្ព័ន្ធទី២១', shortName: 'ឧ.២១ បញ្ជីរាយនាមបុគ្គលិក', title: 'បញ្ជីរាយនាមបុគ្គលិកសិក្សានៅតាមគ្រឹះស្ថានសិក្សា នាបវេសនកាល', landscape: true },
    { id: 'narrative_school', group: 'narrative', badge: 'របាយការណ៍ (សាលា)', shortName: 'របាយការណ៍បវេសនកាល (សាលា)', title: 'របាយការណ៍អប់រំមធ្យមសិក្សា នាបវេសនកាល', landscape: false },
    { id: 'narrative_office', group: 'narrative', badge: 'របាយការណ៍ (ការិយាល័យ)', shortName: 'របាយការណ៍បវេសនកាល (ការិយាល័យ)', title: 'របាយការណ៍អប់រំមធ្យមសិក្សា នាបវេសនកាល (ការិយាល័យមធ្យមសិក្សាចំណេះទូទៅ)', landscape: false }
  ];

  const S5S6_GRADE_NUMS = [7, 8, 9, 10, 11, 12];
  const S5S6_GRADE_LABELS = {
    7: 'ថ្នាក់ទី៧',
    8: 'ថ្នាក់ទី៨',
    9: 'ថ្នាក់ទី៩',
    10: 'ថ្នាក់ទី១០',
    11: 'ថ្នាក់ទី១១',
    12: 'ថ្នាក់ទី១២'
  };

  const S5S6_SUBJECT_ROWS = [
    { no: 1, key: 'math', label: 'គណិតវិទ្យា', terms: ['គណិត', 'math'] },
    { no: 2, key: 'phy', label: 'រូបវិទ្យា', terms: ['រូបវិទ្យា', 'physic', 'phy'] },
    { no: 3, key: 'chem', label: 'គីមីវិទ្យា', terms: ['គីមី', 'chem'] },
    { no: 4, key: 'bio', label: 'ជីវវិទ្យា', terms: ['ជីវវិទ្យា', 'bio'] },
    { no: 5, key: 'his', label: 'ប្រវត្តិវិទ្យា', terms: ['ប្រវត្តិ', 'hist'] },
    { no: 6, key: 'earth', label: 'ផែនដីវិទ្យា', terms: ['ផែនដី', 'earth'] },
    { no: 7, key: 'geo', label: 'ភូមិវិទ្យា', terms: ['ភូមិវិទ្យា', 'geog'] },
    { no: 8, key: 'moral', label: 'សិល-ពលរដ្ឋ', terms: ['សីល', 'សិល-', 'ពលរដ្ឋ', 'moral', 'civic'] },
    { no: 9, key: 'kh', label: 'ភាសាខ្មែរ', terms: ['ខ្មែរ', 'khmer'] },
    { no: 10, key: 'fr', label: 'ភាសាបារាំង', terms: ['បារាំង', 'french'] },
    { no: 11, key: 'en', label: 'ភាសាអង់គ្លេស', terms: ['អង់គ្លេស', 'english', 'ភាសាបរទេស', '(language'] },
    { no: 12, key: 'home_ec', label: 'គេហវិជ្ជា', terms: ['គេហ', 'home'] },
    { no: 13, key: 'sport', label: 'អប់រំកាយ', terms: ['អប់រំកាយ', 'កីឡា', 'sport'] },
    { no: 14, key: 'art', label: 'សិល្បៈ', terms: ['សិល្ប', 'art'] },
    { no: 15, key: 'agri', label: 'កសិកម្ម', terms: ['កសិកម្ម', 'agri'] },
    { no: 16, key: 'workshop', label: 'រោងជាង', terms: ['រោងជាង', 'workshop'] },
    { no: 17, key: 'sewing', label: 'កាត់ដេរ', terms: ['កាត់ដេរ', 'sew'] },
    { no: 18, key: 'ict', label: 'កុំព្យូទ័រ', terms: ['កុំព្យូទ័រ', 'ព័ត៌មានវិទ្យា', 'ព័ត៏មានវិទ្យា', 'បច្ចេកវិទ្យាគមនាគមន៍', '(it)', 'ict'] },
    { no: 19, key: 'econ', label: 'សេដ្ឋកិច្ច', terms: ['សេដ្ឋកិច្ច', 'econ'] },
    { no: 20, key: 'primary', label: 'គ្រូបឋម', terms: ['បឋម', 'primary'] },
    { no: 21, key: 'other', label: 'គ្រូផ្សេងៗ', terms: [] }
  ];

  const ADMIN_NON_TEACHING_POSITIONS = new Set([
    'នាយក', 'នាយិកា', 'នាយករង', 'នាយិការង',
    'លេខាធិការ', 'បណ្ណារក្ស', 'បរិច្ឆការី-កុំព្យូទ័រ',
    'គណនេយ្យ', 'បេឡា', 'ឃ្លាំង', 'បន្ទប់ពិសោធន៍', 'បរ-ទទប'
  ]);

  function toArabicNum(val, fallback = 0) {
    if (val === '' || val === null || val === undefined) return fallback;
    const map = { '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4', '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9' };
    const s = String(val).replace(/[០-៩]/g, ch => map[ch] || ch).replace(/,/g, '').trim();
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }

  function toKhmerDigits(val) {
    const d = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
    return String(val ?? '').replace(/[0-9]/g, ch => d[Number(ch)]);
  }

  function deepMerge(target, source) {
    const out = Array.isArray(target) ? target.slice() : { ...target };
    if (!source || typeof source !== 'object') return out;
    Object.keys(source).forEach(k => {
      const sv = source[k];
      const tv = out[k];
      if (sv && typeof sv === 'object' && !Array.isArray(sv) && tv && typeof tv === 'object' && !Array.isArray(tv)) {
        out[k] = deepMerge(tv, sv);
      } else if (sv !== undefined) {
        out[k] = sv;
      }
    });
    return out;
  }

  function parseDobDate(raw) {
    if (!raw) return null;
    const s = String(raw).trim();
    if (!s || s === '-' || s.startsWith('#')) return null;
    // DD/MM/YYYY or DD-MM-YYYY
    let m = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
    if (m) {
      const dd = parseInt(m[1], 10);
      const mm = parseInt(m[2], 10);
      const yy = parseInt(m[3], 10);
      if (yy > 1900 && yy < 2100 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
        return new Date(yy, mm - 1, dd);
      }
    }
    // YYYY-MM-DD or YYYY/MM/DD
    m = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
    if (m) {
      const yy = parseInt(m[1], 10);
      const mm = parseInt(m[2], 10);
      const dd = parseInt(m[3], 10);
      if (yy > 1900 && yy < 2100 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
        return new Date(yy, mm - 1, dd);
      }
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function computeAgeAtDate(dobRaw, refDateStr, mode = 'exact') {
    const dob = parseDobDate(dobRaw);
    if (!dob) return null;
    const ref = parseDobDate(refDateStr) || new Date();
    if (mode === 'year_diff') {
      return ref.getFullYear() - dob.getFullYear();
    }
    let age = ref.getFullYear() - dob.getFullYear();
    const mDiff = ref.getMonth() - dob.getMonth();
    if (mDiff < 0 || (mDiff === 0 && ref.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  }

  // =========================================================================
  // 1. Default Configuration & State Persistence Helpers
  // =========================================================================

  AppProto.getS5S6SheetDefs = function () {
    return S5S6_SHEET_DEFS;
  };

  AppProto.getDefaultS5S6Config = function () {
    return {
      scope: 'all', // 'all' (S5+S6 7-12) | 's5' (7-9) | 's6' (10-12)
      selectedSheet: 'ALL',
      activeEditorTab: 'school',
      academicYear: '២០២៦-២០២៧',
      prevAcademicYear: '២០២៥-២០២៦',
      reportYear: '២០២៦',
      ageRefDate: '2026-11-01',
      ageCalcMode: 'exact', // 'exact' | 'year_diff'
      school: {
        province: 'ខេត្តសៀមរាប',
        department: 'មន្ទីរអប់រំ យុវជន និងកីឡា',
        fullName: 'វិទ្យាល័យ២៨មករា',
        shortName: 'វិ.២៨មករា',
        schoolCode: '17120107901',
        directorName: 'ហុង អេងគាំង',
        directorPhone: '012942667',
        directorEmail: 'hong.engkeang.hs@moeys.gov.kh',
        district: 'ស្រីស្នំ',
        commune: 'ជ្រោយនាងងួន',
        village: 'ជ្រោយនាងងួន',
        distToDoe: 1,
        distToPoe: 90,
        distToDistrictHall: 1,
        distToCommuneHall: 3,
        totalRooms: 40,
        teachingRooms: 33,
        proclamationNo: '',
        proclamationDate: ''
      },
      buildings: {
        totalBlocks: 7,
        totalRooms: 40,
        inUseBlocks: 7,
        inUseRooms: 40,
        dilapidatedBlocks: 0,
        dilapidatedRooms: 0,
        newBlocks: 0,
        newRooms: 0,
        newCostRiel: 0,
        newCostUsd: 0,
        newSource: '0',
        newNote: '',
        repairedBlocks: 0,
        repairedRooms: 0,
        repairCostRiel: 0,
        repairSource: '0',
        repairNote: '',
        // Appendix 18 donors breakdown
        moeysTotalB: 2, moeysTotalR: 10, moeysUseB: 2, moeysUseR: 10, moeysUnusedB: 0, moeysUnusedR: 0, moeysDilapB: 0, moeysDilapR: 0,
        ngoTotalB: 4, ngoTotalR: 24, ngoUseB: 4, ngoUseR: 24, ngoUnusedB: 0, ngoUnusedR: 0, ngoDilapB: 0, ngoDilapR: 0,
        govTotalB: 1, govTotalR: 6, govUseB: 1, govUseR: 6, govUnusedB: 0, govUnusedR: 0, govDilapB: 0, govDilapR: 0
      },
      facilities: {
        // Appendix 10
        libHas: 1, libUse: 1, libUnused: 0,
        labHas: 1, labUse: 1, labUnused: 0,
        compRoomHas: 1, compRoomUse: 1, compRoomUnused: 0,
        compTotal: 30, compUse: 30, compUnused: 0,
        powerGenerator: 0, powerElectricity: 1, powerSolar: 0, powerBattery: 0,
        // Appendix 11
        fieldFootball: 1, fieldVolleyball: 0, fieldBasketball: 0, fieldRope: 0, fieldHighJump: 1, fieldLongJump: 1, fieldPool: 0,
        eqFootball: 10, eqVolleyball: 5, eqNet: 1, eqBasketball: 5, eqRope: 50, eqShotput: 4, eqShuttlecock: 0,
        sportNote: '',
        // Appendix 15
        toiletBuildings: 9,
        teacherToiletUse: 2, teacherToiletBroken: 0,
        studentToiletUse: 41, studentToiletBroken: 0,
        waterTap: 0, waterPumpWell: 2, waterDugWell: 0, waterPond: 0, waterClean: 0, waterFilter: 0,
        sanitationNote: '',
        // Appendix 16
        disasterFlood: 0, disasterStorm: 0, disasterFire: 0, disasterOther: '0'
      },
      overrides: {
        useManualDropout: false,
        dropout: { 7: { t: 0, f: 0 }, 8: { t: 0, f: 0 }, 9: { t: 0, f: 0 }, 10: { t: 0, f: 0 }, 11: { t: 0, f: 0 }, 12: { t: 0, f: 0 } },
        useManualTransferIn: false,
        transferIn: { 7: { t: 0, f: 0 }, 8: { t: 0, f: 0 }, 9: { t: 0, f: 0 }, 10: { t: 0, f: 0 }, 11: { t: 0, f: 0 }, 12: { t: 0, f: 0 } },
        useManualTransferOut: false,
        transferOut: { 7: { t: 0, f: 0 }, 8: { t: 0, f: 0 }, 9: { t: 0, f: 0 }, 10: { t: 0, f: 0 }, 11: { t: 0, f: 0 }, 12: { t: 0, f: 0 } },
        useManualFrench: false,
        french: { 7: { c: 0, t: 0, f: 0 }, 8: { c: 0, t: 0, f: 0 }, 9: { c: 0, t: 0, f: 0 }, 10: { c: 0, t: 0, f: 0 }, 11: { c: 0, t: 0, f: 0 }, 12: { c: 0, t: 0, f: 0 } },
        useManualBilingual: false,
        bilingual: { 7: { c: 0, t: 0, f: 0 }, 8: { c: 0, t: 0, f: 0 }, 9: { c: 0, t: 0, f: 0 }, 10: { c: 0, t: 0, f: 0 }, 11: { c: 0, t: 0, f: 0 }, 12: { c: 0, t: 0, f: 0 } }
      },
      narrative: {
        openingDay: '០១',
        openingMonth: 'វិច្ឆិកា',
        openingYear: '២០២៦',
        openingTime: '០៧:០០ ព្រឹក',
        startStudyDay: '០២',
        startStudyMonth: 'វិច្ឆិកា',
        startStudyYear: '២០២៦',
        newBuildMoeysB: 0, newBuildMoeysR: 0, newBuildMoeysCost: '', newBuildMoeysSource: '',
        newBuildNgoB: 0, newBuildNgoR: 0, newBuildNgoCost: '', newBuildNgoSource: '',
        newBuildGovB: 0, newBuildGovR: 0, newBuildGovCost: '', newBuildGovSource: '',
        repairB: 0, repairR: 0, repairCost: '', repairSource: '',
        prevYearHighSchool: {
          blocks: 7, rooms: 40, classes: 35,
          studentsTotal: '', studentsFemale: '',
          staffTotal: '', staffFemale: '',
          teachingTotal: '', teachingFemale: ''
        },
        prevYearLower: { classes: '', studentsTotal: '', studentsFemale: '' },
        prevYearUpper: { classes: '', studentsTotal: '', studentsFemale: '' },
        examDiploma: { appliedT: '', appliedF: '', passedT: '', passedF: '', failedT: '', failedF: '' },
        examBacII: { appliedT: '', appliedF: '', passedT: '', passedF: '', failedT: '', failedF: '' },
        challenges: '- បន្ទប់រៀននៅមានកម្រិតធៀបនឹងកំណើនសិស្សក្នុងឆ្នាំសិក្សាថ្មី។\n- សិស្សមួយចំនួនមានជីវភាពខ្វះខាត និងរស់នៅឆ្ងាយពីសាលារៀន។',
        solutions: '- បន្តផ្សព្វផ្សាយ និងកៀរគរសិស្សឱ្យចូលរៀនទាន់ពេលវេលា សហការជាមួយអាជ្ញាធរមូលដ្ឋាន និងមាតាបិតាសិស្ស។\n- ពង្រឹងការគ្រប់គ្រងវត្តមាន និងតាមដានការសិក្សាប្រចាំខែយ៉ាងជិតស្និទ្ធ។',
        requests: '- ស្នើសុំបន្ថែមអគារសិក្សា សម្ភារៈបន្ទប់ពិសោធន៍ និងកុំព្យូទ័រសម្រាប់បម្រើការបង្រៀន និងរៀន។',
        directions: '- បន្តអនុវត្តកម្មវិធីសិក្សា និងវិធីសាស្ត្របង្រៀនបែបសកម្ម ដើម្បីលើកកម្ពស់គុណភាពអប់រំ និងលទ្ធផលប្រឡងសញ្ញាបត្រ។\n- កាត់បន្ថយអត្រាសិស្សបោះបង់ការសិក្សា និងបង្កើនអត្រាសិស្សជាប់។',
        conclusion: 'ជារួម ដំណើរការបើកបវេសនកាលឆ្នាំសិក្សាថ្មីរបស់គ្រឹះស្ថានសិក្សាបានប្រព្រឹត្តទៅដោយរលូន និងទទួលបានការគាំទ្រយ៉ាងពេញទំហឹងពីគ្រប់ភាគីពាក់ព័ន្ធ។'
      }
    };
  };

  AppProto.getS5S6Config = function () {
    const def = this.getDefaultS5S6Config();
    if (!this.s5s6Config || typeof this.s5s6Config !== 'object') {
      this.s5s6Config = def;
    } else {
      this.s5s6Config = deepMerge(def, this.s5s6Config);
    }
    return this.s5s6Config;
  };

  // =========================================================================
  // 2. Live Data Aggregation Engine (Students + Teachers + Config)
  // =========================================================================

  AppProto.computeS5S6LiveStats = function (cfgOverride = null) {
    const cfg = cfgOverride || this.getS5S6Config();
    const scope = cfg.scope || 'all'; // 'all' | 's5' | 's6'
    const allowedGrades = scope === 's5'
      ? new Set([7, 8, 9])
      : (scope === 's6' ? new Set([10, 11, 12]) : new Set([7, 8, 9, 10, 11, 12]));

    const isFemale = (s) => {
      const g = String((s && s.gender) || '').trim();
      return g === 'ស្រី' || g === 'ស' || g.toUpperCase() === 'F';
    };

    const getGradeNum = (s) => {
      const gk = typeof this.getStudentGradeKeyForReport === 'function'
        ? this.getStudentGradeKeyForReport(s)
        : '';
      const m1 = String(gk || '').match(/grade_(\d+)/);
      if (m1) return parseInt(m1[1], 10);
      const cls = String((s && (s.class || s.newClass || s.oldClass)) || '').trim();
      const m2 = cls.match(/^(\d+)/);
      return m2 ? parseInt(m2[1], 10) : null;
    };

    const isLeaveStatus = (s) => {
      const st = String((s && (s.studentStatus || s.status)) || '').trim();
      return ['ឈប់រៀន', 'ផ្ទេរចេញ', 'បោះបង់', 'ទៅសាលាផ្សេង', 'មរណភាព', 'ដកបេក្ខភាព'].includes(st);
    };

    const isTransferOutStatus = (s) => {
      const st = String((s && (s.studentStatus || s.status)) || '').trim();
      return st.includes('ផ្ទេរ') || st.includes('ទៅសាលាផ្សេង');
    };

    const isRepeaterStudent = (s) => {
      const rv = String((s && (s.repeatGrade || s.repeatedGrade)) || '').trim();
      return rv !== '' && rv !== '-' && rv !== '0' && rv !== 'មិនមាន';
    };

    const isTransferInStudent = (s, gNum) => {
      const rawTf = String((s && s.transferFrom) || '').trim();
      if (rawTf && rawTf !== '-' && rawTf !== 'មិនមាន') return true;
      if (gNum === 7 && typeof this.resolveGrade7SchoolColumns === 'function') {
        const g7 = this.resolveGrade7SchoolColumns(s);
        return Boolean(g7 && g7.transferFrom && String(g7.transferFrom).trim() !== '');
      }
      return false;
    };

    const rawStudents = Array.isArray(this.students) ? this.students : [];
    const activeStudents = rawStudents.filter(s => {
      if (!s || s.isDeleted) return false;
      if (typeof this.isIncompleteLateStudent === 'function' && this.isIncompleteLateStudent(s)) return false;
      if (typeof this.isGuestStudent === 'function' && this.isGuestStudent(s)) return false;
      if (String(s.khmerName || '').trim() === '') return false;
      if (isLeaveStatus(s)) return false;
      const gNum = getGradeNum(s);
      return gNum !== null && allowedGrades.has(gNum);
    });

    const activeLeaveStudents = rawStudents.filter(s => {
      if (!s || s.isDeleted) return false;
      if (typeof this.isIncompleteLateStudent === 'function' && this.isIncompleteLateStudent(s)) return false;
      if (typeof this.isGuestStudent === 'function' && this.isGuestStudent(s)) return false;
      if (String(s.khmerName || '').trim() === '') return false;
      if (!isLeaveStatus(s)) return false;
      const gNum = getGradeNum(s);
      return gNum !== null && allowedGrades.has(gNum);
    });

    const trashStudents = (Array.isArray(this.deletedStudents) ? this.deletedStudents : []).filter(s => {
      if (!s || String(s.khmerName || s.name || '').trim() === '') return false;
      const gNum = getGradeNum(s);
      return gNum !== null && allowedGrades.has(gNum);
    });

    // Per-grade buckets
    const grades = {};
    S5S6_GRADE_NUMS.forEach(g => {
      grades[g] = {
        grade: g,
        classesSet: new Set(),
        classes: 0,
        newTotal: 0, newFemale: 0,
        repTotal: 0, repFemale: 0,
        total: 0, female: 0,
        dropTotal: 0, dropFemale: 0,
        trInTotal: 0, trInFemale: 0,
        trOutTotal: 0, trOutFemale: 0,
        poor1T: 0, poor1F: 0,
        poor2T: 0, poor2F: 0,
        riskT: 0, riskF: 0
      };
    });

    // Science vs Social buckets (Grades 11 & 12)
    const streams = {
      11: { sciClasses: new Set(), sciT: 0, sciF: 0, socClasses: new Set(), socT: 0, socF: 0 },
      12: { sciClasses: new Set(), sciT: 0, sciF: 0, socClasses: new Set(), socT: 0, socF: 0 }
    };

    // Age buckets (Appendix 3)
    const ageStats = {
      lowerUnder12T: 0, lowerUnder12F: 0,
      lower12to14T: 0, lower12to14F: 0,
      lower15PlusT: 0, lower15PlusF: 0,
      lowerTotalT: 0, lowerTotalF: 0,
      upperUnder15T: 0, upperUnder15F: 0,
      upper15to17T: 0, upper15to17F: 0,
      upper18PlusT: 0, upper18PlusF: 0,
      upperTotalT: 0, upperTotalF: 0,
      grandTotalT: 0, grandTotalF: 0,
      unknownDobCount: 0
    };

    activeStudents.forEach(s => {
      const gNum = getGradeNum(s);
      const b = grades[gNum];
      if (!b) return;
      const f = isFemale(s);
      const clsName = String(s.class || s.newClass || '').trim().toUpperCase();
      if (clsName) b.classesSet.add(clsName);

      b.total++;
      if (f) b.female++;

      if (isRepeaterStudent(s)) {
        b.repTotal++;
        if (f) b.repFemale++;
      } else {
        b.newTotal++;
        if (f) b.newFemale++;
      }

      if (isTransferInStudent(s, gNum)) {
        b.trInTotal++;
        if (f) b.trInFemale++;
      }

      // IDPoor (Appendix 19)
      const poor = String(s.idPoor || '').trim();
      if (poor === 'ក្រ១' || poor.includes('ប្រភេទ១') || poor.includes('ក្រ១')) {
        b.poor1T++; if (f) b.poor1F++;
      } else if (poor === 'ក្រ២' || poor.includes('ប្រភេទ២') || poor.includes('ក្រ២')) {
        b.poor2T++; if (f) b.poor2F++;
      } else if (poor.includes('ហានិភ័យ')) {
        b.riskT++; if (f) b.riskF++;
      }

      // Grade 11 & 12 Streams (Appendix 7)
      if (gNum === 11 || gNum === 12) {
        const gk = typeof this.getStudentGradeKeyForReport === 'function' ? this.getStudentGradeKeyForReport(s) : '';
        const ct = String(s.classType || '').toLowerCase();
        const isSoc = gk.endsWith('_soc') || ct.includes('សង្គម');
        const st = streams[gNum];
        if (isSoc) {
          if (clsName) st.socClasses.add(clsName);
          st.socT++; if (f) st.socF++;
        } else {
          if (clsName) st.sciClasses.add(clsName);
          st.sciT++; if (f) st.sciF++;
        }
      }

      // Age stats (Appendix 3)
      const age = computeAgeAtDate(s.dob, cfg.ageRefDate, cfg.ageCalcMode || 'exact');
      if (age === null) {
        ageStats.unknownDobCount++;
      } else if (gNum <= 9) {
        if (age < 12) { ageStats.lowerUnder12T++; if (f) ageStats.lowerUnder12F++; }
        else if (age <= 14) { ageStats.lower12to14T++; if (f) ageStats.lower12to14F++; }
        else { ageStats.lower15PlusT++; if (f) ageStats.lower15PlusF++; }
        ageStats.lowerTotalT++; if (f) ageStats.lowerTotalF++;
        ageStats.grandTotalT++; if (f) ageStats.grandTotalF++;
      } else {
        if (age < 15) { ageStats.upperUnder15T++; if (f) ageStats.upperUnder15F++; }
        else if (age <= 17) { ageStats.upper15to17T++; if (f) ageStats.upper15to17F++; }
        else { ageStats.upper18PlusT++; if (f) ageStats.upper18PlusF++; }
        ageStats.upperTotalT++; if (f) ageStats.upperTotalF++;
        ageStats.grandTotalT++; if (f) ageStats.grandTotalF++;
      }
    });

    // Dropouts & Transfers Out from activeLeaveStudents + trashStudents
    [...activeLeaveStudents, ...trashStudents].forEach(s => {
      const gNum = getGradeNum(s);
      const b = grades[gNum];
      if (!b) return;
      const f = isFemale(s);
      if (isTransferOutStatus(s)) {
        b.trOutTotal++;
        if (f) b.trOutFemale++;
      } else {
        b.dropTotal++;
        if (f) b.dropFemale++;
      }
    });

    // Finalize class counts per grade
    S5S6_GRADE_NUMS.forEach(g => {
      grades[g].classes = grades[g].classesSet.size;
    });

    // Apply manual overrides if enabled
    const ov = cfg.overrides || {};
    const effectiveGrades = {};
    S5S6_GRADE_NUMS.forEach(g => {
      const src = grades[g];
      const useDrop = Boolean(ov.useManualDropout);
      const useTrIn = Boolean(ov.useManualTransferIn);
      const useTrOut = Boolean(ov.useManualTransferOut);
      const useFr = Boolean(ov.useManualFrench);
      const useBi = Boolean(ov.useManualBilingual);

      const dOv = (ov.dropout && ov.dropout[g]) || { t: 0, f: 0 };
      const iOv = (ov.transferIn && ov.transferIn[g]) || { t: 0, f: 0 };
      const oOv = (ov.transferOut && ov.transferOut[g]) || { t: 0, f: 0 };
      const frOv = (ov.french && ov.french[g]) || { c: 0, t: 0, f: 0 };
      const biOv = (ov.bilingual && ov.bilingual[g]) || { c: 0, t: 0, f: 0 };

      const frC = allowedGrades.has(g) && useFr ? toArabicNum(frOv.c, 0) : 0;
      const frT = allowedGrades.has(g) && useFr ? toArabicNum(frOv.t, 0) : 0;
      const frF = allowedGrades.has(g) && useFr ? toArabicNum(frOv.f, 0) : 0;

      const biC = allowedGrades.has(g) && useBi ? toArabicNum(biOv.c, 0) : 0;
      const biT = allowedGrades.has(g) && useBi ? toArabicNum(biOv.t, 0) : 0;
      const biF = allowedGrades.has(g) && useBi ? toArabicNum(biOv.f, 0) : 0;

      effectiveGrades[g] = {
        ...src,
        autoDropTotal: src.dropTotal,
        autoDropFemale: src.dropFemale,
        autoTrInTotal: src.trInTotal,
        autoTrInFemale: src.trInFemale,
        autoTrOutTotal: src.trOutTotal,
        autoTrOutFemale: src.trOutFemale,
        dropTotal: allowedGrades.has(g) ? (useDrop ? toArabicNum(dOv.t, 0) : src.dropTotal) : 0,
        dropFemale: allowedGrades.has(g) ? (useDrop ? toArabicNum(dOv.f, 0) : src.dropFemale) : 0,
        trInTotal: allowedGrades.has(g) ? (useTrIn ? toArabicNum(iOv.t, 0) : src.trInTotal) : 0,
        trInFemale: allowedGrades.has(g) ? (useTrIn ? toArabicNum(iOv.f, 0) : src.trInFemale) : 0,
        trOutTotal: allowedGrades.has(g) ? (useTrOut ? toArabicNum(oOv.t, 0) : src.trOutTotal) : 0,
        trOutFemale: allowedGrades.has(g) ? (useTrOut ? toArabicNum(oOv.f, 0) : src.trOutFemale) : 0,
        engClasses: Math.max(0, src.classes - frC),
        engTotal: Math.max(0, src.total - frT),
        engFemale: Math.max(0, src.female - frF),
        frClasses: frC, frTotal: frT, frFemale: frF,
        biClasses: biC, biTotal: biT, biFemale: biF
      };
    });

    // Totals across grades + Lower (7-9) + Upper (10-12)
    const sumGrades = (gList) => {
      const res = {
        classes: 0, newTotal: 0, newFemale: 0, repTotal: 0, repFemale: 0,
        total: 0, female: 0, dropTotal: 0, dropFemale: 0,
        trInTotal: 0, trInFemale: 0, trOutTotal: 0, trOutFemale: 0,
        engClasses: 0, engTotal: 0, engFemale: 0,
        frClasses: 0, frTotal: 0, frFemale: 0,
        biClasses: 0, biTotal: 0, biFemale: 0,
        poor1T: 0, poor1F: 0, poor2T: 0, poor2F: 0, riskT: 0, riskF: 0
      };
      gList.forEach(g => {
        const b = effectiveGrades[g];
        Object.keys(res).forEach(k => { res[k] += (b[k] || 0); });
      });
      return res;
    };

    const totals = sumGrades(S5S6_GRADE_NUMS);
    const lowerTotals = sumGrades([7, 8, 9]);
    const upperTotals = sumGrades([10, 11, 12]);

    const streamSummary = {
      g11SciC: streams[11].sciClasses.size, g11SciT: streams[11].sciT, g11SciF: streams[11].sciF,
      g11SocC: streams[11].socClasses.size, g11SocT: streams[11].socT, g11SocF: streams[11].socF,
      g12SciC: streams[12].sciClasses.size, g12SciT: streams[12].sciT, g12SciF: streams[12].sciF,
      g12SocC: streams[12].socClasses.size, g12SocT: streams[12].socT, g12SocF: streams[12].socF
    };
    streamSummary.sciTotalC = streamSummary.g11SciC + streamSummary.g12SciC;
    streamSummary.sciTotalT = streamSummary.g11SciT + streamSummary.g12SciT;
    streamSummary.sciTotalF = streamSummary.g11SciF + streamSummary.g12SciF;
    streamSummary.socTotalC = streamSummary.g11SocC + streamSummary.g12SocC;
    streamSummary.socTotalT = streamSummary.g11SocT + streamSummary.g12SocT;
    streamSummary.socTotalF = streamSummary.g11SocF + streamSummary.g12SocF;
    streamSummary.grandC = streamSummary.sciTotalC + streamSummary.socTotalC;
    streamSummary.grandT = streamSummary.sciTotalT + streamSummary.socTotalT;
    streamSummary.grandF = streamSummary.sciTotalF + streamSummary.socTotalF;

    // Staff Aggregation (Appendices 17, 20, 21)
    const staffStats = this.computeS5S6StaffStats();

    return {
      scope,
      allowedGrades,
      grades: effectiveGrades,
      totals,
      lowerTotals,
      upperTotals,
      ageStats,
      streamSummary,
      staff: staffStats
    };
  };

  AppProto.computeS5S6StaffStats = function () {
    const tm = (typeof this.getTeacherManagementState === 'function')
      ? this.getTeacherManagementState()
      : (this.teacherManagement || { teachers: [] });
    const rawTeachers = Array.isArray(tm.teachers) ? tm.teachers : [];

    const isFemale = (t) => {
      const g = String((t && t.gender) || '').trim();
      return g === 'ស្រី' || g === 'ស' || g.toUpperCase() === 'F';
    };

    const getTier = (t) => {
      const fw = String((t && t.framework) || '').trim();
      if (fw.startsWith('គ')) return 'primary';
      if (fw.startsWith('ខ')) return 'lower';
      if (fw.startsWith('ក')) return 'upper';
      const pos = String((t && t.position) || '').trim();
      const sp = String((t && t.specialty) || '').trim();
      if (pos.includes('បឋម') || sp.includes('បឋម')) return 'primary';
      return 'upper';
    };

    const getRoleBucket = (t) => {
      const pos = String((t && t.position) || '').trim();
      const st = String((t && t.status) || '').trim();
      if (pos === 'នាយក' || pos === 'នាយិកា') return 'director';
      if (pos === 'នាយករង' || pos === 'នាយិការង') return 'deputy';
      if (st === 'បំពេញភារកិច្ចគ្រប់គ្រង' || ADMIN_NON_TEACHING_POSITIONS.has(pos)) return 'office';
      return 'teaching';
    };

    const matchSubjectRowKey = (t, tier) => {
      if (tier === 'primary') return 'primary';
      const rawSp = String((t && t.specialty) || '').toLowerCase().trim();
      if (!rawSp) return 'other';
      // Primary specialty comes before slash/dash if multiple specialties
      const primarySp = rawSp.split(/[\/]/)[0].trim();
      for (const row of S5S6_SUBJECT_ROWS) {
        if (row.key === 'other' || row.key === 'primary') continue;
        if (row.terms.some(term => primarySp.includes(term))) {
          return row.key;
        }
      }
      for (const row of S5S6_SUBJECT_ROWS) {
        if (row.key === 'other' || row.key === 'primary') continue;
        if (row.terms.some(term => rawSp.includes(term))) {
          return row.key;
        }
      }
      return 'other';
    };

    const mkPair = () => ({ t: 0, f: 0 });
    const app17 = {
      total: { upper: mkPair(), lower: mkPair(), primary: mkPair(), all: mkPair() },
      teaching: { upper: mkPair(), lower: mkPair(), primary: mkPair(), all: mkPair() },
      nonTeaching: { upper: mkPair(), lower: mkPair(), primary: mkPair(), all: mkPair() },
      suspended: { upper: mkPair(), lower: mkPair(), primary: mkPair() },
      furtherStudy: mkPair(),
      noteParts: []
    };

    const app20Map = {};
    S5S6_SUBJECT_ROWS.forEach(r => {
      app20Map[r.key] = {
        no: r.no,
        key: r.key,
        label: r.label,
        director: { upper: mkPair(), lower: mkPair() },
        deputy: { upper: mkPair(), lower: mkPair() },
        office: { upper: mkPair(), lower: mkPair() },
        teaching: { upper: mkPair(), lower: mkPair() },
        total: { upper: mkPair(), lower: mkPair() },
        note: ''
      };
    });

    const activeList = [];
    let retiredCount = 0;
    let transferredCount = 0;
    let maternityCount = 0;

    rawTeachers.forEach(t => {
      if (!t || !String(t.khmerName || '').trim()) return;
      const st = String(t.status || '').trim();
      if (st === 'ចូលនិវត្តន៍') { retiredCount++; return; }
      if (st === 'ផ្ទេរចេញ') { transferredCount++; return; }

      activeList.push(t);
      const f = isFemale(t);
      const tier = getTier(t);
      const role = getRoleBucket(t);
      const noteLow = String(t.note || '').toLowerCase();

      const addPair = (p) => { p.t++; if (f) p.f++; };

      // Appendix 17 total
      addPair(app17.total[tier]);
      addPair(app17.total.all);

      const isSuspended = st.includes('ព្យួរ') || st.includes('ឈឺ');
      const isFurtherStudy = st.includes('រៀនបន្ត') || noteLow.includes('រៀនបន្ត') || noteLow.includes('បន្តការសិក្សា');
      if (st === 'លំហែ') maternityCount++;

      if (isSuspended) {
        addPair(app17.suspended[tier]);
      } else if (role === 'teaching') {
        addPair(app17.teaching[tier]);
        addPair(app17.teaching.all);
      } else {
        addPair(app17.nonTeaching[tier]);
        addPair(app17.nonTeaching.all);
      }

      if (isFurtherStudy) {
        addPair(app17.furtherStudy);
      }

      // Appendix 20 matrix (primary goes under 'primary' row, counted under មបភ/មទភ bucket)
      const rowKey = matchSubjectRowKey(t, tier);
      const row = app20Map[rowKey] || app20Map.other;
      const colTier = tier === 'upper' ? 'upper' : 'lower';
      addPair(row[role][colTier]);
      addPair(row.total[colTier]);
    });

    if (retiredCount > 0) app17.noteParts.push(`ចូលនិវត្តន៍ ${retiredCount}`);
    if (transferredCount > 0) app17.noteParts.push(`ផ្ទេរចេញ ${transferredCount}`);
    if (maternityCount > 0) app17.noteParts.push(`លំហែមាតុភាព ${maternityCount}`);

    const app20Rows = S5S6_SUBJECT_ROWS.map(r => app20Map[r.key]);
    const app20Totals = {
      director: { upper: mkPair(), lower: mkPair() },
      deputy: { upper: mkPair(), lower: mkPair() },
      office: { upper: mkPair(), lower: mkPair() },
      teaching: { upper: mkPair(), lower: mkPair() },
      total: { upper: mkPair(), lower: mkPair() }
    };
    app20Rows.forEach(row => {
      ['director', 'deputy', 'office', 'teaching', 'total'].forEach(cat => {
        ['upper', 'lower'].forEach(tr => {
          app20Totals[cat][tr].t += row[cat][tr].t;
          app20Totals[cat][tr].f += row[cat][tr].f;
        });
      });
    });

    // Appendix 21 sorted staff roster
    const roleOrder = (t) => {
      const r = getRoleBucket(t);
      if (r === 'director') return 1;
      if (r === 'deputy') return 2;
      if (r === 'office') return 3;
      return 4;
    };
    const app21List = activeList.slice().sort((a, b) => {
      const ro = roleOrder(a) - roleOrder(b);
      if (ro !== 0) return ro;
      return String(a.khmerName || '').localeCompare(String(b.khmerName || ''), 'km');
    });

    return {
      totalCount: app17.total.all.t,
      femaleCount: app17.total.all.f,
      teachingTotal: app17.teaching.all.t,
      teachingFemale: app17.teaching.all.f,
      nonTeachingTotal: app17.nonTeaching.all.t,
      nonTeachingFemale: app17.nonTeaching.all.f,
      app17,
      app20Rows,
      app20Totals,
      app21List
    };
  };

  // =========================================================================
  // 3. Report Data Builder (called from buildReportData() switch)
  // =========================================================================

  AppProto.buildS5S6ReportData = function (f, option) {
    const cfg = this.getS5S6Config();
    const stats = this.computeS5S6LiveStats(cfg);
    const selectedId = cfg.selectedSheet || 'ALL';
    const def = S5S6_SHEET_DEFS.find(d => d.id === selectedId) || S5S6_SHEET_DEFS[0];
    const scopeLabel = cfg.scope === 's5'
      ? 'S5 (មធ្យមសិក្សាបឋមភូមិ ថ្នាក់ទី៧-៩)'
      : (cfg.scope === 's6' ? 'S6 (មធ្យមសិក្សាទុតិយភូមិ ថ្នាក់ទី១០-១២)' : 'S5, S6 រួម (វិទ្យាល័យ ថ្នាក់ទី៧-១២)');

    return {
      isS5S6Report: true,
      isLandscape: def.landscape !== false,
      title: `របាយការណ៍ ${scopeLabel} — ${def.shortName}`,
      subtitle: `ឆ្នាំសិក្សា ${cfg.academicYear}`,
      columns: [],
      rows: [1], // non-empty guard
      footer: null,
      cards: null,
      filters: f || {},
      s5s6Config: cfg,
      s5s6Stats: stats,
      s5s6SheetId: selectedId,
      s5s6SheetDef: def,
      summary: `ថ្នាក់សរុប៖ ${stats.totals.classes} | សិស្សសរុប៖ ${stats.totals.total} នាក់ (ស្រី ${stats.totals.female}) | បុគ្គលិក៖ ${stats.staff.totalCount} នាក់ (ស្រី ${stats.staff.femaleCount})`
    };
  };

  // =========================================================================
  // 4. Interactive UI Renderer inside #s5s6ReportOptionsBlock
  // =========================================================================

  AppProto.renderS5S6OptionsUI = function () {
    const block = document.getElementById('s5s6ReportOptionsBlock');
    if (!block) return;

    const cfg = this.getS5S6Config();
    const stats = this.computeS5S6LiveStats(cfg);
    const esc = v => this.escapeReportHtml(v);
    const tab = cfg.activeEditorTab || 'school';
    const sc = cfg.school;
    const bd = cfg.buildings;
    const fc = cfg.facilities;
    const ov = cfg.overrides;
    const nr = cfg.narrative;

    const sheetOptionsHtml = S5S6_SHEET_DEFS.map(d =>
      `<option value="${d.id}" ${cfg.selectedSheet === d.id ? 'selected' : ''}>${esc(d.shortName)}</option>`
    ).join('');

    const pillGroups = [
      { id: 'all', label: 'ទាំងអស់', items: S5S6_SHEET_DEFS.filter(d => d.id === 'ALL') },
      { id: 'student', label: 'ស្ថិតិសិស្ស', items: S5S6_SHEET_DEFS.filter(d => d.group === 'student') },
      { id: 'infra', label: 'អគារ & សម្ភារៈ', items: S5S6_SHEET_DEFS.filter(d => d.group === 'infra') },
      { id: 'staff', label: 'បុគ្គលិក', items: S5S6_SHEET_DEFS.filter(d => d.group === 'staff') },
      { id: 'narrative', label: 'របាយការណ៍បវេសនកាល', items: S5S6_SHEET_DEFS.filter(d => d.group === 'narrative') }
    ];

    const numInput = (path, val, min = 0, extra = '') =>
      `<input type="number" class="s5s6-input s5s6-num" data-s5s6-path="${path}" value="${esc(val ?? 0)}" min="${min}" ${extra}>`;
    const txtInput = (path, val, ph = '') =>
      `<input type="text" class="s5s6-input" data-s5s6-path="${path}" value="${esc(val ?? '')}" placeholder="${esc(ph)}">`;

    // Build tab content HTML
    let tabBodyHtml = '';
    if (tab === 'school') {
      tabBodyHtml = `
        <div class="s5s6-form-grid">
          <div class="s5s6-field"><label>ខេត្ត / រាជធានី</label>${txtInput('school.province', sc.province)}</div>
          <div class="s5s6-field"><label>មន្ទីរអប់រំ</label>${txtInput('school.department', sc.department)}</div>
          <div class="s5s6-field"><label>ឈ្មោះគ្រឹះស្ថានសិក្សា (ពេញ)</label>${txtInput('school.fullName', sc.fullName)}</div>
          <div class="s5s6-field"><label>ឈ្មោះសាលា (កាត់ - ឧ.១)</label>${txtInput('school.shortName', sc.shortName)}</div>
          <div class="s5s6-field"><label>លេខកូដសាលា (EMIS)</label>${txtInput('school.schoolCode', sc.schoolCode)}</div>
          <div class="s5s6-field"><label>ឈ្មោះនាយក/នាយិកា</label>${txtInput('school.directorName', sc.directorName)}</div>
          <div class="s5s6-field"><label>ទូរសព្ទ (តេឡេក្រាម)</label>${txtInput('school.directorPhone', sc.directorPhone)}</div>
          <div class="s5s6-field"><label>អ៊ីមែលសាលា / នាយក</label>${txtInput('school.directorEmail', sc.directorEmail)}</div>
          <div class="s5s6-field"><label>ឈ្មោះក្រុង / ស្រុក</label>${txtInput('school.district', sc.district)}</div>
          <div class="s5s6-field"><label>ឈ្មោះឃុំ / សង្កាត់</label>${txtInput('school.commune', sc.commune)}</div>
          <div class="s5s6-field"><label>ឈ្មោះភូមិ</label>${txtInput('school.village', sc.village)}</div>
          <div class="s5s6-field"><label>ប្រកាសបើកសាលាលេខ</label>${txtInput('school.proclamationNo', sc.proclamationNo, 'ឧ. ១២៣ អយក.ប្រក')}</div>
          <div class="s5s6-field"><label>ចុះថ្ងៃខែឆ្នាំប្រកាស</label>${txtInput('school.proclamationDate', sc.proclamationDate, 'ឧ. ០១ កញ្ញា ២០០០')}</div>
          <div class="s5s6-field"><label>ចម្ងាយទៅ ការិ.អយក (គ.ម)</label>${numInput('school.distToDoe', sc.distToDoe, 0, 'step="0.1"')}</div>
          <div class="s5s6-field"><label>ចម្ងាយទៅ មន្ទីរ អយក (គ.ម)</label>${numInput('school.distToPoe', sc.distToPoe, 0, 'step="0.1"')}</div>
          <div class="s5s6-field"><label>ចម្ងាយទៅ សាលាស្រុក (គ.ម)</label>${numInput('school.distToDistrictHall', sc.distToDistrictHall, 0, 'step="0.1"')}</div>
          <div class="s5s6-field"><label>ចម្ងាយទៅ សាលាឃុំ (គ.ម)</label>${numInput('school.distToCommuneHall', sc.distToCommuneHall, 0, 'step="0.1"')}</div>
          <div class="s5s6-field"><label>ចំនួនបន្ទប់សរុប (ឧ.២(1))</label>${numInput('school.totalRooms', sc.totalRooms)}</div>
          <div class="s5s6-field"><label>ចំនួនបន្ទប់រៀនដំណើរការ (ឧ.២(1))</label>${numInput('school.teachingRooms', sc.teachingRooms)}</div>
        </div>`;
    } else if (tab === 'buildings') {
      tabBodyHtml = `
        <div class="s5s6-subhead">ឧបសម្ព័ន្ធទី៨ — ស្ថានភាពអគារសិក្សា និងអគារសាងសង់ថ្មី</div>
        <div class="s5s6-form-grid">
          <div class="s5s6-field"><label>អគារសរុប (ខ្នង)</label>${numInput('buildings.totalBlocks', bd.totalBlocks)}</div>
          <div class="s5s6-field"><label>បន្ទប់សរុប (បន្ទប់)</label>${numInput('buildings.totalRooms', bd.totalRooms)}</div>
          <div class="s5s6-field"><label>កំពុងប្រើ (ខ្នង)</label>${numInput('buildings.inUseBlocks', bd.inUseBlocks)}</div>
          <div class="s5s6-field"><label>កំពុងប្រើ (បន្ទប់)</label>${numInput('buildings.inUseRooms', bd.inUseRooms)}</div>
          <div class="s5s6-field"><label>មិនប្រើ/ទ្រុឌទ្រោម (ខ្នង)</label>${numInput('buildings.dilapidatedBlocks', bd.dilapidatedBlocks)}</div>
          <div class="s5s6-field"><label>មិនប្រើ/ទ្រុឌទ្រោម (បន្ទប់)</label>${numInput('buildings.dilapidatedRooms', bd.dilapidatedRooms)}</div>
          <div class="s5s6-field"><label>សាងសង់ថ្មី (ខ្នង)</label>${numInput('buildings.newBlocks', bd.newBlocks)}</div>
          <div class="s5s6-field"><label>សាងសង់ថ្មី (បន្ទប់)</label>${numInput('buildings.newRooms', bd.newRooms)}</div>
          <div class="s5s6-field"><label>ថវិកាសាងសង់ថ្មី (រៀល)</label>${numInput('buildings.newCostRiel', bd.newCostRiel)}</div>
          <div class="s5s6-field"><label>ថវិកាសាងសង់ថ្មី (ដុល្លារ)</label>${numInput('buildings.newCostUsd', bd.newCostUsd)}</div>
          <div class="s5s6-field"><label>ប្រភពថវិកាសាងសង់ថ្មី</label>${txtInput('buildings.newSource', bd.newSource)}</div>
        </div>
        <div class="s5s6-subhead">ឧបសម្ព័ន្ធទី៩ — ការជួសជុលអគារសិក្សា</div>
        <div class="s5s6-form-grid">
          <div class="s5s6-field"><label>បានជួសជុល (ខ្នង)</label>${numInput('buildings.repairedBlocks', bd.repairedBlocks)}</div>
          <div class="s5s6-field"><label>បានជួសជុល (បន្ទប់)</label>${numInput('buildings.repairedRooms', bd.repairedRooms)}</div>
          <div class="s5s6-field"><label>ចំណាយជួសជុល (រៀល)</label>${numInput('buildings.repairCostRiel', bd.repairCostRiel)}</div>
          <div class="s5s6-field"><label>ប្រភពថវិកា / ម្ចាស់ជំនួយ</label>${txtInput('buildings.repairSource', bd.repairSource)}</div>
        </div>
        <div class="s5s6-subhead">ឧបសម្ព័ន្ធទី១៨ — អគារសិក្សាតាមម្ចាស់ជំនួយ (អគារទាំងអស់)</div>
        <div class="s5s6-mini-table-wrap">
          <table class="s5s6-mini-table">
            <thead>
              <tr>
                <th>ប្រភពសាងសង់</th>
                <th>សរុប (ខ្នង)</th><th>សរុប (បន្ទប់)</th>
                <th>កំពុងប្រើ (ខ្នង)</th><th>កំពុងប្រើ (បន្ទប់)</th>
                <th>សល់ (ខ្នង)</th><th>សល់ (បន្ទប់)</th>
                <th>ទ្រុឌទ្រោម (ខ្នង)</th><th>ទ្រុឌទ្រោម (បន្ទប់)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>ក្រសួង អយក</td>
                <td>${numInput('buildings.moeysTotalB', bd.moeysTotalB)}</td><td>${numInput('buildings.moeysTotalR', bd.moeysTotalR)}</td>
                <td>${numInput('buildings.moeysUseB', bd.moeysUseB)}</td><td>${numInput('buildings.moeysUseR', bd.moeysUseR)}</td>
                <td>${numInput('buildings.moeysUnusedB', bd.moeysUnusedB)}</td><td>${numInput('buildings.moeysUnusedR', bd.moeysUnusedR)}</td>
                <td>${numInput('buildings.moeysDilapB', bd.moeysDilapB)}</td><td>${numInput('buildings.moeysDilapR', bd.moeysDilapR)}</td>
              </tr>
              <tr>
                <td>សប្បុរសជន / អង្គការ</td>
                <td>${numInput('buildings.ngoTotalB', bd.ngoTotalB)}</td><td>${numInput('buildings.ngoTotalR', bd.ngoTotalR)}</td>
                <td>${numInput('buildings.ngoUseB', bd.ngoUseB)}</td><td>${numInput('buildings.ngoUseR', bd.ngoUseR)}</td>
                <td>${numInput('buildings.ngoUnusedB', bd.ngoUnusedB)}</td><td>${numInput('buildings.ngoUnusedR', bd.ngoUnusedR)}</td>
                <td>${numInput('buildings.ngoDilapB', bd.ngoDilapB)}</td><td>${numInput('buildings.ngoDilapR', bd.ngoDilapR)}</td>
              </tr>
              <tr>
                <td>ថ្នាក់ដឹកនាំរដ្ឋាភិបាល</td>
                <td>${numInput('buildings.govTotalB', bd.govTotalB)}</td><td>${numInput('buildings.govTotalR', bd.govTotalR)}</td>
                <td>${numInput('buildings.govUseB', bd.govUseB)}</td><td>${numInput('buildings.govUseR', bd.govUseR)}</td>
                <td>${numInput('buildings.govUnusedB', bd.govUnusedB)}</td><td>${numInput('buildings.govUnusedR', bd.govUnusedR)}</td>
                <td>${numInput('buildings.govDilapB', bd.govDilapB)}</td><td>${numInput('buildings.govDilapR', bd.govDilapR)}</td>
              </tr>
            </tbody>
          </table>
        </div>`;
    } else if (tab === 'facilities') {
      tabBodyHtml = `
        <div class="s5s6-subhead">ឧបសម្ព័ន្ធទី១០ — បណ្ណាល័យ បន្ទប់ពិសោធន៍ កុំព្យូទ័រ និងថាមពល (1=មាន, 0=គ្មាន)</div>
        <div class="s5s6-form-grid">
          <div class="s5s6-field"><label>បណ្ណាល័យ (មាន/ប្រើ/មិនប្រើ)</label><div class="s5s6-triple">${numInput('facilities.libHas', fc.libHas)}${numInput('facilities.libUse', fc.libUse)}${numInput('facilities.libUnused', fc.libUnused)}</div></div>
          <div class="s5s6-field"><label>បន្ទប់ពិសោធន៍ (មាន/ប្រើ/មិនប្រើ)</label><div class="s5s6-triple">${numInput('facilities.labHas', fc.labHas)}${numInput('facilities.labUse', fc.labUse)}${numInput('facilities.labUnused', fc.labUnused)}</div></div>
          <div class="s5s6-field"><label>បន្ទប់កុំព្យូទ័រ (មាន/ប្រើ/មិនប្រើ)</label><div class="s5s6-triple">${numInput('facilities.compRoomHas', fc.compRoomHas)}${numInput('facilities.compRoomUse', fc.compRoomUse)}${numInput('facilities.compRoomUnused', fc.compRoomUnused)}</div></div>
          <div class="s5s6-field"><label>ចំនួនកុំព្យូទ័រ (សរុប/ប្រើ/ខូច)</label><div class="s5s6-triple">${numInput('facilities.compTotal', fc.compTotal)}${numInput('facilities.compUse', fc.compUse)}${numInput('facilities.compUnused', fc.compUnused)}</div></div>
          <div class="s5s6-field"><label>ម៉ាស៊ីនភ្លើង (0/1)</label>${numInput('facilities.powerGenerator', fc.powerGenerator)}</div>
          <div class="s5s6-field"><label>អគ្គិសនីរដ្ឋ (0/1)</label>${numInput('facilities.powerElectricity', fc.powerElectricity)}</div>
          <div class="s5s6-field"><label>ថាមពលព្រះអាទិត្យ (0/1)</label>${numInput('facilities.powerSolar', fc.powerSolar)}</div>
          <div class="s5s6-field"><label>អាគុយ (0/1)</label>${numInput('facilities.powerBattery', fc.powerBattery)}</div>
        </div>
        <div class="s5s6-subhead">ឧបសម្ព័ន្ធទី១១ — ទីលានកីឡា (1=មាន, 0=គ្មាន) និងចំនួនសម្ភារៈកីឡា</div>
        <div class="s5s6-form-grid">
          <div class="s5s6-field"><label>ទីលានបាល់ទាត់</label>${numInput('facilities.fieldFootball', fc.fieldFootball)}</div>
          <div class="s5s6-field"><label>ទីលានបាល់ទះ</label>${numInput('facilities.fieldVolleyball', fc.fieldVolleyball)}</div>
          <div class="s5s6-field"><label>ទីលានបាល់បោះ</label>${numInput('facilities.fieldBasketball', fc.fieldBasketball)}</div>
          <div class="s5s6-field"><label>ឡើងខ្សែពួរ</label>${numInput('facilities.fieldRope', fc.fieldRope)}</div>
          <div class="s5s6-field"><label>លោតកម្ពស់</label>${numInput('facilities.fieldHighJump', fc.fieldHighJump)}</div>
          <div class="s5s6-field"><label>លោតចម្ងាយ</label>${numInput('facilities.fieldLongJump', fc.fieldLongJump)}</div>
          <div class="s5s6-field"><label>អាងហែលទឹក</label>${numInput('facilities.fieldPool', fc.fieldPool)}</div>
          <div class="s5s6-field"><label>សម្ភារៈ៖ បាល់ទាត់</label>${numInput('facilities.eqFootball', fc.eqFootball)}</div>
          <div class="s5s6-field"><label>សម្ភារៈ៖ បាល់ទះ</label>${numInput('facilities.eqVolleyball', fc.eqVolleyball)}</div>
          <div class="s5s6-field"><label>សម្ភារៈ៖ សំណាញ់</label>${numInput('facilities.eqNet', fc.eqNet)}</div>
          <div class="s5s6-field"><label>សម្ភារៈ៖ បាល់បោះ</label>${numInput('facilities.eqBasketball', fc.eqBasketball)}</div>
          <div class="s5s6-field"><label>សម្ភារៈ៖ ខ្សែពួរ</label>${numInput('facilities.eqRope', fc.eqRope)}</div>
          <div class="s5s6-field"><label>សម្ភារៈ៖ ដុំដែក</label>${numInput('facilities.eqShotput', fc.eqShotput)}</div>
          <div class="s5s6-field"><label>សម្ភារៈ៖ សី</label>${numInput('facilities.eqShuttlecock', fc.eqShuttlecock)}</div>
        </div>
        <div class="s5s6-subhead">ឧបសម្ព័ន្ធទី១៥ — បង្គន់អនាម័យ និងប្រភពទឹក • ឧបសម្ព័ន្ធទី១៦ — គ្រោះធម្មជាតិ</div>
        <div class="s5s6-form-grid">
          <div class="s5s6-field"><label>អគារបន្ទប់ទឹក (សរុប)</label>${numInput('facilities.toiletBuildings', fc.toiletBuildings)}</div>
          <div class="s5s6-field"><label>បង្គន់គ្រូ (ប្រើ / ខូច)</label><div class="s5s6-double">${numInput('facilities.teacherToiletUse', fc.teacherToiletUse)}${numInput('facilities.teacherToiletBroken', fc.teacherToiletBroken)}</div></div>
          <div class="s5s6-field"><label>បង្គន់សិស្ស (ប្រើ / ខូច)</label><div class="s5s6-double">${numInput('facilities.studentToiletUse', fc.studentToiletUse)}${numInput('facilities.studentToiletBroken', fc.studentToiletBroken)}</div></div>
          <div class="s5s6-field"><label>ទឹកម៉ាស៊ីន</label>${numInput('facilities.waterTap', fc.waterTap)}</div>
          <div class="s5s6-field"><label>អណ្តូងស្នប់</label>${numInput('facilities.waterPumpWell', fc.waterPumpWell)}</div>
          <div class="s5s6-field"><label>អណ្តូងជីក</label>${numInput('facilities.waterDugWell', fc.waterDugWell)}</div>
          <div class="s5s6-field"><label>ស្រះ</label>${numInput('facilities.waterPond', fc.waterPond)}</div>
          <div class="s5s6-field"><label>ទឹកស្អាត</label>${numInput('facilities.waterClean', fc.waterClean)}</div>
          <div class="s5s6-field"><label>ប្រព័ន្ធចម្រោះទឹកស្អាត</label>${numInput('facilities.waterFilter', fc.waterFilter)}</div>
          <div class="s5s6-field"><label>គ្រោះទឹកជំនន់ (0/1)</label>${numInput('facilities.disasterFlood', fc.disasterFlood)}</div>
          <div class="s5s6-field"><label>ខ្យល់ព្យុះ (0/1)</label>${numInput('facilities.disasterStorm', fc.disasterStorm)}</div>
          <div class="s5s6-field"><label>អគ្គិសភ័យ (0/1)</label>${numInput('facilities.disasterFire', fc.disasterFire)}</div>
          <div class="s5s6-field"><label>ផ្សេងៗ (បរិមាណខូចខាត)</label>${txtInput('facilities.disasterOther', fc.disasterOther)}</div>
        </div>`;
    } else if (tab === 'overrides') {
      const mkGradeOvRow = (label, togglePath, isManual, mapPrefix, ovMap, autoGetter) => `
        <div class="s5s6-ov-block">
          <div class="s5s6-ov-head">
            <strong>${label}</strong>
            <label class="s5s6-chk-inline">
              <input type="checkbox" data-s5s6-bool="${togglePath}" ${isManual ? 'checked' : ''}>
              <span>បញ្ចូល/កែសម្រួលដោយដៃ (បិទ = យកស្វ័យប្រវត្តិពីប្រព័ន្ធ)</span>
            </label>
          </div>
          <div class="s5s6-mini-table-wrap">
            <table class="s5s6-mini-table">
              <thead>
                <tr>
                  <th>ប្រភេទ</th>
                  ${S5S6_GRADE_NUMS.map(g => `<th colspan="2">${S5S6_GRADE_LABELS[g]}</th>`).join('')}
                </tr>
                <tr>
                  <th></th>
                  ${S5S6_GRADE_NUMS.map(() => '<th>សរុប</th><th>ស្រី</th>').join('')}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>ស្វ័យប្រវត្តិ</td>
                  ${S5S6_GRADE_NUMS.map(g => {
                    const a = autoGetter(stats.grades[g]);
                    return `<td class="s5s6-auto-val">${a.t}</td><td class="s5s6-auto-val">${a.f}</td>`;
                  }).join('')}
                </tr>
                ${isManual ? `
                <tr>
                  <td>កែដោយដៃ</td>
                  ${S5S6_GRADE_NUMS.map(g => {
                    const cur = (ovMap && ovMap[g]) || { t: 0, f: 0 };
                    return `<td>${numInput(`${mapPrefix}.${g}.t`, cur.t)}</td><td>${numInput(`${mapPrefix}.${g}.f`, cur.f)}</td>`;
                  }).join('')}
                </tr>` : ''}
              </tbody>
            </table>
          </div>
        </div>`;

      tabBodyHtml = `
        <div class="s5s6-info-banner">
          <i class="ri-information-line"></i>
          <span>ស្ថិតិ <strong>ឧបសម្ព័ន្ធទី២, ២(1), ៣, ៧, ១២, ១៧, ១៩, ២០, ២១</strong> ត្រូវបានគណនាស្វ័យប្រវត្តិពីបញ្ជីសិស្ស និងបុគ្គលិកសិក្សាក្នុងប្រព័ន្ធ។ អ្នកអាចកែសម្រួលតួលេខខាងក្រោមបានប្រសិនបើមានទិន្នន័យប្រៀបធៀបឆ្នាំចាស់ (ដូចជា សិស្សបោះបង់តាមរូបមន្ត X'' ឬ ថ្នាក់ភាសាបារាំង/ពីរភាសា)។</span>
        </div>
        ${mkGradeOvRow('ឧបសម្ព័ន្ធទី៤ — សិស្សបោះបង់ការសិក្សា', 'overrides.useManualDropout', ov.useManualDropout, 'overrides.dropout', ov.dropout, g => ({ t: g.autoDropTotal, f: g.autoDropFemale }))}
        ${mkGradeOvRow('ឧបសម្ព័ន្ធទី៥ — សិស្សផ្ទេរចូល', 'overrides.useManualTransferIn', ov.useManualTransferIn, 'overrides.transferIn', ov.transferIn, g => ({ t: g.autoTrInTotal, f: g.autoTrInFemale }))}
        ${mkGradeOvRow('ឧបសម្ព័ន្ធទី៦ — សិស្សផ្ទេរចេញ', 'overrides.useManualTransferOut', ov.useManualTransferOut, 'overrides.transferOut', ov.transferOut, g => ({ t: g.autoTrOutTotal, f: g.autoTrOutFemale }))}
        <div class="s5s6-ov-block">
          <div class="s5s6-ov-head">
            <strong>ឧបសម្ព័ន្ធទី១៣ & ១៤ — ភាសាបារាំង និងថ្នាក់ពីរភាសា</strong>
            <div style="display:flex; gap:14px; flex-wrap:wrap;">
              <label class="s5s6-chk-inline"><input type="checkbox" data-s5s6-bool="overrides.useManualFrench" ${ov.useManualFrench ? 'checked' : ''}><span>មានថ្នាក់ភាសាបារាំង</span></label>
              <label class="s5s6-chk-inline"><input type="checkbox" data-s5s6-bool="overrides.useManualBilingual" ${ov.useManualBilingual ? 'checked' : ''}><span>មានថ្នាក់ពីរភាសា</span></label>
            </div>
          </div>
          ${(ov.useManualFrench || ov.useManualBilingual) ? `
          <div class="s5s6-mini-table-wrap">
            <table class="s5s6-mini-table">
              <thead><tr><th>កម្មវិធី</th>${S5S6_GRADE_NUMS.map(g => `<th colspan="3">${S5S6_GRADE_LABELS[g]} (ថ្នាក់/សរុប/ស្រី)</th>`).join('')}</tr></thead>
              <tbody>
                ${ov.useManualFrench ? `<tr><td>ភាសាបារាំង</td>${S5S6_GRADE_NUMS.map(g => {
                  const cur = (ov.french && ov.french[g]) || { c: 0, t: 0, f: 0 };
                  return `<td>${numInput(`overrides.french.${g}.c`, cur.c)}</td><td>${numInput(`overrides.french.${g}.t`, cur.t)}</td><td>${numInput(`overrides.french.${g}.f`, cur.f)}</td>`;
                }).join('')}</tr>` : ''}
                ${ov.useManualBilingual ? `<tr><td>ពីរភាសា</td>${S5S6_GRADE_NUMS.map(g => {
                  const cur = (ov.bilingual && ov.bilingual[g]) || { c: 0, t: 0, f: 0 };
                  return `<td>${numInput(`overrides.bilingual.${g}.c`, cur.c)}</td><td>${numInput(`overrides.bilingual.${g}.t`, cur.t)}</td><td>${numInput(`overrides.bilingual.${g}.f`, cur.f)}</td>`;
                }).join('')}</tr>` : ''}
              </tbody>
            </table>
          </div>` : ''}
        </div>`;
    } else if (tab === 'narrative') {
      const py = nr.prevYearHighSchool || {};
      const pyl = nr.prevYearLower || {};
      const pyu = nr.prevYearUpper || {};
      const ed = nr.examDiploma || {};
      const eb = nr.examBacII || {};
      tabBodyHtml = `
        <div class="s5s6-subhead">២.២ ពិធីបើកបវេសនកាល និងចាប់ផ្តើមដំណើរការសិក្សា</div>
        <div class="s5s6-form-grid">
          <div class="s5s6-field"><label>ថ្ងៃបើកបវេសនកាល</label>${txtInput('narrative.openingDay', nr.openingDay)}</div>
          <div class="s5s6-field"><label>ខែបើកបវេសនកាល</label>${txtInput('narrative.openingMonth', nr.openingMonth)}</div>
          <div class="s5s6-field"><label>ឆ្នាំបើកបវេសនកាល</label>${txtInput('narrative.openingYear', nr.openingYear)}</div>
          <div class="s5s6-field"><label>វេលាម៉ោង</label>${txtInput('narrative.openingTime', nr.openingTime)}</div>
          <div class="s5s6-field"><label>ចាប់ផ្តើមសិក្សាថ្ងៃទី</label>${txtInput('narrative.startStudyDay', nr.startStudyDay)}</div>
          <div class="s5s6-field"><label>ខែចាប់ផ្តើមសិក្សា</label>${txtInput('narrative.startStudyMonth', nr.startStudyMonth)}</div>
          <div class="s5s6-field"><label>ឆ្នាំចាប់ផ្តើមសិក្សា</label>${txtInput('narrative.startStudyYear', nr.startStudyYear)}</div>
        </div>
        <div class="s5s6-subhead">២.៣ & ២.៤ តួលេខឆ្នាំសិក្សាចាស់ (${esc(cfg.prevAcademicYear)}) ដើម្បីគណនា កើន/ថយ ស្វ័យប្រវត្តិ</div>
        <div class="s5s6-form-grid">
          <div class="s5s6-field"><label>អគារសិក្សាឆ្នាំចាស់ (ខ្នង)</label>${txtInput('narrative.prevYearHighSchool.blocks', py.blocks)}</div>
          <div class="s5s6-field"><label>បន្ទប់ឆ្នាំចាស់</label>${txtInput('narrative.prevYearHighSchool.rooms', py.rooms)}</div>
          <div class="s5s6-field"><label>ថ្នាក់រៀនសរុបឆ្នាំចាស់</label>${txtInput('narrative.prevYearHighSchool.classes', py.classes)}</div>
          <div class="s5s6-field"><label>សិស្សសរុបឆ្នាំចាស់ (សរុប / ស្រី)</label><div class="s5s6-double">${txtInput('narrative.prevYearHighSchool.studentsTotal', py.studentsTotal, 'សរុប')}${txtInput('narrative.prevYearHighSchool.studentsFemale', py.studentsFemale, 'ស្រី')}</div></div>
          <div class="s5s6-field"><label>បុគ្គលិកឆ្នាំចាស់ (សរុប / ស្រី)</label><div class="s5s6-double">${txtInput('narrative.prevYearHighSchool.staffTotal', py.staffTotal, 'សរុប')}${txtInput('narrative.prevYearHighSchool.staffFemale', py.staffFemale, 'ស្រី')}</div></div>
          <div class="s5s6-field"><label>បុគ្គលិកបង្រៀនឆ្នាំចាស់ (សរុប / ស្រី)</label><div class="s5s6-double">${txtInput('narrative.prevYearHighSchool.teachingTotal', py.teachingTotal, 'សរុប')}${txtInput('narrative.prevYearHighSchool.teachingFemale', py.teachingFemale, 'ស្រី')}</div></div>
          <div class="s5s6-field"><label>បឋមភូមិ ៧-៩ ឆ្នាំចាស់ (ថ្នាក់/សរុប/ស្រី)</label><div class="s5s6-triple">${txtInput('narrative.prevYearLower.classes', pyl.classes, 'ថ្នាក់')}${txtInput('narrative.prevYearLower.studentsTotal', pyl.studentsTotal, 'សរុប')}${txtInput('narrative.prevYearLower.studentsFemale', pyl.studentsFemale, 'ស្រី')}</div></div>
          <div class="s5s6-field"><label>ទុតិយភូមិ ១០-១២ ឆ្នាំចាស់ (ថ្នាក់/សរុប/ស្រី)</label><div class="s5s6-triple">${txtInput('narrative.prevYearUpper.classes', pyu.classes, 'ថ្នាក់')}${txtInput('narrative.prevYearUpper.studentsTotal', pyu.studentsTotal, 'សរុប')}${txtInput('narrative.prevYearUpper.studentsFemale', pyu.studentsFemale, 'ស្រី')}</div></div>
        </div>
        <div class="s5s6-subhead">២.៦ លទ្ធផលប្រឡងឆ្លងភូមិសិក្សា (ដាក់ពាក្យ / ជាប់ / ធ្លាក់)</div>
        <div class="s5s6-form-grid">
          <div class="s5s6-field"><label>បឋមភូមិ សរុប (ដាក់ពាក្យ/ជាប់/ធ្លាក់)</label><div class="s5s6-triple">${txtInput('narrative.examDiploma.appliedT', ed.appliedT, 'ដាក់ពាក្យ')}${txtInput('narrative.examDiploma.passedT', ed.passedT, 'ជាប់')}${txtInput('narrative.examDiploma.failedT', ed.failedT, 'ធ្លាក់')}</div></div>
          <div class="s5s6-field"><label>បឋមភូមិ ស្រី (ដាក់ពាក្យ/ជាប់/ធ្លាក់)</label><div class="s5s6-triple">${txtInput('narrative.examDiploma.appliedF', ed.appliedF, 'ដាក់ពាក្យ')}${txtInput('narrative.examDiploma.passedF', ed.passedF, 'ជាប់')}${txtInput('narrative.examDiploma.failedF', ed.failedF, 'ធ្លាក់')}</div></div>
          <div class="s5s6-field"><label>ទុតិយភូមិ សរុប (ដាក់ពាក្យ/ជាប់/ធ្លាក់)</label><div class="s5s6-triple">${txtInput('narrative.examBacII.appliedT', eb.appliedT, 'ដាក់ពាក្យ')}${txtInput('narrative.examBacII.passedT', eb.passedT, 'ជាប់')}${txtInput('narrative.examBacII.failedT', eb.failedT, 'ធ្លាក់')}</div></div>
          <div class="s5s6-field"><label>ទុតិយភូមិ ស្រី (ដាក់ពាក្យ/ជាប់/ធ្លាក់)</label><div class="s5s6-triple">${txtInput('narrative.examBacII.appliedF', eb.appliedF, 'ដាក់ពាក្យ')}${txtInput('narrative.examBacII.passedF', eb.passedF, 'ជាប់')}${txtInput('narrative.examBacII.failedF', eb.failedF, 'ធ្លាក់')}</div></div>
        </div>
        <div class="s5s6-subhead">៣–៧ ខ្លឹមសាររបាយការណ៍បវេសនកាល</div>
        <div class="s5s6-textarea-grid">
          <div class="s5s6-field"><label>៣. បញ្ហាប្រឈម</label><textarea class="s5s6-textarea" rows="2" data-s5s6-path="narrative.challenges">${esc(nr.challenges || '')}</textarea></div>
          <div class="s5s6-field"><label>៤. វិធានការដោះស្រាយ</label><textarea class="s5s6-textarea" rows="2" data-s5s6-path="narrative.solutions">${esc(nr.solutions || '')}</textarea></div>
          <div class="s5s6-field"><label>៥. សំណូមពរ</label><textarea class="s5s6-textarea" rows="2" data-s5s6-path="narrative.requests">${esc(nr.requests || '')}</textarea></div>
          <div class="s5s6-field"><label>៦. ទិសដៅសម្រាប់អនុវត្តក្នុងឆ្នាំសិក្សាថ្មី</label><textarea class="s5s6-textarea" rows="2" data-s5s6-path="narrative.directions">${esc(nr.directions || '')}</textarea></div>
          <div class="s5s6-field"><label>៧. សេចក្តីសន្និដ្ឋាន</label><textarea class="s5s6-textarea" rows="2" data-s5s6-path="narrative.conclusion">${esc(nr.conclusion || '')}</textarea></div>
        </div>`;
    }

    block.innerHTML = `
      <!-- Live KPI Summary Bar -->
      <div class="s5s6-kpi-strip">
        <div class="s5s6-kpi-card">
          <span class="s5s6-kpi-label">ថ្នាក់រៀនសរុប</span>
          <strong class="s5s6-kpi-val">${stats.totals.classes} <small>ថ្នាក់</small></strong>
          <span class="s5s6-kpi-sub">បឋមភូមិ ${stats.lowerTotals.classes} • ទុតិយភូមិ ${stats.upperTotals.classes}</span>
        </div>
        <div class="s5s6-kpi-card">
          <span class="s5s6-kpi-label">សិស្សសរុប / ស្រី</span>
          <strong class="s5s6-kpi-val">${stats.totals.total} <small>(ស្រី ${stats.totals.female})</small></strong>
          <span class="s5s6-kpi-sub">ថ្មី ${stats.totals.newTotal} • ត្រួត ${stats.totals.repTotal}</span>
        </div>
        <div class="s5s6-kpi-card">
          <span class="s5s6-kpi-label">បុគ្គលិកសិក្សា</span>
          <strong class="s5s6-kpi-val">${stats.staff.totalCount} <small>(ស្រី ${stats.staff.femaleCount})</small></strong>
          <span class="s5s6-kpi-sub">បង្រៀន ${stats.staff.teachingTotal} • មិនបង្រៀន ${stats.staff.nonTeachingTotal}</span>
        </div>
        <div class="s5s6-kpi-card">
          <span class="s5s6-kpi-label">អគារ / បន្ទប់រៀន</span>
          <strong class="s5s6-kpi-val">${bd.totalBlocks} ខ្នង / ${sc.totalRooms} បន្ទប់</strong>
          <span class="s5s6-kpi-sub">បន្ទប់រៀនដំណើរការ ${sc.teachingRooms}</span>
        </div>
      </div>

      <!-- Scope, Academic Year, Age Reference & Sheet Selector -->
      <div class="s5s6-controls-bar">
        <div class="s5s6-ctrl">
          <label>ប្រភេទរបាយការណ៍ (S5 / S6)</label>
          <select id="s5s6ScopeSelect" class="study-field-select">
            <option value="all" ${cfg.scope === 'all' ? 'selected' : ''}>S5 & S6 រួម (វិទ្យាល័យ ថ្នាក់ទី៧-១២)</option>
            <option value="s5" ${cfg.scope === 's5' ? 'selected' : ''}>S5 — មធ្យមសិក្សាបឋមភូមិ (ថ្នាក់ទី៧-៩)</option>
            <option value="s6" ${cfg.scope === 's6' ? 'selected' : ''}>S6 — មធ្យមសិក្សាទុតិយភូមិ (ថ្នាក់ទី១០-១២)</option>
          </select>
        </div>
        <div class="s5s6-ctrl">
          <label>ឆ្នាំសិក្សាបច្ចុប្បន្ន</label>
          <input type="text" id="s5s6AcademicYearInput" class="s5s6-input" value="${esc(cfg.academicYear)}">
        </div>
        <div class="s5s6-ctrl">
          <label>ឆ្នាំសិក្សាចាស់</label>
          <input type="text" id="s5s6PrevYearInput" class="s5s6-input" value="${esc(cfg.prevAcademicYear)}">
        </div>
        <div class="s5s6-ctrl">
          <label>ថ្ងៃគណនាអាយុ (ឧ.៣)</label>
          <input type="date" id="s5s6AgeRefDateInput" class="s5s6-input" value="${esc(cfg.ageRefDate)}">
        </div>
        <div class="s5s6-ctrl">
          <label>វិធីគណនាអាយុ</label>
          <select id="s5s6AgeModeSelect" class="study-field-select">
            <option value="exact" ${cfg.ageCalcMode !== 'year_diff' ? 'selected' : ''}>តាមថ្ងៃខែឆ្នាំកំណើត</option>
            <option value="year_diff" ${cfg.ageCalcMode === 'year_diff' ? 'selected' : ''}>តាមឆ្នាំកំណើត (ឆ្នាំ-ឆ្នាំ)</option>
          </select>
        </div>
        <div class="s5s6-ctrl s5s6-ctrl-wide">
          <label>ជ្រើសរើសឧបសម្ព័ន្ធ / ទម្រង់បង្ហាញ</label>
          <select id="s5s6SheetSelect" class="study-field-select">${sheetOptionsHtml}</select>
        </div>
      </div>

      <!-- Quick Sheet Pills -->
      <div class="s5s6-sheet-pills">
        ${pillGroups.map(g => `
          <div class="s5s6-pill-group">
            <span class="s5s6-pill-group-label">${g.label}៖</span>
            <div class="s5s6-pill-list">
              ${g.items.map(item => `
                <button type="button" class="s5s6-pill ${cfg.selectedSheet === item.id ? 'active' : ''}" data-s5s6-sheet="${item.id}" title="${esc(item.title)}">
                  ${esc(item.id === 'ALL' ? 'ទាំងអស់ (២៤)' : item.badge)}
                </button>`).join('')}
            </div>
          </div>`).join('')}
      </div>

      <!-- Editable Configuration Tabs -->
      <div class="s5s6-editor-box">
        <div class="s5s6-editor-tabs">
          <button type="button" class="s5s6-tab ${tab === 'school' ? 'active' : ''}" data-s5s6-tab="school"><i class="ri-school-line"></i> សាលា & បន្ទប់ (ឧ.១, ២(1))</button>
          <button type="button" class="s5s6-tab ${tab === 'buildings' ? 'active' : ''}" data-s5s6-tab="buildings"><i class="ri-building-2-line"></i> អគារសិក្សា (ឧ.៨, ៩, ១៨)</button>
          <button type="button" class="s5s6-tab ${tab === 'facilities' ? 'active' : ''}" data-s5s6-tab="facilities"><i class="ri-computer-line"></i> សម្ភារៈ & អនាម័យ (ឧ.១០, ១១, ១៥, ១៦)</button>
          <button type="button" class="s5s6-tab ${tab === 'overrides' ? 'active' : ''}" data-s5s6-tab="overrides"><i class="ri-sliders-line"></i> កែសម្រួលស្ថិតិ (ឧ.៤–៦, ១៣–១៤)</button>
          <button type="button" class="s5s6-tab ${tab === 'narrative' ? 'active' : ''}" data-s5s6-tab="narrative"><i class="ri-file-text-line"></i> របាយការណ៍បវេសនកាល</button>
        </div>
        <div class="s5s6-editor-body">${tabBodyHtml}</div>
        <div class="s5s6-editor-footer">
          <button type="button" class="btn btn-outline btn-sm" id="btnS5S6RefreshLive"><i class="ri-refresh-line"></i> ទាញទិន្នន័យសិស្ស/គ្រូឡើងវិញ</button>
          <button type="button" class="btn btn-primary btn-sm" id="btnS5S6SaveConfig"><i class="ri-save-line"></i> រក្សាទុកទិន្នន័យ S5, S6</button>
          <button type="button" class="btn btn-sm" id="btnS5S6ExportAllExcel" style="background:#15803d; color:#fff; border:none;"><i class="ri-file-excel-2-line"></i> នាំចេញ Excel ទាំងអស់ (២៤ Sheets)</button>
        </div>
      </div>
    `;

    this.bindS5S6OptionsEvents(block);
  };

  AppProto.setS5S6ConfigPath = function (path, rawValue, isBool = false, isNum = false) {
    const cfg = this.getS5S6Config();
    const parts = String(path).split('.');
    let obj = cfg;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (!obj[k] || typeof obj[k] !== 'object') obj[k] = {};
      obj = obj[k];
    }
    const lastKey = parts[parts.length - 1];
    if (isBool) {
      obj[lastKey] = Boolean(rawValue);
    } else if (isNum) {
      obj[lastKey] = rawValue === '' ? 0 : toArabicNum(rawValue, 0);
    } else {
      obj[lastKey] = String(rawValue ?? '');
    }
    // Keep totalRooms synced between school & buildings if edited
    if (path === 'school.totalRooms') {
      cfg.buildings.totalRooms = obj[lastKey];
    } else if (path === 'buildings.totalRooms') {
      cfg.school.totalRooms = obj[lastKey];
    }
  };

  AppProto.collectS5S6InputsFromDom = function () {
    const block = document.getElementById('s5s6ReportOptionsBlock');
    if (!block) return;
    const cfg = this.getS5S6Config();
    const scopeSel = block.querySelector('#s5s6ScopeSelect');
    if (scopeSel) cfg.scope = scopeSel.value || 'all';
    const ayInp = block.querySelector('#s5s6AcademicYearInput');
    if (ayInp) {
      cfg.academicYear = ayInp.value.trim() || '២០២៦-២០២៧';
      const yrMatch = cfg.academicYear.match(/([0-9០-៩]{4})/);
      if (yrMatch) cfg.reportYear = toKhmerDigits(yrMatch[1]);
    }
    const prevInp = block.querySelector('#s5s6PrevYearInput');
    if (prevInp) cfg.prevAcademicYear = prevInp.value.trim() || '២០២៥-២០២៦';
    const ageDate = block.querySelector('#s5s6AgeRefDateInput');
    if (ageDate && ageDate.value) cfg.ageRefDate = ageDate.value;
    const ageMode = block.querySelector('#s5s6AgeModeSelect');
    if (ageMode) cfg.ageCalcMode = ageMode.value || 'exact';
    const sheetSel = block.querySelector('#s5s6SheetSelect');
    if (sheetSel) cfg.selectedSheet = sheetSel.value || 'ALL';

    block.querySelectorAll('[data-s5s6-path]').forEach(el => {
      const path = el.getAttribute('data-s5s6-path');
      const isNum = el.type === 'number';
      this.setS5S6ConfigPath(path, el.value, false, isNum);
    });
    block.querySelectorAll('[data-s5s6-bool]').forEach(el => {
      const path = el.getAttribute('data-s5s6-bool');
      this.setS5S6ConfigPath(path, el.checked, true, false);
    });
  };

  AppProto.bindS5S6OptionsEvents = function (block) {
    const refreshPreviewIfOpen = () => {
      const pCard = document.getElementById('reportPreviewCard');
      if (pCard && pCard.style.display !== 'none') {
        this.previewReport({ scroll: false });
      }
    };

    const scopeSel = block.querySelector('#s5s6ScopeSelect');
    if (scopeSel) {
      scopeSel.addEventListener('change', () => {
        this.collectS5S6InputsFromDom();
        this.saveState(false, 400);
        this.renderS5S6OptionsUI();
        refreshPreviewIfOpen();
      });
    }

    const sheetSel = block.querySelector('#s5s6SheetSelect');
    if (sheetSel) {
      sheetSel.addEventListener('change', () => {
        this.collectS5S6InputsFromDom();
        this.saveState(false, 400);
        this.renderS5S6OptionsUI();
        refreshPreviewIfOpen();
      });
    }

    ['#s5s6AcademicYearInput', '#s5s6PrevYearInput', '#s5s6AgeRefDateInput', '#s5s6AgeModeSelect'].forEach(sel => {
      const el = block.querySelector(sel);
      if (el) {
        el.addEventListener('change', () => {
          this.collectS5S6InputsFromDom();
          this.saveState(false, 400);
          refreshPreviewIfOpen();
        });
      }
    });

    block.querySelectorAll('[data-s5s6-sheet]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.collectS5S6InputsFromDom();
        const cfg = this.getS5S6Config();
        cfg.selectedSheet = btn.getAttribute('data-s5s6-sheet') || 'ALL';
        this.saveState(false, 400);
        this.renderS5S6OptionsUI();
        this.previewReport({ scroll: false });
      });
    });

    block.querySelectorAll('[data-s5s6-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.collectS5S6InputsFromDom();
        const cfg = this.getS5S6Config();
        cfg.activeEditorTab = btn.getAttribute('data-s5s6-tab') || 'school';
        this.renderS5S6OptionsUI();
      });
    });

    block.querySelectorAll('[data-s5s6-path]').forEach(el => {
      el.addEventListener('change', () => {
        const path = el.getAttribute('data-s5s6-path');
        this.setS5S6ConfigPath(path, el.value, false, el.type === 'number');
        this.saveState(false, 600);
        refreshPreviewIfOpen();
      });
    });

    block.querySelectorAll('[data-s5s6-bool]').forEach(el => {
      el.addEventListener('change', () => {
        const path = el.getAttribute('data-s5s6-bool');
        this.setS5S6ConfigPath(path, el.checked, true, false);
        this.saveState(false, 400);
        this.renderS5S6OptionsUI();
        refreshPreviewIfOpen();
      });
    });

    const btnRefresh = block.querySelector('#btnS5S6RefreshLive');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', () => {
        this.collectS5S6InputsFromDom();
        this.renderS5S6OptionsUI();
        refreshPreviewIfOpen();
        this.showToast('បានធ្វើបច្ចុប្បន្នភាពស្ថិតិ S5, S6 ពីទិន្នន័យបច្ចុប្បន្នជោគជ័យ!', 'success');
      });
    }

    const btnSave = block.querySelector('#btnS5S6SaveConfig');
    if (btnSave) {
      btnSave.addEventListener('click', () => {
        this.collectS5S6InputsFromDom();
        this.saveState(true);
        this.renderS5S6OptionsUI();
        refreshPreviewIfOpen();
        this.showToast('បានរក្សាទុកទិន្នន័យរបាយការណ៍ S5, S6 ជោគជ័យ!', 'success');
      });
    }

    const btnExportAll = block.querySelector('#btnS5S6ExportAllExcel');
    if (btnExportAll) {
      btnExportAll.addEventListener('click', () => {
        this.collectS5S6InputsFromDom();
        const data = this.buildS5S6ReportData(this.getReportFilters(), 'ALL');
        this.exportS5S6Excel(data, true);
      });
    }
  };

  // =========================================================================
  // 5. Official MoEYS HTML Rendering for A4 Viewer, PDF Print, and Word
  // =========================================================================

  AppProto.buildS5S6SheetHeaderHtml = function (cfg, badgeText, mainTitle, options = {}) {
    const esc = v => this.escapeReportHtml(v);
    const sc = cfg.school || {};
    const divider = typeof this.getKhmerHeaderDivider === 'function' ? this.getKhmerHeaderDivider() : '';
    const schoolLine = options.overrideSchoolLine || sc.fullName || 'វិទ្យាល័យ២៨មករា';

    return `
      <div class="s5s6-doc-header" style="margin-bottom:8px;">
        <table style="width:100%; border-collapse:collapse; border:none; margin:0;">
          <tr style="border:none;">
            <td style="border:none; width:35%; vertical-align:top; text-align:left; font-family:'Khmer OS Muol Light','Moul',serif; font-size:9.5pt; line-height:1.55; padding:0;">
              <div>${esc(sc.province || 'ខេត្តសៀមរាប')}</div>
              <div>${esc(sc.department || 'មន្ទីរអប់រំ យុវជន និងកីឡា')}</div>
              <div>${esc(schoolLine)}</div>
            </td>
            <td style="border:none; width:40%; vertical-align:top; text-align:center; font-family:'Khmer OS Muol Light','Moul',serif; font-size:10.5pt; line-height:1.55; padding:0;">
              <div>ព្រះរាជាណាចក្រកម្ពុជា</div>
              <div>ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
              ${divider ? `<div style="margin-top:2px;"><img src="${divider}" style="height:12px; width:auto; max-width:150px; object-fit:contain;" alt=""></div>` : ''}
            </td>
            <td style="border:none; width:25%; vertical-align:top; text-align:right; font-family:'Khmer OS Muol Light','Moul',serif; font-size:9.5pt; padding:0;">
              ${badgeText ? `<div style="display:inline-block; padding:2px 8px; border:1px solid #0f172a; border-radius:4px;">${esc(badgeText)}</div>` : ''}
            </td>
          </tr>
        </table>
        <div style="text-align:center; font-family:'Khmer OS Muol Light','Moul',serif; font-size:10.5pt; margin:8px 0 6px; line-height:1.5;">
          ${esc(mainTitle)}
        </div>
      </div>`;
  };

  AppProto.buildS5S6SignFooterHtml = function (cfg, f, notes = [], options = {}) {
    const esc = v => this.escapeReportHtml(v);
    let dateLine = `ថ្ងៃទី.......... ខែ.......... ឆ្នាំ${cfg.reportYear || '២០២៦'}`;
    if (f && f.showDate && f.signDate) {
      const sol = typeof this.formatKhmerDocSolarDate === 'function'
        ? this.formatKhmerDocSolarDate(f.signDate, '')
        : '';
      if (sol) dateLine = sol;
    }
    const rightTitle = options.rightSigner || 'អ្នកធ្វើតារាង';
    const notesHtml = (notes && notes.length)
      ? `<div style="margin-top:8px; font-size:8.2pt; line-height:1.55; text-align:left;">
          ${notes.map((n, idx) => `<div>${idx === 0 ? '<strong>សម្គាល់៖</strong> ' : '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'}${esc(n)}</div>`).join('')}
        </div>`
      : '';

    return `
      <div style="margin-top:12px; page-break-inside:avoid; font-family:'Khmer OS Siemreap','Siemreap',sans-serif; font-size:9pt;">
        <table style="width:100%; border-collapse:collapse; border:none;">
          <tr style="border:none;">
            <td style="border:none; width:45%; text-align:center; vertical-align:top; padding-top:14px; line-height:1.6;">
              <div>បានឃើញ និងឯកភាព</div>
              <div style="font-family:'Khmer OS Muol Light','Moul',serif; font-size:9.5pt;">នាយកសាលា</div>
              <div style="height:44px;"></div>
            </td>
            <td style="border:none; width:10%;"></td>
            <td style="border:none; width:45%; text-align:center; vertical-align:top; line-height:1.6;">
              <div>${esc(dateLine)}</div>
              <div style="font-weight:700; margin-top:2px;">${esc(rightTitle)}</div>
              <div style="height:44px;"></div>
            </td>
          </tr>
        </table>
        ${notesHtml}
      </div>`;
  };

  AppProto.buildS5S6SingleSheetHtml = function (sheetId, data) {
    const esc = v => this.escapeReportHtml(v);
    const cfg = data.s5s6Config;
    const st = data.s5s6Stats;
    const f = data.filters || {};
    const sc = cfg.school;
    const bd = cfg.buildings;
    const fc = cfg.facilities;
    const nr = cfg.narrative;
    const ay = cfg.academicYear;
    const py = cfg.prevAcademicYear;
    const yr = cfg.reportYear;
    const def = S5S6_SHEET_DEFS.find(d => d.id === sheetId) || { badge: '', title: '', landscape: true };
    const noteArabic = '- សូមបំពេញទិន្នន័យជាលេខអារ៉ាប់ (0, 1, 2, 3, 4, 5, 6, 7, 8, 9)';
    const noteRooms = '- ចំនួនបន្ទប់រៀនគឺសំដៅបន្ទប់ដែលអាចដំណើរការបង្រៀន និងរៀន ( មិនរាប់បន្ទប់ទីចាត់ការ បន្ទប់ពិសោធន៍ បណ្ណាល័យ រោងជាង......)';

    const tblStyle = (fontSize = '8pt') =>
      `width:100%; border-collapse:collapse; font-size:${fontSize}; font-family:'Khmer OS Siemreap','Siemreap',sans-serif;`;
    const thSt = 'border:1px solid #000; padding:3px 2px; text-align:center; vertical-align:middle; background:#f1f5f9; font-weight:700;';
    const tdSt = 'border:1px solid #000; padding:3px 2px; text-align:center; vertical-align:middle;';
    const tdLeft = 'border:1px solid #000; padding:3px 5px; text-align:left; vertical-align:middle;';

    let body = '';
    let notes = [noteArabic];
    let title = `${def.title} ឆ្នាំសិក្សា${ay}`;

    switch (sheetId) {
      case 'app1': {
        title = `តារាងទីតាំង ចម្ងាយផ្លូវ នៃគ្រឹះស្ថានសិក្សា ក្នុង${sc.province || 'ខេត្តសៀមរាប'}`;
        notes = [];
        body = `
          <table class="doc-table" style="${tblStyle('8.5pt')}">
            <thead>
              <tr>
                <th style="${thSt}">គ្រឹះស្ថានសិក្សា</th>
                <th style="${thSt}">លេខកូដសាលា</th>
                <th style="${thSt}">ឈ្មោះនាយក</th>
                <th style="${thSt}">ទូរសព្ទ(តេឡេក្រាម)</th>
                <th style="${thSt}">អ៊ីមែល / ឈ្មោះក្រុង/ស្រុក</th>
                <th style="${thSt}">ឈ្មោះឃុំ/សង្កាត់</th>
                <th style="${thSt}">ឈ្មោះភូមិ</th>
                <th style="${thSt}">ចម្ងាយពីសាលា<br>ទៅការិ.អយក</th>
                <th style="${thSt}">ចម្ងាយពីសាលា<br>ទៅមន្ទីរ អយក</th>
                <th style="${thSt}">ចម្ងាយពីសាលា<br>ទៅសាលាស្រុក</th>
                <th style="${thSt}">ចម្ងាយពីសាលា<br>ទៅសាលាឃុំ</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt} font-weight:700;">${esc(sc.shortName)}</td>
                <td style="${tdSt}">${esc(sc.schoolCode)}</td>
                <td style="${tdSt}">${esc(sc.directorName)}</td>
                <td style="${tdSt}">${esc(sc.directorPhone)}</td>
                <td style="${tdSt}">${esc(sc.district)}${sc.directorEmail ? `<br><span style="font-size:7.5pt;">${esc(sc.directorEmail)}</span>` : ''}</td>
                <td style="${tdSt}">${esc(sc.commune)}</td>
                <td style="${tdSt}">${esc(sc.village)}</td>
                <td style="${tdSt}">${esc(sc.distToDoe)}</td>
                <td style="${tdSt}">${esc(sc.distToPoe)}</td>
                <td style="${tdSt}">${esc(sc.distToDistrictHall)}</td>
                <td style="${tdSt}">${esc(sc.distToCommuneHall)}</td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app2': {
        notes = [noteRooms, `- សិស្សថ្មី + សិស្សត្រួត = សិស្សចូលរៀនក្នុងឆ្នាំសិក្សា${ay}`, noteArabic];
        const cols = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        body = `
          <table class="doc-table" style="${tblStyle('6.6pt')}">
            <thead>
              <tr>
                ${cols.map(c => `<th colspan="5" style="${thSt}">${c.lbl}</th>`).join('')}
                <th rowspan="3" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                ${cols.map(() => `<th rowspan="2" style="${thSt}">ថ្នាក់</th><th colspan="2" style="${thSt}">សិស្សថ្មី</th><th colspan="2" style="${thSt}">សិស្សត្រួត</th>`).join('')}
              </tr>
              <tr>
                ${cols.map(() => `<th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th><th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                ${cols.map((c, idx) => {
                  const bold = idx === cols.length - 1 ? 'font-weight:700; background:#f8fafc;' : '';
                  return `<td style="${tdSt}${bold}">${c.d.classes}</td><td style="${tdSt}${bold}">${c.d.newTotal}</td><td style="${tdSt}${bold}">${c.d.newFemale}</td><td style="${tdSt}${bold}">${c.d.repTotal}</td><td style="${tdSt}${bold}">${c.d.repFemale}</td>`;
                }).join('')}
                <td style="${tdSt}"></td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app2_1': {
        notes = [noteRooms, `- សិស្សថ្មី + សិស្សត្រួត = សិស្សចូលរៀនក្នុងឆ្នាំសិក្សា${ay}`, noteArabic];
        const cols = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        body = `
          <table class="doc-table" style="${tblStyle('7.5pt')}">
            <thead>
              <tr>
                ${cols.map(c => `<th colspan="3" style="${thSt}">${c.lbl}</th>`).join('')}
                <th rowspan="3" style="${thSt}">ចំនួន<br>បន្ទប់<br>សរុប</th>
                <th rowspan="3" style="${thSt}">ចំនួន<br>បន្ទប់<br>រៀន</th>
                <th rowspan="3" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                ${cols.map(() => `<th rowspan="2" style="${thSt}">ថ្នាក់</th><th colspan="2" style="${thSt}">សិស្ស</th>`).join('')}
              </tr>
              <tr>
                ${cols.map(() => `<th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                ${cols.map((c, idx) => {
                  const bold = idx === cols.length - 1 ? 'font-weight:700; background:#f8fafc;' : '';
                  return `<td style="${tdSt}${bold}">${c.d.classes}</td><td style="${tdSt}${bold}">${c.d.total}</td><td style="${tdSt}${bold}">${c.d.female}</td>`;
                }).join('')}
                <td style="${tdSt} font-weight:700;">${sc.totalRooms}</td>
                <td style="${tdSt} font-weight:700;">${sc.teachingRooms}</td>
                <td style="${tdSt}"></td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app3': {
        const a = st.ageStats;
        notes = [noteArabic];
        if (a.unknownDobCount > 0) {
          notes.push(`- សម្គាល់៖ មានសិស្ស ${a.unknownDobCount} នាក់ មិនទាន់មានថ្ងៃខែឆ្នាំកំណើតក្នុងប្រព័ន្ធ`);
        }
        body = `
          <table class="doc-table" style="${tblStyle('7.8pt')}">
            <thead>
              <tr>
                <th colspan="8" style="${thSt}">ចំនួនសិស្សក្នុងមធ្យមសិក្សាបឋមភូមិ ( ថ្នាក់ទី៧ ដល់ទី៩ )</th>
                <th colspan="8" style="${thSt}">ចំនួនសិស្សក្នុងមធ្យមសិក្សាទុតិយភូមិ ( ថ្នាក់ទី១០ ដល់ទី១២ )</th>
                <th colspan="2" rowspan="2" style="${thSt}">សរុបរួម</th>
                <th rowspan="3" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                <th colspan="2" style="${thSt}">ក្រោមអាយុ១២ឆ្នាំ</th>
                <th colspan="2" style="${thSt}">ពីអាយុ១២-១៤ឆ្នាំ</th>
                <th colspan="2" style="${thSt}">ពីអាយុ១៥ឆ្នាំឡើង</th>
                <th colspan="2" style="${thSt}">សរុប</th>
                <th colspan="2" style="${thSt}">ក្រោមអាយុ១៥ឆ្នាំ</th>
                <th colspan="2" style="${thSt}">ពីអាយុ១៥-១៧ឆ្នាំ</th>
                <th colspan="2" style="${thSt}">ពីអាយុ១៨ឆ្នាំឡើង</th>
                <th colspan="2" style="${thSt}">សរុប</th>
              </tr>
              <tr>
                ${Array(9).fill(`<th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt}">${a.lowerUnder12T}</td><td style="${tdSt}">${a.lowerUnder12F}</td>
                <td style="${tdSt}">${a.lower12to14T}</td><td style="${tdSt}">${a.lower12to14F}</td>
                <td style="${tdSt}">${a.lower15PlusT}</td><td style="${tdSt}">${a.lower15PlusF}</td>
                <td style="${tdSt} font-weight:700; background:#f8fafc;">${a.lowerTotalT}</td><td style="${tdSt} font-weight:700; background:#f8fafc;">${a.lowerTotalF}</td>
                <td style="${tdSt}">${a.upperUnder15T}</td><td style="${tdSt}">${a.upperUnder15F}</td>
                <td style="${tdSt}">${a.upper15to17T}</td><td style="${tdSt}">${a.upper15to17F}</td>
                <td style="${tdSt}">${a.upper18PlusT}</td><td style="${tdSt}">${a.upper18PlusF}</td>
                <td style="${tdSt} font-weight:700; background:#f8fafc;">${a.upperTotalT}</td><td style="${tdSt} font-weight:700; background:#f8fafc;">${a.upperTotalF}</td>
                <td style="${tdSt} font-weight:700; background:#eef2ff;">${a.grandTotalT}</td><td style="${tdSt} font-weight:700; background:#eef2ff;">${a.grandTotalF}</td>
                <td style="${tdSt}">${a.unknownDobCount > 0 ? `ខ្វះថ្ងៃកំណើត: ${a.unknownDobCount}` : ''}</td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app4': {
        notes = ['- សិស្សបោះបង់ការសិក្សាគឺជាសិស្សដែលមិនបានបន្តការសិក្សា', noteArabic];
        const cols = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        body = `
          <table class="doc-table" style="${tblStyle('7.6pt')}">
            <thead>
              <tr>
                ${cols.map(c => `<th colspan="3" style="${thSt}">${c.lbl}</th>`).join('')}
                <th rowspan="3" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                ${cols.map(() => `<th rowspan="2" style="${thSt}">ថ្នាក់</th><th colspan="2" style="${thSt}">សិស្សបោះបង់</th>`).join('')}
              </tr>
              <tr>
                ${cols.map(() => `<th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                ${cols.map((c, idx) => {
                  const bold = idx === cols.length - 1 ? 'font-weight:700; background:#f8fafc;' : '';
                  return `<td style="${tdSt}${bold}">${c.d.classes}</td><td style="${tdSt}${bold}">${c.d.dropTotal}</td><td style="${tdSt}${bold}">${c.d.dropFemale}</td>`;
                }).join('')}
                <td style="${tdSt}"></td>
              </tr>
            </tbody>
          </table>
          <div style="margin-top:10px; padding:8px 12px; border:1px dashed #64748b; border-radius:4px; font-size:8pt; line-height:1.6;">
            <strong>រូបមន្តគណនារកចំនួនសិស្សបោះបង់ការសិក្សាពិតប្រាកដ៖</strong>
            &nbsp;&nbsp;Y = [ X - ( X' + X'' ) ] + Y' &nbsp;&nbsp;⇒&nbsp;&nbsp; <strong>X'' = X - Y + Y' - X'</strong><br>
            ដែល៖ X = សិស្សសរុបឆ្នាំសិក្សា${esc(py)} | Y = សិស្សសរុបឆ្នាំសិក្សា${esc(ay)} (Y = A + B + Y' ៖ A សិស្សឡើងថ្នាក់, B សិស្សត្រួតថ្នាក់, Y' សិស្សផ្ទេរចូល) | X' = សិស្សផ្ទេរចេញ | X'' = សិស្សបោះបង់ការសិក្សាពិតប្រាកដ
          </div>`;
        break;
      }

      case 'app5':
      case 'app6': {
        const isIn = sheetId === 'app5';
        const subLbl = isIn ? 'សិស្សផ្ទេរចូល' : 'សិស្សផ្ទេរចេញ';
        const tKey = isIn ? 'trInTotal' : 'trOutTotal';
        const fKey = isIn ? 'trInFemale' : 'trOutFemale';
        const cols = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        body = `
          <table class="doc-table" style="${tblStyle('8.2pt')}">
            <thead>
              <tr>
                ${cols.map(c => `<th colspan="2" style="${thSt}">${c.lbl}</th>`).join('')}
                <th rowspan="3" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                ${cols.map(() => `<th colspan="2" style="${thSt}">${subLbl}</th>`).join('')}
              </tr>
              <tr>
                ${cols.map(() => `<th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                ${cols.map((c, idx) => {
                  const bold = idx === cols.length - 1 ? 'font-weight:700; background:#f8fafc;' : '';
                  return `<td style="${tdSt}${bold}">${c.d[tKey]}</td><td style="${tdSt}${bold}">${c.d[fKey]}</td>`;
                }).join('')}
                <td style="${tdSt}"></td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app7': {
        const sm = st.streamSummary;
        body = `
          <table class="doc-table" style="${tblStyle('7.6pt')}">
            <thead>
              <tr>
                <th colspan="6" style="${thSt}">ថ្នាក់ទី១១</th>
                <th colspan="6" style="${thSt}">ថ្នាក់ទី១២</th>
                <th colspan="6" style="${thSt}">សរុប</th>
                <th colspan="3" rowspan="2" style="${thSt}">សរុបរួម</th>
                <th rowspan="3" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                <th colspan="3" style="${thSt}">ផ្នែកវិទ្យាសាស្ត្រ</th><th colspan="3" style="${thSt}">ផ្នែកវិទ្យាសាស្ត្រសង្គម</th>
                <th colspan="3" style="${thSt}">ផ្នែកវិទ្យាសាស្ត្រ</th><th colspan="3" style="${thSt}">ផ្នែកវិទ្យាសាស្ត្រសង្គម</th>
                <th colspan="3" style="${thSt}">ផ្នែកវិទ្យាសាស្ត្រ</th><th colspan="3" style="${thSt}">ផ្នែកវិទ្យាសាស្ត្រសង្គម</th>
              </tr>
              <tr>
                ${Array(7).fill(`<th style="${thSt}">ថ្នាក់</th><th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt}">${sm.g11SciC}</td><td style="${tdSt}">${sm.g11SciT}</td><td style="${tdSt}">${sm.g11SciF}</td>
                <td style="${tdSt}">${sm.g11SocC}</td><td style="${tdSt}">${sm.g11SocT}</td><td style="${tdSt}">${sm.g11SocF}</td>
                <td style="${tdSt}">${sm.g12SciC}</td><td style="${tdSt}">${sm.g12SciT}</td><td style="${tdSt}">${sm.g12SciF}</td>
                <td style="${tdSt}">${sm.g12SocC}</td><td style="${tdSt}">${sm.g12SocT}</td><td style="${tdSt}">${sm.g12SocF}</td>
                <td style="${tdSt} font-weight:700; background:#f8fafc;">${sm.sciTotalC}</td><td style="${tdSt} font-weight:700; background:#f8fafc;">${sm.sciTotalT}</td><td style="${tdSt} font-weight:700; background:#f8fafc;">${sm.sciTotalF}</td>
                <td style="${tdSt} font-weight:700; background:#f8fafc;">${sm.socTotalC}</td><td style="${tdSt} font-weight:700; background:#f8fafc;">${sm.socTotalT}</td><td style="${tdSt} font-weight:700; background:#f8fafc;">${sm.socTotalF}</td>
                <td style="${tdSt} font-weight:700; background:#eef2ff;">${sm.grandC}</td><td style="${tdSt} font-weight:700; background:#eef2ff;">${sm.grandT}</td><td style="${tdSt} font-weight:700; background:#eef2ff;">${sm.grandF}</td>
                <td style="${tdSt}"></td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app8': {
        body = `
          <table class="doc-table" style="${tblStyle('8.5pt')}">
            <thead>
              <tr>
                <th colspan="2" style="${thSt}">ចំនួនសរុប</th>
                <th colspan="2" style="${thSt}">កំពុងប្រើប្រាស់</th>
                <th colspan="2" style="${thSt}">មិនប្រើប្រាស់ទ្រុឌទ្រោម</th>
                <th colspan="2" style="${thSt}">សាងសង់ថ្មី(${esc(yr)})</th>
                <th colspan="2" style="${thSt}">ចំណាយថវិកា / គិតជា</th>
                <th rowspan="2" style="${thSt}">ប្រភពថវិកា</th>
                <th rowspan="2" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                <th style="${thSt}">ខ្នង</th><th style="${thSt}">បន្ទប់</th>
                <th style="${thSt}">ខ្នង</th><th style="${thSt}">បន្ទប់</th>
                <th style="${thSt}">ខ្នង</th><th style="${thSt}">បន្ទប់</th>
                <th style="${thSt}">ខ្នង</th><th style="${thSt}">បន្ទប់</th>
                <th style="${thSt}">រៀល</th><th style="${thSt}">ដុល្លារ</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt}">${bd.totalBlocks}</td><td style="${tdSt}">${bd.totalRooms}</td>
                <td style="${tdSt}">${bd.inUseBlocks}</td><td style="${tdSt}">${bd.inUseRooms}</td>
                <td style="${tdSt}">${bd.dilapidatedBlocks}</td><td style="${tdSt}">${bd.dilapidatedRooms}</td>
                <td style="${tdSt}">${bd.newBlocks}</td><td style="${tdSt}">${bd.newRooms}</td>
                <td style="${tdSt}">${bd.newCostRiel}</td><td style="${tdSt}">${bd.newCostUsd}</td>
                <td style="${tdSt}">${esc(bd.newSource)}</td><td style="${tdSt}">${esc(bd.newNote)}</td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app9': {
        body = `
          <table class="doc-table" style="${tblStyle('9pt')}">
            <thead>
              <tr>
                <th colspan="2" style="${thSt}">ចំនួនសរុបដែលមាន</th>
                <th colspan="2" style="${thSt}">ចំនួនបានជួសជុល(${esc(yr)})</th>
                <th rowspan="2" style="${thSt}">ចំណាយថវិកា ( គិតជារៀល )</th>
                <th rowspan="2" style="${thSt}">ប្រភពថវិកា ( ម្ចាស់ជំនួយ )</th>
                <th rowspan="2" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                <th style="${thSt}">ខ្នង</th><th style="${thSt}">បន្ទប់</th>
                <th style="${thSt}">ខ្នង</th><th style="${thSt}">បន្ទប់</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt}">${bd.totalBlocks}</td><td style="${tdSt}">${bd.totalRooms}</td>
                <td style="${tdSt}">${bd.repairedBlocks}</td><td style="${tdSt}">${bd.repairedRooms}</td>
                <td style="${tdSt}">${bd.repairCostRiel}</td>
                <td style="${tdSt}">${esc(bd.repairSource)}</td>
                <td style="${tdSt}">${esc(bd.repairNote)}</td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app10': {
        notes = ['- ប្រសិនបើមានឬប្រើប្រាស់ សូមបំពេញទិន្នន័យជាលេខអារ៉ាប់ (1), បើមិនមានឬមិនប្រើប្រាស់ សូមបំពេញលេខ (0)'];
        body = `
          <table class="doc-table" style="${tblStyle('7.8pt')}">
            <thead>
              <tr>
                <th colspan="3" style="${thSt}">បណ្ណាល័យ</th>
                <th colspan="3" style="${thSt}">បន្ទប់ពិសោធន៍</th>
                <th colspan="3" style="${thSt}">បន្ទប់កុំព្យូទ័រ</th>
                <th colspan="3" style="${thSt}">ចំនួនកុំព្យូទ័រ</th>
                <th colspan="4" style="${thSt}">ថាមពលប្រើប្រាស់</th>
              </tr>
              <tr>
                ${Array(4).fill(`<th style="${thSt}">មាន/គ្មាន</th><th style="${thSt}">ប្រើប្រាស់</th><th style="${thSt}">មិនប្រើប្រាស់</th>`).join('')}
                <th style="${thSt}">ម៉ាស៊ីនភ្លើង</th><th style="${thSt}">អគ្គិសនី</th><th style="${thSt}">ថាមពលព្រះអាទិត្យ</th><th style="${thSt}">អាគុយ</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt}">${fc.libHas}</td><td style="${tdSt}">${fc.libUse}</td><td style="${tdSt}">${fc.libUnused}</td>
                <td style="${tdSt}">${fc.labHas}</td><td style="${tdSt}">${fc.labUse}</td><td style="${tdSt}">${fc.labUnused}</td>
                <td style="${tdSt}">${fc.compRoomHas}</td><td style="${tdSt}">${fc.compRoomUse}</td><td style="${tdSt}">${fc.compRoomUnused}</td>
                <td style="${tdSt}">${fc.compTotal}</td><td style="${tdSt}">${fc.compUse}</td><td style="${tdSt}">${fc.compUnused}</td>
                <td style="${tdSt}">${fc.powerGenerator}</td><td style="${tdSt}">${fc.powerElectricity}</td><td style="${tdSt}">${fc.powerSolar}</td><td style="${tdSt}">${fc.powerBattery}</td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app11': {
        notes = [
          '- ទីលានកីឡា ប្រសិនបើមាន សូមបំពេញទិន្នន័យជាលេខអារ៉ាប់ (1), បើមិនមាន សូមបំពេញលេខ (0)',
          '- ចំនួនសម្ភារៈកីឡា បំពេញតាមចំនួនជាក់ស្តែង'
        ];
        body = `
          <table class="doc-table" style="${tblStyle('8pt')}">
            <thead>
              <tr>
                <th colspan="7" style="${thSt}">ទីលានកីឡា</th>
                <th colspan="7" style="${thSt}">ចំនួនសម្ភារៈកីឡា</th>
                <th rowspan="2" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                <th style="${thSt}">បាល់ទាត់</th><th style="${thSt}">បាល់ទះ</th><th style="${thSt}">បាល់បោះ</th><th style="${thSt}">ឡើងខ្សែពួរ</th><th style="${thSt}">លោតកម្ពស់</th><th style="${thSt}">លោតចម្ងាយ</th><th style="${thSt}">អាងហែលទឹក</th>
                <th style="${thSt}">បាល់ទាត់</th><th style="${thSt}">បាល់ទះ</th><th style="${thSt}">សំណាញ់</th><th style="${thSt}">បាល់បោះ</th><th style="${thSt}">ខ្សែពួរ</th><th style="${thSt}">ដុំដែក</th><th style="${thSt}">សី</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt}">${fc.fieldFootball}</td><td style="${tdSt}">${fc.fieldVolleyball}</td><td style="${tdSt}">${fc.fieldBasketball}</td><td style="${tdSt}">${fc.fieldRope}</td><td style="${tdSt}">${fc.fieldHighJump}</td><td style="${tdSt}">${fc.fieldLongJump}</td><td style="${tdSt}">${fc.fieldPool}</td>
                <td style="${tdSt}">${fc.eqFootball}</td><td style="${tdSt}">${fc.eqVolleyball}</td><td style="${tdSt}">${fc.eqNet}</td><td style="${tdSt}">${fc.eqBasketball}</td><td style="${tdSt}">${fc.eqRope}</td><td style="${tdSt}">${fc.eqShotput}</td><td style="${tdSt}">${fc.eqShuttlecock}</td>
                <td style="${tdSt}">${esc(fc.sportNote)}</td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app12':
      case 'app13':
      case 'app14': {
        const prefix = sheetId === 'app12' ? 'eng' : (sheetId === 'app13' ? 'fr' : 'bi');
        const cK = `${prefix}Classes`, tK = `${prefix}Total`, fK = `${prefix}Female`;
        const cols = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        body = `
          <table class="doc-table" style="${tblStyle('7.8pt')}">
            <thead>
              <tr>
                ${cols.map(c => `<th colspan="3" style="${thSt}">${c.lbl}</th>`).join('')}
                <th rowspan="2" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                ${cols.map(() => `<th style="${thSt}">ថ្នាក់</th><th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                ${cols.map((c, idx) => {
                  const bold = idx === cols.length - 1 ? 'font-weight:700; background:#f8fafc;' : '';
                  return `<td style="${tdSt}${bold}">${c.d[cK]}</td><td style="${tdSt}${bold}">${c.d[tK]}</td><td style="${tdSt}${bold}">${c.d[fK]}</td>`;
                }).join('')}
                <td style="${tdSt}"></td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app15': {
        notes = ['- សូមបំពេញទិន្នន័យជាលេខអារ៉ាប់តាមចំនួនជាក់ស្តែង (0, 1, 2, 3, 4, 5, 6, 7, 8, 9) សូមបំពេញជាចំនួន ដោយមិនប្រើធិច'];
        const tTot = toArabicNum(fc.teacherToiletUse) + toArabicNum(fc.teacherToiletBroken);
        const sTot = toArabicNum(fc.studentToiletUse) + toArabicNum(fc.studentToiletBroken);
        const allTot = tTot + sTot;
        const allBroken = toArabicNum(fc.teacherToiletBroken) + toArabicNum(fc.studentToiletBroken);
        body = `
          <table class="doc-table" style="${tblStyle('7.8pt')}">
            <thead>
              <tr>
                <th style="${thSt}">អគារបន្ទប់ទឹក</th>
                <th colspan="2" style="${thSt}">ចំនួនបន្ទប់ទឹក</th>
                <th colspan="3" style="${thSt}">បង្គន់អនាម័យសម្រាប់គ្រូ</th>
                <th colspan="3" style="${thSt}">បង្គន់អនាម័យសម្រាប់សិស្ស</th>
                <th colspan="6" style="${thSt}">ប្រភពទឹក</th>
                <th rowspan="2" style="${thSt}">បរិយាយ</th>
              </tr>
              <tr>
                <th style="${thSt}">សរុប</th>
                <th style="${thSt}">សរុប</th><th style="${thSt}">ខូច</th>
                <th style="${thSt}">កំពុងប្រើប្រាស់</th><th style="${thSt}">ខូច</th><th style="${thSt}">សរុប</th>
                <th style="${thSt}">កំពុងប្រើប្រាស់</th><th style="${thSt}">ខូច</th><th style="${thSt}">សរុប</th>
                <th style="${thSt}">ទឹកម៉ាស៊ីន</th><th style="${thSt}">អណ្តូងស្នប់</th><th style="${thSt}">អណ្តូងជីក</th><th style="${thSt}">ស្រះ</th><th style="${thSt}">ទឹកស្អាត</th><th style="${thSt}">ប្រព័ន្ធចម្រោះទឹកស្អាត</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt}">${fc.toiletBuildings}</td>
                <td style="${tdSt} font-weight:700;">${allTot}</td><td style="${tdSt}">${allBroken}</td>
                <td style="${tdSt}">${fc.teacherToiletUse}</td><td style="${tdSt}">${fc.teacherToiletBroken}</td><td style="${tdSt} font-weight:700;">${tTot}</td>
                <td style="${tdSt}">${fc.studentToiletUse}</td><td style="${tdSt}">${fc.studentToiletBroken}</td><td style="${tdSt} font-weight:700;">${sTot}</td>
                <td style="${tdSt}">${fc.waterTap}</td><td style="${tdSt}">${fc.waterPumpWell}</td><td style="${tdSt}">${fc.waterDugWell}</td><td style="${tdSt}">${fc.waterPond}</td><td style="${tdSt}">${fc.waterClean}</td><td style="${tdSt}">${fc.waterFilter}</td>
                <td style="${tdSt}">${esc(fc.sanitationNote)}</td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app16': {
        notes = ['- ប្រសិនបើមាន សូមបំពេញទិន្នន័យជាលេខអារ៉ាប់ (1), បើមិនមាន សូមបំពេញលេខ (0)'];
        body = `
          <table class="doc-table" style="${tblStyle('9.5pt')}">
            <thead>
              <tr>
                <th style="${thSt}">ឈ្មោះសាលា</th>
                <th style="${thSt}">គ្រោះទឹកជំនន់</th>
                <th style="${thSt}">ខ្យល់ព្យុះ</th>
                <th style="${thSt}">អគ្គិសភ័យ</th>
                <th style="${thSt}">ផ្សេងៗ ( បរិមាណខូចខាត )</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt} font-weight:700;">${esc(sc.shortName)}</td>
                <td style="${tdSt}">${fc.disasterFlood}</td>
                <td style="${tdSt}">${fc.disasterStorm}</td>
                <td style="${tdSt}">${fc.disasterFire}</td>
                <td style="${tdSt}">${esc(fc.disasterOther)}</td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app17': {
        const s17 = st.staff.app17;
        notes = ['បញ្ជាក់ៈ ត្រង់ផ្សេងៗ សូមបំពេញ ( ចូលនិវត្តន៍ គ្រូថ្មី ព្យួរឈ្មោះ លំហែមាតុភាព ឬឈឺរ៉ាំរ៉ៃ )'];
        const cells = [
          s17.total.upper.t, s17.total.upper.f, s17.total.lower.t, s17.total.lower.f, s17.total.primary.t, s17.total.primary.f, s17.total.all.t, s17.total.all.f,
          s17.teaching.upper.t, s17.teaching.upper.f, s17.teaching.lower.t, s17.teaching.lower.f, s17.teaching.primary.t, s17.teaching.primary.f, s17.teaching.all.t, s17.teaching.all.f,
          s17.nonTeaching.upper.t, s17.nonTeaching.upper.f, s17.nonTeaching.lower.t, s17.nonTeaching.lower.f, s17.nonTeaching.primary.t, s17.nonTeaching.primary.f, s17.nonTeaching.all.t, s17.nonTeaching.all.f,
          s17.suspended.upper.t, s17.suspended.upper.f, s17.suspended.lower.t, s17.suspended.lower.f, s17.suspended.primary.t, s17.suspended.primary.f,
          s17.furtherStudy.t, s17.furtherStudy.f
        ];
        body = `
          <table class="doc-table" style="${tblStyle('6.5pt')}">
            <thead>
              <tr>
                <th rowspan="3" style="${thSt}">ល.រ</th>
                <th colspan="8" style="${thSt}">ចំនួនបុគ្គលិក</th>
                <th colspan="8" style="${thSt}">បុគ្គលិកបង្រៀន</th>
                <th colspan="8" style="${thSt}">បុ.មិនបង្រៀន</th>
                <th colspan="6" style="${thSt}">គ្រូព្យួរ និងឈឺរ៉ាំរ៉ៃ</th>
                <th colspan="2" rowspan="2" style="${thSt}">គ្រូរៀនបន្ត</th>
                <th rowspan="3" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                <th colspan="2" style="${thSt}">ម.ទុតិយភូមិ</th><th colspan="2" style="${thSt}">ម.បឋមភូមិ</th><th colspan="2" style="${thSt}">បឋម</th><th colspan="2" style="${thSt}">សរុបរួម</th>
                <th colspan="2" style="${thSt}">ម.ទុតិយភូមិ</th><th colspan="2" style="${thSt}">ម.បឋមភូមិ</th><th colspan="2" style="${thSt}">បឋម</th><th colspan="2" style="${thSt}">សរុបរួម</th>
                <th colspan="2" style="${thSt}">ម.ទុតិយភូមិ</th><th colspan="2" style="${thSt}">ម.បឋមភូមិ</th><th colspan="2" style="${thSt}">បឋម</th><th colspan="2" style="${thSt}">សរុបរួម</th>
                <th colspan="2" style="${thSt}">មទភ</th><th colspan="2" style="${thSt}">មបភ</th><th colspan="2" style="${thSt}">បឋម</th>
              </tr>
              <tr>
                ${Array(16).fill(`<th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt}">1</td>
                ${cells.map((v, i) => `<td style="${tdSt}${(i === 6 || i === 7 || i === 14 || i === 15 || i === 22 || i === 23) ? 'font-weight:700; background:#f8fafc;' : ''}">${v}</td>`).join('')}
                <td style="${tdSt}">${esc(s17.noteParts.join(', '))}</td>
              </tr>
              <tr style="font-weight:700; background:#eef2ff;">
                <td style="${tdSt}">សរុប</td>
                ${cells.map(v => `<td style="${tdSt}">${v}</td>`).join('')}
                <td style="${tdSt}"></td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app18': {
        body = `
          <table class="doc-table" style="${tblStyle('7.2pt')}">
            <thead>
              <tr>
                <th colspan="8" style="${thSt}">សាងសង់ដោយក្រសួងអប់រំ យុវជន និងកីឡា</th>
                <th colspan="8" style="${thSt}">សាងសង់ដោយសប្បុរសជន/អង្គការ</th>
                <th colspan="8" style="${thSt}">សាងសង់ដោយថ្នាក់ដឹកនាំរដ្ឋាភិបាល</th>
              </tr>
              <tr>
                ${Array(3).fill(`<th colspan="2" style="${thSt}">ចំនួនសរុប</th><th colspan="2" style="${thSt}">កំពុងប្រើប្រាស់</th><th colspan="2" style="${thSt}">សល់មិនបានប្រើ</th><th colspan="2" style="${thSt}">ទ្រុឌទ្រោម</th>`).join('')}
              </tr>
              <tr>
                ${Array(12).fill(`<th style="${thSt}">ខ្នង</th><th style="${thSt}">បន្ទប់</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="${tdSt}">${bd.moeysTotalB}</td><td style="${tdSt}">${bd.moeysTotalR}</td>
                <td style="${tdSt}">${bd.moeysUseB}</td><td style="${tdSt}">${bd.moeysUseR}</td>
                <td style="${tdSt}">${bd.moeysUnusedB}</td><td style="${tdSt}">${bd.moeysUnusedR}</td>
                <td style="${tdSt}">${bd.moeysDilapB}</td><td style="${tdSt}">${bd.moeysDilapR}</td>
                <td style="${tdSt}">${bd.ngoTotalB}</td><td style="${tdSt}">${bd.ngoTotalR}</td>
                <td style="${tdSt}">${bd.ngoUseB}</td><td style="${tdSt}">${bd.ngoUseR}</td>
                <td style="${tdSt}">${bd.ngoUnusedB}</td><td style="${tdSt}">${bd.ngoUnusedR}</td>
                <td style="${tdSt}">${bd.ngoDilapB}</td><td style="${tdSt}">${bd.ngoDilapR}</td>
                <td style="${tdSt}">${bd.govTotalB}</td><td style="${tdSt}">${bd.govTotalR}</td>
                <td style="${tdSt}">${bd.govUseB}</td><td style="${tdSt}">${bd.govUseR}</td>
                <td style="${tdSt}">${bd.govUnusedB}</td><td style="${tdSt}">${bd.govUnusedR}</td>
                <td style="${tdSt}">${bd.govDilapB}</td><td style="${tdSt}">${bd.govDilapR}</td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app19': {
        const cols = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        body = `
          <table class="doc-table" style="${tblStyle('6pt')}">
            <thead>
              <tr>
                ${cols.map(c => `<th colspan="6" style="${thSt}">${c.lbl}</th>`).join('')}
                <th rowspan="3" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                ${cols.map(() => `<th colspan="2" style="${thSt}">ប្រភេទ១</th><th colspan="2" style="${thSt}">ប្រភេទ២</th><th colspan="2" style="${thSt}">គ្រួសារហានិភ័យ</th>`).join('')}
              </tr>
              <tr>
                ${cols.map(() => `<th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th><th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th><th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                ${cols.map((c, idx) => {
                  const bold = idx === cols.length - 1 ? 'font-weight:700; background:#f8fafc;' : '';
                  return `<td style="${tdSt}${bold}">${c.d.poor1T}</td><td style="${tdSt}${bold}">${c.d.poor1F}</td><td style="${tdSt}${bold}">${c.d.poor2T}</td><td style="${tdSt}${bold}">${c.d.poor2F}</td><td style="${tdSt}${bold}">${c.d.riskT}</td><td style="${tdSt}${bold}">${c.d.riskF}</td>`;
                }).join('')}
                <td style="${tdSt}"></td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app20': {
        const rows20 = st.staff.app20Rows;
        const tot20 = st.staff.app20Totals;
        const upperTeach = st.staff.app17.teaching.upper;
        notes = [
          '- បើមានឯកទេសពីរ យកឯកទេសទី១ជាគោល (ឧ. បើឯកទេសភាសាខ្មែរ-ពលរដ្ឋ គឺយកឯកទេសភាសាខ្មែរ)',
          `- គ្រូបង្រៀនកម្រិតឧត្តមឬគ្រូមធ្យមសិក្សាទុតិយភូមិ (ថ្នាក់ទី១០-១២) សរុប ${upperTeach.t} នាក់ / ស្រី ${upperTeach.f} នាក់`,
          noteArabic
        ];
        const cellVal = (n) => (n > 0 ? n : '');
        const renderCatCells = (obj, showZero = false) =>
          ['director', 'deputy', 'office', 'teaching', 'total'].map((cat, cIdx) => {
            const bold = cIdx === 4 ? 'font-weight:700; background:#f8fafc;' : '';
            const fmt = v => showZero ? v : cellVal(v);
            return `<td style="${tdSt}${bold}">${fmt(obj[cat].upper.t)}</td><td style="${tdSt}${bold}">${fmt(obj[cat].upper.f)}</td><td style="${tdSt}${bold}">${fmt(obj[cat].lower.t)}</td><td style="${tdSt}${bold}">${fmt(obj[cat].lower.f)}</td>`;
          }).join('');

        body = `
          <table class="doc-table" style="${tblStyle('7.2pt')}">
            <thead>
              <tr>
                <th rowspan="3" style="${thSt} width:26px;">ល.រ</th>
                <th rowspan="3" style="${thSt} min-width:85px;">ឯកទេស</th>
                <th colspan="4" style="${thSt}">នាយក.គណៈគ្រប់គ្រង</th>
                <th colspan="4" style="${thSt}">នាយករង</th>
                <th colspan="4" style="${thSt}">បុគ្គលិកទីចាត់ការ</th>
                <th colspan="4" style="${thSt}">បុគ្គលិកបង្រៀន</th>
                <th colspan="4" style="${thSt}">សរុបរួម</th>
                <th rowspan="3" style="${thSt}">ផ្សេងៗ</th>
              </tr>
              <tr>
                ${Array(5).fill(`<th colspan="2" style="${thSt}">មទភ</th><th colspan="2" style="${thSt}">មបភ</th>`).join('')}
              </tr>
              <tr>
                ${Array(10).fill(`<th style="${thSt}">សរុប</th><th style="${thSt}">ស្រី</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows20.map(r => `
                <tr>
                  <td style="${tdSt}">${r.no}</td>
                  <td style="${tdLeft}">${esc(r.label)}</td>
                  ${renderCatCells(r, false)}
                  <td style="${tdSt}">${esc(r.note)}</td>
                </tr>`).join('')}
              <tr style="font-weight:700; background:#eef2ff;">
                <td colspan="2" style="${tdSt}">សរុប</td>
                ${renderCatCells(tot20, true)}
                <td style="${tdSt}"></td>
              </tr>
            </tbody>
          </table>`;
        break;
      }

      case 'app21': {
        notes = [];
        const list = st.staff.app21List || [];
        body = `
          <table class="doc-table" style="${tblStyle('7.2pt')}">
            <thead>
              <tr>
                <th style="${thSt}">ល.រ</th>
                <th style="${thSt}">គោត្តនាម-នាម</th>
                <th style="${thSt}">ភេទ</th>
                <th style="${thSt}">ថ្ងៃខែឆ្នាំកំណើត</th>
                <th style="${thSt}">ក្របខ័ណ្ឌ</th>
                <th style="${thSt}">ឯកទេស</th>
                <th style="${thSt}">តួនាទី</th>
                <th style="${thSt}">ថ្ងៃខែឆ្នាំចូល<br>បម្រើការងារ</th>
                <th style="${thSt}">កម្រិតវប្បធម៌</th>
                <th style="${thSt}">ទីកន្លែងកំណើត</th>
                <th style="${thSt}">អាស័យដ្ឋានបច្ចុប្បន្ន<br>(ភូមិ ឃុំ ស្រុក ខេត្ត)</th>
                <th style="${thSt}">លេខទូរស័ព្ទ</th>
                <th style="${thSt}">ផ្សេងៗ</th>
              </tr>
            </thead>
            <tbody>
              ${list.length ? list.map((t, i) => `
                <tr>
                  <td style="${tdSt}">${i + 1}</td>
                  <td style="${tdLeft} white-space:nowrap;">${esc(t.khmerName)}</td>
                  <td style="${tdSt}">${esc(t.gender === 'ស្រី' ? 'ស' : 'ប')}</td>
                  <td style="${tdSt} white-space:nowrap;">${esc(this.formatReportDob(t.dob))}</td>
                  <td style="${tdSt} white-space:nowrap;">${esc(t.framework)}</td>
                  <td style="${tdLeft}">${esc(t.specialty)}</td>
                  <td style="${tdSt}">${esc(t.position)}</td>
                  <td style="${tdSt} white-space:nowrap;">${esc(this.formatReportDob(t.startWorkDate))}</td>
                  <td style="${tdSt}">${esc(t.educationLevel)}</td>
                  <td style="${tdLeft}">${esc(t.birthPlace)}</td>
                  <td style="${tdLeft}">${esc(t.address)}</td>
                  <td style="${tdSt} white-space:nowrap;">${esc(t.phone)}</td>
                  <td style="${tdLeft}">${esc(t.note || '')}</td>
                </tr>`).join('') : `<tr><td colspan="13" style="${tdSt} padding:12px;">មិនទាន់មានទិន្នន័យបុគ្គលិកសិក្សា</td></tr>`}
            </tbody>
          </table>`;
        break;
      }

      case 'narrative_school': {
        return this.buildS5S6NarrativeSchoolPageHtml(cfg, st, f);
      }

      case 'narrative_office': {
        return this.buildS5S6NarrativeOfficePageHtml(cfg, st, f);
      }
    }

    const head = this.buildS5S6SheetHeaderHtml(cfg, def.badge, title);
    const foot = this.buildS5S6SignFooterHtml(cfg, f, notes);
    const orientAttr = def.landscape ? 'landscape' : 'portrait';
    return `
      <div class="csr-page-sheet s5s6-sheet-page" data-page-label="${esc(def.badge)}" data-page-title="${esc(def.shortName)}" data-s5s6-orient="${orientAttr}">
        ${head}
        ${body}
        ${foot}
      </div>`;
  };

  AppProto.buildS5S6NarrativeSchoolPageHtml = function (cfg, st, f) {
    const esc = v => this.escapeReportHtml(v);
    const sc = cfg.school;
    const bd = cfg.buildings;
    const nr = cfg.narrative;
    const ay = cfg.academicYear;
    const py = cfg.prevAcademicYear;
    const pyH = nr.prevYearHighSchool || {};
    const pyL = nr.prevYearLower || {};
    const pyU = nr.prevYearUpper || {};
    const ed = nr.examDiploma || {};
    const eb = nr.examBacII || {};

    const diffStr = (prevRaw, curVal) => {
      if (prevRaw === '' || prevRaw === null || prevRaw === undefined) return '';
      const p = toArabicNum(prevRaw, NaN);
      if (isNaN(p)) return '';
      const d = curVal - p;
      return d > 0 ? `+${d}` : String(d);
    };

    const th = 'border:1px solid #000; padding:4px 5px; text-align:center; background:#f1f5f9; font-weight:700;';
    const td = 'border:1px solid #000; padding:4px 5px; text-align:center;';
    const tdl = 'border:1px solid #000; padding:4px 6px; text-align:left;';
    const tbl = `width:100%; border-collapse:collapse; font-size:9pt; margin:5px 0 10px;`;

    const renderCompTable = (prevObj, curObj, includeBuildings = true) => `
      <table style="${tbl}">
        <thead>
          <tr>
            <th colspan="2" style="${th}">បរិយាយ</th>
            <th style="${th}">${esc(py)}</th>
            <th style="${th}">${esc(ay)}</th>
            <th style="${th}">កើន / ថយ</th>
            <th style="${th}">ផ្សេងៗ</th>
          </tr>
        </thead>
        <tbody>
          ${includeBuildings ? `
          <tr><td colspan="2" style="${tdl}">អគារសិក្សា (គិតជាខ្នង)</td><td style="${td}">${esc(prevObj.blocks ?? '')}</td><td style="${td}">${curObj.blocks}</td><td style="${td}">${diffStr(prevObj.blocks, curObj.blocks)}</td><td style="${td}"></td></tr>
          <tr><td colspan="2" style="${tdl}">ចំនួនបន្ទប់</td><td style="${td}">${esc(prevObj.rooms ?? '')}</td><td style="${td}">${curObj.rooms}</td><td style="${td}">${diffStr(prevObj.rooms, curObj.rooms)}</td><td style="${td}"></td></tr>` : ''}
          <tr><td colspan="2" style="${tdl}">ថ្នាក់រៀន</td><td style="${td}">${esc(prevObj.classes ?? '')}</td><td style="${td}">${curObj.classes}</td><td style="${td}">${diffStr(prevObj.classes, curObj.classes)}</td><td style="${td}"></td></tr>
          <tr><td rowspan="2" style="${tdl}">សិស្ស</td><td style="${td}">សរុប</td><td style="${td}">${esc(prevObj.studentsTotal ?? '')}</td><td style="${td}">${curObj.studentsTotal}</td><td style="${td}">${diffStr(prevObj.studentsTotal, curObj.studentsTotal)}</td><td style="${td}"></td></tr>
          <tr><td style="${td}">ស្រី</td><td style="${td}">${esc(prevObj.studentsFemale ?? '')}</td><td style="${td}">${curObj.studentsFemale}</td><td style="${td}">${diffStr(prevObj.studentsFemale, curObj.studentsFemale)}</td><td style="${td}"></td></tr>
          ${includeBuildings ? `
          <tr><td rowspan="2" style="${tdl}">បុគ្គលិក</td><td style="${td}">សរុប</td><td style="${td}">${esc(prevObj.staffTotal ?? '')}</td><td style="${td}">${curObj.staffTotal}</td><td style="${td}">${diffStr(prevObj.staffTotal, curObj.staffTotal)}</td><td style="${td}"></td></tr>
          <tr><td style="${td}">ស្រី</td><td style="${td}">${esc(prevObj.staffFemale ?? '')}</td><td style="${td}">${curObj.staffFemale}</td><td style="${td}">${diffStr(prevObj.staffFemale, curObj.staffFemale)}</td><td style="${td}"></td></tr>
          <tr><td rowspan="2" style="${tdl}">បុគ្គលិកបង្រៀន</td><td style="${td}">សរុប</td><td style="${td}">${esc(prevObj.teachingTotal ?? '')}</td><td style="${td}">${curObj.teachingTotal}</td><td style="${td}">${diffStr(prevObj.teachingTotal, curObj.teachingTotal)}</td><td style="${td}"></td></tr>
          <tr><td style="${td}">ស្រី</td><td style="${td}">${esc(prevObj.teachingFemale ?? '')}</td><td style="${td}">${curObj.teachingFemale}</td><td style="${td}">${diffStr(prevObj.teachingFemale, curObj.teachingFemale)}</td><td style="${td}"></td></tr>` : ''}
        </tbody>
      </table>`;

    const curHigh = {
      blocks: bd.totalBlocks,
      rooms: sc.totalRooms,
      classes: st.totals.classes,
      studentsTotal: st.totals.total,
      studentsFemale: st.totals.female,
      staffTotal: st.staff.totalCount,
      staffFemale: st.staff.femaleCount,
      teachingTotal: st.staff.teachingTotal,
      teachingFemale: st.staff.teachingFemale
    };
    const curLower = { classes: st.lowerTotals.classes, studentsTotal: st.lowerTotals.total, studentsFemale: st.lowerTotals.female };
    const curUpper = { classes: st.upperTotals.classes, studentsTotal: st.upperTotals.total, studentsFemale: st.upperTotals.female };

    const nl2br = (txt) => esc(txt || '').replace(/\n/g, '<br>');
    const head = this.buildS5S6SheetHeaderHtml(cfg, '', `របាយការណ៍អប់រំមធ្យមសិក្សា នាបវេសនកាល ឆ្នាំសិក្សា${ay}`);
    const dot = (v, fb = '....................') => (v !== '' && v !== null && v !== undefined) ? `<strong>${esc(v)}</strong>` : fb;

    const dateLine = (f && f.showDate && f.signDate && typeof this.formatKhmerDocSolarDate === 'function')
      ? this.formatKhmerDocSolarDate(f.signDate, sc.district || 'ស្រីស្នំ')
      : `${sc.district || '.................'} ថ្ងៃទី........... ខែ........... ឆ្នាំ${cfg.reportYear || '២០២៦'}`;

    return `
      <div class="csr-page-sheet s5s6-sheet-page s5s6-narrative-page" data-page-label="របាយការណ៍ (សាលា)" data-page-title="របាយការណ៍បវេសនកាល (សាលា)" data-s5s6-orient="portrait" style="font-family:'Khmer OS Siemreap','Siemreap',sans-serif; font-size:9.5pt; line-height:1.65;">
        ${head}
        <div style="font-weight:700; margin-top:4px;">១. សេចក្តីផ្តើម</div>
        <div style="text-indent:28px;">
          ${dot(sc.fullName)} ស្ថិតនៅក្នុងភូមិ ${dot(sc.village, '............')} ឃុំ/សង្កាត់ ${dot(sc.commune, '............')} ស្រុក/ក្រុង ${dot(sc.district, '............')} ${esc(sc.province)}
          ប្រកាសបើកសាលាលេខ ${dot(sc.proclamationNo, '................')} ចុះថ្ងៃទី ${dot(sc.proclamationDate, '.....ខែ.......ឆ្នាំ.............')} ។
        </div>

        <div style="font-weight:700; margin-top:8px;">២. ផ្នែកមធ្យមសិក្សាសាធារណៈ</div>
        <div style="font-weight:700; margin-left:10px;">២.១. សមិទ្ធផលគ្រឹះស្ថានសិក្សា</div>
        <div style="margin-left:18px; font-size:9pt;">
          ចាប់ពីបវេសនកាលឆ្នាំសិក្សាចាស់ (${esc(py)}) រហូតមកដល់បវេសនកាលឆ្នាំសិក្សា ${esc(ay)}៖<br>
          ២.១.១. សាងសង់អគារសិក្សា (ក្រសួង អយក) បានចំនួន ${dot(bd.newBlocks)} ខ្នង ស្មើនឹង ${dot(bd.newRooms)} បន្ទប់ អស់ថវិកា ${dot(bd.newCostRiel)} រៀល ប្រភពថវិកា ${dot(bd.newSource)} ។<br>
          ២.១.២. សាងសង់អគារសិក្សា (សប្បុរសជន/អង្គការ) បានចំនួន ${dot(nr.newBuildNgoB)} ខ្នង ស្មើនឹង ${dot(nr.newBuildNgoR)} បន្ទប់ អស់ថវិកា ${dot(nr.newBuildNgoCost, '0')} រៀល ប្រភពថវិកា ${dot(nr.newBuildNgoSource, 'គ្មាន')} ។<br>
          ២.១.៣. អគារសិក្សាសាងសង់ (ថ្នាក់ដឹកនាំរាជរដ្ឋាភិបាល) ចំនួន ${dot(nr.newBuildGovB)} ខ្នង ស្មើនឹង ${dot(nr.newBuildGovR)} បន្ទប់ អស់ថវិកា ${dot(nr.newBuildGovCost, '0')} រៀល ប្រភពថវិកា ${dot(nr.newBuildGovSource, 'គ្មាន')} ។<br>
          ២.១.៤. ជួសជុលអគារសិក្សាបានចំនួន ${dot(bd.repairedBlocks)} ខ្នង ស្មើនឹង ${dot(bd.repairedRooms)} បន្ទប់ អស់ថវិកា ${dot(bd.repairCostRiel)} រៀល ប្រភពថវិកា ${dot(bd.repairSource)} ។<br>
          <em>បញ្ជាក់៖ ចំណុច ២.១.១, ២.១.២ និង ២.១.៣ ញែកគ្នាឱ្យដាច់។</em>
        </div>

        <div style="font-weight:700; margin-left:10px; margin-top:6px;">២.២. ការប្រារព្វពិធីបើកបវេសនកាលនិងចាប់ផ្តើមដំណើរការសិក្សា</div>
        <div style="margin-left:18px;">
          ${dot(sc.fullName)} បានរៀបចំប្រារព្ធពិធីបើកបវេសនកាលនៅថ្ងៃទី ${dot(nr.openingDay)} ខែ ${dot(nr.openingMonth)} ឆ្នាំ ${dot(nr.openingYear)} វេលាម៉ោង ${dot(nr.openingTime)}
          ហើយចាប់ផ្តើមសិក្សាពីថ្ងៃទី ${dot(nr.startStudyDay)} ខែ ${dot(nr.startStudyMonth)} ឆ្នាំ ${dot(nr.startStudyYear)} តទៅ។
        </div>

        <div style="font-weight:700; margin-left:10px; margin-top:6px;">២.៣. ការទទួលបានសេវាអប់រំប្រកបដោយសមធម៌ (បម្រែបម្រួលស្ថិតិតាមគ្រឹះស្ថានមធ្យមសិក្សា)</div>
        ${cfg.scope === 's5' ? `
          <div style="font-weight:700; margin-left:18px; margin-top:4px;">២.៣.១. អនុវិទ្យាល័យ (ពីទី៧ដល់ទី៩)</div>
          ${renderCompTable(pyH, curHigh, true)}` : ''}
        ${cfg.scope === 'all' ? `
          <div style="font-weight:700; margin-left:18px; margin-top:4px;">២.៣.២. វិទ្យាល័យ (ពីថ្នាក់ទី៧ដល់ទី១២)</div>
          ${renderCompTable(pyH, curHigh, true)}` : ''}
        ${cfg.scope === 's6' ? `
          <div style="font-weight:700; margin-left:18px; margin-top:4px;">២.៣.៣. វិទ្យាល័យ ទុតិយភូមិ (ពីថ្នាក់ទី១០ដល់ទី១២)</div>
          ${renderCompTable(pyH, curHigh, true)}` : ''}

        <div style="font-weight:700; margin-left:10px; margin-top:6px;">២.៤. បម្រែបម្រួលស្ថិតិតាមកម្រិតភូមិសិក្សា</div>
        <div style="font-weight:700; margin-left:18px;">២.៤.១. មធ្យមសិក្សា បឋមភូមិ (ពីថ្នាក់ទី៧-៩)</div>
        ${renderCompTable(pyL, curLower, false)}
        <div style="font-weight:700; margin-left:18px;">២.៤.២. មធ្យមសិក្សា ទុតិយភូមិ (ពីថ្នាក់ទី១០-១២)</div>
        ${renderCompTable(pyU, curUpper, false)}

        <div style="font-weight:700; margin-left:10px; margin-top:6px;">២.៥. គុណភាព និងប្រសិទ្ធភាពសេវាអប់រំមធ្យមសិក្សា</div>
        <table style="${tbl}">
          <thead>
            <tr>
              <th colspan="2" style="${th}">គ្រឹះស្ថានមធ្យមសិក្សា</th>
              <th style="${th}">ឡើងថ្នាក់ (សិស្សថ្មី)</th>
              <th style="${th}">ត្រួតថ្នាក់</th>
              <th style="${th}">បោះបង់</th>
              <th style="${th}">ផ្សេងៗ</th>
            </tr>
          </thead>
          <tbody>
            <tr><td rowspan="2" style="${tdl}">បឋមភូមិ (៧ដល់៩)</td><td style="${td}">សរុប</td><td style="${td}">${st.lowerTotals.newTotal}</td><td style="${td}">${st.lowerTotals.repTotal}</td><td style="${td}">${st.lowerTotals.dropTotal}</td><td style="${td}"></td></tr>
            <tr><td style="${td}">ស្រី</td><td style="${td}">${st.lowerTotals.newFemale}</td><td style="${td}">${st.lowerTotals.repFemale}</td><td style="${td}">${st.lowerTotals.dropFemale}</td><td style="${td}"></td></tr>
            <tr><td rowspan="2" style="${tdl}">ទុតិយភូមិ (១០ដល់១២)</td><td style="${td}">សរុប</td><td style="${td}">${st.upperTotals.newTotal}</td><td style="${td}">${st.upperTotals.repTotal}</td><td style="${td}">${st.upperTotals.dropTotal}</td><td style="${td}"></td></tr>
            <tr><td style="${td}">ស្រី</td><td style="${td}">${st.upperTotals.newFemale}</td><td style="${td}">${st.upperTotals.repFemale}</td><td style="${td}">${st.upperTotals.dropFemale}</td><td style="${td}"></td></tr>
          </tbody>
        </table>

        <div style="font-weight:700; margin-left:10px; margin-top:6px;">២.៦. លទ្ធផលឆ្លងភូមិសិក្សា</div>
        <table style="${tbl}">
          <thead>
            <tr>
              <th colspan="2" style="${th}">ប្រឡងសញ្ញាបត្រ</th>
              <th style="${th}">ដាក់ពាក្យ</th>
              <th style="${th}">ជាប់</th>
              <th style="${th}">ធ្លាក់</th>
              <th style="${th}">ផ្សេងៗ</th>
            </tr>
          </thead>
          <tbody>
            <tr><td rowspan="2" style="${tdl}">បឋមភូមិ</td><td style="${td}">សរុប</td><td style="${td}">${esc(ed.appliedT)}</td><td style="${td}">${esc(ed.passedT)}</td><td style="${td}">${esc(ed.failedT)}</td><td style="${td}"></td></tr>
            <tr><td style="${td}">ស្រី</td><td style="${td}">${esc(ed.appliedF)}</td><td style="${td}">${esc(ed.passedF)}</td><td style="${td}">${esc(ed.failedF)}</td><td style="${td}"></td></tr>
            <tr><td rowspan="2" style="${tdl}">ទុតិយភូមិ</td><td style="${td}">សរុប</td><td style="${td}">${esc(eb.appliedT)}</td><td style="${td}">${esc(eb.passedT)}</td><td style="${td}">${esc(eb.failedT)}</td><td style="${td}"></td></tr>
            <tr><td style="${td}">ស្រី</td><td style="${td}">${esc(eb.appliedF)}</td><td style="${td}">${esc(eb.passedF)}</td><td style="${td}">${esc(eb.failedF)}</td><td style="${td}"></td></tr>
          </tbody>
        </table>

        <div style="font-weight:700; margin-top:6px;">៣. បញ្ហាប្រឈម</div>
        <div style="margin-left:16px;">${nl2br(nr.challenges)}</div>
        <div style="font-weight:700; margin-top:6px;">៤. វិធានការដោះស្រាយ</div>
        <div style="margin-left:16px;">${nl2br(nr.solutions)}</div>
        <div style="font-weight:700; margin-top:6px;">៥. សំណូមពរ</div>
        <div style="margin-left:16px;">${nl2br(nr.requests)}</div>
        <div style="font-weight:700; margin-top:6px;">៦. ទិសដៅសម្រាប់អនុវត្តក្នុងឆ្នាំសិក្សាថ្មី</div>
        <div style="margin-left:16px;">${nl2br(nr.directions)}</div>
        <div style="font-weight:700; margin-top:6px;">៧. សេចក្តីសន្និដ្ឋាន</div>
        <div style="margin-left:16px;">${nl2br(nr.conclusion)}</div>

        <div style="margin-top:16px; display:flex; justify-content:flex-end; page-break-inside:avoid;">
          <div style="text-align:center; min-width:240px;">
            <div>${esc(dateLine)}</div>
            <div style="font-family:'Khmer OS Muol Light','Moul',serif; font-size:10pt; margin-top:4px;">នាយកសាលា</div>
            <div style="height:50px;"></div>
            <div style="font-weight:700;">${esc(sc.directorName)}</div>
          </div>
        </div>
      </div>`;
  };

  AppProto.buildS5S6NarrativeOfficePageHtml = function (cfg, st, f) {
    const esc = v => this.escapeReportHtml(v);
    const sc = cfg.school;
    const bd = cfg.buildings;
    const nr = cfg.narrative;
    const ay = cfg.academicYear;
    const py = cfg.prevAcademicYear;
    const head = this.buildS5S6SheetHeaderHtml(
      cfg,
      'ទម្រង់ការិយាល័យ',
      `របាយការណ៍អប់រំមធ្យមសិក្សា នាបវេសនកាល ឆ្នាំសិក្សា${ay}`,
      { overrideSchoolLine: 'ការិយាល័យមធ្យមសិក្សាចំណេះទូទៅ' }
    );
    const th = 'border:1px solid #000; padding:4px 5px; text-align:center; background:#f1f5f9; font-weight:700;';
    const td = 'border:1px solid #000; padding:4px 5px; text-align:center;';
    const tdl = 'border:1px solid #000; padding:4px 6px; text-align:left;';
    const tbl = `width:100%; border-collapse:collapse; font-size:8.8pt; margin:5px 0 8px;`;
    const nl2br = (txt) => esc(txt || '').replace(/\n/g, '<br>');
    const diffStr = (prevRaw, curVal) => {
      if (prevRaw === '' || prevRaw === null || prevRaw === undefined) return '';
      const p = toArabicNum(prevRaw, NaN);
      if (isNaN(p)) return '';
      const d = curVal - p;
      return d > 0 ? `+${d}` : String(d);
    };
    const dateLine = (f && f.showDate && f.signDate && typeof this.formatKhmerDocSolarDate === 'function')
      ? this.formatKhmerDocSolarDate(f.signDate, sc.district || 'ស្រីស្នំ')
      : `${sc.district || '.................'} ថ្ងៃទី........... ខែ........... ឆ្នាំ${cfg.reportYear || '២០២៦'}`;

    return `
      <div class="csr-page-sheet s5s6-sheet-page s5s6-narrative-page" data-page-label="របាយការណ៍ (ការិយាល័យ)" data-page-title="របាយការណ៍បវេសនកាល (ការិយាល័យ)" data-s5s6-orient="portrait" style="font-family:'Khmer OS Siemreap','Siemreap',sans-serif; font-size:9.2pt; line-height:1.6;">
        ${head}
        <div style="font-weight:700;">១. សេចក្តីផ្តើម</div>
        <div style="font-weight:700; margin-top:4px;">២. ផ្នែកមធ្យមសិក្សាសាធារណៈ</div>
        <div style="margin-left:12px;">
          <strong>២.១. សមិទ្ធផលគ្រឹះស្ថានសិក្សា</strong> (${esc(py)} ដល់ ${esc(ay)})៖ សាងសង់ថ្មី ${bd.newBlocks} ខ្នង (${bd.newRooms} បន្ទប់) • ជួសជុល ${bd.repairedBlocks} ខ្នង (${bd.repairedRooms} បន្ទប់)។<br>
          <strong>២.២. ការប្រារព្ធពិធីបើកបវេសនកាល៖</strong> គ្រឹះស្ថានសិក្សាបានរៀបចំបើកបវេសនកាលទាន់ពេលវេលា នៅថ្ងៃទី ${esc(nr.openingDay)} ខែ ${esc(nr.openingMonth)} ឆ្នាំ ${esc(nr.openingYear)}។<br>
          <strong>២.៣. ដំណើរការសិក្សា៖</strong> ថ្នាក់រៀនសរុប ${st.totals.classes} ថ្នាក់ • បន្ទប់រៀនដំណើរការ ${sc.teachingRooms} បន្ទប់។
        </div>

        <div style="font-weight:700; margin:6px 0 2px 12px;">២.៤. បម្រែបម្រួលស្ថិតិ វិទ្យាល័យ (ពីថ្នាក់ទី៧ ដល់ទី១២)</div>
        <table style="${tbl}">
          <thead>
            <tr><th colspan="2" style="${th}">បរិយាយ</th><th style="${th}">${esc(py)}</th><th style="${th}">${esc(ay)}</th><th style="${th}">កើន / ថយ</th></tr>
          </thead>
          <tbody>
            <tr><td colspan="2" style="${tdl}">សាលារៀន</td><td style="${td}">1</td><td style="${td}">1</td><td style="${td}">0</td></tr>
            <tr><td colspan="2" style="${tdl}">ថ្នាក់រៀន</td><td style="${td}">${esc(nr.prevYearHighSchool.classes)}</td><td style="${td}">${st.totals.classes}</td><td style="${td}">${diffStr(nr.prevYearHighSchool.classes, st.totals.classes)}</td></tr>
            <tr><td colspan="2" style="${tdl}">បន្ទប់រៀន</td><td style="${td}">${esc(nr.prevYearHighSchool.rooms)}</td><td style="${td}">${sc.teachingRooms}</td><td style="${td}">${diffStr(nr.prevYearHighSchool.rooms, sc.teachingRooms)}</td></tr>
            <tr><td rowspan="2" style="${tdl}">សិស្ស</td><td style="${td}">សរុប</td><td style="${td}">${esc(nr.prevYearHighSchool.studentsTotal)}</td><td style="${td}">${st.totals.total}</td><td style="${td}">${diffStr(nr.prevYearHighSchool.studentsTotal, st.totals.total)}</td></tr>
            <tr><td style="${td}">ស្រី</td><td style="${td}">${esc(nr.prevYearHighSchool.studentsFemale)}</td><td style="${td}">${st.totals.female}</td><td style="${td}">${diffStr(nr.prevYearHighSchool.studentsFemale, st.totals.female)}</td></tr>
            <tr><td rowspan="2" style="${tdl}">បុគ្គលិក</td><td style="${td}">សរុប</td><td style="${td}">${esc(nr.prevYearHighSchool.staffTotal)}</td><td style="${td}">${st.staff.totalCount}</td><td style="${td}">${diffStr(nr.prevYearHighSchool.staffTotal, st.staff.totalCount)}</td></tr>
            <tr><td style="${td}">ស្រី</td><td style="${td}">${esc(nr.prevYearHighSchool.staffFemale)}</td><td style="${td}">${st.staff.femaleCount}</td><td style="${td}">${diffStr(nr.prevYearHighSchool.staffFemale, st.staff.femaleCount)}</td></tr>
            <tr><td rowspan="2" style="${tdl}">បុគ្គលិកបង្រៀន</td><td style="${td}">សរុប</td><td style="${td}">${esc(nr.prevYearHighSchool.teachingTotal)}</td><td style="${td}">${st.staff.teachingTotal}</td><td style="${td}">${diffStr(nr.prevYearHighSchool.teachingTotal, st.staff.teachingTotal)}</td></tr>
            <tr><td style="${td}">ស្រី</td><td style="${td}">${esc(nr.prevYearHighSchool.teachingFemale)}</td><td style="${td}">${st.staff.teachingFemale}</td><td style="${td}">${diffStr(nr.prevYearHighSchool.teachingFemale, st.staff.teachingFemale)}</td></tr>
          </tbody>
        </table>

        <div style="font-weight:700; margin:6px 0 2px 12px;">២.៦. គុណភាព និងប្រសិទ្ធភាពសេវាអប់រំមធ្យមសិក្សា</div>
        <div style="margin-left:18px; font-size:8.8pt;">
          - សិស្សសាលាមធ្យមសិក្សាសាធារណៈចំនួន <strong>${st.totals.total}</strong> នាក់ ក្នុងនោះស្រីចំនួន <strong>${st.totals.female}</strong> នាក់<br>
          - ចំនួនសិស្សរៀនភាសាបារាំងចំនួន <strong>${st.totals.frTotal}</strong> នាក់ និងរៀនភាសាអង់គ្លេសចំនួន <strong>${st.totals.engTotal}</strong> នាក់
        </div>
        <table style="${tbl}">
          <thead>
            <tr><th style="${th}">គ្រឹះស្ថានសិក្សា</th><th style="${th}">ឡើងថ្នាក់ (សរុប / ស្រី)</th><th style="${th}">ត្រួតថ្នាក់ (សរុប / ស្រី)</th><th style="${th}">បោះបង់ (សរុប / ស្រី)</th></tr>
          </thead>
          <tbody>
            <tr><td style="${tdl}">បឋមភូមិ (៧-៩)</td><td style="${td}">${st.lowerTotals.newTotal} / ${st.lowerTotals.newFemale}</td><td style="${td}">${st.lowerTotals.repTotal} / ${st.lowerTotals.repFemale}</td><td style="${td}">${st.lowerTotals.dropTotal} / ${st.lowerTotals.dropFemale}</td></tr>
            <tr><td style="${tdl}">ទុតិយភូមិ (១០-១២)</td><td style="${td}">${st.upperTotals.newTotal} / ${st.upperTotals.newFemale}</td><td style="${td}">${st.upperTotals.repTotal} / ${st.upperTotals.repFemale}</td><td style="${td}">${st.upperTotals.dropTotal} / ${st.upperTotals.dropFemale}</td></tr>
          </tbody>
        </table>

        <div style="font-weight:700; margin:6px 0 2px 12px;">២.៧. កម្មវិធីថ្នាក់ពីរភាសា (Classes Bilingues)</div>
        <table style="${tbl}">
          <thead>
            <tr><th style="${th}">គ្រឹះស្ថានសិក្សា</th><th style="${th}">ចំនួនថ្នាក់</th><th style="${th}">សិស្សសរុប</th><th style="${th}">សិស្សស្រី</th></tr>
          </thead>
          <tbody>
            <tr><td style="${tdl}">អនុវិទ្យាល័យ (៧-៩)</td><td style="${td}">${st.lowerTotals.biClasses}</td><td style="${td}">${st.lowerTotals.biTotal}</td><td style="${td}">${st.lowerTotals.biFemale}</td></tr>
            <tr><td style="${tdl}">វិទ្យាល័យ (១០-១២)</td><td style="${td}">${st.upperTotals.biClasses}</td><td style="${td}">${st.upperTotals.biTotal}</td><td style="${td}">${st.upperTotals.biFemale}</td></tr>
          </tbody>
        </table>

        <div style="font-weight:700; margin-top:6px;">៣. ផ្នែកអប់រំមធ្យមសិក្សាឯកជន</div>
        <div style="margin-left:18px;">គ្មាន (០ សាលា)</div>
        <div style="font-weight:700; margin-top:4px;">៤. បញ្ហាប្រឈម</div><div style="margin-left:18px;">${nl2br(nr.challenges)}</div>
        <div style="font-weight:700; margin-top:4px;">៥. វិធានការដោះស្រាយ</div><div style="margin-left:18px;">${nl2br(nr.solutions)}</div>
        <div style="font-weight:700; margin-top:4px;">៦. សំណូមពរ</div><div style="margin-left:18px;">${nl2br(nr.requests)}</div>
        <div style="font-weight:700; margin-top:4px;">៧. ទិសដៅសម្រាប់អនុវត្តក្នុងឆ្នាំសិក្សាថ្មី</div><div style="margin-left:18px;">${nl2br(nr.directions)}</div>
        <div style="font-weight:700; margin-top:4px;">៨. សេចក្តីសន្និដ្ឋាន</div><div style="margin-left:18px;">${nl2br(nr.conclusion)}</div>
        <div style="margin-top:14px; display:flex; justify-content:flex-end; page-break-inside:avoid;">
          <div style="text-align:center; min-width:240px;">
            <div>${esc(dateLine)}</div>
            <div style="font-family:'Khmer OS Muol Light','Moul',serif; font-size:10pt; margin-top:4px;">នាយកសាលា</div>
            <div style="height:46px;"></div>
            <div style="font-weight:700;">${esc(sc.directorName)}</div>
          </div>
        </div>
      </div>`;
  };

  AppProto.buildS5S6ReportHtml = function (data) {
    const sheetId = data.s5s6SheetId || 'ALL';
    if (sheetId === 'ALL') {
      return S5S6_SHEET_DEFS
        .filter(d => d.id !== 'ALL')
        .map(d => this.buildS5S6SingleSheetHtml(d.id, data))
        .join('');
    }
    return this.buildS5S6SingleSheetHtml(sheetId, data);
  };

  // =========================================================================
  // 6. Word (.doc) Export
  // =========================================================================

  AppProto.exportS5S6Word = function () {
    this.collectS5S6InputsFromDom();
    const data = this.buildS5S6ReportData(this.getReportFilters());
    const innerHtml = this.buildS5S6ReportHtml(data);
    const isLand = data.isLandscape !== false;
    const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40" lang="km">
<head>
  <meta charset="UTF-8">
  <title>${this.escapeReportHtml(data.title)}</title>
  <style>
    @page { size: ${isLand ? '29.7cm 21cm' : '21cm 29.7cm'}; margin: 1.2cm; }
    body { font-family: 'Khmer OS Siemreap', 'Siemreap', sans-serif; font-size: 10pt; color: #000; }
    table { border-collapse: collapse; width: 100%; }
    .csr-page-sheet { page-break-after: always; }
    .csr-page-sheet:last-child { page-break-after: auto; }
  </style>
</head>
<body>${innerHtml}</body>
</html>`;

    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const tag = data.s5s6SheetId === 'ALL' ? 'ទាំង២៤ទម្រង់' : data.s5s6SheetId;
    a.download = `របាយការណ៍_S5_S6_${tag}_${new Date().toISOString().slice(0, 10)}.doc`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
    this.showToast('បាននាំចេញរបាយការណ៍ S5, S6 ជាឯកសារ Word (.doc) ជោគជ័យ!', 'success');
  };

  // =========================================================================
  // 7. Multi-Sheet ExcelJS Workbook Exporter (All 24 Sheets or Single Sheet)
  // =========================================================================

  AppProto.exportS5S6Excel = async function (data, forceAll = false) {
    if (typeof ExcelJS === 'undefined') {
      this.showToast('មិនមានបណ្ណាល័យ ExcelJS ឡើយ!', 'error');
      return;
    }
    this.collectS5S6InputsFromDom();
    const freshData = data && data.isS5S6Report ? data : this.buildS5S6ReportData(this.getReportFilters());
    const cfg = freshData.s5s6Config;
    const st = freshData.s5s6Stats;
    const f = freshData.filters || {};

    const wb = new ExcelJS.Workbook();
    wb.creator = 'SMS-V.01';
    wb.created = new Date();

    const targetSheets = (forceAll || freshData.s5s6SheetId === 'ALL')
      ? S5S6_SHEET_DEFS.filter(d => d.id !== 'ALL')
      : S5S6_SHEET_DEFS.filter(d => d.id === freshData.s5s6SheetId);

    for (const def of targetSheets) {
      const wsName = this.getS5S6ExcelSheetName(def);
      const ws = wb.addWorksheet(wsName, {
        views: [{ showGridLines: true }],
        pageSetup: {
          paperSize: 9,
          orientation: def.landscape === false ? 'portrait' : 'landscape',
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: def.id === 'app21' || def.group === 'narrative' ? 0 : 1,
          margins: { left: 0.35, right: 0.35, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
        }
      });
      this.populateS5S6Worksheet(ws, def, cfg, st, f);
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const scopeTag = cfg.scope === 's5' ? 'S5' : (cfg.scope === 's6' ? 'S6' : 'S5_S6');
    const sheetTag = targetSheets.length > 1 ? '24Sheets' : targetSheets[0].id;
    a.download = `របាយការណ៍_${scopeTag}_${sheetTag}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);

    this.showToast(
      targetSheets.length > 1
        ? `បាននាំចេញរបាយការណ៍ ${scopeTag} ទាំង ${targetSheets.length} Sheets ជា Excel ជោគជ័យ!`
        : `បាននាំចេញ ${targetSheets[0].badge} ជា Excel ជោគជ័យ!`,
      'success'
    );
  };

  AppProto.getS5S6ExcelSheetName = function (def) {
    const map = {
      app1: 'ឧបសម្ព័ន្ធទី១',
      app2: 'ឧបសម្ព័ន្ធទី២',
      app2_1: 'ឧបសម្ព័ន្ធទី២(1)',
      app3: 'ឧបសម្ព័ន្ធទី៣',
      app4: 'ឧបសម្ព័ន្ធទី៤',
      app5: 'ឧបសម្ព័ន្ធទី៥',
      app6: 'ឧបសម្ព័ន្ធទី៦',
      app7: 'ឧបសម្ព័ន្ធទី៧',
      app8: 'ឧបសម្ព័ន្ធទី៨',
      app9: 'ឧបសម្ព័ន្ធទី៩',
      app10: 'ឧបសម្ព័ន្ធទី១០',
      app11: 'ឧបសម្ព័ន្ធទី១១',
      app12: 'ឧបសម្ព័ន្ធទី១២',
      app13: 'ឧបសម្ព័ន្ធទី១៣',
      app14: 'ឧបសម្ព័ន្ធទី១៤',
      app15: 'ឧបសម្ព័ន្ធទី១៥',
      app16: 'ឧបសម្ព័ន្ធទី១៦',
      app17: 'ឧបសម្ព័ន្ធទី១៧',
      app18: 'ឧបសម្ព័ន្ធទី១៨',
      app19: 'ឧបសម្ព័ន្ធទី១៩',
      app20: 'ឧបសម្ព័ន្ធទី២០',
      app21: 'ឧបសម្ព័ន្ធទី២១',
      narrative_school: 'របាយការណ៍បវេសនកាល(សាលា)',
      narrative_office: 'របាយការណ៍(ការិយាល័យ)'
    };
    return (map[def.id] || def.id).replace(/[\[\]\*\?\/\\:]/g, '').slice(0, 31);
  };

  AppProto.populateS5S6Worksheet = function (ws, def, cfg, st, f) {
    const sc = cfg.school;
    const bd = cfg.buildings;
    const fc = cfg.facilities;
    const nr = cfg.narrative;
    const ay = cfg.academicYear;
    const py = cfg.prevAcademicYear;
    const yr = cfg.reportYear;

    const FONT_MUOL = 'Khmer OS Muol Light';
    const FONT_BODY = 'Khmer OS Siemreap';
    const thinBorder = {
      top: { style: 'thin', color: { argb: 'FF000000' } },
      left: { style: 'thin', color: { argb: 'FF000000' } },
      bottom: { style: 'thin', color: { argb: 'FF000000' } },
      right: { style: 'thin', color: { argb: 'FF000000' } }
    };
    const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    const totalFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    const grandFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E7FF' } };

    const styleRange = (r1, c1, r2, c2, opts = {}) => {
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          const cell = ws.getCell(r, c);
          cell.font = {
            name: opts.font || FONT_BODY,
            size: opts.size || 9.5,
            bold: Boolean(opts.bold)
          };
          cell.alignment = {
            horizontal: opts.align || 'center',
            vertical: 'middle',
            wrapText: true
          };
          if (opts.border) cell.border = thinBorder;
          if (opts.fill) cell.fill = opts.fill;
        }
      }
    };

    const writeHeader = (totalCols, titleText, badgeText, schoolOverride = null) => {
      const c = Math.max(totalCols, 5);
      ws.mergeCells(1, 1, 1, c);
      ws.getCell(1, 1).value = 'ព្រះរាជាណាចក្រកម្ពុជា';
      ws.getCell(1, 1).font = { name: FONT_MUOL, size: 11 };
      ws.getCell(1, 1).alignment = { horizontal: 'center', vertical: 'middle' };

      ws.mergeCells(2, 1, 2, c);
      ws.getCell(2, 1).value = 'ជាតិ សាសនា ព្រះមហាក្សត្រ';
      ws.getCell(2, 1).font = { name: FONT_MUOL, size: 10.5 };
      ws.getCell(2, 1).alignment = { horizontal: 'center', vertical: 'middle' };

      const leftSpan = Math.max(2, Math.floor(c * 0.45));
      const rightStart = Math.max(leftSpan + 1, c - Math.max(1, Math.floor(c * 0.25)) + 1);
      ws.mergeCells(3, 1, 3, leftSpan);
      ws.getCell(3, 1).value = sc.province || 'ខេត្តសៀមរាប';
      ws.getCell(3, 1).font = { name: FONT_MUOL, size: 9.5 };
      if (badgeText && rightStart <= c) {
        if (rightStart < c) ws.mergeCells(3, rightStart, 3, c);
        ws.getCell(3, rightStart).value = badgeText;
        ws.getCell(3, rightStart).font = { name: FONT_MUOL, size: 9.5 };
        ws.getCell(3, rightStart).alignment = { horizontal: 'right', vertical: 'middle' };
      }

      ws.mergeCells(4, 1, 4, leftSpan);
      ws.getCell(4, 1).value = sc.department || 'មន្ទីរអប់រំ យុវជន និងកីឡា';
      ws.getCell(4, 1).font = { name: FONT_MUOL, size: 9.5 };

      ws.mergeCells(5, 1, 5, leftSpan);
      ws.getCell(5, 1).value = schoolOverride || sc.fullName || 'វិទ្យាល័យ២៨មករា';
      ws.getCell(5, 1).font = { name: FONT_MUOL, size: 9.5 };

      ws.mergeCells(6, 1, 6, c);
      ws.getCell(6, 1).value = titleText;
      ws.getCell(6, 1).font = { name: FONT_MUOL, size: 10.5 };
      ws.getCell(6, 1).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      ws.getRow(6).height = 24;
      return 8; // start row for table
    };

    const writeFooter = (startRow, totalCols, notes = []) => {
      const c = Math.max(totalCols, 5);
      const r = startRow + 1;
      const leftEnd = Math.max(2, Math.floor(c * 0.38));
      const rightStart = Math.max(leftEnd + 1, Math.floor(c * 0.62) + 1);

      let dateLine = `ថ្ងៃទី.......... ខែ.......... ឆ្នាំ${yr}`;
      if (f && f.showDate && f.signDate && typeof this.formatKhmerDocSolarDate === 'function') {
        const sol = this.formatKhmerDocSolarDate(f.signDate, '');
        if (sol) dateLine = sol;
      }

      if (rightStart <= c) {
        if (rightStart < c) ws.mergeCells(r, rightStart, r, c);
        ws.getCell(r, rightStart).value = dateLine;
        ws.getCell(r, rightStart).font = { name: FONT_BODY, size: 9.5 };
        ws.getCell(r, rightStart).alignment = { horizontal: 'center', vertical: 'middle' };
      }

      ws.mergeCells(r + 1, 1, r + 1, leftEnd);
      ws.getCell(r + 1, 1).value = 'បានឃើញ និងឯកភាព';
      ws.getCell(r + 1, 1).font = { name: FONT_BODY, size: 9.5, bold: true };
      ws.getCell(r + 1, 1).alignment = { horizontal: 'center', vertical: 'middle' };

      if (rightStart <= c) {
        if (rightStart < c) ws.mergeCells(r + 1, rightStart, r + 1, c);
        ws.getCell(r + 1, rightStart).value = 'អ្នកធ្វើតារាង';
        ws.getCell(r + 1, rightStart).font = { name: FONT_BODY, size: 9.5, bold: true };
        ws.getCell(r + 1, rightStart).alignment = { horizontal: 'center', vertical: 'middle' };
      }

      ws.mergeCells(r + 2, 1, r + 2, leftEnd);
      ws.getCell(r + 2, 1).value = 'នាយកសាលា';
      ws.getCell(r + 2, 1).font = { name: FONT_MUOL, size: 9.5 };
      ws.getCell(r + 2, 1).alignment = { horizontal: 'center', vertical: 'middle' };

      let nrRow = r + 6;
      notes.forEach((n, idx) => {
        ws.mergeCells(nrRow, 1, nrRow, c);
        ws.getCell(nrRow, 1).value = (idx === 0 ? 'សម្គាល់៖ ' : '              ') + n;
        ws.getCell(nrRow, 1).font = { name: FONT_BODY, size: 8.5 };
        ws.getCell(nrRow, 1).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
        nrRow++;
      });
    };

    const setColWidths = (widths) => {
      widths.forEach((w, idx) => { ws.getColumn(idx + 1).width = w; });
    };

    const noteArabic = '- សូមបំពេញទិន្នន័យជាលេខអារ៉ាប់ (0, 1, 2, 3, 4, 5, 6, 7, 8, 9)';
    const noteRooms = '- ចំនួនបន្ទប់រៀនគឺសំដៅបន្ទប់ដែលអាចដំណើរការបង្រៀន និងរៀន ( មិនរាប់បន្ទប់ទីចាត់ការ បន្ទប់ពិសោធន៍ បណ្ណាល័យ រោងជាង......)';

    switch (def.id) {
      case 'app1': {
        const r = writeHeader(11, `តារាងទីតាំង ចម្ងាយផ្លូវ នៃគ្រឹះស្ថានសិក្សា ក្នុង${sc.province}`, def.badge);
        const headers = ['គ្រឹះស្ថានសិក្សា', 'លេខកូដសាលា', 'ឈ្មោះនាយក', 'ទូរសព្ទ(តេឡេក្រាម)', 'ឈ្មោះក្រុង/ស្រុក (អ៊ីមែល)', 'ឈ្មោះឃុំ/សង្កាត់', 'ឈ្មោះភូមិ', 'ចម្ងាយពីសាលា\nទៅការិ.អយក', 'ចម្ងាយពីសាលា\nទៅមន្ទីរ អយក', 'ចម្ងាយពីសាលា\nទៅសាលាស្រុក', 'ចម្ងាយពីសាលា\nទៅសាលាឃុំ'];
        headers.forEach((h, i) => { ws.getCell(r, i + 1).value = h; });
        const vals = [sc.shortName, sc.schoolCode, sc.directorName, sc.directorPhone, sc.directorEmail ? `${sc.district}\n${sc.directorEmail}` : sc.district, sc.commune, sc.village, toArabicNum(sc.distToDoe), toArabicNum(sc.distToPoe), toArabicNum(sc.distToDistrictHall), toArabicNum(sc.distToCommuneHall)];
        vals.forEach((v, i) => { ws.getCell(r + 1, i + 1).value = v; });
        ws.getRow(r).height = 34; ws.getRow(r + 1).height = 28;
        styleRange(r, 1, r, 11, { bold: true, border: true, fill: headerFill, size: 9 });
        styleRange(r + 1, 1, r + 1, 11, { border: true, size: 9.5 });
        setColWidths([14, 15, 16, 15, 22, 16, 15, 12, 12, 12, 12]);
        writeFooter(r + 2, 11, []);
        break;
      }

      case 'app2': {
        const totalCols = 36;
        const r = writeHeader(totalCols, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        const groups = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        groups.forEach((grp, idx) => {
          const c = idx * 5 + 1;
          ws.mergeCells(r, c, r, c + 4); ws.getCell(r, c).value = grp.lbl;
          ws.mergeCells(r + 1, c, r + 2, c); ws.getCell(r + 1, c).value = 'ថ្នាក់';
          ws.mergeCells(r + 1, c + 1, r + 1, c + 2); ws.getCell(r + 1, c + 1).value = 'សិស្សថ្មី';
          ws.mergeCells(r + 1, c + 3, r + 1, c + 4); ws.getCell(r + 1, c + 3).value = 'សិស្សត្រួត';
          ws.getCell(r + 2, c + 1).value = 'សរុប'; ws.getCell(r + 2, c + 2).value = 'ស្រី';
          ws.getCell(r + 2, c + 3).value = 'សរុប'; ws.getCell(r + 2, c + 4).value = 'ស្រី';
          ws.getCell(r + 3, c).value = grp.d.classes;
          ws.getCell(r + 3, c + 1).value = grp.d.newTotal;
          ws.getCell(r + 3, c + 2).value = grp.d.newFemale;
          ws.getCell(r + 3, c + 3).value = grp.d.repTotal;
          ws.getCell(r + 3, c + 4).value = grp.d.repFemale;
        });
        ws.mergeCells(r, 36, r + 2, 36); ws.getCell(r, 36).value = 'ផ្សេងៗ';
        ws.getCell(r + 3, 36).value = '';
        styleRange(r, 1, r + 2, 36, { bold: true, border: true, fill: headerFill, size: 8 });
        styleRange(r + 3, 1, r + 3, 36, { border: true, size: 8.5 });
        styleRange(r + 3, 31, r + 3, 35, { bold: true, border: true, fill: grandFill, size: 8.5 });
        setColWidths([...Array(35).fill(5.5), 10]);
        writeFooter(r + 4, 36, [noteRooms, `- សិស្សថ្មី + សិស្សត្រួត = សិស្សចូលរៀនក្នុងឆ្នាំសិក្សា${ay}`, noteArabic]);
        break;
      }

      case 'app2_1': {
        const totalCols = 24;
        const r = writeHeader(totalCols, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        const groups = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        groups.forEach((grp, idx) => {
          const c = idx * 3 + 1;
          ws.mergeCells(r, c, r, c + 2); ws.getCell(r, c).value = grp.lbl;
          ws.mergeCells(r + 1, c, r + 2, c); ws.getCell(r + 1, c).value = 'ថ្នាក់';
          ws.mergeCells(r + 1, c + 1, r + 1, c + 2); ws.getCell(r + 1, c + 1).value = 'សិស្ស';
          ws.getCell(r + 2, c + 1).value = 'សរុប'; ws.getCell(r + 2, c + 2).value = 'ស្រី';
          ws.getCell(r + 3, c).value = grp.d.classes;
          ws.getCell(r + 3, c + 1).value = grp.d.total;
          ws.getCell(r + 3, c + 2).value = grp.d.female;
        });
        ws.mergeCells(r, 22, r + 2, 22); ws.getCell(r, 22).value = 'ចំនួន\nបន្ទប់\nសរុប';
        ws.mergeCells(r, 23, r + 2, 23); ws.getCell(r, 23).value = 'ចំនួន\nបន្ទប់\nរៀន';
        ws.mergeCells(r, 24, r + 2, 24); ws.getCell(r, 24).value = 'ផ្សេងៗ';
        ws.getCell(r + 3, 22).value = toArabicNum(sc.totalRooms);
        ws.getCell(r + 3, 23).value = toArabicNum(sc.teachingRooms);
        ws.getCell(r + 3, 24).value = '';
        styleRange(r, 1, r + 2, 24, { bold: true, border: true, fill: headerFill, size: 8.5 });
        styleRange(r + 3, 1, r + 3, 24, { border: true, size: 9 });
        styleRange(r + 3, 19, r + 3, 21, { bold: true, border: true, fill: grandFill, size: 9 });
        setColWidths([...Array(21).fill(6.5), 9, 9, 10]);
        writeFooter(r + 4, 24, [noteRooms, `- សិស្សថ្មី + សិស្សត្រួត = សិស្សចូលរៀនក្នុងឆ្នាំសិក្សា${ay}`, noteArabic]);
        break;
      }

      case 'app3': {
        const a = st.ageStats;
        const r = writeHeader(19, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.mergeCells(r, 1, r, 8); ws.getCell(r, 1).value = 'ចំនួនសិស្សក្នុងមធ្យមសិក្សាបឋមភូមិ ( ថ្នាក់ទី៧ ដល់ទី៩ )';
        ws.mergeCells(r, 9, r, 16); ws.getCell(r, 9).value = 'ចំនួនសិស្សក្នុងមធ្យមសិក្សាទុតិយភូមិ ( ថ្នាក់ទី១០ ដល់ទី១២ )';
        ws.mergeCells(r, 17, r + 1, 18); ws.getCell(r, 17).value = 'សរុបរួម';
        ws.mergeCells(r, 19, r + 2, 19); ws.getCell(r, 19).value = 'ផ្សេងៗ';
        const subLbls = ['ក្រោមអាយុ១២ឆ្នាំ', 'ពីអាយុ១២-១៤ឆ្នាំ', 'ពីអាយុ១៥ឆ្នាំឡើង', 'សរុប', 'ក្រោមអាយុ១៥ឆ្នាំ', 'ពីអាយុ១៥-១៧ឆ្នាំ', 'ពីអាយុ១៨ឆ្នាំឡើង', 'សរុប'];
        subLbls.forEach((lbl, idx) => {
          const c = idx * 2 + 1;
          ws.mergeCells(r + 1, c, r + 1, c + 1); ws.getCell(r + 1, c).value = lbl;
        });
        for (let i = 0; i < 9; i++) {
          ws.getCell(r + 2, i * 2 + 1).value = 'សរុប';
          ws.getCell(r + 2, i * 2 + 2).value = 'ស្រី';
        }
        const vals = [a.lowerUnder12T, a.lowerUnder12F, a.lower12to14T, a.lower12to14F, a.lower15PlusT, a.lower15PlusF, a.lowerTotalT, a.lowerTotalF, a.upperUnder15T, a.upperUnder15F, a.upper15to17T, a.upper15to17F, a.upper18PlusT, a.upper18PlusF, a.upperTotalT, a.upperTotalF, a.grandTotalT, a.grandTotalF, a.unknownDobCount > 0 ? `ខ្វះថ្ងៃកំណើត: ${a.unknownDobCount}` : ''];
        vals.forEach((v, i) => { ws.getCell(r + 3, i + 1).value = v; });
        styleRange(r, 1, r + 2, 19, { bold: true, border: true, fill: headerFill, size: 8.5 });
        styleRange(r + 3, 1, r + 3, 19, { border: true, size: 9 });
        styleRange(r + 3, 17, r + 3, 18, { bold: true, border: true, fill: grandFill, size: 9 });
        setColWidths([...Array(18).fill(7.5), 14]);
        writeFooter(r + 4, 19, [noteArabic]);
        break;
      }

      case 'app4': {
        const r = writeHeader(22, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        const groups = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        groups.forEach((grp, idx) => {
          const c = idx * 3 + 1;
          ws.mergeCells(r, c, r, c + 2); ws.getCell(r, c).value = grp.lbl;
          ws.mergeCells(r + 1, c, r + 2, c); ws.getCell(r + 1, c).value = 'ថ្នាក់';
          ws.mergeCells(r + 1, c + 1, r + 1, c + 2); ws.getCell(r + 1, c + 1).value = 'សិស្សបោះបង់';
          ws.getCell(r + 2, c + 1).value = 'សរុប'; ws.getCell(r + 2, c + 2).value = 'ស្រី';
          ws.getCell(r + 3, c).value = grp.d.classes;
          ws.getCell(r + 3, c + 1).value = grp.d.dropTotal;
          ws.getCell(r + 3, c + 2).value = grp.d.dropFemale;
        });
        ws.mergeCells(r, 22, r + 2, 22); ws.getCell(r, 22).value = 'ផ្សេងៗ';
        ws.getCell(r + 3, 22).value = '';
        styleRange(r, 1, r + 2, 22, { bold: true, border: true, fill: headerFill, size: 8.5 });
        styleRange(r + 3, 1, r + 3, 22, { border: true, size: 9 });
        styleRange(r + 3, 19, r + 3, 21, { bold: true, border: true, fill: grandFill, size: 9 });
        setColWidths([...Array(21).fill(6.8), 10]);
        writeFooter(r + 4, 22, ['- សិស្សបោះបង់ការសិក្សាគឺជាសិស្សដែលមិនបានបន្តការសិក្សា', noteArabic, "រូបមន្ត៖ Y = [ X - ( X' + X'' ) ] + Y' (X=ឆ្នាំចាស់, Y=ឆ្នាំថ្មី, X'=ផ្ទេរចេញ, X''=បោះបង់ពិតប្រាកដ, Y'=ផ្ទេរចូល)"]);
        break;
      }

      case 'app5':
      case 'app6': {
        const isIn = def.id === 'app5';
        const subLbl = isIn ? 'សិស្សផ្ទេរចូល' : 'សិស្សផ្ទេរចេញ';
        const tK = isIn ? 'trInTotal' : 'trOutTotal';
        const fK = isIn ? 'trInFemale' : 'trOutFemale';
        const r = writeHeader(15, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        const groups = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        groups.forEach((grp, idx) => {
          const c = idx * 2 + 1;
          ws.mergeCells(r, c, r, c + 1); ws.getCell(r, c).value = grp.lbl;
          ws.mergeCells(r + 1, c, r + 1, c + 1); ws.getCell(r + 1, c).value = subLbl;
          ws.getCell(r + 2, c).value = 'សរុប'; ws.getCell(r + 2, c + 1).value = 'ស្រី';
          ws.getCell(r + 3, c).value = grp.d[tK]; ws.getCell(r + 3, c + 1).value = grp.d[fK];
        });
        ws.mergeCells(r, 15, r + 2, 15); ws.getCell(r, 15).value = 'ផ្សេងៗ';
        ws.getCell(r + 3, 15).value = '';
        styleRange(r, 1, r + 2, 15, { bold: true, border: true, fill: headerFill, size: 9 });
        styleRange(r + 3, 1, r + 3, 15, { border: true, size: 9.5 });
        styleRange(r + 3, 13, r + 3, 14, { bold: true, border: true, fill: grandFill, size: 9.5 });
        setColWidths([...Array(14).fill(8), 12]);
        writeFooter(r + 4, 15, [noteArabic]);
        break;
      }

      case 'app7': {
        const sm = st.streamSummary;
        const r = writeHeader(22, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.mergeCells(r, 1, r, 6); ws.getCell(r, 1).value = 'ថ្នាក់ទី១១';
        ws.mergeCells(r, 7, r, 12); ws.getCell(r, 7).value = 'ថ្នាក់ទី១២';
        ws.mergeCells(r, 13, r, 18); ws.getCell(r, 13).value = 'សរុប';
        ws.mergeCells(r, 19, r + 1, 21); ws.getCell(r, 19).value = 'សរុបរួម';
        ws.mergeCells(r, 22, r + 2, 22); ws.getCell(r, 22).value = 'ផ្សេងៗ';
        for (let i = 0; i < 3; i++) {
          ws.mergeCells(r + 1, i * 6 + 1, r + 1, i * 6 + 3); ws.getCell(r + 1, i * 6 + 1).value = 'ផ្នែកវិទ្យាសាស្ត្រ';
          ws.mergeCells(r + 1, i * 6 + 4, r + 1, i * 6 + 6); ws.getCell(r + 1, i * 6 + 4).value = 'ផ្នែកវិទ្យាសាស្ត្រសង្គម';
        }
        for (let i = 0; i < 7; i++) {
          ws.getCell(r + 2, i * 3 + 1).value = 'ថ្នាក់';
          ws.getCell(r + 2, i * 3 + 2).value = 'សរុប';
          ws.getCell(r + 2, i * 3 + 3).value = 'ស្រី';
        }
        const vals = [sm.g11SciC, sm.g11SciT, sm.g11SciF, sm.g11SocC, sm.g11SocT, sm.g11SocF, sm.g12SciC, sm.g12SciT, sm.g12SciF, sm.g12SocC, sm.g12SocT, sm.g12SocF, sm.sciTotalC, sm.sciTotalT, sm.sciTotalF, sm.socTotalC, sm.socTotalT, sm.socTotalF, sm.grandC, sm.grandT, sm.grandF, ''];
        vals.forEach((v, i) => { ws.getCell(r + 3, i + 1).value = v; });
        styleRange(r, 1, r + 2, 22, { bold: true, border: true, fill: headerFill, size: 8.5 });
        styleRange(r + 3, 1, r + 3, 22, { border: true, size: 9 });
        styleRange(r + 3, 19, r + 3, 21, { bold: true, border: true, fill: grandFill, size: 9 });
        setColWidths([...Array(21).fill(6.8), 10]);
        writeFooter(r + 4, 22, [noteArabic]);
        break;
      }

      case 'app8': {
        const r = writeHeader(12, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.mergeCells(r, 1, r, 2); ws.getCell(r, 1).value = 'ចំនួនសរុប';
        ws.mergeCells(r, 3, r, 4); ws.getCell(r, 3).value = 'កំពុងប្រើប្រាស់';
        ws.mergeCells(r, 5, r, 6); ws.getCell(r, 5).value = 'មិនប្រើប្រាស់ទ្រុឌទ្រោម';
        ws.mergeCells(r, 7, r, 8); ws.getCell(r, 7).value = `សាងសង់ថ្មី(${yr})`;
        ws.mergeCells(r, 9, r, 10); ws.getCell(r, 9).value = 'ចំណាយថវិកា / គិតជា';
        ws.mergeCells(r, 11, r + 1, 11); ws.getCell(r, 11).value = 'ប្រភពថវិកា';
        ws.mergeCells(r, 12, r + 1, 12); ws.getCell(r, 12).value = 'ផ្សេងៗ';
        ['ខ្នង', 'បន្ទប់', 'ខ្នង', 'បន្ទប់', 'ខ្នង', 'បន្ទប់', 'ខ្នង', 'បន្ទប់', 'រៀល', 'ដុល្លារ'].forEach((h, i) => { ws.getCell(r + 1, i + 1).value = h; });
        [bd.totalBlocks, bd.totalRooms, bd.inUseBlocks, bd.inUseRooms, bd.dilapidatedBlocks, bd.dilapidatedRooms, bd.newBlocks, bd.newRooms, bd.newCostRiel, bd.newCostUsd, bd.newSource, bd.newNote].forEach((v, i) => { ws.getCell(r + 2, i + 1).value = v; });
        styleRange(r, 1, r + 1, 12, { bold: true, border: true, fill: headerFill, size: 9 });
        styleRange(r + 2, 1, r + 2, 12, { border: true, size: 9.5 });
        setColWidths([9, 9, 9, 9, 10, 10, 9, 9, 13, 11, 15, 12]);
        writeFooter(r + 3, 12, [noteArabic]);
        break;
      }

      case 'app9': {
        const r = writeHeader(7, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.mergeCells(r, 1, r, 2); ws.getCell(r, 1).value = 'ចំនួនសរុបដែលមាន';
        ws.mergeCells(r, 3, r, 4); ws.getCell(r, 3).value = `ចំនួនបានជួសជុល(${yr})`;
        ws.mergeCells(r, 5, r + 1, 5); ws.getCell(r, 5).value = 'ចំណាយថវិកា ( គិតជារៀល )';
        ws.mergeCells(r, 6, r + 1, 6); ws.getCell(r, 6).value = 'ប្រភពថវិកា ( ម្ចាស់ជំនួយ )';
        ws.mergeCells(r, 7, r + 1, 7); ws.getCell(r, 7).value = 'ផ្សេងៗ';
        ['ខ្នង', 'បន្ទប់', 'ខ្នង', 'បន្ទប់'].forEach((h, i) => { ws.getCell(r + 1, i + 1).value = h; });
        [bd.totalBlocks, bd.totalRooms, bd.repairedBlocks, bd.repairedRooms, bd.repairCostRiel, bd.repairSource, bd.repairNote].forEach((v, i) => { ws.getCell(r + 2, i + 1).value = v; });
        styleRange(r, 1, r + 1, 7, { bold: true, border: true, fill: headerFill, size: 9.5 });
        styleRange(r + 2, 1, r + 2, 7, { border: true, size: 10 });
        setColWidths([12, 12, 12, 12, 22, 24, 15]);
        writeFooter(r + 3, 7, [noteArabic]);
        break;
      }

      case 'app10': {
        const r = writeHeader(16, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.mergeCells(r, 1, r, 3); ws.getCell(r, 1).value = 'បណ្ណាល័យ';
        ws.mergeCells(r, 4, r, 6); ws.getCell(r, 4).value = 'បន្ទប់ពិសោធន៍';
        ws.mergeCells(r, 7, r, 9); ws.getCell(r, 7).value = 'បន្ទប់កុំព្យូទ័រ';
        ws.mergeCells(r, 10, r, 12); ws.getCell(r, 10).value = 'ចំនួនកុំព្យូទ័រ';
        ws.mergeCells(r, 13, r, 16); ws.getCell(r, 13).value = 'ថាមពលប្រើប្រាស់';
        const sub = ['មាន/គ្មាន', 'ប្រើប្រាស់', 'មិនប្រើប្រាស់', 'មាន/គ្មាន', 'ប្រើប្រាស់', 'មិនប្រើប្រាស់', 'មាន/គ្មាន', 'ប្រើប្រាស់', 'មិនប្រើប្រាស់', 'មាន/គ្មាន', 'ប្រើប្រាស់', 'មិនប្រើប្រាស់', 'ម៉ាស៊ីនភ្លើង', 'អគ្គិសនី', 'ថាមពលព្រះអាទិត្យ', 'អាគុយ'];
        sub.forEach((h, i) => { ws.getCell(r + 1, i + 1).value = h; });
        [fc.libHas, fc.libUse, fc.libUnused, fc.labHas, fc.labUse, fc.labUnused, fc.compRoomHas, fc.compRoomUse, fc.compRoomUnused, fc.compTotal, fc.compUse, fc.compUnused, fc.powerGenerator, fc.powerElectricity, fc.powerSolar, fc.powerBattery].forEach((v, i) => { ws.getCell(r + 2, i + 1).value = v; });
        styleRange(r, 1, r + 1, 16, { bold: true, border: true, fill: headerFill, size: 8.5 });
        styleRange(r + 2, 1, r + 2, 16, { border: true, size: 9.5 });
        setColWidths(Array(16).fill(10));
        writeFooter(r + 3, 16, ['- ប្រសិនបើមានឬប្រើប្រាស់ សូមបំពេញទិន្នន័យជាលេខអារ៉ាប់ (1), បើមិនមានឬមិនប្រើប្រាស់ សូមបំពេញលេខ (0)']);
        break;
      }

      case 'app11': {
        const r = writeHeader(15, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.mergeCells(r, 1, r, 7); ws.getCell(r, 1).value = 'ទីលានកីឡា';
        ws.mergeCells(r, 8, r, 14); ws.getCell(r, 8).value = 'ចំនួនសម្ភារៈកីឡា';
        ws.mergeCells(r, 15, r + 1, 15); ws.getCell(r, 15).value = 'ផ្សេងៗ';
        ['បាល់ទាត់', 'បាល់ទះ', 'បាល់បោះ', 'ឡើងខ្សែពួរ', 'លោតកម្ពស់', 'លោតចម្ងាយ', 'អាងហែលទឹក', 'បាល់ទាត់', 'បាល់ទះ', 'សំណាញ់', 'បាល់បោះ', 'ខ្សែពួរ', 'ដុំដែក', 'សី'].forEach((h, i) => { ws.getCell(r + 1, i + 1).value = h; });
        [fc.fieldFootball, fc.fieldVolleyball, fc.fieldBasketball, fc.fieldRope, fc.fieldHighJump, fc.fieldLongJump, fc.fieldPool, fc.eqFootball, fc.eqVolleyball, fc.eqNet, fc.eqBasketball, fc.eqRope, fc.eqShotput, fc.eqShuttlecock, fc.sportNote].forEach((v, i) => { ws.getCell(r + 2, i + 1).value = v; });
        styleRange(r, 1, r + 1, 15, { bold: true, border: true, fill: headerFill, size: 8.5 });
        styleRange(r + 2, 1, r + 2, 15, { border: true, size: 9.5 });
        setColWidths(Array(15).fill(9.5));
        writeFooter(r + 3, 15, ['- ទីលានកីឡា ប្រសិនបើមាន សូមបំពេញ (1), បើមិនមាន សូមបំពេញ (0)', '- ចំនួនសម្ភារៈកីឡា បំពេញតាមចំនួនជាក់ស្តែង']);
        break;
      }

      case 'app12':
      case 'app13':
      case 'app14': {
        const prefix = def.id === 'app12' ? 'eng' : (def.id === 'app13' ? 'fr' : 'bi');
        const cK = `${prefix}Classes`, tK = `${prefix}Total`, fK = `${prefix}Female`;
        const r = writeHeader(22, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        const groups = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        groups.forEach((grp, idx) => {
          const c = idx * 3 + 1;
          ws.mergeCells(r, c, r, c + 2); ws.getCell(r, c).value = grp.lbl;
          ws.getCell(r + 1, c).value = 'ថ្នាក់'; ws.getCell(r + 1, c + 1).value = 'សរុប'; ws.getCell(r + 1, c + 2).value = 'ស្រី';
          ws.getCell(r + 2, c).value = grp.d[cK]; ws.getCell(r + 2, c + 1).value = grp.d[tK]; ws.getCell(r + 2, c + 2).value = grp.d[fK];
        });
        ws.mergeCells(r, 22, r + 1, 22); ws.getCell(r, 22).value = 'ផ្សេងៗ';
        ws.getCell(r + 2, 22).value = '';
        styleRange(r, 1, r + 1, 22, { bold: true, border: true, fill: headerFill, size: 8.5 });
        styleRange(r + 2, 1, r + 2, 22, { border: true, size: 9 });
        styleRange(r + 2, 19, r + 2, 21, { bold: true, border: true, fill: grandFill, size: 9 });
        setColWidths([...Array(21).fill(6.8), 10]);
        writeFooter(r + 3, 22, [noteArabic]);
        break;
      }

      case 'app15': {
        const tTot = toArabicNum(fc.teacherToiletUse) + toArabicNum(fc.teacherToiletBroken);
        const sTot = toArabicNum(fc.studentToiletUse) + toArabicNum(fc.studentToiletBroken);
        const r = writeHeader(16, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.getCell(r, 1).value = 'អគារបន្ទប់ទឹក';
        ws.mergeCells(r, 2, r, 3); ws.getCell(r, 2).value = 'ចំនួនបន្ទប់ទឹក';
        ws.mergeCells(r, 4, r, 6); ws.getCell(r, 4).value = 'បង្គន់អនាម័យសម្រាប់គ្រូ';
        ws.mergeCells(r, 7, r, 9); ws.getCell(r, 7).value = 'បង្គន់អនាម័យសម្រាប់សិស្ស';
        ws.mergeCells(r, 10, r, 15); ws.getCell(r, 10).value = 'ប្រភពទឹក';
        ws.mergeCells(r, 16, r + 1, 16); ws.getCell(r, 16).value = 'បរិយាយ';
        ['សរុប', 'សរុប', 'ខូច', 'កំពុងប្រើប្រាស់', 'ខូច', 'សរុប', 'កំពុងប្រើប្រាស់', 'ខូច', 'សរុប', 'ទឹកម៉ាស៊ីន', 'អណ្តូងស្នប់', 'អណ្តូងជីក', 'ស្រះ', 'ទឹកស្អាត', 'ប្រព័ន្ធចម្រោះទឹកស្អាត'].forEach((h, i) => { ws.getCell(r + 1, i + 1).value = h; });
        [fc.toiletBuildings, tTot + sTot, toArabicNum(fc.teacherToiletBroken) + toArabicNum(fc.studentToiletBroken), fc.teacherToiletUse, fc.teacherToiletBroken, tTot, fc.studentToiletUse, fc.studentToiletBroken, sTot, fc.waterTap, fc.waterPumpWell, fc.waterDugWell, fc.waterPond, fc.waterClean, fc.waterFilter, fc.sanitationNote].forEach((v, i) => { ws.getCell(r + 2, i + 1).value = v; });
        styleRange(r, 1, r + 1, 16, { bold: true, border: true, fill: headerFill, size: 8.5 });
        styleRange(r + 2, 1, r + 2, 16, { border: true, size: 9.5 });
        setColWidths(Array(16).fill(10));
        writeFooter(r + 3, 16, ['- សូមបំពេញទិន្នន័យជាលេខអារ៉ាប់តាមចំនួនជាក់ស្តែង ដោយមិនប្រើធិច']);
        break;
      }

      case 'app16': {
        const r = writeHeader(5, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ['ឈ្មោះសាលា', 'គ្រោះទឹកជំនន់', 'ខ្យល់ព្យុះ', 'អគ្គិសភ័យ', 'ផ្សេងៗ ( បរិមាណខូចខាត )'].forEach((h, i) => { ws.getCell(r, i + 1).value = h; });
        [sc.shortName, fc.disasterFlood, fc.disasterStorm, fc.disasterFire, fc.disasterOther].forEach((v, i) => { ws.getCell(r + 1, i + 1).value = v; });
        styleRange(r, 1, r, 5, { bold: true, border: true, fill: headerFill, size: 9.5 });
        styleRange(r + 1, 1, r + 1, 5, { border: true, size: 10 });
        setColWidths([20, 16, 16, 16, 26]);
        writeFooter(r + 2, 5, ['- ប្រសិនបើមាន សូមបំពេញលេខអារ៉ាប់ (1), បើមិនមាន សូមបំពេញលេខ (0)']);
        break;
      }

      case 'app17': {
        const s17 = st.staff.app17;
        const r = writeHeader(34, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.mergeCells(r, 1, r + 2, 1); ws.getCell(r, 1).value = 'ល.រ';
        ws.mergeCells(r, 2, r, 9); ws.getCell(r, 2).value = 'ចំនួនបុគ្គលិក';
        ws.mergeCells(r, 10, r, 17); ws.getCell(r, 10).value = 'បុគ្គលិកបង្រៀន';
        ws.mergeCells(r, 18, r, 25); ws.getCell(r, 18).value = 'បុ.មិនបង្រៀន';
        ws.mergeCells(r, 26, r, 31); ws.getCell(r, 26).value = 'គ្រូព្យួរ និងឈឺរ៉ាំរ៉ៃ';
        ws.mergeCells(r, 32, r + 1, 33); ws.getCell(r, 32).value = 'គ្រូរៀនបន្ត';
        ws.mergeCells(r, 34, r + 2, 34); ws.getCell(r, 34).value = 'ផ្សេងៗ';
        const lvl4 = ['ម.ទុតិយភូមិ', 'ម.បឋមភូមិ', 'បឋម', 'សរុបរួម'];
        [2, 10, 18].forEach(base => {
          lvl4.forEach((lbl, i) => { ws.mergeCells(r + 1, base + i * 2, r + 1, base + i * 2 + 1); ws.getCell(r + 1, base + i * 2).value = lbl; });
        });
        ['មទភ', 'មបភ', 'បឋម'].forEach((lbl, i) => { ws.mergeCells(r + 1, 26 + i * 2, r + 1, 27 + i * 2); ws.getCell(r + 1, 26 + i * 2).value = lbl; });
        for (let i = 0; i < 16; i++) {
          ws.getCell(r + 2, 2 + i * 2).value = 'សរុប';
          ws.getCell(r + 2, 3 + i * 2).value = 'ស្រី';
        }
        const vals = [
          1,
          s17.total.upper.t, s17.total.upper.f, s17.total.lower.t, s17.total.lower.f, s17.total.primary.t, s17.total.primary.f, s17.total.all.t, s17.total.all.f,
          s17.teaching.upper.t, s17.teaching.upper.f, s17.teaching.lower.t, s17.teaching.lower.f, s17.teaching.primary.t, s17.teaching.primary.f, s17.teaching.all.t, s17.teaching.all.f,
          s17.nonTeaching.upper.t, s17.nonTeaching.upper.f, s17.nonTeaching.lower.t, s17.nonTeaching.lower.f, s17.nonTeaching.primary.t, s17.nonTeaching.primary.f, s17.nonTeaching.all.t, s17.nonTeaching.all.f,
          s17.suspended.upper.t, s17.suspended.upper.f, s17.suspended.lower.t, s17.suspended.lower.f, s17.suspended.primary.t, s17.suspended.primary.f,
          s17.furtherStudy.t, s17.furtherStudy.f, s17.noteParts.join(', ')
        ];
        vals.forEach((v, i) => {
          ws.getCell(r + 3, i + 1).value = v;
          ws.getCell(r + 4, i + 1).value = i === 0 ? 'សរុប' : (i === 33 ? '' : v);
        });
        styleRange(r, 1, r + 2, 34, { bold: true, border: true, fill: headerFill, size: 7.5 });
        styleRange(r + 3, 1, r + 3, 34, { border: true, size: 8.5 });
        styleRange(r + 4, 1, r + 4, 34, { bold: true, border: true, fill: grandFill, size: 8.5 });
        setColWidths([6, ...Array(32).fill(5.5), 14]);
        writeFooter(r + 5, 34, ['បញ្ជាក់ៈ ត្រង់ផ្សេងៗ សូមបំពេញ ( ចូលនិវត្តន៍ គ្រូថ្មី ព្យួរឈ្មោះ លំហែមាតុភាព ឬឈឺរ៉ាំរ៉ៃ )']);
        break;
      }

      case 'app18': {
        const r = writeHeader(24, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.mergeCells(r, 1, r, 8); ws.getCell(r, 1).value = 'សាងសង់ដោយក្រសួងអប់រំ យុវជន និងកីឡា';
        ws.mergeCells(r, 9, r, 16); ws.getCell(r, 9).value = 'សាងសង់ដោយសប្បុរសជន/អង្គការ';
        ws.mergeCells(r, 17, r, 24); ws.getCell(r, 17).value = 'សាងសង់ដោយថ្នាក់ដឹកនាំរដ្ឋាភិបាល';
        const sub4 = ['ចំនួនសរុប', 'កំពុងប្រើប្រាស់', 'សល់មិនបានប្រើ', 'ទ្រុឌទ្រោម'];
        [1, 9, 17].forEach(base => {
          sub4.forEach((lbl, i) => { ws.mergeCells(r + 1, base + i * 2, r + 1, base + i * 2 + 1); ws.getCell(r + 1, base + i * 2).value = lbl; });
        });
        for (let i = 0; i < 12; i++) {
          ws.getCell(r + 2, i * 2 + 1).value = 'ខ្នង';
          ws.getCell(r + 2, i * 2 + 2).value = 'បន្ទប់';
        }
        const vals = [bd.moeysTotalB, bd.moeysTotalR, bd.moeysUseB, bd.moeysUseR, bd.moeysUnusedB, bd.moeysUnusedR, bd.moeysDilapB, bd.moeysDilapR, bd.ngoTotalB, bd.ngoTotalR, bd.ngoUseB, bd.ngoUseR, bd.ngoUnusedB, bd.ngoUnusedR, bd.ngoDilapB, bd.ngoDilapR, bd.govTotalB, bd.govTotalR, bd.govUseB, bd.govUseR, bd.govUnusedB, bd.govUnusedR, bd.govDilapB, bd.govDilapR];
        vals.forEach((v, i) => { ws.getCell(r + 3, i + 1).value = v; });
        styleRange(r, 1, r + 2, 24, { bold: true, border: true, fill: headerFill, size: 8 });
        styleRange(r + 3, 1, r + 3, 24, { border: true, size: 9 });
        setColWidths(Array(24).fill(6.8));
        writeFooter(r + 4, 24, [noteArabic]);
        break;
      }

      case 'app19': {
        const r = writeHeader(43, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        const groups = [...S5S6_GRADE_NUMS.map(g => ({ lbl: S5S6_GRADE_LABELS[g], d: st.grades[g] })), { lbl: 'សរុបរួម', d: st.totals }];
        groups.forEach((grp, idx) => {
          const c = idx * 6 + 1;
          ws.mergeCells(r, c, r, c + 5); ws.getCell(r, c).value = grp.lbl;
          ws.mergeCells(r + 1, c, r + 1, c + 1); ws.getCell(r + 1, c).value = 'ប្រភេទ១';
          ws.mergeCells(r + 1, c + 2, r + 1, c + 3); ws.getCell(r + 1, c + 2).value = 'ប្រភេទ២';
          ws.mergeCells(r + 1, c + 4, r + 1, c + 5); ws.getCell(r + 1, c + 4).value = 'គ្រួសារហានិភ័យ';
          for (let j = 0; j < 3; j++) {
            ws.getCell(r + 2, c + j * 2).value = 'សរុប';
            ws.getCell(r + 2, c + j * 2 + 1).value = 'ស្រី';
          }
          [grp.d.poor1T, grp.d.poor1F, grp.d.poor2T, grp.d.poor2F, grp.d.riskT, grp.d.riskF].forEach((v, j) => {
            ws.getCell(r + 3, c + j).value = v;
          });
        });
        ws.mergeCells(r, 43, r + 2, 43); ws.getCell(r, 43).value = 'ផ្សេងៗ';
        ws.getCell(r + 3, 43).value = '';
        styleRange(r, 1, r + 2, 43, { bold: true, border: true, fill: headerFill, size: 7.5 });
        styleRange(r + 3, 1, r + 3, 43, { border: true, size: 8 });
        styleRange(r + 3, 37, r + 3, 42, { bold: true, border: true, fill: grandFill, size: 8 });
        setColWidths([...Array(42).fill(5), 10]);
        writeFooter(r + 4, 43, [noteArabic]);
        break;
      }

      case 'app20': {
        const rows20 = st.staff.app20Rows;
        const tot20 = st.staff.app20Totals;
        const upperTeach = st.staff.app17.teaching.upper;
        const r = writeHeader(23, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        ws.mergeCells(r, 1, r + 2, 1); ws.getCell(r, 1).value = 'ល.រ';
        ws.mergeCells(r, 2, r + 2, 2); ws.getCell(r, 2).value = 'ឯកទេស';
        ['នាយក.គណៈគ្រប់គ្រង', 'នាយករង', 'បុគ្គលិកទីចាត់ការ', 'បុគ្គលិកបង្រៀន', 'សរុបរួម'].forEach((lbl, i) => {
          const c = 3 + i * 4;
          ws.mergeCells(r, c, r, c + 3); ws.getCell(r, c).value = lbl;
          ws.mergeCells(r + 1, c, r + 1, c + 1); ws.getCell(r + 1, c).value = 'មទភ';
          ws.mergeCells(r + 1, c + 2, r + 1, c + 3); ws.getCell(r + 1, c + 2).value = 'មបភ';
          ws.getCell(r + 2, c).value = 'សរុប'; ws.getCell(r + 2, c + 1).value = 'ស្រី';
          ws.getCell(r + 2, c + 2).value = 'សរុប'; ws.getCell(r + 2, c + 3).value = 'ស្រី';
        });
        ws.mergeCells(r, 23, r + 2, 23); ws.getCell(r, 23).value = 'ផ្សេងៗ';
        styleRange(r, 1, r + 2, 23, { bold: true, border: true, fill: headerFill, size: 8 });

        let curR = r + 3;
        rows20.forEach(row => {
          ws.getCell(curR, 1).value = row.no;
          ws.getCell(curR, 2).value = row.label;
          let col = 3;
          ['director', 'deputy', 'office', 'teaching', 'total'].forEach(cat => {
            [row[cat].upper.t, row[cat].upper.f, row[cat].lower.t, row[cat].lower.f].forEach(v => {
              ws.getCell(curR, col++).value = v > 0 ? v : '';
            });
          });
          ws.getCell(curR, 23).value = row.note || '';
          styleRange(curR, 1, curR, 23, { border: true, size: 8.5 });
          ws.getCell(curR, 2).alignment = { horizontal: 'left', vertical: 'middle' };
          curR++;
        });
        ws.mergeCells(curR, 1, curR, 2); ws.getCell(curR, 1).value = 'សរុប';
        let col = 3;
        ['director', 'deputy', 'office', 'teaching', 'total'].forEach(cat => {
          [tot20[cat].upper.t, tot20[cat].upper.f, tot20[cat].lower.t, tot20[cat].lower.f].forEach(v => {
            ws.getCell(curR, col++).value = v;
          });
        });
        ws.getCell(curR, 23).value = '';
        styleRange(curR, 1, curR, 23, { bold: true, border: true, fill: grandFill, size: 8.5 });
        setColWidths([5.5, 16, ...Array(20).fill(5.8), 10]);
        writeFooter(curR + 1, 23, [
          '- បើមានឯកទេសពីរ យកឯកទេសទី១ជាគោល (ឧ. បើឯកទេសភាសាខ្មែរ-ពលរដ្ឋ គឺយកឯកទេសភាសាខ្មែរ)',
          `- គ្រូបង្រៀនកម្រិតឧត្តមឬគ្រូមធ្យមសិក្សាទុតិយភូមិ (ថ្នាក់ទី១០-១២) សរុប ${upperTeach.t} នាក់ / ស្រី ${upperTeach.f} នាក់`,
          noteArabic
        ]);
        break;
      }

      case 'app21': {
        const list = st.staff.app21List || [];
        const r = writeHeader(13, `${def.title} ឆ្នាំសិក្សា${ay}`, def.badge);
        const cols = ['ល.រ', 'គោត្តនាម-នាម', 'ភេទ', 'ថ្ងៃខែឆ្នាំកំណើត', 'ក្របខ័ណ្ឌ', 'ឯកទេស', 'តួនាទី', 'ថ្ងៃខែឆ្នាំចូល\nបម្រើការងារ', 'កម្រិតវប្បធម៌', 'ទីកន្លែងកំណើត', 'អាស័យដ្ឋានបច្ចុប្បន្ន\n(ភូមិ ឃុំ ស្រុក ខេត្ត)', 'លេខទូរស័ព្ទ', 'ផ្សេងៗ'];
        cols.forEach((h, i) => { ws.getCell(r, i + 1).value = h; });
        ws.getRow(r).height = 30;
        styleRange(r, 1, r, 13, { bold: true, border: true, fill: headerFill, size: 8.5 });
        let curR = r + 1;
        list.forEach((t, idx) => {
          const vals = [idx + 1, t.khmerName, t.gender === 'ស្រី' ? 'ស' : 'ប', this.formatReportDob(t.dob), t.framework, t.specialty, t.position, this.formatReportDob(t.startWorkDate), t.educationLevel, t.birthPlace, t.address, t.phone, t.note || ''];
          vals.forEach((v, i) => { ws.getCell(curR, i + 1).value = v; });
          styleRange(curR, 1, curR, 13, { border: true, size: 8.5 });
          [2, 6, 10, 11, 13].forEach(cIdx => { ws.getCell(curR, cIdx).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true }; });
          curR++;
        });
        setColWidths([5, 18, 5, 12, 9, 22, 14, 12, 12, 24, 24, 13, 14]);
        writeFooter(curR + 1, 13, []);
        break;
      }

      case 'narrative_school':
      case 'narrative_office': {
        const isOffice = def.id === 'narrative_office';
        const r = writeHeader(6, `របាយការណ៍អប់រំមធ្យមសិក្សា នាបវេសនកាល ឆ្នាំសិក្សា${ay}`, '', isOffice ? 'ការិយាល័យមធ្យមសិក្សាចំណេះទូទៅ' : sc.fullName);
        let rowIdx = r;
        const addLine = (txt, bold = false) => {
          ws.mergeCells(rowIdx, 1, rowIdx, 6);
          ws.getCell(rowIdx, 1).value = txt;
          ws.getCell(rowIdx, 1).font = { name: FONT_BODY, size: 9.5, bold };
          ws.getCell(rowIdx, 1).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
          rowIdx++;
        };
        const addTableRow = (vals, isHead = false) => {
          vals.forEach((v, i) => { ws.getCell(rowIdx, i + 1).value = v; });
          styleRange(rowIdx, 1, rowIdx, 6, { bold: isHead, border: true, fill: isHead ? headerFill : undefined, size: 9 });
          if (!isHead) ws.getCell(rowIdx, 1).alignment = { horizontal: 'left', vertical: 'middle' };
          rowIdx++;
        };

        addLine('១. សេចក្តីផ្តើម', true);
        addLine(`    ${sc.fullName} ស្ថិតនៅភូមិ ${sc.village} ឃុំ ${sc.commune} ស្រុក ${sc.district} ${sc.province} ប្រកាសបើកសាលាលេខ ${sc.proclamationNo || '........'} ចុះថ្ងៃទី ${sc.proclamationDate || '........'}។`);
        addLine('២. ផ្នែកមធ្យមសិក្សាសាធារណៈ', true);
        addLine(`២.១. សមិទ្ធផលគ្រឹះស្ថានសិក្សា (${py} ដល់ ${ay})៖ សាងសង់ថ្មី ${bd.newBlocks} ខ្នង (${bd.newRooms} បន្ទប់) • ជួសជុល ${bd.repairedBlocks} ខ្នង (${bd.repairedRooms} បន្ទប់)`);
        addLine(`២.២. ពិធីបើកបវេសនកាល៖ ថ្ងៃទី ${nr.openingDay} ខែ ${nr.openingMonth} ឆ្នាំ ${nr.openingYear} វេលាម៉ោង ${nr.openingTime} • ចាប់ផ្តើមសិក្សា ថ្ងៃទី ${nr.startStudyDay} ខែ ${nr.startStudyMonth} ឆ្នាំ ${nr.startStudyYear}`);
        addLine('២.៣. ស្ថិតិវិទ្យាល័យ (ពីថ្នាក់ទី៧ ដល់ទី១២)', true);
        addTableRow(['បរិយាយ', 'ប្រភេទ', py, ay, 'កើន / ថយ', 'ផ្សេងៗ'], true);
        const pyH = nr.prevYearHighSchool || {};
        const diff = (a, b) => {
          if (a === '' || a === null || a === undefined) return '';
          const n = toArabicNum(a, NaN);
          return isNaN(n) ? '' : (b - n);
        };
        addTableRow(['អគារសិក្សា (ខ្នង)', '', pyH.blocks ?? '', bd.totalBlocks, diff(pyH.blocks, bd.totalBlocks), '']);
        addTableRow(['ចំនួនបន្ទប់', '', pyH.rooms ?? '', sc.totalRooms, diff(pyH.rooms, sc.totalRooms), '']);
        addTableRow(['ថ្នាក់រៀន', '', pyH.classes ?? '', st.totals.classes, diff(pyH.classes, st.totals.classes), '']);
        addTableRow(['សិស្ស', 'សរុប', pyH.studentsTotal ?? '', st.totals.total, diff(pyH.studentsTotal, st.totals.total), '']);
        addTableRow(['សិស្ស', 'ស្រី', pyH.studentsFemale ?? '', st.totals.female, diff(pyH.studentsFemale, st.totals.female), '']);
        addTableRow(['បុគ្គលិក', 'សរុប', pyH.staffTotal ?? '', st.staff.totalCount, diff(pyH.staffTotal, st.staff.totalCount), '']);
        addTableRow(['បុគ្គលិក', 'ស្រី', pyH.staffFemale ?? '', st.staff.femaleCount, diff(pyH.staffFemale, st.staff.femaleCount), '']);
        addTableRow(['បុគ្គលិកបង្រៀន', 'សរុប', pyH.teachingTotal ?? '', st.staff.teachingTotal, diff(pyH.teachingTotal, st.staff.teachingTotal), '']);
        addTableRow(['បុគ្គលិកបង្រៀន', 'ស្រី', pyH.teachingFemale ?? '', st.staff.teachingFemale, diff(pyH.teachingFemale, st.staff.teachingFemale), '']);

        const pyL = nr.prevYearLower || {};
        const pyU = nr.prevYearUpper || {};
        addLine('២.៤. បម្រែបម្រួលស្ថិតិតាមកម្រិតភូមិសិក្សា', true);
        addLine('២.៤.១. មធ្យមសិក្សា បឋមភូមិ (ពីថ្នាក់ទី៧-៩)', true);
        addTableRow(['បរិយាយ', 'ប្រភេទ', py, ay, 'កើន / ថយ', 'ផ្សេងៗ'], true);
        addTableRow(['ថ្នាក់រៀន', '', pyL.classes ?? '', st.lowerTotals.classes, diff(pyL.classes, st.lowerTotals.classes), '']);
        addTableRow(['សិស្ស', 'សរុប', pyL.studentsTotal ?? '', st.lowerTotals.total, diff(pyL.studentsTotal, st.lowerTotals.total), '']);
        addTableRow(['សិស្ស', 'ស្រី', pyL.studentsFemale ?? '', st.lowerTotals.female, diff(pyL.studentsFemale, st.lowerTotals.female), '']);

        addLine('២.៤.២. មធ្យមសិក្សា ទុតិយភូមិ (ពីថ្នាក់ទី១០-១២)', true);
        addTableRow(['បរិយាយ', 'ប្រភេទ', py, ay, 'កើន / ថយ', 'ផ្សេងៗ'], true);
        addTableRow(['ថ្នាក់រៀន', '', pyU.classes ?? '', st.upperTotals.classes, diff(pyU.classes, st.upperTotals.classes), '']);
        addTableRow(['សិស្ស', 'សរុប', pyU.studentsTotal ?? '', st.upperTotals.total, diff(pyU.studentsTotal, st.upperTotals.total), '']);
        addTableRow(['សិស្ស', 'ស្រី', pyU.studentsFemale ?? '', st.upperTotals.female, diff(pyU.studentsFemale, st.upperTotals.female), '']);

        addLine('២.៥. គុណភាព និងប្រសិទ្ធភាពសេវាអប់រំមធ្យមសិក្សា', true);
        addTableRow(['គ្រឹះស្ថានមធ្យមសិក្សា', 'ប្រភេទ', 'ឡើងថ្នាក់', 'ត្រួតថ្នាក់', 'បោះបង់', 'ផ្សេងៗ'], true);
        addTableRow(['បឋមភូមិ (៧ដល់៩)', 'សរុប', st.lowerTotals.newTotal, st.lowerTotals.repTotal, st.lowerTotals.dropTotal, '']);
        addTableRow(['បឋមភូមិ (៧ដល់៩)', 'ស្រី', st.lowerTotals.newFemale, st.lowerTotals.repFemale, st.lowerTotals.dropFemale, '']);
        addTableRow(['ទុតិយភូមិ (១០ដល់១២)', 'សរុប', st.upperTotals.newTotal, st.upperTotals.repTotal, st.upperTotals.dropTotal, '']);
        addTableRow(['ទុតិយភូមិ (១០ដល់១២)', 'ស្រី', st.upperTotals.newFemale, st.upperTotals.repFemale, st.upperTotals.dropFemale, '']);

        const ed = nr.examDiploma || {};
        const eb = nr.examBacII || {};
        if (!isOffice) {
          addLine('២.៦. លទ្ធផលឆ្លងភូមិសិក្សា', true);
          addTableRow(['ប្រឡងសញ្ញាបត្រ', 'ប្រភេទ', 'ដាក់ពាក្យ', 'ជាប់', 'ធ្លាក់', 'ផ្សេងៗ'], true);
          addTableRow(['បឋមភូមិ', 'សរុប', ed.appliedT ?? '', ed.passedT ?? '', ed.failedT ?? '', '']);
          addTableRow(['បឋមភូមិ', 'ស្រី', ed.appliedF ?? '', ed.passedF ?? '', ed.failedF ?? '', '']);
          addTableRow(['ទុតិយភូមិ', 'សរុប', eb.appliedT ?? '', eb.passedT ?? '', eb.failedT ?? '', '']);
          addTableRow(['ទុតិយភូមិ', 'ស្រី', eb.appliedF ?? '', eb.passedF ?? '', eb.failedF ?? '', '']);
        } else {
          addLine(`២.៦. សិស្សរៀនភាសាអង់គ្លេស ${st.totals.engTotal} នាក់ • ភាសាបារាំង ${st.totals.frTotal} នាក់`, false);
          addLine('២.៧. កម្មវិធីថ្នាក់ពីរភាសា (Classes Bilingues)', true);
          addTableRow(['គ្រឹះស្ថានសិក្សា', 'ចំនួនថ្នាក់', 'សិស្សសរុប', 'សិស្សស្រី', '', ''], true);
          addTableRow(['អនុវិទ្យាល័យ (៧-៩)', st.lowerTotals.biClasses, st.lowerTotals.biTotal, st.lowerTotals.biFemale, '', '']);
          addTableRow(['វិទ្យាល័យ (១០-១២)', st.upperTotals.biClasses, st.upperTotals.biTotal, st.upperTotals.biFemale, '', '']);
        }

        addLine('៣. បញ្ហាប្រឈម', true); addLine(nr.challenges || '');
        addLine('៤. វិធានការដោះស្រាយ', true); addLine(nr.solutions || '');
        addLine('៥. សំណូមពរ', true); addLine(nr.requests || '');
        addLine('៦. ទិសដៅសម្រាប់អនុវត្តក្នុងឆ្នាំសិក្សាថ្មី', true); addLine(nr.directions || '');
        addLine('៧. សេចក្តីសន្និដ្ឋាន', true); addLine(nr.conclusion || '');
        setColWidths([28, 12, 16, 16, 14, 14]);
        writeFooter(rowIdx + 1, 6, []);
        break;
      }
    }
  };

})(ScoreManagementApp.prototype);
