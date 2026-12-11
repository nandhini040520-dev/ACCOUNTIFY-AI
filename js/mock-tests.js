/**
 * Accountify AI — Practice, Custom Mock Test Builder & Timed Examination Controller (Phase 5)
 * Supports:
 * - Published Supabase Mock Tests + Custom Subject/Unit/Difficulty/Pattern Mock Builder
 * - All 9 question types (mcq, true_false, fill_blank, short_answer, long_answer, numerical, journal_entry, ledger, financial_statement)
 * - Question Palette, Mark for Review, Save Answer, Auto-Save, Refresh Recovery (`expires_at`), Auto-Submit on timeout
 * - Duplicate Submission Prevention & Network Retry
 * - Programmatic + AI Step-Marking Evaluation (`ai-exam-evaluator`) & `reveal_answers_at` gating
 */

import {
  fetchExamSubjects,
  fetchExamQuestions,
  fetchMockTestsList,
  fetchQuestionsForTest,
  fetchTestAttempts,
  fetchMockTestAttempts,
  fetchActiveInProgressAttempt,
  createMockTestAttempt,
  saveMockTestAnswer,
  fetchMockTestAnswers,
  finalizeMockTestAttempt,
  recordTestAttempt
} from './content-service.js';
import { invokeAiEdgeFunction } from './ai-service.js';
import { hasPremiumAccess } from './subscription.js';
import {
  computeRemainingSecondsFromExpiry,
  buildQuestionPoolFromCatalog
} from './exam-helpers.js';

export { computeRemainingSecondsFromExpiry, buildQuestionPoolFromCatalog };

const LOCAL_DRAFT_KEY = 'accountify_active_exam_draft_v1';
const OBJECTIVE_TYPES = new Set(['mcq', 'true_false', 'fill_blank']);

function getQuestionKey(q, idx) {
  return String((q && (q.questionKey || q.id)) || `q-${idx + 1}`);
}

function initMockTests() {
  if (typeof document === 'undefined') return;
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  const engine = window.AccountifyEngine;
  const examBank = window.AccountifyExamBank || { EXAM_PATTERNS: [], EXAM_SUBJECTS: [], EXAM_QUESTIONS: [] };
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
  let allSubjects = [];
  let allBankQuestions = [];
  let allTests = [];
  let legacyAttempts = [];
  let mockAttempts = [];
  let activeInProgressAttempt = null;
  let lastResultPayload = null;

  function getLang() {
    return i18n && i18n.getLanguage() === 'ta' ? 'ta' : 'en';
  }

  function txt(key, enDefault, taDefault) {
    if (i18n) {
      const val = i18n.t(key, '');
      if (val && val !== key) return val;
    }
    return getLang() === 'ta' && taDefault ? taDefault : enDefault;
  }

  function localizeSubjectName(subjectId) {
    const lang = getLang();
    const sub = allSubjects.find((s) => s.id === subjectId);
    if (sub) return lang === 'ta' && sub.title_ta ? sub.title_ta : (sub.title || sub.name || subjectId);
    const libSub = (window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects))
      ? window.AccountifyLibraryData.subjects.find((s) => s.id === subjectId)
      : null;
    if (libSub) return lang === 'ta' && libSub.name_ta ? libSub.name_ta : libSub.name;
    return subjectId || (lang === 'ta' ? 'கணக்கியல்' : 'Accountancy');
  }

  function resolveLocalizedExamTitle(rawTitle, subjectId, meta = {}) {
    const lang = getLang();
    if (meta && meta.testTitleTa && lang === 'ta') return meta.testTitleTa;
    if (meta && meta.testTitleEn && lang === 'en') return meta.testTitleEn;
    const titleStr = String(rawTitle || '').trim();
    if (lang !== 'ta') return titleStr || 'Examination';

    // Match known published test titles
    const matchedTest = allTests.find((t) => t.title === titleStr || t.id === (meta && meta.testId));
    if (matchedTest && matchedTest.title_ta) return matchedTest.title_ta;

    // Match known subject + pattern combination titles cleanly
    const subTa = localizeSubjectName(subjectId);
    if (/quick unit assessment/i.test(titleStr)) {
      return `${subTa} — விரைவு அலகுத் தேர்வு`;
    }
    if (/university semester pattern/i.test(titleStr)) {
      return `${subTa} — பல்கலைக்கழக செமஸ்டர் மாதிரித் தேர்வு`;
    }
    if (/autonomous.*engineering.*pattern/i.test(titleStr)) {
      return `${subTa} — தன்னாட்சி கல்லூரி முழு தேர்வு`;
    }
    if (/objective concept sprint/i.test(titleStr)) {
      return `${subTa} — விரைவு அடிப்படைத் தேர்வு`;
    }
    if (/custom mock/i.test(titleStr)) {
      const uMatch = titleStr.match(/Unit\s+(\d+)/i);
      const cov = uMatch ? `அலகு ${uMatch[1]}` : 'முழுப் பாடத்திட்டம்';
      return `${subTa} — தனிப்பயன் மாதிரித் தேர்வு (${cov})`;
    }
    return titleStr || `${subTa} — மாதிரித் தேர்வு`;
  }

  function getLocalizedQuestionPrompt(q) {
    const lang = getLang();
    if (lang === 'ta') return q.question_ta || q.prompt_ta || q.question_en || q.prompt_en || '';
    return q.question_en || q.prompt_en || '';
  }

  function getLocalizedQuestionOptions(q) {
    const lang = getLang();
    const qType = String(q.question_type || 'mcq').toLowerCase();
    const baseOpts = Array.isArray(q.options_json) && q.options_json.length
      ? q.options_json
      : (qType === 'true_false' ? ['True', 'False'] : []);
    const taOpts = Array.isArray(q.options_ta) && q.options_ta.length
      ? q.options_ta
      : (qType === 'true_false' ? ['சரி', 'தவறு'] : []);

    return baseOpts.map((opt, idx) => ({
      value: String(opt),
      label: lang === 'ta' && taOpts[idx] ? String(taOpts[idx]) : String(opt)
    }));
  }

  function formatOptionOrAnswerForLang(q, rawVal) {
    const lang = getLang();
    if (!rawVal) return '';
    if (lang !== 'ta') return String(rawVal);

    const pairs = getLocalizedQuestionOptions(q);
    const matched = pairs.find((p) => p.value.toLowerCase() === String(rawVal).trim().toLowerCase());
    if (matched) return matched.label;

    if (String(rawVal).trim().toLowerCase() === 'true') return 'சரி';
    if (String(rawVal).trim().toLowerCase() === 'false') return 'தவறு';
    return String(rawVal);
  }

  // Active timed exam runtime state
  let activeSession = null; // { attemptId, testId, subjectId, title, questions, durationMinutes, expiresAt, revealAnswersAt, isLegacyTest }
  let activeAnswers = {}; // { [questionKey]: string }
  let reviewFlags = {}; // { [questionKey]: boolean }
  let currentQuestionIndex = 0;
  let timerInterval = null;
  let autosaveInterval = null;
  let isSubmitting = false;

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
    const safe = Math.max(0, Math.floor(Number(secs) || 0));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function clearRuntimeTimers() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (autosaveInterval) {
      clearInterval(autosaveInterval);
      autosaveInterval = null;
    }
  }

  function persistLocalDraft() {
    if (!activeSession) return;
    try {
      localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify({
        session: activeSession,
        answers: activeAnswers,
        reviewFlags,
        currentQuestionIndex
      }));
    } catch (_) {
      // Ignore storage quota issues
    }
  }

  function clearLocalDraft() {
    try {
      localStorage.removeItem(LOCAL_DRAFT_KEY);
    } catch (_) {
      // Ignore
    }
  }

  function populateBuilderControls() {
    const subSel = document.getElementById('builderSubject');
    const patSel = document.getElementById('builderPattern');
    const lang = getLang();
    if (subSel) {
      const prevSub = subSel.value;
      subSel.innerHTML = `<option value="all">${lang === 'ta' ? 'அனைத்து 10 தேர்வுப் பாடங்கள்' : 'All 10 Exam Subjects'}</option>${allSubjects.map((s) => {
        const label = lang === 'ta' && s.title_ta ? s.title_ta : (s.title || s.name || s.id);
        return `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(label)}</option>`;
      }).join('')}`;
      const params = new URLSearchParams(window.location.search);
      const qSub = params.get('subject');
      if (prevSub && Array.from(subSel.options).some((o) => o.value === prevSub)) subSel.value = prevSub;
      else if (qSub && allSubjects.some((s) => s.id === qSub)) subSel.value = qSub;
    }
    const unitSel = document.getElementById('builderUnit');
    if (unitSel) {
      const qUnit = new URLSearchParams(window.location.search).get('unit');
      if (qUnit) unitSel.value = qUnit;
    }
    if (patSel) {
      const prevPat = patSel.value;
      patSel.innerHTML = `<option value="custom">${lang === 'ta' ? 'தனிப்பயன் தேர்வு அமைப்பு' : 'Custom Builder Selection'}</option>${(examBank.EXAM_PATTERNS || []).map((p) => {
        const pTitle = lang === 'ta' && p.title_ta ? p.title_ta : p.title;
        return `<option value="${ui.escapeHtml(p.id)}">${ui.escapeHtml(pTitle)}</option>`;
      }).join('')}`;
      if (prevPat && Array.from(patSel.options).some((o) => o.value === prevPat)) patSel.value = prevPat;
      if (!patSel.dataset.bound) {
        patSel.dataset.bound = '1';
        patSel.addEventListener('change', () => {
          const chosen = (examBank.EXAM_PATTERNS || []).find((p) => p.id === patSel.value);
          const durEl = document.getElementById('builderDuration');
          const cntEl = document.getElementById('builderCount');
          if (chosen) {
            if (durEl) durEl.value = String(chosen.durationMinutes);
            if (cntEl) cntEl.value = String(chosen.sections.reduce((acc, s) => acc + (s.count || 0), 0));
          }
        });
      }
    }

    const resumeBtn = document.getElementById('resumeActiveExamBtn');
    if (resumeBtn) {
      let hasDraft = Boolean(activeInProgressAttempt);
      if (!hasDraft) {
        try {
          const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.session && Date.parse(parsed.session.expiresAt) > Date.now()) {
              hasDraft = true;
            }
          }
        } catch (_) {
          // Ignore
        }
      }
      resumeBtn.classList.toggle('hidden', !hasDraft);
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
      const lang = getLang();
      if (!filtered.length) {
        gridEl.innerHTML = `<div class="card"><p class="text-muted">${lang === 'ta' ? 'இந்த வடிகட்டிக்குப் பொருந்தும் வெளியிடப்பட்ட தேர்வுகள் இல்லை.' : 'No published catalog tests match this filter. Use the Custom Mock Test Builder above to launch a tailored exam anytime.'}</p></div>`;
      } else {
        gridEl.innerHTML = filtered.map((test) => {
          const locked = Boolean(test.is_premium) && !userHasPremium;
          const title = i18n ? i18n.pickText(test, 'title', 'title_ta') : test.title;
          const maxM = test.maximum_marks || test.total_marks || 10;
          return `
            <article class="card">
              <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:10px;">
                <span class="badge badge-blue">${ui.escapeHtml(String(test.test_type || 'exam').replace(/_/g, ' '))}</span>
                <span class="badge ${locked ? 'badge-amber' : 'badge-green'}">${locked ? txt('label.premium', 'Premium', 'பிரீமியம்') : `${maxM}${lang === 'ta' ? ' மதிப்பெண்' : 'M'} • ${test.duration_minutes}${lang === 'ta' ? ' நிமி' : 'm'}`}</span>
              </div>
              <h3 style="font-size:16px; margin-bottom:6px;">${ui.escapeHtml(title)}</h3>
              <p class="text-dim" style="font-size:12.5px; margin-bottom:12px;">
                ${ui.escapeHtml(test.university_name ? `${test.university_name} • ` : '')}${ui.escapeHtml(test.difficulty || 'intermediate')}
                ${test.reveal_answers_at ? ` • ${new Date(test.reveal_answers_at).toLocaleDateString()}` : ''}
              </p>
              <button type="button" class="btn ${locked ? 'btn-secondary' : 'btn-primary'} btn-sm start-published-test-btn" data-test-id="${ui.escapeHtml(test.id)}">
                ${locked ? txt('btn.upgrade', 'Upgrade to Access', 'பிரீமியத்திற்கு மேம்படுத்து') : txt('exam.start_timed', 'Start Timed Exam', 'தேர்வைத் தொடங்கு')}
              </button>
            </article>
          `;
        }).join('');

        gridEl.querySelectorAll('.start-published-test-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const t = allTests.find((item) => item.id === btn.getAttribute('data-test-id'));
            if (t) startPublishedTest(t);
          });
        });
      }
    }

    renderHistory();
  }

  function renderHistory() {
    const merged = [
      ...mockAttempts.filter((a) => a.status !== 'in_progress').map((a) => ({
        id: a.id,
        title: a.test_title || a.subject_id || 'Mock Exam',
        score: a.marks_obtained,
        total: a.total_marks,
        percentage: a.percentage,
        timeTaken: a.time_taken_seconds,
        date: a.submitted_at || a.created_at,
        status: a.status,
        attemptObj: a
      })),
      ...legacyAttempts.map((t) => ({
        id: t.id,
        title: t.test_title || 'Practice Test',
        score: t.score,
        total: t.total_marks,
        percentage: t.percentage,
        timeTaken: t.time_taken_seconds,
        date: t.created_at,
        status: 'evaluated',
        attemptObj: null
      }))
    ];

    if (avgBadge) {
      const lang = getLang();
      if (merged.length) {
        const avg = Math.round((merged.reduce((s, r) => s + Number(r.percentage || 0), 0) / merged.length) * 10) / 10;
        avgBadge.textContent = lang === 'ta'
          ? `${merged.length} தேர்வுகள் • சராசரி ${avg}%`
          : `${merged.length} attempts • Avg ${avg}%`;
      } else {
        avgBadge.textContent = lang === 'ta' ? 'தேர்வுகள் இன்னும் இல்லை' : 'No attempts yet';
      }
    }

    if (!historyEl) return;
    const lang = getLang();
    if (!merged.length) {
      historyEl.innerHTML = `<p class="text-muted" style="font-size:13.5px;">${lang === 'ta' ? 'தேர்வு முயற்சிகள் இன்னும் பதிவு செய்யப்படவில்லை.' : 'No examination attempts recorded yet. Launch a custom or published test above to begin.'}</p>`;
      return;
    }

    historyEl.innerHTML = `
      <div style="overflow-x:auto;">
        <table class="data-table">
          <thead>
            <tr>
              <th>${lang === 'ta' ? 'தேர்வு' : 'Examination'}</th>
              <th>${lang === 'ta' ? 'மதிப்பெண்' : 'Marks'}</th>
              <th>${lang === 'ta' ? 'சதவீதம் %' : 'Score %'}</th>
              <th>${lang === 'ta' ? 'நிலை' : 'Status'}</th>
              <th>${lang === 'ta' ? 'தேதி' : 'Date'}</th>
              <th>${lang === 'ta' ? 'மதிப்பாய்வு' : 'Review'}</th>
            </tr>
          </thead>
          <tbody>
            ${merged.slice(0, 15).map((row, idx) => `
              <tr>
                <td><strong>${ui.escapeHtml(resolveLocalizedExamTitle(row.title, row.attemptObj && row.attemptObj.subject_id))}</strong></td>
                <td>${row.score} / ${row.total}</td>
                <td><span class="badge ${Number(row.percentage) >= 60 ? 'badge-green' : 'badge-amber'}">${row.percentage}%</span></td>
                <td>${ui.escapeHtml(row.status)}</td>
                <td class="text-dim">${row.date ? new Date(row.date).toLocaleDateString() : '—'}</td>
                <td>${row.attemptObj ? `<button type="button" class="btn btn-secondary btn-sm view-attempt-btn" data-attempt-idx="${idx}">${txt('exam.view_result', 'View Result', 'முடிவைக் காண்க')}</button>` : '—'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    historyEl.querySelectorAll('.view-attempt-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const row = merged[Number(btn.getAttribute('data-attempt-idx'))];
        if (!row || !row.attemptObj) return;
        const savedAns = await fetchMockTestAnswers(row.attemptObj.id);
        renderStoredAttemptResult(row.attemptObj, savedAns);
      });
    });
  }

  async function startPublishedTest(test) {
    if (test.is_premium && !hasPremiumAccess(authContext)) {
      window.location.href = 'pricing.html';
      return;
    }

    let qs = await fetchQuestionsForTest(test.id);
    // Normalize legacy `questions` shape to unified Phase 5 exam question shape
    let normalized = (qs || []).map((q, idx) => ({
      id: q.id,
      questionKey: q.id || `legacy-${idx + 1}`,
      subject_id: test.subject_id || 'financial-accounting',
      unit_number: 1,
      question_type: q.question_type || 'mcq',
      marks: Number(q.marks || 1),
      question_en: q.prompt_en || q.question_en || '',
      question_ta: q.prompt_ta || q.question_ta || '',
      options_json: q.options_json || [],
      correct_answer: q.correct_answer || '',
      model_answer_en: q.explanation_en || q.correct_answer || '',
      model_answer_ta: q.explanation_ta || '',
      explanation_en: q.explanation_en || '',
      explanation_ta: q.explanation_ta || ''
    }));

    // If admin published a pattern test without legacy rows, assemble from exam_questions pool
    if (!normalized.length) {
      const cfg = test.test_configuration || {};
      normalized = buildQuestionPoolFromCatalog(allBankQuestions, {
        subjectId: test.subject_id || 'all',
        unitNumber: cfg.unit_number || 'all',
        difficulty: test.difficulty || 'all',
        maxQuestions: cfg.max_questions || 10,
        pattern: cfg.pattern || null
      }).map((q, idx) => ({ ...q, questionKey: getQuestionKey(q, idx) }));
    }

    await launchTimedExam({
      testId: test.id,
      subjectId: test.subject_id || 'financial-accounting',
      testTitle: test.title,
      testMode: test.test_type === 'pattern' ? 'pattern_exam' : 'timed_exam',
      durationMinutes: Number(test.duration_minutes || 20),
      revealAnswersAt: test.reveal_answers_at || null,
      questions: normalized,
      isLegacyTest: qs && qs.length > 0
    });
  }

  async function launchTimedExam(config) {
    clearRuntimeTimers();
    isSubmitting = false;

    const totalMarks = config.questions.reduce((acc, q) => acc + Number(q.marks || 1), 0);
    const expiresAt = new Date(Date.now() + config.durationMinutes * 60000).toISOString();
    let attemptId = null;

    if (authContext && authContext.user) {
      const created = await createMockTestAttempt(authContext.user.id, {
        testId: config.testId || null,
        subjectId: config.subjectId,
        testTitle: config.testTitle,
        testMode: config.testMode || 'custom_mock',
        durationMinutes: config.durationMinutes,
        totalMarks,
        questions: config.questions,
        configJson: {
          revealAnswersAt: config.revealAnswersAt || null,
          isLegacyTest: Boolean(config.isLegacyTest)
        }
      });
      if (created.ok && created.attempt) {
        attemptId = created.attempt.id;
      } else {
        showStatus('info', `Offline draft mode (${created.error || 'DB sync fallback'}). Timer & local auto-save active.`);
      }
    }

    activeSession = {
      attemptId,
      testId: config.testId || null,
      subjectId: config.subjectId,
      testTitle: config.testTitle,
      questions: config.questions,
      durationMinutes: config.durationMinutes,
      totalMarks,
      startedAt: new Date().toISOString(),
      expiresAt,
      revealAnswersAt: config.revealAnswersAt || null,
      isLegacyTest: Boolean(config.isLegacyTest)
    };
    activeAnswers = {};
    reviewFlags = {};
    currentQuestionIndex = 0;

    persistLocalDraft();
    enterRunnerView();
  }

  async function resumeSavedAttempt() {
    clearRuntimeTimers();
    isSubmitting = false;

    if (activeInProgressAttempt) {
      const savedRows = await fetchMockTestAnswers(activeInProgressAttempt.id);
      const ansMap = {};
      const revMap = {};
      savedRows.forEach((r) => {
        ansMap[r.question_key] = r.student_answer || '';
        revMap[r.question_key] = Boolean(r.is_marked_for_review);
      });

      const remaining = computeRemainingSecondsFromExpiry(activeInProgressAttempt.expires_at);
      activeSession = {
        attemptId: activeInProgressAttempt.id,
        testId: activeInProgressAttempt.test_id,
        subjectId: activeInProgressAttempt.subject_id,
        testTitle: activeInProgressAttempt.test_title,
        questions: activeInProgressAttempt.question_snapshot_json || [],
        durationMinutes: activeInProgressAttempt.duration_minutes,
        totalMarks: activeInProgressAttempt.total_marks,
        startedAt: activeInProgressAttempt.started_at,
        expiresAt: activeInProgressAttempt.expires_at,
        revealAnswersAt: (activeInProgressAttempt.config_json && activeInProgressAttempt.config_json.revealAnswersAt) || null,
        isLegacyTest: Boolean(activeInProgressAttempt.config_json && activeInProgressAttempt.config_json.isLegacyTest)
      };
      activeAnswers = ansMap;
      reviewFlags = revMap;
      currentQuestionIndex = 0;

      if (remaining <= 0) {
        enterRunnerView();
        await submitActiveExam(true);
        return;
      }
      enterRunnerView();
      return;
    }

    // Fallback to localStorage draft
    try {
      const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.session && Array.isArray(parsed.session.questions)) {
          activeSession = parsed.session;
          activeAnswers = parsed.answers || {};
          reviewFlags = parsed.reviewFlags || {};
          currentQuestionIndex = Number(parsed.currentQuestionIndex || 0);
          enterRunnerView();
        }
      }
    } catch (_) {
      showStatus('error', 'Unable to restore saved draft.');
    }
  }

  function buildAnswerWidget(q, qKey, savedValue) {
    const lang = getLang();
    const qType = String(q.question_type || 'mcq').toLowerCase();
    const opts = getLocalizedQuestionOptions(q);

    if (qType === 'mcq' || qType === 'true_false') {
      return `
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${opts.map((opt) => {
            const checked = String(savedValue || '') === String(opt.value) ? 'checked' : '';
            return `
              <label style="display:flex; align-items:center; gap:10px; padding:12px; border-radius:10px; border:1px solid var(--border-subtle); background:var(--bg-muted-panel); cursor:pointer;">
                <input type="radio" name="activeQuestionOption" value="${ui.escapeHtml(opt.value)}" ${checked}>
                <span>${ui.escapeHtml(opt.label)}</span>
              </label>
            `;
          }).join('')}
        </div>
      `;
    }

    if (qType === 'fill_blank') {
      return `
        <div>
          <label class="form-label" for="activeAnswerInput">${txt('exam.fill_blank_label', 'Fill in the Blank Answer', 'கோடிட்ட இடத்திற்கான விடை')}</label>
          <input id="activeAnswerInput" type="text" class="form-control" value="${ui.escapeHtml(savedValue || '')}" placeholder="${txt('exam.fill_blank_placeholder', 'Type exact word or number...', 'சரியான சொல் அல்லது எண்ணை உள்ளிடவும்...')}">
        </div>
      `;
    }

    const helperHintsEn = {
      journal_entry: 'Write Date/Particulars, Dr. Account .... Amount | To Cr. Account .... Amount + (Narration)',
      ledger: 'Show Dr. side (Date | Particulars | ₹) and Cr. side (Date | Particulars | ₹) with Balancing c/d & b/d',
      financial_statement: 'Show clearly formatted Trading / P&L / Balance Sheet sections, adjustments & Working Notes',
      numerical: 'Write Formula -> Substituted Values -> Step-by-Step Working Notes -> Final Answer with units',
      long_answer: 'Structure cleanly with Introduction, Key Points/Headings, Accounting Rule, and Example',
      short_answer: 'Write concise, crisp academic definition and key distinguishing points'
    };
    const helperHintsTa = {
      journal_entry: 'நாள் / விவரம், பற்று கணக்கு .... தொகை | வரவு கணக்கு .... தொகை மற்றும் விளக்கக் குறிப்பு எழுதவும்',
      ledger: 'பற்று பக்கம் (நாள் | விவரம் | ₹) மற்றும் வரவு பக்கம் (நாள் | விவரம் | ₹) இருப்பு கீ/இ & கீ/கொ உடன் எழுதவும்',
      financial_statement: 'வியாபார, இலாப நட்டக் கணக்கு மற்றும் இருப்புநிலைக் குறிப்பு சரிகட்டுதல்களுடன் தெளிவாக எழுதவும்',
      numerical: 'சூத்திரம் → மதிப்புகள் → படிப்படியான செய்முறைக் குறிப்புகள் → இறுதி விடை (அலகுகளுடன்) எழுதவும்',
      long_answer: 'அறிமுகம், முக்கியத் தலைப்புகள், கணக்கியல் விதி மற்றும் எடுத்துக்காட்டுடன் விரிவாக எழுதவும்',
      short_answer: 'தெளிவான வரைவிலக்கணம் மற்றும் முக்கிய வேறுபாட்டுக் கருத்துக்களை எழுதவும்'
    };
    const hints = lang === 'ta' ? helperHintsTa : helperHintsEn;

    return `
      <div>
        <div class="text-dim" style="font-size:12px; margin-bottom:6px;">
          <strong>${txt('exam.format_guide', 'Exam Format Guide:', 'தேர்வு எழுதும் வழிகாட்டி:')}</strong> ${ui.escapeHtml(hints[qType] || hints.short_answer)}
        </div>
        <textarea id="activeAnswerInput" class="form-control" rows="${qType === 'financial_statement' || qType === 'long_answer' || qType === 'ledger' ? 9 : 6}" placeholder="${txt('exam.textarea_placeholder', 'Type your structured answer, working notes, journal lines, or formulas here...', 'உங்கள் கணக்குத் தீர்வு, குறிப்பேட்டுப் பதிவுகள், சூத்திரங்கள் மற்றும் செய்முறை குறிப்புகளை இங்கே எழுதவும்...')}">${ui.escapeHtml(savedValue || '')}</textarea>
      </div>
    `;
  }

  function readCurrentWidgetValue() {
    const q = activeSession.questions[currentQuestionIndex];
    if (!q) return '';
    const qType = String(q.question_type || 'mcq').toLowerCase();
    if (qType === 'mcq' || qType === 'true_false') {
      const checked = document.querySelector('input[name="activeQuestionOption"]:checked');
      return checked ? checked.value : '';
    }
    const input = document.getElementById('activeAnswerInput');
    return input ? input.value : '';
  }

  async function saveCurrentAnswer(explicitTrigger = false) {
    if (!activeSession) return;
    const q = activeSession.questions[currentQuestionIndex];
    if (!q) return;
    const qKey = getQuestionKey(q, currentQuestionIndex);
    const val = readCurrentWidgetValue();
    activeAnswers[qKey] = val;
    persistLocalDraft();

    const saveStatusEl = document.getElementById('runnerSaveStatus');
    if (authContext && authContext.user && activeSession.attemptId) {
      const res = await saveMockTestAnswer(authContext.user.id, activeSession.attemptId, {
        questionId: q.id && /^[0-9a-f-]{36}$/i.test(q.id) ? q.id : null,
        questionKey: qKey,
        questionType: q.question_type,
        unitNumber: q.unit_number || 1,
        questionText: q.question_en || q.prompt_en || '',
        studentAnswer: val,
        isMarkedForReview: Boolean(reviewFlags[qKey]),
        maxMarks: q.marks || 1
      });
      if (saveStatusEl) {
        saveStatusEl.textContent = res.ok
          ? (explicitTrigger ? `Saved to Supabase at ${new Date().toLocaleTimeString()}` : 'Auto-saved to Supabase')
          : `Local draft saved (${res.error})`;
      }
    } else if (saveStatusEl) {
      saveStatusEl.textContent = 'Draft saved locally (Guest mode)';
    }
  }

  function renderRunnerQuestion() {
    if (!activeSession || !runnerView) return;
    const questions = activeSession.questions;
    if (!questions.length) return;
    const lang = getLang();
    const q = questions[currentQuestionIndex];
    const qKey = getQuestionKey(q, currentQuestionIndex);
    const savedVal = activeAnswers[qKey] || '';
    const promptText = getLocalizedQuestionPrompt(q);
    const remaining = computeRemainingSecondsFromExpiry(activeSession.expiresAt);
    const typeLabelObj = examBank.QUESTION_TYPE_LABELS && examBank.QUESTION_TYPE_LABELS[q.question_type];
    const typeLabel = typeLabelObj ? (typeLabelObj[lang] || typeLabelObj.en) : String(q.question_type || 'mcq').replace(/_/g, ' ');

    const paletteHtml = questions.map((item, idx) => {
      const k = getQuestionKey(item, idx);
      const answered = Boolean(String(activeAnswers[k] || '').trim());
      const marked = Boolean(reviewFlags[k]);
      const isCurrent = idx === currentQuestionIndex;
      let cls = 'btn btn-secondary btn-sm';
      let style = '';
      if (isCurrent) {
        cls = 'btn btn-primary btn-sm';
      } else if (marked) {
        style = 'background:rgba(146,64,14,0.12); border-color:var(--warning); color:var(--warning);';
      } else if (answered) {
        style = 'background:rgba(22,101,52,0.12); border-color:var(--success); color:var(--success);';
      }
      return `<button type="button" class="${cls} palette-jump-btn" data-idx="${idx}" style="min-width:38px; ${style}">${idx + 1}${marked ? '★' : ''}</button>`;
    }).join('');

    const qCountLabel = txt('exam.question_of', 'Question {n} of {total}', 'வினா {n} / {total}')
      .replace('{n}', String(currentQuestionIndex + 1))
      .replace('{total}', String(questions.length));
    const displayTestTitle = resolveLocalizedExamTitle(activeSession.testTitle, activeSession.subjectId, activeSession);

    runnerView.innerHTML = `
      <div class="welcome-banner" style="margin-bottom:16px;">
        <div>
          <span class="badge badge-blue">${ui.escapeHtml(displayTestTitle)}</span>
          <h2 style="font-size:20px; margin-top:6px;">${ui.escapeHtml(qCountLabel)}</h2>
          <p id="runnerSaveStatus" class="text-dim" style="font-size:12px; margin-top:4px;">${ui.escapeHtml(txt('exam.autosave_active', 'Refresh-safe countdown & auto-save active', 'நேரக் கணிப்பான் மற்றும் தானியங்கி சேமிப்பு செயலில் உள்ளது'))}</p>
        </div>
        <div style="text-align:right;">
          <div style="font-size:12px;" class="text-dim">${ui.escapeHtml(txt('exam.time_remaining', 'Time Remaining', 'மீதமுள்ள நேரம்'))}</div>
          <div id="examTimerBadge" style="font-size:24px; font-weight:800; color:${remaining <= 120 ? 'var(--danger)' : 'var(--success)'};">${formatTimer(remaining)}</div>
        </div>
      </div>

      <div class="exam-runner-grid">
        <article class="card">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; margin-bottom:12px;">
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${q.sectionLabel ? `<span class="badge badge-indigo">${ui.escapeHtml(q.sectionLabel)}</span>` : ''}
              <span class="badge badge-green">${q.marks || 1} ${ui.escapeHtml(txt('result.marks_label', 'Marks', 'மதிப்பெண்கள்'))}</span>
              <span class="badge badge-blue">${ui.escapeHtml(txt('exam.unit_label', 'Unit', 'அலகு'))} ${q.unit_number || 1} • ${ui.escapeHtml(typeLabel)}</span>
            </div>
            <button type="button" id="toggleReviewBtn" class="btn btn-secondary btn-sm">
              ${reviewFlags[qKey] ? ui.escapeHtml(txt('exam.marked_review', 'Marked for Review ★', 'மறுஆய்விற்கு குறிக்கப்பட்டது ★')) : ui.escapeHtml(txt('exam.mark_review', 'Mark for Review', 'மறுஆய்விற்குக் குறி'))}
            </button>
          </div>

          <h3 style="font-size:16px; line-height:1.6; margin-bottom:14px;">${ui.escapeHtml(promptText)}</h3>

          ${buildAnswerWidget(q, qKey, savedVal)}

          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:10px; margin-top:18px; padding-top:14px; border-top:1px solid var(--border-subtle);">
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" id="prevQBtn" class="btn btn-secondary" ${currentQuestionIndex === 0 ? 'disabled' : ''}>${ui.escapeHtml(txt('exam.prev', '← Previous', '← முந்தைய வினா'))}</button>
              <button type="button" id="saveQBtn" class="btn btn-secondary">${ui.escapeHtml(txt('exam.save_answer', 'Save Answer', 'விடையைச் சேமி'))}</button>
              <button type="button" id="nextQBtn" class="btn btn-primary" ${currentQuestionIndex >= questions.length - 1 ? 'disabled' : ''}>${ui.escapeHtml(txt('exam.save_next', 'Save & Next →', 'சேமி & அடுத்த வினா →'))}</button>
            </div>
            <button type="button" id="finishExamBtn" class="btn btn-primary" style="background:var(--success); border-color:var(--success); color:#FFFDF9;">${ui.escapeHtml(txt('exam.submit_exam', 'Submit Examination', 'தேர்வைச் சமர்ப்பி'))}</button>
          </div>
        </article>

        <aside class="card">
          <h3 class="panel-title" style="margin-bottom:8px;">${ui.escapeHtml(txt('exam.palette', 'Question Palette', 'வினா அட்டவணை'))}</h3>
          <p class="text-dim" style="font-size:12px; margin-bottom:10px;">
            ${lang === 'ta' ? 'பச்சை = பதிலளித்தது • மஞ்சள் ★ = மறுஆய்வு • சாம்பல் = பதிலளிக்காதது' : 'Green = Answered • Amber ★ = Marked for Review • Gray = Unanswered'}
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:14px;">
            ${paletteHtml}
          </div>
          <div style="padding:10px; border-radius:8px; background:var(--bg-muted-panel); border:1px solid var(--border-subtle); font-size:11.5px; color:var(--text-dim); line-height:1.5;">
            ${lang === 'ta'
              ? '<strong>தேர்வுக் குறிப்பு:</strong> இந்த நேரக் கட்டுப்பாட்டுத் தேர்வு பக்கத்தைப் புதுப்பித்தாலும் உங்கள் விடைகளைச் சேமித்து வைக்கும்.'
              : '<strong>Browser Exam Notice:</strong> This timed mode tracks countdown via server-backed expiry timestamps and persists drafts across refreshes. Standard browser tests cannot lock your external OS without specialized proctoring software.'}
          </div>
        </aside>
      </div>
    `;

    runnerView.querySelectorAll('.palette-jump-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await saveCurrentAnswer(false);
        currentQuestionIndex = Number(btn.getAttribute('data-idx'));
        persistLocalDraft();
        renderRunnerQuestion();
      });
    });

    document.getElementById('toggleReviewBtn').addEventListener('click', async () => {
      reviewFlags[qKey] = !reviewFlags[qKey];
      await saveCurrentAnswer(false);
      renderRunnerQuestion();
    });

    document.getElementById('saveQBtn').addEventListener('click', () => saveCurrentAnswer(true));

    const prevBtn = document.getElementById('prevQBtn');
    if (prevBtn) {
      prevBtn.addEventListener('click', async () => {
        await saveCurrentAnswer(false);
        if (currentQuestionIndex > 0) currentQuestionIndex -= 1;
        renderRunnerQuestion();
      });
    }

    const nextBtn = document.getElementById('nextQBtn');
    if (nextBtn) {
      nextBtn.addEventListener('click', async () => {
        await saveCurrentAnswer(false);
        if (currentQuestionIndex < questions.length - 1) currentQuestionIndex += 1;
        renderRunnerQuestion();
      });
    }

    document.getElementById('finishExamBtn').addEventListener('click', async () => {
      await saveCurrentAnswer(false);
      const answeredCount = questions.filter((item, i) => String(activeAnswers[getQuestionKey(item, i)] || '').trim().length > 0).length;
      const confirmed = window.confirm(
        `Submit this examination now?\n\nAnswered: ${answeredCount} / ${questions.length} questions.\nYou cannot modify answers after final submission.`
      );
      if (confirmed) {
        await submitActiveExam(false);
      }
    });
  }

  function enterRunnerView() {
    catalogView.classList.add('hidden');
    resultsView.classList.add('hidden');
    runnerView.classList.remove('hidden');

    renderRunnerQuestion();

    timerInterval = setInterval(() => {
      if (!activeSession) return;
      const rem = computeRemainingSecondsFromExpiry(activeSession.expiresAt);
      const badge = document.getElementById('examTimerBadge');
      if (badge) {
        badge.textContent = formatTimer(rem);
        badge.style.color = rem <= 120 ? 'var(--danger)' : 'var(--success)';
      }
      if (rem <= 0) {
        clearRuntimeTimers();
        submitActiveExam(true);
      }
    }, 1000);

    autosaveInterval = setInterval(() => {
      saveCurrentAnswer(false);
    }, 15000);
  }

  async function submitActiveExam(isAutoSubmit = false) {
    if (!activeSession || isSubmitting) return;
    isSubmitting = true;

    await saveCurrentAnswer(false);
    clearRuntimeTimers();

    const lang = getLang();
    const finishBtn = document.getElementById('finishExamBtn');
    if (finishBtn) {
      finishBtn.disabled = true;
      finishBtn.textContent = lang === 'ta' ? 'விடைகள் மதிப்பிடப்படுகின்றன...' : 'Evaluating Answers...';
    }

    const elapsedSeconds = Math.min(
      activeSession.durationMinutes * 60,
      Math.max(1, Math.round((Date.now() - Date.parse(activeSession.startedAt)) / 1000))
    );

    const items = activeSession.questions.map((q, idx) => {
      const qKey = getQuestionKey(q, idx);
      return {
        questionKey: qKey,
        questionId: q.id && /^[0-9a-f-]{36}$/i.test(q.id) ? q.id : null,
        questionType: String(q.question_type || 'mcq').toLowerCase(),
        unitNumber: Number(q.unit_number || 1),
        questionText: lang === 'ta' ? (q.question_ta || q.prompt_ta || q.question_en || q.prompt_en || '') : (q.question_en || q.prompt_en || ''),
        studentAnswer: String(activeAnswers[qKey] || ''),
        correctAnswer: String(q.correct_answer || ''),
        modelAnswer: String(lang === 'ta' ? (q.model_answer_ta || q.model_answer_en || q.correct_answer_ta || q.correct_answer || '') : (q.model_answer_en || q.correct_answer || '')),
        explanation: String(lang === 'ta' ? (q.explanation_ta || q.explanation_en || '') : (q.explanation_en || '')),
        markingScheme: Array.isArray(q.marking_scheme_json) ? q.marking_scheme_json : [],
        maxMarks: Number(q.marks || 1),
        isMarkedForReview: Boolean(reviewFlags[qKey])
      };
    });

    const hasSubjectiveWithInput = items.some(
      (it) => !OBJECTIVE_TYPES.has(it.questionType) && it.studentAnswer.trim().length > 0
    );

    let evalPayload = null;
    let evaluationNote = '';

    if (hasSubjectiveWithInput && authContext && authContext.user) {
      const subObj = allSubjects.find((s) => s.id === activeSession.subjectId);
      const aiRes = await invokeAiEdgeFunction('ai-exam-evaluator', {
        attemptId: activeSession.attemptId,
        subjectName: (subObj && subObj.title) || activeSession.subjectId || 'Accountancy',
        language: i18n && i18n.getLanguage() === 'ta' ? 'ta' : 'en',
        revealAnswersAt: activeSession.revealAnswersAt,
        items
      });

      if (aiRes.ok && aiRes.data) {
        evalPayload = aiRes.data;
        evaluationNote = `Evaluated with ${aiRes.data.provider || 'AI'} (${aiRes.data.model || 'step-marker'})`;
      } else {
        evaluationNote = `Objective items graded deterministically; AI step-marking unavailable (${aiRes.message || 'configure GEMINI_API_KEY / Edge Functions'}). Subjective answers preserved as submitted without fabricated marks.`;
      }
    }

    // Fallback or purely objective deterministic evaluation
    if (!evalPayload) {
      const revealNow = !activeSession.revealAnswersAt || Date.now() >= Date.parse(activeSession.revealAnswersAt);
      let totalM = 0;
      let awardedM = 0;

      const results = items.map((it) => {
        totalM += it.maxMarks;
        if (OBJECTIVE_TYPES.has(it.questionType)) {
          const objGrade = engine.gradeMockTest(
            [{ id: it.questionKey, question_type: it.questionType, correct_answer: it.correctAnswer, marks: it.maxMarks }],
            { [it.questionKey]: it.studentAnswer }
          );
          const row = objGrade.breakdown[0];
          awardedM += row.marksAwarded;
          return {
            ...it,
            feedbackEn: row.isCorrect ? 'Correct objective answer.' : 'Answer did not match key.',
            feedbackTa: row.isCorrect ? 'சரியான பதில்.' : 'பதில் எதிர்பார்க்கப்படும் விடையுடன் பொருந்தவில்லை.',
            marksAwarded: row.marksAwarded,
            isCorrect: row.isCorrect,
            evaluationMethod: 'programmatic',
            isAiEstimated: false,
            feedback: row.isCorrect
              ? (lang === 'ta' ? 'சரியான பதில்.' : 'Correct objective answer.')
              : (lang === 'ta' ? 'பதில் எதிர்பார்க்கப்படும் விடையுடன் பொருந்தவில்லை.' : 'Answer did not match key.'),
            correctAnswer: revealNow ? it.correctAnswer : null,
            modelAnswer: revealNow ? it.modelAnswer : null,
            explanation: revealNow ? it.explanation : null
          };
        }
        return {
          ...it,
          feedbackEn: it.studentAnswer.trim()
            ? 'Submitted for step-marking review (AI grader unavailable offline; marks not fabricated).'
            : 'No answer submitted.',
          feedbackTa: it.studentAnswer.trim()
            ? 'படிநிலை மதிப்பீட்டிற்காக சமர்ப்பிக்கப்பட்டது (ஆஃப்லைன் நிலையில் AI மதிப்பீடு கிடைக்கவில்லை).'
            : 'விடை சமர்ப்பிக்கப்படவில்லை.',
          marksAwarded: 0,
          isCorrect: false,
          evaluationMethod: it.studentAnswer.trim() ? 'pending' : 'programmatic',
          isAiEstimated: false,
          feedback: it.studentAnswer.trim()
            ? (lang === 'ta'
              ? 'படிநிலை மதிப்பீட்டிற்காக சமர்ப்பிக்கப்பட்டது (ஆஃப்லைன் நிலையில் AI மதிப்பீடு கிடைக்கவில்லை).'
              : 'Submitted for step-marking review (AI grader unavailable offline; marks not fabricated).')
            : (lang === 'ta' ? 'விடை சமர்ப்பிக்கப்படவில்லை.' : 'No answer submitted.'),
          correctAnswer: revealNow ? it.correctAnswer : null,
          modelAnswer: revealNow ? it.modelAnswer : null,
          explanation: revealNow ? it.explanation : null
        };
      });

      const pct = totalM > 0 ? Math.round((awardedM / totalM) * 1000) / 10 : 0;
      evalPayload = {
        attemptId: activeSession.attemptId,
        isAiEvaluated: false,
        answersRevealed: revealNow,
        revealAnswersAt: activeSession.revealAnswersAt,
        totalMarks: totalM,
        marksObtained: awardedM,
        percentage: pct,
        overallRemark: evaluationNote || '',
        results
      };
    }

    // Persist finalization to Supabase with retry option on network error
    let saveOk = true;
    let saveError = '';
    if (authContext && authContext.user && activeSession.attemptId) {
      const finRes = await finalizeMockTestAttempt(authContext.user.id, activeSession.attemptId, {
        isAutoSubmit,
        timeTakenSeconds: elapsedSeconds,
        totalMarks: evalPayload.totalMarks,
        marksObtained: evalPayload.marksObtained,
        percentage: evalPayload.percentage,
        isAiEvaluated: Boolean(evalPayload.isAiEvaluated),
        summaryJson: { overallRemark: evalPayload.overallRemark, evaluationNote },
        results: evalPayload.results
      });
      if (!finRes.ok && !finRes.duplicate) {
        saveOk = false;
        saveError = finRes.error || 'Network write error';
      }

      // Mirror compatible legacy attempt only when bound to real published test_id
      if (activeSession.isLegacyTest && activeSession.testId) {
        await recordTestAttempt(authContext.user.id, {
          testId: activeSession.testId,
          score: evalPayload.marksObtained,
          totalMarks: evalPayload.totalMarks,
          percentage: evalPayload.percentage,
          timeTakenSeconds: elapsedSeconds,
          answersJson: activeAnswers
        });
      }
    } else if (!authContext || !authContext.user) {
      evaluationNote = lang === 'ta'
        ? 'விருந்தினர் முறை: தேர்வு முடிவுகளை நிரந்தரமாகச் சேமிக்கவும் AI மதிப்பீட்டைப் பெறவும் Supabase மூலம் உள்நுழையவும்.'
        : 'Guest Mode: Sign in with Supabase to permanently store exam attempts & unlock AI step-marking.';
    }

    if (saveOk) {
      clearLocalDraft();
    }

    renderEvaluationResults({
      title: activeSession.testTitle,
      subjectId: activeSession.subjectId,
      testId: activeSession.testId,
      timeTaken: elapsedSeconds,
      isAutoSubmit,
      evaluation: evalPayload,
      questions: activeSession.questions,
      answers: activeAnswers,
      saveOk,
      saveError,
      evaluationNote
    });

    if (authContext && authContext.user) {
      mockAttempts = await fetchMockTestAttempts(authContext.user.id);
      legacyAttempts = await fetchTestAttempts(authContext.user.id);
    }
    activeSession = null;
    isSubmitting = false;
  }

  function renderStoredAttemptResult(attemptObj, savedAnswerRows) {
    const revealNow = !(attemptObj.config_json && attemptObj.config_json.revealAnswersAt) ||
      Date.now() >= Date.parse(attemptObj.config_json.revealAnswersAt);
    const snapshot = Array.isArray(attemptObj.question_snapshot_json) ? attemptObj.question_snapshot_json : [];
    const ansByKey = new Map((savedAnswerRows || []).map((r) => [r.question_key, r]));
    const studentAnswers = {};

    const lang = getLang();
    const results = snapshot.map((q, idx) => {
      const k = getQuestionKey(q, idx);
      const row = ansByKey.get(k);
      studentAnswers[k] = (row && row.student_answer) || '';
      return {
        questionKey: k,
        questionType: q.question_type,
        unitNumber: q.unit_number || 1,
        maxMarks: (row && row.max_marks) || q.marks || 1,
        marksAwarded: (row && row.marks_awarded) || 0,
        isCorrect: row ? row.is_correct : false,
        isAiEstimated: row ? row.is_ai_estimated : false,
        evaluationMethod: (row && row.evaluation_method) || 'programmatic',
        feedbackEn: (row && row.feedback_en) || '',
        feedbackTa: (row && row.feedback_ta) || '',
        feedback: (row && (lang === 'ta' ? (row.feedback_ta || row.feedback_en) : (row.feedback_en || row.feedback_ta))) || '',
        correctAnswer: revealNow ? (q.correct_answer || '') : null,
        modelAnswer: revealNow ? (lang === 'ta' ? (q.model_answer_ta || q.model_answer_en || '') : (q.model_answer_en || '')) : null,
        explanation: revealNow ? (lang === 'ta' ? (q.explanation_ta || q.explanation_en || '') : (q.explanation_en || '')) : null
      };
    });

    renderEvaluationResults({
      title: attemptObj.test_title || 'Recorded Mock Exam',
      subjectId: attemptObj.subject_id || '',
      testId: attemptObj.test_id || null,
      timeTaken: Number(attemptObj.time_taken_seconds || 0),
      isAutoSubmit: attemptObj.status === 'auto_submitted',
      evaluation: {
        answersRevealed: revealNow,
        revealAnswersAt: (attemptObj.config_json && attemptObj.config_json.revealAnswersAt) || null,
        totalMarks: attemptObj.total_marks,
        marksObtained: attemptObj.marks_obtained,
        percentage: attemptObj.percentage,
        overallRemark: (attemptObj.evaluation_summary_json && attemptObj.evaluation_summary_json.overallRemark) || '',
        results
      },
      questions: snapshot,
      answers: studentAnswers,
      saveOk: true,
      saveError: '',
      evaluationNote: '',
      fromRecords: true
    });
  }

  function renderEvaluationResults(payload) {
    lastResultPayload = payload;
    const { title, subjectId, testId, timeTaken, isAutoSubmit, evaluation, questions, answers, saveOk, saveError, evaluationNote, fromRecords } = payload;
    const lang = getLang();

    catalogView.classList.add('hidden');
    runnerView.classList.add('hidden');
    resultsView.classList.remove('hidden');

    const revealNote = !evaluation.answersRevealed && evaluation.revealAnswersAt
      ? `<div class="form-feedback visible info" style="margin-bottom:14px;">${lang === 'ta'
          ? `சரியான விடைக்குறிப்பு மற்றும் தீர்வுகள் <strong>${ui.escapeHtml(new Date(evaluation.revealAnswersAt).toLocaleString())}</strong> அன்று வெளியிடப்படும்.`
          : `Official Answer Keys &amp; Solutions are scheduled by administrator to reveal on <strong>${ui.escapeHtml(new Date(evaluation.revealAnswersAt).toLocaleString())}</strong>. Your marks and attempt are safely recorded.`}</div>`
      : '';

    const networkRetryHtml = !saveOk
      ? `<div class="form-feedback visible error" style="margin-bottom:14px;">${lang === 'ta'
          ? `Supabase-இல் சேமிக்க முடியவில்லை (${ui.escapeHtml(saveError)}). உள்ளூர் நகல் பாதுகாக்கப்பட்டுள்ளது.`
          : `Could not sync attempt to Supabase (${ui.escapeHtml(saveError)}). Your local backup draft is preserved.`}</div>`
      : '';

    // Unit-wise strong/weak breakdown
    const unitBuckets = {};
    (evaluation.results || []).forEach((r) => {
      const u = r.unitNumber || 1;
      if (!unitBuckets[u]) unitBuckets[u] = { unit: u, awarded: 0, max: 0 };
      unitBuckets[u].awarded += Number(r.marksAwarded || 0);
      unitBuckets[u].max += Number(r.maxMarks || 0);
    });
    const unitLabelWord = txt('exam.unit_label', 'Unit', 'அலகு');
    const unitSummaryHtml = Object.values(unitBuckets).map((u) => {
      const pct = u.max > 0 ? Math.round((u.awarded / u.max) * 100) : 0;
      return `<span class="badge ${pct >= 60 ? 'badge-green' : 'badge-amber'}">${ui.escapeHtml(unitLabelWord)} ${u.unit}: ${u.awarded}/${u.max} (${pct}%)</span>`;
    }).join(' ');

    const reviewHtml = questions.map((q, idx) => {
      const qKey = getQuestionKey(q, idx);
      const item = (evaluation.results || []).find((r) => r.questionKey === qKey) || {};
      const prompt = getLocalizedQuestionPrompt(q);
      const rawGiven = answers[qKey] || '';
      const displayGiven = rawGiven ? formatOptionOrAnswerForLang(q, rawGiven) : txt('result.not_answered', 'Not answered', 'விடை அளிக்கப்படவில்லை');
      const rawKeyAnswer = item.correctAnswer || (evaluation.answersRevealed ? (q.correct_answer || '') : '');
      const displayKeyAnswer = lang === 'ta' && q.correct_answer_ta ? q.correct_answer_ta : formatOptionOrAnswerForLang(q, rawKeyAnswer);
      const modelAns = lang === 'ta'
        ? (q.model_answer_ta || (item.modelAnswer && q.model_answer_en !== item.modelAnswer ? item.modelAnswer : '') || q.model_answer_en || '')
        : (item.modelAnswer || q.model_answer_en || '');
      const explanationText = lang === 'ta'
        ? (q.explanation_ta || (item.explanation && q.explanation_en !== item.explanation ? item.explanation : '') || q.explanation_en || '')
        : (item.explanation || q.explanation_en || '');
      const localizedFeedback = lang === 'ta'
        ? (item.feedbackTa || (item.feedback === 'Correct objective answer.' ? 'சரியான பதில்.' : item.feedback === 'Answer did not match key.' ? 'பதில் எதிர்பார்க்கப்படும் விடையுடன் பொருந்தவில்லை.' : item.feedback === 'No answer submitted.' ? 'விடை சமர்ப்பிக்கப்படவில்லை.' : item.feedback) || '')
        : (item.feedbackEn || item.feedback || '');

      const typeLabelObj = examBank.QUESTION_TYPE_LABELS && examBank.QUESTION_TYPE_LABELS[q.question_type];
      const typeLabel = typeLabelObj ? (typeLabelObj[lang] || typeLabelObj.en) : String(q.question_type || 'mcq').replace(/_/g, ' ');

      return `
        <article class="card" style="margin-bottom:14px; border-color:${item.isCorrect ? 'rgba(16,185,129,0.35)' : 'rgba(245,158,11,0.35)'};">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; margin-bottom:8px;">
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <span class="badge ${item.isCorrect ? 'badge-green' : 'badge-amber'}">
                ${ui.escapeHtml(txt('result.marks_label', 'Marks', 'மதிப்பெண்கள்'))}: ${item.marksAwarded ?? 0} / ${item.maxMarks ?? q.marks}
              </span>
              <span class="badge badge-blue">${ui.escapeHtml(unitLabelWord)} ${q.unit_number || 1} • ${ui.escapeHtml(typeLabel)}</span>
              ${item.isAiEstimated ? `<span class="badge badge-indigo">${ui.escapeHtml(txt('result.ai_estimated', 'AI-Estimated Step Mark', 'AI மதிப்பிட்ட படிநிலை மதிப்பெண்'))}</span>` : ''}
            </div>
            <span class="text-dim" style="font-size:12px;">${lang === 'ta' ? `வினா ${idx + 1}` : `Q${idx + 1}`}</span>
          </div>

          <h3 style="font-size:15px; margin-bottom:8px;">${ui.escapeHtml(prompt)}</h3>
          <p style="font-size:13px; margin-bottom:6px;">
            <strong>${ui.escapeHtml(txt('result.your_answer', 'Your Answer', 'உங்கள் விடை'))}:</strong>
            <span class="text-secondary">${ui.escapeHtml(displayGiven)}</span>
          </p>
          ${localizedFeedback ? `<p style="font-size:13px; color:var(--accent-hover); margin-bottom:8px;"><strong>${ui.escapeHtml(txt('result.evaluation_feedback', 'Evaluation Feedback', 'மதிப்பீட்டுக் கருத்து'))}:</strong> ${ui.escapeHtml(localizedFeedback)}</p>` : ''}

          ${
            evaluation.answersRevealed
              ? `
                <div style="padding:10px 12px; border-radius:8px; background:var(--bg-muted-panel); border:1px solid var(--border-subtle); font-size:13px; color:var(--text-secondary);">
                  ${displayKeyAnswer ? `<p style="color:var(--success); margin-bottom:6px;"><strong>${ui.escapeHtml(txt('result.expected_key', 'Expected Answer Key', 'எதிர்பார்க்கப்படும் சரியான விடை'))}:</strong> ${ui.escapeHtml(displayKeyAnswer)}</p>` : ''}
                  ${modelAns ? `<pre style="white-space:pre-wrap; font-family:inherit; margin-bottom:6px;">${ui.escapeHtml(modelAns)}</pre>` : ''}
                  ${explanationText ? `<p class="text-dim"><strong>${ui.escapeHtml(txt('result.explanation', 'Explanation', 'விளக்கம்'))}:</strong> ${ui.escapeHtml(explanationText)}</p>` : ''}
                </div>
              `
              : `<p class="text-dim" style="font-size:12px;">${ui.escapeHtml(txt('result.key_hidden', 'Answer key hidden until scheduled reveal time.', 'நிர்வாகி நிர்ணயித்த நேரத்திற்குப் பிறகே விடைக்குறிப்பு வெளியிடப்படும்.'))}</p>`
          }
        </article>
      `;
    }).join('');

    const localizedExamTitle = resolveLocalizedExamTitle(title, subjectId, { testId });
    const localizedRemark = evaluation.overallRemark && evaluation.overallRemark !== 'Objective grading complete.'
      ? evaluation.overallRemark
      : txt('result.objective_complete', 'Objective grading complete.', 'புறவய வினா மதிப்பீடு முடிந்தது.');
    const resolvedNote = fromRecords
      ? txt('result.loaded_records', 'Loaded from Supabase examination records', 'Supabase தேர்வுப் பதிவுகளிலிருந்து பெறப்பட்டது')
      : (evaluationNote || '');

    resultsView.innerHTML = `
      ${networkRetryHtml}
      ${revealNote}
      <div class="welcome-banner" style="margin-bottom:20px;">
        <div>
          <span class="badge ${Number(evaluation.percentage) >= 60 ? 'badge-green' : 'badge-amber'}" style="margin-bottom:8px;">
            ${isAutoSubmit ? ui.escapeHtml(txt('result.auto_submitted', 'Time Expired — Auto-Submitted', 'நேரம் முடிந்தது — தானாக சமர்ப்பிக்கப்பட்டது')) : ui.escapeHtml(txt('result.evaluated', 'Examination Evaluated', 'தேர்வு மதிப்பிடப்பட்டது'))}
          </span>
          <h2 style="font-size:26px; font-weight:800;">
            ${ui.escapeHtml(localizedExamTitle)}: ${evaluation.marksObtained} / ${evaluation.totalMarks} (${evaluation.percentage}%)
          </h2>
          <p class="text-muted" style="font-size:13.5px; margin-top:4px;">
            ${ui.escapeHtml(txt('result.time_used', 'Time Used', 'பயன்படுத்திய நேரம்'))}: ${formatTimer(timeTaken)} ${localizedRemark ? `• ${ui.escapeHtml(localizedRemark)}` : ''}
          </p>
          ${resolvedNote ? `<p class="text-dim" style="font-size:12px; margin-top:4px;">${ui.escapeHtml(resolvedNote)}</p>` : ''}
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px;">${unitSummaryHtml}</div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <a href="exam-analytics.html" class="btn btn-secondary">${ui.escapeHtml(txt('result.view_analytics', 'View Exam Analytics', 'தேர்வு பகுப்பாய்வைக் காண்க'))}</a>
          <button type="button" id="backToTestsBtn" class="btn btn-primary">${ui.escapeHtml(txt('result.all_mock_tests', 'All Mock Tests', 'அனைத்து மாதிரித் தேர்வுகள்'))}</button>
        </div>
      </div>

      <h3 style="font-size:17px; font-weight:700; margin-bottom:12px;">${ui.escapeHtml(txt('result.breakdown_title', 'Detailed Question-by-Question Breakdown', 'ஒவ்வொரு வினாவிற்குமான விரிவான மதிப்பீடு'))}</h3>
      ${reviewHtml}
    `;

    document.getElementById('backToTestsBtn').addEventListener('click', () => {
      resultsView.classList.add('hidden');
      catalogView.classList.remove('hidden');
      lastResultPayload = null;
      renderCatalog();
    });
  }

  function wireBuilderForm() {
    const form = document.getElementById('customMockBuilderForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const subjectId = (document.getElementById('builderSubject') || {}).value || 'all';
        const unitNumber = (document.getElementById('builderUnit') || {}).value || 'all';
        const patternId = (document.getElementById('builderPattern') || {}).value || 'custom';
        const difficulty = (document.getElementById('builderDifficulty') || {}).value || 'all';
        const durationMinutes = Number((document.getElementById('builderDuration') || {}).value || 30);
        const maxQuestions = Number((document.getElementById('builderCount') || {}).value || 8);

        const checkedTypes = Array.from(
          document.querySelectorAll('#builderQuestionTypes input[type="checkbox"]:checked')
        ).map((el) => el.value);

        const pattern = patternId !== 'custom'
          ? (examBank.EXAM_PATTERNS || []).find((p) => p.id === patternId)
          : null;

        const pool = buildQuestionPoolFromCatalog(allBankQuestions, {
          subjectId,
          unitNumber,
          difficulty,
          allowedTypes: checkedTypes.length ? checkedTypes : null,
          maxQuestions,
          pattern
        }).map((q, idx) => ({ ...q, questionKey: getQuestionKey(q, idx) }));

        if (!pool.length) {
          showStatus('error', 'No questions available matching this filter selection.');
          return;
        }

        const subObj = allSubjects.find((s) => s.id === subjectId);
        const titlePrefix = subObj ? (subObj.title || subObj.name) : 'Multi-Subject';
        const title = pattern
          ? `${titlePrefix} — ${pattern.title}`
          : `${titlePrefix} Custom Mock (${unitNumber === 'all' ? 'Full Syllabus' : `Unit ${unitNumber}`})`;

        await launchTimedExam({
          testId: null,
          subjectId: subjectId === 'all' ? 'financial-accounting' : subjectId,
          testTitle: title,
          testMode: pattern ? 'pattern_exam' : 'custom_mock',
          durationMinutes: pattern ? pattern.durationMinutes : durationMinutes,
          questions: pool,
          isLegacyTest: false
        });
      });
    }

    const resumeBtn = document.getElementById('resumeActiveExamBtn');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', resumeSavedAttempt);
    }
  }

  async function boot(ctx) {
    authContext = ctx;
    const titleText = i18n ? i18n.t('page.tests.title', 'Mock Tests & Timed Exams') : 'Mock Tests & Timed Exams';
    const subText = i18n ? i18n.t('page.tests.sub', 'Configurable Accountancy Exams & AI Step-Marking Evaluation') : 'Configurable Accountancy Exams & AI Step-Marking Evaluation';
    ui.initAppShell('tests', titleText, subText);

    const userId = ctx && ctx.user ? ctx.user.id : null;
    const [subRes, qRes, testsRes, mockHist, legacyHist, activeAttempt] = await Promise.all([
      fetchExamSubjects(),
      fetchExamQuestions(),
      fetchMockTestsList(),
      userId ? fetchMockTestAttempts(userId) : Promise.resolve([]),
      userId ? fetchTestAttempts(userId) : Promise.resolve([]),
      userId ? fetchActiveInProgressAttempt(userId) : Promise.resolve(null)
    ]);

    allSubjects = subRes.items || examBank.EXAM_SUBJECTS || [];
    allBankQuestions = qRes.items || examBank.EXAM_QUESTIONS || [];
    allTests = testsRes.items || [];
    mockAttempts = mockHist || [];
    legacyAttempts = legacyHist || [];
    activeInProgressAttempt = activeAttempt;

    if (!userId) {
      showStatus('info', 'Guest Mode active — build & practice timed objective tests now. Sign in with Supabase to save results and unlock AI step-marking evaluation.');
    } else if (activeInProgressAttempt) {
      showStatus('info', `Unfinished timed attempt detected ("${activeInProgressAttempt.test_title}"). Click "Resume Unfinished Attempt" to pick up seamlessly where you left off.`);
    }

    populateBuilderControls();
    wireBuilderForm();
    renderCatalog();
  }

  [typeSelect, audienceSelect].forEach((el) => {
    if (el) el.addEventListener('change', renderCatalog);
  });

  window.addEventListener('accountify:language-changed', () => {
    if (!authContext) return;
    populateBuilderControls();
    if (!catalogView.classList.contains('hidden')) {
      renderCatalog();
    }
    if (!runnerView.classList.contains('hidden') && activeSession) {
      const curQ = activeSession.questions[currentQuestionIndex];
      if (curQ) {
        activeAnswers[getQuestionKey(curQ, currentQuestionIndex)] = readCurrentWidgetValue();
        persistLocalDraft();
      }
      renderRunnerQuestion();
    }
    if (!resultsView.classList.contains('hidden') && lastResultPayload) {
      renderEvaluationResults(lastResultPayload);
    }
  });

  if (window.AccountifyAuthContext) {
    boot(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => boot(e.detail), { once: true });
  }
}

initMockTests();
