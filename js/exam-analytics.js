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
  let lastAnalyticsState = null;

  function t(key, fallback) {
    return i18n ? i18n.t(key, fallback) : (fallback || key);
  }

  function getLang() {
    return i18n && i18n.getLanguage() === 'ta' ? 'ta' : 'en';
  }

  function formatDuration(secs) {
    const s = Math.max(0, Math.round(Number(secs) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    if (getLang() === 'ta') {
      return m > 0 ? `${m} நி ${rem} வி` : `${rem} வி`;
    }
    return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
  }

  function renderAnalytics(ctx, analytics, subjects, attempts) {
    lastAnalyticsState = { ctx, analytics, subjects, attempts };
    const lang = getLang();
    const isTa = lang === 'ta';
    const totalScheduled = analytics.completedCount + analytics.inProgressCount;
    const completionRate = totalScheduled > 0
      ? Math.round((analytics.completedCount / totalScheduled) * 100)
      : 0;

    const kpiEl = document.getElementById('analyticsKpiGrid');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <article class="kpi-card">
          <div class="kpi-label">${ui.escapeHtml(isTa ? 'ஒட்டுமொத்த சராசரி மதிப்பெண்' : 'Overall Average Score')}</div>
          <div class="kpi-value">${analytics.completedCount ? `${analytics.averageScore}%` : '—'}</div>
          <div class="kpi-sub text-dim">${ui.escapeHtml(isTa ? `${analytics.completedCount} நிறைவடைந்த தேர்வுகள்` : `${analytics.completedCount} completed tests`)}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">${ui.escapeHtml(isTa ? 'உயர்ந்த தேர்வு மதிப்பெண்' : 'Highest Exam Score')}</div>
          <div class="kpi-value">${analytics.completedCount ? `${analytics.highestScore}%` : '—'}</div>
          <div class="kpi-sub text-dim">${ui.escapeHtml(isTa ? `நிறைவு விகிதம்: ${completionRate}%` : `Completion Rate: ${completionRate}%`)}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">${ui.escapeHtml(isTa ? 'விடைத் துல்லியம் %' : 'Answer Accuracy %')}</div>
          <div class="kpi-value">${analytics.completedCount ? `${analytics.overallAccuracyPct}%` : '—'}</div>
          <div class="kpi-sub text-dim">${ui.escapeHtml(isTa ? 'மதிப்பிடப்பட்ட விடைகளின் அடிப்படையில்' : 'Across evaluated answers')}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">${ui.escapeHtml(isTa ? 'சராசரி நேரத் திறன்' : 'Avg Time Efficiency')}</div>
          <div class="kpi-value">${analytics.completedCount ? formatDuration(analytics.avgTimeSeconds) : '—'}</div>
          <div class="kpi-sub text-dim">${ui.escapeHtml(isTa ? `ஒதுக்கப்பட்ட நேரத்தில் ${analytics.timeUtilizationPct}%` : `${analytics.timeUtilizationPct}% of allotted budget`)}</div>
        </article>
      `;
    }

    const subjEl = document.getElementById('analyticsSubjectChart');
    if (subjEl) {
      if (!analytics.subjectStats.length) {
        subjEl.innerHTML = `<p class="text-muted" style="font-size:13.5px;">${ui.escapeHtml(isTa ? 'தேர்வு முயற்சிகள் பதிவு செய்யப்படவில்லை — முதல் நேரத் தேர்வை முடித்தவுடன் பாடவாரியான மதிப்பெண் விவரங்கள் தானாகத் தோன்றும்.' : '0 Attempts Recorded — Subject marks bars will appear automatically after completing your first timed exam.')}</p>`;
      } else {
        subjEl.innerHTML = analytics.subjectStats.map((s) => `
          <div style="margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:5px;">
              <strong>${ui.escapeHtml(s.subjectName)}</strong>
              <span>${s.avgPercentage}% (${s.totalMarksObtained}/${s.totalMaxMarks}${isTa ? ' மதி.' : 'M'})</span>
            </div>
            <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${Math.min(100, s.avgPercentage)}%;"></div></div>
          </div>
        `).join('');
      }
    }

    const trendEl = document.getElementById('analyticsTrendChart');
    if (trendEl) {
      if (!analytics.trend.length) {
        trendEl.innerHTML = `<p class="text-muted" style="font-size:13.5px;">${ui.escapeHtml(isTa ? 'தேர்வு வரலாற்றுப் போக்கு இன்னும் இல்லை. முன்னேற்றத்தை ஒப்பிட பல மாதிரித் தேர்வுகளை எழுதுங்கள்.' : 'No examination history trend yet. Attempt multiple mock tests to compare progress over time.')}</p>`;
      } else {
        trendEl.innerHTML = `
          <div style="display:flex; align-items:flex-end; gap:10px; height:170px; padding:12px 6px; border-bottom:1px solid var(--border-subtle); overflow-x:auto;">
            ${analytics.trend.map((tItem) => {
              const h = Math.max(12, Math.min(100, Number(tItem.percentage || 0)));
              const color = tItem.percentage >= 75 ? 'var(--success)' : tItem.percentage >= 50 ? 'var(--accent-primary)' : 'var(--warning)';
              return `
                <div style="display:flex; flex-direction:column; align-items:center; min-width:56px; flex:1;">
                  <span style="font-size:11px; font-weight:700; margin-bottom:4px;">${tItem.percentage}%</span>
                  <div style="width:28px; height:${h}%; background:${color}; border-radius:6px 6px 0 0;" title="${ui.escapeHtml(tItem.label)}: ${tItem.percentage}%"></div>
                  <span class="text-dim" style="font-size:10px; margin-top:6px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:64px;">${ui.escapeHtml(tItem.label)}</span>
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
        unitEl.innerHTML = `<p class="text-muted" style="font-size:13.5px;">${ui.escapeHtml(isTa ? 'மாதிரித் தேர்வுகளைச் சமர்ப்பித்தவுடன் அலகு வாரியான வலிமை மற்றும் பலவீனப் பகுப்பாய்வு இங்கே தோன்றும்.' : 'Unit-level strong & weak diagnostics appear once you submit tests created via the Custom Mock Builder or Exam Centre.')}</p>`;
      } else {
        unitEl.innerHTML = `
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>${ui.escapeHtml(isTa ? 'பாடம் & அலகு' : 'Subject & Unit')}</th><th>${ui.escapeHtml(isTa ? 'மதிப்பெண்' : 'Marks')}</th><th>${ui.escapeHtml(isTa ? 'துல்லியம்' : 'Accuracy')}</th><th>${ui.escapeHtml(isTa ? 'நிலை' : 'Tier')}</th></tr></thead>
              <tbody>
                ${analytics.unitStats.map((u) => {
                  const tier = u.scorePct >= 75
                    ? `<span class="badge badge-green">${ui.escapeHtml(isTa ? 'வலிமை' : 'Strong')}</span>`
                    : u.scorePct < 60
                      ? `<span class="badge badge-amber">${ui.escapeHtml(isTa ? 'கவனம் தேவை — திருப்புக' : 'Weak — Revise')}</span>`
                      : `<span class="badge badge-blue">${ui.escapeHtml(isTa ? 'நடுத்தரம்' : 'Moderate')}</span>`;
                  return `
                    <tr>
                      <td><strong>${ui.escapeHtml(u.subjectName)}</strong> — ${ui.escapeHtml(isTa ? `அலகு ${u.unitNumber}` : `Unit ${u.unitNumber}`)}</td>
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
            <a href="mock-tests.html?subject=${encodeURIComponent(r.subjectId)}&unit=${r.unitNumber}" class="btn btn-secondary btn-sm">${ui.escapeHtml(isTa ? 'அலகு மாதிரித் தேர்வு' : 'Practice Unit Mock')}</a>
            <a href="revision-planner.html?subject=${encodeURIComponent(r.subjectId)}" class="btn btn-primary btn-sm">${ui.escapeHtml(isTa ? 'திருப்புதல் திட்டமிடுக' : 'Schedule Revision')}</a>
          </div>
        </div>
      `).join('');
    }

    const histEl = document.getElementById('analyticsHistoryTable');
    if (histEl) {
      if (!attempts.length) {
        histEl.innerHTML = `<p class="text-muted">${ui.escapeHtml(isTa ? 'தேர்வு முயற்சிகள் எதுவும் இல்லை.' : 'No recorded examination attempts found.')}</p>`;
      } else {
        histEl.innerHTML = `
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>${ui.escapeHtml(isTa ? 'தேர்வு' : 'Test')}</th><th>${ui.escapeHtml(isTa ? 'பாடம்' : 'Subject')}</th><th>${ui.escapeHtml(isTa ? 'மதிப்பெண்' : 'Score')}</th><th>${ui.escapeHtml(isTa ? 'சதவீதம்' : 'Percentage')}</th><th>${ui.escapeHtml(isTa ? 'எடுத்த நேரம்' : 'Time Taken')}</th><th>${ui.escapeHtml(isTa ? 'நிலை' : 'Status')}</th><th>${ui.escapeHtml(isTa ? 'தேதி' : 'Date')}</th></tr></thead>
              <tbody>
                ${attempts.map((a) => `
                  <tr>
                    <td><strong>${ui.escapeHtml(a.test_title || (isTa ? 'மாதிரித் தேர்வு' : 'Mock Exam'))}</strong></td>
                    <td>${ui.escapeHtml(a.subject_id || '—')}</td>
                    <td>${a.marks_obtained ?? a.score ?? 0} / ${a.total_marks ?? 0}</td>
                    <td><span class="badge ${Number(a.percentage) >= 60 ? 'badge-green' : 'badge-amber'}">${a.percentage}%</span></td>
                    <td>${formatDuration(a.time_taken_seconds)}</td>
                    <td>${ui.escapeHtml(isTa ? (a.status === 'evaluated' ? 'மதிப்பீடு முடிந்தது' : a.status === 'in_progress' ? 'நடைபெறுகிறது' : (a.status || 'மதிப்பீடு முடிந்தது')) : (a.status || 'evaluated'))}</td>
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
    const isTa = getLang() === 'ta';
    ui.initAppShell(
      'exam-analytics',
      isTa ? 'தேர்வு செயல்திறன் பகுப்பாய்வு' : 'Examination Performance Analytics',
      isTa ? 'நிகழ்நேர மதிப்பெண் போக்குகள், அலகுத் துல்லியம் & முன்னேற்றப் பரிந்துரைகள்' : 'Real-Time Score Trends, Unit Accuracy & Weak-Area Insights'
    );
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
        test_title: t.test_title || (isTa ? 'மாதிரித் தேர்வு' : 'Mock Test'),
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
      banner.textContent = isTa
        ? 'Supabase-இல் சேமிக்கப்பட்ட உங்கள் தனிப்பட்ட தேர்வு பகுப்பாய்வைக் காண login.html வழியாக உள்நுழையவும்.'
        : 'Sign in on login.html to view your personal examination analytics persisted in Supabase.';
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

  window.addEventListener('accountify:language-changed', () => {
    if (lastAnalyticsState) {
      renderAnalytics(
        lastAnalyticsState.ctx,
        lastAnalyticsState.analytics,
        lastAnalyticsState.subjects,
        lastAnalyticsState.attempts
      );
    }
  });

  if (window.AccountifyAuthContext) {
    boot(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => boot(e.detail), { once: true });
  }
})();
