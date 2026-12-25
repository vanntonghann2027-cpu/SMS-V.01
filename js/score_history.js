/* ==========================================================================
   SMS Cambodia - SIS-Style Score Edit History & Admin Version Restore
   - Displays blue corner triangle on cells with edit history (Image 1)
   - Click/hover opens compact SIS Popover with last editor, time & count (Image 2)
   - «មើលទាំងអស់» opens full History Modal with Before -> After table (Image 3)
   - Admin-only «↺ យកកំណែនេះ» button restores any previous score version!
   ========================================================================== */
(function () {
  'use strict';

  const HISTORY_LS_KEY = 'sms_score_history_v1';
  const MAX_VERSIONS_PER_CELL = 15;

  let historyMap = {}; // key: `${studentId}|${periodKey}|${subKey}` -> Array<{ at, by, source, before, after }>
  let activePopover = null;
  let activePopoverKey = '';
  let popoverHideTimer = null;
  let decorateTimer = null;
  let saveCloudTimer = null;

  const SUB_LABELS = {
    kh: 'ភាសាខ្មែរ', kh_essay: 'តែងសេចក្តី', kh_dict: 'សរសេរតាមអាន',
    math: 'គណិតវិទ្យា', phy: 'រូបវិទ្យា', chem: 'គីមីវិទ្យា', bio: 'ជីវវិទ្យា',
    his: 'ប្រវត្តិវិទ្យា', hist: 'ប្រវត្តិវិទ្យា', geo: 'ភូមិវិទ្យា',
    moral: 'សីលធម៌-ពលរដ្ឋ', civics: 'សីលធម៌-ពលរដ្ឋ', earth: 'ផែនដីវិទ្យា',
    geo_env: 'ផែនដីវិទ្យា', eng: 'ភាសាអង់គ្លេស', ict: 'ព័ត៌មានវិទ្យា',
    home_ec: 'គេហវិជ្ជា', economics: 'សេដ្ឋកិច្ច', art: 'សិល្បៈ',
    agriculture: 'កសិកម្ម', sport: 'អប់រំកាយ-កីឡា', life_skills: 'បំណិនជីវិត',
    health_edu: 'អប់រំសុខភាព', health: 'អប់រំសុខភាព', library: 'បណ្ណាល័យ'
  };

  const PERIOD_LABELS = {
    test_early: 'តេស្តដើមឆ្នាំ', year_start_test: 'តេស្តដើមឆ្នាំ',
    m11: 'ឆមាសទី ១ - វិច្ឆិកា', m12: 'ឆមាសទី ១ - ធ្នូ', m01: 'ឆមាសទី ១ - មករា', m02: 'ឆមាសទី ១ - កុម្ភៈ',
    sem1_exam: 'ប្រឡងឆមាសទី ១', m04: 'ឆមាសទី ២ - មេសា', m05: 'ឆមាសទី ២ - ឧសភា',
    m06: 'ឆមាសទី ២ - មិថុនា', sem2_exam: 'ប្រឡងឆមាសទី ២'
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function canonicalSub(code) {
    const c = String(code || '').trim().toLowerCase();
    if (c === 'hist' || c === 'h') return 'his';
    if (c === 'earth' || c === 'es') return 'geo_env';
    if (c === 'civics' || c === 'mo') return 'moral';
    if (c === 'he') return 'home_ec';
    if (c === 'k') return 'kh';
    if (c === 'm') return 'math';
    if (c === 'p') return 'phy';
    if (c === 'c') return 'chem';
    if (c === 'b') return 'bio';
    if (c === 'g') return 'geo';
    if (c === 'e') return 'eng';
    if (c === 'health' || c === 'hc') return 'health_edu';
    return c;
  }

  function makeCellKey(studentId, periodKey, subCode) {
    const p = (periodKey === 'year_start_test') ? 'test_early' : String(periodKey || '');
    return `${String(studentId)}|${p}|${canonicalSub(subCode)}`;
  }

  function formatTimeKh(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function loadLocalHistory() {
    try {
      const raw = JSON.parse(localStorage.getItem(HISTORY_LS_KEY) || '{}');
      if (raw && typeof raw === 'object') historyMap = raw;
    } catch (_) { historyMap = {}; }
  }

  function saveLocalHistory() {
    try { localStorage.setItem(HISTORY_LS_KEY, JSON.stringify(historyMap)); } catch (_) {}
  }

  async function pullHistoryFromCloud() {
    const app = window.app;
    if (!app || typeof app.supabaseFetch !== 'function') return;
    const cfg = app.getSupabaseConfig();
    if (!cfg || !cfg.url || !cfg.key) return;
    try {
      // 1. Pull dedicated score_history_meta
      const res = await app.supabaseFetch(
        '/rest/v1/sms_app_state?key=eq.score_history_meta&select=value',
        { method: 'GET' },
        cfg
      );
      if (res && res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0] && rows[0].value && typeof rows[0].value === 'object') {
          const remote = rows[0].value;
          Object.entries(remote).forEach(([k, arr]) => {
            if (!Array.isArray(arr) || !arr.length) return;
            const localArr = Array.isArray(historyMap[k]) ? historyMap[k] : [];
            const seenIdx = new Map();
            const merged = localArr.map((x, idx) => {
              seenIdx.set(`${x.at}|${x.after}`, idx);
              return x;
            });
            arr.forEach(item => {
              const sig = `${item.at}|${item.after}`;
              if (!seenIdx.has(sig)) {
                seenIdx.set(sig, merged.length);
                merged.push(item);
              } else {
                const existing = merged[seenIdx.get(sig)];
                if (existing && ['teacher', 'teacher_mobile', 'teacher_desktop'].includes(String(existing.by || '').toLowerCase()) && item.by) {
                  existing.by = item.by;
                  if (item.source) existing.source = item.source;
                }
              }
            });
            merged.sort((a, b) => Date.parse(a.at || 0) - Date.parse(b.at || 0));
            historyMap[k] = merged.slice(-MAX_VERSIONS_PER_CELL);
          });
        }
      }

      // 2. Also hydrate initial attribution from active month's sms_scores (updated_by + updated_at)
      const activeP = (app.activeScorePeriod === 'year_start_test') ? 'test_early' : (app.activeScorePeriod || 'm12');
      const scRes = await app.supabaseFetch(
        `/rest/v1/sms_scores?period_key=eq.${encodeURIComponent(activeP)}&select=student_id,period_key,subject_code,score,updated_by,updated_at&limit=1000`,
        { method: 'GET' },
        cfg
      );
      if (scRes && scRes.ok) {
        const scRows = await scRes.json();
        if (Array.isArray(scRows)) {
          scRows.forEach(r => {
            if (!r || !r.student_id || r.score === null || r.score === undefined) return;
            const k = makeCellKey(r.student_id, r.period_key, r.subject_code);
            if (!historyMap[k] || historyMap[k].length === 0) {
              historyMap[k] = [{
                at: r.updated_at || new Date().toISOString(),
                by: r.updated_by || 'គ្រូបង្រៀន',
                source: 'កម្មវិធីទូរស័ព្ទ : Gradebook',
                before: 'Empty',
                after: Number(r.score)
              }];
            }
          });
        }
      }
      saveLocalHistory();
      // Ensure the Grade Sheet (ផ្ទាំងទីមួយ) reflects the latest recorded score update!
      syncLatestHistoryToGradeSheet(activeP);
      const viewP = (app.currentPeriod === 'year_start_test') ? 'test_early' : (app.currentPeriod || '');
      if (viewP && viewP !== activeP) {
        syncLatestHistoryToGradeSheet(viewP);
      }
      scheduleDecorateTable();
    } catch (e) {
      console.warn('pullHistoryFromCloud warning:', e);
    }
  }

  /**
   * Ensures the first screen (Grade Sheet / បញ្ចូលពិន្ទុតាមខែ) always displays
   * the latest updated score from score_history_meta when a newer update exists
   * (without overriding combined Exam + 20% totals).
   */
  function syncLatestHistoryToGradeSheet(targetPeriodKey) {
    const app = window.app;
    if (!app || !app.scores) return 0;
    const baseTarget = (targetPeriodKey === 'year_start_test') ? 'test_early' : String(targetPeriodKey || '').replace(/__(p20|exam)$/, '');
    if (!baseTarget) return 0;

    let updated = 0;
    const prevPulling = app._isPullingFromSupabase;
    app._isPullingFromSupabase = true;
    try {
      const pickLatestEntry = (arr) => {
        if (!Array.isArray(arr) || !arr.length) return null;
        let best = arr[0];
        let bestTs = Date.parse(best && best.at || 0) || 0;
        for (let i = 1; i < arr.length; i++) {
          const ts = Date.parse(arr[i] && arr[i].at || 0) || 0;
          if (ts >= bestTs) { best = arr[i]; bestTs = ts; }
        }
        return best;
      };

      const seenPairs = new Set();
      Object.keys(historyMap).forEach((k) => {
        const parts = k.split('|');
        if (parts.length !== 3) return;
        const [sId, pKey, sub] = parts;
        if (pKey !== baseTarget && pKey !== `${baseTarget}__exam`) return;
        const pairKey = `${sId}|${sub}`;
        if (seenPairs.has(pairKey)) return;
        seenPairs.add(pairKey);

        // If student already has a 20% score for this subject in this period, let Score20Manager own Total
        const p20Rec = app.scores[sId] && app.scores[sId][`${baseTarget}__p20`];
        if (p20Rec) {
          const p20Val = app.getSubjectScore(p20Rec, sub);
          if (p20Val !== undefined && p20Val !== null && p20Val !== '') return;
        }

        const latestBase = pickLatestEntry(historyMap[`${sId}|${baseTarget}|${sub}`]);
        const latestExam = pickLatestEntry(historyMap[`${sId}|${baseTarget}__exam|${sub}`]);
        const baseTs = Date.parse(latestBase && latestBase.at || 0) || 0;
        const examTs = Date.parse(latestExam && latestExam.at || 0) || 0;
        const winner = (latestExam && (!latestBase || examTs >= baseTs)) ? latestExam : latestBase;
        if (!winner || winner.after === undefined || winner.after === null || winner.after === 'Empty' || winner.after === '') return;

        const targetNum = Number(winner.after);
        if (!Number.isFinite(targetNum)) return;

        const curVal = app.scores[sId] && app.scores[sId][baseTarget]
          ? app.getSubjectScore(app.scores[sId][baseTarget], sub)
          : undefined;
        const curNum = (curVal === undefined || curVal === null || curVal === '') ? null : Number(curVal);
        if (curNum !== targetNum) {
          app.setSubjectScore(sId, baseTarget, sub, targetNum);
          // Also align __exam if it exists (no __p20) so recalc won't revert it
          if (app.scores[sId] && app.scores[sId][`${baseTarget}__exam`]) {
            app.setSubjectScore(sId, `${baseTarget}__exam`, sub, targetNum);
          }
          updated++;
        }
      });
    } finally {
      app._isPullingFromSupabase = prevPulling;
    }

    if (updated > 0) {
      if (typeof app.saveState === 'function') app.saveState(false, 200);
      if (typeof app.renderCurrentView === 'function') app.renderCurrentView();
    }
    return updated;
  }

  function schedulePushHistoryToCloud() {
    clearTimeout(saveCloudTimer);
    saveCloudTimer = setTimeout(async () => {
      const app = window.app;
      if (!app || typeof app.supabaseFetch !== 'function') return;
      const cfg = app.getSupabaseConfig();
      if (!cfg || !cfg.url || !cfg.key) return;
      const nowIso = new Date().toISOString();
      try {
        const res = await app.supabaseFetch('/rest/v1/sms_app_state?on_conflict=key', {
          method: 'POST',
          headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify([{ key: 'score_history_meta', value: historyMap, updated_at: nowIso }])
        }, cfg);
        if (!res || !res.ok) {
          await app.supabaseFetch('/rest/v1/sms_app_state?key=eq.score_history_meta', {
            method: 'PATCH',
            headers: { 'Prefer': 'return=minimal' },
            body: JSON.stringify({ value: historyMap, updated_at: nowIso })
          }, cfg);
        }
      } catch (_) {}
    }, 600);
  }

  function recordScoreHistory(studentId, periodKey, subCode, beforeVal, afterVal, source = 'ផ្ទាំងកុំព្យូទ័រ : Gradebook') {
    const app = window.app;
    const curUser = (app && typeof app.getCurrentUserAccount === 'function') ? app.getCurrentUserAccount() : null;
    const byName = (curUser && (curUser.displayName || curUser.username)) || 'Admin';
    const k = makeCellKey(studentId, periodKey, subCode);
    if (!Array.isArray(historyMap[k])) historyMap[k] = [];
    const normBefore = (beforeVal === '' || beforeVal === null || beforeVal === undefined) ? 'Empty' : Number(beforeVal);
    const normAfter = (afterVal === '' || afterVal === null || afterVal === undefined) ? 'Empty' : Number(afterVal);
    if (normBefore === normAfter) return;

    historyMap[k].push({
      at: new Date().toISOString(),
      by: byName,
      source,
      before: normBefore,
      after: normAfter
    });
    if (historyMap[k].length > MAX_VERSIONS_PER_CELL) {
      historyMap[k] = historyMap[k].slice(-MAX_VERSIONS_PER_CELL);
    }
    saveLocalHistory();
    schedulePushHistoryToCloud();
    scheduleDecorateTable();
  }

  function cancelClosePopover() {
    clearTimeout(popoverHideTimer);
  }

  function scheduleClosePopover(delayMs = 180) {
    clearTimeout(popoverHideTimer);
    popoverHideTimer = setTimeout(() => closePopover(), delayMs);
  }

  function closePopover() {
    clearTimeout(popoverHideTimer);
    if (activePopover) {
      activePopover.remove();
      activePopover = null;
      activePopoverKey = '';
    }
  }

  function openHistoryPopover(anchorEl, studentId, periodKey, subCode) {
    cancelClosePopover();
    const k = makeCellKey(studentId, periodKey, subCode);
    if (activePopover && activePopoverKey === k) return;
    closePopover();
    const list = historyMap[k] || [];
    if (!list.length) return;
    const latest = list[list.length - 1];

    const pop = document.createElement('div');
    pop.className = 'sis-hist-popover';
    pop.innerHTML = `
      <div class="sis-hist-pop-head">
        <strong>ប្រវត្តិធ្វើបច្ចុប្បន្នភាព</strong>
        <button type="button" class="sis-hist-view-all">មើលទាំងអស់</button>
      </div>
      <div class="sis-hist-pop-row">
        <div class="sis-hist-pop-lbl">អាប់ដេតចុងក្រោយដោយ</div>
        <div class="sis-hist-pop-val">${esc(latest.by || '-')}</div>
      </div>
      <div class="sis-hist-pop-row">
        <div class="sis-hist-pop-lbl">ពេលវេលាធ្វើបច្ចុប្បន្នភាពចុងក្រោយ</div>
        <div class="sis-hist-pop-val">${esc(formatTimeKh(latest.at))}</div>
      </div>
      <div class="sis-hist-pop-row">
        <div class="sis-hist-pop-lbl">ចំនួននៃការធ្វើបច្ចុប្បន្នភាព</div>
        <div class="sis-hist-pop-val">${list.length}</div>
      </div>
    `;
    document.body.appendChild(pop);
    activePopover = pop;
    activePopoverKey = k;

    const rect = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    let left = rect.left;
    let top = rect.bottom + 6;
    if (left + popRect.width > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popRect.width - 12);
    }
    if (rect.bottom + popRect.height > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popRect.height - 6);
    }
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
    requestAnimationFrame(() => pop.classList.add('is-visible'));

    pop.addEventListener('mouseenter', cancelClosePopover);
    pop.addEventListener('mouseleave', () => scheduleClosePopover(180));

    pop.querySelector('.sis-hist-view-all').addEventListener('click', (e) => {
      e.stopPropagation();
      closePopover();
      openFullHistoryModal(studentId, periodKey, subCode);
    });
  }

  function ensureModalExists() {
    let modal = document.getElementById('sisScoreHistoryModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'sisScoreHistoryModal';
    modal.className = 'sis-hist-modal-backdrop';
    modal.innerHTML = `
      <div class="sis-hist-modal-card">
        <div class="sis-hist-modal-head">
          <h3>ប្រវត្តិនៃការធ្វើបច្ចុប្បន្នភាពពិន្ទុ</h3>
          <button type="button" id="btnCloseSisHistModal" class="sis-hist-close-btn">&times;</button>
        </div>
        <div class="sis-hist-modal-body" id="sisHistModalBody"></div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.style.display = 'none';
    });
    modal.querySelector('#btnCloseSisHistModal').addEventListener('click', () => {
      modal.style.display = 'none';
    });
    return modal;
  }

  function openFullHistoryModal(studentId, periodKey, subCode) {
    const app = window.app;
    const modal = ensureModalExists();
    const body = document.getElementById('sisHistModalBody');
    const k = makeCellKey(studentId, periodKey, subCode);
    const list = historyMap[k] || [];
    const stu = (app && app.students || []).find(s => String(s.id) === String(studentId)) || {};
    const stuName = stu.khmerName || stu.fullName || studentId;
    const stuDob = stu.dob || stu.dateOfBirth || '-';
    const stuCls = stu.class || stu.className || '-';
    const subLabel = SUB_LABELS[canonicalSub(subCode)] || subCode;
    const periodLabel = PERIOD_LABELS[periodKey] || periodKey;
    const isAdmin = Boolean(!app || typeof app.isAdminUser !== 'function' || app.isAdminUser());

    body.innerHTML = `
      <div class="sis-hist-meta-bar">
        <div>
          <div class="sis-hist-meta-lbl">សិស្ស</div>
          <div class="sis-hist-meta-val">${esc(stuName)}, លេខសម្គាល់: ${esc(studentId)}, ថ្ងៃខែឆ្នាំកំណើត: ${esc(stuDob)}</div>
        </div>
        <div>
          <div class="sis-hist-meta-lbl">ថ្នាក់</div>
          <div class="sis-hist-meta-val">${esc(stuCls)}</div>
        </div>
        <div>
          <div class="sis-hist-meta-lbl">មុខវិជ្ជា</div>
          <div class="sis-hist-meta-val">${esc(subLabel)} - ${esc(periodLabel)}</div>
        </div>
      </div>

      <div style="overflow-x:auto; border:1px solid #e2e8f0; border-radius:10px;">
        <table class="sis-hist-table">
          <thead>
            <tr>
              <th style="width:46px;">#</th>
              <th>ធ្វើបច្ចុប្បន្នភាពពេលវេលា</th>
              <th>ធ្វើបច្ចុប្បន្នភាពដោយ</th>
              <th>ធ្វើបច្ចុប្បន្នភាពពី</th>
              <th style="width:90px;">ពីមុន</th>
              <th style="width:90px;">បន្ទាប់ពី</th>
              ${isAdmin ? '<th style="width:145px;">ជ្រើសរើសកំណែ (Admin)</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${list.slice().reverse().map((entry, idx) => `
              <tr>
                <td style="text-align:center;">${idx + 1}</td>
                <td style="text-align:center; font-family:Inter,sans-serif;">${esc(formatTimeKh(entry.at))}</td>
                <td style="font-weight:700; color:#0f172a;">${esc(entry.by || '-')}</td>
                <td>${esc(entry.source || 'ប្រព័ន្ធ SMS')}</td>
                <td style="text-align:center; color:#64748b;">${esc(entry.before)}</td>
                <td style="text-align:center; font-weight:800; color:#1d6fb8;">${esc(entry.after)}</td>
                ${isAdmin ? `
                  <td style="text-align:center;">
                    <button type="button" class="sis-hist-restore-btn" data-val="${esc(entry.after)}">
                      <i class="ri-history-line"></i> យកកំណែនេះ
                    </button>
                  </td>
                ` : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    if (isAdmin) {
      body.querySelectorAll('.sis-hist-restore-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const rawVal = btn.dataset.val;
          const targetVal = (rawVal === 'Empty' || rawVal === '') ? null : Number(rawVal);
          await restoreScoreVersion(studentId, periodKey, subCode, targetVal);
          modal.style.display = 'none';
        });
      });
    }

    modal.style.display = 'flex';
  }

  async function restoreScoreVersion(studentId, periodKey, subCode, targetVal) {
    const app = window.app;
    if (!app) return;
    const prevVal = app.getSubjectScore(app.scores?.[studentId]?.[periodKey], subCode);
    app.setSubjectScore(studentId, periodKey, subCode, targetVal);
    // Also align __exam when restoring a base period (if no __p20 exists) so recalc won't overwrite it
    const examPKey = `${periodKey}__exam`;
    const p20PKey = `${periodKey}__p20`;
    if (app.scores?.[studentId]?.[examPKey]) {
      const existingP20 = app.scores?.[studentId]?.[p20PKey]
        ? app.getSubjectScore(app.scores[studentId][p20PKey], subCode)
        : undefined;
      if (existingP20 === undefined || existingP20 === null || existingP20 === '') {
        app.setSubjectScore(studentId, examPKey, subCode, targetVal);
      }
    }
    recordScoreHistory(studentId, periodKey, subCode, prevVal, targetVal, 'Admin : ស្ដារកំណែប្រវត្តិ');
    app.saveState(false, 150);

    // Push restored score straight to Supabase Cloud
    if (targetVal !== null && typeof app.pushSecretRoomScoresToSupabase === 'function') {
      const curUser = (typeof app.getCurrentUserAccount === 'function') ? app.getCurrentUserAccount() : null;
      const byName = (curUser && (curUser.displayName || curUser.username)) || 'Admin';
      await app.pushSecretRoomScoresToSupabase([{
        student_id: String(studentId),
        period_key: String(periodKey),
        subject_code: canonicalSub(subCode),
        score: Number(targetVal),
        updated_by: byName,
        updated_at: new Date().toISOString()
      }]);
    }
    if (typeof app.renderCurrentView === 'function') app.renderCurrentView();
    if (typeof app.showToast === 'function') {
      app.showToast(`បានស្ដារកំណែពិន្ទុ (${targetVal === null ? 'ទទេ' : targetVal}) ជោគជ័យ!`, 'success');
    }
  }

  let isDecorating = false;

  function getCellMeta(td) {
    if (!td) return null;
    const inp = td.querySelector('input.score-input[data-student][data-subject]');
    if (!inp) return null;
    const sId = inp.dataset.student || inp.dataset.studentId || inp.dataset.stuid || inp.getAttribute('data-id');
    const sub = inp.dataset.subject || inp.dataset.subkey || inp.getAttribute('data-subject-code') || inp.getAttribute('data-sub');
    if (!sId || !sub) return null;
    const app = window.app;
    const periodKey = (app && (app.currentPeriod || app.activeScorePeriod)) || 'm12';
    return { td, inp, sId, sub, periodKey };
  }

  function decorateGradebookCells() {
    const app = window.app;
    if (!app || isDecorating) return;
    isDecorating = true;
    try {
      const periodKey = app.currentPeriod || app.activeScorePeriod || 'm12';
      const inputs = document.querySelectorAll('#gradeTableBody input.score-input[data-student][data-subject]');

      inputs.forEach(inp => {
        const td = inp.closest('td');
        if (!td) return;
        const sId = inp.dataset.student || inp.dataset.studentId || inp.dataset.stuid || inp.getAttribute('data-id');
        const sub = inp.dataset.subject || inp.dataset.subkey || inp.getAttribute('data-subject-code') || inp.getAttribute('data-sub');
        if (!sId || !sub) return;

        const k = makeCellKey(sId, periodKey, sub);
        const hasHist = Array.isArray(historyMap[k]) && historyMap[k].length > 0;
        let flag = td.querySelector('.sis-hist-flag');
        if (hasHist) {
          if (td.style.position !== 'relative') td.style.position = 'relative';
          if (!flag) {
            flag = document.createElement('button');
            flag.type = 'button';
            flag.className = 'sis-hist-flag';
            flag.title = 'មើលប្រវត្តិធ្វើបច្ចុប្បន្នភាពពិន្ទុ';
            td.appendChild(flag);
          }
        } else if (flag) {
          flag.remove();
        }
      });
    } finally {
      isDecorating = false;
    }
  }

  function scheduleDecorateTable() {
    clearTimeout(decorateTimer);
    decorateTimer = setTimeout(decorateGradebookCells, 90);
  }

  function initScoreHistory() {
    loadLocalHistory();
    document.addEventListener('click', (e) => {
      if (activePopover && !activePopover.contains(e.target) && !e.target.classList.contains('sis-hist-flag')) {
        closePopover();
      }
    });
    document.addEventListener('scroll', closePopover, { passive: true, capture: true });

    const tbody = document.getElementById('gradeTableBody');
    if (tbody) {
      // Single delegated handlers instead of per-cell closures on every render
      tbody.addEventListener('focusin', (e) => {
        const inp = e.target.closest('input.score-input[data-student][data-subject]');
        if (inp) inp.dataset.prevHistVal = inp.value.trim();
      });
      tbody.addEventListener('change', (e) => {
        const inp = e.target.closest('input.score-input[data-student][data-subject]');
        if (!inp) return;
        const meta = getCellMeta(inp.closest('td'));
        if (!meta) return;
        const before = inp.dataset.prevHistVal ?? '';
        const after = inp.value.trim();
        if (before !== after) {
          recordScoreHistory(meta.sId, meta.periodKey, meta.sub, before, after, 'ផ្ទាំងកុំព្យូទ័រ : Gradebook');
          inp.dataset.prevHistVal = after;
        }
      });
      tbody.addEventListener('mouseover', (e) => {
        const td = e.target.closest('td');
        if (!td || !tbody.contains(td) || !td.querySelector('.sis-hist-flag')) return;
        if (e.relatedTarget && td.contains(e.relatedTarget)) return;
        const meta = getCellMeta(td);
        if (meta) openHistoryPopover(td, meta.sId, meta.periodKey, meta.sub);
      });
      tbody.addEventListener('mouseout', (e) => {
        const td = e.target.closest('td');
        if (!td || !tbody.contains(td) || !td.querySelector('.sis-hist-flag')) return;
        if (e.relatedTarget && td.contains(e.relatedTarget)) return;
        scheduleClosePopover(200);
      });
      tbody.addEventListener('click', (e) => {
        const flag = e.target.closest('.sis-hist-flag');
        if (!flag || !tbody.contains(flag)) return;
        e.stopPropagation();
        const td = flag.closest('td');
        const meta = getCellMeta(td);
        if (meta) openHistoryPopover(td, meta.sId, meta.periodKey, meta.sub);
      });

      const obs = new MutationObserver(() => {
        if (!isDecorating) scheduleDecorateTable();
      });
      obs.observe(tbody, { childList: true, subtree: true });
    }

    // Pull history once app finishes booting
    setTimeout(() => {
      const app = window.app;
      if (app) {
        const initP = (app.activeScorePeriod === 'year_start_test') ? 'test_early' : (app.activeScorePeriod || app.currentPeriod || 'm12');
        syncLatestHistoryToGradeSheet(initP);
      }
      pullHistoryFromCloud();
      scheduleDecorateTable();
      initLiveScoreAlertSystem();
    }, 1200);

    // Expose globally so manual sync can also refresh history
    window.SMSScoreHistory = {
      pullHistoryFromCloud,
      syncLatestHistoryToGradeSheet,
      recordScoreHistory,
      scheduleDecorateTable,
      openScoreAlertsModal,
      pollScoreSubmissionAlerts
    };
  }

  // =========================================================================
  // LIVE SCORE SUBMISSION ALERT BELL + AUTO-PULL WITHOUT PAGE REFRESH + HISTORY UI
  // =========================================================================
  const ALERTS_PULLED_LS_KEY = 'sms_score_alerts_pulled_v1';
  const ALERTS_TOASTED_LS_KEY = 'sms_score_alerts_toasted_v1';
  const ALERTS_SEEN_LS_KEY = 'sms_score_alerts_seen_v1';
  const AUTO_PULL_LS_KEY = 'sms_score_auto_pull_v1';

  let liveAlertsList = [];
  let pulledAlertIds = new Set();
  let toastedAlertIds = new Set();
  let seenAlertIds = new Set();
  let autoPullEnabled = true;
  let alertPollTimer = null;
  let activeAlertTab = 'alerts'; // 'alerts' | 'cells'
  let alertSearchQuery = '';
  let isPullingAlertScores = false;

  function loadAlertSets() {
    try {
      const p = JSON.parse(localStorage.getItem(ALERTS_PULLED_LS_KEY) || '[]');
      if (Array.isArray(p)) pulledAlertIds = new Set(p.slice(-300));
    } catch (_) { }
    try {
      const t = JSON.parse(localStorage.getItem(ALERTS_TOASTED_LS_KEY) || '[]');
      if (Array.isArray(t)) toastedAlertIds = new Set(t.slice(-300));
    } catch (_) { }
    try {
      const s = JSON.parse(localStorage.getItem(ALERTS_SEEN_LS_KEY) || '[]');
      if (Array.isArray(s)) seenAlertIds = new Set(s.slice(-300));
    } catch (_) { }
    try {
      const ap = localStorage.getItem(AUTO_PULL_LS_KEY);
      autoPullEnabled = (ap === null) ? true : (ap === '1' || ap === 'true');
    } catch (_) { autoPullEnabled = true; }
  }

  function saveAutoPullPref() {
    try { localStorage.setItem(AUTO_PULL_LS_KEY, autoPullEnabled ? '1' : '0'); } catch (_) { }
  }

  function saveAlertSets() {
    try { localStorage.setItem(ALERTS_PULLED_LS_KEY, JSON.stringify(Array.from(pulledAlertIds).slice(-300))); } catch (_) { }
    try { localStorage.setItem(ALERTS_TOASTED_LS_KEY, JSON.stringify(Array.from(toastedAlertIds).slice(-300))); } catch (_) { }
    try { localStorage.setItem(ALERTS_SEEN_LS_KEY, JSON.stringify(Array.from(seenAlertIds).slice(-300))); } catch (_) { }
  }

  function markAllAlertsSeen() {
    let changed = false;
    liveAlertsList.forEach(a => {
      if (a && a.id && !seenAlertIds.has(a.id)) {
        seenAlertIds.add(a.id);
        changed = true;
      }
    });
    if (changed) saveAlertSets();
    updateBellBadgeUi();
  }

  function injectAlertStyles() {
    if (document.getElementById('smsScoreAlertStyles')) return;
    const style = document.createElement('style');
    style.id = 'smsScoreAlertStyles';
    style.textContent = `
      .sms-alert-bell-btn {
        position: relative;
        overflow: visible !important;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: #ffffff;
        color: #334155;
        font-size: 1.15rem;
        cursor: pointer;
        transition: all 0.16s ease;
      }
      .sms-alert-bell-btn:hover {
        background: #eff6ff;
        color: #1d4ed8;
        border-color: #93c5fd;
      }
      .sms-alert-bell-btn.has-unread {
        background: #fee2e2 !important;
        color: #dc2626 !important;
        border-color: #ef4444 !important;
        animation: smsBellPulse 1.6s infinite;
      }
      @keyframes smsBellPulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.35); }
        50% { box-shadow: 0 0 0 6px rgba(220, 38, 38, 0); }
      }
      .sms-alert-bell-badge {
        position: absolute;
        top: -5px;
        right: -5px;
        min-width: 19px;
        height: 19px;
        padding: 0 5px;
        border-radius: 999px;
        background: #dc2626;
        color: #fff;
        font-size: 0.68rem;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 2px solid #fff;
        line-height: 1;
      }
      .sms-live-alert-toast {
        position: fixed;
        top: 68px;
        right: 18px;
        z-index: 99990;
        width: 340px;
        max-width: calc(100vw - 24px);
        background: #ffffff;
        border: 1.5px solid #93c5fd;
        border-left: 5px solid #2563eb;
        border-radius: 14px;
        padding: 0.78rem 0.9rem;
        box-shadow: 0 14px 34px rgba(15, 23, 42, 0.18);
        font-family: 'Kantumruy Pro', 'Inter', sans-serif;
        animation: smsToastSlideIn 0.22s ease;
      }
      @keyframes smsToastSlideIn {
        from { opacity: 0; transform: translateY(-10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .sms-alerts-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.52);
        z-index: 99980;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 1rem;
      }
      .sms-alerts-backdrop.open { display: flex; }
      .sms-alerts-modal {
        width: 780px;
        max-width: 96vw;
        max-height: 86vh;
        background: #ffffff;
        border-radius: 16px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
        font-family: 'Kantumruy Pro', 'Inter', sans-serif;
      }
      .sms-alerts-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.75rem;
        padding: 0.9rem 1.15rem;
        background: linear-gradient(135deg, #1e3a8a, #2563eb);
        color: #ffffff;
      }
      .sms-alerts-head-title {
        font-size: 1rem;
        font-weight: 800;
        display: flex;
        align-items: center;
        gap: 0.45rem;
      }
      .sms-alerts-toolbar {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
        padding: 0.65rem 1.1rem;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
      }
      .sms-alerts-tabs {
        display: inline-flex;
        gap: 0.35rem;
        background: #e2e8f0;
        padding: 0.22rem;
        border-radius: 10px;
      }
      .sms-alerts-tab {
        border: none;
        background: transparent;
        color: #475569;
        padding: 0.4rem 0.75rem;
        border-radius: 8px;
        font-family: inherit;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
      }
      .sms-alerts-tab.active {
        background: #ffffff;
        color: #1d4ed8;
        box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
      }
      .sms-alerts-body {
        padding: 0.9rem 1.1rem;
        overflow-y: auto;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
      }
      .sms-alert-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.75rem;
        padding: 0.75rem 0.9rem;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        background: #ffffff;
      }
      .sms-alert-item.is-new {
        border-color: #93c5fd;
        background: #eff6ff;
      }
      .sms-alert-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        font-size: 0.72rem;
        font-weight: 800;
        padding: 0.16rem 0.5rem;
        border-radius: 999px;
      }
      .sms-alert-pill.new { background: #dbeafe; color: #1d4ed8; }
      .sms-alert-pill.done { background: #dcfce7; color: #15803d; }
      .sms-alert-pull-btn {
        border: none;
        border-radius: 9px;
        padding: 0.48rem 0.85rem;
        background: linear-gradient(135deg, #16a34a, #059669);
        color: #ffffff;
        font-family: inherit;
        font-size: 0.8rem;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
      }
      .sms-alert-pull-btn.secondary {
        background: #f1f5f9;
        color: #334155;
        border: 1px solid #cbd5e1;
      }
      .sms-alert-pull-btn:disabled { opacity: 0.65; cursor: not-allowed; }
      .sms-cell-flash {
        background: #dcfce7 !important;
        transition: background 0.6s ease;
      }
    `;
    document.head.appendChild(style);
  }

  function updateBellBadgeUi() {
    const btn = document.getElementById('btnScoreAlertBell');
    const badge = document.getElementById('scoreAlertBellBadge');
    if (!btn || !badge) return;
    // Show red bell + unread count for all unseen submissions (even after auto-pull), until Admin clicks the bell!
    const unreadCount = liveAlertsList.filter(a => a && a.id && !seenAlertIds.has(a.id)).length;
    if (unreadCount > 0) {
      badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
      badge.style.display = 'inline-flex';
      btn.classList.add('has-unread');
    } else {
      badge.style.display = 'none';
      btn.classList.remove('has-unread');
    }
  }

  function showLiveAlertToast(alertItem, { autoPulled = false, mergedCells = 0 } = {}) {
    const existing = document.getElementById('smsLiveAlertToast');
    if (existing) existing.remove();
    const el = document.createElement('div');
    el.id = 'smsLiveAlertToast';
    el.className = 'sms-live-alert-toast';
    if (autoPulled) {
      el.style.borderColor = '#86efac';
      el.style.borderLeftColor = '#16a34a';
    }
    const targetDesc = alertItem.className
      ? `ថ្នាក់ ${alertItem.className}`
      : (alertItem.secretCode ? `កូដ ${alertItem.secretCode}${alertItem.room ? ' (' + alertItem.room + ')' : ''}` : (alertItem.room || ''));
    el.innerHTML = autoPulled ? `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
        <div style="font-weight:800; font-size:0.86rem; color:#15803d;">⚡ បានទាញពិន្ទុស្វ័យប្រវត្តិពី ${esc(alertItem.by || 'គ្រូបង្រៀន')}</div>
        <button type="button" id="btnCloseLiveAlertToast" style="background:none; border:none; font-size:1.15rem; color:#64748b; cursor:pointer; line-height:1;">&times;</button>
      </div>
      <div style="font-size:0.78rem; color:#334155; margin:0.25rem 0 0.5rem;">
        ${esc(alertItem.subjectName || alertItem.subjectCode)} • ${esc(targetDesc)} • <strong>${alertItem.count || 0} នាក់</strong> (${esc(alertItem.periodLabel || alertItem.periodKey)})
        ${mergedCells > 0 ? `<span style="color:#16a34a; font-weight:700;"> • ចូលប្រព័ន្ធរួច (${mergedCells})</span>` : ''}
      </div>
      <div style="display:flex; gap:0.45rem;">
        <button type="button" id="btnToastOpenHistory" class="sms-alert-pull-btn secondary" style="flex:1; justify-content:center; padding:0.38rem 0.65rem;">
          <i class="ri-history-line"></i> មើលប្រវត្តិ
        </button>
      </div>
    ` : `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
        <div style="font-weight:800; font-size:0.86rem; color:#1e3a8a;">🔔 មានពិន្ទុថ្មីពី ${esc(alertItem.by || 'គ្រូបង្រៀន')}</div>
        <button type="button" id="btnCloseLiveAlertToast" style="background:none; border:none; font-size:1.15rem; color:#64748b; cursor:pointer; line-height:1;">&times;</button>
      </div>
      <div style="font-size:0.78rem; color:#334155; margin:0.25rem 0 0.55rem;">
        ${esc(alertItem.subjectName || alertItem.subjectCode)} • ${esc(targetDesc)} • <strong>${alertItem.count || 0} នាក់</strong> (${esc(alertItem.periodLabel || alertItem.periodKey)})
      </div>
      <div style="display:flex; gap:0.45rem;">
        <button type="button" id="btnToastPullNow" class="sms-alert-pull-btn" style="flex:1; justify-content:center; padding:0.42rem 0.6rem;">
          <i class="ri-download-cloud-2-line"></i> ទាញពិន្ទុឥឡូវ (មិនបាច់ Refresh)
        </button>
        <button type="button" id="btnToastOpenHistory" class="sms-alert-pull-btn secondary" style="padding:0.42rem 0.65rem;">
          ប្រវត្តិ
        </button>
      </div>
    `;
    document.body.appendChild(el);
    const closeTimer = setTimeout(() => { if (el.parentNode) el.remove(); }, autoPulled ? 6000 : 10000);
    el.querySelector('#btnCloseLiveAlertToast').addEventListener('click', () => { clearTimeout(closeTimer); el.remove(); });
    const pullBtn = el.querySelector('#btnToastPullNow');
    if (pullBtn) {
      pullBtn.addEventListener('click', async () => {
        clearTimeout(closeTimer);
        await pullScoresForAlertsWithoutRefresh([alertItem]);
        if (el.parentNode) el.remove();
      });
    }
    el.querySelector('#btnToastOpenHistory').addEventListener('click', () => {
      clearTimeout(closeTimer);
      el.remove();
      openScoreAlertsModal();
    });
  }

  async function pollScoreSubmissionAlerts({ silent = true } = {}) {
    const app = window.app;
    if (!app || typeof app.supabaseFetch !== 'function') return;
    const cfg = app.getSupabaseConfig();
    if (!cfg || !cfg.url || !cfg.key) return;

    try {
      const res = await app.supabaseFetch(
        '/rest/v1/sms_app_state?key=eq.score_submission_alerts&select=value',
        { method: 'GET' },
        cfg
      );
      if (!res || !res.ok) return;
      const rows = await res.json();
      const arr = (Array.isArray(rows) && rows[0] && Array.isArray(rows[0].value)) ? rows[0].value : [];

      const isFirstLoad = liveAlertsList.length === 0 && toastedAlertIds.size === 0;
      liveAlertsList = arr;

      if (isFirstLoad) {
        // On first boot, mark already-pulled historical alerts as seen if seenAlertIds is empty,
        // and if auto-pull is ON, auto-pull any fresh un-pulled alerts from the last 10 minutes
        arr.forEach(a => {
          if (a && a.id) {
            toastedAlertIds.add(a.id);
            if (pulledAlertIds.has(a.id) && seenAlertIds.size === 0) seenAlertIds.add(a.id);
          }
        });
        saveAlertSets();
        if (autoPullEnabled && !isPullingAlertScores) {
          const nowMs = Date.now();
          const recentUnpulled = arr.filter(a => {
            if (!a || !a.id || pulledAlertIds.has(a.id)) return false;
            const ts = Date.parse(a.at || '');
            return Number.isFinite(ts) && (nowMs - ts) <= 10 * 60 * 1000;
          }).slice(0, 8);
          if (recentUnpulled.length > 0) {
            await pullScoresForAlertsWithoutRefresh(recentUnpulled, { auto: true });
          }
        }
      } else {
        const unpulled = arr.filter(a => a && a.id && !pulledAlertIds.has(a.id));
        if (autoPullEnabled && unpulled.length > 0 && !isPullingAlertScores) {
          // Auto-pull silently in background; keep red bell badge lit (no popup toast!) until Admin clicks the bell
          arr.forEach(a => { if (a && a.id) toastedAlertIds.add(a.id); });
          saveAlertSets();
          await pullScoresForAlertsWithoutRefresh(unpulled.slice(0, 10), { auto: true });
        } else if (unpulled.length > 0) {
          arr.forEach(a => { if (a && a.id) toastedAlertIds.add(a.id); });
          saveAlertSets();
        }
      }

      const modal = document.getElementById('smsScoreAlertsModal');
      if (modal && modal.classList.contains('open')) {
        markAllAlertsSeen();
        renderScoreAlertsModalBody();
      } else {
        updateBellBadgeUi();
      }
      if (!silent && typeof app.showToast === 'function') {
        app.showToast('🔄 ពិនិត្យការបញ្ចូលពិន្ទុថ្មីរួចរាល់!', 'info');
      }
    } catch (_) { }
  }

  async function pullScoresForAlertsWithoutRefresh(alertsToPull, { auto = false } = {}) {
    if (isPullingAlertScores) return;
    const app = window.app;
    if (!app || typeof app.supabaseFetch !== 'function') return;
    const cfg = app.getSupabaseConfig();
    if (!cfg || !cfg.url || !cfg.key) {
      if (!auto && typeof app.showToast === 'function') app.showToast('⚠️ មិនទាន់ភ្ជាប់ Supabase Cloud ទេ!', 'warning');
      return;
    }
    const list = (alertsToPull || []).filter(Boolean);
    if (!list.length) return;

    isPullingAlertScores = true;
    renderScoreAlertsModalBody();

    let mergedCells = 0;
    try {
      // Detect if Admin is actively typing in a specific score cell so we NEVER overwrite their active keystroke
      const activeEl = document.activeElement;
      const activeStu = activeEl && activeEl.classList && activeEl.classList.contains('score-input') ? String(activeEl.dataset.student || '') : '';
      const activeSub = activeEl && activeEl.classList && activeEl.classList.contains('score-input') ? canonicalSub(activeEl.dataset.subject || '') : '';

      const aliasReverse = {
        kh: ['kh', 'K'], math: ['math', 'M'], phy: ['phy', 'P'], chem: ['chem', 'C'], bio: ['bio', 'B'],
        his: ['his', 'H', 'hist'], geo: ['geo', 'G'], geo_env: ['geo_env', 'ES', 'earth'],
        moral: ['moral', 'MO', 'civics'], eng: ['eng', 'E'], ict: ['ict', 'IT'], home_ec: ['home_ec', 'HE'], sport: ['sport', 'SP']
      };

      // Fetch all alert batches in PARALLEL for instant syncing
      const fetchResults = await Promise.all(list.map(async (al) => {
        const pKey = String(al.periodKey || '').trim();
        const subKey = canonicalSub(al.subjectCode || '');
        if (!pKey) return { al, rows: [] };

        const subCandidates = aliasReverse[subKey] || [al.subjectCode];
        const sIds = Array.isArray(al.studentIds) ? al.studentIds.filter(Boolean) : [];
        let query = `/rest/v1/sms_scores?period_key=eq.${encodeURIComponent(pKey)}&subject_code=in.(${subCandidates.join(',')})&select=student_id,period_key,subject_code,score,updated_at&order=updated_at.asc&limit=1000`;
        if (sIds.length > 0 && sIds.length <= 120) {
          const idClause = sIds.map(id => `"${String(id).replace(/"/g, '')}"`).join(',');
          query = `/rest/v1/sms_scores?student_id=in.(${encodeURIComponent(idClause)})&period_key=eq.${encodeURIComponent(pKey)}&subject_code=in.(${subCandidates.join(',')})&select=student_id,period_key,subject_code,score,updated_at&order=updated_at.asc&limit=1000`;
        }
        try {
          const res = await app.supabaseFetch(query, { method: 'GET' }, cfg);
          if (!res || !res.ok) return { al, rows: [] };
          const rows = await res.json();
          return { al, rows: Array.isArray(rows) ? rows : [] };
        } catch (_) {
          return { al, rows: [] };
        }
      }));

      if (!app.scores || typeof app.scores !== 'object') app.scores = {};
      const touchedStudentPeriods = new Set();
      const latestAlertCellTs = new Map();
      app._isPullingFromSupabase = true;
      try {
        fetchResults.forEach(({ al, rows }) => {
          const pKey = String(al.periodKey || '').trim();
          const sortedRows = (rows || []).slice().sort((a, b) => {
            const ta = a && a.updated_at ? Date.parse(a.updated_at) : 0;
            const tb = b && b.updated_at ? Date.parse(b.updated_at) : 0;
            return (Number.isFinite(ta) ? ta : 0) - (Number.isFinite(tb) ? tb : 0);
          });
          sortedRows.forEach(r => {
            if (!r || !r.student_id || r.score === null || r.score === undefined) return;
            const sid = String(r.student_id);
            const pKeyRow = String(r.period_key || pKey);
            const rawSub = String(r.subject_code || al.subjectCode);
            const normSub = canonicalSub(rawSub);
            // Protect Admin's currently focused cell!
            if (activeStu && sid === activeStu && normSub === activeSub) return;

            const rowTsRaw = r.updated_at ? Date.parse(r.updated_at) : 0;
            const rowTs = Number.isFinite(rowTsRaw) ? rowTsRaw : 0;
            const cellKey = `${sid}|${pKeyRow}|${normSub}`;
            const prevTs = latestAlertCellTs.get(cellKey);
            if (prevTs !== undefined && rowTs < prevTs) return;
            latestAlertCellTs.set(cellKey, rowTs);

            const numVal = Number(r.score);
            if (!app.scores[sid]) app.scores[sid] = {};
            if (!app.scores[sid][pKeyRow]) app.scores[sid][pKeyRow] = {};
            if (typeof app.setSubjectScore === 'function') {
              app.setSubjectScore(sid, pKeyRow, rawSub, numVal);
              if (normSub && normSub !== rawSub) {
                app.setSubjectScore(sid, pKeyRow, normSub, numVal);
              }
            } else {
              app.scores[sid][pKeyRow][rawSub] = numVal;
              app.scores[sid][pKeyRow][normSub] = numVal;
            }
            touchedStudentPeriods.add(`${sid}|||${pKeyRow}`);
            mergedCells++;

            // Live in-place DOM update if this student & subject are currently visible in the gradebook table!
            const curP = app.currentPeriod || app.activeScorePeriod || '';
            const pMatch = (pKeyRow === curP) || (pKeyRow === 'test_early' && curP === 'year_start_test') || (pKeyRow === 'year_start_test' && curP === 'test_early');
            if (pMatch) {
              const inp = document.querySelector(`#gradeTableBody input.score-input[data-student="${CSS.escape(sid)}"][data-subject="${CSS.escape(normSub)}"]`)
                || document.querySelector(`#gradeTableBody input.score-input[data-student="${CSS.escape(sid)}"][data-subject="${CSS.escape(rawSub)}"]`);
              if (inp && inp !== document.activeElement) {
                inp.value = numVal;
                inp.classList.add('sms-cell-flash');
                setTimeout(() => inp.classList.remove('sms-cell-flash'), 1600);
              }
            }
          });
          if (al.id) {
            pulledAlertIds.add(al.id);
            if (!auto) seenAlertIds.add(al.id);
          }
        });
      } finally {
        app._isPullingFromSupabase = false;
      }

      // Sync Khmer sub-scores & Exam Scores -> Grade Sheet (exact same post-processing as pullFromSupabase!)
      const touched20BasePeriods = new Set();
      touchedStudentPeriods.forEach(pair => {
        const [sId, pk] = pair.split('|||');
        const stu = Array.isArray(app.students) ? app.students.find(s => String(s.id) === String(sId)) : null;
        const stuGrade = (stu && typeof app.getStandardGradeKey === 'function') ? app.getStandardGradeKey(stu.class) : 'grade_7';
        if (typeof app.autoCalcKhmerScore === 'function') {
          try { app.autoCalcKhmerScore(sId, pk, stuGrade); } catch (_) { }
        }
        if (typeof app.syncExamScoresToGradeSheet === 'function') {
          try { app.syncExamScoresToGradeSheet(sId, pk); } catch (_) { }
        }
        if (pk.endsWith('__p20') || pk.endsWith('__exam')) {
          touched20BasePeriods.add(pk.replace(/__(p20|exam)$/, ''));
        }
      });
      if (touched20BasePeriods.size > 0 && window.Score20Manager && typeof window.Score20Manager.recalculatePeriod === 'function') {
        touched20BasePeriods.forEach(baseP => {
          try { window.Score20Manager.recalculatePeriod(baseP, 'ALL', { skipSave: true }); } catch (_) { }
        });
      }

      saveAlertSets();
      updateBellBadgeUi();

      // Persist merged scores safely without page refresh, and refresh active view (Secret Code OR Gradebook/Reports)
      if (mergedCells > 0) {
        app._skipSupabaseAutoSync = true;
        try {
          if (typeof app.flushSaveState === 'function') {
            await app.flushSaveState({ skipSupabaseAutoSync: true });
          } else if (typeof app.saveState === 'function') {
            app.saveState(false);
          }
        } finally {
          app._skipSupabaseAutoSync = false;
        }

        const curMeta = (typeof PERIOD_DEFINITIONS !== 'undefined') ? PERIOD_DEFINITIONS[app.currentPeriod] : null;
        const isSecretViewActive = curMeta && curMeta.type === 'exam_score';
        if (isSecretViewActive) {
          if (app.inputSearchSecretCode && app.inputSearchSecretCode.value.trim() && typeof app.fetchSecretRoomScores === 'function') {
            app.fetchSecretRoomScores();
          } else if (!auto && list.length === 1 && list[0].secretCode && app.inputSearchSecretCode && typeof app.fetchSecretRoomScores === 'function') {
            app.inputSearchSecretCode.value = list[0].secretCode;
            app.fetchSecretRoomScores();
          }
        } else if (!activeStu) {
          if (typeof app.renderCurrentView === 'function') {
            try { app.renderCurrentView(); } catch (_) { }
          } else if (typeof app.renderTable === 'function') {
            try { app.renderTable(); } catch (_) { }
          }
        }
        // Refresh cell history in background (non-blocking)
        pullHistoryFromCloud();
      }

      if (!auto && typeof app.showToast === 'function') {
        app.showToast(`✅ ទាញពិន្ទុថ្មីចូលប្រព័ន្ធជោគជ័យ (${mergedCells} ខ្ទង់) ដោយមិនបាច់ Refresh ទំព័រ!`, 'success');
      }
    } catch (e) {
      console.warn('pullScoresForAlertsWithoutRefresh warning:', e);
      if (!auto && typeof app.showToast === 'function') {
        app.showToast('⚠️ ទាញពិន្ទុមិនទាន់ជោគជ័យ សូមសាកល្បងម្ដងទៀត!', 'error');
      }
    } finally {
      isPullingAlertScores = false;
      renderScoreAlertsModalBody();
    }
  }

  function ensureScoreAlertsModalDom() {
    if (document.getElementById('smsScoreAlertsModal')) return;
    const wrap = document.createElement('div');
    wrap.id = 'smsScoreAlertsModal';
    wrap.className = 'sms-alerts-backdrop';
    wrap.innerHTML = `
      <div class="sms-alerts-modal" role="dialog" aria-modal="true">
        <div class="sms-alerts-head">
          <div class="sms-alerts-head-title">
            <i class="ri-notification-3-fill"></i>
            <span>ជូនដំណឹង & ប្រវត្តិនៃការបញ្ចូលពិន្ទុ (ទាញស្វ័យប្រវត្តិដោយមិនបាច់ Refresh)</span>
          </div>
          <button type="button" id="btnCloseScoreAlertsModal" style="background:rgba(255,255,255,0.2); border:none; color:#fff; width:32px; height:32px; border-radius:999px; font-size:1.25rem; cursor:pointer;">&times;</button>
        </div>
        <div class="sms-alerts-toolbar">
          <div class="sms-alerts-tabs">
            <button type="button" class="sms-alerts-tab active" data-tab="alerts">📥 ការបញ្ចូលពិន្ទុពីគ្រូ</button>
            <button type="button" class="sms-alerts-tab" data-tab="cells">📜 ប្រវត្តិកែពិន្ទុលម្អិត</button>
          </div>
          <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
            <button type="button" id="btnToggleAutoPullScores" class="sms-alert-pull-btn" style="padding:0.45rem 0.72rem;">
              <i class="ri-flashlight-fill"></i> ទាញស្វ័យប្រវត្តិ: បើក
            </button>
            <button type="button" id="btnRefreshScoreAlerts" class="sms-alert-pull-btn secondary">
              <i class="ri-refresh-line"></i> ពិនិត្យថ្មី
            </button>
            <button type="button" id="btnPullAllNewScores" class="sms-alert-pull-btn">
              <i class="ri-download-cloud-2-line"></i> ទាញពិន្ទុថ្មីទាំងអស់
            </button>
          </div>
        </div>
        <div class="sms-alerts-body" id="smsScoreAlertsBody"></div>
      </div>
    `;
    document.body.appendChild(wrap);

    wrap.addEventListener('click', (e) => { if (e.target === wrap) closeScoreAlertsModal(); });
    wrap.querySelector('#btnCloseScoreAlertsModal').addEventListener('click', closeScoreAlertsModal);
    wrap.querySelectorAll('.sms-alerts-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        activeAlertTab = btn.dataset.tab;
        wrap.querySelectorAll('.sms-alerts-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === activeAlertTab));
        renderScoreAlertsModalBody();
      });
    });
    const updateAutoPullBtnUi = () => {
      const btn = wrap.querySelector('#btnToggleAutoPullScores');
      if (!btn) return;
      if (autoPullEnabled) {
        btn.classList.remove('secondary');
        btn.style.background = 'linear-gradient(135deg, #2563eb, #1d4ed8)';
        btn.innerHTML = '<i class="ri-flashlight-fill"></i> ទាញស្វ័យប្រវត្តិ: បើក';
      } else {
        btn.classList.add('secondary');
        btn.style.background = '';
        btn.innerHTML = '<i class="ri-pause-circle-line"></i> ទាញស្វ័យប្រវត្តិ: បិទ';
      }
    };
    updateAutoPullBtnUi();
    wrap.querySelector('#btnToggleAutoPullScores').addEventListener('click', () => {
      autoPullEnabled = !autoPullEnabled;
      saveAutoPullPref();
      updateAutoPullBtnUi();
      if (window.app && typeof window.app.showToast === 'function') {
        window.app.showToast(
          autoPullEnabled ? '⚡ បានបើកការទាញពិន្ទុស្វ័យប្រវត្តិ!' : '⏸️ បានផ្អាកការទាញពិន្ទុស្វ័យប្រវត្តិ (ទាញដោយដៃ)',
          autoPullEnabled ? 'success' : 'info'
        );
      }
      if (autoPullEnabled) {
        const unpulled = liveAlertsList.filter(a => a && a.id && !pulledAlertIds.has(a.id));
        if (unpulled.length) pullScoresForAlertsWithoutRefresh(unpulled.slice(0, 10), { auto: true });
      }
    });
    wrap.querySelector('#btnRefreshScoreAlerts').addEventListener('click', async () => {
      await Promise.all([pollScoreSubmissionAlerts({ silent: false }), pullHistoryFromCloud()]);
      renderScoreAlertsModalBody();
    });
    wrap.querySelector('#btnPullAllNewScores').addEventListener('click', () => {
      const unpulled = liveAlertsList.filter(a => a && a.id && !pulledAlertIds.has(a.id));
      if (!unpulled.length) {
        if (window.app && typeof window.app.showToast === 'function') {
          window.app.showToast('✅ ពិន្ទុថ្មីទាំងអស់ត្រូវបានទាញរួចរាល់ហើយ!', 'info');
        }
        return;
      }
      pullScoresForAlertsWithoutRefresh(unpulled);
    });
  }

  function openScoreAlertsModal() {
    ensureScoreAlertsModalDom();
    document.getElementById('smsScoreAlertsModal').classList.add('open');
    // Immediately return the alert bell button to its normal state when Admin clicks to view
    markAllAlertsSeen();
    renderScoreAlertsModalBody();
    pollScoreSubmissionAlerts({ silent: true });
    pullHistoryFromCloud().then(() => renderScoreAlertsModalBody());
  }

  function closeScoreAlertsModal() {
    const el = document.getElementById('smsScoreAlertsModal');
    if (el) el.classList.remove('open');
  }

  function renderScoreAlertsModalBody() {
    const body = document.getElementById('smsScoreAlertsBody');
    if (!body) return;

    if (activeAlertTab === 'alerts') {
      if (!liveAlertsList.length) {
        body.innerHTML = `
          <div style="text-align:center; padding:2.5rem 1rem; color:#64748b;">
            <i class="ri-notification-off-line" style="font-size:2.4rem; color:#94a3b8; display:block; margin-bottom:0.4rem;"></i>
            <div style="font-weight:700; color:#334155;">មិនទាន់មានការជូនដំណឹងបញ្ចូលពិន្ទុថ្មីពីគ្រូទេ</div>
            <div style="font-size:0.8rem; margin-top:0.25rem;">ពេលគ្រូបញ្ចូល និង Sync ពិន្ទុពីទូរស័ព្ទ វានឹងលោតជូនដំណឹងនៅទីនេះដោយស្វ័យប្រវត្តិ!</div>
          </div>
        `;
        return;
      }

      body.innerHTML = liveAlertsList.map(al => {
        const isPulled = pulledAlertIds.has(al.id);
        const modeTag = al.mode === 'class_subject'
          ? `📘 ថ្នាក់ ${esc(al.className || '-')}`
          : `🔑 កូដ ${esc(al.secretCode || '-')}${al.room ? ' • ' + esc(al.room) : ''}`;
        return `
          <div class="sms-alert-item ${isPulled ? '' : 'is-new'}">
            <div style="min-width:0; flex:1;">
              <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.22rem;">
                <strong style="font-size:0.9rem; color:#0f172a;">👤 ${esc(al.by || 'គ្រូបង្រៀន')}</strong>
                <span class="sms-alert-pill ${isPulled ? 'done' : 'new'}">${isPulled ? '✅ ទាញរួចហើយ' : '🆕 មិនទាន់ទាញ'}</span>
                <span style="font-size:0.74rem; color:#64748b;">🕒 ${esc(formatTimeKh(al.at))}</span>
              </div>
              <div style="font-size:0.82rem; color:#334155;">
                ${modeTag} • <strong>${esc(al.subjectName || SUB_LABELS[canonicalSub(al.subjectCode)] || al.subjectCode)}</strong>
                • ${esc(al.periodLabel || PERIOD_LABELS[al.periodKey] || al.periodKey)}
                • <strong style="color:#1d4ed8;">${al.count || 0} នាក់</strong>
              </div>
            </div>
            <button type="button" class="sms-alert-pull-btn ${isPulled ? 'secondary' : ''} js-pull-one-alert" data-id="${esc(al.id)}" ${isPullingAlertScores ? 'disabled' : ''}>
              <i class="ri-download-cloud-2-line"></i> ${isPulled ? 'ទាញម្ដងទៀត' : 'ទាញពិន្ទុ'}
            </button>
          </div>
        `;
      }).join('');

      body.querySelectorAll('.js-pull-one-alert').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = liveAlertsList.find(x => x && x.id === btn.dataset.id);
          if (item) pullScoresForAlertsWithoutRefresh([item]);
        });
      });
      return;
    }

    // Tab 2: Detailed Cell-level Score Edit History
    const app = window.app;
    const stuById = new Map();
    if (app && Array.isArray(app.students)) {
      app.students.forEach(s => { if (s && s.id) stuById.set(String(s.id), s); });
    }

    const flat = [];
    Object.entries(historyMap || {}).forEach(([k, arr]) => {
      if (!Array.isArray(arr)) return;
      const [sid, pKey, subKey] = k.split('|');
      const stu = stuById.get(sid);
      const stuName = (stu && (stu.khmerName || stu.name)) || sid;
      const clsName = (stu && (stu.class || stu.newClass)) || '';
      arr.forEach(ev => {
        flat.push({
          at: ev.at || '',
          by: ev.by || 'គ្រូបង្រៀន',
          source: ev.source || '',
          stuName,
          clsName,
          periodLabel: PERIOD_LABELS[pKey] || pKey,
          subLabel: SUB_LABELS[subKey] || subKey,
          before: ev.before,
          after: ev.after
        });
      });
    });

    flat.sort((a, b) => Date.parse(b.at || 0) - Date.parse(a.at || 0));
    const q = alertSearchQuery.trim().toLowerCase();
    const filtered = (q
      ? flat.filter(x => `${x.by} ${x.stuName} ${x.clsName} ${x.subLabel} ${x.periodLabel}`.toLowerCase().includes(q))
      : flat).slice(0, 120);

    body.innerHTML = `
      <div style="margin-bottom:0.4rem;">
        <input type="text" id="smsAlertHistorySearch" value="${esc(alertSearchQuery)}"
          placeholder="🔍 ស្វែងរកតាមឈ្មោះគ្រូ, សិស្ស, ថ្នាក់, ឬមុខវិជ្ជា..."
          style="width:100%; padding:0.5rem 0.75rem; border:1px solid #cbd5e1; border-radius:10px; font-family:inherit; font-size:0.84rem;" />
      </div>
      ${filtered.length === 0 ? `<div style="text-align:center; padding:2rem; color:#64748b;">មិនទាន់មានប្រវត្តិកែពិន្ទុទេ។</div>` : `
        <div style="overflow-x:auto; border:1px solid #e2e8f0; border-radius:10px;">
          <table style="width:100%; border-collapse:collapse; font-size:0.78rem;">
            <thead>
              <tr style="background:#f1f5f9; color:#334155; text-align:left;">
                <th style="padding:0.48rem 0.55rem;">ម៉ោង</th>
                <th style="padding:0.48rem 0.55rem;">អ្នកបញ្ចូល</th>
                <th style="padding:0.48rem 0.55rem;">សិស្ស (ថ្នាក់)</th>
                <th style="padding:0.48rem 0.55rem;">មុខវិជ្ជា / ខែ</th>
                <th style="padding:0.48rem 0.55rem; text-align:center;">ពិន្ទុ</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(ev => `
                <tr style="border-top:1px solid #f1f5f9;">
                  <td style="padding:0.42rem 0.55rem; white-space:nowrap; color:#64748b;">${esc(formatTimeKh(ev.at))}</td>
                  <td style="padding:0.42rem 0.55rem; font-weight:700; color:#0f172a;">${esc(ev.by)}</td>
                  <td style="padding:0.42rem 0.55rem;">${esc(ev.stuName)} ${ev.clsName ? `<span style="color:#64748b;">(${esc(ev.clsName)})</span>` : ''}</td>
                  <td style="padding:0.42rem 0.55rem;">${esc(ev.subLabel)} • <span style="color:#64748b;">${esc(ev.periodLabel)}</span></td>
                  <td style="padding:0.42rem 0.55rem; text-align:center; white-space:nowrap;">
                    <span style="color:#94a3b8;">${esc(ev.before === undefined ? 'Empty' : ev.before)}</span>
                    → <strong style="color:#16a34a;">${esc(ev.after)}</strong>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `}
    `;

    const searchInp = document.getElementById('smsAlertHistorySearch');
    if (searchInp) {
      searchInp.addEventListener('input', () => {
        alertSearchQuery = searchInp.value;
        const pos = searchInp.selectionStart;
        renderScoreAlertsModalBody();
        const nextInp = document.getElementById('smsAlertHistorySearch');
        if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
      });
    }
  }

  function initLiveScoreAlertSystem() {
    injectAlertStyles();
    loadAlertSets();

    const bellBtn = document.getElementById('btnScoreAlertBell');
    if (bellBtn) {
      bellBtn.addEventListener('click', openScoreAlertsModal);
    }

    // Poll every 3 seconds when tab is visible + immediately on focus/visibility so scores auto-pull right away
    pollScoreSubmissionAlerts({ silent: true });
    setTimeout(() => pollScoreSubmissionAlerts({ silent: true }), 1800);
    window.addEventListener('focus', () => pollScoreSubmissionAlerts({ silent: true }));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') pollScoreSubmissionAlerts({ silent: true });
    });
    clearInterval(alertPollTimer);
    alertPollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        pollScoreSubmissionAlerts({ silent: true });
      }
    }, 3000);
  }

  document.addEventListener('DOMContentLoaded', initScoreHistory);
})();
