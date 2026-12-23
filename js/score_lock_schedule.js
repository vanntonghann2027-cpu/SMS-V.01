/* ==========================================================================
   SMS Cambodia - Admin Score Lock & Validity Date Schedule (SIS Style)
   Allows Admin to lock/unlock and set start/end validity dates per
   Class x Subject x Month, and syncs directly to Supabase `sms_app_state`
   under key `score_lock_schedule_meta` for instant enforcement on Mobile!
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'sms_score_lock_schedule_v1';

  const SEMESTERS = {
    sem1: {
      label: 'ឆមាសទី ១',
      periods: [
        { key: 'm11', label: 'វិច្ឆិកា' },
        { key: 'm12', label: 'ធ្នូ' },
        { key: 'm01', label: 'មករា' },
        { key: 'm02', label: 'កុម្ភៈ' },
        { key: 'sem1_exam', label: 'ប្រឡងឆមាស១' }
      ]
    },
    sem2: {
      label: 'ឆមាសទី ២',
      periods: [
        { key: 'm04', label: 'មេសា' },
        { key: 'm05', label: 'ឧសភា' },
        { key: 'm06', label: 'មិថុនា' },
        { key: 'sem2_exam', label: 'ប្រឡងឆមាស២' }
      ]
    }
  };

  let scheduleData = { byClass: {}, secretScoreEntryEnabled: true, updatedAt: '' };
  let activeSemester = 'sem1';

  function isSecretScoreEntryEnabled() {
    return scheduleData.secretScoreEntryEnabled !== false;
  }

  function updateSecretScoreToggleUI() {
    const enabled = isSecretScoreEntryEnabled();

    // 1. Modal toggle bar
    const bar = document.getElementById('slsSecretEntryToggleBar');
    const icon = document.getElementById('slsSecretEntryIcon');
    const desc = document.getElementById('slsSecretEntryStatusDesc');
    const modalBtn = document.getElementById('btnToggleSecretScoreEntryModal');
    if (bar) {
      bar.style.background = enabled ? '#f0fdf4' : '#fef2f2';
      bar.style.borderColor = enabled ? '#86efac' : '#fca5a5';
    }
    if (icon) {
      icon.style.background = enabled ? '#dcfce7' : '#fee2e2';
      icon.style.color = enabled ? '#15803d' : '#dc2626';
      icon.innerHTML = enabled ? '<i class="ri-key-2-line"></i>' : '<i class="ri-lock-2-fill"></i>';
    }
    if (desc) {
      desc.style.color = enabled ? '#15803d' : '#b91c1c';
      desc.textContent = enabled
        ? '● កំពុងបើក — លោកគ្រូ អ្នកគ្រូអាចបញ្ចូលពិន្ទុតាមអក្សរសម្ងាត់បាន'
        : '● បានបិទ — បិទមិនឲ្យគ្រូបញ្ចូលពិន្ទុតាមអក្សរសម្ងាត់ (មានតែ Admin)';
    }
    if (modalBtn) {
      modalBtn.style.background = enabled ? '#dc2626' : '#16a34a';
      modalBtn.style.color = '#fff';
      modalBtn.innerHTML = enabled
        ? '<i class="ri-lock-2-fill"></i> <span>បិទការបញ្ចូលតាមអក្សរសម្ងាត់</span>'
        : '<i class="ri-lock-unlock-line"></i> <span>បើកការបញ្ចូលតាមអក្សរសម្ងាត់</span>';
    }

    // 2. Quick toggle button inside Secret Code Score Entry view (Admin only)
    const quickBtn = document.getElementById('btnToggleSecretScoreEntryQuick');
    if (quickBtn) {
      quickBtn.style.background = enabled ? '#f0fdf4' : '#fef2f2';
      quickBtn.style.color = enabled ? '#15803d' : '#dc2626';
      quickBtn.style.border = enabled ? '1.5px solid #86efac' : '1.5px solid #fca5a5';
      quickBtn.innerHTML = enabled
        ? '<i class="ri-lock-unlock-line"></i> <span>អក្សរសម្ងាត់៖ កំពុងបើក (ចុចដើម្បីបិទ)</span>'
        : '<i class="ri-lock-2-fill"></i> <span>អក្សរសម្ងាត់៖ បានបិទ (ចុចដើម្បីបើក)</span>';
    }
  }

  async function setSecretScoreEntryEnabled(enabled) {
    const app = window.app;
    if (app && typeof app.isAdminUser === 'function' && !app.isAdminUser()) {
      app.showToast('មានតែ Admin ប៉ុណ្ណោះដែលអាចបិទ ឬ បើកការបញ្ចូលពិន្ទុដោយអក្សរសម្ងាត់បាន!', 'error');
      return false;
    }
    scheduleData.secretScoreEntryEnabled = Boolean(enabled);
    saveLocalSchedule();
    updateSecretScoreToggleUI();
    if (app && typeof app.applySidebarPermissions === 'function' && typeof app.getCurrentUserAccount === 'function') {
      const u = app.getCurrentUserAccount();
      if (u) app.applySidebarPermissions(u);
    }
    const ok = await pushScheduleToCloud();
    if (app && typeof app.showToast === 'function') {
      const msg = scheduleData.secretScoreEntryEnabled
        ? 'បានបើកការបញ្ចូលពិន្ទុដោយអក្សរសម្ងាត់ (Desktop & Mobile) ជោគជ័យ!'
        : 'បានបិទការបញ្ចូលពិន្ទុដោយអក្សរសម្ងាត់ (Desktop & Mobile) ជោគជ័យ!';
      app.showToast(ok ? msg : `${msg} (រក្សាទុកក្នុងម៉ាស៊ីន)`, scheduleData.secretScoreEntryEnabled ? 'success' : 'warning');
    }
    return true;
  }

  function loadLocalSchedule() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object' && raw.byClass) {
        scheduleData = { secretScoreEntryEnabled: true, ...raw };
      }
    } catch (_) {}
    return scheduleData;
  }

  function saveLocalSchedule() {
    try {
      scheduleData.updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scheduleData));
    } catch (_) {}
  }

  async function pullScheduleFromCloud() {
    if (!window.app || typeof window.app.supabaseFetch !== 'function') return;
    const cfg = window.app.getSupabaseConfig();
    if (!cfg || !cfg.url || !cfg.key) return;
    try {
      const res = await window.app.supabaseFetch(
        '/rest/v1/sms_app_state?key=eq.score_lock_schedule_meta&select=value',
        { method: 'GET' },
        cfg
      );
      if (res && res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0] && rows[0].value && rows[0].value.byClass) {
          scheduleData = { secretScoreEntryEnabled: true, ...rows[0].value };
          saveLocalSchedule();
          updateSecretScoreToggleUI();
          if (window.app && typeof window.app.applySidebarPermissions === 'function' && typeof window.app.getCurrentUserAccount === 'function') {
            const u = window.app.getCurrentUserAccount();
            if (u) window.app.applySidebarPermissions(u);
          }
        }
      }
    } catch (e) {
      console.warn('pullScheduleFromCloud warning:', e);
    }
  }

  async function pushScheduleToCloud() {
    if (!window.app || typeof window.app.supabaseFetch !== 'function') return false;
    const cfg = window.app.getSupabaseConfig();
    if (!cfg || !cfg.url || !cfg.key) return false;
    const nowIso = new Date().toISOString();
    scheduleData.updatedAt = nowIso;
    try {
      const res = await window.app.supabaseFetch('/rest/v1/sms_app_state?on_conflict=key', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{
          key: 'score_lock_schedule_meta',
          value: scheduleData,
          updated_at: nowIso
        }])
      }, cfg);
      if (res && res.ok) return true;
      const patchRes = await window.app.supabaseFetch('/rest/v1/sms_app_state?key=eq.score_lock_schedule_meta', {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({ value: scheduleData, updated_at: nowIso })
      }, cfg);
      return Boolean(patchRes && patchRes.ok);
    } catch (e) {
      console.warn('pushScheduleToCloud warning:', e);
      return false;
    }
  }

  function getClassesForGrade(gradeKey) {
    const app = window.app;
    if (!app) return [];
    const set = new Set();
    const gNumMatch = String(gradeKey || '').match(/grade_(\d+)/);
    const gNum = gNumMatch ? gNumMatch[1] : '';
    const isSoc = String(gradeKey || '').endsWith('_soc');
    const isSci = String(gradeKey || '').endsWith('_sci');

    // From classSections
    if (Array.isArray(app.classSections)) {
      app.classSections.forEach(cs => {
        const name = String(cs.name || cs.className || cs || '').trim();
        if (!name) return;
        if (cs.gradeKey && cs.gradeKey === gradeKey) {
          set.add(name);
        } else if (gNum && name.startsWith(gNum)) {
          const ct = String(cs.classType || '').toLowerCase();
          if (isSoc && !(/soc|សង្គម|ss/.test(ct))) return;
          if (isSci && (/soc|សង្គម|ss/.test(ct))) return;
          set.add(name);
        }
      });
    }

    // From students list
    if (Array.isArray(app.students)) {
      app.students.forEach(st => {
        if (!st || st.isDeleted) return;
        const cls = String(st.class || st.className || '').trim();
        if (!cls) return;
        if (typeof app.studentMatchesGrade === 'function' && app.studentMatchesGrade(st, gradeKey)) {
          set.add(cls);
        }
      });
    }

    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }

  function getSubjectsForGrade(gradeKey) {
    const app = window.app;
    if (app && app.curriculumConfigs && Array.isArray(app.curriculumConfigs[gradeKey]) && app.curriculumConfigs[gradeKey].length > 0) {
      return app.curriculumConfigs[gradeKey]
        .filter(s => s && s.enabled !== false)
        .map(s => ({ code: s.code, name: s.name || s.code }));
    }
    return [
      { code: 'kh', name: 'ភាសាខ្មែរ' },
      { code: 'math', name: 'គណិតវិទ្យា' },
      { code: 'phy', name: 'រូបវិទ្យា' },
      { code: 'chem', name: 'គីមីវិទ្យា' },
      { code: 'bio', name: 'ជីវវិទ្យា' },
      { code: 'hist', name: 'ប្រវត្តិវិទ្យា' },
      { code: 'geo', name: 'ភូមិវិទ្យា' },
      { code: 'moral', name: 'សីលធម៌-ពលរដ្ឋ' },
      { code: 'earth', name: 'ផែនដីវិទ្យា' },
      { code: 'eng', name: 'ភាសាអង់គ្លេស' }
    ];
  }

  function getRule(className, subCode, periodKey) {
    const r = scheduleData.byClass?.[className]?.[subCode]?.[periodKey];
    if (r && typeof r === 'object') {
      return {
        locked: Boolean(r.locked),
        startDate: r.startDate || '',
        endDate: r.endDate || ''
      };
    }
    // Default locked until Admin explicitly unlocks and sets start/end dates
    return { locked: true, startDate: '', endDate: '' };
  }

  function setRule(className, subCode, periodKey, patch) {
    if (!scheduleData.byClass) scheduleData.byClass = {};
    if (!scheduleData.byClass[className]) scheduleData.byClass[className] = {};
    if (!scheduleData.byClass[className][subCode]) scheduleData.byClass[className][subCode] = {};
    const prev = getRule(className, subCode, periodKey);
    scheduleData.byClass[className][subCode][periodKey] = { ...prev, ...patch };
  }

  function renderMatrixTable() {
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    const headEl = document.getElementById('slsTableHead');
    const bodyEl = document.getElementById('slsTableBody');
    if (!gradeEl || !classEl || !headEl || !bodyEl) return;

    const gradeKey = gradeEl.value || 'grade_9';
    const className = classEl.value || '';
    const sem = SEMESTERS[activeSemester] || SEMESTERS.sem1;
    const subjects = getSubjectsForGrade(gradeKey);

    headEl.innerHTML = `
      <tr>
        <th rowspan="2" style="width:48px; text-align:center;">ល.រ</th>
        <th rowspan="2" style="min-width:150px;">មុខវិជ្ជា</th>
        <th colspan="${sem.periods.length}" style="text-align:center; background:#eff6ff; color:#1e40af;">${sem.label}</th>
      </tr>
      <tr>
        ${sem.periods.map(p => `<th style="text-align:center; min-width:175px;">${p.label}</th>`).join('')}
      </tr>
    `;

    if (!className) {
      bodyEl.innerHTML = `<tr><td colspan="${sem.periods.length + 2}" style="text-align:center; padding:1.5rem; color:#64748b;">មិនទាន់មានថ្នាក់រៀនក្នុងកម្រិតនេះទេ។</td></tr>`;
      return;
    }

    bodyEl.innerHTML = subjects.map((sub, idx) => `
      <tr>
        <td style="text-align:center; font-weight:700;">${idx + 1}</td>
        <td style="font-weight:700; color:#0f172a;">${sub.name}</td>
        ${sem.periods.map(p => {
          const rule = getRule(className, sub.code, p.key);
          const lockColor = rule.locked ? '#dc2626' : '#16a34a';
          const lockBg = rule.locked ? '#fef2f2' : '#f0fdf4';
          const lockIcon = rule.locked ? 'ri-lock-2-fill' : 'ri-lock-unlock-line';
          const lockTitle = rule.locked ? 'បានចាក់សោ (ចុចដើម្បីបើក)' : 'កំពុងបើក (ចុចដើម្បីចាក់សោ)';
          return `
            <td style="padding:0.4rem;">
              <div style="display:flex; flex-direction:column; gap:0.25rem; background:${lockBg}; border:1px solid ${rule.locked ? '#fca5a5' : '#bbf7d0'}; border-radius:8px; padding:0.35rem;">
                <button type="button" class="sls-lock-toggle" data-sub="${sub.code}" data-period="${p.key}"
                  title="${lockTitle}"
                  style="display:inline-flex; align-items:center; justify-content:center; gap:0.3rem; border:none; background:transparent; color:${lockColor}; font-weight:700; font-size:0.76rem; cursor:pointer; font-family:inherit; padding:0.15rem 0;">
                  <i class="${lockIcon}" style="font-size:0.95rem;"></i>
                  <span>${rule.locked ? 'បានចាក់សោ' : 'បើកបញ្ចូលពិន្ទុ'}</span>
                </button>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.2rem;">
                  <input type="date" class="sls-date-start" data-sub="${sub.code}" data-period="${p.key}" value="${rule.startDate}" title="ថ្ងៃចាប់ផ្ដើម"
                    style="font-size:0.68rem; padding:0.15rem 0.2rem; border:1px solid #cbd5e1; border-radius:5px; width:100%;" />
                  <input type="date" class="sls-date-end" data-sub="${sub.code}" data-period="${p.key}" value="${rule.endDate}" title="ថ្ងៃផុតកំណត់"
                    style="font-size:0.68rem; padding:0.15rem 0.2rem; border:1px solid #cbd5e1; border-radius:5px; width:100%;" />
                </div>
              </div>
            </td>
          `;
        }).join('')}
      </tr>
    `).join('');

    bodyEl.querySelectorAll('.sls-lock-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = btn.dataset.sub;
        const period = btn.dataset.period;
        const cur = getRule(className, sub, period);
        setRule(className, sub, period, { locked: !cur.locked });
        renderMatrixTable();
      });
    });

    bodyEl.querySelectorAll('.sls-date-start').forEach(inp => {
      inp.addEventListener('change', () => {
        setRule(className, inp.dataset.sub, inp.dataset.period, { startDate: inp.value });
      });
    });

    bodyEl.querySelectorAll('.sls-date-end').forEach(inp => {
      inp.addEventListener('change', () => {
        setRule(className, inp.dataset.sub, inp.dataset.period, { endDate: inp.value });
      });
    });
  }

  function populateClassDropdown() {
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    if (!gradeEl || !classEl) return;
    const classes = getClassesForGrade(gradeEl.value);
    classEl.innerHTML = classes.length
      ? classes.map(c => `<option value="${c}">${c}</option>`).join('')
      : '<option value="">គ្មានថ្នាក់</option>';
    renderMatrixTable();
  }

  function applyBulkLock(lockedVal) {
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    if (!gradeEl || !classEl || !classEl.value) return;
    const sem = SEMESTERS[activeSemester] || SEMESTERS.sem1;
    const subjects = getSubjectsForGrade(gradeEl.value);
    subjects.forEach(sub => {
      sem.periods.forEach(p => {
        setRule(classEl.value, sub.code, p.key, { locked: lockedVal });
      });
    });
    renderMatrixTable();
  }

  async function handleSaveSchedule() {
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    const applyAllEl = document.getElementById('slsApplyAllSameGrade');
    const saveBtn = document.getElementById('btnSaveScoreLockSchedule');
    if (!gradeEl || !classEl || !classEl.value) return;

    const sourceClass = classEl.value;
    if (applyAllEl && applyAllEl.checked) {
      const siblingClasses = getClassesForGrade(gradeEl.value);
      const sourceObj = JSON.parse(JSON.stringify(scheduleData.byClass[sourceClass] || {}));
      siblingClasses.forEach(cls => {
        scheduleData.byClass[cls] = JSON.parse(JSON.stringify(sourceObj));
      });
    }

    saveLocalSchedule();
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<i class="ri-loader-4-line"></i> កំពុងរក្សាទុក...';
    }
    try {
      await pushScheduleToCloud();
      if (window.app && typeof window.app.showToast === 'function') {
        window.app.showToast('រក្សាទុកការកំណត់ចាក់សោពិន្ទុជោគជ័យ!', 'success');
      }
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = '<i class="ri-save-line"></i> រក្សាទុក';
      }
    }
  }

  const SUB_LOCK_ALIASES = {
    kh_dict: ['kh_dict', 'kh'],
    kh_essay: ['kh_essay', 'kh'],
    hist: ['hist', 'his'],
    his: ['his', 'hist'],
    civics: ['civics', 'moral'],
    moral: ['moral', 'civics'],
    lag: ['lag', 'eng'],
    eng: ['eng', 'lag']
  };

  function getSubjectLockStatus(className, subCode, periodKey, isAdmin = false) {
    if (isAdmin) return { isLocked: false, reason: '', startDate: '', endDate: '' };
    const cls = String(className || '').trim();
    const byClass = (scheduleData && scheduleData.byClass) || {};
    const classRules = byClass[cls] || byClass[cls.toUpperCase()] || {};
    const candidates = SUB_LOCK_ALIASES[subCode] || [subCode];
    let rule = null;
    for (const c of candidates) {
      if (classRules[c] && classRules[c][periodKey]) {
        rule = classRules[c][periodKey];
        break;
      }
    }
    if (!rule || rule.locked) {
      return {
        isLocked: true,
        reason: 'មុខវិជ្ជានេះត្រូវបានចាក់សោដោយ Admin',
        startDate: (rule && rule.startDate) || '',
        endDate: (rule && rule.endDate) || ''
      };
    }
    if (!rule.startDate || !rule.endDate) {
      return {
        isLocked: true,
        reason: 'Admin មិនទាន់កំណត់កាលបរិច្ឆេទបញ្ចូលពិន្ទុ',
        startDate: rule.startDate || '',
        endDate: rule.endDate || ''
      };
    }
    const today = new Date().toISOString().slice(0, 10);
    if (today < rule.startDate) {
      return {
        isLocked: true,
        reason: `មិនទាន់ដល់កាលបរិច្ឆេទបញ្ចូលពិន្ទុ (ចាប់ផ្ដើម ${rule.startDate})`,
        startDate: rule.startDate,
        endDate: rule.endDate
      };
    }
    if (today > rule.endDate) {
      return {
        isLocked: true,
        reason: `ផុតកាលបរិច្ឆេទបញ្ចូលពិន្ទុហើយ (ផុតកំណត់ ${rule.endDate})`,
        startDate: rule.startDate,
        endDate: rule.endDate
      };
    }
    return { isLocked: false, reason: '', startDate: rule.startDate, endDate: rule.endDate };
  }

  function initScoreLockScheduleUI() {
    loadLocalSchedule();
    window.SMSScoreLockSchedule = {
      getSubjectLockStatus,
      pullScheduleFromCloud,
      isSecretScoreEntryEnabled,
      setSecretScoreEntryEnabled,
      updateSecretScoreToggleUI
    };
    updateSecretScoreToggleUI();
    // Sync latest schedule from cloud automatically after boot so Desktop rules match Mobile
    setTimeout(() => { pullScheduleFromCloud(); }, 900);

    const modal = document.getElementById('scoreLockScheduleModal');
    const btnOpen = document.getElementById('btnOpenScoreLockSchedule');
    const btnClose = document.getElementById('btnCloseScoreLockSchedule');
    const gradeEl = document.getElementById('slsGradeSelect');
    const classEl = document.getElementById('slsClassSelect');
    const sem1Btn = document.getElementById('slsTabSem1');
    const sem2Btn = document.getElementById('slsTabSem2');
    const btnUnlockAll = document.getElementById('btnSlsUnlockAll');
    const btnLockAll = document.getElementById('btnSlsLockAll');
    const btnSave = document.getElementById('btnSaveScoreLockSchedule');
    const btnToggleSecretModal = document.getElementById('btnToggleSecretScoreEntryModal');
    const btnToggleSecretQuick = document.getElementById('btnToggleSecretScoreEntryQuick');

    if (btnToggleSecretModal) {
      btnToggleSecretModal.addEventListener('click', () => {
        setSecretScoreEntryEnabled(!isSecretScoreEntryEnabled());
      });
    }
    if (btnToggleSecretQuick) {
      btnToggleSecretQuick.addEventListener('click', () => {
        setSecretScoreEntryEnabled(!isSecretScoreEntryEnabled());
      });
    }

    if (!modal || !btnOpen) return;

    btnOpen.addEventListener('click', async () => {
      modal.style.display = 'flex';
      modal.classList.add('active');
      updateSecretScoreToggleUI();
      populateClassDropdown();
      await pullScheduleFromCloud();
      updateSecretScoreToggleUI();
      renderMatrixTable();
    });

    if (btnClose) {
      btnClose.addEventListener('click', () => {
        modal.style.display = 'none';
        modal.classList.remove('active');
      });
    }

    if (gradeEl) gradeEl.addEventListener('change', populateClassDropdown);
    if (classEl) classEl.addEventListener('change', renderMatrixTable);

    if (sem1Btn && sem2Btn) {
      sem1Btn.addEventListener('click', () => {
        activeSemester = 'sem1';
        sem1Btn.classList.add('btn-primary');
        sem1Btn.classList.remove('btn-outline');
        sem2Btn.classList.remove('btn-primary');
        sem2Btn.classList.add('btn-outline');
        renderMatrixTable();
      });
      sem2Btn.addEventListener('click', () => {
        activeSemester = 'sem2';
        sem2Btn.classList.add('btn-primary');
        sem2Btn.classList.remove('btn-outline');
        sem1Btn.classList.remove('btn-primary');
        sem1Btn.classList.add('btn-outline');
        renderMatrixTable();
      });
    }

    if (btnUnlockAll) btnUnlockAll.addEventListener('click', () => applyBulkLock(false));
    if (btnLockAll) btnLockAll.addEventListener('click', () => applyBulkLock(true));
    if (btnSave) btnSave.addEventListener('click', handleSaveSchedule);
  }

  document.addEventListener('DOMContentLoaded', initScoreLockScheduleUI);
})();
