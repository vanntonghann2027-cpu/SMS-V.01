/* ==========================================================================
   SMS Cambodia - SIS-Style Account & Role Group Management Module
   Replaces the legacy user accounts UI inside #userAccountsPanel with:
   1. គណនីគ្រូ (Search/Filter, Export, Create/Auto-Generate, Reset Password, Delete)
   2. ការកំណត់តួនាទីលើក្រុមគណនីគ្រូ (Role Groups + Collapsible Permission Tree)
   Fully compatible with js/auth_rbac.js & Supabase sync!
   ========================================================================== */
(function () {
  'use strict';

  const ROLE_GROUPS_KEY = 'sms_sis_role_groups_v1';
  const QR_BASE_URL_KEY = 'sms_qr_base_url_v1';
  const DEFAULT_QR_BASE_URL = 'https://vanntonghann2027-cpu.github.io/SMS-V.01';

  const PERMISSION_TREE = [
    {
      id: 'teaching_eval',
      label: 'ការបង្រៀន និងការវាយតម្លៃ',
      children: [
        { id: 'teach_schedule', label: 'កាលវិភាគបង្រៀន' },
        { id: 'class_schedule', label: 'កាលវិភាគថ្នាក់រៀន' },
        { id: 'class_attendance', label: 'បញ្ចូលវត្តមាន' },
        { id: 'class_tracking', label: 'កំណត់ត្រាតាមដានថ្នាក់' },
        { id: 'score_entry', label: 'ការដាក់ពិន្ទុ' },
        { id: 'behavior_entry', label: 'ការបញ្ចូលឥរិយាបថ' },
        { id: 'score_review_req', label: 'សំណើរពិនិត្យពិន្ទុ' }
      ]
    },
    {
      id: 'exam_mgmt',
      label: 'ការប្រឡង',
      children: [
        { id: 'exam_secret_score', label: 'បញ្ចូលពិន្ទុតាមអក្សរសម្ងាត់' },
        { id: 'exam_lock_schedule', label: 'កំណត់រចនាសម្ព័ន្ធចាក់សោពិន្ទុ' }
      ]
    },
    {
      id: 'reports_stats',
      label: 'របាយការណ៍ និងស្ថិតិ',
      children: [
        { id: 'report_student_list', label: 'របាយការណ៍ សិស្ស — បញ្ជីសិស្ស' },
        { id: 'report_student_age', label: 'របាយការណ៍ សិស្ស — ស្ថិតិអាយុរបស់សិស្ស' },
        { id: 'report_study', label: 'របាយការណ៍ ការសិក្សា' },
        { id: 'report_homeroom', label: 'របាយការណ៍ គ្រូបន្ទុកថ្នាក់' }
      ]
    },
    {
      id: 'system_admin',
      label: 'ការគ្រប់គ្រងប្រព័ន្ធ',
      children: [
        { id: 'manage_accounts', label: 'គ្រប់គ្រងគណនី និងសិទ្ធិ' },
        { id: 'manage_curriculum', label: 'គ្រប់គ្រងមុខវិជ្ជា និងមេគុណ' },
        { id: 'manage_classes', label: 'គ្រប់គ្រងថ្នាក់រៀន' }
      ]
    }
  ];

  const ALL_PERM_IDS = PERMISSION_TREE.flatMap(g => g.children.map(c => c.id));

  const DEFAULT_ROLE_GROUPS = [
    {
      id: 'rg_homeroom',
      name: 'Homeroom Teacher',
      description: 'Homeroom Teacher',
      baseRole: 'homeroom_teacher',
      permissions: ['teach_schedule', 'class_schedule', 'class_attendance', 'score_entry', 'behavior_entry', 'report_student_list', 'report_student_age', 'report_homeroom']
    },
    {
      id: 'rg_teacher',
      name: 'Teacher',
      description: 'Teacher',
      baseRole: 'homeroom_teacher',
      permissions: ['teach_schedule', 'score_entry', 'exam_secret_score']
    },
    {
      id: 'rg_right_mgr',
      name: 'Right Manager',
      description: 'All Control System',
      baseRole: 'admin',
      permissions: [...ALL_PERM_IDS]
    },
    {
      id: 'rg_admin',
      name: 'Admin',
      description: 'Control all System',
      baseRole: 'admin',
      permissions: [...ALL_PERM_IDS]
    },
    {
      id: 'rg_director',
      name: 'Director and assistant director',
      description: 'Report only',
      baseRole: 'admin',
      permissions: ['report_student_list', 'report_student_age', 'report_study', 'report_homeroom']
    }
  ];

  let roleGroups = [];
  let activeTab = 'accounts'; // 'accounts' | 'roles'
  let selectedAccountIds = new Set();
  let editingRoleGroupId = '';
  let editingAccountId = '';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function loadRoleGroups() {
    try {
      const saved = JSON.parse(localStorage.getItem(ROLE_GROUPS_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) {
        roleGroups = saved;
        return roleGroups;
      }
    } catch (_) {}
    roleGroups = JSON.parse(JSON.stringify(DEFAULT_ROLE_GROUPS));
    return roleGroups;
  }

  function saveRoleGroups() {
    try { localStorage.setItem(ROLE_GROUPS_KEY, JSON.stringify(roleGroups)); } catch (_) {}
    pushMetaToCloud('role_groups_meta', roleGroups);
  }

  async function pushMetaToCloud(key, value) {
    if (!window.app || typeof window.app.supabaseFetch !== 'function') return;
    const cfg = window.app.getSupabaseConfig();
    if (!cfg || !cfg.url || !cfg.key) return;
    const nowIso = new Date().toISOString();
    try {
      const res = await window.app.supabaseFetch('/rest/v1/sms_app_state?on_conflict=key', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{ key, value, updated_at: nowIso }])
      }, cfg);
      if (!res || !res.ok) {
        await window.app.supabaseFetch(`/rest/v1/sms_app_state?key=eq.${encodeURIComponent(key)}`, {
          method: 'PATCH',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({ value, updated_at: nowIso })
        }, cfg);
      }
    } catch (_) {}
  }

  function sha256Hex(ascii) {
    const str = unescape(encodeURIComponent(String(ascii || '')));
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const maxW = Math.pow(2, 32);
    const words = [];
    const bitLen = str.length * 8;
    const hash = sha256Hex._h || (sha256Hex._h = []);
    const k = sha256Hex._k || (sha256Hex._k = []);
    if (!hash.length) {
      let p = 0; const comp = {};
      for (let c = 2; p < 64; c++) {
        if (!comp[c]) {
          for (let i = 0; i < 313; i += c) comp[i] = c;
          hash[p] = (Math.pow(c, 0.5) * maxW) | 0;
          k[p++] = (Math.pow(c, 1 / 3) * maxW) | 0;
        }
      }
    }
    let padded = str + '\x80';
    while ((padded.length % 64) - 56) padded += '\x00';
    for (let i = 0; i < padded.length; i++) words[i >> 2] |= padded.charCodeAt(i) << ((3 - i) % 4) * 8;
    words.push((bitLen / maxW) | 0, bitLen | 0);
    const h = hash.slice(0, 8);
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, j += 16), oldH = h.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2], a = h[0], e = h[4];
        const t1 = h[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & h[5]) ^ ((~e) & h[6])) + k[i] +
          (w[i] = i < 16 ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
        h[7] = h[6]; h[6] = h[5]; h[5] = h[4]; h[4] = (h[3] + t1) | 0;
        h[3] = h[2]; h[2] = h[1]; h[1] = h[0]; h[0] = (t1 + t2) | 0;
      }
      for (let i = 0; i < 8; i++) h[i] = (h[i] + oldH[i]) | 0;
    }
    let out = '';
    for (let i = 0; i < 8; i++) for (let j = 3; j >= 0; j--) {
      const b = (h[i] >> (j * 8)) & 255;
      out += (b < 16 ? '0' : '') + b.toString(16);
    }
    return out;
  }

  function hashPass(username, raw) {
    return 'sha256:' + sha256Hex(`sms_v01::${String(username || '').trim().toLowerCase()}::${String(raw || '')}`);
  }

  function getTeachersList() {
    const app = window.app;
    return (app && app.teacherManagement && Array.isArray(app.teacherManagement.teachers))
      ? app.teacherManagement.teachers : [];
  }

  function getTeacherHomeroomClasses(teacherId) {
    const tid = String(teacherId || '').trim();
    if (!tid || !window.app || !window.app.teacherManagement) return [];
    const hrMap = window.app.teacherManagement.homeroomAssignments || {};
    const set = new Set();
    Object.values(hrMap).forEach(yearObj => {
      if (!yearObj || typeof yearObj !== 'object') return;
      Object.entries(yearObj).forEach(([cls, info]) => {
        if (info && (String(info.teacherId || '') === tid || String(info.coTeacherId || '') === tid)) {
          set.add(cls);
        }
      });
    });
    return Array.from(set);
  }

  function buildSlimTeacherManagementMeta() {
    const tm = (window.app && window.app.teacherManagement) || {};
    // Build real class -> gradeKey map from active students' classType so sci/soc is always 100% accurate
    const realGradeByClass = {};
    ((window.app && window.app.students) || []).forEach(st => {
      if (!st || st.isDeleted) return;
      const cls = String(st.class || st.className || '').trim().toUpperCase();
      const m = cls.match(/^(\d+)/);
      if (m && (m[1] === '11' || m[1] === '12') && st.classType && !realGradeByClass[cls]) {
        const isSoc = /សង្គម|soc|ss/i.test(String(st.classType));
        realGradeByClass[cls] = `grade_${m[1]}_${isSoc ? 'soc' : 'sci'}`;
      }
    });
    const fixedSubjectAssignments = JSON.parse(JSON.stringify(tm.subjectAssignments || {}));
    Object.values(fixedSubjectAssignments).forEach(yearObj => {
      if (!yearObj || typeof yearObj !== 'object') return;
      Object.entries(yearObj).forEach(([cls, subObj]) => {
        const realGk = realGradeByClass[String(cls).trim().toUpperCase()];
        if (!realGk || !subObj || typeof subObj !== 'object') return;
        Object.values(subObj).forEach(info => {
          if (info && typeof info === 'object') info.gradeKey = realGk;
        });
      });
    });
    return {
      teachers: (tm.teachers || []).map(t => ({
        id: t.id,
        khmerName: t.khmerName || t.fullName || t.name || '',
        gender: t.gender || '',
        dob: t.dob || t.dateOfBirth || '',
        phone: t.phone || '',
        specialty: t.specialty || t.subject || t.major || '',
        photo: (t.photo && t.photo.length < 40000) ? t.photo : ''
      })),
      homeroomAssignments: tm.homeroomAssignments || {},
      subjectAssignments: fixedSubjectAssignments
    };
  }

  function persistAccounts() {
    const app = window.app;
    if (!app) return;
    // Ensure every linked teacher account carries its latest phone number & roleGroupNames
    const tById = new Map(getTeachersList().map(t => [String(t.id), t]));
    (app.userAccounts || []).forEach(acc => {
      if (!acc) return;
      const t = tById.get(String(acc.teacherId || acc.username || ''));
      if (t && t.phone && !acc.phone) acc.phone = String(t.phone).trim();
    });
    if (typeof app.cacheUserAccountsLocally === 'function') app.cacheUserAccountsLocally();
    if (typeof app.updateSidebarUserCountBadge === 'function') app.updateSidebarUserCountBadge();
    if (typeof app.saveState === 'function') app.saveState(false, 200);
    // Use safe merge-before-push so Admin edits never overwrite teachers' Mobile password changes
    if (typeof app.syncUserAccountsToCloud === 'function') {
      app.syncUserAccountsToCloud();
    } else {
      pushMetaToCloud('user_accounts_meta', app.userAccounts || []);
    }
    // Also sync teacher_management_meta (teachers + phone + homeroomAssignments + subjectAssignments)
    // so Mobile SIS login-by-phone and teaching subjects work immediately!
    pushMetaToCloud('teacher_management_meta', buildSlimTeacherManagementMeta());
  }

  function buildPanelShell() {
    const panel = document.getElementById('userAccountsPanel');
    if (!panel) return;
    panel.innerHTML = `
      <div style="background:#fff; border-radius:14px; border:1px solid #e2e8f0; box-shadow:0 2px 10px rgba(15,23,42,0.04); overflow:hidden;">
        <!-- SIS Account Management Top Tabs -->
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem; padding:0.85rem 1.15rem; background:#f8fafc; border-bottom:1px solid #e2e8f0;">
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="button" id="sisAccTabTeachers" class="btn btn-primary btn-sm" style="border-radius:8px; font-weight:700;">
              <i class="ri-user-3-line"></i> គណនីគ្រូ
            </button>
            <button type="button" id="sisAccTabRoles" class="btn btn-outline btn-sm" style="border-radius:8px; font-weight:700;">
              <i class="ri-shield-keyhole-line"></i> ការកំណត់តួនាទីលើក្រុមគណនីគ្រូ
            </button>
            <button type="button" id="sisAccTabActive" class="btn btn-outline btn-sm" style="border-radius:8px; font-weight:700; display:inline-flex; align-items:center; gap:6px;">
              <span style="width:8px; height:8px; border-radius:50%; background:#16a34a; display:inline-block;"></span>
              អ្នកប្រើកំពុង Active (<span id="activeUsersOnlineCount">0</span>)
            </button>
            <button type="button" id="sisAccTabUsage" class="btn btn-outline btn-sm" style="border-radius:8px; font-weight:700; display:inline-flex; align-items:center; gap:6px;">
              <i class="ri-user-follow-line"></i> ស្ថានភាពចូលប្រើ (គ្រប់ User)
            </button>
          </div>
          <span id="sisAccTotalBadge" style="font-size:0.82rem; font-weight:700; color:#1d6fb8; background:#eff6ff; border:1px solid #bfdbfe; padding:0.25rem 0.7rem; border-radius:999px;">0 គណនី</span>
        </div>

        <!-- TAB 1: គណនីគ្រូ (Image 3) -->
        <div id="sisAccViewTeachers" style="padding:1.1rem;">
          <div class="sis-search-card">
            <div style="font-weight:800; color:#0f172a; margin-bottom:0.9rem; font-size:0.96rem;">ស្វែងរក</div>
            <div class="sis-search-grid">
              <div class="sis-search-field">
                <label class="sis-search-label" for="sisAccFilterSpec">មុខវិជ្ជាឯកទេស</label>
                <select id="sisAccFilterSpec" class="sis-field-control"><option value="ALL">ទាំងអស់</option></select>
              </div>
              <div class="sis-search-field">
                <label class="sis-search-label" for="sisAccFilterSearch">ស្វែងរក</label>
                <input type="text" id="sisAccFilterSearch" class="sis-field-control" placeholder="បញ្ចូលលេខសម្គាល់បុគ្គលិក ឈ្មោះ លេខទូរស័ព្ទ" />
              </div>
              <div class="sis-search-field">
                <label class="sis-search-label" for="sisAccFilterStatus">ស្ថានភាព</label>
                <select id="sisAccFilterStatus" class="sis-field-control">
                  <option value="ALL">ទាំងអស់</option>
                  <option value="ACTIVE">ដំណើរការ</option>
                  <option value="INACTIVE">បិទដំណើរការ</option>
                </select>
              </div>
              <div class="sis-search-field">
                <label class="sis-search-label" for="sisAccFilterNew">គណនីថ្មី</label>
                <select id="sisAccFilterNew" class="sis-field-control">
                  <option value="ALL">ទាំងអស់</option>
                  <option value="NEW">គណនីថ្មី</option>
                  <option value="NORMAL">ធម្មតា</option>
                </select>
              </div>
            </div>
            <div style="text-align:center; margin-top:1rem;">
              <button type="button" id="btnSisAccSearch" class="btn btn-primary btn-sm" style="background:#1d6fb8; padding:0.5rem 1.65rem; border-radius:9px;">
                <i class="ri-search-line"></i> ស្វែងរក
              </button>
            </div>
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.65rem; margin-bottom:0.8rem;">
            <h3 style="margin:0; font-size:1.05rem; font-weight:800; color:#0f172a;">គណនីគ្រូ</h3>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <button type="button" id="btnSisQrGeneral" class="btn btn-outline btn-sm" style="color:#4f46e5; border-color:#a5b4fc; background:#eef2ff; font-weight:700;">
                <i class="ri-qr-code-line"></i> QR ចូលប្រព័ន្ធ (រួម)
              </button>
              <button type="button" id="btnSisQrPrintBatch" class="btn btn-outline btn-sm" style="color:#7c3aed; border-color:#c4b5fd; background:#f5f3ff; font-weight:700;">
                <i class="ri-printer-line"></i> បោះពុម្ព QR គ្រូទាំងអស់
              </button>
              <button type="button" id="btnSisAccExport" class="btn btn-primary btn-sm" style="background:#1d6fb8;">
                <i class="ri-download-2-line"></i> នាំចេញ
              </button>
              <button type="button" id="btnSisAccAutoGen" class="btn btn-outline btn-sm" style="color:#0284c7; border-color:#7dd3fc;">
                <i class="ri-magic-line"></i> បង្កើតស្វ័យប្រវត្តិ (គ្រូទាំងអស់)
              </button>
              <button type="button" id="btnSisAccCreate" class="btn btn-primary btn-sm" style="background:#1d6fb8;">
                <i class="ri-add-line"></i> បង្កើត
              </button>
              <button type="button" id="btnSisAccResetPass" class="btn btn-primary btn-sm" style="background:#60a5fa; border-color:#60a5fa;">
                <i class="ri-refresh-line"></i> កំណត់លេខសំងាត់ឡើងវិញ
              </button>
              <button type="button" id="btnSisAccBulkDelete" class="btn btn-sm" style="background:#f87171; color:#fff; border:none;">
                <i class="ri-delete-bin-line"></i> លុប
              </button>
            </div>
          </div>

          <div style="overflow-x:auto; border:1px solid #e2e8f0; border-radius:10px;">
            <table style="width:100%; border-collapse:collapse; font-size:0.86rem;">
              <thead style="background:#f8fafc; border-bottom:1px solid #e2e8f0;">
                <tr>
                  <th style="padding:0.65rem; text-align:center; width:44px;">#</th>
                  <th style="padding:0.65rem; text-align:left; min-width:260px;">និយោជិត</th>
                  <th style="padding:0.65rem; text-align:center; width:120px;">លេខទូរស័ព្ទ</th>
                  <th style="padding:0.65rem; text-align:center; width:120px;">ស្ថានភាពគណនី</th>
                  <th style="padding:0.65rem; text-align:left; min-width:170px;">ក្រុមអ្នកប្រើប្រាស់</th>
                  <th style="padding:0.65rem; text-align:center; width:80px;">គណនីថ្មី</th>
                  <th style="padding:0.65rem; text-align:center; width:96px;">សកម្មភាព</th>
                  <th style="padding:0.65rem; text-align:center; width:42px;"><input type="checkbox" id="sisAccSelectAll" /></th>
                </tr>
              </thead>
              <tbody id="sisAccTableBody"></tbody>
            </table>
          </div>
        </div>

        <!-- TAB 2: ការកំណត់តួនាទីលើក្រុមគណនីគ្រូ (Image 1) -->
        <div id="sisAccViewRoles" style="display:none; padding:1.1rem;">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.65rem; margin-bottom:0.85rem;">
            <h3 style="margin:0; font-size:1.05rem; font-weight:800; color:#0f172a;">ការកំណត់តួនាទីលើក្រុមគណនីគ្រូ</h3>
            <button type="button" id="btnSisRoleAdd" class="btn btn-primary btn-sm" style="background:#1d6fb8;">
              <i class="ri-add-line"></i> បន្ថែមថ្មី
            </button>
          </div>
          <div style="overflow-x:auto; border:1px solid #e2e8f0; border-radius:10px;">
            <table style="width:100%; border-collapse:collapse; font-size:0.88rem;">
              <thead style="background:#f8fafc; border-bottom:1px solid #e2e8f0;">
                <tr>
                  <th style="padding:0.7rem; text-align:center; width:56px;">ល.រ</th>
                  <th style="padding:0.7rem; text-align:left;">ការកំណត់តួនាទីលើក្រុមគណនីគ្រូ</th>
                  <th style="padding:0.7rem; text-align:left;">ការពិពណ៌នា</th>
                  <th style="padding:0.7rem; text-align:center; width:120px;">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody id="sisRoleGroupsBody"></tbody>
            </table>
          </div>
        </div>

        <!-- TAB 3: អ្នកប្រើកំពុង Active & ឈ្មោះឧបករណ៍ (Live Presence) -->
        <div id="sisAccViewActive" style="display:none; padding:1.1rem;">
          <div style="text-align:center; padding:2rem; color:#64748b;">កំពុងផ្ទុកបញ្ជីអ្នកប្រើប្រាស់កំពុង Active...</div>
        </div>

        <!-- TAB 4: ស្ថានភាពចូលប្រើប្រាស់គ្រប់ User (All Users Login / Usage Status) -->
        <div id="sisAccViewUsage" style="display:none; padding:1.1rem;">
          <div style="text-align:center; padding:2rem; color:#64748b;">កំពុងផ្ទុកស្ថានភាពចូលប្រើប្រាស់...</div>
        </div>
      </div>

      <!-- MODAL 1: ធ្វើបច្ចុប្បន្នភាពក្រុមគ្រូ (Image 2 Permission Tree) -->
      <div id="sisRoleGroupModal" style="display:none; position:fixed; inset:0; background:rgba(15,23,42,0.52); z-index:2600; align-items:center; justify-content:center; padding:1rem;">
        <div style="background:#fff; border-radius:14px; width:100%; max-width:560px; max-height:90vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 20px 50px rgba(15,23,42,0.28);">
          <div style="display:flex; align-items:center; justify-content:space-between; padding:0.95rem 1.2rem; border-bottom:1px solid #e2e8f0;">
            <h3 id="sisRoleModalTitle" style="margin:0; font-size:1.05rem; font-weight:800; color:#0f172a;">ធ្វើបច្ចុប្បន្នភាពក្រុមគ្រូ</h3>
            <button type="button" id="btnCloseSisRoleModal" style="background:none; border:none; font-size:1.4rem; cursor:pointer; color:#64748b;">&times;</button>
          </div>
          <div style="padding:1rem 1.2rem; overflow-y:auto; flex:1;">
            <div style="margin-bottom:0.8rem;">
              <label style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.3rem;">ការកំណត់តួនាទីលើក្រុមគណនីគ្រូ <span style="color:#dc2626;">*</span></label>
              <input type="text" id="sisRgNameInput" class="sis-field-control" placeholder="ឧ. Homeroom Teacher" />
            </div>
            <div style="margin-bottom:0.8rem;">
              <label style="display:block; font-size:0.84rem; font-weight:700; margin-bottom:0.3rem;">ការពិពណ៌នា</label>
              <input type="text" id="sisRgDescInput" class="sis-field-control" placeholder="ឧ. Homeroom Teacher" />
            </div>
            <div style="margin-bottom:0.4rem; font-size:0.84rem; font-weight:700;">ការអនុញ្ញាត <span style="color:#dc2626;">*</span></div>
            <div id="sisRgPermTree" style="border:1px solid #e2e8f0; border-radius:10px; padding:0.75rem; max-height:310px; overflow-y:auto; background:#fcfdff;"></div>
          </div>
          <div style="display:flex; justify-content:center; gap:0.75rem; padding:0.85rem 1.2rem; border-top:1px solid #e2e8f0; background:#f8fafc;">
            <button type="button" id="btnCancelSisRoleModal" class="btn btn-outline btn-sm" style="min-width:110px;">បោះបង់</button>
            <button type="button" id="btnSaveSisRoleModal" class="btn btn-primary btn-sm" style="min-width:110px; background:#1d6fb8;">រក្សាទុក</button>
          </div>
        </div>
      </div>

      <!-- MODAL 2: បង្កើត / កែប្រែ គណនីគ្រូ -->
      <div id="sisAccEditModal" style="display:none; position:fixed; inset:0; background:rgba(15,23,42,0.52); z-index:2600; align-items:center; justify-content:center; padding:1rem;">
        <div style="background:#fff; border-radius:14px; width:100%; max-width:540px; max-height:90vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 20px 50px rgba(15,23,42,0.28);">
          <div style="display:flex; align-items:center; justify-content:space-between; padding:0.95rem 1.2rem; border-bottom:1px solid #e2e8f0;">
            <h3 id="sisAccModalTitle" style="margin:0; font-size:1.05rem; font-weight:800; color:#0f172a;">បង្កើតគណនីគ្រូថ្មី</h3>
            <button type="button" id="btnCloseSisAccModal" style="background:none; border:none; font-size:1.4rem; cursor:pointer; color:#64748b;">&times;</button>
          </div>
          <div style="padding:1rem 1.2rem; overflow-y:auto; flex:1;">
            <div style="margin-bottom:0.75rem;">
              <label style="display:block; font-size:0.83rem; font-weight:700; margin-bottom:0.25rem;">ជ្រើសរើសគ្រូពីបញ្ជីគ្រូ (ទាញអត្តលេខ &amp; ថ្នាក់ស្វ័យប្រវត្តិ)</label>
              <select id="sisAccTeacherPick" class="sis-field-control"></select>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.65rem; margin-bottom:0.75rem;">
              <div>
                <label style="display:block; font-size:0.83rem; font-weight:700; margin-bottom:0.25rem;">ឈ្មោះបង្ហាញ <span style="color:#dc2626;">*</span></label>
                <input type="text" id="sisAccNameInput" class="sis-field-control" />
              </div>
              <div>
                <label style="display:block; font-size:0.83rem; font-weight:700; margin-bottom:0.25rem;">Username / អត្តលេខ <span style="color:#dc2626;">*</span></label>
                <input type="text" id="sisAccUserInput" class="sis-field-control" />
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.65rem; margin-bottom:0.75rem;">
              <div>
                <label style="display:block; font-size:0.83rem; font-weight:700; margin-bottom:0.25rem;">ពាក្យសម្ងាត់ (ទុកទទេបើមិនប្តូរ)</label>
                <input type="password" id="sisAccPassInput" class="sis-field-control" placeholder="លំនាំដើម 123456" />
              </div>
              <div>
                <label style="display:block; font-size:0.83rem; font-weight:700; margin-bottom:0.25rem;">ថ្នាក់បន្ទុក (ឧ. 7A, 9A)</label>
                <input type="text" id="sisAccClassesInput" class="sis-field-control" placeholder="ឧ. 9A" />
              </div>
            </div>
            <div style="margin-bottom:0.75rem;">
              <label style="display:block; font-size:0.83rem; font-weight:700; margin-bottom:0.35rem;">ក្រុមអ្នកប្រើប្រាស់ (Role Groups)</label>
              <div id="sisAccRoleChecks" style="display:flex; flex-wrap:wrap; gap:0.5rem;"></div>
            </div>
            <label style="display:inline-flex; align-items:center; gap:0.45rem; font-size:0.86rem; font-weight:600; cursor:pointer;">
              <input type="checkbox" id="sisAccActiveChk" checked /> ស្ថានភាពគណនី៖ ដំណើរការ
            </label>
          </div>
          <div style="display:flex; justify-content:center; gap:0.75rem; padding:0.85rem 1.2rem; border-top:1px solid #e2e8f0; background:#f8fafc;">
            <button type="button" id="btnCancelSisAccModal" class="btn btn-outline btn-sm" style="min-width:110px;">បោះបង់</button>
            <button type="button" id="btnSaveSisAccModal" class="btn btn-primary btn-sm" style="min-width:110px; background:#1d6fb8;">រក្សាទុក</button>
          </div>
        </div>
      </div>

      <!-- MODAL 3: QR Code ចូលប្រព័ន្ធ (រួម ឬ ផ្ទាល់ខ្លួនតាមគ្រូម្នាក់ៗ) -->
      <div id="sisQrModal" style="display:none; position:fixed; inset:0; background:rgba(15,23,42,0.56); z-index:2650; align-items:center; justify-content:center; padding:1rem;">
        <div style="background:#fff; border-radius:16px; width:100%; max-width:480px; max-height:92vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 24px 60px rgba(15,23,42,0.32);">
          <div style="display:flex; align-items:center; justify-content:space-between; padding:0.95rem 1.2rem; border-bottom:1px solid #e2e8f0; background:linear-gradient(135deg,#eef2ff,#f5f3ff);">
            <h3 id="sisQrModalTitle" style="margin:0; font-size:1.04rem; font-weight:800; color:#312e81; display:flex; align-items:center; gap:0.45rem;">
              <i class="ri-qr-code-line"></i> QR Code ចូលប្រព័ន្ធ
            </h3>
            <button type="button" id="btnCloseSisQrModal" style="background:none; border:none; font-size:1.45rem; cursor:pointer; color:#64748b;">&times;</button>
          </div>
          <div style="padding:1rem 1.2rem; overflow-y:auto; flex:1; text-align:center;">
            <div style="text-align:left; margin-bottom:0.85rem;">
              <label for="sisQrBaseUrlInput" style="display:block; font-size:0.78rem; font-weight:700; color:#475569; margin-bottom:0.25rem;">
                អាសយដ្ឋានវេបសាយប្រព័ន្ធ (Base URL សម្រាប់ទូរស័ព្ទ Scan)
              </label>
              <div style="display:flex; gap:0.4rem;">
                <input type="text" id="sisQrBaseUrlInput" class="sis-field-control" placeholder="https://vanntonghann2027-cpu.github.io/SMS-V.01/mobile.html" style="flex:1; font-size:0.84rem;" />
                <button type="button" id="btnApplySisQrBaseUrl" class="btn btn-outline btn-sm" style="white-space:nowrap;">អនុវត្ត</button>
              </div>
              <div id="sisQrLocalWarn" style="display:none; font-size:0.75rem; color:#b45309; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:0.35rem 0.6rem; margin-top:0.35rem;">
                ⚠️ បច្ចុប្បន្នជា <strong>localhost</strong> — ទូរស័ព្ទខាងក្រៅមិនអាចបើកបានទេ។ សូមបញ្ចូល Link Online (ឧ. Render) ឬ IP កុំព្យូទ័រក្នុង Wi-Fi រួចចុច «អនុវត្ត»។
              </div>
            </div>

            <div id="sisQrCardPreview" style="display:inline-block; padding:1rem 1.25rem; border:2px dashed #c7d2fe; border-radius:14px; background:#ffffff; margin-bottom:0.8rem;">
              <div id="sisQrPersonName" style="font-weight:800; font-size:1.05rem; color:#0f172a; margin-bottom:0.15rem;"></div>
              <div id="sisQrPersonSub" style="font-size:0.8rem; color:#4f46e5; font-weight:600; margin-bottom:0.65rem;"></div>
              <div id="sisQrImageWrap" style="display:flex; align-items:center; justify-content:center; min-height:220px; min-width:220px;"></div>
              <div id="sisQrHintText" style="font-size:0.76rem; color:#64748b; margin-top:0.55rem;">📱 Scan ដោយកាមេរ៉ាទូរស័ព្ទ ដើម្បីចូលប្រព័ន្ធភ្លាមៗ</div>
            </div>

            <div style="display:flex; gap:0.4rem; align-items:center; background:#f8fafc; border:1px solid #e2e8f0; border-radius:9px; padding:0.4rem 0.55rem; margin-bottom:0.75rem;">
              <input type="text" id="sisQrFullUrlInput" readonly style="flex:1; border:none; background:transparent; font-size:0.78rem; color:#334155; outline:none; font-family:Inter,monospace;" />
              <button type="button" id="btnCopySisQrUrl" class="btn btn-outline btn-sm" style="padding:0.25rem 0.65rem; font-size:0.78rem;">
                <i class="ri-file-copy-line"></i> ចម្លង
              </button>
            </div>

            <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:0.5rem;">
              <button type="button" id="btnDownloadSisQrPng" class="btn btn-primary btn-sm" style="background:#4f46e5;">
                <i class="ri-download-2-line"></i> ទាញយក PNG
              </button>
              <button type="button" id="btnPrintSisQrSingle" class="btn btn-primary btn-sm" style="background:#0284c7;">
                <i class="ri-printer-line"></i> បោះពុម្ពកាត QR
              </button>
              <button type="button" id="btnRegenSisQrToken" class="btn btn-outline btn-sm" style="color:#dc2626; border-color:#fca5a5;">
                <i class="ri-refresh-line"></i> បង្កើត QR ថ្មី (បិទ QR ចាស់)
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    wirePanelEvents();
  }

  function populateSpecFilter() {
    const sel = document.getElementById('sisAccFilterSpec');
    if (!sel) return;
    const specs = new Set();
    getTeachersList().forEach(t => {
      const sp = String(t.specialty || t.subject || t.major || '').trim();
      if (sp) specs.add(sp);
    });
    const cur = sel.value || 'ALL';
    sel.innerHTML = `<option value="ALL">ទាំងអស់</option>` +
      Array.from(specs).sort().map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    sel.value = cur;
  }

  function canResetPasswords() {
    const app = window.app;
    if (!app) return false;
    if (typeof app.isPrimaryAdminUser === 'function') return app.isPrimaryAdminUser();
    const cur = typeof app.getCurrentUserAccount === 'function' ? app.getCurrentUserAccount() : null;
    return Boolean(cur && cur.role === 'admin' && String(cur.username || '').trim().toLowerCase() === 'admin');
  }

  function renderTeacherAccountsTable() {
    const app = window.app;
    const tbody = document.getElementById('sisAccTableBody');
    const badge = document.getElementById('sisAccTotalBadge');
    const resetBtn = document.getElementById('btnSisAccResetPass');
    if (resetBtn) {
      resetBtn.style.display = canResetPasswords() ? '' : 'none';
    }
    if (!app || !tbody) return;

    populateSpecFilter();
    const accounts = Array.isArray(app.userAccounts) ? app.userAccounts : [];
    const teachers = getTeachersList();
    const teacherById = new Map(teachers.map(t => [String(t.id), t]));

    const fSpec = (document.getElementById('sisAccFilterSpec')?.value || 'ALL');
    const fSearch = (document.getElementById('sisAccFilterSearch')?.value || '').trim().toLowerCase();
    const fStatus = (document.getElementById('sisAccFilterStatus')?.value || 'ALL');
    const fNew = (document.getElementById('sisAccFilterNew')?.value || 'ALL');

    const rows = accounts.filter(acc => {
      if (!acc) return false;
      const t = teacherById.get(String(acc.teacherId || acc.username || ''));
      const spec = String((t && (t.specialty || t.subject || t.major)) || '').trim();
      const phone = String((t && t.phone) || acc.phone || '').trim();
      if (fSpec !== 'ALL' && spec !== fSpec) return false;
      if (fStatus === 'ACTIVE' && acc.isActive === false) return false;
      if (fStatus === 'INACTIVE' && acc.isActive !== false) return false;
      if (fNew === 'NEW' && !acc.isDefaultPassword) return false;
      if (fNew === 'NORMAL' && acc.isDefaultPassword) return false;
      if (fSearch) {
        const hay = `${acc.username || ''} ${acc.teacherId || ''} ${acc.displayName || ''} ${phone} ${spec}`.toLowerCase();
        if (!hay.includes(fSearch)) return false;
      }
      return true;
    });

    if (badge) badge.textContent = `${accounts.length} គណនី`;

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:#64748b;">មិនមានទិន្នន័យគណនីត្រូវបង្ហាញទេ — ចុច «បង្កើតស្វ័យប្រវត្តិ (គ្រូទាំងអស់)» ដើម្បីបង្កើតគណនីគ្រូទាំង ៧៤ នាក់ភ្លាមៗ!</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((acc, idx) => {
      const t = teacherById.get(String(acc.teacherId || acc.username || ''));
      const dob = (t && (t.dob || t.dateOfBirth)) || '-';
      const gender = (t && t.gender) ? ((t.gender === 'F' || t.gender === 'ស្រី') ? 'ស្រី' : 'ប្រុស') : '';
      const spec = (t && (t.specialty || t.subject || t.major)) || '';
      const phone = (t && t.phone) || acc.phone || '-';
      const hrClasses = getTeacherHomeroomClasses(acc.teacherId || acc.username);
      const hasHomeroom = hrClasses.length > 0 || (Array.isArray(acc.assignedClasses) && acc.assignedClasses.length > 0);
      const groupLabels = Array.isArray(acc.roleGroupNames) && acc.roleGroupNames.length
        ? acc.roleGroupNames.join(', ')
        : (acc.role === 'admin' ? 'Admin' : (hasHomeroom ? 'Homeroom Teacher, Teacher' : 'Teacher'));
      const isChecked = selectedAccountIds.has(acc.id);
      const isActive = acc.isActive !== false;

      return `
        <tr style="border-bottom:1px solid #f1f5f9;">
          <td style="padding:0.65rem; text-align:center; color:#475569; font-weight:600;">${idx + 1}</td>
          <td style="padding:0.65rem;">
            <div style="font-weight:700; color:#0f172a; font-size:0.9rem;">${esc(acc.displayName || acc.username)}</div>
            <div style="font-size:0.75rem; color:#64748b; margin-top:0.15rem;">
              អត្តលេខ: <strong>${esc(acc.teacherId || acc.username)}</strong>
              ${dob !== '-' ? ` &nbsp; ថ្ងៃខែឆ្នាំកំណើត: ${esc(dob)}` : ''}
              ${gender ? ` &nbsp; ${esc(gender)}` : ''}
              ${spec ? ` &nbsp; ឯកទេស: ${esc(spec)}` : ''}
            </div>
          </td>
          <td style="padding:0.65rem; text-align:center; font-family:Inter,sans-serif; font-size:0.84rem;">${esc(phone)}</td>
          <td style="padding:0.65rem; text-align:center;">
            <span style="display:inline-block; padding:0.2rem 0.75rem; border-radius:6px; font-size:0.76rem; font-weight:700; color:#fff; background:${isActive ? '#10b981' : '#ef4444'};">
              ${isActive ? 'ដំណើរការ' : 'បិទ'}
            </span>
          </td>
          <td style="padding:0.65rem; color:#334155; font-weight:500;">${esc(groupLabels)}</td>
          <td style="padding:0.65rem; text-align:center;">
            <input type="checkbox" disabled ${acc.isDefaultPassword ? 'checked' : ''} />
          </td>
          <td style="padding:0.65rem; text-align:center; white-space:nowrap;">
            <button type="button" class="sis-acc-qr-btn" data-id="${esc(acc.id)}" title="QR Code ចូលប្រព័ន្ធភ្លាម (Auto-Login)"
              style="width:30px; height:30px; border-radius:7px; border:none; background:#eef2ff; color:#4f46e5; cursor:pointer; margin-right:0.25rem;">
              <i class="ri-qr-code-line"></i>
            </button>
            <button type="button" class="sis-acc-edit-btn" data-id="${esc(acc.id)}" title="កែប្រែ"
              style="width:30px; height:30px; border-radius:7px; border:none; background:#e0f2fe; color:#0284c7; cursor:pointer;">
              <i class="ri-pencil-line"></i>
            </button>
          </td>
          <td style="padding:0.65rem; text-align:center;">
            <input type="checkbox" class="sis-acc-row-chk" data-id="${esc(acc.id)}" ${isChecked ? 'checked' : ''} ${acc.username === 'admin' ? 'disabled' : ''} />
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.sis-acc-qr-btn').forEach(btn => {
      btn.addEventListener('click', () => openQrModalForAccount(btn.dataset.id));
    });
    tbody.querySelectorAll('.sis-acc-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => openAccountModal(btn.dataset.id));
    });
    tbody.querySelectorAll('.sis-acc-row-chk').forEach(chk => {
      chk.addEventListener('change', () => {
        if (chk.checked) selectedAccountIds.add(chk.dataset.id);
        else selectedAccountIds.delete(chk.dataset.id);
      });
    });
  }

  function renderRoleGroupsTable() {
    const tbody = document.getElementById('sisRoleGroupsBody');
    if (!tbody) return;
    tbody.innerHTML = roleGroups.map((rg, idx) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:0.75rem; text-align:center; font-weight:600; color:#475569;">${idx + 1}</td>
        <td style="padding:0.75rem; font-weight:700; color:#0f172a;">${esc(rg.name)}</td>
        <td style="padding:0.75rem; color:#475569;">${esc(rg.description || '')}</td>
        <td style="padding:0.75rem; text-align:center;">
          <button type="button" class="sis-rg-edit-btn" data-id="${esc(rg.id)}" title="កែប្រែ"
            style="width:32px; height:32px; border-radius:7px; border:none; background:#e0f2fe; color:#0284c7; cursor:pointer; margin-right:0.35rem;">
            <i class="ri-pencil-line"></i>
          </button>
          <button type="button" class="sis-rg-del-btn" data-id="${esc(rg.id)}" title="លុប"
            style="width:32px; height:32px; border-radius:7px; border:none; background:#fee2e2; color:#dc2626; cursor:pointer;">
            <i class="ri-delete-bin-line"></i>
          </button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.sis-rg-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => openRoleGroupModal(btn.dataset.id));
    });
    tbody.querySelectorAll('.sis-rg-del-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (roleGroups.length <= 1) return;
        roleGroups = roleGroups.filter(r => r.id !== btn.dataset.id);
        saveRoleGroups();
        renderRoleGroupsTable();
        if (window.app) window.app.showToast('លុបក្រុមតួនាទីជោគជ័យ!', 'success');
      });
    });
  }

  function openRoleGroupModal(groupId = '') {
    editingRoleGroupId = groupId;
    const rg = roleGroups.find(r => r.id === groupId) || { id: '', name: '', description: '', permissions: [] };
    document.getElementById('sisRoleModalTitle').textContent = groupId ? 'ធ្វើបច្ចុប្បន្នភាពក្រុមគ្រូ' : 'បន្ថែមក្រុមតួនាទីថ្មី';
    document.getElementById('sisRgNameInput').value = rg.name || '';
    document.getElementById('sisRgDescInput').value = rg.description || '';

    const permSet = new Set(rg.permissions || []);
    const treeEl = document.getElementById('sisRgPermTree');
    treeEl.innerHTML = PERMISSION_TREE.map(group => {
      const allChecked = group.children.every(c => permSet.has(c.id));
      return `
        <div style="margin-bottom:0.65rem;">
          <label style="display:flex; align-items:center; gap:0.5rem; font-weight:700; color:#0f172a; font-size:0.88rem; cursor:pointer; padding:0.25rem 0;">
            <input type="checkbox" class="sis-perm-parent" data-group="${group.id}" ${allChecked ? 'checked' : ''} />
            <span>${esc(group.label)}</span>
          </label>
          <div style="padding-left:1.55rem; border-left:1.5px solid #e2e8f0; margin-left:0.45rem; display:flex; flex-direction:column; gap:0.35rem; margin-top:0.25rem;">
            ${group.children.map(ch => `
              <label style="display:flex; align-items:center; gap:0.45rem; font-size:0.84rem; color:#334155; cursor:pointer;">
                <input type="checkbox" class="sis-perm-child" data-group="${group.id}" value="${ch.id}" ${permSet.has(ch.id) ? 'checked' : ''} />
                <span>${esc(ch.label)}</span>
              </label>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');

    treeEl.querySelectorAll('.sis-perm-parent').forEach(pChk => {
      pChk.addEventListener('change', () => {
        treeEl.querySelectorAll(`.sis-perm-child[data-group="${pChk.dataset.group}"]`).forEach(c => {
          c.checked = pChk.checked;
        });
      });
    });

    document.getElementById('sisRoleGroupModal').style.display = 'flex';
  }

  function openAccountModal(accountId = '') {
    editingAccountId = accountId;
    const app = window.app;
    const acc = (app && app.userAccounts || []).find(a => a.id === accountId) || null;
    document.getElementById('sisAccModalTitle').textContent = acc ? 'កែប្រែគណនីគ្រូ' : 'បង្កើតគណនីគ្រូថ្មី';

    const tSel = document.getElementById('sisAccTeacherPick');
    const teachers = getTeachersList();
    tSel.innerHTML = `<option value="">-- មិនភ្ជាប់ / វាយដោយដៃ --</option>` +
      teachers.map(t => `<option value="${esc(t.id)}">${esc(t.khmerName || t.id)} (${esc(t.id)})</option>`).join('');
    tSel.value = acc ? (acc.teacherId || '') : '';

    const passInput = document.getElementById('sisAccPassInput');
    const allowResetPass = canResetPasswords();
    document.getElementById('sisAccNameInput').value = acc ? (acc.displayName || '') : '';
    document.getElementById('sisAccUserInput').value = acc ? (acc.username || '') : '';
    if (passInput) {
      passInput.value = '';
      passInput.disabled = Boolean(acc && !allowResetPass);
      passInput.placeholder = (acc && !allowResetPass)
        ? 'មានតែគណនី admin តែមួយគត់ដែលអាច Reset ពាក្យសម្ងាត់បាន'
        : (acc ? 'ទុកទទេ ប្រសិនបើមិនប្តូរពាក្យសម្ងាត់' : 'លំនាំដើម 123456');
    }
    document.getElementById('sisAccClassesInput').value = acc && Array.isArray(acc.assignedClasses) ? acc.assignedClasses.join(', ') : '';
    document.getElementById('sisAccActiveChk').checked = acc ? (acc.isActive !== false) : true;

    const hrForAcc = acc ? getTeacherHomeroomClasses(acc.teacherId || acc.username) : [];
    const hasHrForAcc = hrForAcc.length > 0 || (acc && Array.isArray(acc.assignedClasses) && acc.assignedClasses.length > 0);
    const currentGroups = new Set(
      (acc && Array.isArray(acc.roleGroupNames) && acc.roleGroupNames.length)
        ? acc.roleGroupNames
        : (acc && acc.role === 'admin' ? ['Admin'] : (hasHrForAcc ? ['Homeroom Teacher', 'Teacher'] : ['Teacher']))
    );
    document.getElementById('sisAccRoleChecks').innerHTML = roleGroups.map(rg => `
      <label style="display:inline-flex; align-items:center; gap:0.35rem; padding:0.3rem 0.65rem; border:1px solid #cbd5e1; border-radius:8px; font-size:0.82rem; font-weight:600; cursor:pointer; background:#f8fafc;">
        <input type="checkbox" class="sis-acc-rg-chk" value="${esc(rg.name)}" ${currentGroups.has(rg.name) ? 'checked' : ''} />
        <span>${esc(rg.name)}</span>
      </label>
    `).join('');

    document.getElementById('sisAccEditModal').style.display = 'flex';
  }

  function autoGenerateAllTeacherAccounts() {
    const app = window.app;
    if (!app) return;
    const teachers = getTeachersList();
    if (!teachers.length) {
      app.showToast('មិនទាន់មានបញ្ជីគ្រូក្នុងប្រព័ន្ធទេ!', 'warning');
      return;
    }
    if (!Array.isArray(app.userAccounts)) app.userAccounts = [];
    const existingByUser = new Set(app.userAccounts.map(a => String(a.username || '').toLowerCase()));
    const now = new Date().toISOString();
    let created = 0;

    teachers.forEach(t => {
      const tid = String(t.id || '').trim();
      if (!tid || existingByUser.has(tid.toLowerCase())) return;
      const hrClasses = getTeacherHomeroomClasses(tid);
      const groupNames = hrClasses.length > 0 ? ['Homeroom Teacher', 'Teacher'] : ['Teacher'];
      app.userAccounts.push({
        id: `usr_${tid}`,
        username: tid,
        passwordHash: hashPass(tid, '123456'),
        displayName: t.khmerName || t.fullName || t.name || tid,
        role: hrClasses.length > 0 ? 'homeroom_teacher' : 'subject_teacher',
        roleGroupNames: groupNames,
        teacherId: tid,
        phone: t.phone || '',
        assignedClasses: hrClasses,
        isActive: true,
        isDefaultPassword: true,
        createdAt: now,
        updatedAt: now
      });
      existingByUser.add(tid.toLowerCase());
      created++;
    });

    persistAccounts();
    renderTeacherAccountsTable();
    app.showToast(created > 0 ? `បង្កើតគណនីគ្រូថ្មី ${created} នាក់ ជោគជ័យ! (ពាក្យសម្ងាត់លំនាំដើម៖ 123456)` : 'គ្រូទាំងអស់មានគណនីរួចរាល់ហើយ!', 'success');
  }

  let activeQrContext = null; // { mode: 'general' | 'account', accountId?: string }

  function generateQrToken() {
    try {
      const bytes = new Uint8Array(12);
      window.crypto.getRandomValues(bytes);
      return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    } catch (_) {
      return (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 24);
    }
  }

  function ensureAccountQrToken(acc, forceRegen = false) {
    if (!acc) return '';
    if (!forceRegen && acc.qrToken && String(acc.qrToken).trim().length >= 12) {
      return String(acc.qrToken).trim();
    }
    acc.qrToken = generateQrToken();
    acc.updatedAt = new Date().toISOString();
    return acc.qrToken;
  }

  function normalizeQrBaseUrl(raw) {
    let clean = String(raw || '').trim();
    if (!/^https?:\/\//i.test(clean)) return '';
    clean = clean.split(/[?#]/)[0].replace(/\/+$/, '');
    clean = clean.replace(/\/mobile\.html$/i, '').replace(/\/index\.html$/i, '').replace(/\/+$/, '');
    return clean;
  }

  function getQrBaseUrl() {
    let saved = '';
    try { saved = normalizeQrBaseUrl(localStorage.getItem(QR_BASE_URL_KEY) || ''); } catch (_) {}
    if (saved) return saved;
    return DEFAULT_QR_BASE_URL;
  }

  function saveQrBaseUrl(raw) {
    const clean = normalizeQrBaseUrl(raw);
    if (clean) {
      try { localStorage.setItem(QR_BASE_URL_KEY, clean); } catch (_) {}
      return clean;
    }
    return getQrBaseUrl();
  }

  function buildQrDataUrl(text, size = 240) {
    if (typeof window.qrcode === 'function') {
      try {
        const qr = window.qrcode(0, 'M');
        qr.addData(String(text || ''));
        qr.make();
        const count = qr.getModuleCount();
        const quiet = 3;
        const total = count + quiet * 2;
        const cell = Math.max(3, Math.floor(size / total));
        const dim = cell * total;
        const canvas = document.createElement('canvas');
        canvas.width = dim;
        canvas.height = dim;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, dim, dim);
        ctx.fillStyle = '#0f172a';
        for (let r = 0; r < count; r++) {
          for (let c = 0; c < count; c++) {
            if (qr.isDark(r, c)) {
              ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
            }
          }
        }
        return canvas.toDataURL('image/png');
      } catch (_) {}
    }
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(String(text || ''))}`;
  }

  function buildQrUrlForContext(ctx) {
    const base = getQrBaseUrl();
    if (!ctx || ctx.mode === 'general') {
      return `${base}/mobile.html`;
    }
    const app = window.app;
    const acc = (app && app.userAccounts || []).find(a => a.id === ctx.accountId);
    if (!acc) return `${base}/mobile.html`;
    const token = ensureAccountQrToken(acc, false);
    return `${base}/mobile.html?qr=${encodeURIComponent(token)}`;
  }

  function renderQrModalContent() {
    if (!activeQrContext) return;
    const base = getQrBaseUrl();
    const baseInp = document.getElementById('sisQrBaseUrlInput');
    if (baseInp && document.activeElement !== baseInp) baseInp.value = base;

    const localWarn = document.getElementById('sisQrLocalWarn');
    if (localWarn) {
      const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(base);
      localWarn.style.display = isLocal ? 'block' : 'none';
    }

    const titleEl = document.getElementById('sisQrModalTitle');
    const nameEl = document.getElementById('sisQrPersonName');
    const subEl = document.getElementById('sisQrPersonSub');
    const hintEl = document.getElementById('sisQrHintText');
    const regenBtn = document.getElementById('btnRegenSisQrToken');
    const fullUrl = buildQrUrlForContext(activeQrContext);

    if (activeQrContext.mode === 'general') {
      if (titleEl) titleEl.innerHTML = '<i class="ri-qr-code-line"></i> QR Code ចូលប្រព័ន្ធ (រួម)';
      if (nameEl) nameEl.textContent = 'ប្រព័ន្ធគ្រប់គ្រងពិន្ទុសិស្ស (SMS Mobile)';
      if (subEl) subEl.textContent = 'Scan ដើម្បីបើកទំព័រ Login លើទូរស័ព្ទ';
      if (hintEl) hintEl.textContent = '📱 គ្រូគ្រប់រូបអាច Scan QR នេះ ដើម្បីបើកកម្មវិធីលើទូរស័ព្ទ';
      if (regenBtn) regenBtn.style.display = 'none';
    } else {
      const app = window.app;
      const acc = (app && app.userAccounts || []).find(a => a.id === activeQrContext.accountId);
      if (!acc) return;
      const grp = (Array.isArray(acc.roleGroupNames) && acc.roleGroupNames.length)
        ? acc.roleGroupNames.join(', ')
        : (acc.role === 'admin' ? 'Admin' : 'Teacher');
      if (titleEl) titleEl.innerHTML = '<i class="ri-qr-code-line"></i> QR Code ចូលប្រព័ន្ធស្វ័យប្រវត្តិ (Auto-Login)';
      if (nameEl) nameEl.textContent = acc.displayName || acc.username;
      if (subEl) subEl.textContent = `អត្តលេខ: ${acc.teacherId || acc.username} • ${grp}`;
      if (hintEl) hintEl.textContent = '🔑 Scan ដោយកាមេរ៉ាទូរស័ព្ទ ដើម្បីចូលគណនីភ្លាម (មិនបាច់វាយលេខសម្ងាត់)';
      if (regenBtn) regenBtn.style.display = '';
    }

    const urlInp = document.getElementById('sisQrFullUrlInput');
    if (urlInp) urlInp.value = fullUrl;

    const imgSrc = buildQrDataUrl(fullUrl, 230);
    const wrap = document.getElementById('sisQrImageWrap');
    if (wrap) {
      wrap.innerHTML = `<img id="sisQrRenderedImg" src="${imgSrc}" alt="QR Code" style="width:220px; height:220px; border-radius:8px; border:1px solid #e2e8f0; background:#fff;" />`;
    }
  }

  function openGeneralQrModal() {
    activeQrContext = { mode: 'general' };
    renderQrModalContent();
    const modal = document.getElementById('sisQrModal');
    if (modal) modal.style.display = 'flex';
  }

  function openQrModalForAccount(accountId) {
    const app = window.app;
    const acc = (app && app.userAccounts || []).find(a => a.id === accountId);
    if (!acc) return;
    const hadToken = Boolean(acc.qrToken && String(acc.qrToken).trim().length >= 12);
    ensureAccountQrToken(acc, false);
    if (!hadToken) {
      persistAccounts();
    }
    activeQrContext = { mode: 'account', accountId: acc.id };
    renderQrModalContent();
    const modal = document.getElementById('sisQrModal');
    if (modal) modal.style.display = 'flex';
  }

  function downloadQrCardPng(title, subtitle, qrUrl, filename) {
    const imgSrc = buildQrDataUrl(qrUrl, 320);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = 440;
      const h = 520;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#c7d2fe';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, w - 28, h - 28);

      ctx.fillStyle = '#312e81';
      ctx.font = 'bold 20px "Kantumruy Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ប្រព័ន្ធគ្រប់គ្រងពិន្ទុសិស្ស (SMS)', w / 2, 54);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 22px "Kantumruy Pro", sans-serif';
      ctx.fillText(String(title || '').slice(0, 32), w / 2, 92);

      ctx.fillStyle = '#4f46e5';
      ctx.font = '600 15px "Kantumruy Pro", sans-serif';
      ctx.fillText(String(subtitle || '').slice(0, 44), w / 2, 120);

      const qrSize = 300;
      ctx.drawImage(img, (w - qrSize) / 2, 140, qrSize, qrSize);

      ctx.fillStyle = '#475569';
      ctx.font = '600 14px "Kantumruy Pro", sans-serif';
      ctx.fillText('Scan ដោយកាមេរ៉ាទូរស័ព្ទ ដើម្បីចូលប្រព័ន្ធភ្លាមៗ', w / 2, 476);

      const link = document.createElement('a');
      link.download = filename || 'sms_qr_login.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.onerror = () => {
      const link = document.createElement('a');
      link.href = imgSrc;
      link.download = filename || 'sms_qr_login.png';
      link.target = '_blank';
      link.click();
    };
    img.src = imgSrc;
  }

  function printQrCards(cards, pageTitle = 'កាត QR Code ចូលប្រព័ន្ធ SMS') {
    if (!Array.isArray(cards) || !cards.length) return;
    const win = window.open('', '_blank', 'width=960,height=780');
    if (!win) {
      if (window.app) window.app.showToast('សូមអនុញ្ញាត Pop-up ដើម្បីបោះពុម្ព QR Code!', 'warning');
      return;
    }
    const cardsHtml = cards.map(c => `
      <div class="qr-card">
        <div class="qr-school">ប្រព័ន្ធគ្រប់គ្រងពិន្ទុសិស្ស (SMS)</div>
        <div class="qr-name">${esc(c.title)}</div>
        <div class="qr-sub">${esc(c.subtitle)}</div>
        <img class="qr-img" src="${c.imgSrc}" alt="QR" />
        <div class="qr-hint">${esc(c.hint || 'Scan ដោយទូរស័ព្ទ ដើម្បីចូលប្រព័ន្ធភ្លាមៗ')}</div>
      </div>
    `).join('');

    win.document.write(`<!DOCTYPE html>
<html lang="km">
<head>
  <meta charset="UTF-8" />
  <title>${esc(pageTitle)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 14mm 10mm; font-family: 'Kantumruy Pro', sans-serif; background: #f8fafc; color: #0f172a; }
    .print-bar { display: flex; justify-content: space-between; align-items: center; max-width: 900px; margin: 0 auto 14px; padding: 10px 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; }
    .print-btn { background: #4f46e5; color: #fff; border: none; border-radius: 8px; padding: 8px 18px; font-family: inherit; font-weight: 700; cursor: pointer; }
    .grid { display: grid; grid-template-columns: repeat(${cards.length === 1 ? 1 : 3}, minmax(0, 1fr)); gap: 12px; max-width: ${cards.length === 1 ? '320px' : '900px'}; margin: 0 auto; }
    .qr-card { background: #fff; border: 1.5px dashed #94a3b8; border-radius: 12px; padding: 12px 10px; text-align: center; break-inside: avoid; page-break-inside: avoid; }
    .qr-school { font-size: 11px; font-weight: 700; color: #4f46e5; margin-bottom: 3px; }
    .qr-name { font-size: 14px; font-weight: 700; color: #0f172a; margin-bottom: 2px; }
    .qr-sub { font-size: 11px; color: #475569; margin-bottom: 8px; }
    .qr-img { width: ${cards.length === 1 ? '210px' : '155px'}; height: ${cards.length === 1 ? '210px' : '155px'}; display: block; margin: 0 auto 6px; }
    .qr-hint { font-size: 10.5px; color: #334155; font-weight: 600; }
    @media print {
      body { background: #fff; padding: 6mm; }
      .print-bar { display: none; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <strong>${esc(pageTitle)} (${cards.length} កាត)</strong>
    <button class="print-btn" onclick="window.print()">🖨️ បោះពុម្ព (Print)</button>
  </div>
  <div class="grid">${cardsHtml}</div>
</body>
</html>`);
    win.document.close();
  }

  function printBatchTeacherQrCards() {
    const app = window.app;
    const allAccounts = (app && Array.isArray(app.userAccounts)) ? app.userAccounts : [];
    let targets = selectedAccountIds.size > 0
      ? allAccounts.filter(a => a && selectedAccountIds.has(a.id) && a.isActive !== false)
      : allAccounts.filter(a => a && a.isActive !== false);

    if (!targets.length) {
      if (app) app.showToast('មិនមានគណនីដំណើរការសម្រាប់បង្កើត QR Code ទេ!', 'warning');
      return;
    }

    let generatedCount = 0;
    const base = getQrBaseUrl();
    const cards = targets.map(acc => {
      const had = Boolean(acc.qrToken && String(acc.qrToken).trim().length >= 12);
      const token = ensureAccountQrToken(acc, false);
      if (!had) generatedCount++;
      const grp = (Array.isArray(acc.roleGroupNames) && acc.roleGroupNames.length)
        ? acc.roleGroupNames.join(', ')
        : (acc.role === 'admin' ? 'Admin' : 'Teacher');
      const url = `${base}/mobile.html?qr=${encodeURIComponent(token)}`;
      return {
        title: acc.displayName || acc.username,
        subtitle: `អត្តលេខ: ${acc.teacherId || acc.username} • ${grp}`,
        imgSrc: buildQrDataUrl(url, 200),
        hint: 'Scan ដើម្បីចូលគណនីភ្លាមៗ'
      };
    });

    if (generatedCount > 0) {
      persistAccounts();
    }
    printQrCards(cards, 'កាត QR Code ចូលប្រព័ន្ធគ្រូ (Auto-Login)');
  }

  function exportAccountsCsv() {
    const app = window.app;
    const accounts = (app && app.userAccounts) || [];
    const header = ['#', 'អត្តលេខ/Username', 'ឈ្មោះ', 'ក្រុមអ្នកប្រើប្រាស់', 'ថ្នាក់បន្ទុក', 'ស្ថានភាព'];
    const lines = [header.join(',')];
    accounts.forEach((a, i) => {
      const grp = (a.roleGroupNames || [a.role]).join(' / ');
      const cls = (a.assignedClasses || []).join(' ');
      lines.push([i + 1, `"${a.username || ''}"`, `"${a.displayName || ''}"`, `"${grp}"`, `"${cls}"`, a.isActive !== false ? 'ដំណើរការ' : 'បិទ'].join(','));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `teacher_accounts_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  function wirePanelEvents() {
    const tabTeachers = document.getElementById('sisAccTabTeachers');
    const tabRoles = document.getElementById('sisAccTabRoles');
    const tabActive = document.getElementById('sisAccTabActive');
    const tabUsage = document.getElementById('sisAccTabUsage');
    const viewTeachers = document.getElementById('sisAccViewTeachers');
    const viewRoles = document.getElementById('sisAccViewRoles');
    const viewActive = document.getElementById('sisAccViewActive');
    const viewUsage = document.getElementById('sisAccViewUsage');

    const switchTab = (t) => {
      activeTab = t;
      viewTeachers.style.display = (t === 'accounts') ? 'block' : 'none';
      viewRoles.style.display = (t === 'roles') ? 'block' : 'none';
      if (viewActive) viewActive.style.display = (t === 'active') ? 'block' : 'none';
      if (viewUsage) viewUsage.style.display = (t === 'usage') ? 'block' : 'none';
      tabTeachers.className = t === 'accounts' ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
      tabRoles.className = t === 'roles' ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
      if (tabActive) tabActive.className = t === 'active' ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
      if (tabUsage) tabUsage.className = t === 'usage' ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
      if (t === 'accounts') renderTeacherAccountsTable();
      else if (t === 'roles') renderRoleGroupsTable();
      else if (t === 'active' && window.SMSActivePresence) {
        window.SMSActivePresence.renderIntoContainer('sisAccViewActive');
        window.SMSActivePresence.fetchPresenceFromCloud();
      } else if (t === 'usage' && window.SMSActivePresence) {
        window.SMSActivePresence.renderUsageTab('sisAccViewUsage');
        window.SMSActivePresence.refreshUsageData('sisAccViewUsage');
      }
    };

    tabTeachers.addEventListener('click', () => switchTab('accounts'));
    tabRoles.addEventListener('click', () => switchTab('roles'));
    if (tabActive) tabActive.addEventListener('click', () => switchTab('active'));
    if (tabUsage) tabUsage.addEventListener('click', () => switchTab('usage'));

    document.getElementById('btnSisAccSearch').addEventListener('click', renderTeacherAccountsTable);
    document.getElementById('sisAccFilterSearch').addEventListener('keydown', e => { if (e.key === 'Enter') renderTeacherAccountsTable(); });
    ['sisAccFilterSpec', 'sisAccFilterStatus', 'sisAccFilterNew'].forEach(id => {
      document.getElementById(id).addEventListener('change', renderTeacherAccountsTable);
    });

    document.getElementById('sisAccSelectAll').addEventListener('change', (e) => {
      const chks = document.querySelectorAll('.sis-acc-row-chk:not(:disabled)');
      chks.forEach(c => {
        c.checked = e.target.checked;
        if (c.checked) selectedAccountIds.add(c.dataset.id);
        else selectedAccountIds.delete(c.dataset.id);
      });
    });

    document.getElementById('btnSisQrGeneral').addEventListener('click', openGeneralQrModal);
    document.getElementById('btnSisQrPrintBatch').addEventListener('click', printBatchTeacherQrCards);
    document.getElementById('btnSisAccExport').addEventListener('click', exportAccountsCsv);

    // Wire QR Modal events
    const closeQrModal = () => {
      const m = document.getElementById('sisQrModal');
      if (m) m.style.display = 'none';
    };
    document.getElementById('btnCloseSisQrModal').addEventListener('click', closeQrModal);
    document.getElementById('sisQrModal').addEventListener('click', (e) => {
      if (e.target.id === 'sisQrModal') closeQrModal();
    });
    document.getElementById('btnApplySisQrBaseUrl').addEventListener('click', () => {
      const inp = document.getElementById('sisQrBaseUrlInput');
      if (inp) saveQrBaseUrl(inp.value);
      renderQrModalContent();
      if (window.app) window.app.showToast('បានធ្វើបច្ចុប្បន្នភាពអាសយដ្ឋាន QR Code!', 'success');
    });
    document.getElementById('btnCopySisQrUrl').addEventListener('click', async () => {
      const urlInp = document.getElementById('sisQrFullUrlInput');
      const val = urlInp ? urlInp.value : '';
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        if (window.app) window.app.showToast('បានចម្លងតំណភ្ជាប់ QR Code រួចរាល់!', 'success');
      } catch (_) {
        if (urlInp) { urlInp.select(); document.execCommand('copy'); }
        if (window.app) window.app.showToast('បានចម្លងតំណភ្ជាប់ QR Code រួចរាល់!', 'success');
      }
    });
    document.getElementById('btnDownloadSisQrPng').addEventListener('click', () => {
      if (!activeQrContext) return;
      const url = buildQrUrlForContext(activeQrContext);
      const title = document.getElementById('sisQrPersonName')?.textContent || 'SMS Login';
      const sub = document.getElementById('sisQrPersonSub')?.textContent || '';
      const safeName = activeQrContext.mode === 'general'
        ? 'SMS_System_Login_QR.png'
        : `QR_${(title || 'teacher').replace(/[^\w\u1780-\u17FF-]+/g, '_')}.png`;
      downloadQrCardPng(title, sub, url, safeName);
    });
    document.getElementById('btnPrintSisQrSingle').addEventListener('click', () => {
      if (!activeQrContext) return;
      const url = buildQrUrlForContext(activeQrContext);
      const title = document.getElementById('sisQrPersonName')?.textContent || 'SMS Login';
      const sub = document.getElementById('sisQrPersonSub')?.textContent || '';
      const hint = document.getElementById('sisQrHintText')?.textContent || '';
      printQrCards([{ title, subtitle: sub, imgSrc: buildQrDataUrl(url, 260), hint }], title);
    });
    document.getElementById('btnRegenSisQrToken').addEventListener('click', () => {
      if (!activeQrContext || activeQrContext.mode !== 'account') return;
      const app = window.app;
      const acc = (app && app.userAccounts || []).find(a => a.id === activeQrContext.accountId);
      if (!acc) return;
      ensureAccountQrToken(acc, true);
      persistAccounts();
      renderQrModalContent();
      if (app) app.showToast('បានបង្កើត QR Code ថ្មីជោគជ័យ! (QR ចាស់ត្រូវបានបិទ)', 'success');
    });
    document.getElementById('btnSisAccAutoGen').addEventListener('click', autoGenerateAllTeacherAccounts);
    document.getElementById('btnSisAccCreate').addEventListener('click', () => openAccountModal(''));

    document.getElementById('btnSisAccResetPass').addEventListener('click', () => {
      const app = window.app;
      if (!canResetPasswords()) {
        if (app) app.showToast('មានតែគណនី Admin (admin) តែមួយគត់ដែលមានសិទ្ធិកំណត់លេខសំងាត់ឡើងវិញ!', 'error');
        return;
      }
      if (!selectedAccountIds.size) {
        if (app) app.showToast('សូមធីកជ្រើសគណនីគ្រូជាមុនសិន!', 'warning');
        return;
      }
      let count = 0;
      (app.userAccounts || []).forEach(acc => {
        if (selectedAccountIds.has(acc.id)) {
          if (String(acc.username || '').trim().toLowerCase() === 'admin') return;
          acc.passwordHash = hashPass(acc.username, '123456');
          acc.isDefaultPassword = true;
          acc.updatedAt = new Date().toISOString();
          count++;
        }
      });
      if (count === 0) {
        app.showToast('មិនអាចកំណត់លេខសំងាត់គណនី admin ទៅ 123456 តាមប៊ូតុងនេះបានទេ (សូមប្រើមុខងារប្តូរពាក្យសម្ងាត់ផ្ទាល់ខ្លួន)!', 'warning');
        return;
      }
      persistAccounts();
      selectedAccountIds.clear();
      renderTeacherAccountsTable();
      app.showToast(`កំណត់លេខសំងាត់ឡើងវិញ (123456) ចំនួន ${count} គណនី ជោគជ័យ!`, 'success');
    });

    document.getElementById('btnSisAccBulkDelete').addEventListener('click', () => {
      if (!selectedAccountIds.size) {
        if (window.app) window.app.showToast('សូមធីកជ្រើសគណនីត្រូវលុបជាមុនសិន!', 'warning');
        return;
      }
      const app = window.app;
      app.userAccounts = (app.userAccounts || []).filter(a => a.username === 'admin' || !selectedAccountIds.has(a.id));
      selectedAccountIds.clear();
      persistAccounts();
      renderTeacherAccountsTable();
      app.showToast('លុបគណនីដែលបានជ្រើសរើសជោគជ័យ!', 'success');
    });

    // Role Group Modal events
    document.getElementById('btnSisRoleAdd').addEventListener('click', () => openRoleGroupModal(''));
    const closeRg = () => { document.getElementById('sisRoleGroupModal').style.display = 'none'; };
    document.getElementById('btnCloseSisRoleModal').addEventListener('click', closeRg);
    document.getElementById('btnCancelSisRoleModal').addEventListener('click', closeRg);
    document.getElementById('btnSaveSisRoleModal').addEventListener('click', () => {
      const name = document.getElementById('sisRgNameInput').value.trim();
      const desc = document.getElementById('sisRgDescInput').value.trim();
      if (!name) {
        if (window.app) window.app.showToast('សូមបញ្ចូលឈ្មោះក្រុមតួនាទី!', 'warning');
        return;
      }
      const perms = Array.from(document.querySelectorAll('#sisRgPermTree .sis-perm-child:checked')).map(c => c.value);
      if (editingRoleGroupId) {
        const idx = roleGroups.findIndex(r => r.id === editingRoleGroupId);
        if (idx >= 0) roleGroups[idx] = { ...roleGroups[idx], name, description: desc, permissions: perms };
      } else {
        roleGroups.push({ id: `rg_${Date.now()}`, name, description: desc, baseRole: perms.includes('manage_accounts') ? 'admin' : 'homeroom_teacher', permissions: perms });
      }
      saveRoleGroups();
      closeRg();
      renderRoleGroupsTable();
      if (window.app) window.app.showToast('រក្សាទុកក្រុមតួនាទីជោគជ័យ!', 'success');
    });

    // Account Edit Modal events
    const closeAcc = () => { document.getElementById('sisAccEditModal').style.display = 'none'; };
    document.getElementById('btnCloseSisAccModal').addEventListener('click', closeAcc);
    document.getElementById('btnCancelSisAccModal').addEventListener('click', closeAcc);
    document.getElementById('sisAccTeacherPick').addEventListener('change', (e) => {
      const tid = e.target.value;
      if (!tid) return;
      const t = getTeachersList().find(x => String(x.id) === String(tid));
      if (t) {
        document.getElementById('sisAccNameInput').value = t.khmerName || t.id;
        document.getElementById('sisAccUserInput').value = t.id;
        const hr = getTeacherHomeroomClasses(t.id);
        document.getElementById('sisAccClassesInput').value = hr.join(', ');
      }
    });
    document.getElementById('btnSaveSisAccModal').addEventListener('click', () => {
      const app = window.app;
      const name = document.getElementById('sisAccNameInput').value.trim();
      const username = document.getElementById('sisAccUserInput').value.trim();
      const pass = document.getElementById('sisAccPassInput').value;
      const teacherId = document.getElementById('sisAccTeacherPick').value.trim();
      const classes = document.getElementById('sisAccClassesInput').value.split(',').map(s => s.trim()).filter(Boolean);
      const isActive = document.getElementById('sisAccActiveChk').checked;
      const pickedGroups = Array.from(document.querySelectorAll('#sisAccRoleChecks .sis-acc-rg-chk:checked')).map(c => c.value);
      if (!name || !username) {
        app.showToast('សូមបញ្ចូលឈ្មោះ និង Username / អត្តលេខ!', 'warning');
        return;
      }
      const isAdminGroup = pickedGroups.some(g => /admin|right manager|director/i.test(g));
      const now = new Date().toISOString();
      if (!Array.isArray(app.userAccounts)) app.userAccounts = [];

      if (editingAccountId) {
        const acc = app.userAccounts.find(a => a.id === editingAccountId);
        if (acc) {
          acc.displayName = name;
          acc.username = username;
          acc.teacherId = teacherId || acc.teacherId || '';
          acc.assignedClasses = classes;
          acc.roleGroupNames = pickedGroups.length ? pickedGroups : ['Teacher'];
          acc.role = isAdminGroup ? 'admin' : (classes.length > 0 ? 'homeroom_teacher' : 'subject_teacher');
          acc.isActive = isActive;
          if (pass) {
            if (!canResetPasswords()) {
              app.showToast('មានតែគណនី Admin (admin) តែមួយគត់ដែលមានសិទ្ធិ Reset ឬប្ដូរពាក្យសម្ងាត់អ្នកប្រើប្រាស់ផ្សេង!', 'error');
              return;
            }
            acc.passwordHash = hashPass(username, pass);
            acc.isDefaultPassword = (pass === '123456') || (username.toLowerCase() === 'admin' && pass === 'admin123');
          }
          acc.updatedAt = now;
        }
      } else {
        app.userAccounts.push({
          id: `usr_${Date.now()}`,
          username,
          passwordHash: hashPass(username, pass || '123456'),
          displayName: name,
          role: isAdminGroup ? 'admin' : (classes.length > 0 ? 'homeroom_teacher' : 'subject_teacher'),
          roleGroupNames: pickedGroups.length ? pickedGroups : ['Teacher'],
          teacherId: teacherId || username,
          assignedClasses: classes,
          isActive,
          isDefaultPassword: !pass || pass === '123456' || (username.toLowerCase() === 'admin' && pass === 'admin123'),
          createdAt: now,
          updatedAt: now
        });
      }
      persistAccounts();
      closeAcc();
      renderTeacherAccountsTable();
      app.showToast('រក្សាទុកគណនីគ្រូជោគជ័យ!', 'success');
    });
  }

  function initSisAccountManager() {
    loadRoleGroups();
    buildPanelShell();

    // Hook into ScoreManagementApp.renderUserAccountsView so opening the menu always renders the SIS UI
    const hookRender = () => {
      if (window.ScoreManagementApp && window.ScoreManagementApp.prototype) {
        window.ScoreManagementApp.prototype.renderUserAccountsView = function () {
          if (activeTab === 'accounts') renderTeacherAccountsTable();
          else renderRoleGroupsTable();
        };
      }
      if (window.app) {
        window.app.renderUserAccountsView = function () {
          if (activeTab === 'accounts') renderTeacherAccountsTable();
          else renderRoleGroupsTable();
        };
      }
    };
    hookRender();
    setTimeout(hookRender, 300);

    const btnOpen = document.getElementById('btnOpenUserAccountsModal');
    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        setTimeout(() => {
          if (activeTab === 'accounts') renderTeacherAccountsTable();
          else renderRoleGroupsTable();
          // Ensure latest teacher_management_meta & phones are synced to Cloud for Mobile SIS
          if (getTeachersList().length > 0) {
            pushMetaToCloud('teacher_management_meta', buildSlimTeacherManagementMeta());
          }
        }, 60);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initSisAccountManager);
})();
