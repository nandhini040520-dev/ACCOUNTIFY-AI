/**
 * Accountify AI — AI Accounting Practice & Answer Evaluation Panel Controller
 * Connected to Supabase Edge Function (`ai-practice-evaluator`), `practice_attempts`, & Realtime sync.
 */

import { invokeAiEdgeFunction } from './ai-service.js';
import {
  fetchPracticeAttempts,
  fetchSubjectsList,
  fetchExpandedPracticeBank,
  subscribeToRealtimeChanges
} from './content-service.js';
import { mountCurriculumSelector } from './curriculum-selector.js';

(function () {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  const Renderer = window.AccountifyAiRenderer;
  if (!ui) return;

  let evalLang = (i18n && i18n.getLanguage() === 'ta') ? 'ta' : 'en';
  let lastEvalPayload = null;
  let allSubjects = [];
  let sampleQuestionsBySubject = {};
  let practiceBankItems = [];
  let practiceSolutionsByQid = {};
  let bankFilters = { unit: 'all', marks: 'all', type: 'all', query: '' };
  let practiceCurriculum = { selection: { universityId: 'all' }, resolution: null };
  let historyAttempts = [];
  let isSubmitting = false;
  let eventsBound = false;
  let realtimeCleanup = null;

  function isTa() {
    return (i18n ? i18n.getLanguage() : evalLang) === 'ta';
  }

  function t(key, fallback) {
    return i18n ? i18n.t(key, fallback) : (fallback || key);
  }

  function showNotice(msg, type) {
    const el = document.getElementById('practiceAuthNotice');
    if (!el) return;
    if (!msg) {
      el.className = 'form-feedback';
      el.innerHTML = '';
      return;
    }
    el.className = `form-feedback visible ${type || 'info'}`;
    el.innerHTML = msg;
  }

  function formatAttemptDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? String(iso).slice(0, 10) : d.toLocaleDateString();
  }

  function buildSubjectAndSampleCatalog(dbSubjects) {
    const rich = (window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects))
      ? window.AccountifyLibraryData.subjects
      : ((window.AccountifyData && window.AccountifyData.subjects) || []);

    const map = {};
    rich.forEach((s) => { map[s.id] = s; });
    if (Array.isArray(dbSubjects)) {
      dbSubjects.forEach((s) => {
        const slug = s.slug || s.id;
        if (slug && !map[slug] && slug !== 'taxation-gst') {
          map[slug] = {
            id: slug,
            name: s.name,
            name_ta: s.name_ta || s.name,
            chapters: []
          };
        }
      });
    }
    allSubjects = Object.values(map);

    sampleQuestionsBySubject = {};
    allSubjects.forEach((s) => {
      const list = [];
      (s.chapters || []).forEach((ch) => {
        (ch.practiceQuestions || []).forEach((qText) => {
          list.push({ label: `${ch.unit || 'Practice'}: ${qText.slice(0, 48)}...`, question: qText, chapterKey: ch.key, marks: 10 });
        });
        if (ch.solvedProblem && ch.solvedProblem.question) {
          list.push({ label: `${ch.unit || 'Example'}: ${ch.solvedProblem.question.slice(0, 48)}...`, question: ch.solvedProblem.question, chapterKey: ch.key, marks: 10 });
        }
      });
      sampleQuestionsBySubject[s.id] = list;
    });

    const formulas = Array.isArray(window.AccountifyFormulasCatalog) ? window.AccountifyFormulasCatalog : [];
    formulas.forEach((f) => {
      const sid = f.subject_id || 'financial-accounting';
      if (!sampleQuestionsBySubject[sid]) sampleQuestionsBySubject[sid] = [];
      if (f.practice_question) {
        sampleQuestionsBySubject[sid].push({
          label: `${f.category} Question`,
          question: f.practice_question,
          chapterKey: '',
          marks: 5
        });
      }
    });
  }

  function populateSubjectsSelect(selectedId) {
    const sel = document.getElementById('practiceSubjectSelect');
    if (!sel) return;

    const ta = isTa();
    const prev = selectedId || sel.value || (allSubjects[0] && allSubjects[0].id) || 'financial-accounting';
    sel.innerHTML = allSubjects.map((s) => `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(ta && s.name_ta ? s.name_ta : s.name)}</option>`).join('');
    if (allSubjects.some((s) => s.id === prev)) sel.value = prev;
    populateChaptersSelect();
    renderSampleButtons();
  }

  function populateChaptersSelect(selectedChapterKey) {
    const subjSel = document.getElementById('practiceSubjectSelect');
    const chapSel = document.getElementById('practiceChapterSelect');
    if (!subjSel || !chapSel) return;

    const ta = isTa();
    const subj = allSubjects.find((s) => s.id === subjSel.value);
    const chapters = (subj && Array.isArray(subj.chapters)) ? subj.chapters : [];

    chapSel.innerHTML = `<option value="">${ui.escapeHtml(ta ? 'பொது / அனைத்து அத்தியாயங்கள்' : 'General / All Chapters')}</option>${chapters
      .map((ch) => `<option value="${ui.escapeHtml(ch.key)}">${ui.escapeHtml(`${ch.unit ? `${ch.unit}: ` : ''}${ta && ch.title_ta ? ch.title_ta : ch.title}`)}</option>`)
      .join('')}`;

    if (selectedChapterKey && chapters.some((c) => c.key === selectedChapterKey)) {
      chapSel.value = selectedChapterKey;
    }
  }

  function renderSampleButtons() {
    const subjSel = document.getElementById('practiceSubjectSelect');
    const bar = document.getElementById('practiceSampleBar');
    if (!subjSel || !bar) return;

    const ta = isTa();
    const items = (sampleQuestionsBySubject[subjSel.value] || []).slice(0, 4);
    if (items.length === 0) {
      bar.innerHTML = `<span class="text-dim" style="font-size:12px;">${ui.escapeHtml(ta ? 'மேலே உங்கள் சொந்த வினாவை உள்ளிடவும்.' : 'Enter any custom question above.')}</span>`;
      return;
    }

    bar.innerHTML = items.map((item, idx) => `<button type="button" class="btn btn-secondary btn-sm" data-sample-idx="${idx}">${ui.escapeHtml(item.label)}</button>`).join('');

    bar.querySelectorAll('[data-sample-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-sample-idx'));
        const chosen = items[idx];
        if (!chosen) return;
        const qEl = document.getElementById('practiceQuestionInput');
        const marksEl = document.getElementById('practiceMaxMarksSelect');
        if (qEl) qEl.value = chosen.question;
        if (marksEl && chosen.marks) marksEl.value = String(chosen.marks);
        if (chosen.chapterKey) {
          const chapEl = document.getElementById('practiceChapterSelect');
          if (chapEl) chapEl.value = chosen.chapterKey;
        }
      });
    });
  }

  function renderBulletList(title, items, badgeClass) {
    if (!Array.isArray(items) || items.length === 0) return '';
    return `
      <div style="margin-top:12px;">
        <div style="font-size:12px; font-weight:750; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
          <span class="badge ${badgeClass}">${ui.escapeHtml(title)}</span>
        </div>
        <ul class="drawer-list">${items.map((item) => `<li>${ui.escapeHtml(item)}</li>`).join('')}</ul>
      </div>
    `;
  }

  function renderEvaluationReport(evaluation, meta) {
    const area = document.getElementById('practiceResultArea');
    if (!area || !evaluation) return;
    lastEvalPayload = { evaluation, meta };
    const ta = isTa();

    if (evaluation.evaluationUncertain) {
      area.innerHTML = `
        <div style="background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.45); border-radius:var(--radius-md); padding:16px;">
          <span class="badge badge-amber" style="margin-bottom:8px;">${ui.escapeHtml(ta ? 'மதிப்பீடு நிச்சயமற்றது — கூடுதல் விவரம் தேவை' : 'Evaluation Uncertain — Clarification Needed')}</span>
          <p style="font-size:14px; line-height:1.6;">${ui.escapeHtml(evaluation.uncertaintyReason || evaluation.overallFeedback || (ta ? 'வினா அல்லது செயல்முறைப் படிகளில் தேவையான மதிப்புகள் இல்லை.' : 'The question or working is missing required values to grade fairly.'))}</p>
          <p class="text-muted" style="font-size:13px; margin-top:8px;">${ui.escapeHtml(ta ? 'வினா விவரங்கள் அல்லது செயல்முறைப் படிகளைப் புதுப்பித்து மீண்டும் சமர்ப்பிக்கவும்.' : 'Update the question details or working steps and re-submit.')}</p>
        </div>
      `;
      return;
    }

    const pct = Number(evaluation.percentage || 0);
    const scoreBadge = pct >= 80 ? 'badge-green' : (pct >= 50 ? 'badge-blue' : 'badge-amber');
    const barColor = pct >= 80 ? 'var(--success)' : (pct >= 50 ? 'var(--brand-primary)' : 'var(--warning)');

    const breakdownHtml = Array.isArray(evaluation.markingBreakdown) && evaluation.markingBreakdown.length
      ? `<div style="margin-top:14px;">
          <h3 style="font-size:14px; font-weight:750; margin-bottom:8px;">${ui.escapeHtml(t('practice.marking_breakdown', 'Step-by-Step Marking Breakdown'))}</h3>
          <div class="ai-table-scroll">
            <table class="ai-accounting-table">
              <thead><tr><th>${ui.escapeHtml(t('practice.criterion', 'Criterion'))}</th><th>${ui.escapeHtml(t('practice.marks_col', 'Marks'))}</th><th>${ui.escapeHtml(t('practice.reason_col', 'Assessment Reason'))}</th></tr></thead>
              <tbody>${evaluation.markingBreakdown.map((row) => `<tr><td><strong>${ui.escapeHtml(row.criterion || '')}</strong></td><td>${ui.escapeHtml(String(row.awardedMarks))} / ${ui.escapeHtml(String(row.maxMarks))}</td><td>${ui.escapeHtml(row.reason || '')}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`
      : '';

    const tableHtml = evaluation.correctTable && Renderer && typeof Renderer.renderAccountingTableHtml === 'function'
      ? Renderer.renderAccountingTableHtml(evaluation.correctTable)
      : '';

    const solStepsHtml = Array.isArray(evaluation.correctSolutionSteps) && evaluation.correctSolutionSteps.length
      ? `<ol style="padding-left:18px; font-size:13.2px; color:var(--text-secondary); display:flex; flex-direction:column; gap:5px;">${evaluation.correctSolutionSteps.map((s) => `<li>${ui.escapeHtml(s)}</li>`).join('')}</ol>`
      : '';

    const providerTag = meta && meta.provider
      ? `<span class="badge badge-blue">${ui.escapeHtml(`${meta.provider} • ${meta.model || ''}`)}</span>`
      : '';

    const verBadge = meta && meta.programmaticVerification && Renderer && typeof Renderer.renderVerificationBadge === 'function'
      ? Renderer.renderVerificationBadge(meta.programmaticVerification)
      : '';

    area.innerHTML = `
      <div style="background:var(--bg-muted-panel); border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <div>
            <span class="badge ${scoreBadge}">${ui.escapeHtml(t('practice.score_label', 'Score'))}: ${ui.escapeHtml(String(evaluation.marksObtained))} / ${ui.escapeHtml(String(evaluation.maxMarks))} ${ui.escapeHtml(t('practice.marks_unit', 'Marks'))} (${ui.escapeHtml(String(pct))}%)</span>
            ${evaluation.workingStepsPresent === false ? ` <span class="badge badge-amber">${ui.escapeHtml(t('practice.missing_working', 'Missing Working Steps'))}</span>` : ''}
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">${providerTag}${verBadge}</div>
        </div>

        <div class="progress-track" style="margin-top:10px;">
          <div class="progress-fill" style="width:${Math.max(2, Math.min(100, pct))}%; background:${barColor};"></div>
        </div>

        <p style="font-size:14px; line-height:1.6; margin-top:12px;">${ui.escapeHtml(evaluation.overallFeedback || '')}</p>
      </div>

      ${breakdownHtml}
      ${renderBulletList(t('practice.correct_steps', 'Correct Steps'), evaluation.correctSteps, 'badge-green')}
      ${renderBulletList(t('practice.incorrect_steps', 'Incorrect Steps'), evaluation.incorrectSteps, 'badge-amber')}
      ${renderBulletList(t('practice.missing_steps', 'Missing Working Steps'), evaluation.missingSteps, 'badge-amber')}
      ${renderBulletList(t('practice.formula_mistakes', 'Formula Mistakes'), evaluation.formulaMistakes, 'badge-amber')}
      ${renderBulletList(t('practice.calc_errors', 'Calculation Errors'), evaluation.calculationErrors, 'badge-amber')}
      ${renderBulletList(t('practice.concept_mistakes', 'Conceptual Mistakes'), evaluation.conceptualMistakes, 'badge-amber')}
      ${renderBulletList(t('practice.alt_methods', 'Valid Alternative Methods'), evaluation.alternativeValidMethods, 'badge-blue')}

      ${evaluation.mistakeAnalysis ? `<div class="drawer-section" style="margin-top:14px;"><h4>${ui.escapeHtml(t('practice.mistake_analysis', 'Detailed Mistake Analysis'))}</h4><p style="font-size:13.5px; line-height:1.6;">${ui.escapeHtml(evaluation.mistakeAnalysis)}</p></div>` : ''}

      <div class="drawer-section" style="margin-top:14px; background:rgba(22,101,52,0.06); border:1px solid rgba(22,101,52,0.25); border-radius:var(--radius-sm); padding:14px;">
        <h4 style="color:var(--success);">${ui.escapeHtml(t('practice.complete_solution', 'Complete Correct Solution & Final Answer (AI-Estimated Evaluation Aid)'))}</h4>
        ${solStepsHtml}
        ${tableHtml}
        ${evaluation.correctFinalAnswer ? `<p style="font-size:14px; font-weight:750; margin-top:10px; color:var(--text-primary);">${ui.escapeHtml(t('practice.final_answer', 'Final Answer'))}: ${ui.escapeHtml(evaluation.correctFinalAnswer)}</p>` : ''}
      </div>

      ${renderBulletList(t('practice.suggestions', 'Suggestions for Improvement'), evaluation.suggestionsForImprovement, 'badge-blue')}
    `;
  }

  function renderHistoryList() {
    const listEl = document.getElementById('practiceHistoryList');
    if (!listEl) return;
    const ta = isTa();

    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) {
      listEl.innerHTML = `<p class="text-muted" style="font-size:13.5px;">${ui.escapeHtml(ta ? 'உங்கள் AI பயிற்சி மதிப்பீடுகளைச் சேமித்துப் பார்க்க மாணவராக Supabase-இல் உள்நுழையவும்.' : 'Sign in with Supabase as a student to save and revisit your AI practice evaluations.')}</p>`;
      return;
    }

    if (historyAttempts.length === 0) {
      listEl.innerHTML = `<p class="text-muted" style="font-size:13.5px;">${ui.escapeHtml(ta ? 'உங்கள் Supabase வரலாற்றில் சேமிக்கப்பட்ட AI பயிற்சி மதிப்பீடுகள் எதுவும் இல்லை.' : 'No saved AI practice evaluations yet in your Supabase history.')}</p>`;
      return;
    }

    listEl.innerHTML = `<div style="display:flex; flex-direction:column; gap:10px;">
      ${historyAttempts.slice(0, 12).map((att, idx) => {
        const pct = Number(att.percentage || 0);
        return `
          <div class="card" style="padding:12px 14px; display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; background:var(--bg-muted-panel);">
            <div style="min-width:220px; flex:1;">
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;">
                <span class="badge badge-blue">${ui.escapeHtml(att.subject_id || (ta ? 'கணக்கியல்' : 'Accountancy'))}</span>
                <span class="badge ${pct >= 75 ? 'badge-green' : 'badge-amber'}">${ui.escapeHtml(String(att.marks_obtained))} / ${ui.escapeHtml(String(att.max_marks))} (${ui.escapeHtml(String(pct))}%)</span>
                <span class="text-dim" style="font-size:11.5px;">${ui.escapeHtml(formatAttemptDate(att.created_at))}</span>
              </div>
              <p style="font-size:13.5px; font-weight:600;">${ui.escapeHtml((att.question_text || '').slice(0, 120))}</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-open-attempt="${idx}">${ui.escapeHtml(ta ? 'மதிப்பீட்டைத் திற' : 'Load Feedback')}</button>
          </div>
        `;
      }).join('')}
    </div>`;
  }

  async function loadPracticeHistory() {
    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) {
      showNotice(
        'Guest Mode: <a href="login.html?redirect=practice-panel.html" style="text-decoration:underline; color:#fff; font-weight:700;">Sign in with Supabase</a> to run AI step-marking and save marks permanently.',
        'info'
      );
      renderHistoryList();
      return;
    }

    showNotice('', '');
    historyAttempts = await fetchPracticeAttempts(authCtx.user.id);
    renderHistoryList();

    if (!realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        `practice-${authCtx.user.id}`,
        [{ table: 'practice_attempts', filter: `user_id=eq.${authCtx.user.id}` }],
        () => loadPracticeHistory()
      );
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const subjSel = document.getElementById('practiceSubjectSelect');
    const chapSel = document.getElementById('practiceChapterSelect');
    const qEl = document.getElementById('practiceQuestionInput');
    const ansEl = document.getElementById('practiceAnswerInput');
    const marksEl = document.getElementById('practiceMaxMarksSelect');
    const submitBtn = document.getElementById('practiceSubmitBtn');
    const resultArea = document.getElementById('practiceResultArea');

    const question = qEl ? qEl.value.trim() : '';
    const studentAnswer = ansEl ? ansEl.value.trim() : '';
    const maxMarks = marksEl ? Number(marksEl.value || 10) : 10;

    if (question.length < 5) {
      showNotice('Please enter an accounting question (at least 5 characters).', 'error');
      return;
    }
    if (!studentAnswer) {
      showNotice('Please enter your answer and working steps before evaluating.', 'error');
      return;
    }

    const subjObj = allSubjects.find((s) => s.id === (subjSel && subjSel.value));
    const chapText = chapSel && chapSel.selectedIndex > 0 ? chapSel.options[chapSel.selectedIndex].text : '';

    isSubmitting = true;
    showNotice('', '');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Evaluating Steps & Marks...';
    }
    if (resultArea && Renderer && typeof Renderer.renderLoadingBubble === 'function') {
      resultArea.innerHTML = Renderer.renderLoadingBubble('Checking formula, Dr/Cr rules, arithmetic & working steps...');
    }

    const res = await invokeAiEdgeFunction('ai-practice-evaluator', {
      subjectId: subjSel ? subjSel.value : 'financial-accounting',
      subjectName: subjObj ? subjObj.name : 'Financial Accounting',
      chapterName: chapText,
      question,
      studentAnswer,
      maxMarks,
      language: evalLang,
      saveAttempt: true
    });

    isSubmitting = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>${ui.escapeHtml(t('practice.check_answer', 'Check Answer (AI Marking)'))}</span>`;
    }

    if (!res || !res.ok) {
      if (res && res.code === 'UNAUTHORIZED') {
        showNotice('Please <a href="login.html?redirect=practice-panel.html" style="text-decoration:underline; color:#fff; font-weight:700;">sign in as a student</a> to evaluate answers with AI.', 'error');
      }
      if (resultArea) {
        resultArea.innerHTML = (Renderer && typeof Renderer.renderAiErrorCard === 'function')
          ? Renderer.renderAiErrorCard(res || { message: 'Evaluation request failed.' })
          : `<div class="form-feedback visible error">${ui.escapeHtml((res && res.message) || 'Evaluation failed.')}</div>`;
      }
      return;
    }

    renderEvaluationReport(res.evaluation, res);
    await loadPracticeHistory();
  }

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;

    const subjSel = document.getElementById('practiceSubjectSelect');
    if (subjSel) {
      subjSel.addEventListener('change', () => {
        populateChaptersSelect();
        renderSampleButtons();
      });
    }

    document.querySelectorAll('[data-practice-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.getAttribute('data-practice-lang') === 'ta' ? 'ta' : 'en';
        evalLang = nextLang;
        document.querySelectorAll('[data-practice-lang]').forEach((b) => {
          const active = b.getAttribute('data-practice-lang') === evalLang;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        if (i18n && i18n.getLanguage() !== evalLang) {
          sessionStorage.setItem('accountify_lang_manual_override', '1');
          i18n.setLanguage(evalLang);
        }
      });
    });

    window.addEventListener('accountify:language-changed', (ev) => {
      const next = (ev && ev.detail && ev.detail.lang === 'ta') ? 'ta' : (isTa() ? 'ta' : 'en');
      evalLang = next;
      document.querySelectorAll('[data-practice-lang]').forEach((b) => {
        const active = b.getAttribute('data-practice-lang') === evalLang;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      populateSubjectsSelect();
      renderPracticeBank();
      renderHistoryList();
      if (lastEvalPayload) {
        renderEvaluationReport(lastEvalPayload.evaluation, lastEvalPayload.meta);
      }
    });

    const form = document.getElementById('practiceForm');
    if (form) form.addEventListener('submit', handleSubmit);

    const bankToggle = document.getElementById('togglePracticeBankBtn');
    const bankDrawer = document.getElementById('practiceBankDrawer');
    if (bankToggle && bankDrawer) {
      bankToggle.addEventListener('click', () => {
        const hidden = bankDrawer.classList.toggle('hidden');
        bankToggle.textContent = hidden ? 'Show Question Bank' : 'Hide Question Bank';
      });
    }

    const bindBankSel = (id, key, isInput = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(isInput ? 'input' : 'change', () => {
        bankFilters[key] = el.value || (isInput ? '' : 'all');
        renderPracticeBank();
      });
    };
    bindBankSel('bankFilterUnit', 'unit');
    bindBankSel('bankFilterMarks', 'marks');
    bindBankSel('bankFilterType', 'type');
    bindBankSel('bankFilterSearch', 'query', true);

    const subjEl = document.getElementById('practiceSubjectSelect');
    if (subjEl) {
      subjEl.addEventListener('change', () => renderPracticeBank());
    }

    const clearBtn = document.getElementById('practiceClearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        const q = document.getElementById('practiceQuestionInput');
        const a = document.getElementById('practiceAnswerInput');
        if (q) q.value = '';
        if (a) a.value = '';
        showNotice('', '');
      });
    }

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-attempt]');
      if (btn) {
        const idx = Number(btn.getAttribute('data-open-attempt'));
        const att = historyAttempts[idx];
        if (!att) return;
        const q = document.getElementById('practiceQuestionInput');
        const a = document.getElementById('practiceAnswerInput');
        const m = document.getElementById('practiceMaxMarksSelect');
        if (q) q.value = att.question_text || '';
        if (a) a.value = att.student_answer || '';
        if (m && att.max_marks) m.value = String(att.max_marks);

        const evalObj = att.evaluation_json || att.ai_feedback_json || {
          evaluationUncertain: false,
          marksObtained: att.marks_obtained,
          maxMarks: att.max_marks,
          percentage: att.percentage,
          overallFeedback: 'Loaded saved practice evaluation.',
          workingStepsPresent: true,
          markingBreakdown: [],
          correctSteps: [],
          incorrectSteps: [],
          missingSteps: [],
          formulaMistakes: [],
          calculationErrors: [],
          conceptualMistakes: [],
          alternativeValidMethods: [],
          mistakeAnalysis: '',
          correctSolutionSteps: [],
          correctFinalAnswer: '',
          suggestionsForImprovement: []
        };
        renderEvaluationReport(evalObj, {
          provider: att.ai_provider || att.provider,
          model: att.ai_model || att.model,
          programmaticVerification: evalObj.programmaticVerification || null
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    window.addEventListener('beforeunload', () => {
      if (realtimeCleanup) realtimeCleanup();
    });
  }

  function buildPracticeBankPool(dbBank) {
    const items = [];
    const seen = new Set();
    const solMap = {};

    (dbBank && Array.isArray(dbBank.solutions) ? dbBank.solutions : []).forEach((s) => {
      if (s.practice_question_id) solMap[String(s.practice_question_id)] = s;
      if (s.exam_question_id) solMap[String(s.exam_question_id)] = s;
    });
    practiceSolutionsByQid = solMap;

    const pushItem = (item) => {
      const key = String(item.question_en || '').trim().toLowerCase().slice(0, 120);
      if (!key || seen.has(key)) return;
      seen.add(key);
      items.push(item);
    };

    // 1. Supabase `practice_questions`
    (dbBank && Array.isArray(dbBank.questions) ? dbBank.questions : []).forEach((q) => {
      if (q.is_published === false) return;
      pushItem({
        id: q.id,
        subject_id: q.subject_id || 'financial-accounting',
        unit_label: q.unit_label || 'Unit 1',
        chapter_name: q.chapter_name || '',
        marks: Number(q.max_marks || 10),
        question_type: q.question_type || 'numerical',
        question_en: q.question_en,
        question_ta: q.question_ta || '',
        solution: q.expected_solution_en || (solMap[String(q.id)] && solMap[String(q.id)].explanation_en) || '',
        final_answer: q.correct_answer || (solMap[String(q.id)] && solMap[String(q.id)].final_answer) || '',
        verification_status: q.verification_status || 'verified',
        source_url: q.source_url || '',
        university_id: q.university_id || null,
        course_id: q.course_id || null,
        semester_id: q.semester_id || null
      });
    });

    // 2. Bilingual Exam Bank (1/2/5/8/10/13/16 marks)
    const examBank = (window.AccountifyExamBank && Array.isArray(window.AccountifyExamBank.EXAM_QUESTIONS))
      ? window.AccountifyExamBank.EXAM_QUESTIONS
      : [];
    examBank.forEach((eq) => {
      pushItem({
        id: eq.id,
        subject_id: eq.subject_id || 'financial-accounting',
        unit_label: eq.unit_number ? `Unit ${eq.unit_number}` : 'Unit 1',
        chapter_name: eq.chapter_name || '',
        marks: Number(eq.marks || 5),
        question_type: eq.question_type || 'short_answer',
        question_en: eq.question_en,
        question_ta: eq.question_ta || '',
        solution: eq.model_answer_en || '',
        solution_ta: eq.model_answer_ta || '',
        final_answer: eq.correct_answer || '',
        final_answer_ta: eq.correct_answer_ta || '',
        verification_status: eq.is_verified ? 'verified' : 'practice_bank',
        source_url: ''
      });
    });

    // 3. Chapter-level Case Studies & Numerical Practice Problems
    allSubjects.forEach((s) => {
      (s.chapters || []).forEach((ch) => {
        (ch.practiceQuestions || []).forEach((qt, idx) => {
          pushItem({
            id: `${s.id}-${ch.key}-pq-${idx}`,
            subject_id: s.id,
            unit_label: ch.unit || 'Unit 1',
            chapter_name: ch.title || '',
            marks: 10,
            question_type: 'numerical',
            question_en: qt,
            question_ta: '',
            solution: (ch.solvedProblem && Array.isArray(ch.solvedProblem.steps)) ? ch.solvedProblem.steps.join(' -> ') : '',
            final_answer: '',
            verification_status: 'verified',
            source_url: ''
          });
        });
      });
    });

    practiceBankItems = items;
  }

  function renderPracticeBank() {
    const listEl = document.getElementById('practiceBankList');
    if (!listEl) return;
    const ta = isTa();

    const activeSubject = (document.getElementById('practiceSubjectSelect') || {}).value || 'all';
    const q = bankFilters.query.trim().toLowerCase();
    const sel = practiceCurriculum.selection || {};
    const subjAllowSet = (practiceCurriculum.resolution && Array.isArray(practiceCurriculum.resolution.subjectIds))
      ? new Set(practiceCurriculum.resolution.subjectIds)
      : null;

    const filtered = practiceBankItems.filter((item) => {
      if (activeSubject !== 'all' && item.subject_id && item.subject_id !== activeSubject) return false;
      if (subjAllowSet && item.subject_id && !subjAllowSet.has(item.subject_id)) return false;
      if (sel.universityId && sel.universityId !== 'all' && item.university_id && String(item.university_id) !== String(sel.universityId)) return false;
      if (sel.courseId && sel.courseId !== 'all' && item.course_id && String(item.course_id) !== String(sel.courseId)) return false;
      if (bankFilters.unit !== 'all' && String(item.unit_label || '').toLowerCase() !== bankFilters.unit.toLowerCase()) return false;
      if (bankFilters.marks !== 'all' && String(item.marks) !== String(bankFilters.marks)) return false;
      if (bankFilters.type !== 'all' && String(item.question_type || '').toLowerCase() !== bankFilters.type.toLowerCase()) return false;
      if (!q) return true;
      return `${item.question_en} ${item.question_ta || ''} ${item.chapter_name} ${item.unit_label}`.toLowerCase().includes(q);
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<div style="padding:14px; grid-column:1/-1;" class="text-muted">${ui.escapeHtml(ta ? 'தற்போதைய வடிப்பானுக்குப் பொருந்தும் பயிற்சி வினாக்கள் இல்லை. மேலே "அனைத்து மதிப்பெண்கள்" அல்லது "அனைத்து அலகுகள்" என்பதைத் தேர்ந்தெடுக்கவும்.' : 'No matching practice questions for the current filter. Select "All Marks" or "All Units" above, or type any custom question below.')}</div>`;
      return;
    }

    listEl.innerHTML = filtered.slice(0, 18).map((item, idx) => {
      const displayQ = (ta && item.question_ta) ? item.question_ta : item.question_en;
      const displaySol = (ta && item.solution_ta) ? item.solution_ta : item.solution;
      const displayAns = (ta && item.final_answer_ta) ? item.final_answer_ta : item.final_answer;
      return `
      <article class="card" style="padding:12px 14px; background:var(--bg-muted-panel); display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">
          <span class="badge badge-indigo">${ui.escapeHtml(String(item.marks))} ${ui.escapeHtml(t('practice.marks_unit', 'Marks'))}</span>
          <span class="badge badge-blue">${ui.escapeHtml(item.unit_label || (ta ? 'அலகு 1' : 'Unit 1'))}</span>
          <span class="badge">${ui.escapeHtml(String(item.question_type || 'numerical').replace(/_/g, ' '))}</span>
        </div>
        <p style="font-size:13px; line-height:1.45; font-weight:600; flex:1;">${ui.escapeHtml(displayQ)}</p>
        ${(displaySol || displayAns)
          ? `<details style="font-size:12px; background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:6px; padding:6px 8px;">
              <summary style="cursor:pointer; font-weight:600;">${ui.escapeHtml(ta ? 'சரிபார்க்கப்பட்ட தீர்வைக் காண்க' : 'View Verified Solution')}</summary>
              ${displayAns ? `<div style="margin-top:4px; color:var(--success);"><strong>${ui.escapeHtml(ta ? 'விடை:' : 'Answer:')}</strong> ${ui.escapeHtml(displayAns)}</div>` : ''}
              ${displaySol ? `<div style="margin-top:4px; white-space:pre-wrap;">${ui.escapeHtml(displaySol)}</div>` : ''}
            </details>`
          : ''}
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-load-bank-q="${idx}">${ui.escapeHtml(ta ? 'பயிற்சி செய்து விடையைச் சரிபார்க்கவும்' : 'Practice & Check Answer')}</button>
          ${item.source_url ? `<a href="${ui.escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">${ui.escapeHtml(ta ? 'மூலம் ↗' : 'Source ↗')}</a>` : ''}
        </div>
      </article>
    `;
    }).join('');

    listEl.querySelectorAll('[data-load-bank-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = filtered[Number(btn.getAttribute('data-load-bank-q'))];
        if (!chosen) return;
        const qEl = document.getElementById('practiceQuestionInput');
        const mEl = document.getElementById('practiceMaxMarksSelect');
        if (qEl) qEl.value = (isTa() && chosen.question_ta) ? chosen.question_ta : chosen.question_en;
        if (mEl) {
          const hasOpt = Array.from(mEl.options).some((o) => o.value === String(chosen.marks));
          if (hasOpt) mEl.value = String(chosen.marks);
        }
        const aEl = document.getElementById('practiceAnswerInput');
        if (aEl) aEl.focus();
      });
    });
  }

  async function initPage(authContext) {
    if (authContext) window.AccountifyAuthContext = authContext;
    ui.initAppShell(
      'practice-panel',
      'AI Accounting Practice Panel',
      'Solve problems with step-by-step marking, Dr/Cr checks & detailed mistake feedback'
    );
    bindEvents();

    const [dbSubjects, dbBank] = await Promise.all([
      fetchSubjectsList(),
      fetchExpandedPracticeBank()
    ]);
    buildSubjectAndSampleCatalog(dbSubjects);
    buildPracticeBankPool(dbBank);

    const params = new URLSearchParams(window.location.search);
    const preSubject = params.get('subject') || 'financial-accounting';
    const preChapter = params.get('chapter') || '';
    const preQuestion = params.get('question') || '';

    populateSubjectsSelect(preSubject);
    if (preChapter) populateChaptersSelect(preChapter);
    if (preQuestion) {
      const qEl = document.getElementById('practiceQuestionInput');
      if (qEl) qEl.value = preQuestion;
    }

    mountCurriculumSelector('practiceCurriculumHost', {
      title: 'Filter Practice Bank by University • Course • Semester • Regulation',
      compact: true,
      onChange: (next) => {
        practiceCurriculum = next || { selection: { universityId: 'all' }, resolution: null };
        renderPracticeBank();
      }
    }).then((initial) => {
      if (initial && initial.selection && initial.selection.universityId !== 'all') {
        practiceCurriculum = initial;
      }
      renderPracticeBank();
    });

    document.querySelectorAll('[data-practice-lang]').forEach((b) => {
      const active = b.getAttribute('data-practice-lang') === evalLang;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    await loadPracticeHistory();
  }

  if (window.AccountifyAuthContext) {
    initPage(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => initPage(e.detail), { once: true });
  }
})();
