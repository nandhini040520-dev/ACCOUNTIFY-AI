/**
 * Accountify AI — Smart Exam Preparation Centre Controller (Phase 5)
 * Integrates:
 * - Real-data Exam Preparation Dashboard KPIs & Weak Units
 * - 10-Subject Bilingual Exam Modules (Intro, Syllabus, Units 1-5+, Definitions, Formulas, Solved Examples)
 * - Filterable Unit-Wise Important Questions (2/5/10/13/16 Marks, 9 formats)
 * - Previous Year Question Bank PDFs (`exam_papers`) + Signed Download URLs
 * - Integrated Bilingual AI Study Assistant (`ai-tutor` Edge Function)
 */

import {
  fetchExamSubjects,
  fetchExamSyllabus,
  fetchExamUnits,
  fetchExamQuestions,
  fetchExamPapers,
  fetchMockTestsList,
  fetchMockTestAttempts,
  fetchMockTestAnswers,
  fetchTestAttempts,
  fetchFormulasList,
  fetchSolvedExamplesList,
  fetchUpcomingConfiguredExams,
  fetchDashboardTelemetry,
  computeStudentExamAnalytics,
  getSignedStorageUrl,
  recordChapterProgress,
  subscribeToRealtimeChanges
} from './content-service.js';
import { invokeAiEdgeFunction } from './ai-service.js';

(function () {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  if (!ui) return;

  let authContext = null;
  let realtimeCleanup = null;
  let allSubjects = [];
  let allUnits = [];
  let allSyllabi = [];
  let allQuestions = [];
  let allPapers = [];
  let allFormulas = [];
  let allSolved = [];
  let allMockTests = [];
  let activeSubjectId = 'financial-accounting';

  function getLang() {
    return i18n && i18n.getLanguage() === 'ta' ? 'ta' : 'en';
  }

  function pick(obj, enKey, taKey) {
    if (!obj) return '';
    if (getLang() === 'ta' && obj[taKey]) return obj[taKey];
    return obj[enKey] || obj[taKey] || '';
  }

  function setBanner(type, message) {
    const el = document.getElementById('examCenterBanner');
    if (!el) return;
    if (!message) {
      el.className = 'form-feedback';
      el.textContent = '';
      return;
    }
    el.className = `form-feedback visible ${type}`;
    el.textContent = message;
  }

  function formatSourceBadge(item) {
    if (item.is_verified || item.source_type === 'verified_pyq' || item.source_type === 'verified_syllabus') {
      return '<span class="badge badge-green">Verified Source</span>';
    }
    if (item.source_type === 'ai_generated_review') {
      return '<span class="badge badge-amber">AI Extracted / Practice</span>';
    }
    return '<span class="badge badge-blue">Practice Bank</span>';
  }

  function renderTabs() {
    const tabBtns = document.querySelectorAll('#examCenterTabs .lab-tab');
    const panels = {
      subjects: document.getElementById('examTabSubjects'),
      questions: document.getElementById('examTabQuestions'),
      papers: document.getElementById('examTabPapers'),
      assistant: document.getElementById('examTabAssistant')
    };

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab');
        tabBtns.forEach((b) => b.classList.toggle('active', b === btn));
        Object.entries(panels).forEach(([key, panel]) => {
          if (panel) panel.classList.toggle('hidden', key !== target);
        });
      });
    });
  }

  function renderHeroAndKpis(analytics, upcomingConfigured, reminders) {
    const student = ui.getStudentProfile();
    const heroEl = document.getElementById('examPrepHero');
    if (heroEl) {
      heroEl.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:20px;">
          <div style="max-width:680px;">
            <span class="badge badge-blue" style="margin-bottom:10px;">
              ${ui.getIcon('award')}
              <span>${ui.escapeHtml(student.degree || 'B.Com')} • ${ui.escapeHtml(student.academicYear || 'Commerce')} • ${ui.escapeHtml(student.currentSemester || 'Semester')}</span>
            </span>
            <h1 style="font-size:26px; font-weight:800; letter-spacing:-0.02em; margin-bottom:8px;">
              Smart Exam Preparation Centre${authContext && authContext.user ? `, ${ui.escapeHtml(student.fullName)}` : ''}
            </h1>
            <p class="text-muted" style="font-size:14.5px; line-height:1.6;">
              Master all 10 Accountancy subjects unit by unit in English &amp; தமிழ் — study verified syllabi, drill 2/5/10/13/16-mark problems, review question papers, and launch timed mock exams.
            </p>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <a href="mock-tests.html" class="btn btn-primary">${ui.getIcon('check-square')}<span>Build / Take Mock Test</span></a>
            <a href="exam-analytics.html" class="btn btn-secondary">Performance Analytics</a>
            <a href="revision-planner.html" class="btn btn-secondary">Revision Planner</a>
          </div>
        </div>
      `;
    }

    const upcomingCount = upcomingConfigured.length + reminders.length;
    const kpiEl = document.getElementById('examPrepKpiGrid');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <article class="kpi-card">
          <div class="kpi-label">Exam Subjects</div>
          <div class="kpi-value">${allSubjects.length}</div>
          <div class="kpi-sub text-dim">${allUnits.length} Bilingual Units</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Available Mock Tests</div>
          <div class="kpi-value">${allMockTests.length}</div>
          <div class="kpi-sub text-dim">+ Custom Builder Active</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Completed Mock Tests</div>
          <div class="kpi-value">${analytics.completedCount}</div>
          <div class="kpi-sub text-dim">${analytics.inProgressCount} in progress</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Average Exam Score</div>
          <div class="kpi-value">${analytics.completedCount ? `${analytics.averageScore}%` : '—'}</div>
          <div class="kpi-sub text-dim">${analytics.completedCount ? `Highest: ${analytics.highestScore}%` : 'No attempts recorded yet'}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Upcoming Exams</div>
          <div class="kpi-value">${upcomingCount}</div>
          <div class="kpi-sub text-dim">${upcomingCount ? 'Configured Dates' : 'No dates configured'}</div>
        </article>
      `;
    }
  }

  function renderWeakTopicsAndUpcoming(analytics, upcomingConfigured, reminders, recentAttempts) {
    const weakEl = document.getElementById('examPrepWeakTopics');
    if (weakEl) {
      const subjectBars = analytics.subjectStats.slice(0, 5).map((s) => `
        <div style="margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:4px;">
            <span><strong>${ui.escapeHtml(s.subjectName)}</strong> (${s.attempts} tests)</span>
            <span>${s.avgPercentage}%</span>
          </div>
          <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${Math.min(100, s.avgPercentage)}%;"></div></div>
        </div>
      `).join('');

      const weakUnitsHtml = analytics.weakUnits.length
        ? analytics.weakUnits.slice(0, 4).map((w) => `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px; border-radius:8px; background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.28); margin-bottom:8px;">
            <div>
              <strong>${ui.escapeHtml(w.subjectName)} — Unit ${w.unitNumber}</strong>
              <div class="text-dim" style="font-size:12px;">Score: ${w.scorePct}% • Accuracy: ${w.accuracyPct}% (${w.totalQuestions} Qs)</div>
            </div>
            <a href="mock-tests.html?subject=${encodeURIComponent(w.subjectId)}&unit=${w.unitNumber}" class="btn btn-sm btn-secondary">Drill Unit →</a>
          </div>
        `).join('')
        : `<p class="text-muted" style="font-size:13px;">${
            analytics.completedCount > 0
              ? 'No weak units (< 60%) detected across your evaluated answers.'
              : 'Complete a unit mock test or timed exam to generate data-backed weak-unit diagnostics and revision topics.'
          }</p>`;

      const recsHtml = analytics.recommendations.map((r) => `
        <li style="font-size:12.5px; color:var(--text-secondary); margin-bottom:4px;">${ui.escapeHtml(getLang() === 'ta' ? r.messageTa : r.messageEn)}</li>
      `).join('');

      weakEl.innerHTML = `
        ${subjectBars ? `<div style="margin-bottom:14px;">${subjectBars}</div>` : ''}
        <div style="margin-bottom:12px;">${weakUnitsHtml}</div>
        ${recsHtml ? `<div style="padding:10px; border-radius:8px; background:var(--accent-soft); border:1px solid var(--border-accent);"><strong style="font-size:12px;">Recommended Revision Focus</strong><ul style="margin:6px 0 0 18px;">${recsHtml}</ul></div>` : ''}
      `;
    }

    const resEl = document.getElementById('examPrepResourcesList');
    if (resEl) {
      const upcomingList = [
        ...upcomingConfigured.map((u) => ({ title: u.title, date: new Date(u.scheduled_date).toLocaleDateString(), badge: `${u.maximum_marks || u.total_marks}M` })),
        ...reminders.map((r) => ({ title: r.title, date: r.exam_date, badge: 'Reminder' }))
      ].slice(0, 4);

      const recentList = recentAttempts.slice(0, 4);

      resEl.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div class="text-dim" style="font-size:12px; font-weight:700;">UPCOMING CONFIGURED EXAMS</div>
          ${
            upcomingList.length
              ? upcomingList.map((u) => `<div class="profile-meta-row"><span>${ui.escapeHtml(u.title)}</span><span class="badge badge-blue">${ui.escapeHtml(u.date)} • ${ui.escapeHtml(u.badge)}</span></div>`).join('')
              : '<p class="text-muted" style="font-size:12.5px;">No upcoming exam dates are configured yet. Add exam dates in <a href="revision-planner.html">Revision Planner</a> or via Admin CMS.</p>'
          }
          <div class="text-dim" style="font-size:12px; font-weight:700; margin-top:6px;">RECENT TEST RESULTS</div>
          ${
            recentList.length
              ? recentList.map((a) => `
                <div class="profile-meta-row">
                  <span>${ui.escapeHtml(a.test_title || a.subject_id || 'Mock Exam')}</span>
                  <span class="badge ${Number(a.percentage) >= 60 ? 'badge-green' : 'badge-amber'}">${a.marks_obtained}/${a.total_marks} (${a.percentage}%)</span>
                </div>
              `).join('')
              : '<p class="text-muted" style="font-size:12.5px;">No completed exam attempts yet.</p>'
          }
        </div>
      `;
    }
  }

  function populateSubjectDropdowns() {
    const options = allSubjects.map((s) => `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(pick(s, 'title', 'title_ta'))}</option>`).join('');
    const selMain = document.getElementById('examSubjectSelector');
    const selQ = document.getElementById('qFilterSubject');
    const selPaper = document.getElementById('paperFilterSubject');
    const selAi = document.getElementById('aiAssistSubject');

    if (selMain) {
      selMain.innerHTML = options;
      selMain.value = activeSubjectId;
    }
    if (selQ) selQ.innerHTML = `<option value="all">All 10 Subjects</option>${options}`;
    if (selPaper) selPaper.innerHTML = `<option value="all">All 10 Subjects</option>${options}`;
    if (selAi) {
      selAi.innerHTML = options;
      selAi.value = activeSubjectId;
    }

    const chipsEl = document.getElementById('examSubjectChips');
    if (chipsEl) {
      chipsEl.innerHTML = allSubjects.map((s) => `
        <button type="button" class="lab-tab ${s.id === activeSubjectId ? 'active' : ''}" data-subject-chip="${ui.escapeHtml(s.id)}">
          ${ui.escapeHtml(pick(s, 'title', 'title_ta'))}
        </button>
      `).join('');
      chipsEl.querySelectorAll('[data-subject-chip]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeSubjectId = btn.getAttribute('data-subject-chip');
          if (selMain) selMain.value = activeSubjectId;
          renderSubjectModule();
          renderSubjectChipsActive();
        });
      });
    }

    syncAssistantUnitsDropdown();
  }

  function renderSubjectChipsActive() {
    document.querySelectorAll('[data-subject-chip]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-subject-chip') === activeSubjectId);
    });
  }

  function syncAssistantUnitsDropdown() {
    const selAiSub = document.getElementById('aiAssistSubject');
    const selAiUnit = document.getElementById('aiAssistUnit');
    if (!selAiSub || !selAiUnit) return;
    const units = allUnits.filter((u) => u.subject_id === selAiSub.value);
    selAiUnit.innerHTML = units.length
      ? units.map((u) => `<option value="Unit ${u.unit_number}: ${ui.escapeHtml(u.title)}">Unit ${u.unit_number}: ${ui.escapeHtml(pick(u, 'title', 'title_ta'))}</option>`).join('')
      : '<option value="Full Syllabus">Full Subject Syllabus</option>';
  }

  function renderSubjectModule() {
    const container = document.getElementById('examSubjectDetailWorkspace');
    if (!container) return;
    const subject = allSubjects.find((s) => s.id === activeSubjectId) || allSubjects[0];
    if (!subject) return;

    const launchBtn = document.getElementById('launchSubjectMockBtn');
    if (launchBtn) launchBtn.href = `mock-tests.html?subject=${encodeURIComponent(subject.id)}`;

    const units = allUnits.filter((u) => u.subject_id === subject.id);
    const syllabi = allSyllabi.filter((s) => s.subject_id === subject.id);
    const formulas = allFormulas.filter((f) => f.subject_id === subject.id);
    const solved = allSolved.filter((ex) => ex.subject_id === subject.id);
    const impQs = allQuestions.filter((q) => q.subject_id === subject.id && q.is_important);

    const syllabusHtml = syllabi.length
      ? syllabi.map((sy) => `
        <div style="padding:12px; border-radius:10px; border:1px solid var(--border-subtle); background:var(--bg-muted-panel); margin-bottom:10px;">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; margin-bottom:6px;">
            <strong>${ui.escapeHtml(sy.university)} • ${ui.escapeHtml(sy.degree)} (${ui.escapeHtml(sy.semester)})</strong>
            <span class="badge ${sy.is_verified_source ? 'badge-green' : 'badge-blue'}">${sy.is_verified_source ? 'Verified University Syllabus' : 'Reference Template'}</span>
          </div>
          <pre style="white-space:pre-wrap; font-family:inherit; font-size:12.5px; color:var(--text-secondary); line-height:1.55;">${ui.escapeHtml(pick(sy, 'syllabus_text_en', 'syllabus_text_ta'))}</pre>
          ${sy.source_reference ? `<p class="text-dim" style="font-size:11.5px; margin-top:6px;">Source: ${ui.escapeHtml(sy.source_reference)}</p>` : ''}
        </div>
      `).join('')
      : '<p class="text-muted">No syllabus templates published for this subject yet.</p>';

    const unitsHtml = units.map((u) => `
      <article class="card" style="margin-bottom:14px;">
        <div class="panel-header" style="margin-bottom:8px;">
          <div>
            <span class="badge badge-blue">Unit ${u.unit_number} • ${u.weightage_marks || 20} Marks Weightage</span>
            <h3 style="font-size:16px; font-weight:700; margin-top:6px;">${ui.escapeHtml(pick(u, 'title', 'title_ta'))}</h3>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm mark-unit-revised-btn" data-unit="${u.unit_number}" data-title="${ui.escapeHtml(u.title)}">Mark Unit Revised</button>
            <a href="mock-tests.html?subject=${encodeURIComponent(subject.id)}&unit=${u.unit_number}" class="btn btn-primary btn-sm">Unit ${u.unit_number} Mock</a>
          </div>
        </div>
        <p style="font-size:13.5px; margin-bottom:8px;"><strong>Syllabus Topics (${getLang() === 'ta' ? 'தமிழ் / EN' : 'EN'}):</strong> ${ui.escapeHtml(pick(u, 'topics_en', 'topics_ta'))}</p>
        ${(u.topics_ta && getLang() === 'en') ? `<p class="text-dim" style="font-size:12.5px; margin-bottom:8px;"><strong>தமிழ் தலைப்புகள்:</strong> ${ui.escapeHtml(u.topics_ta)}</p>` : ''}
        <p style="font-size:13px; margin-bottom:8px;"><strong>Key Definitions &amp; Rules:</strong> ${ui.escapeHtml(pick(u, 'definitions_en', 'definitions_ta'))}</p>
        <div style="padding:10px 12px; border-radius:8px; background:rgba(22,101,52,0.06); border:1px solid rgba(22,101,52,0.22); font-size:12.5px;">
          <strong>Revision Checklist:</strong> ${ui.escapeHtml(pick(u, 'revision_notes_en', 'revision_notes_ta'))}
        </div>
      </article>
    `).join('');

    container.innerHTML = `
      <div class="card" style="margin-bottom:16px;">
        <div class="panel-header">
          <div>
            <span class="badge badge-indigo">${ui.escapeHtml(subject.exam_weightage || '100 Marks Pattern')}</span>
            <h2 style="font-size:21px; font-weight:800; margin-top:6px;">${ui.escapeHtml(subject.title)} / ${ui.escapeHtml(subject.title_ta || '')}</h2>
          </div>
          <button type="button" id="askAiSubjectBtn" class="btn btn-secondary btn-sm">Ask AI Tutor on ${ui.escapeHtml(subject.title)}</button>
        </div>
        <p style="font-size:14px; line-height:1.6; margin-bottom:8px;">${ui.escapeHtml(subject.intro_en)}</p>
        ${subject.intro_ta ? `<p style="font-size:13.5px; color:var(--text-accent-ta); line-height:1.6; margin-bottom:10px;"><strong>தமிழ் அறிமுகம்:</strong> ${ui.escapeHtml(subject.intro_ta)}</p>` : ''}
        <div style="padding:10px 12px; border-radius:8px; background:var(--accent-soft); border:1px solid var(--border-accent); font-size:13px;">
          <strong>High-Yield Exam Focus:</strong> ${ui.escapeHtml(pick(subject, 'revision_summary_en', 'revision_summary_ta'))}
        </div>
      </div>

      <h3 style="font-size:16px; font-weight:700; margin-bottom:10px;">Unit-Wise Topics, Definitions &amp; Revision Notes (${units.length} Units)</h3>
      ${unitsHtml}

      <div class="grid-2" style="margin-top:18px; margin-bottom:18px;">
        <div class="card">
          <div class="panel-header">
            <h3 class="panel-title">Important Formulas (${formulas.length})</h3>
            <a href="formulas.html" class="btn btn-secondary btn-sm">All Formulas</a>
          </div>
          ${
            formulas.length
              ? formulas.slice(0, 5).map((f) => `
                <div style="padding:8px 0; border-bottom:1px solid var(--border-subtle);">
                  <strong style="font-size:13px;">${ui.escapeHtml(pick(f, 'title', 'title_ta'))}</strong>
                  <div style="font-family:monospace; font-size:12.5px; color:var(--success); margin-top:3px;">${ui.escapeHtml(f.formula_expression || '')}</div>
                </div>
              `).join('')
              : '<p class="text-muted" style="font-size:13px;">Check Formula Library or ask the AI Study Assistant for subject formulas.</p>'
          }
        </div>

        <div class="card">
          <div class="panel-header">
            <h3 class="panel-title">Solved Examples &amp; Practice Bank (${solved.length + impQs.length})</h3>
            <a href="practice-panel.html?subject=${encodeURIComponent(subject.id)}" class="btn btn-secondary btn-sm">AI Step-Marker</a>
          </div>
          ${
            solved.slice(0, 3).map((ex) => `
              <div style="padding:8px 0; border-bottom:1px solid var(--border-subtle);">
                <strong style="font-size:13px;">${ui.escapeHtml(pick(ex, 'title', 'title_ta'))}</strong>
                <div class="text-dim" style="font-size:12px; margin-top:2px;">${ui.escapeHtml((ex.problem_en || '').slice(0, 120))}...</div>
              </div>
            `).join('')
          }
          ${
            impQs.slice(0, 3).map((q) => `
              <div style="padding:8px 0; border-bottom:1px solid var(--border-subtle);">
                <span class="badge">${q.marks}M • Unit ${q.unit_number}</span>
                <div style="font-size:12.5px; margin-top:4px;">${ui.escapeHtml(pick(q, 'question_en', 'question_ta').slice(0, 140))}...</div>
              </div>
            `).join('')
          }
        </div>
      </div>

      <div class="card">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">University / College / Semester Syllabus</h3>
            <p class="text-dim" style="font-size:12px;">Configurable by administrators to match exact university regulations</p>
          </div>
        </div>
        ${syllabusHtml}
      </div>
    `;

    container.querySelectorAll('.mark-unit-revised-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!authContext || !authContext.user) {
          setBanner('info', 'Sign in with your student account to save unit revision progress in Supabase.');
          return;
        }
        const unitNum = btn.getAttribute('data-unit');
        const unitTitle = btn.getAttribute('data-title');
        const res = await recordChapterProgress(authContext.user.id, {
          subjectId: subject.id,
          chapterKey: `unit-${unitNum}`,
          chapterTitle: `Unit ${unitNum}: ${unitTitle}`,
          status: 'completed',
          progressPercent: 100
        });
        if (res.ok) {
          btn.textContent = 'Revised ✓';
          btn.classList.remove('btn-secondary');
          btn.classList.add('btn-primary');
        }
      });
    });

    const askBtn = document.getElementById('askAiSubjectBtn');
    if (askBtn) {
      askBtn.addEventListener('click', () => {
        const aiSub = document.getElementById('aiAssistSubject');
        if (aiSub) aiSub.value = subject.id;
        syncAssistantUnitsDropdown();
        const tabBtn = document.querySelector('#examCenterTabs [data-tab="assistant"]');
        if (tabBtn) tabBtn.click();
      });
    }
  }

  function renderQuestionsTab() {
    const subVal = (document.getElementById('qFilterSubject') || {}).value || 'all';
    const unitVal = (document.getElementById('qFilterUnit') || {}).value || 'all';
    const marksVal = (document.getElementById('qFilterMarks') || {}).value || 'all';
    const typeVal = (document.getElementById('qFilterType') || {}).value || 'all';
    const diffVal = (document.getElementById('qFilterDifficulty') || {}).value || 'all';

    const filtered = allQuestions.filter((q) => {
      if (subVal !== 'all' && q.subject_id !== subVal) return false;
      if (unitVal !== 'all' && Number(q.unit_number) !== Number(unitVal)) return false;
      if (marksVal !== 'all' && Number(q.marks) !== Number(marksVal)) return false;
      if (typeVal !== 'all' && q.question_type !== typeVal) return false;
      if (diffVal !== 'all' && q.difficulty !== diffVal) return false;
      return true;
    });

    const metaEl = document.getElementById('examQuestionsMeta');
    if (metaEl) {
      metaEl.textContent = `Showing ${filtered.length} question(s) across selected unit, mark weight, and difficulty filters.`;
    }

    const listEl = document.getElementById('examQuestionsList');
    if (!listEl) return;

    if (!filtered.length) {
      listEl.innerHTML = '<div class="card"><p class="text-muted">No questions match the selected filters. Try broadening Unit, Marks, or Question Format.</p></div>';
      return;
    }

    listEl.innerHTML = filtered.map((q) => `
      <article class="card" style="margin-bottom:14px;">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
          <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
            <span class="badge badge-indigo">${q.marks} Marks</span>
            <span class="badge badge-blue">Unit ${q.unit_number} • ${ui.escapeHtml(q.chapter_name || q.subject_id)}</span>
            <span class="badge">${ui.escapeHtml(String(q.question_type || '').replace(/_/g, ' ').toUpperCase())}</span>
            ${formatSourceBadge(q)}
          </div>
          <span class="text-dim" style="font-size:12px;">${ui.escapeHtml(q.difficulty || 'intermediate')}</span>
        </div>

        <h3 style="font-size:15px; line-height:1.5; margin-bottom:6px;">${ui.escapeHtml(q.question_en)}</h3>
        ${q.question_ta ? `<p style="font-size:13.5px; color:var(--text-accent-ta); line-height:1.5; margin-bottom:10px;">${ui.escapeHtml(q.question_ta)}</p>` : ''}

        ${
          Array.isArray(q.options_json) && q.options_json.length
            ? `<div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:10px;">${q.options_json.map((opt) => `<span class="badge">${ui.escapeHtml(opt)}</span>`).join('')}</div>`
            : ''
        }

        <details style="padding:10px 12px; border-radius:8px; background:var(--bg-muted-panel); border:1px solid var(--border-subtle);">
          <summary style="cursor:pointer; font-weight:600; font-size:13px;">View Bilingual Model Answer &amp; Explanation</summary>
          <div style="margin-top:10px; font-size:13px; line-height:1.6;">
            ${q.correct_answer ? `<p style="color:var(--success); margin-bottom:6px;"><strong>Key Answer:</strong> ${ui.escapeHtml(q.correct_answer)}</p>` : ''}
            <pre style="white-space:pre-wrap; font-family:inherit; margin-bottom:8px;">${ui.escapeHtml(q.model_answer_en || 'Model answer pending.')}</pre>
            ${q.model_answer_ta ? `<pre style="white-space:pre-wrap; font-family:inherit; color:var(--text-accent-ta); margin-bottom:8px;"><strong>தமிழ் மாதிரி விடை:</strong>\n${ui.escapeHtml(q.model_answer_ta)}</pre>` : ''}
            ${(q.explanation_en || q.explanation_ta) ? `<p class="text-dim"><strong>Examiner Tip:</strong> ${ui.escapeHtml(pick(q, 'explanation_en', 'explanation_ta'))}</p>` : ''}
            <p class="text-dim" style="font-size:11.5px; margin-top:6px;">Source: ${ui.escapeHtml(q.source_reference || 'Accountify Practice Bank')}</p>
          </div>
        </details>

        <div style="margin-top:10px; display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary btn-sm ask-ai-question-btn" data-qid="${ui.escapeHtml(q.id)}">Ask AI to Explain</button>
          <a href="practice-panel.html?subject=${encodeURIComponent(q.subject_id)}" class="btn btn-secondary btn-sm">Practice in AI Grader</a>
        </div>
      </article>
    `).join('');

    listEl.querySelectorAll('.ask-ai-question-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = allQuestions.find((item) => item.id === btn.getAttribute('data-qid'));
        if (!q) return;
        const aiSub = document.getElementById('aiAssistSubject');
        const aiInput = document.getElementById('aiAssistInput');
        if (aiSub) {
          aiSub.value = q.subject_id;
          syncAssistantUnitsDropdown();
        }
        if (aiInput) {
          aiInput.value = `Explain this ${q.marks}-mark university exam question step by step with model presentation:\n${q.question_en}`;
        }
        const tabBtn = document.querySelector('#examCenterTabs [data-tab="assistant"]');
        if (tabBtn) tabBtn.click();
      });
    });
  }

  function renderPapersTab() {
    const subVal = (document.getElementById('paperFilterSubject') || {}).value || 'all';
    const catVal = (document.getElementById('paperFilterCategory') || {}).value || 'all';
    const uniVal = ((document.getElementById('paperFilterUniversity') || {}).value || '').trim().toLowerCase();
    const courseVal = ((document.getElementById('paperFilterCourse') || {}).value || '').trim().toLowerCase();
    const regVal = ((document.getElementById('paperFilterRegulation') || {}).value || '').trim().toLowerCase();
    const yearVal = ((document.getElementById('paperFilterYear') || {}).value || '').trim();
    const semVal = ((document.getElementById('paperFilterSemester') || {}).value || '').trim().toLowerCase();

    const filtered = allPapers.filter((p) => {
      const cat = p.paper_category || (p.is_verified_paper ? 'official_pyq' : 'official_model');
      if (subVal !== 'all' && p.subject_id !== subVal) return false;
      if (catVal !== 'all' && cat !== catVal) return false;
      if (uniVal && !`${p.university} ${p.college}`.toLowerCase().includes(uniVal)) return false;
      if (courseVal && !`${p.degree} ${p.department}`.toLowerCase().includes(courseVal)) return false;
      if (regVal && !String(p.regulation_year || '').toLowerCase().includes(regVal)) return false;
      if (yearVal && String(p.exam_year || '') !== yearVal) return false;
      if (semVal && !String(p.semester || '').toLowerCase().includes(semVal)) return false;
      return true;
    });

    const listEl = document.getElementById('examPapersList');
    if (!listEl) return;

    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="card">
          <h3 style="font-size:16px; margin-bottom:6px;">No Matching Model or Previous-Year Question Papers</h3>
          <p class="text-muted" style="font-size:13.5px; line-height:1.6;">
            Accountify AI strictly distinguishes Official Previous-Year Papers, Official Model Question Papers, and AI-Generated Practice Papers without fabricating university exams. Administrators can add verified links or PDFs in <strong>Admin CMS → Exam Management / Universities &amp; Curriculum CMS</strong>.
          </p>
        </div>
      `;
      return;
    }

    const categoryBadge = (p) => {
      if (p.paper_category === 'ai_generated_practice') {
        return '<span class="badge badge-amber">AI-Generated Practice Paper (Not Official)</span>';
      }
      if (p.paper_category === 'official_model') {
        return `<span class="badge ${p.is_verified_paper ? 'badge-green' : 'badge-blue'}">Official Model Question Paper</span>`;
      }
      return `<span class="badge ${p.is_verified_paper ? 'badge-green' : 'badge-amber'}">${p.is_verified_paper ? 'Official Previous-Year Paper (Verified)' : 'Previous-Year Paper (Pending Review)'}</span>`;
    };

    listEl.innerHTML = `<div class="content-grid">${filtered.map((p) => `
      <article class="card">
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
          <span class="badge badge-blue">${p.exam_year || 'Paper'} • ${p.max_marks || 75}M</span>
          ${categoryBadge(p)}
        </div>
        <h3 style="font-size:15.5px; margin-bottom:6px;">${ui.escapeHtml(pick(p, 'title', 'title_ta'))}</h3>
        <p class="text-dim" style="font-size:12.5px; margin-bottom:8px;">
          ${ui.escapeHtml(p.university || 'University Paper')} ${p.college ? `• ${ui.escapeHtml(p.college)}` : ''} • ${ui.escapeHtml(p.degree || 'B.Com')} ${p.semester ? `(${ui.escapeHtml(p.semester)})` : ''} ${p.regulation_year ? `• Reg ${ui.escapeHtml(p.regulation_year)}` : ''}
        </p>
        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
          ${p.storage_path && p.download_permitted !== false ? `<button type="button" class="btn btn-primary btn-sm download-paper-btn" data-path="${ui.escapeHtml(p.storage_path)}" data-bucket="${ui.escapeHtml(p.bucket_id || 'exam-papers')}">View / Download PDF</button>` : ''}
          ${p.source_url && /^https?:\/\//i.test(p.source_url) ? `<a href="${ui.escapeHtml(p.source_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Original Source ↗</a>` : ''}
          ${!p.storage_path && !p.source_url ? '<span class="text-dim" style="font-size:12px;">Metadata entry only</span>' : ''}
        </div>
      </article>
    `).join('')}</div>`;

    listEl.querySelectorAll('.download-paper-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        const originalText = btn.textContent;
        btn.textContent = 'Generating Link...';
        const res = await getSignedStorageUrl(btn.getAttribute('data-path'), btn.getAttribute('data-bucket'));
        btn.disabled = false;
        btn.textContent = originalText;
        if (res.url) {
          window.open(res.url, '_blank', 'noopener');
        } else {
          setBanner('error', `Unable to open PDF: ${res.error}`);
        }
      });
    });
  }

  function bindAiAssistant() {
    const subSelect = document.getElementById('aiAssistSubject');
    const unitSelect = document.getElementById('aiAssistUnit');
    const langSelect = document.getElementById('aiAssistLang');
    const inputEl = document.getElementById('aiAssistInput');
    const formEl = document.getElementById('aiAssistForm');
    const outputEl = document.getElementById('aiAssistOutput');
    const feedbackEl = document.getElementById('aiAssistFeedback');
    const submitBtn = document.getElementById('aiAssistSubmitBtn');

    if (langSelect) langSelect.value = getLang();
    if (subSelect) subSelect.addEventListener('change', syncAssistantUnitsDropdown);

    const quickMap = {
      simple: 'Explain this unit/topic in very simple words with a short numerical example for exam preparation.',
      tamil: 'இந்த பாடப் பகுதியை எளிய தமிழில் கணக்கியல் ஆங்கிலக் கலைச்சொற்களுடன் (Tamil + English terms) விளக்குங்கள்.',
      summary: 'Summarize this entire unit into concise bullet points and high-priority exam definitions.',
      questions: 'Generate 5 high-yield AI practice questions (two 2M, two 5M, one 10M) for this unit with brief answer hints. Clearly label these as AI-generated practice questions.',
      revision: 'Create last-minute one-page revision notes with must-remember accounting adjustments for this unit.',
      formulas: 'List and explain every important formula or ratio in this unit with units and interpretation.',
      essay: 'Provide a structured 10-mark / 16-mark university exam answer layout (Introduction, Format/Working Notes, Example, Conclusion) for a key topic in this unit.',
      mistakes: 'What are the most common mistakes students lose marks for in university exams on this unit, and how to avoid them?'
    };

    document.querySelectorAll('#aiAssistQuickPrompts [data-prompt-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-prompt-type');
        const unitLabel = unitSelect ? unitSelect.value : 'Core Topic';
        if (key === 'tamil' && langSelect) langSelect.value = 'ta';
        if (inputEl) inputEl.value = `${unitLabel}: ${quickMap[key] || ''}`;
        if (formEl) formEl.dispatchEvent(new Event('submit', { cancelable: true }));
      });
    });

    if (!formEl) return;
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!authContext || !authContext.user) {
        if (feedbackEl) {
          feedbackEl.className = 'form-feedback visible info';
          feedbackEl.textContent = 'Please sign in on login.html to use the Gemini AI Study Assistant.';
        }
        return;
      }

      const subObj = allSubjects.find((s) => s.id === (subSelect && subSelect.value));
      const subjectName = subObj ? subObj.title : 'Accountancy';
      const unitCtx = unitSelect ? unitSelect.value : '';
      const lang = langSelect && langSelect.value === 'ta' ? 'ta' : 'en';
      const question = (inputEl ? inputEl.value : '').trim();
      if (!question) return;

      if (submitBtn) submitBtn.disabled = true;
      if (feedbackEl) {
        feedbackEl.className = 'form-feedback visible info';
        feedbackEl.textContent = 'Consulting Accountify AI Study Assistant...';
      }

      const res = await invokeAiEdgeFunction('ai-tutor', {
        question: `[Exam Prep Context: ${subjectName} — ${unitCtx}]\n${question}`,
        subject: subjectName,
        language: lang
      });

      if (submitBtn) submitBtn.disabled = false;

      if (!res.ok) {
        if (feedbackEl) {
          feedbackEl.className = 'form-feedback visible error';
          feedbackEl.textContent = res.message || 'AI Study Assistant unavailable right now.';
        }
        return;
      }

      if (feedbackEl) {
        feedbackEl.className = 'form-feedback visible success';
        feedbackEl.textContent = `Response generated (${res.provider || 'AI'} • ${res.model || 'configured model'}). Note: AI practice questions/answers are study aids, not official university keys.`;
      }

      const d = res.data || {};
      const tableHtml = d.accountingTable && Array.isArray(d.accountingTable.headers)
        ? `
          <div style="overflow-x:auto; margin:12px 0;">
            ${d.accountingTable.caption ? `<div class="text-dim" style="font-size:12px; margin-bottom:4px;">${ui.escapeHtml(d.accountingTable.caption)}</div>` : ''}
            <table class="data-table">
              <thead><tr>${d.accountingTable.headers.map((h) => `<th>${ui.escapeHtml(h)}</th>`).join('')}</tr></thead>
              <tbody>${(d.accountingTable.rows || []).map((r) => `<tr>${r.map((c) => `<td>${ui.escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>
        `
        : '';

      if (outputEl) {
        outputEl.innerHTML = `
          <span class="badge badge-amber" style="margin-bottom:8px;">AI Study Aid • Practice Context</span>
          <h3 style="font-size:17px; margin-bottom:8px;">${ui.escapeHtml(d.title || 'Exam Explanation')}</h3>
          <p style="font-size:13.5px; color:var(--success); margin-bottom:10px;"><strong>Summary:</strong> ${ui.escapeHtml(d.summary || '')}</p>
          <p style="font-size:13.5px; line-height:1.65; margin-bottom:10px; white-space:pre-wrap;">${ui.escapeHtml(d.explanation || '')}</p>
          ${Array.isArray(d.steps) && d.steps.length ? `<div style="margin-bottom:10px;"><strong style="font-size:13px;">Step-by-Step Guide:</strong><ol style="margin:6px 0 0 18px; font-size:13px;">${d.steps.map((s) => `<li>${ui.escapeHtml(s)}</li>`).join('')}</ol></div>` : ''}
          ${Array.isArray(d.formulasUsed) && d.formulasUsed.length ? `<div style="margin-bottom:10px;"><strong style="font-size:13px;">Key Formulas:</strong><ul style="margin:6px 0 0 18px; font-size:13px;">${d.formulasUsed.map((f) => `<li><code>${ui.escapeHtml(f)}</code></li>`).join('')}</ul></div>` : ''}
          ${d.practicalExample ? `<div style="padding:10px; border-radius:8px; background:var(--accent-soft); border:1px solid var(--border-subtle); margin-bottom:10px; font-size:13px;"><strong>Worked Example:</strong><br>${ui.escapeHtml(d.practicalExample)}</div>` : ''}
          ${tableHtml}
        `;
      }
    });
  }

  function wireFilters() {
    const selMain = document.getElementById('examSubjectSelector');
    if (selMain) {
      selMain.addEventListener('change', () => {
        activeSubjectId = selMain.value;
        renderSubjectChipsActive();
        renderSubjectModule();
      });
    }

    ['qFilterSubject', 'qFilterUnit', 'qFilterMarks', 'qFilterType', 'qFilterDifficulty'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', renderQuestionsTab);
    });

    ['paperFilterSubject', 'paperFilterCategory', 'paperFilterUniversity', 'paperFilterCourse', 'paperFilterRegulation', 'paperFilterYear', 'paperFilterSemester'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', renderPapersTab);
    });
  }

  async function boot(ctx) {
    authContext = ctx;
    ui.initAppShell('exam-preparation', 'Smart Exam Preparation Centre', 'Bilingual Unit-Wise Preparation, PYQs & Mock Exams');

    const params = new URLSearchParams(window.location.search);
    const requestedSub = params.get('subject');

    const userId = ctx && ctx.user ? ctx.user.id : null;
    const [subRes, unitsRes, sylRes, qRes, paperRes, testRes, formulaRes, solvedRes, upcomingCfg, mockAttempts, legacyAttempts, telemetry] = await Promise.all([
      fetchExamSubjects(),
      fetchExamUnits(),
      fetchExamSyllabus(),
      fetchExamQuestions(),
      fetchExamPapers(),
      fetchMockTestsList(),
      fetchFormulasList(),
      fetchSolvedExamplesList(),
      fetchUpcomingConfiguredExams(),
      userId ? fetchMockTestAttempts(userId) : Promise.resolve([]),
      userId ? fetchTestAttempts(userId) : Promise.resolve([]),
      userId ? fetchDashboardTelemetry(userId) : Promise.resolve({ examReminders: [] })
    ]);

    allSubjects = subRes.items || [];
    allUnits = unitsRes.items || [];
    allSyllabi = sylRes.items || [];
    allQuestions = qRes.items || [];
    allPapers = paperRes.items || [];
    allMockTests = testRes.items || [];
    allFormulas = formulaRes.items || [];
    allSolved = solvedRes.items || [];

    if (requestedSub && allSubjects.some((s) => s.id === requestedSub)) {
      activeSubjectId = requestedSub;
    } else if (allSubjects[0]) {
      activeSubjectId = allSubjects[0].id;
    }

    // Load answers for analytics if any completed attempts exist
    let allMockAnswers = [];
    const completedMockIds = (mockAttempts || []).filter((a) => a.status !== 'in_progress').slice(0, 20).map((a) => a.id);
    if (completedMockIds.length) {
      const nested = await Promise.all(completedMockIds.map((aid) => fetchMockTestAnswers(aid)));
      allMockAnswers = nested.flat();
    }

    // Merge legacy test_attempts into normalized summary metrics when mock_test_attempts is empty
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

    const analytics = computeStudentExamAnalytics({
      subjects: allSubjects,
      attempts: combinedAttempts,
      answers: allMockAnswers
    });

    if (!userId) {
      setBanner('info', 'Guest Preview Mode active — explore all 10 bilingual exam subjects & practice banks. Sign in to track scores, weak units, and AI evaluations.');
    }

    renderTabs();
    renderHeroAndKpis(analytics, upcomingCfg || [], (telemetry && telemetry.examReminders) || []);
    renderWeakTopicsAndUpcoming(analytics, upcomingCfg || [], (telemetry && telemetry.examReminders) || [], combinedAttempts);
    populateSubjectDropdowns();
    renderSubjectModule();
    renderQuestionsTab();
    renderPapersTab();
    bindAiAssistant();
    wireFilters();

    if (realtimeCleanup) realtimeCleanup();
    realtimeCleanup = subscribeToRealtimeChanges(
      'exam-center-sync',
      [
        { table: 'exam_subjects' },
        { table: 'exam_units' },
        { table: 'exam_questions' },
        { table: 'exam_papers' },
        ...(userId ? [{ table: 'mock_test_attempts', filter: `user_id=eq.${userId}` }] : [])
      ],
      () => {
        if (authContext) boot(authContext);
      }
    );
  }

  window.addEventListener('accountify:language-changed', () => {
    if (!authContext) return;
    populateSubjectDropdowns();
    renderSubjectModule();
    renderQuestionsTab();
    renderPapersTab();
  });

  if (window.AccountifyAuthContext) {
    boot(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => boot(e.detail), { once: true });
  }
})();
