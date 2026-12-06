/**
 * Accountify AI — Practice & Mock Test System Controller
 * Supports MCQ, True/False, Fill-in-the-Blank, countdown timer,
 * automatic evaluation, bilingual explanations, and Supabase test history.
 */

import {
  fetchMockTestsList,
  fetchQuestionsForTest,
  fetchTestAttempts,
  recordTestAttempt
} from './content-service.js';
import { hasPremiumAccess } from './subscription.js';

function initMockTests() {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  const engine = window.AccountifyEngine;
  if (!ui || !engine) return;

  const catalogView = document.getElementById('testCatalogView');
  const runnerView = document.getElementById('testRunnerView');
  const resultsView = document.getElementById('testResultsView');
  const gridEl = document.getElementById('mockTestsGrid');
  const historyEl = document.getElementById('testHistoryContainer');
  const avgBadge = document.getElementById('avgPerformanceBadge');
  const statusBanner = document.getElementById('testsStatusBanner');

  const typeSelect = document.getElementById('testTypeFilter');
  const audienceSelect = document.getElementById('testAudienceFilter');

  let authContext = null;
  let allTests = [];
  let attempts = [];

  // Active exam state
  let activeTest = null;
  let activeQuestions = [];
  let userAnswers = {};
  let secondsRemaining = 0;
  let totalSecondsBudget = 0;
  let timerInterval = null;

  function showStatus(type, msg) {
    if (!statusBanner) return;
    if (!msg) {
      statusBanner.className = 'form-feedback';
      statusBanner.textContent = '';
      return;
    }
    statusBanner.className = `form-feedback visible ${type}`;
    statusBanner.textContent = msg;
  }

  function formatTimer(secs) {
    const m = Math.floor(Math.max(0, secs) / 60);
    const s = Math.max(0, secs) % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatTestType(type) {
    const map = {
      topic: 'Topic-Wise',
      unit: 'Unit-Wise',
      full_syllabus: 'Full Syllabus Mock',
      semester: 'Semester Exam'
    };
    return map[type] || 'Practice Test';
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function renderCatalog() {
    const typeVal = typeSelect ? typeSelect.value : 'all';
    const audVal = audienceSelect ? audienceSelect.value : 'all';
    const userHasPremium = hasPremiumAccess(authContext);

    const filtered = allTests.filter((t) => {
      const matchType = typeVal === 'all' || t.test_type === typeVal;
      const matchAud = audVal === 'all' || t.audience === 'all' || t.audience === audVal;
      return matchType && matchAud;
    });

    if (gridEl) {
      if (!filtered.length) {
        gridEl.innerHTML = '<div class="card"><p class="text-muted">No mock tests match your current filter.</p></div>';
      } else {
        gridEl.innerHTML = filtered.map((test) => {
          const locked = Boolean(test.is_premium) && !userHasPremium;
          const title = i18n ? i18n.pickText(test, 'title', 'title_ta') : test.title;
          return `
            <article class="card card-interactive fade-in" style="display:flex; flex-direction:column; justify-content:space-between; gap:14px;">
              <div>
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:6px; margin-bottom:10px;">
                  <span class="badge badge-blue">${ui.escapeHtml(formatTestType(test.test_type))}</span>
                  <span class="badge ${test.is_premium ? 'badge-amber' : 'badge-green'}">${test.is_premium ? 'Premium' : 'Free'}</span>
                </div>
                <h2 class="card-title">${ui.escapeHtml(title)}</h2>
                <p class="text-muted" style="font-size:13px;">
                  Duration: ${test.duration_minutes} mins • Total Marks: ${test.total_marks}
                </p>
              </div>
              <div>
                ${
                  locked
                    ? `<a href="pricing.html" class="btn btn-secondary btn-sm btn-block">${ui.getIcon('lock')} <span>Upgrade to Unlock Test</span></a>`
                    : `<button type="button" class="btn btn-primary btn-sm btn-block" data-start-test="${ui.escapeHtml(test.id)}">${ui.getIcon('play')} <span>Start Timed Test</span></button>`
                }
              </div>
            </article>
          `;
        }).join('');

        gridEl.querySelectorAll('[data-start-test]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-start-test');
            const test = allTests.find((t) => String(t.id) === String(id));
            if (test) startExam(test);
          });
        });
      }
    }

    renderHistory();
  }

  function renderHistory() {
    if (!historyEl) return;

    if (!attempts.length) {
      if (avgBadge) avgBadge.textContent = '0 attempts yet';
      historyEl.innerHTML = `
        <div style="padding:18px; border-radius:8px; background:rgba(5,9,20,0.5); border:1px solid var(--border-subtle); text-align:center;">
          <p class="text-muted" style="font-size:13.5px;">You haven’t submitted any mock tests yet. Start a test above to record real scores and analytics.</p>
        </div>
      `;
      return;
    }

    const avgPct = Math.round(attempts.reduce((sum, a) => sum + Number(a.percentage || 0), 0) / attempts.length);
    if (avgBadge) avgBadge.textContent = `Average: ${avgPct}% (${attempts.length} attempts)`;

    const rowsHtml = attempts.map((a) => `
      <tr>
        <td><strong>${ui.escapeHtml(a.test_title || a.test_id)}</strong></td>
        <td class="mono">${a.score} / ${a.total_marks}</td>
        <td><span class="badge ${Number(a.percentage) >= 60 ? 'badge-green' : 'badge-amber'}">${a.percentage}%</span></td>
        <td class="mono">${formatTimer(a.time_taken_seconds || 0)}</td>
        <td class="text-muted">${new Date(a.created_at).toLocaleDateString()}</td>
      </tr>
    `).join('');

    historyEl.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Test</th>
              <th>Score</th>
              <th>Accuracy</th>
              <th>Time Used</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  async function startExam(test) {
    showStatus('', '');
    const res = await fetchQuestionsForTest(test, authContext);
    if (res.locked) {
      showStatus('error', res.error || 'This mock test requires a Premium subscription.');
      return;
    }
    if (!res.items || res.items.length === 0) {
      showStatus('error', 'This test does not have any questions yet. Add questions via Admin CMS.');
      return;
    }

    activeTest = test;
    activeQuestions = res.items;
    userAnswers = {};
    totalSecondsBudget = Number(test.duration_minutes || 15) * 60;
    secondsRemaining = totalSecondsBudget;

    catalogView.classList.add('hidden');
    resultsView.classList.add('hidden');
    runnerView.classList.remove('hidden');

    renderRunner();
    stopTimer();
    timerInterval = setInterval(() => {
      secondsRemaining -= 1;
      const timerPill = document.getElementById('examTimerPill');
      if (timerPill) {
        timerPill.textContent = formatTimer(secondsRemaining);
        timerPill.classList.toggle('urgent', secondsRemaining <= 60);
      }
      if (secondsRemaining <= 0) {
        stopTimer();
        submitExam(true);
      }
    }, 1000);
  }

  function renderRunner() {
    if (!runnerView || !activeTest) return;
    const title = i18n ? i18n.pickText(activeTest, 'title', 'title_ta') : activeTest.title;

    const questionsHtml = activeQuestions.map((q, idx) => {
      const prompt = i18n ? i18n.pickText(q, 'prompt_en', 'prompt_ta') : q.prompt_en;
      const typeLabel = q.question_type === 'true_false'
        ? 'True / False'
        : q.question_type === 'fill_blank'
          ? 'Fill in the Blank'
          : 'Multiple Choice';

      let inputHtml = '';
      if (q.question_type === 'fill_blank') {
        inputHtml = `
          <input
            type="text"
            class="form-control"
            placeholder="Type your exact answer..."
            value="${ui.escapeHtml(userAnswers[q.id] || '')}"
            data-blank-qid="${ui.escapeHtml(q.id)}"
            style="max-width:340px;"
          >
        `;
      } else {
        const opts = Array.isArray(q.options_json) && q.options_json.length
          ? q.options_json
          : (q.question_type === 'true_false' ? ['True', 'False'] : []);
        inputHtml = `
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${opts.map((opt) => `
              <label class="option-card">
                <input
                  type="radio"
                  name="q-${ui.escapeHtml(q.id)}"
                  value="${ui.escapeHtml(opt)}"
                  ${String(userAnswers[q.id] || '') === String(opt) ? 'checked' : ''}
                  data-choice-qid="${ui.escapeHtml(q.id)}"
                >
                <span style="font-size:14px;">${ui.escapeHtml(opt)}</span>
              </label>
            `).join('')}
          </div>
        `;
      }

      return `
        <article class="card" style="margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
            <span class="badge badge-blue">Question ${idx + 1} of ${activeQuestions.length} • ${typeLabel}</span>
            <span class="badge">${q.marks || 1} Marks</span>
          </div>
          <h3 style="font-size:15.5px; font-weight:650; margin-bottom:14px;">${ui.escapeHtml(prompt)}</h3>
          ${inputHtml}
        </article>
      `;
    }).join('');

    runnerView.innerHTML = `
      <div class="test-timer-bar">
        <div>
          <strong style="font-size:16px; display:block;">${ui.escapeHtml(title)}</strong>
          <span class="text-muted" style="font-size:12.5px;">Answer all questions and submit before time runs out.</span>
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <div id="examTimerPill" class="timer-pill" aria-live="off">${formatTimer(secondsRemaining)}</div>
          <button type="button" id="cancelExamBtn" class="btn btn-secondary btn-sm">Cancel</button>
          <button type="button" id="submitExamBtn" class="btn btn-primary btn-sm">Submit Test</button>
        </div>
      </div>

      <div>${questionsHtml}</div>

      <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:10px;">
        <button type="button" id="submitExamBottomBtn" class="btn btn-primary btn-lg">Submit &amp; Evaluate Answers</button>
      </div>
    `;

    runnerView.querySelectorAll('[data-choice-qid]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        userAnswers[radio.getAttribute('data-choice-qid')] = e.target.value;
      });
    });

    runnerView.querySelectorAll('[data-blank-qid]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        userAnswers[inp.getAttribute('data-blank-qid')] = e.target.value;
      });
    });

    document.getElementById('cancelExamBtn').addEventListener('click', () => {
      stopTimer();
      runnerView.classList.add('hidden');
      catalogView.classList.remove('hidden');
    });

    document.getElementById('submitExamBtn').addEventListener('click', () => submitExam(false));
    document.getElementById('submitExamBottomBtn').addEventListener('click', () => submitExam(false));
  }

  async function submitExam(autoTimedOut) {
    stopTimer();
    const evaluation = engine.gradeMockTest(activeQuestions, userAnswers);
    const timeTaken = Math.max(1, totalSecondsBudget - Math.max(0, secondsRemaining));

    let saveMsg = '';
    if (authContext && authContext.user) {
      const saveRes = await recordTestAttempt(authContext.user.id, {
        testId: activeTest.id,
        testTitle: activeTest.title,
        subjectId: activeTest.subject_id,
        score: evaluation.score,
        totalMarks: evaluation.totalMarks,
        percentage: evaluation.percentage,
        timeTakenSeconds: timeTaken,
        answers: userAnswers
      });
      if (saveRes.ok && saveRes.attempt) {
        attempts.unshift(saveRes.attempt);
        saveMsg = 'Result saved to your student performance history.';
      } else if (saveRes.error) {
        saveMsg = `Note: ${saveRes.error}`;
      }
    } else {
      saveMsg = 'Guest Mode: Sign in with Supabase on login.html to save mock test scores permanently.';
    }

    runnerView.classList.add('hidden');
    resultsView.classList.remove('hidden');

    const reviewHtml = activeQuestions.map((q, idx) => {
      const item = evaluation.breakdown[idx];
      const prompt = i18n ? i18n.pickText(q, 'prompt_en', 'prompt_ta') : q.prompt_en;
      return `
        <article class="card" style="margin-bottom:14px; border-color:${item.isCorrect ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.35)'};">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
            <span class="badge ${item.isCorrect ? 'badge-green' : 'badge-amber'}">
              ${item.isCorrect ? `Correct (+${item.marksAwarded} marks)` : `Incorrect (0/${item.maxMarks})`}
            </span>
            <span class="text-muted" style="font-size:12px;">Q${idx + 1}</span>
          </div>
          <h3 style="font-size:15px; margin-bottom:10px;">${ui.escapeHtml(prompt)}</h3>
          <p style="font-size:13px; margin-bottom:4px;">
            <strong>Your Answer:</strong>
            <span class="${item.isCorrect ? '' : 'text-muted'}">${ui.escapeHtml(item.givenAnswer || 'Not answered')}</span>
          </p>
          <p style="font-size:13px; color:#34d399; margin-bottom:10px;">
            <strong>Correct Answer:</strong> ${ui.escapeHtml(item.correctAnswer)}
          </p>
          <div style="padding:10px 12px; border-radius:8px; background:rgba(5,9,20,0.65); font-size:13px; color:var(--text-secondary);">
            <p><strong>Explanation (EN):</strong> ${ui.escapeHtml(q.explanation_en || '')}</p>
            ${q.explanation_ta ? `<p style="margin-top:6px; color:#a7f3d0;"><strong>தமிழ் விளக்கம்:</strong> ${ui.escapeHtml(q.explanation_ta)}</p>` : ''}
          </div>
        </article>
      `;
    }).join('');

    resultsView.innerHTML = `
      <div class="welcome-banner" style="margin-bottom:20px;">
        <div>
          <span class="badge ${evaluation.percentage >= 60 ? 'badge-green' : 'badge-amber'}" style="margin-bottom:8px;">
            ${autoTimedOut ? 'Time Expired — Auto-Submitted' : 'Evaluation Complete'}
          </span>
          <h2 style="font-size:26px; font-weight:800;">
            Score: ${evaluation.score} / ${evaluation.totalMarks} (${evaluation.percentage}%)
          </h2>
          <p class="text-muted" style="font-size:13.5px; margin-top:4px;">
            ${evaluation.correctCount} of ${evaluation.totalQuestions} questions answered correctly • Time used: ${formatTimer(timeTaken)}
          </p>
          ${saveMsg ? `<p style="font-size:12.5px; color:var(--accent-bright); margin-top:6px;">${ui.escapeHtml(saveMsg)}</p>` : ''}
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <button type="button" id="retakeExamBtn" class="btn btn-secondary">Retake Test</button>
          <button type="button" id="backToTestsBtn" class="btn btn-primary">All Mock Tests</button>
        </div>
      </div>

      <h3 style="font-size:17px; font-weight:700; margin-bottom:12px;">Answer Key &amp; Bilingual Explanations</h3>
      ${reviewHtml}
    `;

    document.getElementById('retakeExamBtn').addEventListener('click', () => startExam(activeTest));
    document.getElementById('backToTestsBtn').addEventListener('click', () => {
      resultsView.classList.add('hidden');
      catalogView.classList.remove('hidden');
      renderCatalog();
    });
  }

  async function boot(ctx) {
    authContext = ctx;
    const titleText = i18n ? i18n.t('page.tests.title', 'Practice & Mock Tests') : 'Practice & Mock Tests';
    const subText = i18n ? i18n.t('page.tests.sub', 'Timed accounting tests with instant grading') : 'Timed accounting tests with instant grading';
    ui.initAppShell('tests', titleText, subText);

    const [testsRes, historyRows] = await Promise.all([
      fetchMockTestsList(),
      ctx.user ? fetchTestAttempts(ctx.user.id) : Promise.resolve([])
    ]);
    if (!ctx.user) {
      showStatus('info', 'Free Guest Mode active — take Free timed mock tests with instant explanations. Sign in with Supabase to save score history.');
    }

    allTests = testsRes.items || [];
    attempts = historyRows || [];
    renderCatalog();
  }

  [typeSelect, audienceSelect].forEach((el) => {
    if (el) el.addEventListener('change', renderCatalog);
  });

  window.addEventListener('accountify:language-changed', () => {
    if (authContext && !catalogView.classList.contains('hidden')) renderCatalog();
  });

  if (window.AccountifyAuthContext) {
    boot(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => boot(e.detail), { once: true });
  }
}

initMockTests();
