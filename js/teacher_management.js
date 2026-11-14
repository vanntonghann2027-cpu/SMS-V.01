/* ==========================================================================
   Teacher Management Module (ការគ្រប់គ្រងរបស់គ្រូបង្រៀន)
   Attaches 5 sub-views + Excel/CSV/Print + Homeroom Sync to ScoreManagementApp
   ========================================================================== */

(function (AppProto) {
  'use strict';

  const TM_SUBVIEWS = [
    { id: 'profile', period: 'teacher_profile', label: 'ប្រវត្តិរូបគ្រូ', icon: 'ri-user-settings-line' },
    { id: 'verification', period: 'teacher_verification', label: 'ផ្ទៀងផ្ទាត់បច្ចុប្បន្នភាពគ្រូ', icon: 'ri-shield-check-line' },
    { id: 'assignment', period: 'teacher_assignment', label: 'ការចាត់តាំងគ្រូបង្រៀន', icon: 'ri-book-open-line' },
    { id: 'homeroom', period: 'teacher_homeroom', label: 'ការចាត់តាំងគ្រូបន្ទុកថ្នាក់', icon: 'ri-home-heart-line' },
    { id: 'attendance', period: 'teacher_attendance', label: 'វត្តមានរបស់គ្រូ', icon: 'ri-calendar-check-line' }
  ];

  const TM_POSITIONS = [
    'គ្រូបង្រៀន',
    'នាយក',
    'នាយិកា',
    'នាយករង',
    'នាយិការង',
    'ប្រធានក្រុមបច្ចេកទេស',
    'អនុ. បច្ចេកទេស',
    'លេខាធិការ',
    'បណ្ណារក្ស',
    'បរិច្ឆការី-កុំព្យូទ័រ',
    'គណនេយ្យ',
    'បេឡា',
    'ឃ្លាំង',
    'បន្ទប់ពិសោធន៍',
    'គ្រូយុវជន',
    'បរ-ទទប',
    'គ្រូកិច្ចសន្យា',
    'ផ្សេងៗ'
  ];

  const TM_TEACHER_TYPES = [
    'គ្រូក្របខណ្ឌ',
    'កិច្ចសន្យាមានកំណត់',
    'កិច្ចសន្យាមិនកំណត់',
    'កិច្ចសន្យាក្រៅថវិកា',
    'កិច្ចសន្យាក្នុងថវិកា',
    'កុំស្យុង',
    'គ្រូកិច្ចព្រមព្រៀងការងារ'
  ];

  const TM_ADMIN_OFFICE_POSITIONS = new Set([
    'នាយក', 'នាយិកា', 'នាយករង', 'នាយិការង', 'លេខាធិការ',
    'បណ្ណារក្ស', 'បរិច្ឆការី-កុំព្យូទ័រ', 'គណនេយ្យ', 'បេឡា',
    'ឃ្លាំង', 'បន្ទប់ពិសោធន៍', 'បរ-ទទប'
  ]);

  const TM_SPECIALTY_FAMILIES = [
    { key: 'kh', terms: ['ភាសាខ្មែរ', 'អក្សរសាស្ត្រខ្មែរ', '(khmer', 'khmer)'] },
    { key: 'kh_dict', terms: ['សរសេរតាមអាន', 'writing'] },
    { key: 'kh_essay', terms: ['តែងសេចក្តី', 'តែងសេចក្ដី', 'essay'] },
    { key: 'math', terms: ['គណិតវិទ្យា', '(math', 'math)'] },
    { key: 'phy', terms: ['រូបវិទ្យា', 'physic'] },
    { key: 'chem', terms: ['គីមីវិទ្យា', 'chemistry'] },
    { key: 'bio', terms: ['ជីវវិទ្យា', 'biology'] },
    { key: 'his', terms: ['ប្រវត្តិវិទ្យា', 'history'] },
    { key: 'ict', terms: ['ព័ត៌មានវិទ្យា', 'ព័ត៏មានវិទ្យា', 'បច្ចេកវិទ្យាគមនាគមន៍', '(it)', 'ict'] },
    { key: 'moral', terms: ['សីល-ពលរដ្ឋ', 'សីលធម', 'ពលរដ្ឋវិជ្ជា', 'morality', 'civics'] },
    { key: 'geo_env', terms: ['ផែនដីវិទ្យា', 'ផែនដីបរិស្ថាន', 'earth science'] },
    { key: 'geo', terms: ['ភូមិវិទ្យា', 'geography'] },
    { key: 'home_ec', terms: ['គេហវិទ្យា', 'គេហកិច្ច', 'house education', 'home ec'] },
    { key: 'sport', terms: ['អប់រំកាយ', 'កីឡា', 'sports'] },
    { key: 'life_skills', terms: ['បំណិនជីវិត', 'បំនិនជីវិត', 'life skill'] },
    { key: 'economics', terms: ['សេដ្ឋកិច្ច', 'economy', 'economics'] },
    { key: 'art', terms: ['សិល្បៈ', '(art', 'art)'] },
    { key: 'agriculture', terms: ['កសិកម្ម', 'agriculture'] },
    { key: 'lang_en', terms: ['ភាសាអង់គ្លេស', 'english'] },
    { key: 'lang_fr', terms: ['ភាសាបារាំង', 'french'] },
    { key: 'lang_zh', terms: ['ភាសារចិន', 'ភាសាចិន', 'chinese'] },
    { key: 'lang_generic', terms: ['ភាសាបរទេស', '(language'] }
  ];

  const TM_STATUSES = [
    'កំពុងបង្រៀន',
    'បំពេញភារកិច្ចគ្រប់គ្រង',
    'លំហែ',
    'ព្យួរការងារ',
    'ផ្ទេរចេញ',
    'ចូលនិវត្តន៍'
  ];

  const TM_VERIFICATION_STATUSES = [
    { value: 'pending', label: 'មិនទាន់ផ្ទៀងផ្ទាត់', badgeClass: 'tm-badge-warning' },
    { value: 'verified', label: 'បានផ្ទៀងផ្ទាត់រួច', badgeClass: 'tm-badge-success' },
    { value: 'issue', label: 'ត្រូវកែតម្រូវព័ត៌មាន', badgeClass: 'tm-badge-danger' },
    { value: 'transferred', label: 'ផ្ទេរចេញ / ឈប់', badgeClass: 'tm-badge-neutral' }
  ];

  const TM_ATT_CYCLE = ['', 'P', 'A', 'M', 'L'];
  const TM_ATT_LABELS = {
    '': { short: '', title: 'មានវត្តមាន' },
    P: { short: 'ច', title: 'ច្បាប់' },
    A: { short: 'អ', title: 'អត់ច្បាប់' },
    M: { short: 'ប', title: 'បេសកកម្ម' },
    L: { short: 'យ', title: 'យឺត' }
  };

  const TM_GRADE_LABELS = [
    { key: 'grade_7', label: 'ថ្នាក់ទី ៧', short: '៧' },
    { key: 'grade_8', label: 'ថ្នាក់ទី ៨', short: '៨' },
    { key: 'grade_9', label: 'ថ្នាក់ទី ៩', short: '៩' },
    { key: 'grade_10', label: 'ថ្នាក់ទី ១០', short: '១០' },
    { key: 'grade_11_sci', label: 'ថ្នាក់ទី ១១ (វិទ្យាសាស្ត្រ)', short: '១១ វិទ្យាសាស្ត្រ' },
    { key: 'grade_11_soc', label: 'ថ្នាក់ទី ១១ (វិទ្យាសាស្ត្រសង្គម)', short: '១១ សង្គម' },
    { key: 'grade_12_sci', label: 'ថ្នាក់ទី ១២ (វិទ្យាសាស្ត្រ)', short: '១២ វិទ្យាសាស្ត្រ' },
    { key: 'grade_12_soc', label: 'ថ្នាក់ទី ១២ (វិទ្យាសាស្ត្រសង្គម)', short: '១២ សង្គម' }
  ];

  const TM_EXCEL_FONT = 'Khmer OS Siemreap';

  /**
   * Normalizes persisted Teacher Management state with safe defaults.
   */
  AppProto.normalizeTeacherManagementState = function (raw) {
    const now = new Date();
    const def = {
      teachers: [],
      verifications: {},
      subjectAssignments: {},
      homeroomAssignments: {},
      attendance: {},
      attendanceShowSundays: true,
      currentAttendanceMonth: now.getMonth() + 1,
      currentAttendanceYear: now.getFullYear()
    };
    if (!raw || typeof raw !== 'object') return def;

    const seenIds = new Set();
    const teachers = (Array.isArray(raw.teachers) ? raw.teachers : []).reduce((acc, item) => {
      if (!item || typeof item !== 'object') return acc;
      const id = String(item.id || '').trim();
      if (!id || seenIds.has(id)) return acc;
      seenIds.add(id);
      acc.push({
        id,
        civilId: String(item.civilId || '').trim(),
        khmerName: String(item.khmerName || '').trim(),
        latinName: String(item.latinName || '').trim(),
        gender: String(item.gender || 'ប្រុស').trim() || 'ប្រុស',
        dob: String(item.dob || '').trim(),
        phone: String(item.phone || '').trim(),
        email: String(item.email || '').trim(),
        position: String(item.position || 'គ្រូបង្រៀន').trim() || 'គ្រូបង្រៀន',
        teacherType: this.normalizeTmTeacherType(item.teacherType || ''),
        framework: String(item.framework || '').trim(),
        educationLevel: String(item.educationLevel || '').trim(),
        specialty: String(item.specialty || '').trim(),
        secondarySpecialty: String(item.secondarySpecialty || '').trim(),
        startWorkDate: String(item.startWorkDate || '').trim(),
        status: String(item.status || 'កំពុងបង្រៀន').trim() || 'កំពុងបង្រៀន',
        birthPlace: String(item.birthPlace || '').trim(),
        address: String(item.address || '').trim(),
        pobProvinceCode: String(item.pobProvinceCode || '').trim(),
        pobDistrictCode: String(item.pobDistrictCode || '').trim(),
        pobCommuneCode: String(item.pobCommuneCode || '').trim(),
        pobVillageCode: String(item.pobVillageCode || '').trim(),
        addressProvinceCode: String(item.addressProvinceCode || '').trim(),
        addressDistrictCode: String(item.addressDistrictCode || '').trim(),
        addressCommuneCode: String(item.addressCommuneCode || '').trim(),
        addressVillageCode: String(item.addressVillageCode || '').trim(),
        photo: String(item.photo || ''),
        note: String(item.note || '').trim(),
        createdAt: String(item.createdAt || ''),
        updatedAt: String(item.updatedAt || '')
      });
      return acc;
    }, []);

    return {
      teachers,
      verifications: raw.verifications && typeof raw.verifications === 'object' ? raw.verifications : {},
      subjectAssignments: raw.subjectAssignments && typeof raw.subjectAssignments === 'object' ? raw.subjectAssignments : {},
      homeroomAssignments: raw.homeroomAssignments && typeof raw.homeroomAssignments === 'object' ? raw.homeroomAssignments : {},
      attendance: raw.attendance && typeof raw.attendance === 'object' ? raw.attendance : {},
      attendanceShowSundays: raw.attendanceShowSundays !== false,
      currentAttendanceMonth: Math.min(12, Math.max(1, parseInt(raw.currentAttendanceMonth, 10) || def.currentAttendanceMonth)),
      currentAttendanceYear: parseInt(raw.currentAttendanceYear, 10) || def.currentAttendanceYear
    };
  };

  AppProto.getTeacherManagementState = function () {
    if (!this.teacherManagement || typeof this.teacherManagement !== 'object' || !Array.isArray(this.teacherManagement.teachers)) {
      this.teacherManagement = this.normalizeTeacherManagementState(this.teacherManagement);
    } else {
      const tm = this.teacherManagement;
      if (!tm.verifications || typeof tm.verifications !== 'object') tm.verifications = {};
      if (!tm.subjectAssignments || typeof tm.subjectAssignments !== 'object') tm.subjectAssignments = {};
      if (!tm.homeroomAssignments || typeof tm.homeroomAssignments !== 'object') tm.homeroomAssignments = {};
      if (!tm.attendance || typeof tm.attendance !== 'object') tm.attendance = {};
      if (tm.attendanceShowSundays === undefined) tm.attendanceShowSundays = true;
      if (!tm.currentAttendanceMonth) tm.currentAttendanceMonth = new Date().getMonth() + 1;
      if (!tm.currentAttendanceYear) tm.currentAttendanceYear = new Date().getFullYear();
    }
    return this.teacherManagement;
  };

  AppProto.getTeacherUiState = function () {
    if (!this.tmUiState) {
      this.tmUiState = {
        currentSubView: 'profile',
        searchQuery: '',
        statusFilter: 'ALL',
        positionFilter: 'ALL',
        teacherTypeFilter: 'ALL',
        specialtyFilter: 'ALL',
        verifYear: this.activeYear || '2026-2027',
        verifFilter: 'ALL',
        assignMode: 'by_class',
        assignGradeKey: 'grade_7',
        assignClassFilter: 'ALL',
        homeroomGradeFilter: 'ALL',
        pendingPhoto: '',
        photoCleared: false
      };
    }
    return this.tmUiState;
  };

  AppProto.updateTeacherSidebarBadge = function () {
    const badge = this.sidebarTeacherCount || (typeof document !== 'undefined' ? document.getElementById('sidebarTeacherCount') : null);
    if (!badge) return;
    const tm = this.getTeacherManagementState();
    const activeCount = (tm.teachers || []).filter(t => t.status !== 'ផ្ទេរចេញ' && t.status !== 'ចូលនិវត្តន៍').length;
    const total = (tm.teachers || []).length;
    badge.textContent = typeof this.toKhmerNum === 'function' ? this.toKhmerNum(activeCount || total) : String(activeCount || total);
    badge.title = `គ្រូកំពុងបម្រើការងារ ${activeCount} / សរុប ${total} នាក់`;
  };

  AppProto.generateNextTeacherId = function () {
    const tm = this.getTeacherManagementState();
    let maxNum = 0;
    (tm.teachers || []).forEach(t => {
      const m = String(t.id || '').match(/(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
    return `T${String(maxNum + 1).padStart(3, '0')}`;
  };

  AppProto.getTeacherById = function (teacherId) {
    const id = String(teacherId || '').trim();
    if (!id) return null;
    const tm = this.getTeacherManagementState();
    return (tm.teachers || []).find(t => String(t.id).trim() === id) || null;
  };

  AppProto.getSortedTeachers = function (list = null) {
    const tm = this.getTeacherManagementState();
    const src = Array.isArray(list) ? list : (tm.teachers || []);
    return [...src].sort((a, b) => {
      const cmp = String(a.khmerName || '').localeCompare(String(b.khmerName || ''), 'km');
      if (cmp !== 0) return cmp;
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
  };

  AppProto.getTeacherSubjectOptions = function () {
    const set = new Set();
    const collect = (arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach(s => {
        if (s && s.name) set.add(String(s.name).trim());
      });
    };
    if (typeof DEFAULT_CURRICULUM_DATA !== 'undefined' && DEFAULT_CURRICULUM_DATA) {
      Object.values(DEFAULT_CURRICULUM_DATA).forEach(collect);
    }
    if (this.curriculumConfigs && typeof this.curriculumConfigs === 'object') {
      Object.values(this.curriculumConfigs).forEach(collect);
    }
    const tm = this.getTeacherManagementState();
    (tm.teachers || []).forEach(t => {
      if (t.specialty) set.add(t.specialty);
      if (t.secondarySpecialty) set.add(t.secondarySpecialty);
    });
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'km'));
  };

  /**
   * Builds ordered list of all school classes enriched with gradeKey and student counts.
   */
  AppProto.getAllSchoolClassesByGrade = function (gradeFilter = 'ALL') {
    const sections = (Array.isArray(this.classSections) && this.classSections.length > 0)
      ? this.classSections
      : (typeof this.getDefaultClassSections === 'function' ? this.getDefaultClassSections() : []);

    const stuCounts = new Map();
    (this.students || []).forEach(s => {
      if (!s || s.isDeleted) return;
      if (typeof this.isIncompleteLateStudent === 'function' && this.isIncompleteLateStudent(s)) return;
      const cls = String(s.class || s.newClass || '').trim().toUpperCase();
      if (!cls || cls.startsWith('ថ្នាក់ទី')) return;
      if (!stuCounts.has(cls)) stuCounts.set(cls, { total: 0, female: 0 });
      const st = stuCounts.get(cls);
      st.total += 1;
      if (String(s.gender || '').trim() === 'ស្រី') st.female += 1;
    });

    const classList = [];
    const seen = new Set();
    const labelMap = new Map(TM_GRADE_LABELS.map(g => [g.key, g]));

    sections.forEach(entry => {
      if (!entry || !entry.gradeLevel) return;
      if (entry.status && entry.status !== 'active') return;
      const gKey = entry.gradeLevel;
      if (gradeFilter !== 'ALL' && gKey !== gradeFilter) return;
      const gNumMatch = gKey.match(/\d+/);
      const gNum = gNumMatch ? gNumMatch[0] : '';
      const gMeta = labelMap.get(gKey) || { key: gKey, label: entry.name || gKey, short: gNum || gKey };
      (Array.isArray(entry.sections) ? entry.sections : []).forEach(sec => {
        const clsName = `${gNum}${String(sec || '').trim().toUpperCase()}`;
        if (!clsName || seen.has(clsName)) return;
        seen.add(clsName);
        const counts = stuCounts.get(clsName) || { total: 0, female: 0 };
        classList.push({
          className: clsName,
          gradeKey: gKey,
          gradeLabel: gMeta.label,
          gradeShort: gMeta.short,
          totalStudents: counts.total,
          femaleStudents: counts.female
        });
      });
    });

    // Include any ad-hoc student classes missing from classSections
    stuCounts.forEach((counts, clsName) => {
      if (seen.has(clsName)) return;
      const gKey = typeof this.getStandardGradeKey === 'function' ? this.getStandardGradeKey(clsName) : 'grade_7';
      if (gradeFilter !== 'ALL' && gKey !== gradeFilter) return;
      const gMeta = labelMap.get(gKey) || { key: gKey, label: gKey, short: gKey };
      seen.add(clsName);
      classList.push({
        className: clsName,
        gradeKey: gKey,
        gradeLabel: gMeta.label,
        gradeShort: gMeta.short,
        totalStudents: counts.total,
        femaleStudents: counts.female
      });
    });

    return classList;
  };

  AppProto.getDefaultWeeklyHoursForSubject = function (code, name, gradeKey) {
    const key = String(code || '').toLowerCase();
    const subName = String(name || '');
    const isUpper = /^grade_(11|12)/.test(String(gradeKey || ''));
    const isSciTrack = /_sci$/.test(String(gradeKey || ''));
    const isSocTrack = /_soc$/.test(String(gradeKey || ''));

    if (key === 'kh' || subName.includes('ភាសាខ្មែរ') || key === 'kh_essay') return isUpper && isSocTrack ? 5 : (isUpper ? 3 : 6);
    if (key === 'math' || subName.includes('គណិតវិទ្យា')) return isUpper && isSciTrack ? 6 : (isUpper ? 3 : 6);
    if (key === 'phy' || key === 'chem' || key === 'bio') return isUpper && isSciTrack ? 4 : (isUpper ? 2 : 2);
    if (key === 'his' || key === 'geo' || key === 'moral') return isUpper && isSocTrack ? 3 : 2;
    if (key === 'eng') return 3;
    return 2;
  };

  AppProto.getGradeSubjectsForTeacherMgmt = function (gradeKey) {
    const normGrade = typeof this.getStandardGradeKey === 'function' ? this.getStandardGradeKey(gradeKey) : gradeKey;
    const rawSubs = typeof this.getActiveSubjectsForGrade === 'function'
      ? this.getActiveSubjectsForGrade(normGrade, false)
      : (this.subjects || []);
    return (rawSubs || [])
      .filter(s => s && s.enabled !== false)
      .map(s => ({
        code: String(s.code || s.name || ''),
        name: String(s.name || s.code || ''),
        gradeKey: normGrade,
        defaultHours: this.getDefaultWeeklyHoursForSubject(s.code, s.name, normGrade)
      }));
  };

  /**
   * Returns assigned homeroom & co-homeroom teacher info for a class and academic year.
   */
  AppProto.getAssignedHomeroomTeacher = function (clsName, academicYear = null) {
    const c = String(clsName || '').trim().toUpperCase();
    if (!c) return null;
    const yr = String(academicYear || this.activeYear || '2026-2027').trim();
    const tm = this.getTeacherManagementState();
    const byYear = (tm.homeroomAssignments && tm.homeroomAssignments[yr]) || null;
    let rec = byYear ? (byYear[c] || byYear[clsName]) : null;
    if (!rec && tm.homeroomAssignments) {
      const altYear = Object.keys(tm.homeroomAssignments).find(k => tm.homeroomAssignments[k] && (tm.homeroomAssignments[k][c] || tm.homeroomAssignments[k][clsName]));
      if (altYear) rec = tm.homeroomAssignments[altYear][c] || tm.homeroomAssignments[altYear][clsName];
    }
    if (!rec || (!rec.teacherId && !rec.coTeacherId)) return null;

    const mainT = rec.teacherId ? this.getTeacherById(rec.teacherId) : null;
    const coT = rec.coTeacherId ? this.getTeacherById(rec.coTeacherId) : null;
    return {
      teacherId: rec.teacherId || '',
      coTeacherId: rec.coTeacherId || '',
      name: mainT ? mainT.khmerName : '',
      phone: mainT ? mainT.phone : '',
      gender: mainT ? mainT.gender : '',
      coName: coT ? coT.khmerName : '',
      coPhone: coT ? coT.phone : '',
      note: rec.note || ''
    };
  };

  /**
   * Synchronizes homeroom teacher assignments into Class Branch Committee,
   * Class Management Committee (Vice-Chair slot), Study Plans, and Student Attendance.
   */
  AppProto.syncHomeroomAssignmentsToModules = function (academicYear = null, onlyIfEmptyOrSynced = false) {
    const yr = String(academicYear || this.activeYear || '2026-2027').trim();
    const tm = this.getTeacherManagementState();
    const byYear = (tm.homeroomAssignments && tm.homeroomAssignments[yr]) || {};
    let syncedClasses = 0;

    Object.entries(byYear).forEach(([clsName, hRec]) => {
      if (!hRec || !hRec.teacherId) return;
      const teacher = this.getTeacherById(hRec.teacherId);
      if (!teacher || !teacher.khmerName) return;

      const tName = teacher.khmerName.trim();
      const tPhone = String(teacher.phone || '').trim();
      const prevSyncedName = String(hRec._lastSyncedTeacherName || '').trim();

      const shouldOverwrite = (curVal) => {
        const v = String(curVal || '').trim();
        if (!v) return true;
        if (!onlyIfEmptyOrSynced) return true;
        return prevSyncedName && v === prevSyncedName;
      };

      // 1. Class Branch Committee
      if (!this.homeroomCommittees || typeof this.homeroomCommittees !== 'object') {
        this.homeroomCommittees = {};
      }
      const key = `${clsName}::class_branch_committee`;
      if (!this.homeroomCommittees[key] && typeof this.getHomeroomCommitteeRecord === 'function') {
        this.getHomeroomCommitteeRecord(clsName, 'class_branch_committee');
      }
      const hrRec = this.homeroomCommittees[key];
      if (hrRec && shouldOverwrite(hrRec.teacherName)) {
        hrRec.teacherName = tName;
        if (tPhone) hrRec.teacherPhone = tPhone;
      }

      // 2. Class Management Committee (slot 2: អនុប្រធាន - គ្រូបន្ទុកថ្នាក់)
      if (typeof this.getClassMgmtCommitteeRecord === 'function') {
        const mgmt = this.getClassMgmtCommitteeRecord(clsName);
        if (mgmt && Array.isArray(mgmt.members) && mgmt.members[1] && shouldOverwrite(mgmt.members[1].name)) {
          mgmt.members[1].name = tName;
          if (tPhone) mgmt.members[1].phone = tPhone;
        }
      }

      // 3. Student 1-Year Study Plan
      if (typeof this.getStudyPlanClassRecord === 'function') {
        const sp = this.getStudyPlanClassRecord(clsName);
        if (sp && shouldOverwrite(sp.teacherName)) {
          sp.teacherName = tName;
          if (tPhone) sp.teacherPhone = tPhone;
        }
      }

      // 4. Existing Student Attendance records for that class
      if (this.studentAttendance && typeof this.studentAttendance === 'object') {
        Object.values(this.studentAttendance).forEach(attRec => {
          if (!attRec || typeof attRec !== 'object') return;
          if (String(attRec.className || '').trim().toUpperCase() === clsName.toUpperCase()) {
            if (shouldOverwrite(attRec.teacherName)) {
              attRec.teacherName = tName;
            }
          }
        });
      }

      hRec._lastSyncedTeacherName = tName;
      syncedClasses += 1;
    });

    return syncedClasses;
  };

  AppProto.formatKhNum = function (val) {
    return typeof this.toKhmerNum === 'function' ? this.toKhmerNum(val) : String(val);
  };

  AppProto.tmEsc = function (val) {
    if (typeof this.escapeHtml === 'function') return this.escapeHtml(val);
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  AppProto.getTmStatusBadgeHtml = function (status) {
    const s = String(status || 'កំពុងបង្រៀន').trim();
    let cls = 'tm-badge-info';
    if (s === 'កំពុងបង្រៀន') cls = 'tm-badge-success';
    else if (s === 'លំហែ') cls = 'tm-badge-warning';
    else if (s === 'ព្យួរការងារ' || s === 'ផ្ទេរចេញ') cls = 'tm-badge-danger';
    else if (s === 'ចូលនិវត្តន៍') cls = 'tm-badge-neutral';
    return `<span class="tm-badge ${cls}">${this.tmEsc(s)}</span>`;
  };

  AppProto.getTmVerifBadgeHtml = function (vStatus) {
    const match = TM_VERIFICATION_STATUSES.find(v => v.value === vStatus) || TM_VERIFICATION_STATUSES[0];
    return `<span class="tm-badge ${match.badgeClass}">${this.tmEsc(match.label)}</span>`;
  };

  AppProto.renderTmSubtabsHtml = function (activeSubView) {
    return `
      <nav class="tm-subtabs" aria-label="ផ្នែករងនៃការគ្រប់គ្រងគ្រូបង្រៀន">
        ${TM_SUBVIEWS.map(tab => {
          const isActive = tab.id === activeSubView;
          return `
            <button type="button"
              class="tm-subtab-btn ${isActive ? 'active' : ''}"
              data-tm-subtab="${tab.period}"
              ${isActive ? 'aria-current="page"' : ''}>
              <i class="${tab.icon}" aria-hidden="true"></i>
              <span>${this.tmEsc(tab.label)}</span>
            </button>
          `;
        }).join('')}
      </nav>
    `;
  };

  AppProto.renderTmKpiGridHtml = function (cards) {
    return `
      <div class="tm-kpi-grid">
        ${cards.map(c => `
          <div class="tm-kpi-card ${c.tone || ''}">
            <div class="tm-kpi-icon"><i class="${c.icon}" aria-hidden="true"></i></div>
            <div class="tm-kpi-body">
              <div class="tm-kpi-value">${this.tmEsc(c.value)}</div>
              <div class="tm-kpi-label">${this.tmEsc(c.label)}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  };

  /**
   * Builds reusable MoEYS header HTML matching existing school report headers.
   */
  AppProto.buildTmMoeysPrintDoc = function ({ title, subtitle = '', bodyHtml, landscape = false, footerRightTitle = 'នាយកសាលា' }) {
    const dividerSrc = typeof this.getKhmerHeaderDivider === 'function' ? this.getKhmerHeaderDivider() : '';
    const todayIso = new Date().toISOString().slice(0, 10);
    const solarDate = typeof this.formatKhmerDocSolarDate === 'function' ? this.formatKhmerDocSolarDate(todayIso, 'ស្រីស្នំ') : todayIso;
    let lunarDate = '';
    try {
      if (typeof this.getKhmerLunarDate === 'function') lunarDate = this.getKhmerLunarDate(todayIso);
    } catch (_) { lunarDate = ''; }

    const esc = v => this.tmEsc(v);
    return `
      <!DOCTYPE html>
      <html lang="km">
      <head>
        <meta charset="UTF-8">
        <title>${esc(title)}</title>
        <style>
          @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 10mm 11mm; }
          * { box-sizing: border-box; }
          body {
            font-family: 'Khmer OS Siemreap', 'Kantumruy Pro', sans-serif;
            font-size: 9.5pt;
            color: #0f172a;
            margin: 0;
            padding: 0;
            line-height: 1.4;
          }
          .doc-top-table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
          .doc-top-table td { vertical-align: top; border: none; padding: 0; }
          .kingdom { font-family: 'Khmer OS Muol Light', 'Moul', serif; font-size: 10.5pt; text-align: center; }
          .ministry { font-weight: 700; font-size: 9.5pt; line-height: 1.55; }
          .doc-title { font-family: 'Khmer OS Muol Light', 'Moul', serif; font-size: 11.5pt; text-align: center; margin: 6px 0 2px; }
          .doc-subtitle { text-align: center; font-size: 9.5pt; margin-bottom: 8px; }
          table.data-table { width: 100%; border-collapse: collapse; margin-top: 4px; }
          table.data-table th, table.data-table td {
            border: 1px solid #334155;
            padding: 4px 5px;
            font-size: 8.8pt;
            vertical-align: middle;
          }
          table.data-table th {
            background: #e2e8f0 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            font-weight: 700;
            text-align: center;
          }
          .tc { text-align: center; }
          .tr { text-align: right; }
          .sunday-col { background: #fef2f2 !important; color: #b91c1c; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .sign-table { width: 100%; border-collapse: collapse; margin-top: 14px; page-break-inside: avoid; }
          .sign-table td { width: 50%; vertical-align: top; text-align: center; border: none; padding: 4px; font-size: 9.5pt; }
          .bold { font-weight: 700; }
        </style>
      </head>
      <body>
        <table class="doc-top-table">
          <tr>
            <td style="width: 52%;">
              <div class="ministry" style="padding-top: 18px;">
                <div>ក្រសួងអប់រំ យុវជន និងកីឡា</div>
                <div>មន្ទីរអប់រំ យុវជន និងកីឡា ខេត្តសៀមរាប</div>
                <div>វិទ្យាល័យ ២៨ មករា</div>
              </div>
            </td>
            <td style="width: 48%; text-align: right;">
              <div style="display: inline-block; min-width: 220px;">
                <div class="kingdom">ព្រះរាជាណាចក្រកម្ពុជា</div>
                <div class="kingdom">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                ${dividerSrc ? `<div style="text-align:center; margin-top:2px;"><img src="${dividerSrc}" alt="" style="height:11px;"></div>` : ''}
              </div>
            </td>
          </tr>
        </table>
        <div class="doc-title">${esc(title)}</div>
        ${subtitle ? `<div class="doc-subtitle">${esc(subtitle)}</div>` : ''}
        ${bodyHtml}
        <table class="sign-table">
          <tr>
            <td>
              <div style="margin-top: 18px;">បានឃើញ និងឯកភាព</div>
              <div class="bold" style="margin-top: 2px;">${esc(footerRightTitle)}</div>
            </td>
            <td>
              ${lunarDate ? `<div>${esc(lunarDate)}</div>` : ''}
              <div>${esc(solarDate)}</div>
              <div class="bold" style="margin-top: 4px;">អ្នករៀបចំបញ្ជី</div>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  };

  AppProto.triggerTmPrint = function (htmlDoc) {
    if (typeof this.printHtmlDirectly === 'function') {
      this.printHtmlDirectly(htmlDoc);
      return;
    }
    if (typeof window !== 'undefined' && typeof window.open === 'function') {
      const w = window.open('', '_blank');
      if (w) {
        w.document.open();
        w.document.write(htmlDoc);
        w.document.close();
        w.focus();
        w.print();
      }
    }
  };

  /**
   * Reusable multi-sheet ExcelJS exporter with MoEYS title header and styled table.
   * Returns a Blob (and triggers download when triggerDownload is true).
   */
  AppProto.exportTmExcelWorkbook = async function (filename, sheets, triggerDownload = true) {
    const ExcelLib = (typeof ExcelJS !== 'undefined' && ExcelJS)
      || (typeof globalThis !== 'undefined' && globalThis.ExcelJS)
      || null;

    if (!ExcelLib) {
      // Fallback to UTF-8 BOM CSV of first sheet
      const first = sheets[0] || { headers: [], rows: [] };
      const csvLines = [
        [first.title || ''],
        [first.subtitle || ''],
        first.headers,
        ...first.rows
      ].map(r => (r || []).map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','));
      const csvText = '\ufeff' + csvLines.join('\r\n');
      if (triggerDownload && typeof Blob !== 'undefined') {
        const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
        this.downloadTmBlob(blob, filename.replace(/\.xlsx$/i, '.csv'));
      }
      return csvText;
    }

    const wb = new ExcelLib.Workbook();
    wb.creator = 'SMS-V.01';
    wb.created = new Date();

    sheets.forEach(cfg => {
      const ws = wb.addWorksheet(cfg.sheetName || 'Sheet1', {
        views: [{ state: 'frozen', ySplit: cfg.subtitle ? 4 : 3 }]
      });
      const colCount = Math.max(1, (cfg.headers || []).length);

      ws.mergeCells(1, 1, 1, colCount);
      const c1 = ws.getCell(1, 1);
      c1.value = cfg.title || '';
      c1.font = { name: TM_EXCEL_FONT, size: 13, bold: true, color: { argb: 'FF1E3A8A' } };
      c1.alignment = { horizontal: 'center', vertical: 'middle' };
      ws.getRow(1).height = 24;

      let headerRowIdx = 3;
      if (cfg.subtitle) {
        ws.mergeCells(2, 1, 2, colCount);
        const c2 = ws.getCell(2, 1);
        c2.value = cfg.subtitle;
        c2.font = { name: TM_EXCEL_FONT, size: 10.5, italic: false, color: { argb: 'FF334155' } };
        c2.alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getRow(2).height = 20;
        headerRowIdx = 4;
      }

      const hRow = ws.getRow(headerRowIdx);
      hRow.height = 24;
      (cfg.headers || []).forEach((hText, idx) => {
        const cell = hRow.getCell(idx + 1);
        cell.value = hText;
        cell.font = { name: TM_EXCEL_FONT, size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      (cfg.rows || []).forEach((rowVals, rIdx) => {
        const r = ws.getRow(headerRowIdx + 1 + rIdx);
        r.height = 20;
        rowVals.forEach((val, cIdx) => {
          const cell = r.getCell(cIdx + 1);
          cell.value = val ?? '';
          cell.font = { name: TM_EXCEL_FONT, size: 10, color: { argb: 'FF0F172A' } };
          if (rIdx % 2 === 1) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          }
          const isCenter = cfg.centerCols && cfg.centerCols.includes(cIdx);
          cell.alignment = { horizontal: isCenter ? 'center' : 'left', vertical: 'middle', wrapText: true };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
          };
        });
      });

      (cfg.headers || []).forEach((_, cIdx) => {
        const w = (cfg.colWidths && cfg.colWidths[cIdx]) || 18;
        ws.getColumn(cIdx + 1).width = w;
      });
    });

    const buffer = await wb.xlsx.writeBuffer();
    if (triggerDownload && typeof Blob !== 'undefined') {
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      this.downloadTmBlob(blob, filename);
    }
    return buffer;
  };

  AppProto.downloadTmBlob = function (blob, filename) {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
  };

  AppProto.resizeTeacherPhotoFile = function (file) {
    return new Promise((resolve) => {
      if (!file || typeof FileReader === 'undefined') {
        resolve('');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const rawUrl = String(reader.result || '');
        if (typeof Image === 'undefined' || typeof document === 'undefined') {
          resolve(rawUrl);
          return;
        }
        const img = new Image();
        img.onload = () => {
          try {
            const maxW = 210;
            const maxH = 280;
            const ratio = Math.min(maxW / (img.width || maxW), maxH / (img.height || maxH), 1);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round((img.width || maxW) * ratio));
            canvas.height = Math.max(1, Math.round((img.height || maxH) * ratio));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(rawUrl);
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          } catch (_) {
            resolve(rawUrl);
          }
        };
        img.onerror = () => resolve(rawUrl);
        img.src = rawUrl;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  // =========================================================================
  // SUB-VIEW 1: TEACHER PROFILES (ប្រវត្តិរូបគ្រូ)
  // =========================================================================

  AppProto.getFilteredTeachers = function () {
    const tm = this.getTeacherManagementState();
    const ui = this.getTeacherUiState();
    const q = String(ui.searchQuery || '').trim().toLowerCase();

    return this.getSortedTeachers(tm.teachers).filter(t => {
      if (ui.statusFilter !== 'ALL' && t.status !== ui.statusFilter) return false;
      if (ui.positionFilter !== 'ALL' && t.position !== ui.positionFilter) return false;
      if (ui.teacherTypeFilter !== 'ALL' && (t.teacherType || '') !== ui.teacherTypeFilter) return false;
      if (ui.specialtyFilter !== 'ALL') {
        const directMatch = t.specialty === ui.specialtyFilter || t.secondarySpecialty === ui.specialtyFilter;
        const familyMatch = this.doesTeacherSpecialtyMatchSubject(t.specialty, ui.specialtyFilter) ||
          this.doesTeacherSpecialtyMatchSubject(t.secondarySpecialty, ui.specialtyFilter);
        if (!directMatch && !familyMatch) return false;
      }
      if (!q) return true;
      const hay = [
        t.id, t.civilId, t.khmerName, t.latinName, t.teacherType,
        t.specialty, t.secondarySpecialty, t.phone, t.email, t.position, t.framework, t.birthPlace, t.address
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
  };

  AppProto.renderTeacherProfileView = function (tm) {
    const ui = this.getTeacherUiState();
    const allTeachers = this.getSortedTeachers(tm.teachers);
    const filtered = this.getFilteredTeachers();
    const yr = String(this.activeYear || '2026-2027').trim();
    const hrMap = (tm.homeroomAssignments && tm.homeroomAssignments[yr]) || {};
    const hrTeacherIds = new Set(Object.values(hrMap).map(h => h && h.teacherId).filter(Boolean));

    const femaleCount = allTeachers.filter(t => t.gender === 'ស្រី').length;
    const teachingCount = allTeachers.filter(t => t.status === 'កំពុងបង្រៀន').length;
    const adminOtherCount = allTeachers.filter(t => t.status !== 'កំពុងបង្រៀន').length;
    const specialtyOpts = this.getTeacherSubjectOptions();
    const positionOpts = Array.from(new Set([
      ...TM_POSITIONS,
      ...allTeachers.map(t => String(t.position || '').trim()).filter(Boolean)
    ]));
    const teacherTypeOpts = Array.from(new Set([
      ...TM_TEACHER_TYPES,
      ...allTeachers.map(t => String(t.teacherType || '').trim()).filter(Boolean)
    ]));

    const kpiHtml = this.renderTmKpiGridHtml([
      {
        icon: 'ri-team-line',
        value: `${this.formatKhNum(allTeachers.length)} នាក់`,
        label: `គ្រូសរុប (ស្រី ${this.formatKhNum(femaleCount)})`
      },
      {
        icon: 'ri-user-voice-line',
        tone: 'is-success',
        value: `${this.formatKhNum(teachingCount)} នាក់`,
        label: 'កំពុងបង្រៀន'
      },
      {
        icon: 'ri-home-heart-line',
        tone: 'is-accent',
        value: `${this.formatKhNum(hrTeacherIds.size)} នាក់`,
        label: `គ្រូបន្ទុកថ្នាក់ (${this.formatKhNum(yr)})`
      },
      {
        icon: 'ri-briefcase-4-line',
        tone: 'is-warning',
        value: `${this.formatKhNum(adminOtherCount)} នាក់`,
        label: 'គ្រប់គ្រង / លំហែ / ផ្សេងៗ'
      }
    ]);

    const rowsHtml = filtered.length === 0
      ? `<tr><td colspan="8"><div class="tm-empty-state"><i class="ri-user-search-line" aria-hidden="true"></i><div>មិនទាន់មានទិន្នន័យគ្រូបង្រៀនត្រូវតាមលក្ខខណ្ឌស្វែងរកឡើយ។ ចុច «+ បន្ថែមគ្រូថ្មី» ឬ «នាំចូល Excel/CSV»។</div></div></td></tr>`
      : filtered.map((t, idx) => {
          const initials = (t.khmerName || t.id || 'គ').trim().slice(0, 2);
          const avatarHtml = t.photo
            ? `<img class="tm-avatar" src="${this.tmEsc(t.photo)}" alt="${this.tmEsc(t.khmerName)}" width="38" height="46">`
            : `<div class="tm-avatar-fallback" aria-hidden="true">${this.tmEsc(initials)}</div>`;
          const specs = [t.specialty, t.secondarySpecialty].filter(Boolean).join(' / ') || '—';

          return `
            <tr data-teacher-id="${this.tmEsc(t.id)}">
              <td class="tm-col-center"><strong>${this.formatKhNum(idx + 1)}</strong></td>
              <td>
                <div class="tm-teacher-cell">
                  ${avatarHtml}
                  <div>
                    <div class="tm-teacher-name-main">${this.tmEsc(t.khmerName)}</div>
                    <div class="tm-teacher-name-sub">${this.tmEsc(t.latinName || t.id)}</div>
                  </div>
                </div>
              </td>
              <td>
                <div>${this.tmEsc(t.gender || '—')}</div>
                <div class="tm-teacher-name-sub">កូដ៖ ${this.tmEsc(t.id)}${t.civilId ? ` • អត្តលេខ៖ ${this.tmEsc(t.civilId)}` : ''}</div>
              </td>
              <td>
                <div>
                  ${this.tmEsc(t.position || 'គ្រូបង្រៀន')}
                  ${t.teacherType ? `<span class="tm-badge tm-badge-info" style="margin-left: 0.35rem; font-size: 0.72rem; padding: 0.1rem 0.45rem;">${this.tmEsc(t.teacherType)}</span>` : ''}
                </div>
                <div class="tm-teacher-name-sub">${this.tmEsc([t.framework, t.educationLevel].filter(Boolean).join(' • ') || '—')}</div>
              </td>
              <td>${this.tmEsc(specs)}</td>
              <td>
                <div>${this.tmEsc(t.phone || '—')}</div>
                ${t.email ? `<div class="tm-teacher-name-sub">${this.tmEsc(t.email)}</div>` : ''}
                ${t.birthPlace ? `<div class="tm-teacher-name-sub" title="${this.tmEsc(t.birthPlace)}">កំណើត៖ ${this.tmEsc(t.birthPlace)}</div>` : ''}
              </td>
              <td class="tm-col-center">${this.getTmStatusBadgeHtml(t.status)}</td>
              <td class="tm-col-center">
                <div class="tm-row-actions">
                  <button type="button" class="tm-icon-btn" data-tm-action="edit-teacher" data-teacher-id="${this.tmEsc(t.id)}" aria-label="កែប្រែព័ត៌មាន ${this.tmEsc(t.khmerName)}" title="កែប្រែ">
                    <i class="ri-edit-line" aria-hidden="true"></i>
                  </button>
                  <button type="button" class="tm-icon-btn is-danger" data-tm-action="delete-teacher" data-teacher-id="${this.tmEsc(t.id)}" aria-label="លុប ${this.tmEsc(t.khmerName)}" title="លុប">
                    <i class="ri-delete-bin-line" aria-hidden="true"></i>
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');

    return `
      ${kpiHtml}
      <div class="tm-card">
        <div class="tm-toolbar">
          <search class="tm-filter-group" aria-label="ស្វែងរក និងចម្រោះបញ្ជីគ្រូ">
            <div class="tm-search-box">
              <i class="ri-search-line" aria-hidden="true"></i>
              <label for="tmSearchInput" class="visually-hidden">ស្វែងរកគ្រូតាមឈ្មោះ លេខកូដ អត្តលេខ ឬឯកទេស</label>
              <input type="search" id="tmSearchInput" class="tm-search-input" value="${this.tmEsc(ui.searchQuery)}" placeholder="ស្វែងរក ឈ្មោះ / កូដ / អត្តលេខ / ឯកទេស...">
            </div>
            <label for="tmFilterStatus" class="visually-hidden">ចម្រោះតាមស្ថានភាព</label>
            <select id="tmFilterStatus" class="tm-select">
              <option value="ALL">ស្ថានភាព៖ ទាំងអស់</option>
              ${TM_STATUSES.map(st => `<option value="${this.tmEsc(st)}" ${ui.statusFilter === st ? 'selected' : ''}>${this.tmEsc(st)}</option>`).join('')}
            </select>
            <label for="tmFilterPosition" class="visually-hidden">ចម្រោះតាមតួនាទី</label>
            <select id="tmFilterPosition" class="tm-select">
              <option value="ALL">តួនាទី៖ ទាំងអស់</option>
              ${positionOpts.map(p => `<option value="${this.tmEsc(p)}" ${ui.positionFilter === p ? 'selected' : ''}>${this.tmEsc(p)}</option>`).join('')}
            </select>
            <label for="tmFilterTeacherType" class="visually-hidden">ចម្រោះតាមប្រភេទគ្រូ</label>
            <select id="tmFilterTeacherType" class="tm-select">
              <option value="ALL">ប្រភេទគ្រូ៖ ទាំងអស់</option>
              ${teacherTypeOpts.map(tp => `<option value="${this.tmEsc(tp)}" ${ui.teacherTypeFilter === tp ? 'selected' : ''}>${this.tmEsc(tp)}</option>`).join('')}
            </select>
            <label for="tmFilterSpecialty" class="visually-hidden">ចម្រោះតាមឯកទេស</label>
            <select id="tmFilterSpecialty" class="tm-select">
              <option value="ALL">ឯកទេស៖ ទាំងអស់</option>
              ${specialtyOpts.map(sp => `<option value="${this.tmEsc(sp)}" ${ui.specialtyFilter === sp ? 'selected' : ''}>${this.tmEsc(sp)}</option>`).join('')}
            </select>
          </search>
          <div class="tm-action-group">
            <button type="button" class="btn btn-primary btn-sm" data-tm-action="open-add-teacher">
              <i class="ri-user-add-line" aria-hidden="true"></i> + បន្ថែមគ្រូថ្មី
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="download-template">
              <i class="ri-file-download-line" aria-hidden="true"></i> ទាញទម្រង់ Excel
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="import-teachers">
              <i class="ri-upload-2-line" aria-hidden="true"></i> នាំចូល Excel/CSV
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="export-profiles-excel">
              <i class="ri-file-excel-2-line" aria-hidden="true"></i> នាំចេញ Excel
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="print-profiles">
              <i class="ri-printer-line" aria-hidden="true"></i> បោះពុម្ព
            </button>
          </div>
        </div>
        <div class="tm-table-wrapper">
          <table class="tm-table tm-roster-table">
            <thead>
              <tr>
                <th class="tm-col-center" style="width: 56px;">ល.រ</th>
                <th>គោត្តនាម និងនាម</th>
                <th>ភេទ / អត្តលេខ</th>
                <th>តួនាទី / ក្របខណ្ឌ</th>
                <th>មុខវិជ្ជាឯកទេស</th>
                <th>លេខទូរស័ព្ទ / អ៊ីមែល</th>
                <th class="tm-col-center">ស្ថានភាព</th>
                <th class="tm-col-center" style="width: 96px;">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  };

  AppProto.openTeacherProfileDialog = function (teacherId = null) {
    if (typeof document === 'undefined') return;
    const dialog = document.getElementById('teacherProfileDialog');
    const form = document.getElementById('teacherProfileForm');
    if (!dialog || !form) return;

    const ui = this.getTeacherUiState();
    const existing = teacherId ? this.getTeacherById(teacherId) : null;

    // Populate datalist of subjects
    const datalist = document.getElementById('tmSpecialtyList');
    if (datalist) {
      datalist.innerHTML = this.getTeacherSubjectOptions()
        .map(sp => `<option value="${this.tmEsc(sp)}"></option>`)
        .join('');
    }

    const titleEl = document.getElementById('tmDialogTitle');
    if (titleEl) {
      titleEl.innerHTML = existing
        ? `<i class="ri-user-settings-line" aria-hidden="true"></i> កែប្រែប្រវត្តិរូបគ្រូបង្រៀន`
        : `<i class="ri-user-add-line" aria-hidden="true"></i> បន្ថែមប្រវត្តិរូបគ្រូបង្រៀន`;
    }

    // Clear previous field errors
    form.querySelectorAll('.tm-field-error').forEach(el => el.remove());
    form.querySelectorAll('.tm-field.is-invalid').forEach(el => el.classList.remove('is-invalid'));

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val ?? '';
    };

    setVal('tmEditingTeacherId', existing ? existing.id : '');
    setVal('tmTeacherIdInput', existing ? existing.id : this.generateNextTeacherId());
    setVal('tmTeacherCivilIdInput', existing ? existing.civilId : '');
    setVal('tmTeacherNameInput', existing ? existing.khmerName : '');
    setVal('tmTeacherLatinInput', existing ? existing.latinName : '');
    setVal('tmTeacherDobInput', existing ? existing.dob : '');
    const posSelect = document.getElementById('tmTeacherPositionSelect');
    const targetPos = existing ? (existing.position || 'គ្រូបង្រៀន') : 'គ្រូបង្រៀន';
    if (posSelect && targetPos && !Array.from(posSelect.options || []).some(o => o.value === targetPos)) {
      const opt = document.createElement('option');
      opt.value = targetPos;
      opt.textContent = targetPos;
      posSelect.appendChild(opt);
    }
    setVal('tmTeacherPositionSelect', targetPos);
    const typeSelect = document.getElementById('tmTeacherTypeSelect');
    const targetType = existing ? (existing.teacherType || '') : '';
    if (typeSelect && targetType && !Array.from(typeSelect.options || []).some(o => o.value === targetType)) {
      const opt = document.createElement('option');
      opt.value = targetType;
      opt.textContent = targetType;
      typeSelect.appendChild(opt);
    }
    setVal('tmTeacherTypeSelect', targetType);
    setVal('tmTeacherFrameworkInput', existing ? existing.framework : '');
    setVal('tmTeacherEducationInput', existing ? existing.educationLevel : '');
    setVal('tmTeacherStartDateInput', existing ? existing.startWorkDate : '');
    setVal('tmTeacherSpecialtyInput', existing ? existing.specialty : '');
    setVal('tmTeacherSecondarySpecialtyInput', existing ? existing.secondarySpecialty : '');
    setVal('tmTeacherPhoneInput', existing ? existing.phone : '');
    setVal('tmTeacherEmailInput', existing ? existing.email : '');
    setVal('tmTeacherStatusSelect', existing ? existing.status : 'កំពុងបង្រៀន');
    setVal('tmTeacherBirthPlaceInput', existing ? existing.birthPlace : '');
    setVal('tmTeacherAddressInput', existing ? existing.address : '');
    setVal('tmTeacherNoteInput', existing ? existing.note : '');

    if (typeof this.populateDropdownSet === 'function') {
      this.populateDropdownSet({
        provSelectId: 'tmTeacherPobProvince',
        distSelectId: 'tmTeacherPobDistrict',
        commSelectId: 'tmTeacherPobCommune',
        villSelectId: 'tmTeacherPobVillage',
        badgeId: 'tmTeacherPobAutoBadge',
        pCode: existing?.pobProvinceCode || '',
        dCode: existing?.pobDistrictCode || '',
        cmCode: existing?.pobCommuneCode || '',
        vCode: existing?.pobVillageCode || '',
        rawAddress: existing?.birthPlace || ''
      });
      this.populateDropdownSet({
        provSelectId: 'tmTeacherAddressProvince',
        distSelectId: 'tmTeacherAddressDistrict',
        commSelectId: 'tmTeacherAddressCommune',
        villSelectId: 'tmTeacherAddressVillage',
        badgeId: 'tmTeacherAddressAutoBadge',
        pCode: existing?.addressProvinceCode || '',
        dCode: existing?.addressDistrictCode || '',
        cmCode: existing?.addressCommuneCode || '',
        vCode: existing?.addressVillageCode || '',
        rawAddress: existing?.address || ''
      });
    }

    const maleRadio = document.getElementById('tmGenderMale');
    const femaleRadio = document.getElementById('tmGenderFemale');
    if (maleRadio && femaleRadio) {
      const isFemale = existing && existing.gender === 'ស្រី';
      femaleRadio.checked = Boolean(isFemale);
      maleRadio.checked = !isFemale;
    }

    ui.pendingPhoto = existing ? (existing.photo || '') : '';
    ui.photoCleared = false;
    this.updateTeacherDialogPhotoPreview(ui.pendingPhoto);

    const fileInput = document.getElementById('tmTeacherPhotoInput');
    if (fileInput) fileInput.value = '';

    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  };

  AppProto.closeTeacherProfileDialog = function () {
    if (typeof document === 'undefined') return;
    const dialog = document.getElementById('teacherProfileDialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  };

  AppProto.updateTeacherDialogPhotoPreview = function (photoData) {
    if (typeof document === 'undefined') return;
    const box = document.getElementById('tmTeacherPhotoPreview');
    const clearBtn = document.getElementById('btnClearTeacherPhoto');
    if (!box) return;
    if (photoData) {
      box.innerHTML = `<img src="${this.tmEsc(photoData)}" alt="រូបថតគ្រូ">`;
      if (clearBtn) clearBtn.style.display = 'inline-flex';
    } else {
      box.innerHTML = `<i class="ri-user-3-line" aria-hidden="true"></i>`;
      if (clearBtn) clearBtn.style.display = 'none';
    }
  };

  AppProto.validateTeacherDialogField = function (inputEl) {
    if (!inputEl) return true;
    const fieldWrap = inputEl.closest('.tm-field');
    if (!fieldWrap) return true;
    const oldErr = fieldWrap.querySelector('.tm-field-error');
    if (oldErr) oldErr.remove();
    fieldWrap.classList.remove('is-invalid');

    const val = String(inputEl.value || '').trim();
    let errMsg = '';
    if (inputEl.id === 'tmTeacherIdInput' && !val) {
      errMsg = 'សូមបញ្ចូលលេខកូដគ្រូ។';
    } else if (inputEl.id === 'tmTeacherNameInput' && !val) {
      errMsg = 'សូមបញ្ចូលគោត្តនាម និងនាមជាភាសាខ្មែរ។';
    } else if (inputEl.id === 'tmTeacherEmailInput' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      errMsg = 'ទម្រង់អ៊ីមែលមិនត្រឹមត្រូវ។';
    }

    if (errMsg) {
      fieldWrap.classList.add('is-invalid');
      const errSpan = document.createElement('span');
      errSpan.className = 'tm-field-error';
      errSpan.textContent = errMsg;
      fieldWrap.appendChild(errSpan);
      return false;
    }
    return true;
  };

  AppProto.upsertTeacherProfile = function (payload, editingId = '') {
    const tm = this.getTeacherManagementState();
    const id = String(payload.id || '').trim();
    const khmerName = String(payload.khmerName || '').trim();
    if (!id || !khmerName) {
      return { ok: false, error: 'សូមបញ្ចូលលេខកូដ និងឈ្មោះគ្រូជាមុនសិន!' };
    }

    const oldId = String(editingId || '').trim();
    const duplicate = tm.teachers.find(t => t.id === id && t.id !== oldId);
    if (duplicate) {
      return { ok: false, error: `លេខកូដគ្រូ «${id}» មានរួចហើយក្នុងប្រព័ន្ធ!` };
    }

    const nowIso = new Date().toISOString();
    const prev = oldId ? this.getTeacherById(oldId) : this.getTeacherById(id);

    const record = {
      id,
      civilId: String(payload.civilId || '').trim(),
      khmerName,
      latinName: String(payload.latinName || '').trim(),
      gender: payload.gender === 'ស្រី' ? 'ស្រី' : 'ប្រុស',
      dob: String(payload.dob || '').trim(),
      phone: String(payload.phone || '').trim(),
      email: String(payload.email || '').trim(),
      position: String(payload.position || 'គ្រូបង្រៀន').trim() || 'គ្រូបង្រៀន',
      teacherType: this.normalizeTmTeacherType(payload.teacherType !== undefined ? payload.teacherType : (prev ? prev.teacherType : '')),
      framework: String(payload.framework || '').trim(),
      educationLevel: String(payload.educationLevel || '').trim(),
      specialty: String(payload.specialty || '').trim(),
      secondarySpecialty: String(payload.secondarySpecialty || '').trim(),
      startWorkDate: String(payload.startWorkDate || '').trim(),
      status: String(payload.status || 'កំពុងបង្រៀន').trim() || 'កំពុងបង្រៀន',
      birthPlace: payload.birthPlace !== undefined ? String(payload.birthPlace || '').trim() : (prev ? prev.birthPlace : ''),
      address: String(payload.address || '').trim(),
      pobProvinceCode: payload.pobProvinceCode !== undefined ? String(payload.pobProvinceCode || '').trim() : (prev ? prev.pobProvinceCode : ''),
      pobDistrictCode: payload.pobDistrictCode !== undefined ? String(payload.pobDistrictCode || '').trim() : (prev ? prev.pobDistrictCode : ''),
      pobCommuneCode: payload.pobCommuneCode !== undefined ? String(payload.pobCommuneCode || '').trim() : (prev ? prev.pobCommuneCode : ''),
      pobVillageCode: payload.pobVillageCode !== undefined ? String(payload.pobVillageCode || '').trim() : (prev ? prev.pobVillageCode : ''),
      addressProvinceCode: payload.addressProvinceCode !== undefined ? String(payload.addressProvinceCode || '').trim() : (prev ? prev.addressProvinceCode : ''),
      addressDistrictCode: payload.addressDistrictCode !== undefined ? String(payload.addressDistrictCode || '').trim() : (prev ? prev.addressDistrictCode : ''),
      addressCommuneCode: payload.addressCommuneCode !== undefined ? String(payload.addressCommuneCode || '').trim() : (prev ? prev.addressCommuneCode : ''),
      addressVillageCode: payload.addressVillageCode !== undefined ? String(payload.addressVillageCode || '').trim() : (prev ? prev.addressVillageCode : ''),
      photo: payload.photo !== undefined ? String(payload.photo || '') : (prev ? prev.photo : ''),
      note: String(payload.note || '').trim(),
      createdAt: (prev && prev.createdAt) || nowIso,
      updatedAt: nowIso
    };

    if (oldId && oldId !== id) {
      this.renameTeacherReferences(tm, oldId, id);
      tm.teachers = tm.teachers.filter(t => t.id !== oldId);
      tm.teachers.push(record);
    } else if (prev) {
      const idx = tm.teachers.findIndex(t => t.id === prev.id);
      if (idx >= 0) tm.teachers[idx] = record;
      else tm.teachers.push(record);
    } else {
      tm.teachers.push(record);
    }

    // Keep active academic year's verification status aligned when teacher status changes
    const curYr = String(this.activeYear || '2026-2027').trim();
    if (tm.verifications[curYr] && tm.verifications[curYr][record.id]) {
      tm.verifications[curYr][record.id].employmentStatus = record.status;
      tm.verifications[curYr][record.id].updatedAt = nowIso;
    }

    return { ok: true, teacher: record };
  };

  AppProto.renameTeacherReferences = function (tm, oldId, newId) {
    Object.values(tm.verifications || {}).forEach(byTeacher => {
      if (byTeacher && byTeacher[oldId]) {
        byTeacher[newId] = byTeacher[oldId];
        delete byTeacher[oldId];
      }
    });
    Object.values(tm.subjectAssignments || {}).forEach(byCls => {
      Object.values(byCls || {}).forEach(bySub => {
        Object.values(bySub || {}).forEach(aRec => {
          if (aRec && aRec.teacherId === oldId) aRec.teacherId = newId;
        });
      });
    });
    Object.values(tm.homeroomAssignments || {}).forEach(byCls => {
      Object.values(byCls || {}).forEach(hRec => {
        if (!hRec) return;
        if (hRec.teacherId === oldId) hRec.teacherId = newId;
        if (hRec.coTeacherId === oldId) hRec.coTeacherId = newId;
      });
    });
    Object.values(tm.attendance || {}).forEach(aRec => {
      if (aRec && aRec.records && aRec.records[oldId]) {
        aRec.records[newId] = aRec.records[oldId];
        delete aRec.records[oldId];
      }
    });
  };

  AppProto.deleteTeacherById = function (teacherId) {
    const id = String(teacherId || '').trim();
    const tm = this.getTeacherManagementState();
    const before = tm.teachers.length;
    tm.teachers = tm.teachers.filter(t => t.id !== id);
    if (tm.teachers.length === before) return false;

    Object.values(tm.verifications || {}).forEach(byT => {
      if (byT && byT[id]) delete byT[id];
    });
    Object.values(tm.subjectAssignments || {}).forEach(byCls => {
      Object.values(byCls || {}).forEach(bySub => {
        Object.keys(bySub || {}).forEach(subCode => {
          if (bySub[subCode] && bySub[subCode].teacherId === id) {
            delete bySub[subCode];
          }
        });
      });
    });
    Object.values(tm.homeroomAssignments || {}).forEach(byCls => {
      Object.keys(byCls || {}).forEach(clsName => {
        const hRec = byCls[clsName];
        if (!hRec) return;
        if (hRec.teacherId === id) hRec.teacherId = '';
        if (hRec.coTeacherId === id) hRec.coTeacherId = '';
      });
    });
    Object.values(tm.attendance || {}).forEach(aRec => {
      if (aRec && aRec.records && aRec.records[id]) delete aRec.records[id];
    });
    return true;
  };

  AppProto.normalizeTmTeacherType = function (raw) {
    const val = String(raw == null ? '' : raw).trim();
    if (!val) return '';
    const typoMap = {
      'កិច្ចស្យាមានកំណត់': 'កិច្ចសន្យាមានកំណត់',
      'កិច្ចសន្យាក្រៅថវិក': 'កិច្ចសន្យាក្រៅថវិកា'
    };
    return typoMap[val] || val;
  };

  AppProto.downloadTeacherImportTemplate = async function () {
    const headers = [
      'លេខកូដគ្រូ', 'អត្តលេខមន្ត្រី', 'គោត្តនាម និងនាម', 'ឈ្មោះឡាតាំង',
      'ភេទ', 'ថ្ងៃខែឆ្នាំកំណើត', 'ទីកន្លែងកំណើត', 'ប្រភេទគ្រូ', 'តួនាទី', 'ក្របខណ្ឌ',
      'កម្រិតវប្បធម៌', 'មុខវិជ្ជាឯកទេសទី១', 'មុខវិជ្ជាឯកទេសទី២',
      'លេខទូរស័ព្ទ', 'ថ្ងៃចូលបម្រើការងារ', 'ស្ថានភាព', 'អាសយដ្ឋាន'
    ];
    const sampleRow = [
      'T001', '1900123456', 'សុខ សំណាង', 'SOK SOMNANG',
      'ប្រុស', '1988-05-15', 'ភូមិម្កាក់ ឃុំតាសោម ស្រុកអង្គរជុំ ខេត្តសៀមរាប', 'គ្រូក្របខណ្ឌ',
      'គ្រូបង្រៀន', 'ក.១.១',
      'បរិញ្ញាបត្រ + ១', 'គណិតវិទ្យា', 'រូបវិទ្យា',
      '012345678', '2012-10-01', 'កំពុងបង្រៀន', 'ស្រីស្នំ សៀមរាប'
    ];
    return this.exportTmExcelWorkbook('Teacher_Import_Template.xlsx', [{
      sheetName: 'ទម្រង់នាំចូលគ្រូ',
      title: 'ទម្រង់បញ្ចូលព័ត៌មានគ្រូបង្រៀន (Teacher Import Template)',
      subtitle: 'សូមបំពេញទិន្នន័យចាប់ពីជួរខាងក្រោម កុំលុបជួរក្បាលតារាង',
      headers,
      rows: [sampleRow],
      centerCols: [0, 4, 5, 14],
      colWidths: [14, 16, 22, 20, 10, 15, 28, 18, 18, 13, 18, 18, 18, 16, 15, 16, 24]
    }], true);
  };

  AppProto.extractTmCellText = function (val) {
    if (val === null || val === undefined) return '';
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
      const y = val.getUTCFullYear();
      const m = String(val.getUTCMonth() + 1).padStart(2, '0');
      const d = String(val.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    if (typeof val === 'object') {
      if (Array.isArray(val.richText)) {
        return val.richText.map(part => (part && part.text) ? String(part.text) : '').join('').replace(/\u00a0/g, ' ').trim();
      }
      if (val.text !== undefined) return String(val.text).replace(/\u00a0/g, ' ').trim();
      if (val.result !== undefined) return this.extractTmCellText(val.result);
    }
    return String(val).replace(/\u00a0/g, ' ').trim();
  };

  AppProto.parseTmImportDate = function (val) {
    if (val === null || val === undefined || val === '') return '';
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
      const y = val.getUTCFullYear();
      const m = String(val.getUTCMonth() + 1).padStart(2, '0');
      const d = String(val.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    if (typeof val === 'number' && Number.isFinite(val) && val > 20000 && val < 90000) {
      const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(val) * 86400000);
      return dt.toISOString().slice(0, 10);
    }
    const str = this.extractTmCellText(val);
    if (!str) return '';
    if (/^\d{5}$/.test(str)) {
      const num = Number(str);
      if (num > 20000 && num < 90000) {
        return new Date(Date.UTC(1899, 11, 30) + num * 86400000).toISOString().slice(0, 10);
      }
    }
    const isoMatch = str.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
    }
    const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
    if (dmyMatch) {
      return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
    }
    return str;
  };

  AppProto.normalizeTmImportedPhone = function (val) {
    if (typeof val === 'number' && Number.isFinite(val)) {
      const digits = String(Math.trunc(val));
      if (!digits || digits === '0') return '';
      if ((digits.length === 8 || digits.length === 9) && !digits.startsWith('0')) return `0${digits}`;
      return digits;
    }
    const s = this.extractTmCellText(val);
    return s === '0' ? '' : s;
  };

  AppProto.mapTmImportedPositionAndStatus = function (rawPos, rawStatus) {
    const cleanPos = String(rawPos || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    const cleanStatus = String(rawStatus || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

    let position = cleanPos || 'គ្រូបង្រៀន';
    let forcedStatus = '';
    if (cleanPos === 'បង្រៀន') {
      position = 'គ្រូបង្រៀន';
    } else if (cleanPos === 'ប្រ. បច្ចេកទេស' || cleanPos === 'ប្រធានបច្ចេកទេស') {
      position = 'ប្រធានក្រុមបច្ចេកទេស';
    } else if (cleanPos === 'ព្យួរការងារ') {
      position = 'គ្រូបង្រៀន';
      forcedStatus = 'ព្យួរការងារ';
    } else if (cleanPos === 'រៀនបន្ត') {
      position = 'គ្រូបង្រៀន';
      forcedStatus = 'លំហែ';
    }

    let status = '';
    if (TM_STATUSES.includes(cleanStatus)) {
      status = cleanStatus;
    } else if (cleanStatus.includes('ប្តូរសាលា') || cleanStatus.includes('លាឈប់') || cleanStatus.includes('ផ្ទេរ')) {
      status = 'ផ្ទេរចេញ';
    } else if (cleanStatus.includes('និវត្ត')) {
      status = 'ចូលនិវត្តន៍';
    } else if (cleanStatus.includes('ព្យួរ')) {
      status = 'ព្យួរការងារ';
    } else if (cleanStatus.includes('លំហែ') || cleanStatus.includes('មាតុភាព') || cleanStatus.includes('សិក្សា')) {
      status = 'លំហែ';
    } else if (forcedStatus) {
      status = forcedStatus;
    } else {
      status = TM_ADMIN_OFFICE_POSITIONS.has(position) ? 'បំពេញភារកិច្ចគ្រប់គ្រង' : 'កំពុងបង្រៀន';
    }

    if (forcedStatus && status !== 'ផ្ទេរចេញ' && status !== 'ចូលនិវត្តន៍') {
      status = forcedStatus;
    }

    return { position, status };
  };

  AppProto.getSpecialtyFamilyKey = function (label) {
    const clean = String(label || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!clean) return '';
    const match = TM_SPECIALTY_FAMILIES.find(f => f.terms.some(t => clean.includes(t)));
    return match ? match.key : '';
  };

  AppProto.doesTeacherSpecialtyMatchSubject = function (teacherSpec, targetSubject) {
    const a = String(teacherSpec || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    const b = String(targetSubject || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!a || !b) return false;
    if (a === b) return true;
    const famA = this.getSpecialtyFamilyKey(a);
    const famB = this.getSpecialtyFamilyKey(b);
    if (famA && famB) {
      if (famA === famB) return true;
      const langKeys = new Set(['lang_en', 'lang_fr', 'lang_zh', 'lang_generic']);
      if ((famB === 'lang_generic' && langKeys.has(famA)) || (famA === 'lang_generic' && langKeys.has(famB))) {
        return true;
      }
      return false;
    }
    return b.includes(a) || a.includes(b);
  };

  AppProto.parseTmCsvText = function (text) {
    const cleanText = String(text || '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let cur = '';
    let inQ = false;

    for (let i = 0; i < cleanText.length; i += 1) {
      const ch = cleanText[i];
      if (ch === '"') {
        if (inQ && cleanText[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQ = !inQ;
        }
      } else if (ch === ',' && !inQ) {
        row.push(cur);
        cur = '';
      } else if ((ch === '\r' || ch === '\n') && !inQ) {
        if (ch === '\r' && cleanText[i + 1] === '\n') i += 1;
        row.push(cur);
        cur = '';
        if (row.some(c => String(c || '').trim() !== '')) rows.push(row);
        row = [];
      } else {
        cur += ch;
      }
    }
    row.push(cur);
    if (row.some(c => String(c || '').trim() !== '')) rows.push(row);
    return rows;
  };

  AppProto.importTeachersFromRows = function (rows) {
    if (!Array.isArray(rows) || rows.length === 0) return 0;
    const tm = this.getTeacherManagementState();

    const normHeader = (v) => this.extractTmCellText(v).replace(/\s+/g, ' ').trim().toLowerCase();
    const isHeaderRowScore = (row) => {
      if (!Array.isArray(row)) return 0;
      const cells = row.map(normHeader).filter(Boolean);
      if (cells.length < 2) return 0;
      let score = 0;
      const hasFirst = cells.some(c => c === 'នាមខ្លួន' || c.includes('នាមខ្លួន'));
      const hasLast = cells.some(c => c === 'នាមត្រកូល' || c.includes('នាមត្រកូល'));
      if (hasFirst && hasLast) score += 4;
      if (cells.some(c => c.includes('គោត្តនាម') || c === 'ឈ្មោះគ្រូ' || c === 'full name' || c === 'teacher name')) score += 3;
      if (cells.some(c => c.includes('លេខកូដ'))) score += 3;
      if (cells.some(c => c.includes('អត្តលេខ'))) score += 2;
      if (cells.some(c => c === 'ភេទ' || c === 'gender')) score += 2;
      if (cells.some(c => c.includes('ផ្នែកឯកទេស') || c.includes('ឯកទេស'))) score += 2;
      if (cells.some(c => c === 'តួនាទី' || c.includes('មុខតំណែង'))) score += 2;
      if (cells.some(c => c.includes('ស្ថានភាព'))) score += 1;
      if (cells.some(c => c.includes('ថ្ងៃខែឆ្នាំកំណើត') || c === 'ថ្ងៃកំណើត')) score += 2;
      return score;
    };

    let headerIdx = -1;
    let bestScore = 0;
    const scanLimit = Math.min(rows.length, 20);
    for (let i = 0; i < scanLimit; i += 1) {
      const s = isHeaderRowScore(rows[i]);
      if (s >= 4 && s > bestScore) {
        bestScore = s;
        headerIdx = i;
      }
    }
    // Fallback for short 2-3 column files with simple headers like ['លេខកូដ', 'ឈ្មោះ', 'ភេទ']
    if (headerIdx < 0) {
      headerIdx = rows.slice(0, scanLimit).findIndex(r => Array.isArray(r) && r.some(c => {
        const lh = normHeader(c);
        return lh.includes('គោត្តនាម') || lh.includes('លេខកូដ') || lh === 'name' || lh === 'id';
      }));
    }

    const hasHeader = headerIdx >= 0;
    const headerCells = hasHeader ? rows[headerIdx].map(normHeader) : [];
    const dataRows = hasHeader ? rows.slice(headerIdx + 1) : rows;

    const findCol = (exactList, includeList, excludeList, fallbackIdx) => {
      if (!hasHeader) return fallbackIdx;
      const isExcluded = (h) => Array.isArray(excludeList) && excludeList.some(ex => h.includes(ex));
      for (let e = 0; e < (exactList || []).length; e += 1) {
        const idx = headerCells.findIndex(h => h === exactList[e] && !isExcluded(h));
        if (idx >= 0) return idx;
      }
      for (let p = 0; p < (includeList || []).length; p += 1) {
        const idx = headerCells.findIndex(h => h.includes(includeList[p]) && !isExcluded(h));
        if (idx >= 0) return idx;
      }
      return -1;
    };

    const idxCode = findCol(['លេខកូដគ្រូ', 'លេខកូដ', 'teacher_id', 'teacher id', 'code', 'id'], ['លេខកូដ', 'teacher_id', 'teacher code'], ['ល.រ', 'លេខរៀង', 'អត្តលេខ'], 0);
    const idxCivil = findCol(['អត្តលេខ', 'អត្តលេខមន្ត្រី', 'civil_id', 'civil id'], ['អត្តលេខ', 'civil'], [], 1);
    const idxLastName = findCol(['នាមត្រកូល', 'last name', 'surname', 'family name'], ['នាមត្រកូល'], ['និងនាម'], -1);
    const idxFirstName = findCol(['នាមខ្លួន', 'first name', 'given name'], ['នាមខ្លួន'], [], -1);
    const idxFullName = findCol(
      ['គោត្តនាម និងនាម', 'គោត្តនាម-នាម', 'ឈ្មោះគ្រូ', 'ឈ្មោះពេញ', 'khmer name', 'full name', 'name'],
      ['គោត្តនាម', 'ឈ្មោះគ្រូ', 'khmername', 'full name'],
      ['ឡាតាំង', 'latin', 'នាមត្រកូល', 'នាមខ្លួន', 'ឈ្ផោហ'],
      2
    );
    const idxLatin = findCol(['ឈ្មោះឡាតាំង', 'ឡាតាំង', 'latin name', 'latin', 'english name'], ['ឡាតាំង', 'latin'], [], 3);
    const idxGender = findCol(['ភេទ', 'gender', 'sex'], ['ភេទ', 'gender', 'sex'], [], 4);
    const idxDob = findCol(
      ['ថ្ងៃខែឆ្នាំកំណើត', 'ថ្ងៃកំណើត', 'dob', 'date of birth', 'birth date'],
      ['ថ្ងៃខែឆ្នាំកំណើត', 'ថ្ងៃកំណើត', 'dob', 'birth'],
      ['ទីកន្លែង', 'ទីកំណើត', 'place'],
      5
    );
    const idxBirthPlace = findCol(
      ['ទីកន្លែងកំណើត', 'ទីកំណើត', 'birth place', 'place of birth', 'birthplace', 'pob'],
      ['ទីកន្លែងកំណើត', 'ទីកំណើត', 'birth place', 'place of birth', 'pob'],
      [],
      -1
    );
    const idxEmail = findCol(['អ៊ីមែល', 'email', 'e-mail'], ['អ៊ីមែល', 'email'], [], -1);
    const idxPhone = findCol(['លេខទូរស័ព្ទ', 'ទូរស័ព្ទ', 'phone', 'tel', 'mobile'], ['ទូរស័ព្ទ', 'phone', 'tel'], [], 11);
    const idxPos = findCol(['តួនាទី', 'មុខតំណែង', 'position', 'role'], ['តួនាទី', 'មុខតំណែង', 'position'], [], 6);
    const idxFrame = findCol(['ក្របខណ្ឌ', 'framework'], ['ក្របខណ្ឌ', 'framework'], [], 7);
    const idxSalaryGrade = findCol(['ប្រភេទកាំប្រាក់', 'កាំប្រាក់', 'salary grade'], ['ប្រភេទកាំប្រាក់'], ['ថ្ងៃខែឆ្នាំ'], -1);
    const idxSalaryStep = findCol(['ថ្នាក់', 'salary step'], [], ['កំណើត', 'សាលា'], -1);
    const idxEdu = findCol(['កម្រិតវប្បធម៌', 'គុណវុឌ្ឍិ', 'សញ្ញាបត្រ', 'education', 'education level', 'qualification'], ['វប្បធម៌', 'គុណវុឌ្ឍិ', 'សញ្ញាបត្រ', 'education'], [], 8);
    const idxSpec1 = findCol(['មុខវិជ្ជាឯកទេសទី១', 'ឯកទេសទី១', 'ផ្នែកឯកទេស', 'ឯកទេស', 'specialty', 'subject'], ['ឯកទេសទី១', 'ផ្នែកឯកទេស', 'ឯកទេស', 'specialty'], ['ទី២', 'secondary'], 9);
    const idxSpec2 = findCol(['មុខវិជ្ជាឯកទេសទី២', 'ឯកទេសទី២', 'secondary specialty', 'secondary'], ['ឯកទេសទី២', 'secondary'], [], 10);
    const idxStart = findCol(['ថ្ងៃចូលបម្រើការងារ', 'ថ្ងៃចូល', 'start date', 'start work date'], ['ចូលបម្រើ', 'ថ្ងៃចូល', 'start'], [], 12);
    const idxStatus = findCol(['ស្ថានភាព', 'status'], ['ស្ថានភាព', 'status'], [], 13);
    const idxAddr = findCol(['អាសយដ្ឋាន', 'address'], ['អាសយដ្ឋាន', 'address'], [], 14);
    const idxProvince = findCol(['រាជធានី/ខេត្ត', 'ខេត្ត', 'province'], ['រាជធានី', 'ខេត្ត'], ['ទីកន្លែងកំណើត', 'ទីកំណើត'], -1);
    const idxDistrict = findCol(['ស្រុក/ខណ្ខ/ក្រុង', 'ស្រុក/ខណ្ឌ/ក្រុង', 'ស្រុក', 'district'], ['ស្រុក', 'ខណ្ឌ', 'ខណ្ខ'], ['ទីកន្លែងកំណើត', 'ទីកំណើត'], -1);
    const idxCommune = findCol(['ឃុំ/សង្កាត់', 'ឃុំ', 'សង្កាត់', 'commune'], ['ឃុំ', 'សង្កាត់'], ['ទីកន្លែងកំណើត', 'ទីកំណើត'], -1);
    const idxHouse = findCol(['លេខផ្ទះ', 'house'], ['លេខផ្ទះ'], [], -1);
    const idxNote = findCol(['កំណត់ចំណាំ', 'note', 'notes', 'remark'], ['កំណត់ចំណាំ', 'note'], [], -1);
    const idxDept = findCol(['នាយកដ្ឋាន', 'department'], ['នាយកដ្ឋាន'], [], -1);
    const idxTeacherType = findCol(
      ['ប្រភេទនៃគ្រូ', 'ប្រភេទគ្រូ', 'teacher type'],
      ['ប្រភេទនៃគ្រូ', 'ប្រភេទគ្រូ', 'teacher type'],
      [],
      -1
    );

    let imported = 0;
    let added = 0;
    let updated = 0;

    for (let rIdx = 0; rIdx < dataRows.length; rIdx += 1) {
      const r = dataRows[rIdx];
      if (!Array.isArray(r)) continue;

      // Stop if concatenated MoEYS dropdown lookup tables start below teacher rows (CSV exports)
      const c0 = normHeader(r[0]);
      const c1 = normHeader(r[1]);
      const c2 = normHeader(r[2]);
      if (
        (c0 === 'សញ្ជាតិ' && (c1 === 'ឈ្ផោហ' || c1 === 'ក្រុង' || c1 === 'ស្រុក' || c2 === 'ស្រុក' || c2 === 'ឃុំ')) ||
        (c0 === 'ល.រ' && (c1 === 'អត្តលេខ' || c2 === 'នាមត្រកូល'))
      ) {
        if (imported > 0) break;
        continue;
      }

      const cell = (idx) => (idx >= 0 && idx < r.length) ? this.extractTmCellText(r[idx]) : '';
      const rawCell = (idx) => (idx >= 0 && idx < r.length) ? r[idx] : '';

      const fullName = cell(idxFullName);
      const splitName = [cell(idxLastName), cell(idxFirstName)].filter(Boolean).join(' ').trim();
      const khmerName = (fullName || splitName).replace(/\s+/g, ' ').trim();
      if (!khmerName || khmerName === 'នាមត្រកូល' || khmerName === 'នាមខ្លួន' || khmerName === 'ឈ្ផោហ') continue;

      const rawCode = cell(idxCode);
      const rawCivil = cell(idxCivil);
      let existing = rawCode ? this.getTeacherById(rawCode) : null;
      if (!existing && rawCivil) {
        existing = tm.teachers.find(t => t.id === rawCivil || (t.civilId && t.civilId === rawCivil)) || null;
      }

      const resolvedId = existing ? existing.id : (rawCode || rawCivil || this.generateNextTeacherId());
      const rawGender = cell(idxGender);
      const gender = (rawGender === 'ស្រី' || rawGender.toUpperCase() === 'F' || rawGender.toLowerCase() === 'female') ? 'ស្រី' : 'ប្រុស';

      const { position, status } = this.mapTmImportedPositionAndStatus(cell(idxPos), cell(idxStatus));
      const salaryGrade = cell(idxSalaryGrade);
      const salaryStep = cell(idxSalaryStep);
      const combinedFramework = cell(idxFrame) || (salaryGrade && salaryStep ? `${salaryGrade}.${salaryStep}` : salaryGrade);

      const rawBirthPlace = cell(idxBirthPlace);
      const rawAddr = cell(idxAddr);
      const combinedAddr = rawAddr || [cell(idxHouse), cell(idxCommune), cell(idxDistrict), cell(idxProvince)]
        .filter(Boolean)
        .join(', ');

      const rawNote = cell(idxNote);
      const dept = cell(idxDept);
      const teacherType = this.normalizeTmTeacherType(cell(idxTeacherType));
      const noteParts = [];
      if (rawNote) noteParts.push(rawNote);
      if (dept) noteParts.push(`នាយកដ្ឋាន៖ ${dept}`);

      const res = this.upsertTeacherProfile({
        id: resolvedId,
        civilId: rawCivil || (existing ? existing.civilId : ''),
        khmerName,
        latinName: cell(idxLatin) || (existing ? existing.latinName : ''),
        gender,
        dob: this.parseTmImportDate(rawCell(idxDob)) || (existing ? existing.dob : ''),
        birthPlace: rawBirthPlace || (existing ? existing.birthPlace : ''),
        teacherType: teacherType || (existing ? existing.teacherType : ''),
        phone: this.normalizeTmImportedPhone(rawCell(idxPhone)) || (existing ? existing.phone : ''),
        email: cell(idxEmail) || (existing ? existing.email : ''),
        position,
        framework: combinedFramework || (existing ? existing.framework : ''),
        educationLevel: cell(idxEdu) || (existing ? existing.educationLevel : ''),
        specialty: cell(idxSpec1) || (existing ? existing.specialty : ''),
        secondarySpecialty: cell(idxSpec2) || (existing ? existing.secondarySpecialty : ''),
        startWorkDate: this.parseTmImportDate(rawCell(idxStart)) || (existing ? existing.startWorkDate : ''),
        status,
        address: combinedAddr || (existing ? existing.address : ''),
        note: noteParts.join(' • ') || (existing ? existing.note : '')
      }, existing ? existing.id : '');

      if (res.ok) {
        imported += 1;
        if (existing) updated += 1;
        else added += 1;
      }
    }

    this._lastTeacherImportStats = { total: imported, added, updated };
    return imported;
  };

  AppProto.handleTeacherImportFile = async function (file) {
    if (!file) return;
    const name = String(file.name || '').toLowerCase();
    try {
      let rows = [];
      if (name.endsWith('.csv')) {
        const text = await file.text();
        rows = this.parseTmCsvText(text);
      } else {
        const rawBuf = await file.arrayBuffer();
        const bytes = rawBuf instanceof Uint8Array ? rawBuf : new Uint8Array(rawBuf);
        if (typeof ExcelJS !== 'undefined' && name.endsWith('.xlsx')) {
          try {
            const wb = new ExcelJS.Workbook();
            await wb.xlsx.load(bytes);
            const preferredSheet = (wb.worksheets || []).find(s =>
              s && s.rowCount > 0 && /គ្រូ|teacher/i.test(String(s.name || ''))
            ) || (wb.worksheets || []).find(s => s && s.rowCount > 0) || wb.worksheets[0];

            if (preferredSheet) {
              preferredSheet.eachRow((row) => {
                const vals = [];
                const maxC = Math.max(row.cellCount || 0, preferredSheet.columnCount || 0);
                for (let c = 1; c <= maxC; c += 1) {
                  const v = row.getCell(c).value;
                  vals.push(v instanceof Date ? v : this.extractTmCellText(v));
                }
                if (vals.some(x => String(x || '').trim() !== '')) rows.push(vals);
              });
            }
          } catch (excelErr) {
            if (typeof XLSX === 'undefined') throw excelErr;
            rows = [];
          }
        }
        if (rows.length === 0 && typeof XLSX !== 'undefined') {
          const wb = XLSX.read(bytes, { type: 'array', cellDates: true });
          const targetSheetName = wb.SheetNames.find(n => /គ្រូ|teacher/i.test(n)) || wb.SheetNames[0];
          const ws = wb.Sheets[targetSheetName];
          rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true });
        }
      }

      const count = this.importTeachersFromRows(rows);
      const stats = this._lastTeacherImportStats || { total: count, added: count, updated: 0 };
      if (count > 0) {
        this.saveAndRefreshTeacherView(true);
        if (typeof this.showToast === 'function') {
          const detail = stats.updated > 0 && stats.added > 0
            ? ` (ថ្មី ${this.formatKhNum(stats.added)} • បច្ចុប្បន្នភាព ${this.formatKhNum(stats.updated)})`
            : (stats.updated > 0 ? ` (ធ្វើបច្ចុប្បន្នភាព ${this.formatKhNum(stats.updated)} នាក់)` : '');
          this.showToast(`បាននាំចូលប្រវត្តិរូបគ្រូចំនួន ${this.formatKhNum(count)} នាក់ជោគជ័យ!${detail}`, 'success');
        }
      } else if (typeof this.showToast === 'function') {
        this.showToast('រកមិនឃើញទិន្នន័យគ្រូត្រឹមត្រូវក្នុងឯកសារនេះទេ!', 'warning');
      }
    } catch (err) {
      console.warn('Teacher import failed:', err);
      if (typeof this.showToast === 'function') {
        this.showToast('មិនអាចអានឯកសារនាំចូលបានទេ! សូមប្រើទម្រង់ Excel (.xlsx) ឬ CSV។', 'error');
      }
    }
  };

  AppProto.exportTeacherProfilesExcel = async function () {
    const list = this.getFilteredTeachers();
    const headers = [
      'ល.រ', 'លេខកូដគ្រូ', 'អត្តលេខមន្ត្រី', 'គោត្តនាម និងនាម', 'ឈ្មោះឡាតាំង',
      'ភេទ', 'ថ្ងៃកំណើត', 'ទីកន្លែងកំណើត', 'ប្រភេទគ្រូ', 'តួនាទី', 'ក្របខណ្ឌ', 'កម្រិតវប្បធម៌',
      'ឯកទេសទី១', 'ឯកទេសទី២', 'លេខទូរស័ព្ទ', 'ស្ថានភាព', 'អាសយដ្ឋាន', 'កំណត់ចំណាំ'
    ];
    const rows = list.map((t, i) => [
      i + 1, t.id, t.civilId, t.khmerName, t.latinName,
      t.gender, t.dob, t.birthPlace, t.teacherType, t.position, t.framework, t.educationLevel,
      t.specialty, t.secondarySpecialty, t.phone, t.status, t.address, t.note
    ]);
    return this.exportTmExcelWorkbook(`Teacher_Profiles_${this.activeYear || '2026-2027'}.xlsx`, [{
      sheetName: 'ប្រវត្តិរូបគ្រូ',
      title: 'បញ្ជីស្ថិតិ និងប្រវត្តិរូបគ្រូបង្រៀន',
      subtitle: `ឆ្នាំសិក្សា ${this.formatKhNum(this.activeYear || '2026-2027')} • សរុប ${this.formatKhNum(list.length)} នាក់`,
      headers,
      rows,
      centerCols: [0, 1, 5, 6],
      colWidths: [6, 12, 16, 22, 20, 8, 13, 28, 18, 18, 12, 18, 16, 16, 15, 16, 28, 20]
    }], true);
  };

  AppProto.printTeacherProfiles = function () {
    const list = this.getFilteredTeachers();
    const female = list.filter(t => t.gender === 'ស្រី').length;
    const rowsHtml = list.map((t, i) => `
      <tr>
        <td class="tc">${this.formatKhNum(i + 1)}</td>
        <td class="tc">${this.tmEsc(t.id)}</td>
        <td class="tc">${this.tmEsc(t.civilId || '')}</td>
        <td><strong>${this.tmEsc(t.khmerName)}</strong></td>
        <td class="tc">${this.tmEsc(t.gender)}</td>
        <td>${this.tmEsc(t.teacherType || '')}</td>
        <td>${this.tmEsc(t.position)}</td>
        <td class="tc">${this.tmEsc(t.framework || '')}</td>
        <td>${this.tmEsc([t.specialty, t.secondarySpecialty].filter(Boolean).join(' / '))}</td>
        <td>${this.tmEsc(t.birthPlace || '')}</td>
        <td>${this.tmEsc(t.address || '')}</td>
        <td>${this.tmEsc(t.phone || '')}</td>
        <td class="tc">${this.tmEsc(t.status)}</td>
      </tr>
    `).join('');

    const html = this.buildTmMoeysPrintDoc({
      title: 'បញ្ជីរាយនាមគ្រូបង្រៀន និងបុគ្គលិកអប់រំ',
      subtitle: `ឆ្នាំសិក្សា ${this.formatKhNum(this.activeYear || '2026-2027')} • សរុប ${this.formatKhNum(list.length)} នាក់ (ស្រី ${this.formatKhNum(female)} នាក់)`,
      landscape: true,
      bodyHtml: `
        <table class="data-table">
          <thead>
            <tr>
              <th>ល.រ</th><th>កូដ</th><th>អត្តលេខ</th><th>គោត្តនាម និងនាម</th><th>ភេទ</th>
              <th>ប្រភេទគ្រូ</th><th>តួនាទី</th><th>ក្របខណ្ឌ</th><th>មុខវិជ្ជាឯកទេស</th>
              <th>ទីកន្លែងកំណើត</th><th>អាសយដ្ឋាន</th><th>លេខទូរស័ព្ទ</th><th>ស្ថានភាព</th>
            </tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="13" class="tc">គ្មានទិន្នន័យ</td></tr>'}</tbody>
        </table>
      `
    });
    this.triggerTmPrint(html);
  };

  // =========================================================================
  // SUB-VIEW 2: VERIFICATION (ផ្ទៀងផ្ទាត់បច្ចុប្បន្នភាពគ្រូ)
  // =========================================================================

  AppProto.getVerificationRecord = function (tm, year, teacher) {
    if (!tm.verifications[year]) tm.verifications[year] = {};
    if (!tm.verifications[year][teacher.id]) {
      tm.verifications[year][teacher.id] = {
        verificationStatus: 'pending',
        employmentStatus: teacher.status || 'កំពុងបង្រៀន',
        verifiedDate: '',
        verifier: '',
        note: '',
        updatedAt: ''
      };
    }
    const rec = tm.verifications[year][teacher.id];
    if (!rec.employmentStatus) rec.employmentStatus = teacher.status || 'កំពុងបង្រៀន';
    return rec;
  };

  AppProto.renderTeacherVerificationView = function (tm) {
    const ui = this.getTeacherUiState();
    const yr = String(ui.verifYear || this.activeYear || '2026-2027').trim();
    const teachers = this.getSortedTeachers(tm.teachers);

    let verifiedCount = 0;
    let pendingCount = 0;
    let issueCount = 0;

    const rowsData = teachers.map(t => {
      const v = this.getVerificationRecord(tm, yr, t);
      if (v.verificationStatus === 'verified') verifiedCount += 1;
      else if (v.verificationStatus === 'issue' || v.verificationStatus === 'transferred') issueCount += 1;
      else pendingCount += 1;
      return { teacher: t, verif: v };
    }).filter(({ teacher, verif }) => {
      if (ui.verifFilter !== 'ALL' && verif.verificationStatus !== ui.verifFilter) return false;
      const q = String(ui.searchQuery || '').trim().toLowerCase();
      if (!q) return true;
      return `${teacher.id} ${teacher.khmerName} ${teacher.civilId} ${teacher.specialty}`.toLowerCase().includes(q);
    });

    const kpiHtml = this.renderTmKpiGridHtml([
      { icon: 'ri-group-line', value: `${this.formatKhNum(teachers.length)} នាក់`, label: `គ្រូក្នុងបញ្ជី (${this.formatKhNum(yr)})` },
      { icon: 'ri-checkbox-circle-line', tone: 'is-success', value: `${this.formatKhNum(verifiedCount)} នាក់`, label: 'បានផ្ទៀងផ្ទាត់រួច' },
      { icon: 'ri-time-line', tone: 'is-warning', value: `${this.formatKhNum(pendingCount)} នាក់`, label: 'មិនទាន់ផ្ទៀងផ្ទាត់' },
      { icon: 'ri-error-warning-line', tone: 'is-danger', value: `${this.formatKhNum(issueCount)} នាក់`, label: 'កែតម្រូវ / ផ្ទេរចេញ' }
    ]);

    const years = Array.from(new Set([yr, this.activeYear || '2026-2027', '2025-2026', '2026-2027', '2027-2028'])).sort();

    const rowsHtml = rowsData.length === 0
      ? `<tr><td colspan="7"><div class="tm-empty-state"><i class="ri-shield-check-line" aria-hidden="true"></i><div>គ្មានទិន្នន័យគ្រូសម្រាប់ផ្ទៀងផ្ទាត់ឡើយ។</div></div></td></tr>`
      : rowsData.map(({ teacher, verif }, idx) => `
        <tr data-teacher-id="${this.tmEsc(teacher.id)}">
          <td class="tm-col-center"><strong>${this.formatKhNum(idx + 1)}</strong></td>
          <td>
            <div class="tm-teacher-name-main">${this.tmEsc(teacher.khmerName)}</div>
            <div class="tm-teacher-name-sub">កូដ៖ ${this.tmEsc(teacher.id)}${teacher.specialty ? ` • ${this.tmEsc(teacher.specialty)}` : ''}</div>
          </td>
          <td class="tm-col-center">
            <select class="tm-select" data-tm-verif="verificationStatus" data-teacher-id="${this.tmEsc(teacher.id)}" aria-label="ស្ថានភាពផ្ទៀងផ្ទាត់ ${this.tmEsc(teacher.khmerName)}">
              ${TM_VERIFICATION_STATUSES.map(vs => `<option value="${vs.value}" ${verif.verificationStatus === vs.value ? 'selected' : ''}>${this.tmEsc(vs.label)}</option>`).join('')}
            </select>
          </td>
          <td class="tm-col-center">
            <select class="tm-select" data-tm-verif="employmentStatus" data-teacher-id="${this.tmEsc(teacher.id)}" aria-label="ស្ថានភាពបម្រើការងារ ${this.tmEsc(teacher.khmerName)}">
              ${TM_STATUSES.map(st => `<option value="${this.tmEsc(st)}" ${verif.employmentStatus === st ? 'selected' : ''}>${this.tmEsc(st)}</option>`).join('')}
            </select>
          </td>
          <td class="tm-col-center">
            <input type="date" class="tm-input-sm" data-tm-verif="verifiedDate" data-teacher-id="${this.tmEsc(teacher.id)}" value="${this.tmEsc(verif.verifiedDate)}" aria-label="ថ្ងៃផ្ទៀងផ្ទាត់ ${this.tmEsc(teacher.khmerName)}">
          </td>
          <td>
            <input type="text" class="tm-input-sm" style="width: 100%; min-width: 160px;" data-tm-verif="note" data-teacher-id="${this.tmEsc(teacher.id)}" value="${this.tmEsc(verif.note)}" placeholder="កំណត់ចំណាំ / មូលហេតុ...">
          </td>
          <td class="tm-col-center">${this.getTmVerifBadgeHtml(verif.verificationStatus)}</td>
        </tr>
      `).join('');

    return `
      ${kpiHtml}
      <div class="tm-card">
        <div class="tm-toolbar">
          <search class="tm-filter-group" aria-label="ចម្រោះការផ្ទៀងផ្ទាត់គ្រូ">
            <div class="tm-search-box">
              <i class="ri-search-line" aria-hidden="true"></i>
              <label for="tmSearchInput" class="visually-hidden">ស្វែងរកគ្រូ</label>
              <input type="search" id="tmSearchInput" class="tm-search-input" value="${this.tmEsc(ui.searchQuery)}" placeholder="ស្វែងរក ឈ្មោះ ឬលេខកូដ...">
            </div>
            <label for="tmVerifYearSelect" class="visually-hidden">ឆ្នាំសិក្សា</label>
            <select id="tmVerifYearSelect" class="tm-select">
              ${years.map(y => `<option value="${this.tmEsc(y)}" ${yr === y ? 'selected' : ''}>ឆ្នាំសិក្សា ${this.formatKhNum(y)}</option>`).join('')}
            </select>
            <label for="tmVerifStatusFilter" class="visually-hidden">ចម្រោះស្ថានភាពផ្ទៀងផ្ទាត់</label>
            <select id="tmVerifStatusFilter" class="tm-select">
              <option value="ALL">ផ្ទៀងផ្ទាត់៖ ទាំងអស់</option>
              ${TM_VERIFICATION_STATUSES.map(v => `<option value="${v.value}" ${ui.verifFilter === v.value ? 'selected' : ''}>${this.tmEsc(v.label)}</option>`).join('')}
            </select>
          </search>
          <div class="tm-action-group">
            <button type="button" class="btn btn-primary btn-sm" data-tm-action="verify-all-teachers">
              <i class="ri-check-double-line" aria-hidden="true"></i> ផ្ទៀងផ្ទាត់ទាំងអស់
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="reset-verifications">
              <i class="ri-refresh-line" aria-hidden="true"></i> កំណត់ឡើងវិញ
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="export-verif-excel">
              <i class="ri-file-excel-2-line" aria-hidden="true"></i> នាំចេញ Excel
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="print-verif">
              <i class="ri-printer-line" aria-hidden="true"></i> បោះពុម្ព
            </button>
          </div>
        </div>
        <div class="tm-table-wrapper">
          <table class="tm-table">
            <thead>
              <tr>
                <th class="tm-col-center" style="width: 56px;">ល.រ</th>
                <th>គោត្តនាម និងនាម</th>
                <th class="tm-col-center">លទ្ធផលផ្ទៀងផ្ទាត់</th>
                <th class="tm-col-center">ស្ថានភាពបច្ចុប្បន្ន</th>
                <th class="tm-col-center">កាលបរិច្ឆេទផ្ទៀងផ្ទាត់</th>
                <th>កំណត់ចំណាំ</th>
                <th class="tm-col-center">សម្គាល់</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  };

  AppProto.bulkVerifyTeachers = function (statusValue) {
    const tm = this.getTeacherManagementState();
    const ui = this.getTeacherUiState();
    const yr = String(ui.verifYear || this.activeYear || '2026-2027').trim();
    const todayIso = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();

    (tm.teachers || []).forEach(t => {
      const rec = this.getVerificationRecord(tm, yr, t);
      rec.verificationStatus = statusValue;
      rec.verifiedDate = statusValue === 'verified' ? (rec.verifiedDate || todayIso) : '';
      rec.updatedAt = nowIso;
    });
  };

  AppProto.exportVerificationExcel = async function () {
    const tm = this.getTeacherManagementState();
    const ui = this.getTeacherUiState();
    const yr = String(ui.verifYear || this.activeYear || '2026-2027').trim();
    const list = this.getSortedTeachers(tm.teachers);
    const labelMap = new Map(TM_VERIFICATION_STATUSES.map(v => [v.value, v.label]));

    const rows = list.map((t, i) => {
      const v = this.getVerificationRecord(tm, yr, t);
      return [
        i + 1, t.id, t.khmerName, t.gender, t.specialty,
        labelMap.get(v.verificationStatus) || v.verificationStatus,
        v.employmentStatus, v.verifiedDate, v.note
      ];
    });

    return this.exportTmExcelWorkbook(`Teacher_Verification_${yr}.xlsx`, [{
      sheetName: 'ផ្ទៀងផ្ទាត់គ្រូ',
      title: 'របាយការណ៍ផ្ទៀងផ្ទាត់បច្ចុប្បន្នភាពគ្រូបង្រៀន',
      subtitle: `ឆ្នាំសិក្សា ${this.formatKhNum(yr)}`,
      headers: ['ល.រ', 'លេខកូដ', 'គោត្តនាម និងនាម', 'ភេទ', 'ឯកទេស', 'លទ្ធផលផ្ទៀងផ្ទាត់', 'ស្ថានភាពបច្ចុប្បន្ន', 'ថ្ងៃផ្ទៀងផ្ទាត់', 'កំណត់ចំណាំ'],
      rows,
      centerCols: [0, 1, 3, 7],
      colWidths: [6, 12, 22, 8, 16, 20, 18, 14, 24]
    }], true);
  };

  AppProto.printTeacherVerifications = function () {
    const tm = this.getTeacherManagementState();
    const ui = this.getTeacherUiState();
    const yr = String(ui.verifYear || this.activeYear || '2026-2027').trim();
    const labelMap = new Map(TM_VERIFICATION_STATUSES.map(v => [v.value, v.label]));
    const rowsHtml = this.getSortedTeachers(tm.teachers).map((t, i) => {
      const v = this.getVerificationRecord(tm, yr, t);
      return `
        <tr>
          <td class="tc">${this.formatKhNum(i + 1)}</td>
          <td class="tc">${this.tmEsc(t.id)}</td>
          <td><strong>${this.tmEsc(t.khmerName)}</strong></td>
          <td class="tc">${this.tmEsc(t.gender)}</td>
          <td>${this.tmEsc(t.specialty || '')}</td>
          <td class="tc">${this.tmEsc(labelMap.get(v.verificationStatus) || '')}</td>
          <td class="tc">${this.tmEsc(v.employmentStatus || '')}</td>
          <td class="tc">${this.tmEsc(v.verifiedDate || '')}</td>
          <td>${this.tmEsc(v.note || '')}</td>
        </tr>
      `;
    }).join('');

    this.triggerTmPrint(this.buildTmMoeysPrintDoc({
      title: 'តារាងផ្ទៀងផ្ទាត់បច្ចុប្បន្នភាពគ្រូបង្រៀនប្រចាំឆ្នាំសិក្សា',
      subtitle: `ឆ្នាំសិក្សា ${this.formatKhNum(yr)}`,
      landscape: true,
      bodyHtml: `
        <table class="data-table">
          <thead>
            <tr><th>ល.រ</th><th>កូដ</th><th>គោត្តនាម និងនាម</th><th>ភេទ</th><th>ឯកទេស</th><th>លទ្ធផលផ្ទៀងផ្ទាត់</th><th>ស្ថានភាព</th><th>កាលបរិច្ឆេទ</th><th>កំណត់ចំណាំ</th></tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="9" class="tc">គ្មានទិន្នន័យ</td></tr>'}</tbody>
        </table>
      `
    }));
  };

  // =========================================================================
  // SUB-VIEW 3: SUBJECT TEACHING ASSIGNMENT (ការចាត់តាំងគ្រូបង្រៀន)
  // =========================================================================

  AppProto.computeTeacherWorkloads = function (tm, yr) {
    const yearMap = (tm.subjectAssignments && tm.subjectAssignments[yr]) || {};
    const workloadMap = new Map();

    this.getSortedTeachers(tm.teachers).forEach(t => {
      workloadMap.set(t.id, {
        teacher: t,
        totalHours: 0,
        items: []
      });
    });

    Object.entries(yearMap).forEach(([clsName, bySub]) => {
      if (!bySub || typeof bySub !== 'object') return;
      Object.entries(bySub).forEach(([subCode, aRec]) => {
        if (!aRec || !aRec.teacherId) return;
        const entry = workloadMap.get(aRec.teacherId);
        if (!entry) return;
        const gKey = aRec.gradeKey || (typeof this.getStandardGradeKey === 'function' ? this.getStandardGradeKey(clsName) : 'grade_7');
        const subMeta = this.getGradeSubjectsForTeacherMgmt(gKey).find(s => s.code === subCode);
        const hrs = parseFloat(aRec.hoursPerWeek) || 0;
        entry.totalHours += hrs;
        entry.items.push({
          className: clsName,
          subjectCode: subCode,
          subjectName: subMeta ? subMeta.name : subCode,
          hoursPerWeek: hrs
        });
      });
    });

    return workloadMap;
  };

  AppProto.autoMatchSubjectTeachersBySpecialty = function (gradeKey, classFilter = 'ALL') {
    const tm = this.getTeacherManagementState();
    const yr = String(this.activeYear || '2026-2027').trim();
    if (!tm.subjectAssignments[yr]) tm.subjectAssignments[yr] = {};

    const classes = this.getAllSchoolClassesByGrade(gradeKey)
      .filter(c => classFilter === 'ALL' || c.className === classFilter);
    const subjects = this.getGradeSubjectsForTeacherMgmt(gradeKey);
    const activeTeachers = this.getSortedTeachers(tm.teachers)
      .filter(t => t.status === 'កំពុងបង្រៀន' || t.status === 'បំពេញភារកិច្ចគ្រប់គ្រង');

    if (activeTeachers.length === 0) return 0;

    // Seed current hour loads to balance across multiple specialists
    const loads = this.computeTeacherWorkloads(tm, yr);
    const hourCounts = new Map();
    activeTeachers.forEach(t => {
      const w = loads.get(t.id);
      hourCounts.set(t.id, w ? w.totalHours : 0);
    });

    const matchesSubject = (teacherSpec, subName) => this.doesTeacherSpecialtyMatchSubject(teacherSpec, subName);

    let matched = 0;
    const nowIso = new Date().toISOString();

    classes.forEach(clsInfo => {
      if (!tm.subjectAssignments[yr][clsInfo.className]) tm.subjectAssignments[yr][clsInfo.className] = {};
      const bySub = tm.subjectAssignments[yr][clsInfo.className];

      subjects.forEach(sub => {
        if (bySub[sub.code] && bySub[sub.code].teacherId) return; // keep existing assignment
        let candidates = activeTeachers.filter(t => matchesSubject(t.specialty, sub.name));
        if (candidates.length === 0) {
          candidates = activeTeachers.filter(t => matchesSubject(t.secondarySpecialty, sub.name));
        }
        if (candidates.length === 0) return;

        candidates.sort((a, b) => (hourCounts.get(a.id) || 0) - (hourCounts.get(b.id) || 0));
        const chosen = candidates[0];
        const hrs = sub.defaultHours;
        bySub[sub.code] = {
          gradeKey: clsInfo.gradeKey,
          teacherId: chosen.id,
          hoursPerWeek: hrs,
          note: (bySub[sub.code] && bySub[sub.code].note) || '',
          updatedAt: nowIso
        };
        hourCounts.set(chosen.id, (hourCounts.get(chosen.id) || 0) + hrs);
        matched += 1;
      });
    });

    return matched;
  };

  AppProto.renderTeacherAssignmentView = function (tm) {
    const ui = this.getTeacherUiState();
    const yr = String(this.activeYear || '2026-2027').trim();
    const gradeClasses = this.getAllSchoolClassesByGrade(ui.assignGradeKey);
    if (ui.assignClassFilter !== 'ALL' && !gradeClasses.some(c => c.className === ui.assignClassFilter)) {
      ui.assignClassFilter = gradeClasses[0] ? gradeClasses[0].className : 'ALL';
    }
    const targetClasses = ui.assignClassFilter === 'ALL'
      ? gradeClasses
      : gradeClasses.filter(c => c.className === ui.assignClassFilter);
    const subjects = this.getGradeSubjectsForTeacherMgmt(ui.assignGradeKey);
    const activeTeachers = this.getSortedTeachers(tm.teachers).filter(t => t.status !== 'ផ្ទេរចេញ' && t.status !== 'ចូលនិវត្តន៍');
    const yearMap = (tm.subjectAssignments && tm.subjectAssignments[yr]) || {};
    const workloads = this.computeTeacherWorkloads(tm, yr);

    let totalSlots = 0;
    let assignedSlots = 0;
    let totalHours = 0;

    gradeClasses.forEach(cls => {
      const bySub = yearMap[cls.className] || {};
      subjects.forEach(sub => {
        totalSlots += 1;
        const rec = bySub[sub.code];
        if (rec && rec.teacherId) {
          assignedSlots += 1;
          totalHours += parseFloat(rec.hoursPerWeek) || 0;
        }
      });
    });

    const kpiHtml = this.renderTmKpiGridHtml([
      { icon: 'ri-building-2-line', value: `${this.formatKhNum(gradeClasses.length)} ថ្នាក់`, label: 'ថ្នាក់ក្នុងកម្រិតនេះ' },
      { icon: 'ri-book-2-line', tone: 'is-success', value: `${this.formatKhNum(assignedSlots)} / ${this.formatKhNum(totalSlots)}`, label: 'មុខវិជ្ជាចាត់តាំងរួច' },
      { icon: 'ri-time-line', tone: 'is-accent', value: `${this.formatKhNum(totalHours)} ម៉ោង`, label: 'សរុបម៉ោង/សប្តាហ៍' },
      { icon: 'ri-user-star-line', value: `${this.formatKhNum(activeTeachers.length)} នាក់`, label: 'គ្រូសកម្មក្នុងសាលា' }
    ]);

    let bodyHtml = '';
    if (ui.assignMode === 'by_teacher') {
      const hrMap = (tm.homeroomAssignments && tm.homeroomAssignments[yr]) || {};
      const rows = Array.from(workloads.values()).map((w, idx) => {
        const hrClasses = Object.entries(hrMap)
          .filter(([, h]) => h && h.teacherId === w.teacher.id)
          .map(([cls]) => cls);
        const itemsText = w.items.length > 0
          ? w.items.map(it => `<span class="tm-badge tm-badge-info" style="margin:2px;">${this.tmEsc(it.className)}: ${this.tmEsc(it.subjectName)} (${this.formatKhNum(it.hoursPerWeek)}ម៉)</span>`).join(' ')
          : '<span class="tm-teacher-name-sub">មិនទាន់មានការចាត់តាំងមុខវិជ្ជា</span>';
        const pillCls = w.totalHours > 24 ? 'tm-hours-pill is-heavy' : 'tm-hours-pill';
        return `
          <tr>
            <td class="tm-col-center"><strong>${this.formatKhNum(idx + 1)}</strong></td>
            <td>
              <div class="tm-teacher-name-main">${this.tmEsc(w.teacher.khmerName)}</div>
              <div class="tm-teacher-name-sub">${this.tmEsc(w.teacher.specialty || 'ទូទៅ')}</div>
            </td>
            <td class="tm-col-center">${hrClasses.length ? `<span class="tm-badge tm-badge-success">${this.tmEsc(hrClasses.join(', '))}</span>` : '—'}</td>
            <td>${itemsText}</td>
            <td class="tm-col-center"><span class="${pillCls}">${this.formatKhNum(w.totalHours)} ម៉ោង</span></td>
          </tr>
        `;
      }).join('');

      bodyHtml = `
        <table class="tm-table">
          <thead>
            <tr>
              <th class="tm-col-center" style="width: 56px;">ល.រ</th>
              <th>គោត្តនាម និងនាមគ្រូ</th>
              <th class="tm-col-center">បន្ទុកថ្នាក់</th>
              <th>ថ្នាក់ និងមុខវិជ្ជាដែលបង្រៀន</th>
              <th class="tm-col-center" style="width: 130px;">សរុបម៉ោង/សប្តាហ៍</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="5"><div class="tm-empty-state">មិនទាន់មានបញ្ជីគ្រូបង្រៀនទេ</div></td></tr>'}</tbody>
        </table>
      `;
    } else {
      const tableRows = [];
      let rowNum = 0;
      targetClasses.forEach(cls => {
        const bySub = yearMap[cls.className] || {};
        subjects.forEach(sub => {
          rowNum += 1;
          const cur = bySub[sub.code] || { teacherId: '', hoursPerWeek: sub.defaultHours, note: '' };
          const selTeacherId = cur.teacherId || '';
          const hrsVal = cur.hoursPerWeek !== undefined && cur.hoursPerWeek !== '' ? cur.hoursPerWeek : sub.defaultHours;
          const matchingFirst = [...activeTeachers].sort((a, b) => {
            const aMatch = (a.specialty && sub.name.includes(a.specialty)) || (a.secondarySpecialty && sub.name.includes(a.secondarySpecialty)) ? 0 : 1;
            const bMatch = (b.specialty && sub.name.includes(b.specialty)) || (b.secondarySpecialty && sub.name.includes(b.secondarySpecialty)) ? 0 : 1;
            return aMatch - bMatch;
          });

          tableRows.push(`
            <tr>
              <td class="tm-col-center">${this.formatKhNum(rowNum)}</td>
              <td class="tm-col-center"><strong>${this.tmEsc(cls.className)}</strong></td>
              <td>
                <div class="tm-teacher-name-main">${this.tmEsc(sub.name)}</div>
                <div class="tm-teacher-name-sub">${this.tmEsc(sub.code)}</div>
              </td>
              <td>
                <select class="tm-select" style="width: 100%; min-width: 210px;"
                  data-tm-assign="teacherId"
                  data-grade-key="${this.tmEsc(cls.gradeKey)}"
                  data-class-name="${this.tmEsc(cls.className)}"
                  data-subject-code="${this.tmEsc(sub.code)}"
                  data-default-hours="${sub.defaultHours}"
                  aria-label="គ្រូបង្រៀន ${this.tmEsc(sub.name)} ថ្នាក់ ${this.tmEsc(cls.className)}">
                  <option value="">-- ជ្រើសរើសគ្រូបង្រៀន --</option>
                  ${matchingFirst.map(t => {
                    const specTag = t.specialty ? ` (${t.specialty})` : '';
                    return `<option value="${this.tmEsc(t.id)}" ${selTeacherId === t.id ? 'selected' : ''}>${this.tmEsc(t.khmerName)}${this.tmEsc(specTag)}</option>`;
                  }).join('')}
                </select>
              </td>
              <td class="tm-col-center">
                <input type="number" step="0.5" min="0" max="40" class="tm-input-sm" style="width: 78px; text-align: center;"
                  data-tm-assign="hoursPerWeek"
                  data-grade-key="${this.tmEsc(cls.gradeKey)}"
                  data-class-name="${this.tmEsc(cls.className)}"
                  data-subject-code="${this.tmEsc(sub.code)}"
                  value="${this.tmEsc(hrsVal)}"
                  aria-label="ចំនួនម៉ោង/សប្តាហ៍ ${this.tmEsc(sub.name)} ថ្នាក់ ${this.tmEsc(cls.className)}">
              </td>
              <td>
                <input type="text" class="tm-input-sm" style="width: 100%; min-width: 130px;"
                  data-tm-assign="note"
                  data-grade-key="${this.tmEsc(cls.gradeKey)}"
                  data-class-name="${this.tmEsc(cls.className)}"
                  data-subject-code="${this.tmEsc(sub.code)}"
                  value="${this.tmEsc(cur.note || '')}"
                  placeholder="កំណត់ចំណាំ...">
              </td>
            </tr>
          `);
        });
      });

      bodyHtml = `
        <table class="tm-table">
          <thead>
            <tr>
              <th class="tm-col-center" style="width: 52px;">ល.រ</th>
              <th class="tm-col-center" style="width: 82px;">ថ្នាក់</th>
              <th>មុខវិជ្ជា</th>
              <th>គ្រូទទួលបន្ទុកបង្រៀន</th>
              <th class="tm-col-center" style="width: 110px;">ម៉ោង/សប្តាហ៍</th>
              <th>កំណត់ចំណាំ</th>
            </tr>
          </thead>
          <tbody>${tableRows.join('') || '<tr><td colspan="6"><div class="tm-empty-state">មិនមានថ្នាក់ ឬមុខវិជ្ជាក្នុងកម្រិតនេះទេ</div></td></tr>'}</tbody>
        </table>
      `;
    }

    return `
      ${kpiHtml}
      <div class="tm-card">
        <div class="tm-toolbar">
          <div class="tm-filter-group">
            <div class="tm-mode-switch" role="group" aria-label="របៀបមើលការចាត់តាំង">
              <button type="button" class="tm-mode-btn ${ui.assignMode === 'by_class' ? 'active' : ''}" data-tm-assign-mode="by_class">តាមថ្នាក់ និងមុខវិជ្ជា</button>
              <button type="button" class="tm-mode-btn ${ui.assignMode === 'by_teacher' ? 'active' : ''}" data-tm-assign-mode="by_teacher">សង្ខេបបន្ទុកម៉ោងគ្រូ</button>
            </div>
            ${ui.assignMode === 'by_class' ? `
              <label for="tmAssignGradeSelect" class="visually-hidden">ជ្រើសរើសកម្រិតថ្នាក់</label>
              <select id="tmAssignGradeSelect" class="tm-select">
                ${TM_GRADE_LABELS.map(g => `<option value="${g.key}" ${ui.assignGradeKey === g.key ? 'selected' : ''}>${this.tmEsc(g.label)}</option>`).join('')}
              </select>
              <label for="tmAssignClassSelect" class="visually-hidden">ជ្រើសរើសថ្នាក់</label>
              <select id="tmAssignClassSelect" class="tm-select">
                <option value="ALL">ថ្នាក់ទាំងអស់ (${this.formatKhNum(gradeClasses.length)})</option>
                ${gradeClasses.map(c => `<option value="${this.tmEsc(c.className)}" ${ui.assignClassFilter === c.className ? 'selected' : ''}>ថ្នាក់ ${this.tmEsc(c.className)}</option>`).join('')}
              </select>
            ` : ''}
          </div>
          <div class="tm-action-group">
            ${ui.assignMode === 'by_class' ? `
              <button type="button" class="btn btn-primary btn-sm" data-tm-action="auto-match-subjects">
                <i class="ri-magic-line" aria-hidden="true"></i> បំពេញស្វ័យប្រវត្តិតាមឯកទេស
              </button>
            ` : ''}
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="export-assign-excel">
              <i class="ri-file-excel-2-line" aria-hidden="true"></i> នាំចេញ Excel
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="print-assign">
              <i class="ri-printer-line" aria-hidden="true"></i> បោះពុម្ព
            </button>
          </div>
        </div>
        <div class="tm-table-wrapper">${bodyHtml}</div>
      </div>
    `;
  };

  AppProto.exportSubjectAssignmentsExcel = async function () {
    const tm = this.getTeacherManagementState();
    const yr = String(this.activeYear || '2026-2027').trim();
    const allClasses = this.getAllSchoolClassesByGrade('ALL');
    const yearMap = (tm.subjectAssignments && tm.subjectAssignments[yr]) || {};
    const classRows = [];
    let n = 0;

    allClasses.forEach(cls => {
      const bySub = yearMap[cls.className] || {};
      const subs = this.getGradeSubjectsForTeacherMgmt(cls.gradeKey);
      subs.forEach(sub => {
        const aRec = bySub[sub.code];
        if (!aRec || !aRec.teacherId) return;
        const t = this.getTeacherById(aRec.teacherId);
        n += 1;
        classRows.push([
          n, cls.gradeLabel, cls.className, sub.name,
          t ? t.khmerName : aRec.teacherId,
          t ? t.phone : '',
          parseFloat(aRec.hoursPerWeek) || 0,
          aRec.note || ''
        ]);
      });
    });

    const loads = this.computeTeacherWorkloads(tm, yr);
    const teacherRows = Array.from(loads.values()).map((w, idx) => [
      idx + 1,
      w.teacher.id,
      w.teacher.khmerName,
      w.teacher.specialty || '',
      w.totalHours,
      w.items.map(i => `${i.className}: ${i.subjectName} (${i.hoursPerWeek}ម៉)`).join(' ; ')
    ]);

    return this.exportTmExcelWorkbook(`Teacher_Subject_Assignments_${yr}.xlsx`, [
      {
        sheetName: 'ចាត់តាំងតាមថ្នាក់',
        title: 'តារាងចាត់តាំងគ្រូបង្រៀនតាមថ្នាក់ និងមុខវិជ្ជា',
        subtitle: `ឆ្នាំសិក្សា ${this.formatKhNum(yr)}`,
        headers: ['ល.រ', 'កម្រិតថ្នាក់', 'ថ្នាក់', 'មុខវិជ្ជា', 'គ្រូបង្រៀន', 'លេខទូរស័ព្ទ', 'ម៉ោង/សប្តាហ៍', 'កំណត់ចំណាំ'],
        rows: classRows,
        centerCols: [0, 2, 6],
        colWidths: [6, 22, 10, 18, 22, 14, 14, 22]
      },
      {
        sheetName: 'បន្ទុកម៉ោងគ្រូ',
        title: 'តារាងសង្ខេបបន្ទុកម៉ោងបង្រៀនរបស់គ្រូ',
        subtitle: `ឆ្នាំសិក្សា ${this.formatKhNum(yr)}`,
        headers: ['ល.រ', 'លេខកូដ', 'គោត្តនាម និងនាម', 'ឯកទេស', 'សរុបម៉ោង/សប្តាហ៍', 'មុខវិជ្ជា និងថ្នាក់ទទួលបន្ទុក'],
        rows: teacherRows,
        centerCols: [0, 1, 4],
        colWidths: [6, 12, 22, 16, 16, 48]
      }
    ], true);
  };

  AppProto.printSubjectAssignments = function () {
    const tm = this.getTeacherManagementState();
    const ui = this.getTeacherUiState();
    const yr = String(this.activeYear || '2026-2027').trim();
    const classes = this.getAllSchoolClassesByGrade(ui.assignGradeKey)
      .filter(c => ui.assignClassFilter === 'ALL' || c.className === ui.assignClassFilter);
    const subjects = this.getGradeSubjectsForTeacherMgmt(ui.assignGradeKey);
    const yearMap = (tm.subjectAssignments && tm.subjectAssignments[yr]) || {};
    let idx = 0;
    const rows = [];

    classes.forEach(cls => {
      const bySub = yearMap[cls.className] || {};
      subjects.forEach(sub => {
        idx += 1;
        const aRec = bySub[sub.code] || {};
        const t = aRec.teacherId ? this.getTeacherById(aRec.teacherId) : null;
        rows.push(`
          <tr>
            <td class="tc">${this.formatKhNum(idx)}</td>
            <td class="tc"><strong>${this.tmEsc(cls.className)}</strong></td>
            <td>${this.tmEsc(sub.name)}</td>
            <td>${this.tmEsc(t ? t.khmerName : '—')}</td>
            <td class="tc">${t ? this.tmEsc(t.phone) : ''}</td>
            <td class="tc">${this.formatKhNum(aRec.hoursPerWeek ?? sub.defaultHours)}</td>
            <td>${this.tmEsc(aRec.note || '')}</td>
          </tr>
        `);
      });
    });

    const gMeta = TM_GRADE_LABELS.find(g => g.key === ui.assignGradeKey);
    this.triggerTmPrint(this.buildTmMoeysPrintDoc({
      title: 'តារាងបែងចែកភារកិច្ចគ្រូបង្រៀនតាមថ្នាក់ និងមុខវិជ្ជា',
      subtitle: `${gMeta ? gMeta.label : ''} • ឆ្នាំសិក្សា ${this.formatKhNum(yr)}`,
      landscape: false,
      bodyHtml: `
        <table class="data-table">
          <thead>
            <tr><th>ល.រ</th><th>ថ្នាក់</th><th>មុខវិជ្ជា</th><th>គ្រូបង្រៀន</th><th>លេខទូរស័ព្ទ</th><th>ម៉ោង/សប្តាហ៍</th><th>កំណត់ចំណាំ</th></tr>
          </thead>
          <tbody>${rows.join('') || '<tr><td colspan="7" class="tc">គ្មានទិន្នន័យ</td></tr>'}</tbody>
        </table>
      `
    }));
  };

  // =========================================================================
  // SUB-VIEW 4: HOMEROOM TEACHER ASSIGNMENT (ការចាត់តាំងគ្រូបន្ទុកថ្នាក់)
  // =========================================================================

  AppProto.renderTeacherHomeroomView = function (tm) {
    const ui = this.getTeacherUiState();
    const yr = String(this.activeYear || '2026-2027').trim();
    const allClasses = this.getAllSchoolClassesByGrade('ALL');
    const filteredClasses = ui.homeroomGradeFilter === 'ALL'
      ? allClasses
      : allClasses.filter(c => c.gradeKey === ui.homeroomGradeFilter);

    const byYear = (tm.homeroomAssignments && tm.homeroomAssignments[yr]) || {};
    const assignedTotal = allClasses.filter(c => byYear[c.className] && byYear[c.className].teacherId).length;
    const unassignedTotal = Math.max(0, allClasses.length - assignedTotal);
    const activeTeachers = this.getSortedTeachers(tm.teachers).filter(t => t.status !== 'ផ្ទេរចេញ' && t.status !== 'ចូលនិវត្តន៍');

    const kpiHtml = this.renderTmKpiGridHtml([
      { icon: 'ri-community-line', value: `${this.formatKhNum(allClasses.length)} ថ្នាក់`, label: 'ថ្នាក់រៀនសរុប' },
      { icon: 'ri-user-follow-line', tone: 'is-success', value: `${this.formatKhNum(assignedTotal)} ថ្នាក់`, label: 'បានចាត់តាំងគ្រូបន្ទុករួច' },
      { icon: 'ri-user-unfollow-line', tone: 'is-warning', value: `${this.formatKhNum(unassignedTotal)} ថ្នាក់`, label: 'មិនទាន់មានគ្រូបន្ទុក' },
      { icon: 'ri-links-line', tone: 'is-accent', value: this.formatKhNum(yr), label: 'ភ្ជាប់ស្វ័យប្រវត្តិទៅរបាយការណ៍' }
    ]);

    const rowsHtml = filteredClasses.length === 0
      ? `<tr><td colspan="8"><div class="tm-empty-state"><i class="ri-home-heart-line" aria-hidden="true"></i><div>មិនមានបញ្ជីថ្នាក់រៀនទេ។</div></div></td></tr>`
      : filteredClasses.map((cls, idx) => {
          const rec = byYear[cls.className] || { teacherId: '', coTeacherId: '', note: '' };
          const mainT = rec.teacherId ? this.getTeacherById(rec.teacherId) : null;
          const stuText = cls.totalStudents > 0
            ? `${this.formatKhNum(cls.totalStudents)} នាក់ (ស្រី ${this.formatKhNum(cls.femaleStudents)})`
            : '—';

          return `
            <tr data-class-name="${this.tmEsc(cls.className)}">
              <td class="tm-col-center"><strong>${this.formatKhNum(idx + 1)}</strong></td>
              <td class="tm-col-center"><span class="tm-badge tm-badge-info">${this.tmEsc(cls.className)}</span></td>
              <td>${this.tmEsc(cls.gradeLabel)}</td>
              <td class="tm-col-center">${this.tmEsc(stuText)}</td>
              <td>
                <select class="tm-select" style="width: 100%; min-width: 210px;"
                  data-tm-homeroom="teacherId"
                  data-class-name="${this.tmEsc(cls.className)}"
                  aria-label="គ្រូបន្ទុកថ្នាក់ ${this.tmEsc(cls.className)}">
                  <option value="">-- ជ្រើសរើសគ្រូបន្ទុកថ្នាក់ --</option>
                  ${activeTeachers.map(t => `<option value="${this.tmEsc(t.id)}" ${rec.teacherId === t.id ? 'selected' : ''}>${this.tmEsc(t.khmerName)}${t.specialty ? ` (${this.tmEsc(t.specialty)})` : ''}</option>`).join('')}
                </select>
              </td>
              <td class="tm-col-center">${mainT && mainT.phone ? this.tmEsc(mainT.phone) : '—'}</td>
              <td>
                <select class="tm-select" style="width: 100%; min-width: 180px;"
                  data-tm-homeroom="coTeacherId"
                  data-class-name="${this.tmEsc(cls.className)}"
                  aria-label="គ្រូជំនួយបន្ទុកថ្នាក់ ${this.tmEsc(cls.className)}">
                  <option value="">-- គ្មាន --</option>
                  ${activeTeachers.filter(t => t.id !== rec.teacherId).map(t => `<option value="${this.tmEsc(t.id)}" ${rec.coTeacherId === t.id ? 'selected' : ''}>${this.tmEsc(t.khmerName)}</option>`).join('')}
                </select>
              </td>
              <td>
                <input type="text" class="tm-input-sm" style="width: 100%; min-width: 130px;"
                  data-tm-homeroom="note"
                  data-class-name="${this.tmEsc(cls.className)}"
                  value="${this.tmEsc(rec.note || '')}"
                  placeholder="កំណត់ចំណាំ...">
              </td>
            </tr>
          `;
        }).join('');

    return `
      ${kpiHtml}
      <div class="tm-card">
        <div class="tm-toolbar">
          <div class="tm-filter-group">
            <label for="tmHomeroomGradeFilter" class="visually-hidden">ចម្រោះតាមកម្រិតថ្នាក់</label>
            <select id="tmHomeroomGradeFilter" class="tm-select">
              <option value="ALL">កម្រិតថ្នាក់៖ ទាំងអស់ (${this.formatKhNum(allClasses.length)})</option>
              ${TM_GRADE_LABELS.map(g => `<option value="${g.key}" ${ui.homeroomGradeFilter === g.key ? 'selected' : ''}>${this.tmEsc(g.label)}</option>`).join('')}
            </select>
          </div>
          <div class="tm-action-group">
            <button type="button" class="btn btn-primary btn-sm" data-tm-action="sync-homeroom">
              <i class="ri-refresh-line" aria-hidden="true"></i> ធ្វើសមកាលកម្មទៅរបាយការណ៍ & វត្តមាន
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="export-homeroom-excel">
              <i class="ri-file-excel-2-line" aria-hidden="true"></i> នាំចេញ Excel
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="print-homeroom">
              <i class="ri-printer-line" aria-hidden="true"></i> បោះពុម្ព
            </button>
          </div>
        </div>
        <div class="tm-table-wrapper">
          <table class="tm-table">
            <thead>
              <tr>
                <th class="tm-col-center" style="width: 52px;">ល.រ</th>
                <th class="tm-col-center" style="width: 82px;">ថ្នាក់</th>
                <th>កម្រិតថ្នាក់</th>
                <th class="tm-col-center">ចំនួនសិស្ស</th>
                <th>គ្រូទទួលបន្ទុកថ្នាក់</th>
                <th class="tm-col-center">លេខទូរស័ព្ទ</th>
                <th>គ្រូជំនួយបន្ទុកថ្នាក់ (បើមាន)</th>
                <th>កំណត់ចំណាំ</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  };

  AppProto.exportHomeroomExcel = async function () {
    const tm = this.getTeacherManagementState();
    const yr = String(this.activeYear || '2026-2027').trim();
    const classes = this.getAllSchoolClassesByGrade('ALL');
    const byYear = (tm.homeroomAssignments && tm.homeroomAssignments[yr]) || {};

    const rows = classes.map((cls, idx) => {
      const rec = byYear[cls.className] || {};
      const mainT = rec.teacherId ? this.getTeacherById(rec.teacherId) : null;
      const coT = rec.coTeacherId ? this.getTeacherById(rec.coTeacherId) : null;
      return [
        idx + 1,
        cls.className,
        cls.gradeLabel,
        cls.totalStudents,
        cls.femaleStudents,
        mainT ? mainT.khmerName : '',
        mainT ? mainT.gender : '',
        mainT ? mainT.phone : '',
        coT ? coT.khmerName : '',
        rec.note || ''
      ];
    });

    return this.exportTmExcelWorkbook(`Homeroom_Teachers_${yr}.xlsx`, [{
      sheetName: 'គ្រូបន្ទុកថ្នាក់',
      title: 'បញ្ជីចាត់តាំងគ្រូទទួលបន្ទុកថ្នាក់',
      subtitle: `ឆ្នាំសិក្សា ${this.formatKhNum(yr)}`,
      headers: ['ល.រ', 'ថ្នាក់', 'កម្រិតថ្នាក់', 'សិស្សសរុប', 'សិស្សស្រី', 'គ្រូបន្ទុកថ្នាក់', 'ភេទ', 'លេខទូរស័ព្ទ', 'គ្រូជំនួយបន្ទុកថ្នាក់', 'កំណត់ចំណាំ'],
      rows,
      centerCols: [0, 1, 3, 4, 6],
      colWidths: [6, 10, 22, 12, 11, 22, 8, 15, 22, 20]
    }], true);
  };

  AppProto.printHomeroomAssignments = function () {
    const tm = this.getTeacherManagementState();
    const ui = this.getTeacherUiState();
    const yr = String(this.activeYear || '2026-2027').trim();
    const classes = this.getAllSchoolClassesByGrade(ui.homeroomGradeFilter);
    const byYear = (tm.homeroomAssignments && tm.homeroomAssignments[yr]) || {};

    const rowsHtml = classes.map((cls, idx) => {
      const rec = byYear[cls.className] || {};
      const mainT = rec.teacherId ? this.getTeacherById(rec.teacherId) : null;
      const coT = rec.coTeacherId ? this.getTeacherById(rec.coTeacherId) : null;
      return `
        <tr>
          <td class="tc">${this.formatKhNum(idx + 1)}</td>
          <td class="tc"><strong>${this.tmEsc(cls.className)}</strong></td>
          <td class="tc">${this.formatKhNum(cls.totalStudents)}</td>
          <td class="tc">${this.formatKhNum(cls.femaleStudents)}</td>
          <td><strong>${this.tmEsc(mainT ? mainT.khmerName : '—')}</strong></td>
          <td class="tc">${this.tmEsc(mainT ? mainT.gender : '')}</td>
          <td class="tc">${this.tmEsc(mainT ? mainT.phone : '')}</td>
          <td>${this.tmEsc(coT ? coT.khmerName : '')}</td>
          <td>${this.tmEsc(rec.note || '')}</td>
        </tr>
      `;
    }).join('');

    this.triggerTmPrint(this.buildTmMoeysPrintDoc({
      title: 'បញ្ជីចាត់តាំងគ្រូទទួលបន្ទុកថ្នាក់',
      subtitle: `ឆ្នាំសិក្សា ${this.formatKhNum(yr)}`,
      landscape: false,
      bodyHtml: `
        <table class="data-table">
          <thead>
            <tr><th>ល.រ</th><th>ថ្នាក់</th><th>សិស្ស</th><th>ស្រី</th><th>គ្រូបន្ទុកថ្នាក់</th><th>ភេទ</th><th>លេខទូរស័ព្ទ</th><th>គ្រូជំនួយ</th><th>កំណត់ចំណាំ</th></tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="9" class="tc">គ្មានទិន្នន័យ</td></tr>'}</tbody>
        </table>
      `
    }));
  };

  // =========================================================================
  // SUB-VIEW 5: TEACHER ATTENDANCE (វត្តមានរបស់គ្រូ)
  // =========================================================================

  AppProto.getTeacherAttendanceRecordKey = function (year, month) {
    const y = parseInt(year, 10) || new Date().getFullYear();
    const m = Math.min(12, Math.max(1, parseInt(month, 10) || 1));
    return `${y}__${String(m).padStart(2, '0')}`;
  };

  AppProto.getTeacherAttendanceRecord = function (tm, year, month) {
    const y = parseInt(year, 10) || tm.currentAttendanceYear || new Date().getFullYear();
    const m = Math.min(12, Math.max(1, parseInt(month, 10) || tm.currentAttendanceMonth || 1));
    const key = this.getTeacherAttendanceRecordKey(y, m);
    if (!tm.attendance[key] || typeof tm.attendance[key] !== 'object') {
      tm.attendance[key] = {
        year: String(y),
        month: m,
        note: '',
        updatedAt: '',
        records: {}
      };
    }
    if (!tm.attendance[key].records || typeof tm.attendance[key].records !== 'object') {
      tm.attendance[key].records = {};
    }
    return { key, rec: tm.attendance[key], year: y, month: m };
  };

  AppProto.getTeacherMonthDaysMeta = function (year, month, showSundays = true) {
    const totalDays = new Date(year, month, 0).getDate();
    const khDays = typeof this.getKhmerDayShortNames === 'function'
      ? this.getKhmerDayShortNames()
      : ['អា', 'ច', 'អ', 'ព', 'ព្រ', 'សុ', 'ស'];
    const days = [];
    for (let d = 1; d <= totalDays; d += 1) {
      const dow = new Date(year, month - 1, d).getDay();
      const isSunday = dow === 0;
      if (!showSundays && isSunday) continue;
      days.push({
        day: d,
        dow,
        isSunday,
        dayName: khDays[dow] || ''
      });
    }
    return days;
  };

  AppProto.getTeachersForAttendance = function (tm, attRec) {
    const marksMap = (attRec && attRec.records) || {};
    return this.getSortedTeachers(tm.teachers).filter(t => {
      if (t.status !== 'ផ្ទេរចេញ' && t.status !== 'ចូលនិវត្តន៍') return true;
      return Boolean(marksMap[t.id] && Object.keys(marksMap[t.id]).length > 0);
    });
  };

  AppProto.countTeacherAttendanceSummary = function (teacherMarks, daysMeta) {
    const counts = { present: 0, P: 0, A: 0, M: 0, L: 0 };
    const marks = teacherMarks || {};
    daysMeta.forEach(dm => {
      if (dm.isSunday) return;
      const code = String(marks[dm.day] || '').trim();
      if (!code) counts.present += 1;
      else if (code === 'P') counts.P += 1;
      else if (code === 'A') counts.A += 1;
      else if (code === 'M') counts.M += 1;
      else if (code === 'L') counts.L += 1;
      else counts.present += 1;
    });
    return counts;
  };

  AppProto.renderTeacherAttendanceView = function (tm) {
    const { rec, year, month } = this.getTeacherAttendanceRecord(
      tm,
      tm.currentAttendanceYear,
      tm.currentAttendanceMonth
    );
    const showSundays = tm.attendanceShowSundays !== false;
    const daysMeta = this.getTeacherMonthDaysMeta(year, month, showSundays);
    const teachers = this.getTeachersForAttendance(tm, rec);
    const monthNames = typeof this.getKhmerMonthNamesOnly === 'function'
      ? this.getKhmerMonthNamesOnly()
      : ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];

    let totalPerm = 0;
    let totalAbs = 0;
    let totalMission = 0;
    let totalLate = 0;

    const bodyRowsHtml = teachers.length === 0
      ? `<tr><td colspan="${daysMeta.length + 7}"><div class="tm-empty-state"><i class="ri-calendar-check-line" aria-hidden="true"></i><div>មិនទាន់មានគ្រូក្នុងបញ្ជីសម្រាប់ស្រង់វត្តមានទេ។</div></div></td></tr>`
      : teachers.map((t, idx) => {
          const tMarks = rec.records[t.id] || {};
          const summary = this.countTeacherAttendanceSummary(tMarks, daysMeta);
          totalPerm += summary.P;
          totalAbs += summary.A;
          totalMission += summary.M;
          totalLate += summary.L;

          const dayCellsHtml = daysMeta.map(dm => {
            const code = String(tMarks[dm.day] || '').trim();
            const labelInfo = TM_ATT_LABELS[code] || TM_ATT_LABELS[''];
            const cls = [
              'tm-att-day-col',
              'tm-att-cell',
              dm.isSunday ? 'is-sunday' : '',
              code ? `code-${code}` : ''
            ].filter(Boolean).join(' ');
            const aria = `${t.khmerName} ថ្ងៃទី ${dm.day}: ${labelInfo.title}`;
            return `<td class="${cls}" tabindex="0" role="button" data-tm-att-cell="1" data-teacher-id="${this.tmEsc(t.id)}" data-day="${dm.day}" aria-label="${this.tmEsc(aria)}" title="${this.tmEsc(aria)}">${this.tmEsc(labelInfo.short)}</td>`;
          }).join('');

          return `
            <tr data-teacher-id="${this.tmEsc(t.id)}">
              <td class="tm-col-center">${this.formatKhNum(idx + 1)}</td>
              <td class="tm-sticky-col">
                <div class="tm-teacher-name-main">${this.tmEsc(t.khmerName)}</div>
              </td>
              <td class="tm-col-center">${this.tmEsc(t.gender === 'ស្រី' ? 'ស' : 'ប')}</td>
              ${dayCellsHtml}
              <td class="tm-col-center"><strong>${this.formatKhNum(summary.present)}</strong></td>
              <td class="tm-col-center">${this.formatKhNum(summary.P)}</td>
              <td class="tm-col-center">${this.formatKhNum(summary.A)}</td>
              <td class="tm-col-center">${this.formatKhNum(summary.M)}</td>
              <td class="tm-col-center">${this.formatKhNum(summary.L)}</td>
            </tr>
          `;
        }).join('');

    const yearList = Array.from(new Set([year - 1, year, year + 1, new Date().getFullYear()])).sort();
    const kpiHtml = this.renderTmKpiGridHtml([
      { icon: 'ri-user-check-line', value: `${this.formatKhNum(teachers.length)} នាក់`, label: `គ្រូស្រង់វត្តមាន (${monthNames[month - 1]} ${this.formatKhNum(year)})` },
      { icon: 'ri-file-list-line', tone: 'is-success', value: `${this.formatKhNum(totalPerm)} ដង`, label: 'ច្បាប់សរុប (ច)' },
      { icon: 'ri-close-circle-line', tone: 'is-danger', value: `${this.formatKhNum(totalAbs)} ដង`, label: 'អត់ច្បាប់សរុប (អ)' },
      { icon: 'ri-road-map-line', tone: 'is-warning', value: `${this.formatKhNum(totalMission + totalLate)} ដង`, label: `បេសកកម្ម (${this.formatKhNum(totalMission)}) • យឺត (${this.formatKhNum(totalLate)})` }
    ]);

    return `
      ${kpiHtml}
      <div class="tm-card">
        <div class="tm-toolbar">
          <div class="tm-filter-group">
            <label for="tmAttYearSelect" class="visually-hidden">ឆ្នាំ</label>
            <select id="tmAttYearSelect" class="tm-select">
              ${yearList.map(y => `<option value="${y}" ${y === year ? 'selected' : ''}>ឆ្នាំ ${this.formatKhNum(y)}</option>`).join('')}
            </select>
            <label for="tmAttMonthSelect" class="visually-hidden">ខែ</label>
            <select id="tmAttMonthSelect" class="tm-select">
              ${monthNames.map((mName, idx) => `<option value="${idx + 1}" ${idx + 1 === month ? 'selected' : ''}>ខែ${this.tmEsc(mName)}</option>`).join('')}
            </select>
            <label class="tm-radio-label" for="tmAttShowSundaysCheckbox">
              <input type="checkbox" id="tmAttShowSundaysCheckbox" ${showSundays ? 'checked' : ''}>
              <span>បង្ហាញថ្ងៃអាទិត្យ (អា)</span>
            </label>
          </div>
          <div class="tm-action-group">
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="clear-month-att">
              <i class="ri-eraser-line" aria-hidden="true"></i> សម្អាតខែនេះ
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="export-att-excel">
              <i class="ri-file-excel-2-line" aria-hidden="true"></i> នាំចេញ Excel
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="print-att-filled">
              <i class="ri-printer-line" aria-hidden="true"></i> បោះពុម្ព (មានទិន្នន័យ)
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-tm-action="print-att-blank">
              <i class="ri-file-paper-2-line" aria-hidden="true"></i> បោះពុម្ព (តារាងទទេ)
            </button>
          </div>
        </div>
        <div class="tm-att-legend">
          <span><strong>ការសម្គាល់៖</strong> ចុចលើប្រអប់ ឬចុចគ្រាប់ចុច៖</span>
          <span class="tm-att-chip">[ទទេ: មានវត្តមាន]</span>
          <span class="tm-att-chip code-P">ច: ច្បាប់ (C/P)</span>
          <span class="tm-att-chip code-A">អ: អត់ច្បាប់ (A)</span>
          <span class="tm-att-chip code-M">ប: បេសកកម្ម (B/M)</span>
          <span class="tm-att-chip code-L">យ: យឺត (L/Y)</span>
        </div>
        <div class="tm-table-wrapper">
          <table class="tm-table tm-att-table">
            <thead>
              <tr>
                <th rowspan="2" class="tm-col-center" style="width: 44px;">ល.រ</th>
                <th rowspan="2" class="tm-sticky-col" style="min-width: 170px;">គោត្តនាម និងនាម</th>
                <th rowspan="2" class="tm-col-center" style="width: 42px;">ភេទ</th>
                ${daysMeta.map(dm => `<th class="tm-att-day-col ${dm.isSunday ? 'is-sunday' : ''}">${this.formatKhNum(dm.day)}</th>`).join('')}
                <th rowspan="2" class="tm-col-center">វត្តមាន</th>
                <th rowspan="2" class="tm-col-center">ច</th>
                <th rowspan="2" class="tm-col-center">អ</th>
                <th rowspan="2" class="tm-col-center">ប</th>
                <th rowspan="2" class="tm-col-center">យ</th>
              </tr>
              <tr>
                ${daysMeta.map(dm => `<th class="tm-att-day-col ${dm.isSunday ? 'is-sunday' : ''}" style="font-size:0.7rem;">${this.tmEsc(dm.dayName)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>${bodyRowsHtml}</tbody>
          </table>
        </div>
        <div class="tm-notes-bar">
          <label for="tmAttMonthNote" style="font-weight: 600;">កំណត់ចំណាំប្រចាំខែ៖</label>
          <input type="text" id="tmAttMonthNote" class="tm-input-sm" style="flex: 1 1 300px;" value="${this.tmEsc(rec.note || '')}" placeholder="កំណត់ចំណាំវត្តមានប្រចាំខែ...">
        </div>
      </div>
    `;
  };

  AppProto.setTeacherAttendanceMark = function (teacherId, day, nextCode) {
    const tm = this.getTeacherManagementState();
    const { rec } = this.getTeacherAttendanceRecord(tm, tm.currentAttendanceYear, tm.currentAttendanceMonth);
    const tId = String(teacherId || '').trim();
    const dNum = parseInt(day, 10);
    if (!tId || Number.isNaN(dNum)) return '';

    if (!rec.records[tId] || typeof rec.records[tId] !== 'object') {
      rec.records[tId] = {};
    }
    const clean = String(nextCode || '').trim();
    if (!clean) {
      delete rec.records[tId][dNum];
    } else {
      rec.records[tId][dNum] = clean;
    }
    rec.updatedAt = new Date().toISOString();
    return clean;
  };

  AppProto.cycleTeacherAttendanceMark = function (teacherId, day) {
    const tm = this.getTeacherManagementState();
    const { rec } = this.getTeacherAttendanceRecord(tm, tm.currentAttendanceYear, tm.currentAttendanceMonth);
    const cur = (rec.records[teacherId] && rec.records[teacherId][day]) || '';
    const idx = TM_ATT_CYCLE.indexOf(cur);
    const next = TM_ATT_CYCLE[(idx + 1) % TM_ATT_CYCLE.length];
    return this.setTeacherAttendanceMark(teacherId, day, next);
  };

  AppProto.exportTeacherAttendanceExcel = async function () {
    const tm = this.getTeacherManagementState();
    const { rec, year, month } = this.getTeacherAttendanceRecord(tm, tm.currentAttendanceYear, tm.currentAttendanceMonth);
    const daysMeta = this.getTeacherMonthDaysMeta(year, month, tm.attendanceShowSundays !== false);
    const teachers = this.getTeachersForAttendance(tm, rec);
    const monthNames = typeof this.getKhmerMonthNamesOnly === 'function'
      ? this.getKhmerMonthNamesOnly()
      : ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];

    const headers = [
      'ល.រ', 'គោត្តនាម និងនាម', 'ភេទ',
      ...daysMeta.map(dm => `${dm.day}(${dm.dayName})`),
      'វត្តមាន', 'ច', 'អ', 'ប', 'យ'
    ];
    const centerCols = [0, 2];
    daysMeta.forEach((_, idx) => centerCols.push(3 + idx));
    const tailBase = 3 + daysMeta.length;
    for (let k = 0; k < 5; k += 1) centerCols.push(tailBase + k);

    const rows = teachers.map((t, idx) => {
      const tMarks = rec.records[t.id] || {};
      const s = this.countTeacherAttendanceSummary(tMarks, daysMeta);
      const dayMarks = daysMeta.map(dm => {
        const c = String(tMarks[dm.day] || '').trim();
        return (TM_ATT_LABELS[c] && TM_ATT_LABELS[c].short) || '';
      });
      return [
        idx + 1, t.khmerName, t.gender === 'ស្រី' ? 'ស' : 'ប',
        ...dayMarks,
        s.present, s.P, s.A, s.M, s.L
      ];
    });

    const colWidths = [5, 22, 6, ...daysMeta.map(() => 5), 8, 5, 5, 5, 5];
    return this.exportTmExcelWorkbook(`Teacher_Attendance_${year}_${String(month).padStart(2, '0')}.xlsx`, [{
      sheetName: 'វត្តមានគ្រូ',
      title: `បញ្ជីស្រង់វត្តមានគ្រូបង្រៀនប្រចាំខែ${monthNames[month - 1] || month}`,
      subtitle: `ឆ្នាំ ${this.formatKhNum(year)} • ឆ្នាំសិក្សា ${this.formatKhNum(this.activeYear || '2026-2027')}`,
      headers,
      rows,
      centerCols,
      colWidths
    }], true);
  };

  AppProto.printTeacherAttendance = function (blankMode = false) {
    const tm = this.getTeacherManagementState();
    const { rec, year, month } = this.getTeacherAttendanceRecord(tm, tm.currentAttendanceYear, tm.currentAttendanceMonth);
    const daysMeta = this.getTeacherMonthDaysMeta(year, month, tm.attendanceShowSundays !== false);
    const teachers = this.getTeachersForAttendance(tm, rec);
    const monthNames = typeof this.getKhmerMonthNamesOnly === 'function'
      ? this.getKhmerMonthNamesOnly()
      : ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];

    const rowsHtml = teachers.map((t, idx) => {
      const tMarks = rec.records[t.id] || {};
      const s = this.countTeacherAttendanceSummary(tMarks, daysMeta);
      const cells = daysMeta.map(dm => {
        const c = blankMode ? '' : String(tMarks[dm.day] || '').trim();
        const shortTxt = (TM_ATT_LABELS[c] && TM_ATT_LABELS[c].short) || '';
        return `<td class="tc ${dm.isSunday ? 'sunday-col' : ''}" style="padding:2px;">${this.tmEsc(shortTxt)}</td>`;
      }).join('');
      return `
        <tr>
          <td class="tc">${this.formatKhNum(idx + 1)}</td>
          <td style="white-space:nowrap;">${this.tmEsc(t.khmerName)}</td>
          <td class="tc">${this.tmEsc(t.gender === 'ស្រី' ? 'ស' : 'ប')}</td>
          ${cells}
          <td class="tc">${blankMode ? '' : this.formatKhNum(s.present)}</td>
          <td class="tc">${blankMode ? '' : this.formatKhNum(s.P)}</td>
          <td class="tc">${blankMode ? '' : this.formatKhNum(s.A)}</td>
          <td class="tc">${blankMode ? '' : this.formatKhNum(s.M)}</td>
          <td class="tc">${blankMode ? '' : this.formatKhNum(s.L)}</td>
        </tr>
      `;
    }).join('');

    const html = this.buildTmMoeysPrintDoc({
      title: `បញ្ជីស្រង់វត្តមានគ្រូបង្រៀនប្រចាំខែ${monthNames[month - 1] || month}`,
      subtitle: `ឆ្នាំ ${this.formatKhNum(year)} • ឆ្នាំសិក្សា ${this.formatKhNum(this.activeYear || '2026-2027')}`,
      landscape: true,
      bodyHtml: `
        <table class="data-table">
          <thead>
            <tr>
              <th rowspan="2">ល.រ</th>
              <th rowspan="2">គោត្តនាម និងនាម</th>
              <th rowspan="2">ភេទ</th>
              ${daysMeta.map(dm => `<th class="${dm.isSunday ? 'sunday-col' : ''}" style="padding:2px;">${this.formatKhNum(dm.day)}</th>`).join('')}
              <th rowspan="2">វត្តមាន</th><th rowspan="2">ច</th><th rowspan="2">អ</th><th rowspan="2">ប</th><th rowspan="2">យ</th>
            </tr>
            <tr>
              ${daysMeta.map(dm => `<th class="${dm.isSunday ? 'sunday-col' : ''}" style="padding:1px;font-size:7.5pt;">${this.tmEsc(dm.dayName)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>${rowsHtml || `<tr><td colspan="${daysMeta.length + 8}" class="tc">គ្មានទិន្នន័យ</td></tr>`}</tbody>
        </table>
      `
    });
    this.triggerTmPrint(html);
  };

  // =========================================================================
  // MAIN RENDERER & EVENT DELEGATION
  // =========================================================================

  AppProto.renderTeacherManagementView = function (subView = null) {
    const ui = this.getTeacherUiState();
    if (subView) ui.currentSubView = subView;
    const active = ui.currentSubView || 'profile';
    const panel = this.teacherManagementPanel || (typeof document !== 'undefined' ? document.getElementById('teacherManagementPanel') : null);
    if (!panel) return;

    this.updateTeacherSidebarBadge();
    const tm = this.getTeacherManagementState();

    let innerHtml = '';
    if (active === 'verification') innerHtml = this.renderTeacherVerificationView(tm);
    else if (active === 'assignment') innerHtml = this.renderTeacherAssignmentView(tm);
    else if (active === 'homeroom') innerHtml = this.renderTeacherHomeroomView(tm);
    else if (active === 'attendance') innerHtml = this.renderTeacherAttendanceView(tm);
    else innerHtml = this.renderTeacherProfileView(tm);

    panel.innerHTML = `
      <div class="tm-shell">
        ${this.renderTmSubtabsHtml(active)}
        ${innerHtml}
      </div>
    `;
  };

  AppProto.saveAndRefreshTeacherView = function (triggerBackup = true, focusSelector = null) {
    this.updateTeacherSidebarBadge();
    if (typeof this.saveState === 'function') {
      this.saveState(triggerBackup);
    }
    this.renderTeacherManagementView();
    if (focusSelector && typeof document !== 'undefined') {
      const panel = document.getElementById('teacherManagementPanel');
      const el = panel ? panel.querySelector(focusSelector) : null;
      if (el && typeof el.focus === 'function') el.focus();
    }
  };

  AppProto.initTeacherManagementModule = function () {
    this.getTeacherManagementState();
    this.updateTeacherSidebarBadge();

    if (typeof document === 'undefined' || this._tmEventsBound) return;
    this._tmEventsBound = true;

    const panel = document.getElementById('teacherManagementPanel');
    const dialog = document.getElementById('teacherProfileDialog');
    const form = document.getElementById('teacherProfileForm');
    const importInput = document.getElementById('tmImportFileInput');

    if (panel) {
      panel.addEventListener('click', (e) => {
        const subtabBtn = e.target.closest('[data-tm-subtab]');
        if (subtabBtn) {
          const period = subtabBtn.getAttribute('data-tm-subtab');
          if (period && typeof this.switchPeriod === 'function') this.switchPeriod(period);
          return;
        }

        const modeBtn = e.target.closest('[data-tm-assign-mode]');
        if (modeBtn) {
          this.getTeacherUiState().assignMode = modeBtn.getAttribute('data-tm-assign-mode') || 'by_class';
          this.renderTeacherManagementView();
          return;
        }

        const attCell = e.target.closest('[data-tm-att-cell]');
        if (attCell) {
          this.cycleTeacherAttendanceMark(
            attCell.getAttribute('data-teacher-id'),
            attCell.getAttribute('data-day')
          );
          this.saveAndRefreshTeacherView(true);
          return;
        }

        const actionBtn = e.target.closest('[data-tm-action]');
        if (!actionBtn) return;
        const action = actionBtn.getAttribute('data-tm-action');
        const tId = actionBtn.getAttribute('data-teacher-id');

        if (action === 'open-add-teacher') {
          this.openTeacherProfileDialog(null);
        } else if (action === 'edit-teacher' && tId) {
          this.openTeacherProfileDialog(tId);
        } else if (action === 'delete-teacher' && tId) {
          const t = this.getTeacherById(tId);
          const ok = typeof window !== 'undefined' && typeof window.confirm === 'function'
            ? window.confirm(`តើអ្នកពិតជាចង់លុបប្រវត្តិរូបគ្រូ «${t ? t.khmerName : tId}» មែនទេ?`)
            : true;
          if (ok && this.deleteTeacherById(tId)) {
            this.saveAndRefreshTeacherView(true);
            if (typeof this.showToast === 'function') this.showToast('បានលុបទិន្នន័យគ្រូបង្រៀនរួចរាល់។', 'info');
          }
        } else if (action === 'download-template') {
          this.downloadTeacherImportTemplate();
        } else if (action === 'import-teachers') {
          if (importInput) { importInput.value = ''; importInput.click(); }
        } else if (action === 'export-profiles-excel') {
          this.exportTeacherProfilesExcel();
        } else if (action === 'print-profiles') {
          this.printTeacherProfiles();
        } else if (action === 'verify-all-teachers') {
          this.bulkVerifyTeachers('verified');
          this.saveAndRefreshTeacherView(true);
          if (typeof this.showToast === 'function') this.showToast('បានផ្ទៀងផ្ទាត់គ្រូទាំងអស់ជោគជ័យ!', 'success');
        } else if (action === 'reset-verifications') {
          this.bulkVerifyTeachers('pending');
          this.saveAndRefreshTeacherView(true);
        } else if (action === 'export-verif-excel') {
          this.exportVerificationExcel();
        } else if (action === 'print-verif') {
          this.printTeacherVerifications();
        } else if (action === 'auto-match-subjects') {
          const ui = this.getTeacherUiState();
          const count = this.autoMatchSubjectTeachersBySpecialty(ui.assignGradeKey, ui.assignClassFilter);
          this.saveAndRefreshTeacherView(true);
          if (typeof this.showToast === 'function') {
            this.showToast(count > 0
              ? `បានបំពេញគ្រូតាមឯកទេសចំនួន ${this.formatKhNum(count)} មុខវិជ្ជា!`
              : 'មិនមានមុខវិជ្ជាទំនេរដែលត្រូវនឹងឯកទេសគ្រូបន្ថែមទៀតទេ។', count > 0 ? 'success' : 'info');
          }
        } else if (action === 'export-assign-excel') {
          this.exportSubjectAssignmentsExcel();
        } else if (action === 'print-assign') {
          this.printSubjectAssignments();
        } else if (action === 'sync-homeroom') {
          const synced = this.syncHomeroomAssignmentsToModules(this.activeYear, false);
          if (typeof this.saveState === 'function') this.saveState(true);
          if (typeof this.showToast === 'function') {
            this.showToast(`បានធ្វើសមកាលកម្មគ្រូបន្ទុកថ្នាក់ចំនួន ${this.formatKhNum(synced)} ថ្នាក់ ទៅបញ្ជីវត្តមាន និងរបាយការណ៍រួចរាល់!`, 'success');
          }
        } else if (action === 'export-homeroom-excel') {
          this.exportHomeroomExcel();
        } else if (action === 'print-homeroom') {
          this.printHomeroomAssignments();
        } else if (action === 'clear-month-att') {
          const tm = this.getTeacherManagementState();
          const { rec } = this.getTeacherAttendanceRecord(tm, tm.currentAttendanceYear, tm.currentAttendanceMonth);
          const ok = typeof window !== 'undefined' && typeof window.confirm === 'function'
            ? window.confirm('តើអ្នកចង់សម្អាតកំណត់ត្រាវត្តមានគ្រូសម្រាប់ខែនេះមែនទេ?')
            : true;
          if (ok) {
            rec.records = {};
            rec.updatedAt = new Date().toISOString();
            this.saveAndRefreshTeacherView(true);
          }
        } else if (action === 'export-att-excel') {
          this.exportTeacherAttendanceExcel();
        } else if (action === 'print-att-filled') {
          this.printTeacherAttendance(false);
        } else if (action === 'print-att-blank') {
          this.printTeacherAttendance(true);
        }
      });

      panel.addEventListener('input', (e) => {
        const target = e.target;
        const ui = this.getTeacherUiState();
        if (target.id === 'tmSearchInput') {
          const caret = target.selectionStart;
          ui.searchQuery = target.value;
          this.renderTeacherManagementView();
          const restored = document.getElementById('tmSearchInput');
          if (restored) {
            restored.focus();
            if (typeof caret === 'number') restored.setSelectionRange(caret, caret);
          }
          return;
        }
        if (target.id === 'tmAttMonthNote') {
          const tm = this.getTeacherManagementState();
          const { rec } = this.getTeacherAttendanceRecord(tm, tm.currentAttendanceYear, tm.currentAttendanceMonth);
          rec.note = target.value;
          rec.updatedAt = new Date().toISOString();
          if (typeof this.saveState === 'function') this.saveState(true);
        }
      });

      panel.addEventListener('change', (e) => {
        const target = e.target;
        const ui = this.getTeacherUiState();
        const tm = this.getTeacherManagementState();

        if (target.id === 'tmFilterStatus') { ui.statusFilter = target.value; this.renderTeacherManagementView(); return; }
        if (target.id === 'tmFilterTeacherType') { ui.teacherTypeFilter = target.value; this.renderTeacherManagementView(); return; }
        if (target.id === 'tmFilterPosition') { ui.positionFilter = target.value; this.renderTeacherManagementView(); return; }
        if (target.id === 'tmFilterSpecialty') { ui.specialtyFilter = target.value; this.renderTeacherManagementView(); return; }
        if (target.id === 'tmVerifYearSelect') { ui.verifYear = target.value; this.renderTeacherManagementView(); return; }
        if (target.id === 'tmVerifStatusFilter') { ui.verifFilter = target.value; this.renderTeacherManagementView(); return; }
        if (target.id === 'tmAssignGradeSelect') { ui.assignGradeKey = target.value; ui.assignClassFilter = 'ALL'; this.renderTeacherManagementView(); return; }
        if (target.id === 'tmAssignClassSelect') { ui.assignClassFilter = target.value; this.renderTeacherManagementView(); return; }
        if (target.id === 'tmHomeroomGradeFilter') { ui.homeroomGradeFilter = target.value; this.renderTeacherManagementView(); return; }

        if (target.id === 'tmAttYearSelect') {
          tm.currentAttendanceYear = parseInt(target.value, 10) || new Date().getFullYear();
          this.saveAndRefreshTeacherView(false);
          return;
        }
        if (target.id === 'tmAttMonthSelect') {
          tm.currentAttendanceMonth = parseInt(target.value, 10) || 1;
          this.saveAndRefreshTeacherView(false);
          return;
        }
        if (target.id === 'tmAttShowSundaysCheckbox') {
          tm.attendanceShowSundays = Boolean(target.checked);
          this.saveAndRefreshTeacherView(false);
          return;
        }

        // Inline Verification updates
        if (target.hasAttribute('data-tm-verif')) {
          const field = target.getAttribute('data-tm-verif');
          const tId = target.getAttribute('data-teacher-id');
          const teacher = this.getTeacherById(tId);
          if (!teacher) return;
          const yr = String(ui.verifYear || this.activeYear || '2026-2027').trim();
          const rec = this.getVerificationRecord(tm, yr, teacher);
          rec[field] = target.value;
          rec.updatedAt = new Date().toISOString();
          if (field === 'verificationStatus' && target.value === 'verified' && !rec.verifiedDate) {
            rec.verifiedDate = new Date().toISOString().slice(0, 10);
          }
          if (field === 'employmentStatus') {
            teacher.status = target.value;
            teacher.updatedAt = rec.updatedAt;
          }
          this.saveAndRefreshTeacherView(true);
          return;
        }

        // Inline Subject Teaching Assignment updates
        if (target.hasAttribute('data-tm-assign')) {
          const field = target.getAttribute('data-tm-assign');
          const yr = String(this.activeYear || '2026-2027').trim();
          const gKey = target.getAttribute('data-grade-key') || ui.assignGradeKey;
          const clsName = target.getAttribute('data-class-name');
          const subCode = target.getAttribute('data-subject-code');
          if (!clsName || !subCode) return;
          if (!tm.subjectAssignments[yr]) tm.subjectAssignments[yr] = {};
          if (!tm.subjectAssignments[yr][clsName]) tm.subjectAssignments[yr][clsName] = {};
          if (!tm.subjectAssignments[yr][clsName][subCode]) {
            const defHrs = parseFloat(target.getAttribute('data-default-hours')) || 2;
            tm.subjectAssignments[yr][clsName][subCode] = {
              gradeKey: gKey,
              teacherId: '',
              hoursPerWeek: defHrs,
              note: '',
              updatedAt: ''
            };
          }
          const rec = tm.subjectAssignments[yr][clsName][subCode];
          rec.gradeKey = gKey;
          rec[field] = field === 'hoursPerWeek' ? (parseFloat(target.value) || 0) : target.value;
          rec.updatedAt = new Date().toISOString();
          this.saveAndRefreshTeacherView(true);
          return;
        }

        // Inline Homeroom Assignment updates
        if (target.hasAttribute('data-tm-homeroom')) {
          const field = target.getAttribute('data-tm-homeroom');
          const clsName = target.getAttribute('data-class-name');
          const yr = String(this.activeYear || '2026-2027').trim();
          if (!clsName) return;
          if (!tm.homeroomAssignments[yr]) tm.homeroomAssignments[yr] = {};
          if (!tm.homeroomAssignments[yr][clsName]) {
            tm.homeroomAssignments[yr][clsName] = { teacherId: '', coTeacherId: '', note: '', updatedAt: '' };
          }
          tm.homeroomAssignments[yr][clsName][field] = target.value;
          tm.homeroomAssignments[yr][clsName].updatedAt = new Date().toISOString();
          if (field === 'teacherId') {
            this.syncHomeroomAssignmentsToModules(yr, true);
          }
          this.saveAndRefreshTeacherView(true);
        }
      });

      panel.addEventListener('keydown', (e) => {
        if (e.isComposing || e.keyCode === 229) return;
        const attCell = e.target.closest('[data-tm-att-cell]');
        if (!attCell) return;

        const key = String(e.key || '').toLowerCase();
        const tId = attCell.getAttribute('data-teacher-id');
        const day = attCell.getAttribute('data-day');
        const focusSel = `[data-tm-att-cell][data-teacher-id="${tId}"][data-day="${day}"]`;
        let nextCode;
        if (key === ' ' || key === 'enter') {
          e.preventDefault();
          this.cycleTeacherAttendanceMark(tId, day);
          this.saveAndRefreshTeacherView(true, focusSel);
          return;
        } else if (key === 'c' || key === 'p') {
          nextCode = 'P';
        } else if (key === 'a') {
          nextCode = 'A';
        } else if (key === 'b' || key === 'm') {
          nextCode = 'M';
        } else if (key === 'l' || key === 'y') {
          nextCode = 'L';
        } else if (key === 'backspace' || key === 'delete' || key === 'escape') {
          nextCode = '';
        } else {
          return;
        }

        e.preventDefault();
        this.setTeacherAttendanceMark(tId, day, nextCode);
        this.saveAndRefreshTeacherView(true, focusSel);
      });
    }

    if (importInput) {
      importInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) await this.handleTeacherImportFile(file);
        importInput.value = '';
      });
    }

    // Native <dialog> fallback for older browsers without closedby attribute support
    if (dialog) {
      if (!('closedBy' in dialog)) {
        dialog.addEventListener('click', (e) => {
          if (e.target === dialog) this.closeTeacherProfileDialog();
        });
      }
      const closeBtn = document.getElementById('btnCloseTeacherDialog');
      const cancelBtn = document.getElementById('btnCancelTeacherDialog');
      if (closeBtn) closeBtn.addEventListener('click', () => this.closeTeacherProfileDialog());
      if (cancelBtn) cancelBtn.addEventListener('click', () => this.closeTeacherProfileDialog());

      if (typeof this.setupCascadingGeoDropdowns === 'function') {
        this.setupCascadingGeoDropdowns({
          provSelectId: 'tmTeacherPobProvince',
          distSelectId: 'tmTeacherPobDistrict',
          commSelectId: 'tmTeacherPobCommune',
          villSelectId: 'tmTeacherPobVillage',
          textInputId: 'tmTeacherBirthPlaceInput',
          clearBtnId: 'btnClearTmPobSelection',
          badgeId: 'tmTeacherPobAutoBadge'
        });
        this.setupCascadingGeoDropdowns({
          provSelectId: 'tmTeacherAddressProvince',
          distSelectId: 'tmTeacherAddressDistrict',
          commSelectId: 'tmTeacherAddressCommune',
          villSelectId: 'tmTeacherAddressVillage',
          textInputId: 'tmTeacherAddressInput',
          clearBtnId: 'btnClearTmAddressSelection',
          badgeId: 'tmTeacherAddressAutoBadge'
        });
      }

      const copyPobBtn = document.getElementById('btnCopyTmPobToAddress');
      if (copyPobBtn) {
        copyPobBtn.addEventListener('click', () => {
          const valOf = (id) => {
            const el = document.getElementById(id);
            return el ? el.value : '';
          };
          const birthText = valOf('tmTeacherBirthPlaceInput');
          const addrInput = document.getElementById('tmTeacherAddressInput');
          if (addrInput) addrInput.value = birthText;
          if (typeof this.populateDropdownSet === 'function') {
            this.populateDropdownSet({
              provSelectId: 'tmTeacherAddressProvince',
              distSelectId: 'tmTeacherAddressDistrict',
              commSelectId: 'tmTeacherAddressCommune',
              villSelectId: 'tmTeacherAddressVillage',
              badgeId: 'tmTeacherAddressAutoBadge',
              pCode: valOf('tmTeacherPobProvince'),
              dCode: valOf('tmTeacherPobDistrict'),
              cmCode: valOf('tmTeacherPobCommune'),
              vCode: valOf('tmTeacherPobVillage'),
              rawAddress: birthText
            });
          }
        });
      }
    }

    const photoInput = document.getElementById('tmTeacherPhotoInput');
    if (photoInput) {
      photoInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const resized = await this.resizeTeacherPhotoFile(file);
        const ui = this.getTeacherUiState();
        ui.pendingPhoto = resized;
        ui.photoCleared = false;
        this.updateTeacherDialogPhotoPreview(resized);
      });
    }

    const clearPhotoBtn = document.getElementById('btnClearTeacherPhoto');
    if (clearPhotoBtn) {
      clearPhotoBtn.addEventListener('click', () => {
        const ui = this.getTeacherUiState();
        ui.pendingPhoto = '';
        ui.photoCleared = true;
        this.updateTeacherDialogPhotoPreview('');
      });
    }

    if (form) {
      // Validate on blur, clear errors as soon as user edits input
      form.addEventListener('focusout', (e) => {
        if (e.target && e.target.matches('input, select')) {
          this.validateTeacherDialogField(e.target);
        }
      });

      form.addEventListener('input', (e) => {
        const fieldWrap = e.target && e.target.closest('.tm-field');
        if (fieldWrap && fieldWrap.classList.contains('is-invalid')) {
          fieldWrap.classList.remove('is-invalid');
          const errEl = fieldWrap.querySelector('.tm-field-error');
          if (errEl) errEl.remove();
        }
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const idInput = document.getElementById('tmTeacherIdInput');
        const nameInput = document.getElementById('tmTeacherNameInput');
        const emailInput = document.getElementById('tmTeacherEmailInput');
        const valid = this.validateTeacherDialogField(idInput)
          & this.validateTeacherDialogField(nameInput)
          & this.validateTeacherDialogField(emailInput);

        if (!valid) {
          const firstInvalid = form.querySelector('.tm-field.is-invalid input');
          if (firstInvalid) firstInvalid.focus();
          return;
        }

        const ui = this.getTeacherUiState();
        const val = (id) => {
          const el = document.getElementById(id);
          return el ? el.value : '';
        };
        const genderChecked = form.querySelector('input[name="gender"]:checked');
        const editingId = val('tmEditingTeacherId');

        const res = this.upsertTeacherProfile({
          id: val('tmTeacherIdInput'),
          civilId: val('tmTeacherCivilIdInput'),
          khmerName: val('tmTeacherNameInput'),
          latinName: val('tmTeacherLatinInput'),
          gender: genderChecked ? genderChecked.value : 'ប្រុស',
          dob: val('tmTeacherDobInput'),
          birthPlace: val('tmTeacherBirthPlaceInput'),
          pobProvinceCode: val('tmTeacherPobProvince'),
          pobDistrictCode: val('tmTeacherPobDistrict'),
          pobCommuneCode: val('tmTeacherPobCommune'),
          pobVillageCode: val('tmTeacherPobVillage'),
          teacherType: val('tmTeacherTypeSelect'),
          position: val('tmTeacherPositionSelect'),
          framework: val('tmTeacherFrameworkInput'),
          educationLevel: val('tmTeacherEducationInput'),
          startWorkDate: val('tmTeacherStartDateInput'),
          specialty: val('tmTeacherSpecialtyInput'),
          secondarySpecialty: val('tmTeacherSecondarySpecialtyInput'),
          phone: val('tmTeacherPhoneInput'),
          email: val('tmTeacherEmailInput'),
          status: val('tmTeacherStatusSelect'),
          address: val('tmTeacherAddressInput'),
          addressProvinceCode: val('tmTeacherAddressProvince'),
          addressDistrictCode: val('tmTeacherAddressDistrict'),
          addressCommuneCode: val('tmTeacherAddressCommune'),
          addressVillageCode: val('tmTeacherAddressVillage'),
          note: val('tmTeacherNoteInput'),
          photo: ui.photoCleared ? '' : ui.pendingPhoto
        }, editingId);

        if (!res.ok) {
          if (typeof this.showToast === 'function') this.showToast(res.error, 'error');
          return;
        }

        this.closeTeacherProfileDialog();
        this.saveAndRefreshTeacherView(true);
        if (typeof this.showToast === 'function') {
          this.showToast(`បានរក្សាទុកប្រវត្តិរូបគ្រូ «${res.teacher.khmerName}» ជោគជ័យ!`, 'success');
        }
      });
    }
  };
})(ScoreManagementApp.prototype);
