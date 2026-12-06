/**
 * Accountify AI — Live Gemini AI Accountancy Tutor Controller (Phase 3)
 * Integrates:
 * - Real Gemini AI answering via `ai-tutor` Supabase Edge Function
 * - Persistent conversation history & multi-turn follow-up memory in Supabase (`ai_conversations` / `ai_messages`)
 * - Bilingual English / தமிழ் (Tamil) explanations synced with AccountifyI18n
 * - Copy response, New Chat, Clear Chat, Delete Conversation, Loading States & Real Error Cards
 */

import {
  invokeAiEdgeFunction,
  fetchAiConversations,
  fetchConversationMessages,
  clearConversationMessages,
  deleteAiConversation,
  fetchTodayAiUsageCount
} from './ai-service.js';

(function () {
  if (!window.AccountifyUI || !window.AccountifyAiRenderer) return;

  const { getIcon, escapeHtml, initAppShell } = window.AccountifyUI;
  const renderer = window.AccountifyAiRenderer;
  const data = window.AccountifyData || { tutorExamples: [], subjects: [] };
  const i18n = window.AccountifyI18n;

  let currentLanguage = (i18n && i18n.getLanguage()) || 'en';
  let conversations = [];
  let activeConversationId = null;
  let activeMessages = []; // Local cache for currently selected DB conversation
  let isSending = false;
  let lastError = null;
  let lastAttemptQuestion = '';

  const historyListEl = document.getElementById('tutorHistoryList');
  const usageBadgeEl = document.getElementById('tutorUsageBadge');
  const newChatBtn = document.getElementById('newChatBtn');
  const clearChatBtn = document.getElementById('clearChatBtn');
  const messagesEl = document.getElementById('tutorMessages');
  const exampleChipsEl = document.getElementById('examplePromptsBar');
  const composerForm = document.getElementById('tutorComposerForm');
  const questionInput = document.getElementById('tutorQuestionInput');
  const sendBtn = document.getElementById('tutorSendBtn');
  const subjectSelect = document.getElementById('tutorSubjectSelect');
  const langButtons = document.querySelectorAll('[data-lang]');

  function formatRelativeTime(iso) {
    if (!iso) return 'Just now';
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return 'Recently';
    return dt.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function syncTutorLangButtons() {
    langButtons.forEach((b) => {
      const isCurrent = (b.getAttribute('data-lang') || 'en') === currentLanguage;
      b.classList.toggle('active', isCurrent);
      b.setAttribute('aria-pressed', String(isCurrent));
    });
  }

  function updateComposerBusyState(busy) {
    isSending = busy;
    if (sendBtn) {
      sendBtn.disabled = busy;
      sendBtn.innerHTML = busy
        ? '<span class="btn-spinner" aria-hidden="true"></span><span>Thinking...</span>'
        : `<span>Send</span>${getIcon('send')}`;
    }
    if (questionInput) {
      questionInput.disabled = busy;
    }
  }

  async function refreshUsageBadge() {
    if (!usageBadgeEl) return;
    const res = await fetchTodayAiUsageCount();
    if (res.ok) {
      usageBadgeEl.textContent = `${res.count} AI queries (24h)`;
    }
  }

  function renderHistory() {
    if (!historyListEl) return;

    if (!conversations.length) {
      historyListEl.innerHTML = `
        <div style="padding:18px 12px; text-align:center;">
          <p class="text-muted" style="font-size:12.5px;">No saved AI conversations yet. Ask a question to start your study history.</p>
        </div>
      `;
      return;
    }

    historyListEl.innerHTML = conversations
      .map((conv) => {
        const isActive = conv.id === activeConversationId;
        const langTag = conv.language === 'ta' ? 'தமிழ்' : 'EN';
        return `
          <div class="history-item-row">
            <button type="button" class="history-item ${isActive ? 'active' : ''}" data-conv-id="${escapeHtml(conv.id)}">
              <span class="history-item-title">${escapeHtml(conv.title || 'Study Session')}</span>
              <span class="history-item-meta">${escapeHtml(conv.subject || 'Accountancy')} • ${langTag} • ${escapeHtml(formatRelativeTime(conv.updated_at))}</span>
            </button>
            <button type="button" class="history-delete-btn" data-delete-conv="${escapeHtml(conv.id)}" title="Delete conversation" aria-label="Delete conversation">
              ${getIcon('trash')}
            </button>
          </div>
        `;
      })
      .join('');

    historyListEl.querySelectorAll('[data-conv-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const convId = btn.getAttribute('data-conv-id');
        if (!convId || isSending) return;
        await selectConversation(convId);
      });
    });

    historyListEl.querySelectorAll('[data-delete-conv]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (isSending) return;
        const convId = btn.getAttribute('data-delete-conv');
        if (!convId) return;
        const res = await deleteAiConversation(convId);
        if (res.ok) {
          conversations = conversations.filter((c) => c.id !== convId);
          if (activeConversationId === convId) {
            activeConversationId = conversations[0] ? conversations[0].id : null;
            if (activeConversationId) {
              await selectConversation(activeConversationId);
            } else {
              activeMessages = [];
              renderHistory();
              renderMessages();
            }
          } else {
            renderHistory();
          }
        }
      });
    });
  }

  function renderWelcomeMessage() {
    const isTa = currentLanguage === 'ta';
    const welcomeTitle = isTa
      ? 'வணக்கம்! உங்கள் AI கணக்கியல் பேராசிரியர் தயாராக உள்ளார்'
      : 'Welcome to Accountify AI Tutor (College Accountancy Professor)';
    const welcomeBody = isTa
      ? 'குறிப்பேடு (Journal Entry), பேரேடு (Ledger), தேய்மானம் (Depreciation), விகிதப் பகுப்பாய்வு (Ratio Analysis), அல்லது GST பற்றி எதுவும் கேளுங்கள். தொடர் கேள்விகளையும் (Follow-up) கேட்கலாம்.'
      : 'Ask any Accountancy question in Financial, Corporate, Cost, Management, Partnership, GST, or Auditing. I explain concepts step by step, format accounting tables, and answer follow-up questions.';

    return `
      <div class="chat-row ai fade-in">
        <div class="chat-avatar ai" aria-hidden="true">AI</div>
        <div class="chat-bubble">
          <div class="chat-bubble-header">
            <span class="badge badge-blue" style="font-size:11px;">${isTa ? 'தமிழ் + English' : 'Academic English'}</span>
            <span style="font-size:11px; color:var(--text-muted);">Gemini AI Professor</span>
          </div>
          <h4>${escapeHtml(welcomeTitle)}</h4>
          <p>${escapeHtml(welcomeBody)}</p>
        </div>
      </div>
    `;
  }

  function renderMessages() {
    if (!messagesEl) return;

    if (!activeMessages.length && !isSending && !lastError) {
      messagesEl.innerHTML = renderWelcomeMessage();
      return;
    }

    const htmlParts = activeMessages.map((msg, idx) => {
      if (msg.role === 'user') {
        return `
          <div class="chat-row user fade-in">
            <div class="chat-avatar user" aria-hidden="true">You</div>
            <div class="chat-bubble">
              <p style="white-space:pre-wrap;">${escapeHtml(msg.question || '')}</p>
            </div>
          </div>
        `;
      }

      const structured = msg.metadata && msg.metadata.structured;
      const verification = msg.metadata && msg.metadata.programmaticVerification;
      const msgLang = msg.language || currentLanguage;
      const bodyHtml = structured
        ? renderer.renderTutorStructuredHtml(structured, verification, msgLang)
        : `<p style="white-space:pre-wrap;">${escapeHtml(msg.response || '')}</p>`;

      return `
        <div class="chat-row ai fade-in">
          <div class="chat-avatar ai" aria-hidden="true">AI</div>
          <div class="chat-bubble">
            <div class="chat-bubble-header">
              <span class="badge badge-blue" style="font-size:11px;">
                ${msgLang === 'ta' ? 'தமிழ் விளக்கம்' : 'English Explanation'}
              </span>
              <div class="chat-bubble-actions">
                <button type="button" class="ai-copy-btn" data-copy-msg="${idx}" aria-label="Copy AI response">
                  ${getIcon('copy')}
                  <span>Copy</span>
                </button>
              </div>
            </div>
            ${bodyHtml}
          </div>
        </div>
      `;
    });

    if (isSending) {
      const waitLabel = currentLanguage === 'ta'
        ? 'கணக்கியல் பேராசிரியர் பதிலைத் தயாரிக்கிறார்...'
        : 'Accountancy Professor is solving & checking your question...';
      htmlParts.push(renderer.renderLoadingBubble(waitLabel));
    }

    if (lastError) {
      htmlParts.push(`
        <div class="chat-row ai fade-in">
          <div class="chat-avatar ai" aria-hidden="true">!</div>
          <div style="flex:1; max-width:680px;">
            ${renderer.renderAiErrorCard(lastError, lastAttemptQuestion ? 'retryTutorBtn' : '')}
          </div>
        </div>
      `);
    }

    messagesEl.innerHTML = htmlParts.join('');
    messagesEl.scrollTop = messagesEl.scrollHeight;

    // Bind Copy buttons
    messagesEl.querySelectorAll('[data-copy-msg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-copy-msg'));
        const msg = activeMessages[idx];
        if (!msg) return;
        const plain =
          msg.metadata && msg.metadata.structured
            ? renderer.tutorOutputToPlainText(msg.metadata.structured)
            : msg.response || '';
        renderer.copyTextWithFeedback(plain, btn);
      });
    });

    // Bind Follow-up chips
    messagesEl.querySelectorAll('[data-followup-prompt]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const followUpText = chip.getAttribute('data-followup-prompt') || '';
        if (followUpText && !isSending) {
          sendQuestion(followUpText);
        }
      });
    });

    // Bind Retry button
    const retryBtn = document.getElementById('retryTutorBtn');
    if (retryBtn && lastAttemptQuestion) {
      retryBtn.addEventListener('click', () => {
        if (!isSending) {
          sendQuestion(lastAttemptQuestion, true);
        }
      });
    }
  }

  function renderExampleChips() {
    if (!exampleChipsEl || !Array.isArray(data.tutorExamples)) return;
    const chipsHtml = data.tutorExamples
      .map(
        (ex) => `
          <button type="button" class="prompt-chip" data-example-id="${escapeHtml(ex.id)}">
            ${escapeHtml(ex.label)}
          </button>
        `
      )
      .join('');

    exampleChipsEl.innerHTML = `
      <span style="font-size:11.5px; font-weight:600; color:var(--text-muted); margin-right:4px;">Try Prompt:</span>
      ${chipsHtml}
    `;

    exampleChipsEl.querySelectorAll('[data-example-id]').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (isSending) return;
        const exId = chip.getAttribute('data-example-id');
        const ex = data.tutorExamples.find((item) => item.id === exId);
        if (!ex) return;
        if (subjectSelect && ex.subject) {
          subjectSelect.value = ex.subject;
        }
        sendQuestion(ex.prompt);
      });
    });
  }

  async function selectConversation(conversationId) {
    activeConversationId = conversationId;
    lastError = null;
    const conv = conversations.find((c) => c.id === conversationId);
    if (conv && subjectSelect && conv.subject) {
      const hasOption = Array.from(subjectSelect.options).some((opt) => opt.value === conv.subject);
      if (hasOption) subjectSelect.value = conv.subject;
    }
    renderHistory();

    const msgRes = await fetchConversationMessages(conversationId);
    activeMessages = msgRes.ok ? msgRes.items : [];
    if (!msgRes.ok && msgRes.error) {
      lastError = { code: 'HISTORY_LOAD_FAILED', message: msgRes.error };
    }
    renderMessages();
  }

  async function sendQuestion(rawText, isRetry = false) {
    const cleanText = String(rawText || '').trim();
    if (!cleanText || isSending) return;

    lastError = null;
    lastAttemptQuestion = cleanText;

    const selectedSubject = subjectSelect ? subjectSelect.value : 'General Accountancy';

    if (!isRetry) {
      activeMessages.push({
        role: 'user',
        question: cleanText,
        response: '',
        language: currentLanguage
      });
      if (questionInput) {
        questionInput.value = '';
        questionInput.style.height = 'auto';
      }
    }

    updateComposerBusyState(true);
    renderMessages();

    const res = await invokeAiEdgeFunction('ai-tutor', {
      question: cleanText,
      language: currentLanguage,
      subject: selectedSubject,
      conversationId: activeConversationId || undefined,
      saveHistory: true
    });

    updateComposerBusyState(false);

    if (!res.ok) {
      lastError = res;
      renderMessages();
      return;
    }

    lastAttemptQuestion = '';
    if (res.conversationId) {
      activeConversationId = res.conversationId;
    }

    activeMessages.push({
      role: 'assistant',
      question: cleanText,
      response: renderer.tutorOutputToPlainText(res.answer),
      language: res.language || currentLanguage,
      metadata: {
        structured: res.answer,
        programmaticVerification: res.programmaticVerification,
        model: res.model
      }
    });

    // Reload conversation list from Supabase so sidebar reflects server timestamps/titles
    const convListRes = await fetchAiConversations('tutor');
    if (convListRes.ok) {
      conversations = convListRes.items;
    }
    refreshUsageBadge();
    renderHistory();
    renderMessages();
  }

  // Language Switcher
  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.getAttribute('data-lang') === 'ta' ? 'ta' : 'en';
      currentLanguage = nextLang;
      if (i18n) {
        i18n.setLanguage(nextLang);
      }
      syncTutorLangButtons();
      renderMessages();
    });
  });

  window.addEventListener('accountify:language-changed', (e) => {
    const lang = e.detail && e.detail.language;
    if (lang === 'en' || lang === 'ta') {
      currentLanguage = lang;
      syncTutorLangButtons();
      renderMessages();
    }
  });

  if (newChatBtn) {
    newChatBtn.addEventListener('click', () => {
      if (isSending) return;
      activeConversationId = null;
      activeMessages = [];
      lastError = null;
      lastAttemptQuestion = '';
      renderHistory();
      renderMessages();
      if (questionInput) questionInput.focus();
    });
  }

  if (clearChatBtn) {
    clearChatBtn.addEventListener('click', async () => {
      if (isSending) return;
      if (activeConversationId) {
        await clearConversationMessages(activeConversationId);
      }
      activeMessages = [];
      lastError = null;
      lastAttemptQuestion = '';
      renderMessages();
    });
  }

  if (composerForm) {
    composerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      sendQuestion(questionInput ? questionInput.value : '');
    });
  }

  if (questionInput) {
    questionInput.addEventListener('input', () => {
      questionInput.style.height = 'auto';
      questionInput.style.height = `${Math.min(questionInput.scrollHeight, 140)}px`;
    });

    questionInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendQuestion(questionInput.value);
      }
    });
  }

  async function initTutorPage(authContext) {
    if (!authContext || !authContext.user) return;

    const title = i18n ? i18n.t('page.tutor.title', 'AI Accountancy Tutor') : 'AI Accountancy Tutor';
    const sub = i18n
      ? i18n.t('page.tutor.sub', 'Bilingual college accountancy professor powered by Gemini AI')
      : 'Bilingual college accountancy professor powered by Gemini AI';
    initAppShell('tutor', title, sub);

    currentLanguage = (i18n && i18n.getLanguage()) || 'en';
    syncTutorLangButtons();
    renderExampleChips();

    const params = new URLSearchParams(window.location.search);
    const subjectParam = params.get('subject');
    const promptParam = params.get('prompt');
    const convParam = params.get('conversationId');

    if (subjectParam && data.subjects && subjectSelect) {
      const matched = data.subjects.find((s) => s.id === subjectParam || s.name === subjectParam);
      if (matched) subjectSelect.value = matched.name;
    }

    const listRes = await fetchAiConversations();
    conversations = listRes.ok ? listRes.items : [];
    refreshUsageBadge();

    if (convParam && conversations.some((c) => c.id === convParam)) {
      await selectConversation(convParam);
    } else if (!promptParam && conversations.length) {
      await selectConversation(conversations[0].id);
    } else {
      renderHistory();
      renderMessages();
    }

    if (promptParam && questionInput) {
      questionInput.value = promptParam;
      questionInput.focus();
    }
  }

  if (window.AccountifyAuthContext) {
    initTutorPage(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => initTutorPage(e.detail), { once: true });
  }
})();
