/* ==========================================================================
   SMS SIS-Style Authentication & Role-Based Access Control (RBAC) Module
   - Supports Admin (full access + user & permission management)
   - Supports Homeroom Teacher (គ្រូបន្ទុកថ្នាក់) strictly scoped to their
     assigned class(es) (e.g. 7A) across:
       1. ព័ត៌មានសិស្ស & ផ្ទាំងស្ថិតិសង្ខេប
       2. បញ្ចូលពិន្ទុតាមខែ ឆមាស និងប្រចាំឆ្នាំ (+ បញ្ចូលពិន្ទុដោយសម្លេង)
       3. របាយការណ៍គ្រូបន្ទុកថ្នាក់ (គណៈកម្មាធិការថ្នាក់, ផែនការសិក្សា, វត្តមាន)
       4. របាយការណ៍សិស្ស & របាយការណ៍សិក្សា
   - Works Offline (localStorage + IndexedDB + Local SQLite) and Online (Supabase)
   ========================================================================== */

(function (AppProto) {
  'use strict';

  const SESSION_STORAGE_KEY = 'sms_current_user_session_v1';
  const ACCOUNTS_FALLBACK_KEY = 'sms_user_accounts_cache_v1';
  const DEFAULT_ADMIN_USERNAME = 'admin';
  const DEFAULT_ADMIN_PASS = 'admin123';
  const DEFAULT_TEACHER_PASS = '123456';

  function isWeakOrDefaultPassword(rawPassword, acc) {
    const pw = String(rawPassword || '').trim();
    const low = pw.toLowerCase();
    if (['123456', '12345678', 'admin123', '000000', '111111', 'password'].includes(low)) {
      return true;
    }
    if (acc) {
      const uname = String(acc.username || '').trim().toLowerCase();
      const tid = String(acc.teacherId || '').trim().toLowerCase();
      const phoneDigits = String(acc.phone || '').replace(/\D/g, '');
      const pwDigits = pw.replace(/\D/g, '');
      if (uname && low === uname) return true;
      if (tid && low === tid) return true;
      if (phoneDigits && phoneDigits.length >= 7 && pwDigits && (pwDigits === phoneDigits || phoneDigits.endsWith(pwDigits))) {
        return true;
      }
    }
    return false;
  }

  const ROLE_DEFS = {
    admin: {
      key: 'admin',
      label: 'អ្នកគ្រប់គ្រងប្រព័ន្ធ (Admin)',
      shortLabel: 'Admin',
      badgeBg: '#eef2ff',
      badgeColor: '#3730a3',
      badgeBorder: '#c7d2fe',
      icon: 'ri-shield-user-fill'
    },
    homeroom_teacher: {
      key: 'homeroom_teacher',
      label: 'គ្រូបន្ទុកថ្នាក់ (Homeroom Teacher)',
      shortLabel: 'គ្រូបន្ទុកថ្នាក់',
      badgeBg: '#ecfdf5',
      badgeColor: '#065f46',
      badgeBorder: '#a7f3d0',
      icon: 'ri-user-star-line'
    },
    subject_teacher: {
      key: 'subject_teacher',
      label: 'គ្រូបង្រៀន (Teacher)',
      shortLabel: 'គ្រូបង្រៀន',
      badgeBg: '#eff6ff',
      badgeColor: '#1d4ed8',
      badgeBorder: '#bfdbfe',
      icon: 'ri-book-open-line'
    }
  };

  const ALL_GRADE_KEYS = [
    'grade_7', 'grade_8', 'grade_9', 'grade_10',
    'grade_11_sci', 'grade_11_soc', 'grade_12_sci', 'grade_12_soc'
  ];

  // Allowed periods for Teachers (Homeroom + Subject Teachers; homeroom report gated separately)
  const HOMEROOM_ALLOWED_PERIODS = new Set([
    'student_info',
    'overview_stats',
    'test_early',
    'm01', 'm02', 'm03', 'm04', 'm05', 'm06',
    'm07', 'm08', 'm09', 'm10', 'm11', 'm12',
    'sem1_exam', 'sem1_monthly_avg', 'sem1_overall',
    'sem2_exam', 'sem2_monthly_avg', 'sem2_overall',
    'yearly',
    'exam_score_entry',
    'report_student',
    'report_study',
    'report_homeroom'
  ]);

  const SUB_TEACH_ALIASES = {
    kh: ['kh', 'kh_dict', 'kh_essay', 'k', 'di', 'le'],
    kh_dict: ['kh_dict', 'kh', 'di'],
    kh_essay: ['kh_essay', 'kh', 'le'],
    his: ['his', 'hist', 'h'],
    hist: ['hist', 'his', 'h'],
    moral: ['moral', 'civics', 'mo'],
    civics: ['civics', 'moral', 'mo'],
    eng: ['eng', 'lag', 'e'],
    lag: ['lag', 'eng', 'e'],
    chem: ['chem', 'c'],
    phy: ['phy', 'p'],
    bio: ['bio', 'b'],
    geo: ['geo', 'g'],
    earth: ['earth', 'es'],
    geo_env: ['geo_env', 'es'],
    math: ['math', 'm'],
    ict: ['ict'],
    home_ec: ['home_ec'],
    economics: ['economics'],
    sport: ['sport'],
    life_skills: ['life_skills'],
    art: ['art'],
    agriculture: ['agriculture']
  };

  // Pure-JS deterministic SHA-256 (works on HTTP LAN, file://, and HTTPS alike)
  function sha256Hex(ascii) {
    const str = unescape(encodeURIComponent(String(ascii || '')));
    const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
    const maxWord = Math.pow(2, 32);
    const words = [];
    const strBitLength = str.length * 8;
    const hash = sha256Hex._h || (sha256Hex._h = []);
    const k = sha256Hex._k || (sha256Hex._k = []);

    if (hash.length === 0) {
      let primeCounter = 0;
      const isComposite = {};
      for (let candidate = 2; primeCounter < 64; candidate++) {
        if (!isComposite[candidate]) {
          for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
          hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
          k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
        }
      }
    }

    let padded = str + '\x80';
    while ((padded.length % 64) - 56) padded += '\x00';
    for (let i = 0; i < padded.length; i++) {
      const j = padded.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((strBitLength / maxWord) | 0);
    words[words.length] = (strBitLength | 0);

    const h = hash.slice(0, 8);
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, j += 16);
      const oldH = h.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const a = h[0];
        const e = h[4];
        const temp1 = h[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & h[5]) ^ ((~e) & h[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
        h[7] = h[6]; h[6] = h[5]; h[5] = h[4];
        h[4] = (h[3] + temp1) | 0;
        h[3] = h[2]; h[2] = h[1]; h[1] = h[0];
        h[0] = (temp1 + temp2) | 0;
      }
      for (let i = 0; i < 8; i++) h[i] = (h[i] + oldH[i]) | 0;
    }
    let result = '';
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j >= 0; j--) {
        const b = (h[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function hashUserPassword(username, rawPassword) {
    const cleanUser = String(username || '').trim().toLowerCase();
    return 'sha256:' + sha256Hex(`sms_v01::${cleanUser}::${String(rawPassword || '')}`);
  }

  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeClassToken(cls) {
    return String(cls || '').trim().toUpperCase().replace(/\s+/g, '');
  }

  // ========================================================================
  // 1. Account Normalization, Default Admin & State Merge
  // ========================================================================

  AppProto.createDefaultAdminAccount = function () {
    const now = new Date().toISOString();
    return {
      id: 'usr_admin_default',
      username: DEFAULT_ADMIN_USERNAME,
      passwordHash: hashUserPassword(DEFAULT_ADMIN_USERNAME, DEFAULT_ADMIN_PASS),
      displayName: 'អ្នកគ្រប់គ្រងប្រព័ន្ធ (Admin)',
      role: 'admin',
      teacherId: '',
      assignedClasses: [],
      isActive: true,
      isDefaultPassword: true,
      createdAt: now,
      updatedAt: now
    };
  };

  AppProto.normalizeUserAccounts = function (rawList) {
    const list = Array.isArray(rawList) ? rawList : [];
    const byUsername = new Map();
    const now = new Date().toISOString();

    list.forEach((item, idx) => {
      if (!item || typeof item !== 'object') return;
      const username = String(item.username || '').trim().toLowerCase();
      if (!username) return;
      const role = ROLE_DEFS[item.role] ? item.role : 'subject_teacher';
      const classes = Array.isArray(item.assignedClasses)
        ? [...new Set(item.assignedClasses.map(c => String(c || '').trim()).filter(Boolean))]
        : (item.assignedClass ? [String(item.assignedClass).trim()].filter(Boolean) : []);

      let pwHash = String(item.passwordHash || '').trim();
      if (!pwHash && item.password) {
        pwHash = hashUserPassword(username, item.password);
      }
      if (!pwHash) {
        pwHash = hashUserPassword(username, DEFAULT_ADMIN_PASS);
      }

      const normalized = {
        id: String(item.id || `usr_${idx + 1}_${Date.now()}`),
        username,
        passwordHash: pwHash,
        displayName: String(item.displayName || username).trim(),
        role,
        roleGroupNames: Array.isArray(item.roleGroupNames) ? item.roleGroupNames.filter(Boolean) : [],
        teacherId: String(item.teacherId || '').trim(),
        phone: String(item.phone || '').trim(),
        assignedClasses: role === 'admin' ? [] : classes,
        isActive: item.isActive !== false,
        isDefaultPassword: Boolean(item.isDefaultPassword),
        qrToken: String(item.qrToken || '').trim(),
        createdAt: item.createdAt || now,
        updatedAt: item.updatedAt || now
      };
      if (normalized.role !== 'admin' && this.teacherManagement) {
        normalized.role = this.getEffectiveRoleForAccount(normalized);
      }
      byUsername.set(username, normalized);
    });

    const out = Array.from(byUsername.values());
    const hasActiveAdmin = out.some(u => u.role === 'admin' && u.isActive !== false);
    if (!hasActiveAdmin) {
      const existingAdmin = out.find(u => u.username === DEFAULT_ADMIN_USERNAME);
      if (existingAdmin) {
        existingAdmin.role = 'admin';
        existingAdmin.isActive = true;
      } else {
        out.unshift(this.createDefaultAdminAccount());
      }
    }
    return out;
  };

  AppProto.mergeUserAccountLists = function (localRaw, remoteRaw) {
    const localList = this.normalizeUserAccounts(localRaw);
    const remoteList = Array.isArray(remoteRaw) && remoteRaw.length > 0
      ? this.normalizeUserAccounts(remoteRaw)
      : [];
    if (remoteList.length === 0) return localList;

    const map = new Map();
    remoteList.forEach(u => map.set(u.username, u));
    localList.forEach(u => {
      const existing = map.get(u.username);
      if (!existing) {
        map.set(u.username, u);
      } else {
        // Keep whichever was updated more recently; NEVER let a default-password account overwrite a custom-password account!
        const localIsDef = this.isAccountUsingDefaultPassword(u);
        const remoteIsDef = this.isAccountUsingDefaultPassword(existing);
        if (remoteIsDef && !localIsDef) {
          map.set(u.username, u);
        } else if (localIsDef && !remoteIsDef) {
          map.set(u.username, existing);
        } else {
          const tLocal = Date.parse(u.updatedAt || '') || 0;
          const tRemote = Date.parse(existing.updatedAt || '') || 0;
          map.set(u.username, tLocal >= tRemote ? u : existing);
        }
      }
    });
    return this.normalizeUserAccounts(Array.from(map.values()));
  };

  AppProto.cacheUserAccountsLocally = function () {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(ACCOUNTS_FALLBACK_KEY, JSON.stringify(this.normalizeUserAccounts(this.userAccounts)));
      }
    } catch (_) { }
  };

  AppProto.isAccountUsingDefaultPassword = function (acc) {
    if (!acc) return false;
    if (acc.isDefaultPassword === true) return true;
    const uname = String(acc.username || '').trim().toLowerCase();
    if (!uname || !acc.passwordHash) return false;
    if (acc.passwordHash === hashUserPassword(uname, DEFAULT_TEACHER_PASS)) return true;
    if (uname === DEFAULT_ADMIN_USERNAME && acc.passwordHash === hashUserPassword(DEFAULT_ADMIN_USERNAME, DEFAULT_ADMIN_PASS)) {
      return true;
    }
    return false;
  };

  AppProto.syncUserAccountsToCloud = async function (options = {}) {
    if (typeof this.supabaseFetch !== 'function') return false;
    try {
      const cfg = (options && options.cfg) || (typeof this.getSupabaseConfig === 'function' ? this.getSupabaseConfig() : undefined);
      let payload = this.normalizeUserAccounts(this.userAccounts);

      // CRITICAL: Always fetch & merge remote user_accounts_meta BEFORE pushing
      // so Desktop never overwrites passwords that teachers already changed on Mobile!
      if (!options || !options.forceOverwrite) {
        try {
          const getRes = await this.supabaseFetch(
            '/rest/v1/sms_app_state?key=eq.user_accounts_meta&select=value',
            { method: 'GET' },
            cfg
          );
          if (getRes && getRes.ok) {
            const rows = await getRes.json();
            if (Array.isArray(rows) && rows[0] && Array.isArray(rows[0].value)) {
              payload = this.mergeUserAccountLists(payload, rows[0].value);
              this.userAccounts = payload;
              this.cacheUserAccountsLocally();
            }
          }
        } catch (mergeErr) {
          console.warn('syncUserAccountsToCloud pre-merge warning:', mergeErr);
        }
      }

      const nowIso = new Date().toISOString();
      const res = await this.supabaseFetch('/rest/v1/sms_app_state?on_conflict=key', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{ key: 'user_accounts_meta', value: payload, updated_at: nowIso }])
      }, cfg);
      if (!res || !res.ok) {
        const patchRes = await this.supabaseFetch('/rest/v1/sms_app_state?key=eq.user_accounts_meta', {
          method: 'PATCH',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({ value: payload, updated_at: nowIso })
        }, cfg);
        return Boolean(patchRes && patchRes.ok);
      }
      return true;
    } catch (e) {
      console.warn('syncUserAccountsToCloud warning:', e);
      return false;
    }
  };

  // ========================================================================
  // 2. Active User Session & Role Helpers
  // ========================================================================

  AppProto.getCurrentUserAccount = function () {
    const accounts = this.normalizeUserAccounts(this.userAccounts);
    this.userAccounts = accounts;
    if (this._currentUser && this._currentUser.username) {
      const fresh = accounts.find(u => u.username === this._currentUser.username && u.isActive !== false);
      if (fresh) {
        fresh.role = this.getEffectiveRoleForAccount(fresh);
        this._currentUser = fresh;
        return fresh;
      }
      this._currentUser = null;
      return null;
    }
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SESSION_STORAGE_KEY) : null;
      if (!raw) return null;
      const sess = JSON.parse(raw);
      if (!sess || !sess.username) return null;
      const found = accounts.find(u => u.username === String(sess.username).toLowerCase() && u.isActive !== false);
      if (found) {
        // Force-logout check: if password was changed on another device/admin, invalidate this session!
        if (sess.passwordHash && found.passwordHash && sess.passwordHash !== found.passwordHash) {
          try { localStorage.removeItem(SESSION_STORAGE_KEY); } catch (_) { }
          this._currentUser = null;
          return null;
        }
        if (!sess.passwordHash && found.passwordHash) {
          const loginTs = Date.parse(sess.loginAt || '') || 0;
          const accUpdTs = Date.parse(found.updatedAt || '') || 0;
          if (loginTs > 0 && accUpdTs > loginTs + 5000 && !this.isAccountUsingDefaultPassword(found)) {
            try { localStorage.removeItem(SESSION_STORAGE_KEY); } catch (_) { }
            this._currentUser = null;
            return null;
          }
          // Upgrade legacy session to include passwordHash for future validation
          try {
            sess.passwordHash = found.passwordHash;
            localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sess));
          } catch (_) { }
        }
        found.role = this.getEffectiveRoleForAccount(found);
        this._currentUser = found;
        return found;
      }
    } catch (_) { }
    return null;
  };

  AppProto.validateActiveSessionAfterSync = function () {
    const raw = (typeof localStorage !== 'undefined') ? localStorage.getItem(SESSION_STORAGE_KEY) : null;
    if (!raw) return true;
    let sess = null;
    try { sess = JSON.parse(raw); } catch (_) { return true; }
    if (!sess || !sess.username) return true;

    const accounts = this.normalizeUserAccounts(this.userAccounts);
    const found = accounts.find(u => u.username === String(sess.username).toLowerCase());
    const revoked = !found
      || found.isActive === false
      || (sess.passwordHash && found.passwordHash && sess.passwordHash !== found.passwordHash)
      || (!sess.passwordHash && found.passwordHash && (Date.parse(found.updatedAt || '') || 0) > ((Date.parse(sess.loginAt || '') || 0) + 5000) && !this.isAccountUsingDefaultPassword(found));

    if (revoked) {
      this._currentUser = null;
      try { localStorage.removeItem(SESSION_STORAGE_KEY); } catch (_) { }
      if (typeof this.showLoginOverlay === 'function') this.showLoginOverlay();
      if (typeof this.showToast === 'function') {
        this.showToast('🔒 ពាក្យសម្ងាត់ ឬសិទ្ធិគណនីនេះត្រូវបានប្ដូរថ្មី! សូមចូលប្រព័ន្ធម្ដងទៀត។', 'warning');
      }
      return false;
    }
    return true;
  };

  AppProto.getHomeroomOnlyClassesForAccount = function (acc) {
    if (!acc) return [];
    const set = new Set(Array.isArray(acc.assignedClasses) ? acc.assignedClasses.map(c => String(c || '').trim()).filter(Boolean) : []);
    const tid = acc.teacherId || acc.username;
    if (tid) {
      this.getHomeroomClassesForTeacherId(tid).forEach(c => set.add(c));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  };

  AppProto.getSubjectTeachingInfoForTeacherId = function (teacherId) {
    const tid = String(teacherId || '').trim();
    const taughtClassesSet = new Set();
    const taughtSubjectsByClass = {};
    const taughtGradeKeysSet = new Set();
    if (!tid) {
      return { taughtClasses: [], taughtSubjectsByClass, taughtGradeKeys: [] };
    }
    const saMap = (this.teacherManagement && this.teacherManagement.subjectAssignments) || {};
    const yearKey = this.activeYear || '2026-2027';

    const scanYear = (yearObj) => {
      if (!yearObj || typeof yearObj !== 'object') return;
      Object.entries(yearObj).forEach(([clsName, subObj]) => {
        if (!subObj || typeof subObj !== 'object') return;
        const normCls = normalizeClassToken(clsName);
        Object.entries(subObj).forEach(([subCode, rec]) => {
          if (!rec || typeof rec !== 'object') return;
          if (String(rec.teacherId || '').trim() === tid) {
            const cleanCls = String(clsName || '').trim();
            if (cleanCls) taughtClassesSet.add(cleanCls);
            if (!taughtSubjectsByClass[normCls]) taughtSubjectsByClass[normCls] = new Set();
            taughtSubjectsByClass[normCls].add(String(subCode || '').trim().toLowerCase());
            const gk = rec.gradeKey || this.getGradeKeyForClassName(cleanCls);
            if (gk) taughtGradeKeysSet.add(gk);
          }
        });
      });
    };

    if (saMap[yearKey]) scanYear(saMap[yearKey]);
    if (taughtClassesSet.size === 0) {
      Object.values(saMap).forEach(yearObj => scanYear(yearObj));
    }

    return {
      taughtClasses: Array.from(taughtClassesSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
      taughtSubjectsByClass,
      taughtGradeKeys: Array.from(taughtGradeKeysSet)
    };
  };

  AppProto.getEffectiveRoleForAccount = function (acc) {
    if (!acc) return 'subject_teacher';
    const groups = Array.isArray(acc.roleGroupNames) ? acc.roleGroupNames : [];
    if (acc.role === 'admin' || groups.some(g => /admin|right manager/i.test(String(g || '')))) {
      return 'admin';
    }
    const hrClasses = this.getHomeroomOnlyClassesForAccount(acc);
    if (hrClasses.length > 0) return 'homeroom_teacher';
    return 'subject_teacher';
  };

  AppProto.isAdminUser = function () {
    const u = this.getCurrentUserAccount();
    return Boolean(u && u.role === 'admin');
  };

  AppProto.isPrimaryAdminUser = function () {
    const u = this.getCurrentUserAccount();
    return Boolean(u && u.role === 'admin' && String(u.username || '').trim().toLowerCase() === DEFAULT_ADMIN_USERNAME);
  };

  AppProto.hasHomeroomAssignment = function () {
    const u = this.getCurrentUserAccount();
    if (!u) return false;
    if (u.role === 'admin') return true;
    return this.getHomeroomOnlyClassesForAccount(u).length > 0;
  };

  AppProto.isHomeroomClassForCurrentUser = function (className) {
    const u = this.getCurrentUserAccount();
    if (!u || u.role === 'admin') return true;
    const normTarget = normalizeClassToken(className);
    if (!normTarget) return false;
    return this.getHomeroomOnlyClassesForAccount(u).some(c => normalizeClassToken(c) === normTarget);
  };

  // Kept true for all non-admin teachers so existing class-scoped filters remain enforced
  AppProto.isHomeroomTeacherUser = function () {
    const u = this.getCurrentUserAccount();
    return Boolean(u && u.role !== 'admin');
  };

  // Dynamically resolve classes assigned to a teacherId from teacher_homeroom module
  AppProto.getHomeroomClassesForTeacherId = function (teacherId) {
    const tid = String(teacherId || '').trim();
    if (!tid) return [];
    const hrMap = (this.teacherManagement && this.teacherManagement.homeroomAssignments) || {};
    const yearKey = this.activeYear || '2026-2027';
    const found = [];

    const collectFromYear = (byClass) => {
      if (!byClass || typeof byClass !== 'object') return;
      Object.entries(byClass).forEach(([clsName, rec]) => {
        if (!rec || typeof rec !== 'object') return;
        if (String(rec.teacherId || '').trim() === tid || String(rec.coTeacherId || '').trim() === tid) {
          if (clsName) found.push(String(clsName).trim());
        }
      });
    };

    if (hrMap[yearKey]) {
      collectFromYear(hrMap[yearKey]);
    }
    if (found.length === 0) {
      Object.values(hrMap).forEach(byClass => collectFromYear(byClass));
    }
    return [...new Set(found)].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  };

  // Returns null for Admin/Director (unrestricted), or union of homeroom + taught classes for teachers
  AppProto.getAllowedClassesForCurrentUser = function () {
    const u = this.getCurrentUserAccount();
    if (!u || u.role === 'admin') return null;
    const groups = Array.isArray(u.roleGroupNames) ? u.roleGroupNames : [];
    if (groups.some(g => /director/i.test(String(g || '')))) return null;

    const hrClasses = this.getHomeroomOnlyClassesForAccount(u);
    const teaching = this.getSubjectTeachingInfoForTeacherId(u.teacherId || u.username);
    const merged = new Set([...hrClasses, ...teaching.taughtClasses]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  };

  AppProto.canCurrentUserScoreSubjectInClass = function (className, subCode, periodKey) {
    const u = this.getCurrentUserAccount();
    if (!u || u.role === 'admin') return { editable: true, reason: '' };
    const normCls = normalizeClassToken(className);
    const teaching = this.getSubjectTeachingInfoForTeacherId(u.teacherId || u.username);
    const taughtSet = teaching.taughtSubjectsByClass[normCls];
    const reqCode = String(subCode || '').trim().toLowerCase();
    const candidates = SUB_TEACH_ALIASES[reqCode] || [reqCode];
    const isTaught = Boolean(taughtSet && candidates.some(c => taughtSet.has(c)));
    if (!isTaught) {
      return { editable: false, reason: 'សម្រាប់តែគ្រូបង្រៀនមុខវិជ្ជានេះប៉ុណ្ណោះ' };
    }
    if (window.SMSScoreLockSchedule && typeof window.SMSScoreLockSchedule.getSubjectLockStatus === 'function') {
      const lock = window.SMSScoreLockSchedule.getSubjectLockStatus(className, reqCode, periodKey, false);
      if (lock && lock.isLocked) {
        return { editable: false, reason: lock.reason || 'មុខវិជ្ជានេះត្រូវបានចាក់សោដោយ Admin' };
      }
    }
    return { editable: true, reason: '' };
  };

  AppProto.canCurrentUserScoreSecretGrade = function (gradeKey) {
    const u = this.getCurrentUserAccount();
    if (!u || u.role === 'admin') return true;
    const allowedGrades = this.getAllowedGradeKeysForCurrentUser();
    if (allowedGrades === null) return true;
    return allowedGrades.includes(String(gradeKey || '').trim());
  };

  AppProto.isClassAllowedForCurrentUser = function (className) {
    const allowed = this.getAllowedClassesForCurrentUser();
    if (allowed === null) return true;
    const normTarget = normalizeClassToken(className);
    if (!normTarget) return false;
    return allowed.some(c => normalizeClassToken(c) === normTarget);
  };

  AppProto.getGradeKeyForClassName = function (className) {
    const cls = String(className || '').trim();
    if (!cls) return 'grade_7';
    const normCls = normalizeClassToken(cls);

    // 1. Check configured classSections first
    for (const gk of ALL_GRADE_KEYS) {
      const list = this.getClassListForGradeKey ? this.getClassListForGradeKey(gk, true) : [];
      if (Array.isArray(list) && list.some(c => normalizeClassToken(c) === normCls)) {
        return gk;
      }
    }

    // 2. Check existing students in that class
    const sampleStu = (this.students || []).find(s => s && !s.isDeleted && normalizeClassToken(s.class || s.newClass) === normCls);
    if (sampleStu) {
      const matched = ALL_GRADE_KEYS.find(gk => this.studentMatchesGrade && this.studentMatchesGrade(sampleStu, gk));
      if (matched) return matched;
    }

    // 3. Fallback prefix parsing (7A -> grade_7, 11SS1 -> grade_11_soc, etc.)
    const numMatch = normCls.match(/^(\d{1,2})/);
    if (numMatch) {
      const num = numMatch[1];
      if (num === '7') return 'grade_7';
      if (num === '8') return 'grade_8';
      if (num === '9') return 'grade_9';
      if (num === '10') return 'grade_10';
      if (num === '11') {
        if (/SS|SOC|សង្គម|[DEFG]$/.test(normCls)) return 'grade_11_soc';
        return 'grade_11_sci';
      }
      if (num === '12') {
        if (/SS|SOC|សង្គម|[DEFG]$/.test(normCls)) return 'grade_12_soc';
        return 'grade_12_sci';
      }
    }
    return 'grade_7';
  };

  // Returns null for Admin (unrestricted), or array of allowed grade keys (e.g. ['grade_7'])
  AppProto.getAllowedGradeKeysForCurrentUser = function () {
    const allowedClasses = this.getAllowedClassesForCurrentUser();
    if (allowedClasses === null) return null;
    if (allowedClasses.length === 0) return [];
    const grades = allowedClasses.map(c => this.getGradeKeyForClassName(c)).filter(Boolean);
    return [...new Set(grades)];
  };

  AppProto.isSecretScoreEntryAllowedForCurrentUser = function () {
    const u = this.getCurrentUserAccount();
    if (!u || u.role === 'admin') return true;
    if (window.SMSScoreLockSchedule && typeof window.SMSScoreLockSchedule.isSecretScoreEntryEnabled === 'function') {
      return window.SMSScoreLockSchedule.isSecretScoreEntryEnabled();
    }
    return true;
  };

  AppProto.isPeriodAllowedForCurrentUser = function (periodKey) {
    const u = this.getCurrentUserAccount();
    const pk = String(periodKey || '');
    if (pk === 'user_accounts') return this.isPrimaryAdminUser();
    if (!u || u.role === 'admin') return true;
    if (pk === 'exam_score_entry' && !this.isSecretScoreEntryAllowedForCurrentUser()) return false;
    if (pk === 'report_homeroom' && !this.hasHomeroomAssignment()) return false;
    return HOMEROOM_ALLOWED_PERIODS.has(pk);
  };

  AppProto.getAllAvailableClassesAcrossSchool = function () {
    const out = new Set();
    ALL_GRADE_KEYS.forEach(gk => {
      if (typeof this.getClassListForGradeKey === 'function') {
        (this.getClassListForGradeKey(gk, true) || []).forEach(c => {
          const clean = String(c || '').trim();
          if (clean && !clean.startsWith('ថ្នាក់ទី')) out.add(clean);
        });
      }
    });
    (this.students || []).forEach(s => {
      if (!s || s.isDeleted) return;
      const c = String(s.class || s.newClass || '').trim();
      if (c && !c.startsWith('ថ្នាក់ទី')) out.add(c);
    });
    const hrMap = (this.teacherManagement && this.teacherManagement.homeroomAssignments) || {};
    Object.values(hrMap).forEach(byClass => {
      if (!byClass || typeof byClass !== 'object') return;
      Object.keys(byClass).forEach(c => {
        const clean = String(c || '').trim();
        if (clean) out.add(clean);
      });
    });
    return Array.from(out).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  };

  // ========================================================================
  // 3. Login / Logout / Change Password Flow
  // ========================================================================

  AppProto.initAuthRBAC = function ({ earlyBoot = false } = {}) {
    if (!this.userAccounts || !Array.isArray(this.userAccounts) || this.userAccounts.length === 0) {
      let cached = null;
      try {
        const raw = localStorage.getItem(ACCOUNTS_FALLBACK_KEY);
        if (raw) cached = JSON.parse(raw);
      } catch (_) { }
      this.userAccounts = this.normalizeUserAccounts(cached);
    } else {
      this.userAccounts = this.normalizeUserAccounts(this.userAccounts);
    }

    this.bindAuthRBACEvents();
    if (earlyBoot) {
      // Show login form immediately before async data load; keep app locked until data load completes
      const user = this.getCurrentUserAccount();
      if (!user) {
        this.showLoginOverlay();
      } else {
        document.body.classList.add('sms-auth-locked');
      }
      return;
    }

    this.cacheUserAccountsLocally();

    // Support direct ?qr=<token> Auto-Login on Desktop as well
    try {
      const qrToken = String(new URLSearchParams(window.location.search || '').get('qr') || '').trim();
      if (qrToken) {
        const matched = (this.userAccounts || []).find(a => a && a.isActive !== false && a.qrToken && String(a.qrToken).trim() === qrToken);
        if (matched) {
          matched.role = this.getEffectiveRoleForAccount(matched);
          this._currentUser = matched;
          try {
            localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
              userId: matched.id,
              username: matched.username,
              role: matched.role,
              passwordHash: matched.passwordHash || '',
              loginAt: new Date().toISOString()
            }));
          } catch (_) { }
          if (window.history && window.history.replaceState) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
          if (typeof this.showToast === 'function') {
            this.showToast(`ចូលប្រព័ន្ធដោយ QR Code ជោគជ័យ! (${matched.displayName || matched.username})`, 'success');
          }
        }
      }
    } catch (_) { }

    this.syncAuthGateAndPermissions({ initialLoad: true });
  };

  AppProto.bindAuthRBACEvents = function () {
    if (this._authEventsBound) return;
    this._authEventsBound = true;

    // Login Form submit
    const loginForm = document.getElementById('smsLoginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleLoginSubmit();
      });
    }

    // Show/hide login password
    const toggleLoginPw = document.getElementById('btnToggleLoginPassword');
    if (toggleLoginPw) {
      toggleLoginPw.addEventListener('click', () => {
        const inp = document.getElementById('smsLoginPassword');
        if (!inp) return;
        const isPw = inp.type === 'password';
        inp.type = isPw ? 'text' : 'password';
        toggleLoginPw.innerHTML = isPw ? '<i class="ri-eye-off-line"></i>' : '<i class="ri-eye-line"></i>';
      });
    }

    // Header User Pill Dropdown
    const userPill = document.getElementById('headerUserPill');
    const userMenu = document.getElementById('headerUserDropdown');
    if (userPill && userMenu) {
      userPill.addEventListener('click', (e) => {
        e.stopPropagation();
        userMenu.classList.toggle('open');
      });
      document.addEventListener('click', (e) => {
        if (!userMenu.contains(e.target) && !userPill.contains(e.target)) {
          userMenu.classList.remove('open');
        }
      });
    }

    // Header trigger for User Accounts Management (Admin only -> switches cleanly to sidebar workspace panel)
    const openUserMgr = () => {
      if (userMenu) userMenu.classList.remove('open');
      this.openUserAccountsModal();
    };
    const btnMenuUsers = document.getElementById('btnMenuManageUsers');
    if (btnMenuUsers) btnMenuUsers.addEventListener('click', openUserMgr);

    // Header Change Password trigger
    const btnMenuChangePw = document.getElementById('btnMenuChangePassword');
    if (btnMenuChangePw) {
      btnMenuChangePw.addEventListener('click', () => {
        if (userMenu) userMenu.classList.remove('open');
        this.openChangePasswordModal();
      });
    }

    // Header Logout trigger
    const btnMenuLogout = document.getElementById('btnMenuLogout');
    if (btnMenuLogout) {
      btnMenuLogout.addEventListener('click', () => {
        if (userMenu) userMenu.classList.remove('open');
        this.logoutCurrentUser();
      });
    }

    // Role selector change inside Admin User Form
    const roleSel = document.getElementById('uaRoleSelect');
    if (roleSel) {
      roleSel.addEventListener('change', () => this.updateUserAccountFormRoleFields());
    }

    // Linked Teacher selector change -> auto-fill name & homeroom class!
    const teacherSel = document.getElementById('uaTeacherSelect');
    if (teacherSel) {
      teacherSel.addEventListener('change', () => this.onUserFormTeacherSelected());
    }

    // Reset form button
    const btnResetUaForm = document.getElementById('btnUaResetForm');
    if (btnResetUaForm) {
      btnResetUaForm.addEventListener('click', () => this.resetUserAccountForm());
    }

    // Save User Account Form
    const uaForm = document.getElementById('userAccountForm');
    if (uaForm) {
      uaForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveUserAccountFromForm();
      });
    }

    // Change Password Modal
    const cpModal = document.getElementById('changePasswordModal');
    const btnCloseCp = document.getElementById('btnCloseChangePasswordModal');
    const btnCancelCp = document.getElementById('btnCancelChangePassword');
    const btnForceCpLogout = document.getElementById('btnForceCpLogout');
    const cpForm = document.getElementById('changePasswordForm');
    const tryCloseCpModal = () => {
      if (this._forcePasswordChange) return;
      if (cpModal) cpModal.classList.remove('open');
    };
    if (btnCloseCp && cpModal) btnCloseCp.addEventListener('click', tryCloseCpModal);
    if (btnCancelCp && cpModal) btnCancelCp.addEventListener('click', tryCloseCpModal);
    if (btnForceCpLogout) {
      btnForceCpLogout.addEventListener('click', () => {
        this._forcePasswordChange = false;
        if (cpModal) {
          cpModal.classList.remove('open');
          cpModal.classList.remove('force-change-mode');
        }
        this.logoutCurrentUser();
      });
    }
    if (cpModal) {
      cpModal.addEventListener('click', (e) => {
        if (e.target === cpModal) tryCloseCpModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this._forcePasswordChange && cpModal && cpModal.classList.contains('open')) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    if (cpForm) {
      cpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleChangeOwnPassword();
      });
    }
  };

  AppProto.handleLoginSubmit = async function () {
    const userEl = document.getElementById('smsLoginUsername');
    const passEl = document.getElementById('smsLoginPassword');
    const errEl = document.getElementById('smsLoginError');
    const submitBtn = document.querySelector('#smsLoginForm .sms-login-submit');

    const username = String(userEl ? userEl.value : '').trim().toLowerCase();
    const password = String(passEl ? passEl.value : '');

    const showErr = (msg) => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
      }
    };

    // Brute-force login lockout protection (5 failed attempts -> 60s lock; 10+ -> 5 min lock)
    const LOCK_LS_KEY = 'sms_login_lockout_v1';
    const readLock = () => {
      try { return JSON.parse(localStorage.getItem(LOCK_LS_KEY) || '{}'); } catch (_) { return {}; }
    };
    const recordFailure = () => {
      const st = readLock();
      const fails = (Number(st.fails) || 0) + 1;
      let lockUntil = Number(st.lockUntil) || 0;
      if (fails >= 10) lockUntil = Date.now() + 5 * 60 * 1000;
      else if (fails >= 5) lockUntil = Date.now() + 60 * 1000;
      try { localStorage.setItem(LOCK_LS_KEY, JSON.stringify({ fails, lockUntil })); } catch (_) { }
      return { fails, lockUntil };
    };
    const clearLock = () => {
      try { localStorage.removeItem(LOCK_LS_KEY); } catch (_) { }
    };

    const lockState = readLock();
    if (lockState.lockUntil && Date.now() < lockState.lockUntil) {
      const waitSec = Math.ceil((lockState.lockUntil - Date.now()) / 1000);
      showErr(`🔒 ព្យាយាមចូលខុសច្រើនដងពេក! សូមរង់ចាំ ${waitSec} វិនាទីទៀត ដើម្បីការពារសុវត្ថិភាព។`);
      return;
    }

    if (!username || !password) {
      showErr('សូមបញ្ចូលឈ្មោះអ្នកប្រើប្រាស់ (Username) និងពាក្យសម្ងាត់!');
      return;
    }

    if (this._storageLoadPromise && !this._storageLoadDone) {
      if (submitBtn) submitBtn.disabled = true;
      try {
        await this._storageLoadPromise;
      } catch (_) { }
      if (submitBtn) submitBtn.disabled = false;
    }

    const accounts = this.normalizeUserAccounts(this.userAccounts);
    const inputDigits = username.replace(/\D/g, '');
    const teachersList = (this.teacherManagement && Array.isArray(this.teacherManagement.teachers)) ? this.teacherManagement.teachers : [];
    const matchesPhone = (phoneVal) => {
      if (!inputDigits || inputDigits.length < 7) return false;
      const p = String(phoneVal || '').replace(/\D/g, '');
      return Boolean(p && (p === inputDigits || (p.length >= 8 && inputDigits.length >= 8 && p.slice(-8) === inputDigits.slice(-8))));
    };

    let acc = accounts.find(u => {
      if (u.username === username) return true;
      if (String(u.teacherId || '').trim().toLowerCase() === username) return true;
      if (matchesPhone(u.phone)) return true;
      const linkedT = teachersList.find(t => String(t.id) === String(u.teacherId || u.username));
      return Boolean(linkedT && matchesPhone(linkedT.phone));
    });

    // Fallback to teacher_management roster by Teacher ID or Phone (default pass 123456 or phone digits)
    if (!acc && teachersList.length > 0) {
      const tObj = teachersList.find(t =>
        String(t.id || '').trim().toLowerCase() === username || matchesPhone(t.phone)
      );
      if (tObj) {
        const cleanPhone = String(tObj.phone || '').replace(/\D/g, '');
        const passClean = String(password || '').trim();
        const validFallbackPass = (passClean === '123456') || (cleanPhone && (passClean === cleanPhone || cleanPhone.endsWith(passClean)));
        if (validFallbackPass) {
          const tid = String(tObj.id).trim();
          const hrClasses = this.getHomeroomClassesForTeacherId(tid);
          const nowIso = new Date().toISOString();
          acc = {
            id: `usr_${tid}`,
            username: tid.toLowerCase(),
            passwordHash: hashUserPassword(tid.toLowerCase(), passClean),
            displayName: tObj.khmerName || tObj.fullName || tObj.name || tid,
            role: hrClasses.length > 0 ? 'homeroom_teacher' : 'subject_teacher',
            roleGroupNames: hrClasses.length > 0 ? ['Homeroom Teacher', 'Teacher'] : ['Teacher'],
            teacherId: tid,
            phone: String(tObj.phone || '').trim(),
            assignedClasses: hrClasses,
            isActive: true,
            isDefaultPassword: true,
            createdAt: nowIso,
            updatedAt: nowIso
          };
          this.userAccounts = this.normalizeUserAccounts([...accounts, acc]);
          this.cacheUserAccountsLocally();
          acc = this.userAccounts.find(u => u.username === tid.toLowerCase()) || acc;
        }
      }
    }

    if (!acc) {
      const f = recordFailure();
      const rem = Math.max(0, 5 - f.fails);
      showErr(rem > 0
        ? `មិនមានគណនីនេះក្នុងប្រព័ន្ធទេ! (នៅសល់ ${rem} ដងទៀត)`
        : '🔒 ព្យាយាមចូលខុសច្រើនដងពេក! គណនីត្រូវបានផ្អាក ៦០ វិនាទីដើម្បីការពារសុវត្ថិភាព។');
      return;
    }
    if (acc.isActive === false) {
      showErr('គណនីនេះត្រូវបានបិទដំណើរការដោយ Admin ហើយ។');
      return;
    }

    const expectedHash = hashUserPassword(acc.username, password);
    if (acc.passwordHash !== expectedHash) {
      const f = recordFailure();
      const rem = Math.max(0, 5 - f.fails);
      showErr(rem > 0
        ? `ពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ! (នៅសល់ ${rem} ដងទៀត)`
        : '🔒 ព្យាយាមចូលខុសច្រើនដងពេក! ត្រូវបានផ្អាក ៦០ វិនាទីដើម្បីការពារសុវត្ថិភាព។');
      return;
    }
    clearLock();

    // Resolve accurate role dynamically (Admin / Homeroom Teacher / Subject Teacher) — never block teachers without homeroom
    acc.role = this.getEffectiveRoleForAccount(acc);

    if (errEl) errEl.style.display = 'none';
    this._currentUser = acc;
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
        userId: acc.id,
        username: acc.username,
        role: acc.role,
        passwordHash: acc.passwordHash || '',
        loginAt: new Date().toISOString()
      }));
    } catch (_) { }

    if (passEl) passEl.value = '';
    this.syncAuthGateAndPermissions({ justLoggedIn: true });

    if (this.isAccountUsingDefaultPassword(acc)) {
      this.showToast('សូមប្ដូរពាក្យសម្ងាត់លំនាំដើមជាមុនសិន ដើម្បីសុវត្ថិភាពគណនី!', 'warning');
      return;
    }

    const roleMeta = ROLE_DEFS[acc.role] || ROLE_DEFS.subject_teacher;
    const hrClasses = this.getHomeroomOnlyClassesForAccount(acc);
    const allowed = this.getAllowedClassesForCurrentUser();
    const scopeTxt = acc.role === 'homeroom_teacher' && hrClasses.length > 0
      ? ` — ថ្នាក់ ${hrClasses.join(', ')}`
      : (acc.role === 'subject_teacher' && allowed && allowed.length > 0 ? ` — ${allowed.length} ថ្នាក់បង្រៀន` : '');
    this.showToast(`សូមស្វាគមន៍ ${acc.displayName} (${roleMeta.shortLabel}${scopeTxt})!`, 'success');
  };

  AppProto.logoutCurrentUser = function () {
    this._currentUser = null;
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (_) { }
    this.showLoginOverlay();
    this.showToast('បានចាកចេញពីគណនីជោគជ័យ!', 'info');
  };

  AppProto.showLoginOverlay = function () {
    const overlay = document.getElementById('smsLoginOverlay');
    if (!overlay) return;

    const hintBox = document.getElementById('smsLoginDefaultHint');
    if (hintBox) {
      hintBox.style.display = 'none';
    }

    const errEl = document.getElementById('smsLoginError');
    if (errEl) errEl.style.display = 'none';

    overlay.classList.add('open');
    document.body.classList.add('sms-auth-locked');
    const userEl = document.getElementById('smsLoginUsername');
    if (userEl) {
      setTimeout(() => userEl.focus(), 60);
    }
  };

  AppProto.hideLoginOverlay = function () {
    const overlay = document.getElementById('smsLoginOverlay');
    if (overlay) overlay.classList.remove('open');
    document.body.classList.remove('sms-auth-locked');
  };

  // ========================================================================
  // 4. Permission Enforcement (Sidebar, Header, Views, Reports, Modals)
  // ========================================================================

  AppProto.syncAuthGateAndPermissions = function ({ initialLoad = false, justLoggedIn = false } = {}) {
    const user = this.getCurrentUserAccount();
    if (!user) {
      this._forcePasswordChange = false;
      const cpModal = document.getElementById('changePasswordModal');
      if (cpModal) {
        cpModal.classList.remove('open');
        cpModal.classList.remove('force-change-mode');
      }
      this.showLoginOverlay();
      return;
    }

    if (this.isAccountUsingDefaultPassword(user)) {
      this.hideLoginOverlay();
      document.body.classList.add('sms-auth-locked');
      this.updateHeaderUserPillUI(user);
      this.openChangePasswordModal({ forced: true });
      return;
    }

    this._forcePasswordChange = false;
    this.hideLoginOverlay();
    this.updateHeaderUserPillUI(user);
    this.applySidebarPermissions(user);
    this.applyHeaderGradeAndClassLock(user);

    // Ensure non-admin teachers are strictly scoped to their allowed grades, classes, and periods
    if (user.role !== 'admin') {
      const allowedClasses = this.getAllowedClassesForCurrentUser() || [];
      const allowedGrades = this.getAllowedGradeKeysForCurrentUser() || [];
      const hasHr = this.hasHomeroomAssignment();

      const targetGrade = allowedGrades.includes(this.activeClass)
        ? this.activeClass
        : (allowedGrades[0] || this.activeClass || 'grade_7');
      const targetClass = allowedClasses.includes(this.sectionFilter)
        ? this.sectionFilter
        : (allowedClasses[0] || 'ALL');

      this.setActiveClass(targetGrade, true);
      this.sectionFilter = targetClass;
      this.populateClassSectionToolbarFilter();

      // Subject teachers land directly on active monthly score entry; homeroom teachers land on student_info
      const defaultLanding = hasHr ? 'student_info' : (this.activeScorePeriod || 'm12');
      if (!this.isPeriodAllowedForCurrentUser(this.currentPeriod) || justLoggedIn) {
        this.switchPeriod(defaultLanding);
      } else {
        this.renderNavigation();
        this.renderCurrentView();
        this.updateKPIOverview();
      }
    } else if (justLoggedIn) {
      // Admin just logged in -> unlock controls & re-render full options
      this.restoreAdminControls();
      this.populateClassSectionToolbarFilter();
      this.renderNavigation();
      this.renderCurrentView();
      this.updateKPIOverview();
    } else if (!initialLoad) {
      this.renderNavigation();
      this.renderCurrentView();
      this.updateKPIOverview();
    }
  };

  AppProto.updateHeaderUserPillUI = function (user) {
    const pill = document.getElementById('headerUserPill');
    const nameEl = document.getElementById('headerUserName');
    const roleEl = document.getElementById('headerUserRoleBadge');
    const menuManageBtn = document.getElementById('btnMenuManageUsers');
    const menuInfoEl = document.getElementById('headerUserMenuSummary');

    if (!pill || !user) return;
    pill.style.display = 'inline-flex';

    const roleMeta = ROLE_DEFS[user.role] || ROLE_DEFS.subject_teacher;
    const hrClasses = this.getHomeroomOnlyClassesForAccount(user);
    const allowedClasses = this.getAllowedClassesForCurrentUser();
    const classBadgeTxt = (user.role === 'homeroom_teacher' && hrClasses.length > 0)
      ? `ថ្នាក់ ${hrClasses.join(', ')}`
      : (user.role === 'subject_teacher' && allowedClasses && allowedClasses.length > 0
        ? `គ្រូបង្រៀន (${allowedClasses.length} ថ្នាក់)`
        : roleMeta.shortLabel);

    if (nameEl) nameEl.textContent = user.displayName || user.username;
    if (roleEl) {
      roleEl.textContent = classBadgeTxt;
      roleEl.style.background = roleMeta.badgeBg;
      roleEl.style.color = roleMeta.badgeColor;
      roleEl.style.borderColor = roleMeta.badgeBorder;
    }
    if (menuManageBtn) {
      menuManageBtn.style.display = this.isPrimaryAdminUser() ? 'flex' : 'none';
    }
    if (menuInfoEl) {
      const scopeDesc = user.role === 'admin'
        ? 'សិទ្ធិពេញលេញ (គ្រប់មុខងារ និងគ្រប់ថ្នាក់)'
        : (user.role === 'homeroom_teacher'
          ? `គ្រូបន្ទុកថ្នាក់ • បន្ទុកថ្នាក់ ${hrClasses.join(', ') || '—'}`
          : (allowedClasses && allowedClasses.length
            ? `គ្រូបង្រៀន • បង្រៀន ${allowedClasses.length} ថ្នាក់ (${allowedClasses.slice(0, 6).join(', ')}${allowedClasses.length > 6 ? '...' : ''})`
            : 'គ្រូបង្រៀន • មិនទាន់កំណត់ថ្នាក់បង្រៀន'));
      menuInfoEl.innerHTML = `
        <div style="font-weight:700; color:var(--text-primary); font-size:0.88rem;">${escHtml(user.displayName)}</div>
        <div style="font-size:0.76rem; color:var(--text-muted);">@${escHtml(user.username)} • ${escHtml(scopeDesc)}</div>
      `;
    }
  };

  AppProto.applySidebarPermissions = function (user) {
    const isAdmin = user && user.role === 'admin';
    const isPrimaryAdmin = this.isPrimaryAdminUser();
    const hasHr = isAdmin || this.hasHomeroomAssignment();
    document.body.classList.toggle('role-homeroom-teacher', !isAdmin);
    document.body.classList.toggle('role-subject-teacher', !isAdmin && !hasHr);
    document.body.classList.toggle('role-admin', isAdmin);

    const setDisplay = (el, show) => {
      if (!el) return;
      el.style.display = show ? '' : 'none';
    };

    // 1. All sidebar nav items with data-period
    const secretEntryAllowed = this.isSecretScoreEntryAllowedForCurrentUser();
    document.querySelectorAll('.app-sidebar .nav-item[data-period]').forEach(btn => {
      const p = btn.getAttribute('data-period');
      const allowed = p === 'user_accounts'
        ? isPrimaryAdmin
        : (p === 'exam_score_entry'
          ? (isAdmin || secretEntryAllowed)
          : (isAdmin || (HOMEROOM_ALLOWED_PERIODS.has(p) && (p !== 'report_homeroom' || hasHr))));
      const li = btn.closest('li');
      setDisplay(li || btn, allowed);
    });

    // 2. Teacher Management group -> Admin only
    const teacherGroup = document.getElementById('navTeacherGroup');
    if (teacherGroup) {
      setDisplay(teacherGroup.closest('.nav-section') || teacherGroup, isAdmin);
    }

    // 3. Curriculum Setting section -> Admin only
    const currBtn = document.getElementById('navCurriculumSettingBtn');
    if (currBtn) {
      setDisplay(currBtn.closest('.nav-section') || currBtn, isAdmin);
    }

    // 4. Exam Preparation section -> show Secret Score Entry for teachers ONLY when Admin has enabled it
    const examDateBtn = document.getElementById('navExamDateConfigBtn');
    const examPrepBtn = document.getElementById('navExamPrepBtn');
    const examScoreBtn = document.getElementById('navExamScoreEntryBtn');
    if (examDateBtn) setDisplay(examDateBtn.closest('li') || examDateBtn, isAdmin);
    if (examPrepBtn) setDisplay(examPrepBtn.closest('li') || examPrepBtn, isAdmin);
    if (examScoreBtn) {
      const showSecretItem = isAdmin || secretEntryAllowed;
      setDisplay(examScoreBtn.closest('li') || examScoreBtn, showSecretItem);
      setDisplay(examScoreBtn.closest('.nav-section'), isAdmin || showSecretItem);
    }
    const quickSecretToggle = document.getElementById('btnToggleSecretScoreEntryQuick');
    if (quickSecretToggle) {
      quickSecretToggle.style.display = isAdmin ? 'inline-flex' : 'none';
      if (window.SMSScoreLockSchedule && typeof window.SMSScoreLockSchedule.updateSecretScoreToggleUI === 'function') {
        window.SMSScoreLockSchedule.updateSecretScoreToggleUI();
      }
    }
    // If teacher is currently viewing exam_score_entry when Admin disabled it, redirect them immediately
    if (!isAdmin && !secretEntryAllowed && this.currentPeriod === 'exam_score_entry') {
      const fallbackPeriod = hasHr ? 'student_info' : (this.activeScorePeriod || 'm12');
      this.switchPeriod(fallbackPeriod);
      this.showToast('Admin បានបិទការបញ្ចូលពិន្ទុដោយអក្សរសម្ងាត់ជាបណ្ដោះអាសន្ន!', 'warning');
    }
    // Inside Exam Score Entry: restrict admin-only subtabs & student-info reveal checkboxes
    ['subtabAuditSecretBtn', 'subtabSubjectScoreBtn', 'subtabSemesterAvgBtn', 'btnLockUnlockSystem'].forEach(id => {
      setDisplay(document.getElementById(id), isAdmin);
    });
    ['chkShowStudentInfoSecret', 'chkShowStudentInfoVoiceSecret'].forEach(id => {
      const chk = document.getElementById(id);
      if (chk) {
        if (!isAdmin) chk.checked = false;
        setDisplay(chk.closest('label') || chk, isAdmin);
      }
    });

    // 5. Data & Backup section (ទិន្នន័យ & បម្រុងទុក) -> Primary Admin (admin) ONLY
    const syncMenuBtn = document.getElementById('btnToggleCloudSyncMenu');
    const dataBackupSection = syncMenuBtn ? syncMenuBtn.closest('.nav-section') : null;
    setDisplay(dataBackupSection, isPrimaryAdmin);

    // 6. System Settings section (ការកំណត់ប្រព័ន្ធ) -> Primary Admin (admin) ONLY
    const subjectSettingsBtn = document.getElementById('btnOpenSubjectSettings');
    if (subjectSettingsBtn) {
      setDisplay(subjectSettingsBtn.closest('.nav-section'), isPrimaryAdmin);
    }

    // 7. Admin User Management sidebar section -> Primary Admin (admin) ONLY
    const userAccountsSec = document.getElementById('navUserAccountsSection');
    setDisplay(userAccountsSec, isPrimaryAdmin);
    this.updateUserAccountsSidebarBadge();

    // 8. Sidebar footer cloud/SQLite config buttons -> Primary Admin (admin) ONLY
    const miniRow = document.querySelector('.sms-sidebar-mini-row');
    setDisplay(miniRow, isPrimaryAdmin);

    // 9. Global / Bulk toolbar buttons inside Student Info view
    const autoAssignBtn = document.getElementById('btnOpenAutoClassAssignModal');
    setDisplay(autoAssignBtn, isAdmin);
    const importStuBtn = document.getElementById('btnOpenImportStudentModal');
    setDisplay(importStuBtn, isAdmin);
    const addStuBtn = document.getElementById('btnOpenAddStudentModal');
    setDisplay(addStuBtn, isAdmin || hasHr);

    // 10. Top header Mobile App link & Cloud pill (keep Cloud pill non-clickable to DB modal for non-admin)
    const headerCloudPill = document.getElementById('headerSupabasePill');
    if (headerCloudPill) {
      headerCloudPill.style.pointerEvents = isAdmin ? '' : 'none';
    }
  };

  AppProto.restoreAdminControls = function () {
    const classSel = this.classSelect || document.getElementById('classSelect');
    if (classSel) {
      Array.from(classSel.options).forEach(opt => {
        opt.hidden = false;
        opt.disabled = false;
      });
      classSel.disabled = false;
      classSel.title = '';
    }
    const headerSec = this.headerSectionSelect || document.getElementById('headerSectionSelect');
    if (headerSec) {
      headerSec.disabled = false;
      headerSec.title = '';
    }
    if (this.classSectionFilterEl) {
      this.classSectionFilterEl.disabled = false;
      this.classSectionFilterEl.title = '';
    }
    const repGrade = document.getElementById('reportGradeSelect');
    if (repGrade) {
      Array.from(repGrade.options).forEach(opt => {
        opt.hidden = false;
        opt.disabled = false;
      });
      repGrade.disabled = false;
    }
    const repClass = document.getElementById('reportClassSelect');
    if (repClass) repClass.disabled = false;
    const repLevel = document.getElementById('reportSchoolLevelSelect');
    if (repLevel) repLevel.disabled = false;
    const repProg = document.getElementById('reportProgramSelect');
    if (repProg) repProg.disabled = false;
  };

  AppProto.applyHeaderGradeAndClassLock = function (user) {
    const isHomeroom = user && user.role === 'homeroom_teacher';
    if (!isHomeroom) {
      this.restoreAdminControls();
      return;
    }

    const allowedClasses = this.getAllowedClassesForCurrentUser() || [];
    const allowedGrades = this.getAllowedGradeKeysForCurrentUser() || [];
    const lockTitle = `សិទ្ធិគ្រូបន្ទុកថ្នាក់៖ ប្រើបានតែថ្នាក់ ${allowedClasses.join(', ')}`;

    const lockGradeSelect = (sel) => {
      if (!sel) return;
      Array.from(sel.options).forEach(opt => {
        const ok = allowedGrades.includes(opt.value);
        opt.hidden = !ok;
        opt.disabled = !ok;
      });
      if (allowedGrades.length > 0 && !allowedGrades.includes(sel.value)) {
        sel.value = allowedGrades[0];
      }
      sel.disabled = allowedGrades.length <= 1;
      sel.title = lockTitle;
    };

    lockGradeSelect(this.classSelect || document.getElementById('classSelect'));
    lockGradeSelect(this.voiceScoreGradeSelect || document.getElementById('voiceScoreGradeSelect'));
    lockGradeSelect(document.getElementById('reportGradeSelect'));

    // Also lock reportSchoolLevelSelect / reportProgramSelect / studyGrouping for homeroom teacher
    const repLevel = document.getElementById('reportSchoolLevelSelect');
    if (repLevel) {
      repLevel.value = 'ALL';
      repLevel.disabled = true;
    }
    const repProg = document.getElementById('reportProgramSelect');
    if (repProg) {
      repProg.value = 'ALL';
      repProg.disabled = true;
    }
    const studyGroupClassRadio = document.querySelector('input[name="studyGrouping"][value="class"]');
    const studyGroupGradeRadio = document.querySelector('input[name="studyGrouping"][value="grade"]');
    if (studyGroupClassRadio) studyGroupClassRadio.checked = true;
    if (studyGroupGradeRadio) {
      studyGroupGradeRadio.checked = false;
      studyGroupGradeRadio.disabled = true;
    }
  };

  // Enforce lock on report filters (called from renderReportsView & populateReportClassSelect)
  AppProto.enforceHomeroomReportFilters = function () {
    if (!this.isHomeroomTeacherUser()) {
      const studyGroupGradeRadio = document.querySelector('input[name="studyGrouping"][value="grade"]');
      if (studyGroupGradeRadio) studyGroupGradeRadio.disabled = false;
      return;
    }

    const allowedClasses = this.getAllowedClassesForCurrentUser() || [];
    const allowedGrades = this.getAllowedGradeKeysForCurrentUser() || [];
    const gradeSel = document.getElementById('reportGradeSelect');
    const classSel = document.getElementById('reportClassSelect');

    if (gradeSel) {
      Array.from(gradeSel.options).forEach(opt => {
        const ok = allowedGrades.includes(opt.value);
        opt.hidden = !ok;
        opt.disabled = !ok;
      });
      if (allowedGrades.length > 0 && !allowedGrades.includes(gradeSel.value)) {
        gradeSel.value = allowedGrades[0];
      }
      gradeSel.disabled = allowedGrades.length <= 1;
    }

    if (classSel) {
      const selectedGrade = gradeSel ? gradeSel.value : (allowedGrades[0] || '');
      const matchingAllowed = allowedClasses.filter(c => this.getGradeKeyForClassName(c) === selectedGrade);
      const finalClasses = matchingAllowed.length > 0 ? matchingAllowed : allowedClasses;
      const prev = classSel.value;
      const allowAll = Boolean(
        finalClasses.length > 1 &&
        this.reportState &&
        this.reportState.itemKey === 'class_teaching_plan'
      );
      classSel.innerHTML = (allowAll ? '<option value="ALL">ទាំងអស់</option>' : '') +
        finalClasses.map(c => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join('');
      classSel.value = (allowAll && prev === 'ALL')
        ? 'ALL'
        : (finalClasses.includes(prev) ? prev : (finalClasses[0] || ''));
      classSel.disabled = finalClasses.length <= 1;
    }

    const repLevel = document.getElementById('reportSchoolLevelSelect');
    if (repLevel) { repLevel.value = 'ALL'; repLevel.disabled = true; }
    const repProg = document.getElementById('reportProgramSelect');
    if (repProg) { repProg.value = 'ALL'; repProg.disabled = true; }

    const studyGroupClassRadio = document.querySelector('input[name="studyGrouping"][value="class"]');
    const studyGroupGradeRadio = document.querySelector('input[name="studyGrouping"][value="grade"]');
    if (studyGroupClassRadio) studyGroupClassRadio.checked = true;
    if (studyGroupGradeRadio) {
      studyGroupGradeRadio.checked = false;
      studyGroupGradeRadio.disabled = true;
    }
  };

  // ========================================================================
  // 5. Admin User & Role Management Modal UI
  // ========================================================================

  AppProto.updateUserAccountsSidebarBadge = function () {
    const accounts = this.normalizeUserAccounts(this.userAccounts);
    const sideBadge = document.getElementById('sidebarUserCount');
    if (sideBadge) sideBadge.textContent = String(accounts.length);
  };

  AppProto.renderUserAccountsView = function () {
    if (!this.isPrimaryAdminUser()) {
      this.showToast('មានតែគណនី Admin (admin) តែមួយគត់ដែលអាចគ្រប់គ្រងគណនីអ្នកប្រើប្រាស់បាន!', 'error');
      this.switchPeriod('student_info');
      return;
    }
    this.populateUserAccountFormSelectors();
    if (!String((document.getElementById('uaEditId') || {}).value || '').trim()) {
      this.resetUserAccountForm();
    }
    this.renderUserAccountsTable();
    this.updateUserAccountsSidebarBadge();
  };

  AppProto.openUserAccountsModal = function () {
    if (!this.isPrimaryAdminUser()) {
      this.showToast('មានតែគណនី Admin (admin) តែមួយគត់ដែលអាចគ្រប់គ្រងគណនីអ្នកប្រើប្រាស់បាន!', 'error');
      return;
    }
    this.switchPeriod('user_accounts');
  };

  AppProto.populateUserAccountFormSelectors = function () {
    // 1. Teachers dropdown from Teacher Management module
    const teacherSel = document.getElementById('uaTeacherSelect');
    if (teacherSel) {
      const teachers = (this.teacherManagement && Array.isArray(this.teacherManagement.teachers))
        ? this.teacherManagement.teachers
        : [];
      const sorted = [...teachers].sort((a, b) => String(a.khmerName || '').localeCompare(String(b.khmerName || ''), 'km'));
      teacherSel.innerHTML = '<option value="">-- មិនភ្ជាប់ / វាយឈ្មោះដោយដៃ --</option>' +
        sorted.map(t => {
          const hrs = this.getHomeroomClassesForTeacherId(t.id);
          const hrHint = hrs.length ? ` (បន្ទុកថ្នាក់ ${hrs.join(', ')})` : '';
          return `<option value="${escHtml(t.id)}">${escHtml(t.khmerName || t.latinName || t.id)}${escHtml(hrHint)}</option>`;
        }).join('');
    }

    // 2. Class checkboxes / chips grid
    const classGrid = document.getElementById('uaAssignedClassesGrid');
    if (classGrid) {
      const allClasses = this.getAllAvailableClassesAcrossSchool();
      if (allClasses.length === 0) {
        classGrid.innerHTML = '<span style="font-size:0.8rem; color:#64748b;">មិនទាន់មានថ្នាក់រៀននៅឡើយទេ</span>';
      } else {
        classGrid.innerHTML = allClasses.map(cls => `
          <label class="ua-class-chip">
            <input type="checkbox" name="uaClassOption" value="${escHtml(cls)}">
            <span>${escHtml(cls)}</span>
          </label>
        `).join('');
      }
    }
  };

  AppProto.updateUserAccountFormRoleFields = function () {
    const roleSel = document.getElementById('uaRoleSelect');
    const hrBlock = document.getElementById('uaHomeroomScopeBlock');
    if (!roleSel || !hrBlock) return;
    hrBlock.style.display = roleSel.value === 'homeroom_teacher' ? 'block' : 'none';
  };

  AppProto.onUserFormTeacherSelected = function () {
    const teacherSel = document.getElementById('uaTeacherSelect');
    const nameEl = document.getElementById('uaDisplayNameInput');
    if (!teacherSel) return;
    const tid = teacherSel.value;
    if (!tid) return;

    const teachers = (this.teacherManagement && Array.isArray(this.teacherManagement.teachers))
      ? this.teacherManagement.teachers
      : [];
    const t = teachers.find(x => String(x.id) === String(tid));
    if (t && nameEl) {
      nameEl.value = t.khmerName || t.latinName || '';
    }

    // Auto-check classes already assigned to this teacher in ការចាត់តាំងគ្រូបន្ទុកថ្នាក់
    const hrClasses = this.getHomeroomClassesForTeacherId(tid);
    if (hrClasses.length > 0) {
      document.querySelectorAll('input[name="uaClassOption"]').forEach(chk => {
        chk.checked = hrClasses.some(c => normalizeClassToken(c) === normalizeClassToken(chk.value));
      });
    }
  };

  AppProto.resetUserAccountForm = function () {
    const editIdEl = document.getElementById('uaEditId');
    const userEl = document.getElementById('uaUsernameInput');
    const passEl = document.getElementById('uaPasswordInput');
    const nameEl = document.getElementById('uaDisplayNameInput');
    const roleEl = document.getElementById('uaRoleSelect');
    const teacherEl = document.getElementById('uaTeacherSelect');
    const activeChk = document.getElementById('uaIsActiveChk');
    const formTitle = document.getElementById('uaFormTitle');
    const submitBtn = document.getElementById('btnUaSaveAccount');

    if (editIdEl) editIdEl.value = '';
    if (userEl) { userEl.value = ''; userEl.disabled = false; }
    if (passEl) { passEl.value = ''; passEl.disabled = false; passEl.placeholder = 'បញ្ចូលពាក្យសម្ងាត់ (យ៉ាងតិច ៤ តួអក្សរ)'; }
    if (nameEl) nameEl.value = '';
    if (roleEl) roleEl.value = 'homeroom_teacher';
    if (teacherEl) teacherEl.value = '';
    if (activeChk) activeChk.checked = true;
    document.querySelectorAll('input[name="uaClassOption"]').forEach(chk => { chk.checked = false; });

    if (formTitle) formTitle.innerHTML = '<i class="ri-user-add-line"></i> បង្កើតគណនីអ្នកប្រើប្រាស់ថ្មី';
    if (submitBtn) submitBtn.innerHTML = '<i class="ri-save-line"></i> រក្សាទុកគណនី';
    this.updateUserAccountFormRoleFields();
  };

  AppProto.editUserAccountInForm = function (accountId) {
    const acc = (this.userAccounts || []).find(u => u.id === accountId);
    if (!acc) return;

    this.populateUserAccountFormSelectors();
    const editIdEl = document.getElementById('uaEditId');
    const userEl = document.getElementById('uaUsernameInput');
    const passEl = document.getElementById('uaPasswordInput');
    const nameEl = document.getElementById('uaDisplayNameInput');
    const roleEl = document.getElementById('uaRoleSelect');
    const teacherEl = document.getElementById('uaTeacherSelect');
    const activeChk = document.getElementById('uaIsActiveChk');
    const formTitle = document.getElementById('uaFormTitle');
    const submitBtn = document.getElementById('btnUaSaveAccount');

    const canReset = this.isPrimaryAdminUser();
    if (editIdEl) editIdEl.value = acc.id;
    if (userEl) { userEl.value = acc.username; userEl.disabled = true; }
    if (passEl) {
      passEl.value = '';
      passEl.disabled = !canReset;
      passEl.placeholder = canReset
        ? 'ទុកទទេ ប្រសិនបើមិនប្តូរពាក្យសម្ងាត់'
        : 'មានតែគណនី Admin (admin) តែមួយគត់ដែលមានសិទ្ធិ Reset ពាក្យសម្ងាត់';
    }
    if (nameEl) nameEl.value = acc.displayName || '';
    if (roleEl) roleEl.value = acc.role || 'homeroom_teacher';
    if (teacherEl) teacherEl.value = acc.teacherId || '';
    if (activeChk) activeChk.checked = acc.isActive !== false;

    const assigned = Array.isArray(acc.assignedClasses) ? acc.assignedClasses : [];
    document.querySelectorAll('input[name="uaClassOption"]').forEach(chk => {
      chk.checked = assigned.some(c => normalizeClassToken(c) === normalizeClassToken(chk.value));
    });

    if (formTitle) formTitle.innerHTML = `<i class="ri-edit-line"></i> កែប្រែគណនី «${escHtml(acc.username)}»`;
    if (submitBtn) submitBtn.innerHTML = '<i class="ri-check-line"></i> ធ្វើបច្ចុប្បន្នភាពគណនី';
    this.updateUserAccountFormRoleFields();
  };

  AppProto.saveUserAccountFromForm = function () {
    if (!this.isAdminUser()) return;

    const editId = String((document.getElementById('uaEditId') || {}).value || '').trim();
    const username = String((document.getElementById('uaUsernameInput') || {}).value || '').trim().toLowerCase();
    const rawPass = String((document.getElementById('uaPasswordInput') || {}).value || '');
    const displayName = String((document.getElementById('uaDisplayNameInput') || {}).value || '').trim();
    const role = String((document.getElementById('uaRoleSelect') || {}).value || 'homeroom_teacher');
    const teacherId = String((document.getElementById('uaTeacherSelect') || {}).value || '').trim();
    const isActive = Boolean((document.getElementById('uaIsActiveChk') || {}).checked);
    const assignedClasses = Array.from(document.querySelectorAll('input[name="uaClassOption"]:checked'))
      .map(chk => String(chk.value || '').trim())
      .filter(Boolean);

    if (!username || !/^[a-z0-9._-]{3,32}$/.test(username)) {
      this.showToast('Username ត្រូវមាន ៣-៣២ តួអក្សរ (អក្សរឡាតាំង លេខ . _ - ដោយគ្មានដកឃ្លា)!', 'error');
      return;
    }
    if (!displayName) {
      this.showToast('សូមបញ្ចូលឈ្មោះបង្ហាញ (ឧ. គ្រូ សុក្រ)!', 'error');
      return;
    }
    if (!editId && rawPass.length < 4) {
      this.showToast('សូមបញ្ចូលពាក្យសម្ងាត់យ៉ាងតិច ៤ តួអក្សរ!', 'error');
      return;
    }
    if (editId && rawPass.length > 0 && rawPass.length < 4) {
      this.showToast('ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៤ តួអក្សរ!', 'error');
      return;
    }

    let finalClasses = role === 'admin' ? [] : assignedClasses;
    if (role === 'homeroom_teacher' && finalClasses.length === 0 && teacherId) {
      finalClasses = this.getHomeroomClassesForTeacherId(teacherId);
    }
    if (role === 'homeroom_teacher' && finalClasses.length === 0) {
      this.showToast('សូមជ្រើសរើសយ៉ាងតិច ១ ថ្នាក់ សម្រាប់គ្រូបន្ទុកថ្នាក់ (ឧ. 7A)!', 'error');
      return;
    }

    const accounts = this.normalizeUserAccounts(this.userAccounts);
    const now = new Date().toISOString();

    if (editId) {
      const idx = accounts.findIndex(u => u.id === editId);
      if (idx === -1) return;
      const target = accounts[idx];

      // Prevent disabling or demoting the last active admin
      const otherActiveAdmins = accounts.filter(u => u.id !== target.id && u.role === 'admin' && u.isActive !== false);
      if (target.role === 'admin' && (role !== 'admin' || !isActive) && otherActiveAdmins.length === 0) {
        this.showToast('មិនអាចដកសិទ្ធិ ឬបិទគណនី Admin ចុងក្រោយបានទេ!', 'error');
        return;
      }

      if (rawPass.length > 0 && !this.isPrimaryAdminUser()) {
        this.showToast('មានតែគណនី Admin (admin) តែមួយគត់ដែលមានសិទ្ធិ Reset ឬប្ដូរពាក្យសម្ងាត់អ្នកប្រើប្រាស់ផ្សេង!', 'error');
        return;
      }

      target.displayName = displayName;
      target.role = role;
      target.teacherId = role === 'homeroom_teacher' ? teacherId : '';
      target.assignedClasses = finalClasses;
      target.isActive = isActive;
      target.updatedAt = now;
      if (rawPass.length >= 4) {
        target.passwordHash = hashUserPassword(target.username, rawPass);
        target.isDefaultPassword = (rawPass === DEFAULT_TEACHER_PASS) || (target.username === DEFAULT_ADMIN_USERNAME && rawPass === DEFAULT_ADMIN_PASS);
      }
      this.showToast(`បានធ្វើបច្ចុប្បន្នភាពគណនី «${target.displayName}» ជោគជ័យ!`, 'success');
    } else {
      if (accounts.some(u => u.username === username)) {
        this.showToast(`Username «${username}» មានរួចហើយ! សូមប្រើឈ្មោះផ្សេង។`, 'error');
        return;
      }
      accounts.push({
        id: 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        username,
        passwordHash: hashUserPassword(username, rawPass),
        displayName,
        role,
        teacherId: role === 'homeroom_teacher' ? teacherId : '',
        assignedClasses: finalClasses,
        isActive,
        isDefaultPassword: (rawPass === DEFAULT_TEACHER_PASS) || (username === DEFAULT_ADMIN_USERNAME && rawPass === DEFAULT_ADMIN_PASS),
        createdAt: now,
        updatedAt: now
      });
      this.showToast(`បានបង្កើតគណនី «${displayName}» (${role === 'admin' ? 'Admin' : 'ថ្នាក់ ' + finalClasses.join(', ')}) ជោគជ័យ!`, 'success');
    }

    this.userAccounts = this.normalizeUserAccounts(accounts);
    this.cacheUserAccountsLocally();
    this.saveState(true);
    this.renderUserAccountsTable();
    this.resetUserAccountForm();

    // Update header badge if Admin edited their own display name
    const cur = this.getCurrentUserAccount();
    if (cur) this.updateHeaderUserPillUI(cur);
  };

  AppProto.deleteUserAccountById = function (accountId) {
    if (!this.isAdminUser()) return;
    const accounts = this.normalizeUserAccounts(this.userAccounts);
    const target = accounts.find(u => u.id === accountId);
    if (!target) return;

    const cur = this.getCurrentUserAccount();
    if (cur && cur.id === target.id) {
      this.showToast('មិនអាចលុបគណនីដែលកំពុង Login ផ្ទាល់បានទេ!', 'error');
      return;
    }
    const otherActiveAdmins = accounts.filter(u => u.id !== target.id && u.role === 'admin' && u.isActive !== false);
    if (target.role === 'admin' && otherActiveAdmins.length === 0) {
      this.showToast('មិនអាចលុបគណនី Admin ចុងក្រោយបានទេ!', 'error');
      return;
    }
    if (!confirm(`តើអ្នកពិតជាចង់លុបគណនី «${target.displayName} (@${target.username})» មែនទេ?`)) {
      return;
    }

    this.userAccounts = this.normalizeUserAccounts(accounts.filter(u => u.id !== accountId));
    this.cacheUserAccountsLocally();
    this.saveState(true);
    this.renderUserAccountsTable();
    this.showToast(`បានលុបគណនី «${target.username}» រួចរាល់!`, 'info');
  };

  AppProto.renderUserAccountsTable = function () {
    const tbody = document.getElementById('userAccountsTableBody');
    const countBadge = document.getElementById('uaTotalCountBadge');
    if (!tbody) return;

    const accounts = this.normalizeUserAccounts(this.userAccounts);
    const cur = this.getCurrentUserAccount();
    if (countBadge) countBadge.textContent = `${accounts.length} គណនី`;
    this.updateUserAccountsSidebarBadge();

    tbody.innerHTML = accounts.map(acc => {
      const roleMeta = ROLE_DEFS[acc.role] || ROLE_DEFS.homeroom_teacher;
      const isMe = cur && cur.id === acc.id;
      const resolvedClasses = acc.role === 'admin'
        ? []
        : ((acc.assignedClasses && acc.assignedClasses.length > 0)
          ? acc.assignedClasses
          : (acc.teacherId ? this.getHomeroomClassesForTeacherId(acc.teacherId) : []));

      const scopeHtml = acc.role === 'admin'
        ? '<span style="font-size:0.78rem; color:#4f46e5; font-weight:600;">គ្រប់ថ្នាក់ &amp; គ្រប់មុខងារ</span>'
        : (resolvedClasses.length > 0
          ? resolvedClasses.map(c => `<span class="ua-scope-pill">${escHtml(c)}</span>`).join(' ')
          : '<span style="font-size:0.78rem; color:#dc2626;">មិនទាន់កំណត់ថ្នាក់</span>');

      const statusHtml = acc.isActive !== false
        ? '<span style="color:#15803d; font-weight:700; font-size:0.78rem;">● សកម្ម</span>'
        : '<span style="color:#dc2626; font-weight:700; font-size:0.78rem;">● បិទ</span>';

      return `
        <tr>
          <td>
            <div style="font-weight:700; color:#0f172a;">${escHtml(acc.displayName)}${isMe ? ' <span style="font-size:0.7rem; background:#dbeafe; color:#1d4ed8; padding:1px 6px; border-radius:999px;">ខ្ញុំ</span>' : ''}</div>
            <div style="font-size:0.76rem; color:#64748b;">@${escHtml(acc.username)}</div>
          </td>
          <td>
            <span style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; border-radius:999px; font-size:0.76rem; font-weight:700; background:${roleMeta.badgeBg}; color:${roleMeta.badgeColor}; border:1px solid ${roleMeta.badgeBorder};">
              <i class="${roleMeta.icon}"></i> ${escHtml(roleMeta.shortLabel)}
            </span>
          </td>
          <td>${scopeHtml}</td>
          <td>${statusHtml}</td>
          <td style="text-align:right; white-space:nowrap;">
            <button type="button" class="btn btn-outline btn-sm ua-edit-btn" data-id="${escHtml(acc.id)}" style="padding:3px 8px; font-size:0.76rem;" title="កែប្រែ">
              <i class="ri-edit-line"></i> កែ
            </button>
            ${!isMe ? `<button type="button" class="btn btn-outline btn-sm ua-del-btn" data-id="${escHtml(acc.id)}" style="padding:3px 8px; font-size:0.76rem; color:#dc2626; border-color:#fecaca;" title="លុប">
              <i class="ri-delete-bin-line"></i>
            </button>` : ''}
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.ua-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => this.editUserAccountInForm(btn.getAttribute('data-id')));
    });
    tbody.querySelectorAll('.ua-del-btn').forEach(btn => {
      btn.addEventListener('click', () => this.deleteUserAccountById(btn.getAttribute('data-id')));
    });
  };

  AppProto.openChangePasswordModal = function ({ forced = false } = {}) {
    const cur = this.getCurrentUserAccount();
    if (!cur) return;
    const modal = document.getElementById('changePasswordModal');
    if (!modal) return;
    this._forcePasswordChange = Boolean(forced);
    const curEl = document.getElementById('cpCurrentPassword');
    const newEl = document.getElementById('cpNewPassword');
    const confEl = document.getElementById('cpConfirmPassword');
    const noticeEl = document.getElementById('cpForceNotice');
    const errEl = document.getElementById('cpInlineError');
    const btnClose = document.getElementById('btnCloseChangePasswordModal');
    const btnCancel = document.getElementById('btnCancelChangePassword');
    const btnLogout = document.getElementById('btnForceCpLogout');
    const titleEl = document.getElementById('cpModalTitle');

    if (curEl) curEl.value = '';
    if (newEl) newEl.value = '';
    if (confEl) confEl.value = '';
    if (errEl) { errEl.textContent = ''; errEl.style.display = 'none'; }
    if (noticeEl) noticeEl.style.display = forced ? 'flex' : 'none';
    if (btnClose) btnClose.style.display = forced ? 'none' : '';
    if (btnCancel) btnCancel.style.display = forced ? 'none' : '';
    if (btnLogout) btnLogout.style.display = forced ? 'inline-flex' : 'none';
    if (titleEl) {
      titleEl.innerHTML = forced
        ? '<i class="ri-shield-keyhole-line" style="color:#d97706;"></i> តម្រូវឲ្យប្ដូរពាក្យសម្ងាត់ថ្មី'
        : '<i class="ri-key-2-line" style="color:#4f46e5;"></i> ប្តូរពាក្យសម្ងាត់ផ្ទាល់ខ្លួន';
    }
    modal.classList.toggle('force-change-mode', Boolean(forced));
    modal.classList.add('open');
    if (curEl) setTimeout(() => curEl.focus(), 60);
  };

  AppProto.handleChangeOwnPassword = function () {
    const cur = this.getCurrentUserAccount();
    if (!cur) return;
    const curPw = String((document.getElementById('cpCurrentPassword') || {}).value || '');
    const newPw = String((document.getElementById('cpNewPassword') || {}).value || '');
    const confPw = String((document.getElementById('cpConfirmPassword') || {}).value || '');
    const errEl = document.getElementById('cpInlineError');

    const showCpErr = (msg) => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
      }
      this.showToast(msg, 'error');
    };

    if (hashUserPassword(cur.username, curPw) !== cur.passwordHash) {
      showCpErr('ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវទេ!');
      return;
    }
    if (newPw.length < 6) {
      showCpErr('ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ!');
      return;
    }
    if (newPw === curPw) {
      showCpErr('ពាក្យសម្ងាត់ថ្មីត្រូវតែខុសពីពាក្យសម្ងាត់បច្ចុប្បន្ន!');
      return;
    }
    if (isWeakOrDefaultPassword(newPw, cur)) {
      showCpErr('ហាមប្រើពាក្យសម្ងាត់លំនាំដើម (123456, admin123) ឬឈ្មោះគណនី/លេខទូរស័ព្ទ! សូមជ្រើសរើសពាក្យសម្ងាត់ផ្សេង។');
      return;
    }
    if (newPw !== confPw) {
      showCpErr('ការបញ្ជាក់ពាក្យសម្ងាត់ថ្មីមិនត្រូវគ្នាទេ!');
      return;
    }

    if (errEl) { errEl.textContent = ''; errEl.style.display = 'none'; }

    const accounts = this.normalizeUserAccounts(this.userAccounts);
    const target = accounts.find(u => u.id === cur.id);
    if (!target) return;
    target.passwordHash = hashUserPassword(target.username, newPw);
    target.isDefaultPassword = false;
    target.updatedAt = new Date().toISOString();

    this.userAccounts = accounts;
    this._currentUser = target;
    // Update current device's session passwordHash so THIS computer stays logged in while other devices get forced out
    try {
      const rawS = localStorage.getItem(SESSION_STORAGE_KEY);
      const curS = rawS ? JSON.parse(rawS) : {};
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
        ...curS,
        userId: target.id,
        username: target.username,
        role: target.role,
        passwordHash: target.passwordHash,
        loginAt: new Date().toISOString()
      }));
    } catch (_) { }
    this.cacheUserAccountsLocally();
    this.saveState(true);
    this.syncUserAccountsToCloud();

    const wasForced = Boolean(this._forcePasswordChange);
    this._forcePasswordChange = false;
    const modal = document.getElementById('changePasswordModal');
    if (modal) {
      modal.classList.remove('open');
      modal.classList.remove('force-change-mode');
    }
    this.showToast('បានប្តូរពាក្យសម្ងាត់ថ្មីជោគជ័យ!', 'success');
    if (wasForced) {
      this.syncAuthGateAndPermissions({ justLoggedIn: true });
    }
  };

})(ScoreManagementApp.prototype);
