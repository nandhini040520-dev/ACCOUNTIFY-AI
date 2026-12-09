/**
 * Accountify AI — AI Error Detective Controller (Phase 3)
 * Calls `ai-error-detective` Edge Function to check calculations, Dr/Cr treatment,
 * journal entries, and arithmetic errors while recognizing valid & alternative solutions.
 */

import { invokeAiEdgeFunction } from './ai-service.js';

(function () {
  if (!window.AccountifyUI || !window.AccountifyAiRenderer) return;

  const { escapeHtml, initAppShell } = window.AccountifyUI;
  const renderer = window.AccountifyAiRenderer;
  const i18n = window.AccountifyI18n;

  const SAMPLE_SCENARIOS = [
    {
      label: 'Spot Dr/Cr & Discount Mistake',
      topic: 'Journal Entries',
      question: 'Purchased goods from Arun for Rs. 40,000 at 10% trade discount and paid immediately with 2% cash discount.',
      studentAnswer: 'Cash A/c Dr. 36,000\nTo Purchases A/c 35,280\nTo Discount Allowed A/c 720'
    },
    {
      label: 'Arithmetic Error in Depreciation',
      topic: 'Depreciation',
      question: 'Asset cost Rs. 1,50,000, residual value Rs. 15,000, useful life 5 years. Compute annual depreciation under SLM.',
      studentAnswer: 'Annual Depreciation = (1,50,000 - 15,000) / 5 = 1,45,000 / 5 = Rs. 29,000 per year.'
    },
    {
      label: 'Correct Answer (No Errors)',
      topic: 'GST Calculations',
      question: 'A trader buys goods for Rs. 1,00,000 + 18% GST and sells them for Rs. 1,40,000 + 18% GST. Compute Net GST payable.',
      studentAnswer: 'Input Tax Credit = 18% of 1,00,000 = Rs. 18,000.\nOutput GST = 18% of 1,40,000 = Rs. 25,200.\nNet GST Payable = 25,200 - 18,000 = Rs. 7,200.'
    },
    {
      label: 'Alternative Valid Treatment',
      topic: 'Journal Entries',
      question: 'Sold goods to Meena for Rs. 20,000 and received Rs. 10,000 cash immediately while balance is on credit.',
      studentAnswer: 'Entry 1: Meena A/c Dr. 20,000 / To Sales A/c 20,000\nEntry 2: Cash A/c Dr. 10,000 / To Meena A/c 10,000'
    }
  ];

  let currentLanguage = (i18n && i18n.getLanguage()) || 'en';
  let isChecking = false;
  let lastReport = null;

  const form = document.getElementById('detectiveForm');
  const topicSelect = document.getElementById('detectiveTopicSelect');
  const questionInput = document.getElementById('detectiveQuestionInput');
  const studentAnswerInput = document.getElementById('detectiveStudentAnswerInput');
  const submitBtn = document.getElementById('detectiveSubmitBtn');
  const resetBtn = document.getElementById('detectiveResetBtn');
  const resultArea = document.getElementById('detectiveResultArea');
  const samplesBar = document.getElementById('detectiveSamplesBar');
  const langButtons = document.querySelectorAll('[data-detective-lang]');

  function syncLangButtons() {
    langButtons.forEach((b) => {
      const active = b.getAttribute('data-detective-lang') === currentLanguage;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }

  function setBusy(busy) {
    isChecking = busy;
    if (submitBtn) {
      submitBtn.disabled = busy;
      submitBtn.innerHTML = busy
        ? '<span class="btn-spinner" aria-hidden="true"></span><span>Checking Answer...</span>'
        : '<span>Inspect My Answer</span>';
    }
  }

  function renderSamples() {
    if (!samplesBar) return;
    samplesBar.innerHTML = SAMPLE_SCENARIOS.map(
      (s, i) => `<button type="button" class="prompt-chip" data-detective-sample="${i}">${escapeHtml(s.label)}</button>`
    ).join('');

    samplesBar.querySelectorAll('[data-detective-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = SAMPLE_SCENARIOS[Number(btn.getAttribute('data-detective-sample'))];
        if (!sc) return;
        if (topicSelect) topicSelect.value = sc.topic;
        if (questionInput) questionInput.value = sc.question;
        if (studentAnswerInput) studentAnswerInput.value = sc.studentAnswer;
      });
    });
  }

  async function runErrorDetective() {
    if (isChecking) return;
    const question = questionInput ? questionInput.value.trim() : '';
    const studentAnswer = studentAnswerInput ? studentAnswerInput.value.trim() : '';
    const topic = topicSelect ? topicSelect.value : 'Auto-Detect';

    if (!question || question.length < 4 || !studentAnswer) {
      resultArea.innerHTML = renderer.renderAiErrorCard({
        code: 'MISSING_FIELDS',
        message: 'Please enter both the original question and your submitted answer.'
      });
      return;
    }

    setBusy(true);
    resultArea.innerHTML = renderer.renderLoadingBubble(
      currentLanguage === 'ta'
        ? 'உங்கள் பற்று/வரவு பதிவுகள் மற்றும் கணக்கீடுகள் சரிபார்க்கப்படுகின்றன...'
        : 'Auditing calculations, Debit/Credit treatment & alternative valid methods...'
    );

    const res = await invokeAiEdgeFunction('ai-error-detective', {
      question,
      studentAnswer,
      topic,
      language: currentLanguage,
      saveHistory: true
    });

    setBusy(false);

    if (!res.ok) {
      resultArea.innerHTML = renderer.renderAiErrorCard(res, 'retryDetectiveBtn');
      const retry = document.getElementById('retryDetectiveBtn');
      if (retry) retry.addEventListener('click', runErrorDetective);
      return;
    }

    lastReport = res.report;
    resultArea.innerHTML = renderer.renderErrorDetectiveHtml(
      res.report,
      res.programmaticVerification,
      res.language || currentLanguage
    );

    const copyBtn = resultArea.querySelector('[data-copy-detective]');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        renderer.copyTextWithFeedback(renderer.detectiveReportToPlainText(lastReport), copyBtn);
      });
    }
  }

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentLanguage = btn.getAttribute('data-detective-lang') === 'ta' ? 'ta' : 'en';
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
      runErrorDetective();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (questionInput) questionInput.value = '';
      if (studentAnswerInput) studentAnswerInput.value = '';
      lastReport = null;
      resultArea.innerHTML =
        '<div style="padding:30px 18px; border-radius:10px; background:var(--bg-muted-panel); border:1px solid var(--border-subtle); text-align:center;"><p class="text-secondary" style="font-size:14px;">Cleared. Enter a question and student solution to inspect.</p></div>';
    });
  }

  function initDetectivePage(authContext) {
    if (!authContext || !authContext.user) return;
    const title = i18n ? i18n.t('page.detective.title', 'AI Error Detective') : 'AI Error Detective';
    const sub = i18n
      ? i18n.t('page.detective.sub', 'Check calculations, Debit/Credit treatment, and journal entries')
      : 'Check calculations, Debit/Credit treatment, and journal entries';
    initAppShell('error-detective', title, sub);

    currentLanguage = (i18n && i18n.getLanguage()) || 'en';
    syncLangButtons();
    renderSamples();
  }

  if (window.AccountifyAuthContext) {
    initDetectivePage(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => initDetectivePage(e.detail), { once: true });
  }
})();
