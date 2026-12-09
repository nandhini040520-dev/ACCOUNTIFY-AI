/**
 * Accountify AI — Accounting Problem Solver Controller (Phase 3)
 * Calls `ai-accounting-solver` Edge Function for 12 domains with 8 structured sections,
 * programmatic verification, missing-info clarification, and English/தமிழ் support.
 */

import { invokeAiEdgeFunction } from './ai-service.js';

(function () {
  if (!window.AccountifyUI || !window.AccountifyAiRenderer) return;

  const { escapeHtml, getIcon, initAppShell } = window.AccountifyUI;
  const renderer = window.AccountifyAiRenderer;
  const i18n = window.AccountifyI18n;

  const SAMPLE_PROBLEMS = [
    {
      label: 'Journal Entry (GST & Discount)',
      category: 'Journal Entries',
      text: 'Pass journal entries in the books of Madurai Traders: Purchased goods worth Rs. 50,000 at 10% trade discount plus 18% GST (CGST 9% + SGST 9%) and paid half immediately by bank transfer.'
    },
    {
      label: 'Depreciation (SLM)',
      category: 'Depreciation',
      text: 'A machine was purchased on 1 April 2024 for Rs. 2,40,000. Installation charges were Rs. 10,000. Estimated scrap value is Rs. 25,000 and useful life is 5 years. Calculate annual depreciation under Straight Line Method (SLM) and prepare Machinery Account for first 2 years.'
    },
    {
      label: 'Bank Reconciliation (BRS)',
      category: 'Bank Reconciliation Statement',
      text: 'Prepare Bank Reconciliation Statement as on 31 March 2026: Bank balance as per Cash Book Rs. 64,000. Cheques issued but not presented Rs. 14,500. Cheques deposited but not cleared Rs. 9,200. Bank charges debited by bank Rs. 450. Direct deposit by customer Rs. 6,000.'
    },
    {
      label: 'Partnership Goodwill',
      category: 'Partnership Accounting',
      text: 'A and B share profits in 3:2 ratio. They admit C for 1/5 share. C brings Rs. 1,00,000 as capital and Rs. 30,000 for goodwill in cash. Pass journal entries and compute the new profit sharing ratio.'
    },
    {
      label: 'Financial Ratios',
      category: 'Financial Ratios',
      text: 'From the following details compute Current Ratio, Quick Ratio, and Gross Profit Ratio: Current Assets Rs. 3,00,000; Inventory Rs. 80,000; Current Liabilities Rs. 1,20,000; Net Sales Rs. 8,00,000; Gross Profit Rs. 2,40,000.'
    },
    {
      label: 'Cost Accounting (BEP)',
      category: 'Cost Accounting',
      text: 'Selling price per unit is Rs. 80, variable cost per unit is Rs. 50, and fixed cost is Rs. 1,50,000. Calculate Contribution per unit, P/V Ratio, Break-Even Point in units and rupees, and profit if 7,000 units are sold.'
    }
  ];

  let currentLanguage = (i18n && i18n.getLanguage()) || 'en';
  let isSolving = false;
  let lastSolution = null;

  const form = document.getElementById('solverForm');
  const categorySelect = document.getElementById('solverCategorySelect');
  const questionInput = document.getElementById('solverQuestionInput');
  const clarificationWrap = document.getElementById('solverClarificationWrap');
  const clarificationInput = document.getElementById('solverClarificationInput');
  const submitBtn = document.getElementById('solverSubmitBtn');
  const clearBtn = document.getElementById('solverClearBtn');
  const resultArea = document.getElementById('solverResultArea');
  const samplesBar = document.getElementById('solverSamplesBar');
  const followupLink = document.getElementById('solverFollowupLink');
  const langButtons = document.querySelectorAll('[data-solver-lang]');

  function syncLangButtons() {
    langButtons.forEach((btn) => {
      const active = btn.getAttribute('data-solver-lang') === currentLanguage;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function setBusy(busy) {
    isSolving = busy;
    if (submitBtn) {
      submitBtn.disabled = busy;
      submitBtn.innerHTML = busy
        ? '<span class="btn-spinner" aria-hidden="true"></span><span>Solving...</span>'
        : '<span>Solve Step by Step</span>';
    }
  }

  function renderSamples() {
    if (!samplesBar) return;
    samplesBar.innerHTML = SAMPLE_PROBLEMS.map(
      (s, i) => `<button type="button" class="prompt-chip" data-sample-idx="${i}">${escapeHtml(s.label)}</button>`
    ).join('');

    samplesBar.querySelectorAll('[data-sample-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = SAMPLE_PROBLEMS[Number(btn.getAttribute('data-sample-idx'))];
        if (!item) return;
        if (categorySelect) categorySelect.value = item.category;
        if (questionInput) questionInput.value = item.text;
        if (clarificationWrap) clarificationWrap.classList.add('hidden');
        if (clarificationInput) clarificationInput.value = '';
      });
    });
  }

  async function runSolver() {
    if (isSolving) return;
    const question = questionInput ? questionInput.value.trim() : '';
    const category = categorySelect ? categorySelect.value : 'Auto-Detect';
    const clarificationReply =
      clarificationWrap && !clarificationWrap.classList.contains('hidden') && clarificationInput
        ? clarificationInput.value.trim()
        : '';

    if (!question || question.length < 4) {
      resultArea.innerHTML = renderer.renderAiErrorCard({
        code: 'EMPTY_PROBLEM',
        message: 'Please enter an accounting question or load one of the sample problems first.'
      });
      return;
    }

    setBusy(true);
    resultArea.innerHTML = renderer.renderLoadingBubble(
      currentLanguage === 'ta'
        ? 'கணக்கியல் தீர்வு மற்றும் அட்டவணைகள் தயாராகின்றன...'
        : 'Analyzing problem, checking accounting rules & verifying calculations...'
    );

    const res = await invokeAiEdgeFunction('ai-accounting-solver', {
      question,
      category,
      language: currentLanguage,
      clarificationReply: clarificationReply || undefined,
      source: 'solver',
      saveHistory: true
    });

    setBusy(false);

    if (!res.ok) {
      resultArea.innerHTML = renderer.renderAiErrorCard(res, 'retrySolverBtn');
      const retry = document.getElementById('retrySolverBtn');
      if (retry) retry.addEventListener('click', runSolver);
      return;
    }

    lastSolution = res.solution;

    if (res.solution && res.solution.needsClarification) {
      if (clarificationWrap) clarificationWrap.classList.remove('hidden');
      if (clarificationInput) clarificationInput.focus();
    } else if (clarificationWrap) {
      clarificationWrap.classList.add('hidden');
    }

    if (followupLink) {
      if (res.conversationId) {
        followupLink.href = `tutor.html?conversationId=${encodeURIComponent(res.conversationId)}`;
        followupLink.classList.remove('hidden');
      } else {
        followupLink.classList.add('hidden');
      }
    }

    resultArea.innerHTML = renderer.renderSolverSolutionHtml(
      res.solution,
      res.programmaticVerification,
      res.language || currentLanguage
    );

    const copyBtn = resultArea.querySelector('[data-copy-solver]');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        renderer.copyTextWithFeedback(renderer.solverOutputToPlainText(lastSolution), copyBtn);
      });
    }
  }

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentLanguage = btn.getAttribute('data-solver-lang') === 'ta' ? 'ta' : 'en';
      if (i18n) i18n.setLanguage(currentLanguage);
      syncLangButtons();
    });
  });

  window.addEventListener('accountify:language-changed', (e) => {
    const lang = e.detail && e.detail.language;
    if (lang === 'en' || lang === 'ta') {
      currentLanguage = lang;
      syncLangButtons();
    }
  });

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      runSolver();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (questionInput) questionInput.value = '';
      if (clarificationInput) clarificationInput.value = '';
      if (clarificationWrap) clarificationWrap.classList.add('hidden');
      if (followupLink) followupLink.classList.add('hidden');
      lastSolution = null;
      resultArea.innerHTML =
        '<div style="padding:28px 18px; border-radius:10px; background:var(--bg-muted-panel); border:1px solid var(--border-subtle); text-align:center;"><p class="text-secondary" style="font-size:14px;">Form cleared. Enter a new accounting problem to solve.</p></div>';
    });
  }

  function initSolverPage(authContext) {
    if (!authContext || !authContext.user) return;
    const title = i18n ? i18n.t('page.solver.title', 'Accounting Problem Solver') : 'Accounting Problem Solver';
    const sub = i18n
      ? i18n.t('page.solver.sub', 'Structured 8-step solutions & tables across 12 accounting domains')
      : 'Structured 8-step solutions & tables across 12 accounting domains';
    initAppShell('solver', title, sub);

    currentLanguage = (i18n && i18n.getLanguage()) || 'en';
    syncLangButtons();
    renderSamples();

    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('question');
    const catParam = params.get('category');
    if (qParam && questionInput) questionInput.value = qParam;
    if (catParam && categorySelect) {
      const hasOpt = Array.from(categorySelect.options).some((o) => o.value === catParam);
      if (hasOpt) categorySelect.value = catParam;
    }
  }

  if (window.AccountifyAuthContext) {
    initSolverPage(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => initSolverPage(e.detail), { once: true });
  }
})();
