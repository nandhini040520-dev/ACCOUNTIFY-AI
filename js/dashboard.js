/**
 * Accountify AI — Student Dashboard & Live Supabase Telemetry Controller
 * - Connects strictly to authenticated Supabase rows via fetchDashboardTelemetry()
 * - Auto-refreshes via Supabase Realtime when practice attempts, mock tests, bookmarks,
 *   video progress, or chapter progress change
 * - Zero fake dashboard counts or fabricated success banners
 */

import {
  fetchDashboardTelemetry,
  createExamReminder,
  deleteExamReminder,
  subscribeToRealtimeChanges
} from './content-service.js';
import { hasPremiumAccess } from './subscription.js';

(function () {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  const Renderer = window.AccountifyAiRenderer;
  if (!ui) return;

  function isTa() {
    return i18n && i18n.getLanguage() === 'ta';
  }

  let currentUserId = null;
  let lastTelemetry = null;
  let eventsBound = false;
  let realtimeCleanup = null;

  function renderWelcome() {
    const el = document.getElementById('dashboardWelcome');
    if (!el) return;

    const ta = isTa();
    const profile = ui.getStudentProfile();
    const authCtx = window.AccountifyAuthContext || {};
    const isPremium = hasPremiumAccess(authCtx);
    const hour = new Date().getHours();
    const greeting = ta
      ? (hour < 12 ? 'காலை வணக்கம்' : (hour < 17 ? 'மதிய வணக்கம்' : 'மாலை வணக்கம்'))
      : (hour < 12 ? 'Good morning' : (hour < 17 ? 'Good afternoon' : 'Good evening'));

    const metaParts = [profile.college, profile.department, profile.academicYear, profile.currentSemester || profile.semester]
      .filter((v) => v && v !== 'Institution not set');

    el.innerHTML = `
      <div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
          <span class="badge badge-blue">${ui.escapeHtml(ta ? 'கணக்கியல் கற்போம். பயிற்சி செய்வோம். நிதியியலில் சிறப்போம்.' : 'Learn Accounting. Practice Accounting. Master Finance.')}</span>
          <span class="badge ${isPremium ? 'badge-amber' : 'badge-green'}">${ui.escapeHtml(isPremium ? (ta ? 'புரோ அணுகல்' : 'Pro Access') : (ta ? 'மாணவர் கணக்கு' : 'Student Account'))}</span>
        </div>
        <h1 style="font-size:24px; font-weight:800;">${ui.escapeHtml(greeting)}, ${ui.escapeHtml(profile.fullName || (ta ? 'மாணவர்' : 'Student'))}</h1>
        <p class="text-muted" style="font-size:13.5px; margin-top:4px;">
          ${ui.escapeHtml(metaParts.length ? metaParts.join(' • ') : (ta ? 'கணக்கியல் மாணவர் முகப்பு' : 'Accountancy Student Dashboard'))}
        </p>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <a href="practice-panel.html" class="btn btn-primary btn-sm">${ui.escapeHtml(ta ? 'AI உடன் பயிற்சி' : 'Practice with AI')}</a>
        <a href="subjects.html" class="btn btn-secondary btn-sm">${ui.escapeHtml(ta ? '13-பாட நூலகம்' : '13-Subject Library')}</a>
        <a href="books.html" class="btn btn-secondary btn-sm">${ui.escapeHtml(ta ? 'நூல்கள் & PDF' : 'Books & PDFs')}</a>
      </div>
    `;
  }

  function renderKpis(telemetry) {
    const grid = document.getElementById('dashboardKpis');
    if (!grid) return;

    const ta = isTa();
    const chaptersDone = telemetry ? Number(telemetry.studiedChaptersCount || telemetry.completedLessons || 0) : 0;
    const practiceCount = telemetry && Array.isArray(telemetry.practiceAttempts) ? telemetry.practiceAttempts.length : 0;
    const totalPracticeMarks = telemetry ? Number(telemetry.totalPracticeMarks || 0) : 0;
    const totalPracticeMax = telemetry ? Number(telemetry.totalPracticeMaxMarks || 0) : 0;
    const avgPracticePct = telemetry && telemetry.avgPracticePct !== null
      ? (ta ? `${telemetry.avgPracticePct}% சராசரி` : `${telemetry.avgPracticePct}% avg`)
      : (ta ? 'இன்னும் முயற்சி இல்லை' : 'No attempts yet');
    const avgMockPct = telemetry && telemetry.avgScorePct !== null ? `${telemetry.avgScorePct}%` : '—';
    const testCount = telemetry && telemetry.testAttempts ? telemetry.testAttempts.length : 0;
    const bookmarksCount = telemetry ? Number(telemetry.totalBookmarks || telemetry.savedNotesCount || 0) : 0;
    const watchedVideos = telemetry ? Number(telemetry.watchedVideosCount || 0) : 0;

    const cards = [
      {
        label: ta ? 'AI பயிற்சி மதிப்பெண்' : 'AI Practice Score',
        value: practiceCount ? `${totalPracticeMarks} / ${totalPracticeMax}` : (ta ? '0 புள்ளி' : '0 pts'),
        sub: ta ? `${practiceCount} சமர்ப்பிப்புகள் (${avgPracticePct})` : `${practiceCount} submissions (${avgPracticePct})`,
        accent: 'var(--brand-primary)'
      },
      {
        label: ta ? 'மாதிரித் தேர்வு சராசரி' : 'Mock Test Average',
        value: avgMockPct,
        sub: ta ? `Supabase-இல் ${testCount} தேர்வுகள்` : `${testCount} tests recorded in Supabase`,
        accent: 'var(--success)'
      },
      {
        label: ta ? 'படித்த அத்தியாயங்கள்' : 'Chapters Studied',
        value: String(chaptersDone),
        sub: ta ? `${telemetry ? telemetry.streakDays || 0 : 0}-நாள் தொடர் கற்றல்` : `${telemetry ? telemetry.streakDays || 0 : 0}-day active learning streak`,
        accent: 'var(--brand-accent)'
      },
      {
        label: ta ? 'சேமிப்பு & காணொளிகள்' : 'Saved & Watched',
        value: `${bookmarksCount} ★ • ${watchedVideos} ▶`,
        sub: ta ? 'புத்தகக்குறிகள் & பார்த்த காணொளிகள்' : 'Bookmarked materials & completed videos',
        accent: 'var(--warning)'
      }
    ];

    grid.innerHTML = cards.map((c) => `
      <div class="kpi-card">
        <div class="kpi-label">${ui.escapeHtml(c.label)}</div>
        <div class="kpi-value" style="color:${c.accent};">${ui.escapeHtml(c.value)}</div>
        <div class="kpi-sub">${ui.escapeHtml(c.sub)}</div>
      </div>
    `).join('');
  }

  function renderScoreTrendSvg(testAttempts, practiceAttempts) {
    const source = (practiceAttempts && practiceAttempts.length)
      ? practiceAttempts.slice(0, 6).reverse().map((a, i) => ({ label: `P${i + 1}`, pct: Number(a.percentage || 0) }))
      : (testAttempts || []).slice(0, 6).reverse().map((a, i) => ({ label: `T${i + 1}`, pct: Number(a.percentage || 0) }));

    if (!source.length) return '';

    const barW = 34;
    const gap = 16;
    const height = 84;
    const width = source.length * (barW + gap);

    const bars = source.map((pt, idx) => {
      const h = Math.max(6, Math.round((pt.pct / 100) * 56));
      const x = idx * (barW + gap) + 6;
      const y = height - h - 18;
      return `
        <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="url(#dashTrendGrad)"></rect>
        <text x="${x + barW / 2}" y="${height - 4}" text-anchor="middle" fill="#94a3b8" font-size="10">${ui.escapeHtml(`${pt.label} ${Math.round(pt.pct)}%`)}</text>
      `;
    }).join('');

    return `
      <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border-subtle);">
        <div class="text-dim" style="font-size:12px; font-weight:700; margin-bottom:8px;">Recent Score Trend</div>
        <svg viewBox="0 0 ${Math.max(220, width)} ${height}" style="width:100%; max-height:92px;" role="img" aria-label="Recent score trend">
          <defs><linearGradient id="dashTrendGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs>
          ${bars}
        </svg>
      </div>
    `;
  }

  function renderSubjectProgress(telemetry) {
    const listEl = document.getElementById('subjectProgressList');
    if (!listEl) return;

    const perfMap = {};
    if (telemetry && Array.isArray(telemetry.subjectPerformance)) {
      telemetry.subjectPerformance.forEach((item) => { perfMap[item.subjectId] = item; });
    }

    const progressBySubj = {};
    if (telemetry && Array.isArray(telemetry.studentProgress)) {
      telemetry.studentProgress.forEach((row) => {
        if (!progressBySubj[row.subject_id]) progressBySubj[row.subject_id] = [];
        progressBySubj[row.subject_id].push(row);
      });
    }

    const subjects = (window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects))
      ? window.AccountifyLibraryData.subjects
      : ((window.AccountifyData && window.AccountifyData.subjects) || []);

    const itemsHtml = subjects.slice(0, 8).map((s) => {
      const perf = perfMap[s.id];
      const chapLogs = progressBySubj[s.id] || [];
      const totalChapters = Array.isArray(s.chapters) && s.chapters.length ? s.chapters.length : 2;
      const completedChapters = chapLogs.filter((c) => c.status === 'completed' || Number(c.progress_percent) >= 100).length;
      const studyPct = Math.min(100, Math.round((completedChapters / totalChapters) * 100));
      const displayPct = perf ? perf.avgPercentage : studyPct;
      const subText = perf
        ? `Practice/Test Avg: ${perf.avgPercentage}% (${perf.attempts} tries)`
        : `${completedChapters}/${totalChapters} chapters studied`;

      return `
        <a href="subjects.html?subject=${encodeURIComponent(s.id)}" style="display:block; text-decoration:none; color:inherit; padding:10px 0; border-bottom:1px solid var(--border-subtle);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
            <strong style="font-size:13.5px;">${ui.escapeHtml(s.name)}</strong>
            <span class="text-dim" style="font-size:12px;">${ui.escapeHtml(subText)}</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${Math.max(displayPct > 0 ? 4 : 0, displayPct)}%;"></div></div>
        </a>
      `;
    }).join('');

    listEl.innerHTML = itemsHtml + (telemetry ? renderScoreTrendSvg(telemetry.testAttempts || [], telemetry.practiceAttempts || []) : '');
  }

  function renderQuickActions() {
    const grid = document.getElementById('quickActionsGrid');
    if (!grid) return;

    const actions = [
      { title: 'AI Practice Panel', desc: 'Step-by-step answer marking & feedback', href: 'practice-panel.html', icon: 'file-check' },
      { title: '13-Subject Library', desc: 'Chapters, solved tables & definitions', href: 'subjects.html', icon: 'book-open' },
      { title: 'Open Books & PDFs', desc: 'OpenStax, ICAI BoS & IFRS resources', href: 'books.html', icon: 'book-open' },
      { title: 'Video Centre', desc: 'Tamil & English YouTube playlists', href: 'videos.html', icon: 'video' },
      { title: '19-Method Formulas', desc: 'Formulas, rules, examples & quizzes', href: 'formulas.html', icon: 'sigma' },
      { title: 'Practical Accounting Lab', desc: 'Interactive calculators saved to Supabase', href: 'accounting-lab.html', icon: 'calculator' }
    ];

    grid.innerHTML = actions.map((a) => `
      <a href="${a.href}" class="quick-action-card">
        <div class="subject-icon" style="width:36px; height:36px;">${ui.getIcon(a.icon)}</div>
        <div>
          <div style="font-size:14px; font-weight:750;">${ui.escapeHtml(a.title)}</div>
          <div class="text-dim" style="font-size:12px; margin-top:2px;">${ui.escapeHtml(a.desc)}</div>
        </div>
      </a>
    `).join('');
  }

  function renderRecentActivity(telemetry) {
    const feed = document.getElementById('recentActivityFeed');
    if (!feed) return;

    const items = (telemetry && Array.isArray(telemetry.recentActivities)) ? telemetry.recentActivities : [];
    if (!items.length) {
      feed.innerHTML = '<p class="text-muted" style="font-size:13px;">No student activities saved in Supabase yet. Complete a practice question, test, lab worksheet, or bookmark a resource to see live activity here.</p>';
      return;
    }

    feed.innerHTML = items.slice(0, 6).map((item) => `
      <div style="padding:10px 0; border-bottom:1px solid var(--border-subtle); display:flex; justify-content:space-between; gap:10px;">
        <div>
          <div style="font-size:13.5px; font-weight:650;">${ui.escapeHtml(item.title || 'Learning Activity')}</div>
          <div class="text-dim" style="font-size:12px;">${ui.escapeHtml(item.at ? new Date(item.at).toLocaleString() : '')}</div>
        </div>
        ${item.type ? `<span class="badge badge-blue" style="align-self:center;">${ui.escapeHtml(item.type)}</span>` : ''}
      </div>
    `).join('');
  }

  function renderPracticeHistory(telemetry) {
    const panel = document.getElementById('practiceHistoryPanel');
    if (!panel) return;

    const attempts = (telemetry && Array.isArray(telemetry.practiceAttempts)) ? telemetry.practiceAttempts : [];
    if (!attempts.length) {
      panel.innerHTML = `
        <div style="padding:18px; text-align:center; background:var(--bg-muted-panel); border:1px solid var(--border-subtle); border-radius:var(--radius-sm);">
          <p class="text-muted" style="font-size:13.5px; margin-bottom:10px;">No AI practice submissions recorded yet.</p>
          <a href="practice-panel.html" class="btn btn-primary btn-sm">Try First AI Practice Question</a>
        </div>
      `;
      return;
    }

    panel.innerHTML = `<div style="display:flex; flex-direction:column; gap:10px;">
      ${attempts.slice(0, 8).map((att, idx) => {
        const pct = Number(att.percentage || 0);
        return `
          <div style="padding:12px; border-radius:var(--radius-sm); background:var(--bg-muted-panel); border:1px solid var(--border-subtle); display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div style="min-width:0; flex:1;">
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
                <span class="badge badge-blue">${ui.escapeHtml(att.subject_id || 'Accountancy')}</span>
                <span class="badge ${pct >= 75 ? 'badge-green' : 'badge-amber'}">${ui.escapeHtml(String(att.marks_obtained))} / ${ui.escapeHtml(String(att.max_marks))} (${Math.round(pct)}%)</span>
              </div>
              <p style="font-size:13px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${ui.escapeHtml(att.question_text || '')}</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-review-practice="${idx}">View Feedback</button>
          </div>
        `;
      }).join('')}
    </div>`;
  }

  function renderWeakTopicsAndSuggestions(telemetry) {
    const panel = document.getElementById('weakTopicsPanel');
    if (!panel) return;

    const weak = (telemetry && Array.isArray(telemetry.weakTopics)) ? telemetry.weakTopics : [];
    const attempts = (telemetry && Array.isArray(telemetry.practiceAttempts)) ? telemetry.practiceAttempts : [];

    const latestTips = [];
    attempts.slice(0, 3).forEach((a) => {
      const evalPayload = a.evaluation_json || a.ai_feedback_json || {};
      const tips = Array.isArray(evalPayload.suggestionsForImprovement) ? evalPayload.suggestionsForImprovement : [];
      tips.forEach((t) => {
        if (!latestTips.includes(t)) latestTips.push(t);
      });
    });

    if (!weak.length && !latestTips.length) {
      panel.innerHTML = '<div style="padding:14px; border-radius:var(--radius-sm); background:var(--bg-muted-panel); border:1px solid var(--border-subtle);"><p class="text-muted" style="font-size:13.5px; line-height:1.6;">Submit answers in the <strong>AI Accounting Practice Panel</strong> or <strong>Mock Tests</strong> to unlock subject-wise weak topic detection and targeted study recommendations.</p></div>';
      return;
    }

    const weakHtml = weak.length
      ? `<div style="margin-bottom:12px;"><div class="text-dim" style="font-size:12px; font-weight:700; margin-bottom:6px;">Subjects Below 65% Average</div>
          ${weak.map((w) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; border-radius:8px; background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.3); margin-bottom:6px;">
              <div><strong style="font-size:13px;">${ui.escapeHtml(w.subjectName || w.subjectId)}</strong><div class="text-dim" style="font-size:11.5px;">Average: ${Math.round(w.avgPercentage)}% across ${w.attempts} submissions</div></div>
              <a href="practice-panel.html?subject=${encodeURIComponent(w.subjectId)}" class="btn btn-secondary btn-sm">Practice Now</a>
            </div>
          `).join('')}
        </div>`
      : '<p class="text-muted" style="font-size:13px; margin-bottom:10px;"><span class="badge badge-green">Great Progress</span> All evaluated subjects are above 65% average.</p>';

    const tipsHtml = latestTips.length
      ? `<div><div class="text-dim" style="font-size:12px; font-weight:700; margin-bottom:6px;">Recommended Focus Areas</div><ul class="drawer-list">${latestTips.slice(0, 5).map((t) => `<li>${ui.escapeHtml(t)}</li>`).join('')}</ul></div>`
      : '';

    panel.innerHTML = weakHtml + tipsHtml;
  }

  function renderRecentChapters(telemetry) {
    const listEl = document.getElementById('recentChaptersList');
    if (!listEl) return;

    const rows = (telemetry && Array.isArray(telemetry.studentProgress)) ? telemetry.studentProgress : [];
    if (!rows.length) {
      listEl.innerHTML = '<p class="text-muted" style="font-size:13.5px;">Open any subject in the <a href="subjects.html" style="color:var(--brand-accent); text-decoration:underline;">13-Subject Library</a> to record studied chapters in Supabase.</p>';
      return;
    }

    listEl.innerHTML = rows.slice(0, 6).map((r) => {
      const done = r.status === 'completed' || Number(r.progress_percent) >= 100;
      return `
        <a href="subjects.html?subject=${encodeURIComponent(r.subject_id || '')}" style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--border-subtle); text-decoration:none; color:inherit;">
          <div>
            <div style="font-size:13.5px; font-weight:650;">${ui.escapeHtml(r.chapter_title || r.chapter_key || 'Chapter')}</div>
            <div class="text-dim" style="font-size:11.5px;">${ui.escapeHtml(r.subject_id || 'Accountancy')}</div>
          </div>
          <span class="badge ${done ? 'badge-green' : 'badge-blue'}">${done ? 'Studied ✓' : `${Math.round(Number(r.progress_percent || 50))}%`}</span>
        </a>
      `;
    }).join('');
  }

  function renderSavedSummary(telemetry) {
    const panel = document.getElementById('savedItemsSummaryPanel');
    if (!panel) return;

    const notesSaved = telemetry ? Number(telemetry.savedNotesCount || 0) : 0;
    const totalBm = telemetry ? Number(telemetry.totalBookmarks || 0) : 0;
    const watched = telemetry ? Number(telemetry.watchedVideosCount || 0) : 0;
    const aiCalls = telemetry ? Number(telemetry.aiUsageCount || 0) : 0;

    panel.innerHTML = `
      <div class="quick-stats-mini-grid">
        <a href="books.html" class="card" style="padding:12px; text-decoration:none; color:inherit; background:var(--bg-muted-panel);">
          <div class="text-dim" style="font-size:11.5px;">Saved Resources</div>
          <div style="font-size:20px; font-weight:800; color:var(--brand-accent);">${totalBm}</div>
          <div class="text-muted" style="font-size:11.5px;">Books, Notes &amp; Videos ★</div>
        </a>
        <a href="videos.html" class="card" style="padding:12px; text-decoration:none; color:inherit; background:var(--bg-muted-panel);">
          <div class="text-dim" style="font-size:11.5px;">Watched Videos</div>
          <div style="font-size:20px; font-weight:800; color:var(--success);">${watched}</div>
          <div class="text-muted" style="font-size:11.5px;">Resume Video Centre →</div>
        </a>
        <a href="notes.html" class="card" style="padding:12px; text-decoration:none; color:inherit; background:var(--bg-muted-panel);">
          <div class="text-dim" style="font-size:11.5px;">Bookmarked Notes</div>
          <div style="font-size:20px; font-weight:800; color:var(--warning);">${notesSaved}</div>
          <div class="text-muted" style="font-size:11.5px;">Open Smart Notes →</div>
        </a>
        <a href="tutor.html" class="card" style="padding:12px; text-decoration:none; color:inherit; background:var(--bg-muted-panel);">
          <div class="text-dim" style="font-size:11.5px;">AI Tutor &amp; Solver Queries</div>
          <div style="font-size:20px; font-weight:800; color:var(--brand-primary);">${aiCalls}</div>
          <div class="text-muted" style="font-size:11.5px;">Open AI Tutor →</div>
        </a>
      </div>
    `;
  }

  function renderReminders(reminders) {
    const listEl = document.getElementById('upcomingExamsList');
    const badgeEl = document.getElementById('examCountBadge');
    const list = Array.isArray(reminders) ? reminders : [];
    if (badgeEl) badgeEl.textContent = `${list.length} upcoming`;
    if (!listEl) return;

    if (!list.length) {
      listEl.innerHTML = '<p class="text-muted" style="font-size:13px;">No exam reminders added yet. Add your exam schedule below.</p>';
      return;
    }

    listEl.innerHTML = list.map((r) => `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--border-subtle);">
        <div>
          <div style="font-size:13.5px; font-weight:650;">${ui.escapeHtml(r.title)}</div>
          <div class="text-dim" style="font-size:12px;">${ui.escapeHtml(r.subject_name || 'Accounting')} • ${ui.escapeHtml(r.exam_date)}</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-delete-reminder="${ui.escapeHtml(r.id)}" aria-label="Delete reminder">✕</button>
      </div>
    `).join('');
  }

  function openPracticeReviewModal(idx) {
    const attempts = (lastTelemetry && Array.isArray(lastTelemetry.practiceAttempts)) ? lastTelemetry.practiceAttempts : [];
    const att = attempts[idx];
    if (!att) return;

    const drawer = document.getElementById('practiceReviewDrawer');
    const backdrop = document.getElementById('practiceReviewBackdrop');
    const badge = document.getElementById('practiceReviewBadge');
    const title = document.getElementById('practiceReviewTitle');
    const body = document.getElementById('practiceReviewBody');
    const retry = document.getElementById('practiceRetryLink');

    const fb = att.evaluation_json || att.ai_feedback_json || {};
    if (badge) badge.textContent = `${att.subject_id || 'Accountancy'} • ${att.marks_obtained}/${att.max_marks} (${Math.round(Number(att.percentage || 0))}%)`;
    if (title) title.textContent = (att.question_text || 'Practice Evaluation').slice(0, 70);
    if (retry) retry.href = `practice-panel.html?subject=${encodeURIComponent(att.subject_id || '')}&question=${encodeURIComponent(att.question_text || '')}`;

    const tableHtml = fb.correctTable && Renderer && typeof Renderer.renderAccountingTableHtml === 'function'
      ? Renderer.renderAccountingTableHtml(fb.correctTable)
      : '';

    if (body) {
      body.innerHTML = `
        <div class="drawer-section"><h4>Question</h4><p style="font-size:13.5px;">${ui.escapeHtml(att.question_text || '')}</p></div>
        <div class="drawer-section"><h4>Your Submitted Answer</h4><pre style="white-space:pre-wrap; font-family:inherit; font-size:13px; background:var(--bg-muted-panel); border:1px solid var(--border-subtle); padding:10px; border-radius:8px;">${ui.escapeHtml(att.student_answer || '')}</pre></div>
        ${fb.overallFeedback ? `<div class="drawer-section"><h4>AI Overall Feedback</h4><p style="font-size:13.5px;">${ui.escapeHtml(fb.overallFeedback)}</p></div>` : ''}
        ${fb.mistakeAnalysis ? `<div class="drawer-section"><h4>Mistake Analysis</h4><p style="font-size:13.5px;">${ui.escapeHtml(fb.mistakeAnalysis)}</p></div>` : ''}
        ${Array.isArray(fb.correctSolutionSteps) && fb.correctSolutionSteps.length
          ? `<div class="drawer-section"><h4>Correct Solution</h4><ol class="drawer-list">${fb.correctSolutionSteps.map((s) => `<li>${ui.escapeHtml(s)}</li>`).join('')}</ol>${tableHtml}</div>`
          : ''}
        ${fb.correctFinalAnswer ? `<div class="drawer-section"><h4>Final Answer</h4><p style="font-weight:750;">${ui.escapeHtml(fb.correctFinalAnswer)}</p></div>` : ''}
      `;
    }

    if (backdrop) { backdrop.classList.add('open'); backdrop.setAttribute('aria-hidden', 'false'); }
    if (drawer) { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); }
  }

  function closePracticeReviewModal() {
    const drawer = document.getElementById('practiceReviewDrawer');
    const backdrop = document.getElementById('practiceReviewBackdrop');
    if (backdrop) { backdrop.classList.remove('open'); backdrop.setAttribute('aria-hidden', 'true'); }
    if (drawer) { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); }
  }

  async function refreshTelemetry() {
    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) return;
    currentUserId = authCtx.user.id;

    const telemetry = await fetchDashboardTelemetry(currentUserId);
    lastTelemetry = telemetry;

    renderKpis(telemetry);
    renderSubjectProgress(telemetry);
    renderRecentActivity(telemetry);
    renderPracticeHistory(telemetry);
    renderWeakTopicsAndSuggestions(telemetry);
    renderRecentChapters(telemetry);
    renderSavedSummary(telemetry);
    renderReminders(telemetry ? telemetry.examReminders : []);

    if (!realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        `student-dashboard-${currentUserId}`,
        [
          { table: 'practice_attempts', filter: `user_id=eq.${currentUserId}` },
          { table: 'test_attempts', filter: `user_id=eq.${currentUserId}` },
          { table: 'student_progress', filter: `user_id=eq.${currentUserId}` },
          { table: 'user_bookmarks', filter: `user_id=eq.${currentUserId}` },
          { table: 'video_progress', filter: `user_id=eq.${currentUserId}` },
          { table: 'accounting_lab_runs', filter: `user_id=eq.${currentUserId}` },
          { table: 'student_exam_reminders', filter: `user_id=eq.${currentUserId}` }
        ],
        () => refreshTelemetry()
      );
    }
  }

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;

    const form = document.getElementById('addExamReminderForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUserId) return;
        const titleEl = document.getElementById('examTitleInput');
        const dateEl = document.getElementById('examDateInput');

        const title = titleEl ? titleEl.value.trim() : '';
        const dt = dateEl ? dateEl.value : '';
        if (!title || !dt) return;

        const res = await createExamReminder(currentUserId, title, 'Accounting', dt);
        if (res && res.ok) {
          if (titleEl) titleEl.value = '';
          await refreshTelemetry();
        }
      });
    }

    document.addEventListener('click', async (e) => {
      const delBtn = e.target.closest('[data-delete-reminder]');
      if (delBtn && currentUserId) {
        await deleteExamReminder(currentUserId, delBtn.getAttribute('data-delete-reminder'));
        await refreshTelemetry();
        return;
      }

      const reviewBtn = e.target.closest('[data-review-practice]');
      if (reviewBtn) {
        openPracticeReviewModal(Number(reviewBtn.getAttribute('data-review-practice')));
      }
    });

    const closeBtn = document.getElementById('practiceReviewCloseBtn');
    const backdrop = document.getElementById('practiceReviewBackdrop');
    if (closeBtn) closeBtn.addEventListener('click', closePracticeReviewModal);
    if (backdrop) backdrop.addEventListener('click', closePracticeReviewModal);

    window.addEventListener('accountify:language-changed', () => {
      renderWelcome();
      renderKpis(lastTelemetry);
      renderQuickActions();
      if (lastTelemetry) renderSubjectProgress(lastTelemetry);
    });

    window.addEventListener('beforeunload', () => {
      if (realtimeCleanup) realtimeCleanup();
    });
  }

  function start(authContext) {
    if (authContext) window.AccountifyAuthContext = authContext;
    ui.initAppShell(
      'overview',
      'Student Learning Dashboard',
      'Learn Accounting. Practice Accounting. Master Finance.'
    );
    renderWelcome();
    renderKpis(null);
    renderSubjectProgress(null);
    renderQuickActions();
    renderRecentActivity(null);
    renderPracticeHistory(null);
    renderWeakTopicsAndSuggestions(null);
    renderRecentChapters(null);
    renderSavedSummary(null);
    bindEvents();
    refreshTelemetry();
  }

  if (window.AccountifyAuthContext) {
    start(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => start(e.detail), { once: true });
  }
})();
