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
    agriculture: 'កសិកម្ម', sport: 'អប់រំកាយ-កីឡា', life_skills: 'បំណិនជីវិត'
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
      scheduleDecorateTable();
    } catch (e) {
      console.warn('pullHistoryFromCloud warning:', e);
    }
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
      pullHistoryFromCloud();
      scheduleDecorateTable();
    }, 1200);

    // Expose globally so manual sync can also refresh history
    window.SMSScoreHistory = {
      pullHistoryFromCloud,
      recordScoreHistory,
      scheduleDecorateTable
    };
  }

  document.addEventListener('DOMContentLoaded', initScoreHistory);
})();
