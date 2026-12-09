/**
 * Accountify AI — Student Examination Performance Analytics Controller (Phase 5)
 * Strictly displays real Supabase attempt metrics; displays explicit empty states when 0 attempts exist.
 */

import {
  fetchExamSubjects,
  fetchMockTestAttempts,
  fetchMockTestAnswers,
  fetchTestAttempts,
  computeStudentExamAnalytics,
  subscribeToRealtimeChanges
} from './content-service.js';

(function () {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  if (!ui) return;

  let realtimeCleanup = null;

  function formatDuration(secs) {
    const s = Math.max(0, Math.round(Number(secs) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
  }

  function renderAnalytics(ctx, analytics, subjects, attempts) {
    const lang = i18n && i18n.getLanguage() === 'ta' ? 'ta' : 'en';
    const totalScheduled = analytics.completedCount + analytics.inProgressCount;
    const completionRate = totalScheduled > 0
      ? Math.round((analytics.completedCount / totalScheduled) * 100)
      : 0;

    const kpiEl = document.getElementById('analyticsKpiGrid');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <article class="kpi-card">
          <div class="kpi-label">Overall Average Score</div>
          <div class="kpi-value">${analytics.completedCount ? `${analytics.averageScore}%` : '—'}</div>
          <div class="kpi-sub text-dim">${analytics.completedCount} completed tests</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Highest Exam Score</div>
          <div class="kpi-value">${analytics.completedCount ? `${analytics.highestScore}%` : '—'}</div>
          <div class="kpi-sub text-dim">Completion Rate: ${completionRate}%</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Answer Accuracy %</div>
          <div class="kpi-value">${analytics.completedCount ? `${analytics.overallAccuracyPct}%` : '—'}</div>
          <div class="kpi-sub text-dim">Across evaluated answers</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Avg Time Efficiency</div>
          <div class="kpi-value">${analytics.completedCount ? formatDuration(analytics.avgTimeSeconds) : '—'}</div>
          <div class="kpi-sub text-dim">${analytics.timeUtilizationPct}% of allotted budget</div>
        </article>
      `;
    }

    const subjEl = document.getElementById('analyticsSubjectChart');
    if (subjEl) {
      if (!analytics.subjectStats.length) {
        subjEl.innerHTML = '<p class="text-muted" style="font-size:13.5px;">0 Attempts Recorded — Subject marks bars will appear automatically after completing your first timed exam.</p>';
      } else {
        subjEl.innerHTML = analytics.subjectStats.map((s) => `
          <div style="margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:5px;">
              <strong>${ui.escapeHtml(s.subjectName)}</strong>
              <span>${s.avgPercentage}% (${s.totalMarksObtained}/${s.totalMaxMarks}M)</span>
            </div>
            <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${Math.min(100, s.avgPercentage)}%;"></div></div>
          </div>
        `).join('');
      }
    }

    const trendEl = document.getElementById('analyticsTrendChart');
    if (trendEl) {
      if (!analytics.trend.length) {
        trendEl.innerHTML = '<p class="text-muted" style="font-size:13.5px;">No examination history trend yet. Attempt multiple mock tests to compare progress over time.</p>';
      } else {
        trendEl.innerHTML = `
          <div style="display:flex; align-items:flex-end; gap:10px; height:170px; padding:12px 6px; border-bottom:1px solid var(--border-subtle); overflow-x:auto;">
            ${analytics.trend.map((t) => {
              const h = Math.max(12, Math.min(100, Number(t.percentage || 0)));
              const color = t.percentage >= 75 ? 'var(--success)' : t.percentage >= 50 ? 'var(--accent-primary)' : 'var(--warning)';
              return `
                <div style="display:flex; flex-direction:column; align-items:center; min-width:56px; flex:1;">
                  <span style="font-size:11px; font-weight:700; margin-bottom:4px;">${t.percentage}%</span>
                  <div style="width:28px; height:${h}%; background:${color}; border-radius:6px 6px 0 0;" title="${ui.escapeHtml(t.label)}: ${t.percentage}%"></div>
                  <span class="text-dim" style="font-size:10px; margin-top:6px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:64px;">${ui.escapeHtml(t.label)}</span>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }
    }

    const unitEl = document.getElementById('analyticsUnitBreakdown');
    if (unitEl) {
      if (!analytics.unitStats.length) {
        unitEl.innerHTML = '<p class="text-muted" style="font-size:13.5px;">Unit-level strong &amp; weak diagnostics appear once you submit tests created via the Custom Mock Builder or Exam Centre.</p>';
      } else {
        unitEl.innerHTML = `
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Subject &amp; Unit</th><th>Marks</th><th>Accuracy</th><th>Tier</th></tr></thead>
              <tbody>
                ${analytics.unitStats.map((u) => {
                  const tier = u.scorePct >= 75 ? '<span class="badge badge-green">Strong</span>' : u.scorePct < 60 ? '<span class="badge badge-amber">Weak — Revise</span>' : '<span class="badge badge-blue">Moderate</span>';
                  return `
                    <tr>
                      <td><strong>${ui.escapeHtml(u.subjectName)}</strong> — Unit ${u.unitNumber}</td>
                      <td>${u.marksAwarded} / ${u.maxMarks} (${u.scorePct}%)</td>
                      <td>${u.accuracyPct}%</td>
                      <td>${tier}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    }

    const recEl = document.getElementById('analyticsRecommendations');
    if (recEl) {
      recEl.innerHTML = analytics.recommendations.map((r) => `
        <div style="padding:12px; border-radius:10px; background:var(--accent-soft); border:1px solid var(--border-accent); margin-bottom:10px;">
          <p style="font-size:13.5px; margin-bottom:8px;">${ui.escapeHtml(lang === 'ta' ? r.messageTa : r.messageEn)}</p>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <a href="mock-tests.html?subject=${encodeURIComponent(r.subjectId)}&unit=${r.unitNumber}" class="btn btn-secondary btn-sm">Practice Unit Mock</a>
            <a href="revision-planner.html?subject=${encodeURIComponent(r.subjectId)}" class="btn btn-primary btn-sm">Schedule Revision</a>
          </div>
        </div>
      `).join('');
    }

    const histEl = document.getElementById('analyticsHistoryTable');
    if (histEl) {
      if (!attempts.length) {
        histEl.innerHTML = '<p class="text-muted">No recorded examination attempts found.</p>';
      } else {
        histEl.innerHTML = `
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Test</th><th>Subject</th><th>Score</th><th>Percentage</th><th>Time Taken</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                ${attempts.map((a) => `
                  <tr>
                    <td><strong>${ui.escapeHtml(a.test_title || 'Mock Exam')}</strong></td>
                    <td>${ui.escapeHtml(a.subject_id || '—')}</td>
                    <td>${a.marks_obtained ?? a.score ?? 0} / ${a.total_marks ?? 0}</td>
                    <td><span class="badge ${Number(a.percentage) >= 60 ? 'badge-green' : 'badge-amber'}">${a.percentage}%</span></td>
                    <td>${formatDuration(a.time_taken_seconds)}</td>
                    <td>${ui.escapeHtml(a.status || 'evaluated')}</td>
                    <td class="text-dim">${new Date(a.submitted_at || a.created_at).toLocaleDateString()}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    }
  }

  async function boot(ctx) {
    ui.initAppShell('exam-analytics', 'Examination Performance Analytics', 'Real-Time Score Trends, Unit Accuracy & Weak-Area Insights');
    const banner = document.getElementById('analyticsStatusBanner');
    const userId = ctx && ctx.user ? ctx.user.id : null;

    const [subRes, mockAttempts, legacyAttempts] = await Promise.all([
      fetchExamSubjects(),
      userId ? fetchMockTestAttempts(userId) : Promise.resolve([]),
      userId ? fetchTestAttempts(userId) : Promise.resolve([])
    ]);

    const subjects = subRes.items || [];
    const completedMockIds = (mockAttempts || []).filter((a) => a.status !== 'in_progress').slice(0, 25).map((a) => a.id);
    const answersNested = completedMockIds.length
      ? await Promise.all(completedMockIds.map((id) => fetchMockTestAnswers(id)))
      : [];
    const answers = answersNested.flat();

    const combinedAttempts = [
      ...(mockAttempts || []),
      ...(legacyAttempts || []).map((t) => ({
        id: t.id,
        test_title: t.test_title || 'Mock Test',
        subject_id: t.subject_id || 'financial-accounting',
        status: 'evaluated',
        marks_obtained: t.score,
        total_marks: t.total_marks,
        percentage: t.percentage,
        time_taken_seconds: t.time_taken_seconds,
        duration_minutes: Math.max(5, Math.ceil((Number(t.time_taken_seconds) || 600) / 60)),
        created_at: t.created_at
      }))
    ];

    if (!userId && banner) {
      banner.className = 'form-feedback visible info';
      banner.textContent = 'Sign in on login.html to view your personal examination analytics persisted in Supabase.';
    }

    const analytics = computeStudentExamAnalytics({ subjects, attempts: combinedAttempts, answers });
    renderAnalytics(ctx, analytics, subjects, combinedAttempts);

    if (userId && !realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        'exam-analytics-sync',
        [{ table: 'mock_test_attempts', filter: `user_id=eq.${userId}` }],
        () => boot(ctx)
      );
    }
  }

  if (window.AccountifyAuthContext) {
    boot(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => boot(e.detail), { once: true });
  }
})();
