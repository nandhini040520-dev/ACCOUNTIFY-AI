/**
 * Accountify AI — Student Exam Revision Planner Controller (Phase 5)
 * Stores & tracks revision plans, exam dates, daily goals, and pending vs completed units in Supabase.
 */

import {
  fetchExamSubjects,
  fetchExamUnits,
  fetchRevisionPlans,
  fetchRevisionProgress,
  createRevisionPlan,
  updateRevisionProgressStatus,
  deleteRevisionPlan,
  subscribeToRealtimeChanges
} from './content-service.js';

(function () {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  if (!ui) return;

  let authContext = null;
  let allSubjects = [];
  let allUnits = [];
  let plans = [];
  let progressRows = [];
  let realtimeCleanup = null;

  function showBanner(type, msg) {
    const el = document.getElementById('plannerBanner');
    if (!el) return;
    if (!msg) {
      el.className = 'form-feedback';
      el.textContent = '';
      return;
    }
    el.className = `form-feedback visible ${type}`;
    el.textContent = msg;
  }

  function daysLeftLabel(dateStr) {
    if (!dateStr) return 'Flexible Date';
    const target = Date.parse(dateStr);
    if (!Number.isFinite(target)) return dateStr;
    const diff = Math.ceil((target - Date.now()) / 86400000);
    if (diff < 0) return `Completed / Past (${dateStr})`;
    if (diff === 0) return 'Exam Today!';
    return `${diff} day(s) left • ${dateStr}`;
  }

  function renderPlans() {
    const container = document.getElementById('revisionPlansContainer');
    const badge = document.getElementById('plannerSummaryBadge');
    const completedCount = progressRows.filter((p) => p.status === 'completed').length;
    if (badge) {
      badge.textContent = `${plans.length} Plans • ${completedCount}/${progressRows.length} Units Done`;
    }
    if (!container) return;

    if (!plans.length) {
      container.innerHTML = '<p class="text-muted" style="font-size:13.5px;">No revision plans saved yet. Create a plan on the left to set your exam date, daily targets, and unit checklists.</p>';
      return;
    }

    const subjMap = new Map(allSubjects.map((s) => [s.id, s.title || s.id]));

    container.innerHTML = plans.map((plan) => {
      const units = progressRows.filter((p) => p.plan_id === plan.id);
      const done = units.filter((u) => u.status === 'completed').length;
      const pct = units.length ? Math.round((done / units.length) * 100) : 0;

      return `
        <article class="card" style="margin-bottom:14px; background:var(--bg-muted-panel);">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:8px;">
            <div>
              <span class="badge badge-indigo">${ui.escapeHtml(subjMap.get(plan.subject_id) || plan.subject_id)}</span>
              <span class="badge badge-blue" style="margin-left:4px;">${ui.escapeHtml(daysLeftLabel(plan.exam_date))}</span>
              <h3 style="font-size:16px; margin-top:6px;">${ui.escapeHtml(plan.plan_title)}</h3>
            </div>
            <button type="button" class="btn btn-secondary btn-sm delete-plan-btn" data-plan-id="${ui.escapeHtml(plan.id)}">Delete</button>
          </div>

          <p class="text-dim" style="font-size:12.5px; margin-bottom:8px;">
            Daily Goal: ${plan.daily_target_minutes} mins &amp; ${plan.daily_target_questions} questions • Reminder: ${plan.reminder_enabled ? ui.escapeHtml(plan.reminder_time || '19:00') : 'Off'}
          </p>
          ${plan.notes ? `<p class="text-secondary" style="font-size:12.5px; margin-bottom:10px;">${ui.escapeHtml(plan.notes)}</p>` : ''}

          <div style="margin-bottom:10px;">
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
              <span>Unit Progress (${done} / ${units.length} completed)</span>
              <span>${pct}%</span>
            </div>
            <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%;"></div></div>
          </div>

          <div style="display:flex; flex-direction:column; gap:6px;">
            ${units.map((u) => `
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px; border-radius:8px; border:1px solid var(--border-subtle);">
                <span style="font-size:13px;"><strong>Unit ${u.unit_number}:</strong> ${ui.escapeHtml(u.topic_title)}</span>
                <select class="form-control progress-status-select" data-progress-id="${ui.escapeHtml(u.id)}" style="max-width:140px; padding:4px 8px; font-size:12px;" aria-label="Unit ${u.unit_number} status">
                  <option value="pending" ${u.status === 'pending' ? 'selected' : ''}>Pending</option>
                  <option value="in_progress" ${u.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                  <option value="completed" ${u.status === 'completed' ? 'selected' : ''}>Completed ✓</option>
                </select>
              </div>
            `).join('')}
          </div>
        </article>
      `;
    }).join('');

    container.querySelectorAll('.progress-status-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        if (!authContext || !authContext.user) return;
        const pid = sel.getAttribute('data-progress-id');
        const res = await updateRevisionProgressStatus(authContext.user.id, pid, sel.value);
        if (res.ok) {
          const item = progressRows.find((r) => r.id === pid);
          if (item) item.status = sel.value;
          renderPlans();
          showBanner('success', 'Unit revision progress updated in Supabase.');
        } else {
          showBanner('error', res.error || 'Could not update unit status.');
        }
      });
    });

    container.querySelectorAll('.delete-plan-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!authContext || !authContext.user) return;
        const planId = btn.getAttribute('data-plan-id');
        const res = await deleteRevisionPlan(authContext.user.id, planId);
        if (res.ok) {
          plans = plans.filter((p) => p.id !== planId);
          progressRows = progressRows.filter((r) => r.plan_id !== planId);
          renderPlans();
          showBanner('success', 'Revision plan deleted.');
        } else {
          showBanner('error', res.error || 'Delete failed.');
        }
      });
    });
  }

  function wireForm() {
    const subSel = document.getElementById('planSubject');
    if (subSel) {
      const lang = i18n && i18n.getLanguage() === 'ta' ? 'ta' : 'en';
      subSel.innerHTML = allSubjects.map((s) => `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(lang === 'ta' && s.title_ta ? s.title_ta : s.title)}</option>`).join('');
      const qSub = new URLSearchParams(window.location.search).get('subject');
      if (qSub && allSubjects.some((s) => s.id === qSub)) subSel.value = qSub;
    }

    const form = document.getElementById('revisionPlanForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!authContext || !authContext.user) {
        showBanner('error', 'Please sign in on login.html to create and sync revision plans.');
        return;
      }

      const subjectId = (document.getElementById('planSubject') || {}).value || 'financial-accounting';
      const targetUnits = Array.from(
        document.querySelectorAll('#planTargetUnits input[type="checkbox"]:checked')
      ).map((el) => Number(el.value));

      const subjectUnits = allUnits.filter((u) => u.subject_id === subjectId);
      const saveBtn = document.getElementById('savePlanBtn');
      if (saveBtn) saveBtn.disabled = true;

      const res = await createRevisionPlan(
        authContext.user.id,
        {
          subjectId,
          planTitle: (document.getElementById('planTitle') || {}).value.trim(),
          examDate: (document.getElementById('planExamDate') || {}).value || null,
          dailyTargetMinutes: Number((document.getElementById('planDailyMins') || {}).value || 60),
          dailyTargetQuestions: Number((document.getElementById('planDailyQs') || {}).value || 10),
          targetUnits,
          reminderTime: (document.getElementById('planReminderTime') || {}).value || '19:00',
          reminderEnabled: Boolean((document.getElementById('planReminderEnabled') || {}).checked),
          notes: (document.getElementById('planNotes') || {}).value.trim()
        },
        subjectUnits
      );

      if (saveBtn) saveBtn.disabled = false;

      if (!res.ok) {
        showBanner('error', res.error || 'Could not create revision plan.');
        return;
      }

      form.reset();
      showBanner('success', 'Revision plan & unit checklist saved to Supabase!');
      await reloadPlans(authContext.user.id);
    });
  }

  async function reloadPlans(userId) {
    if (!userId) return;
    const [p, prog] = await Promise.all([
      fetchRevisionPlans(userId),
      fetchRevisionProgress(userId)
    ]);
    plans = p || [];
    progressRows = prog || [];
    renderPlans();
  }

  async function boot(ctx) {
    authContext = ctx;
    ui.initAppShell('revision-planner', 'Revision Planner', 'Exam Target Dates, Daily Study Goals & Unit Progress');

    const [subRes, unitRes] = await Promise.all([
      fetchExamSubjects(),
      fetchExamUnits()
    ]);
    allSubjects = subRes.items || [];
    allUnits = unitRes.items || [];
    wireForm();

    if (ctx && ctx.user) {
      await reloadPlans(ctx.user.id);
      if (!realtimeCleanup) {
        realtimeCleanup = subscribeToRealtimeChanges(
          'revision-planner-sync',
          [{ table: 'revision_plans', filter: `user_id=eq.${ctx.user.id}` }],
          () => reloadPlans(ctx.user.id)
        );
      }
    } else {
      showBanner('info', 'Guest Mode: Sign in with Supabase on login.html to save personal revision schedules and study reminders.');
      renderPlans();
    }
  }

  if (window.AccountifyAuthContext) {
    boot(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => boot(e.detail), { once: true });
  }
})();
