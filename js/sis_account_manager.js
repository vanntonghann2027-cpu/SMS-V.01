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
    pushMetaToCloud('user_accounts_meta', app.userAccounts || []);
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
                  <th style="padding:0.65rem; text-align:center; width:72px;">សកម្មភាព</th>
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
          <td style="padding:0.65rem; text-align:center;">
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
    const viewTeachers = document.getElementById('sisAccViewTeachers');
    const viewRoles = document.getElementById('sisAccViewRoles');

    const switchTab = (t) => {
      activeTab = t;
      viewTeachers.style.display = (t === 'accounts') ? 'block' : 'none';
      viewRoles.style.display = (t === 'roles') ? 'block' : 'none';
      tabTeachers.className = t === 'accounts' ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
      tabRoles.className = t === 'roles' ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
      if (t === 'accounts') renderTeacherAccountsTable();
      else renderRoleGroupsTable();
    };

    tabTeachers.addEventListener('click', () => switchTab('accounts'));
    tabRoles.addEventListener('click', () => switchTab('roles'));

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

    document.getElementById('btnSisAccExport').addEventListener('click', exportAccountsCsv);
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
