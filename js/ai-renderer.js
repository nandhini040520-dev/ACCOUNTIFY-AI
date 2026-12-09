/**
 * Accountify AI — Shared Rich Accounting Output Renderers (Phase 3)
 * Renders structured accounting tables, formulas, 8-step solver cards,
 * Error Detective diagnostics, verification badges, loading states, and error cards.
 */

(function () {
  if (!window.AccountifyUI) return;
  const { escapeHtml, getIcon } = window.AccountifyUI;

  function isNumericCell(val) {
    const s = String(val ?? '').trim();
    if (!s || s === '—' || s === '-') return false;
    return /^(?:rs\.?|inr|₹|\()?\s*-?[\d,]+(?:\.\d+)?\)?$/i.test(s);
  }

  function renderAccountingTableHtml(table) {
    if (!table || !Array.isArray(table.headers) || !table.headers.length || !Array.isArray(table.rows) || !table.rows.length) {
      return '';
    }

    const ths = table.headers
      .map((h, idx) => {
        const lower = String(h || '').toLowerCase();
        const isNum = /\bdr\b|\bcr\b|amount|rs|₹|debit|credit|total|பற்று|வரவு|தொகை/.test(lower);
        return `<th class="${isNum && idx > 0 ? 'num' : ''}">${escapeHtml(h)}</th>`;
      })
      .join('');

    const trs = table.rows
      .map((row) => {
        const firstStr = String(row[0] ?? '').trim();
        const isTotal = /^(total|grand total|மொத்தம்)/i.test(firstStr);
        const cells = table.headers
          .map((_, colIdx) => {
            const cell = row[colIdx] ?? '';
            const cellStr = String(cell);
            const isIndented = colIdx === 0 && /^\s*to\s+/i.test(cellStr);
            const numClass = colIdx > 0 && isNumericCell(cellStr) ? 'num' : '';
            const cls = [numClass, isIndented ? 'indent' : ''].filter(Boolean).join(' ');
            const content = isTotal ? `<strong>${escapeHtml(cellStr)}</strong>` : escapeHtml(cellStr);
            return `<td class="${cls}">${content}</td>`;
          })
          .join('');
        return `<tr class="${isTotal ? 'ledger-total-row' : ''}">${cells}</tr>`;
      })
      .join('');

    return `
      <div class="ledger-table-wrap">
        ${table.caption ? `<div class="ledger-table-caption">${escapeHtml(table.caption)}</div>` : ''}
        <table class="ledger-table">
          <thead><tr>${ths}</tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </div>
    `;
  }

  function renderVerificationBadge(verification) {
    if (!verification || !verification.checked) return '';

    if (verification.passed) {
      const msg = (verification.checks && verification.checks[0]) || 'Programmatic accounting checks passed';
      return `
        <div class="ai-verify-banner verified" role="status">
          ${getIcon('check')}
          <span><strong>Verified:</strong> ${escapeHtml(msg)}</span>
        </div>
      `;
    }

    const warn = (verification.warnings && verification.warnings.join(' ')) || 'Please review calculations carefully.';
    return `
      <div class="ai-verify-banner warning" role="status">
        ${getIcon('alert-triangle')}
        <span><strong>Verification Notice:</strong> ${escapeHtml(warn)}</span>
      </div>
    `;
  }

  function renderAiErrorCard(err, retryButtonId = '') {
    const code = (err && err.code) || 'ERROR';
    const message = (err && err.message) || 'Something went wrong while contacting Accountify AI.';
    const isMissingKey = code === 'MISSING_GEMINI_API_KEY' || code === 'GEMINI_AUTH_ERROR';
    const isNotDeployed = code === 'EDGE_FUNCTION_NOT_DEPLOYED';
    const isAuth = code === 'UNAUTHORIZED' || code === 'SUPABASE_NOT_CONFIGURED';
    const isRate = code === 'RATE_LIMITED' || code === 'DAILY_QUOTA_EXCEEDED';

    let extraHint = '';
    if (isMissingKey) {
      extraHint = `
        <p class="ai-error-hint">
          Configure <code>GEMINI_API_KEY</code> using Supabase Edge Function Secrets:
          <code>supabase secrets set GEMINI_API_KEY="your-key"</code> and redeploy functions.
          See <a href="GEMINI_SETUP_README.md" target="_blank" rel="noopener" class="text-link">Gemini Setup Guide</a>.
        </p>
      `;
    } else if (isNotDeployed) {
      extraHint = `
        <p class="ai-error-hint">
          Deploy your Edge Functions (<code>ai-tutor</code>, <code>ai-accounting-solver</code>, <code>ai-question-scanner</code>, <code>ai-error-detective</code>) via Supabase CLI.
          See <a href="GEMINI_SETUP_README.md" target="_blank" rel="noopener" class="text-link">Deployment Instructions</a>.
        </p>
      `;
    } else if (isAuth) {
      extraHint = `<p class="ai-error-hint"><a href="login.html" class="text-link">Sign in with your student account →</a></p>`;
    } else if (isRate && err.retryAfterSeconds) {
      extraHint = `<p class="ai-error-hint">Retry available in ~${escapeHtml(err.retryAfterSeconds)} seconds.</p>`;
    }

    return `
      <div class="ai-error-card" role="alert">
        <div class="ai-error-head">
          <span class="badge badge-amber">${escapeHtml(code)}</span>
          ${retryButtonId ? `<button type="button" id="${escapeHtml(retryButtonId)}" class="btn btn-sm btn-secondary">${getIcon('refresh-cw')}<span>Retry</span></button>` : ''}
        </div>
        <p class="ai-error-msg">${escapeHtml(message)}</p>
        ${extraHint}
      </div>
    `;
  }

  function renderLoadingBubble(label = 'Accountify AI is analyzing...') {
    return `
      <div class="chat-row ai fade-in" data-loading-bubble="true">
        <div class="chat-avatar ai" aria-hidden="true">AI</div>
        <div class="chat-bubble ai-loading-bubble">
          <div class="ai-typing-indicator" aria-hidden="true">
            <span></span><span></span><span></span>
          </div>
          <span class="text-secondary" style="font-size:13px;">${escapeHtml(label)}</span>
        </div>
      </div>
    `;
  }

  function tutorOutputToPlainText(ans) {
    if (!ans) return '';
    const lines = [];
    if (ans.title) lines.push(ans.title);
    if (ans.summary) lines.push(ans.summary);
    if (ans.explanation) lines.push(ans.explanation);
    if (Array.isArray(ans.steps) && ans.steps.length) {
      lines.push('Steps:\n' + ans.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'));
    }
    if (Array.isArray(ans.formulasUsed) && ans.formulasUsed.length) {
      lines.push('Formulas:\n' + ans.formulasUsed.join('\n'));
    }
    if (ans.accountingTable && Array.isArray(ans.accountingTable.rows) && ans.accountingTable.rows.length) {
      const hdr = (ans.accountingTable.headers || []).join(' | ');
      const rws = ans.accountingTable.rows.map((r) => r.join(' | ')).join('\n');
      lines.push(`${hdr}\n${rws}`);
    }
    if (ans.practicalExample) lines.push(`Practical Example:\n${ans.practicalExample}`);
    return lines.join('\n\n');
  }

  function renderTutorStructuredHtml(ans, verification = null, language = 'en') {
    if (!ans) return '';
    const stepsHtml = Array.isArray(ans.steps) && ans.steps.length
      ? `<ol class="ai-steps-list">${ans.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>`
      : '';

    const formulasHtml = Array.isArray(ans.formulasUsed) && ans.formulasUsed.length
      ? `<div class="formula-box" style="margin:10px 0;"><strong>${language === 'ta' ? 'பயன்படுத்தப்பட்ட சூத்திரம்:' : 'Relevant Formula(s):'}</strong><br>${ans.formulasUsed.map((f) => escapeHtml(f)).join('<br>')}</div>`
      : '';

    const tableHtml = renderAccountingTableHtml(ans.accountingTable);

    const exampleHtml = ans.practicalExample
      ? `<div class="ai-example-callout"><strong>${language === 'ta' ? 'நடைமுறை உதாரணம் (Example):' : 'Practical Example:'}</strong> ${escapeHtml(ans.practicalExample)}</div>`
      : '';

    const clarifyHtml = Array.isArray(ans.clarifyingQuestions) && ans.clarifyingQuestions.length
      ? `
        <div class="ai-clarify-box">
          <strong>${language === 'ta' ? 'கூடுதல் விவரம் தேவை:' : 'Missing Details Needed:'}</strong>
          <ul>${ans.clarifyingQuestions.map((q) => `<li>• ${escapeHtml(q)}</li>`).join('')}</ul>
        </div>
      `
      : '';

    const followUpsHtml = Array.isArray(ans.followUpSuggestions) && ans.followUpSuggestions.length
      ? `
        <div class="ai-followup-chips">
          ${ans.followUpSuggestions.map((q) => `<button type="button" class="prompt-chip" data-followup-prompt="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('')}
        </div>
      `
      : '';

    return `
      ${ans.title ? `<h4>${escapeHtml(ans.title)}</h4>` : ''}
      ${ans.summary ? `<p><strong>${escapeHtml(ans.summary)}</strong></p>` : ''}
      ${ans.explanation ? `<p style="margin-top:6px;">${escapeHtml(ans.explanation)}</p>` : ''}
      ${formulasHtml}
      ${stepsHtml}
      ${tableHtml}
      ${renderVerificationBadge(verification)}
      ${exampleHtml}
      ${clarifyHtml}
      ${followUpsHtml}
    `;
  }

  function solverOutputToPlainText(sol) {
    if (!sol) return '';
    const sections = [
      `Topic: ${sol.detectedCategory || ''}`,
      `1. Question Analysis:\n${sol.questionAnalysis || ''}`,
      `2. Given Information:\n${(sol.givenInformation || []).map((g) => `- ${g}`).join('\n')}`,
      `3. Accounting Concept:\n${sol.accountingConcept || ''}`,
      `4. Relevant Formula:\n${sol.relevantFormula || ''}`,
      `5. Step-by-Step Calculation:\n${(sol.stepByStepCalculation || []).map((s, i) => `${i + 1}. ${s}`).join('\n')}`
    ];
    if (sol.properAccountingFormat && Array.isArray(sol.properAccountingFormat.rows)) {
      const hdr = (sol.properAccountingFormat.headers || []).join(' | ');
      const rws = sol.properAccountingFormat.rows.map((r) => r.join(' | ')).join('\n');
      sections.push(`6. Proper Accounting Format:\n${hdr}\n${rws}`);
    }
    sections.push(`7. Final Answer:\n${sol.finalAnswer || ''}`);
    sections.push(`8. Simple Explanation:\n${sol.simpleExplanation || ''}`);
    return sections.join('\n\n');
  }

  function renderSolverSolutionHtml(sol, verification = null, language = 'en') {
    if (!sol) return '';
    const isTa = language === 'ta';

    if (sol.needsClarification) {
      const qs = (sol.clarificationQuestions || []).map((q) => `<li>• ${escapeHtml(q)}</li>`).join('');
      return `
        <div class="ai-clarify-box" style="margin-bottom:16px;">
          <strong style="display:block; margin-bottom:6px;">
            ${isTa ? 'முழுமையான கணக்கீட்டிற்கு மேலும் விவரங்கள் தேவை (Missing Information)' : 'Additional Information Required Before Solving'}
          </strong>
          <p style="font-size:13.5px; margin-bottom:8px;">${escapeHtml(sol.questionAnalysis || '')}</p>
          <ul>${qs}</ul>
        </div>
        <div class="solver-sections-grid">
          <div class="solver-section-card">
            <div class="solver-section-label">${isTa ? 'கணக்கியல் கோட்பாடு (Accounting Concept)' : 'Accounting Concept'}</div>
            <p>${escapeHtml(sol.accountingConcept || '')}</p>
          </div>
          <div class="solver-section-card">
            <div class="solver-section-label">${isTa ? 'தொடர்புடைய சூத்திரம் (Relevant Formula)' : 'Relevant Formula'}</div>
            <div class="formula-box">${escapeHtml(sol.relevantFormula || '')}</div>
          </div>
        </div>
      `;
    }

    const givenHtml = (sol.givenInformation || []).length
      ? `<ul class="ai-bullet-list">${sol.givenInformation.map((g) => `<li>${escapeHtml(g)}</li>`).join('')}</ul>`
      : '<p class="text-muted">—</p>';

    const stepsHtml = (sol.stepByStepCalculation || []).length
      ? `<ol class="ai-steps-list">${sol.stepByStepCalculation.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>`
      : '<p class="text-muted">—</p>';

    const tableHtml = renderAccountingTableHtml(sol.properAccountingFormat);

    return `
      <div class="solver-result-head">
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
          <span class="badge badge-blue">${escapeHtml(sol.detectedCategory || 'Accounting Solution')}</span>
          <span class="badge badge-green">${isTa ? 'தமிழ் + ஆங்கில விதிமுறைகள்' : '8-Step Academic Solution'}</span>
        </div>
        <button type="button" class="btn btn-sm btn-secondary" data-copy-solver="true">
          ${getIcon('copy')}
          <span>Copy Solution</span>
        </button>
      </div>

      ${renderVerificationBadge(verification)}

      <div class="solver-sections-grid">
        <div class="solver-section-card">
          <div class="solver-section-label">1. ${isTa ? 'கேள்வி பகுப்பாய்வு (Question Analysis)' : 'Question Analysis'}</div>
          <p>${escapeHtml(sol.questionAnalysis)}</p>
        </div>

        <div class="solver-section-card">
          <div class="solver-section-label">2. ${isTa ? 'கொடுக்கப்பட்ட விவரங்கள் (Given Information)' : 'Given Information'}</div>
          ${givenHtml}
        </div>

        <div class="solver-section-card">
          <div class="solver-section-label">3. ${isTa ? 'கணக்கியல் கோட்பாடு (Accounting Concept)' : 'Accounting Concept'}</div>
          <p>${escapeHtml(sol.accountingConcept)}</p>
        </div>

        <div class="solver-section-card">
          <div class="solver-section-label">4. ${isTa ? 'தொடர்புடைய சூத்திரம் (Relevant Formula)' : 'Relevant Formula'}</div>
          <div class="formula-box">${escapeHtml(sol.relevantFormula)}</div>
        </div>
      </div>

      <div class="solver-section-card" style="margin-top:14px;">
        <div class="solver-section-label">5. ${isTa ? 'படிப்படியான கணக்கீடு (Step-by-Step Calculation)' : 'Step-by-Step Calculation'}</div>
        ${stepsHtml}
      </div>

      ${tableHtml ? `
        <div class="solver-section-card" style="margin-top:14px;">
          <div class="solver-section-label">6. ${isTa ? 'முறையான கணக்கியல் வடிவம் (Proper Accounting Format)' : 'Proper Accounting Format'}</div>
          ${tableHtml}
        </div>
      ` : ''}

      <div class="solver-final-banner" style="margin-top:14px;">
        <div class="solver-section-label">7. ${isTa ? 'இறுதி விடை (Final Answer)' : 'Final Answer'}</div>
        <p class="solver-final-answer">${escapeHtml(sol.finalAnswer)}</p>
      </div>

      <div class="solver-section-card" style="margin-top:14px;">
        <div class="solver-section-label">8. ${isTa ? 'எளிய விளக்கம் (Simple Explanation)' : 'Simple Explanation'}</div>
        <p>${escapeHtml(sol.simpleExplanation)}</p>
      </div>
    `;
  }

  function renderErrorDetectiveHtml(report, verification = null, language = 'en') {
    if (!report) return '';
    const isTa = language === 'ta';

    const verdictMeta = {
      correct: { label: isTa ? 'சரியான விடை (Correct)' : 'Correct Answer', cls: 'badge-green', banner: 'success' },
      alternative_valid_treatment: {
        label: isTa ? 'மாற்று சரியான முறை (Valid Alternative)' : 'Alternative Valid Treatment',
        cls: 'badge-blue',
        banner: 'info'
      },
      partially_correct: {
        label: isTa ? 'பகுதியளவு சரி (Partially Correct)' : 'Partially Correct',
        cls: 'badge-amber',
        banner: 'info'
      },
      incorrect: { label: isTa ? 'தவறுகள் கண்டறியப்பட்டன (Needs Correction)' : 'Errors Detected', cls: 'badge-amber', banner: 'error' },
      insufficient_info: {
        label: isTa ? 'மேலும் விவரம் தேவை' : 'Insufficient Question Info',
        cls: 'badge-blue',
        banner: 'info'
      }
    };
    const meta = verdictMeta[report.verdict] || verdictMeta.partially_correct;

    const errorsHtml = Array.isArray(report.identifiedErrors) && report.identifiedErrors.length
      ? report.identifiedErrors.map((err) => `
          <div class="detective-error-item">
            <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
              <strong>${escapeHtml(err.area)}</strong>
              <span class="badge badge-amber">${escapeHtml(String(err.errorType || '').replace(/_/g, ' '))}</span>
            </div>
            <p class="text-muted" style="font-size:13px; margin-bottom:6px;"><strong>Your entry:</strong> ${escapeHtml(err.studentInput)}</p>
            <p style="font-size:13.5px; margin-bottom:6px;"><strong>Why it's wrong:</strong> ${escapeHtml(err.explanation)}</p>
            <p style="font-size:13.5px; color:var(--success);"><strong>Correction:</strong> ${escapeHtml(err.correction)}</p>
          </div>
        `).join('')
      : `<div class="form-feedback visible success" style="margin:0;">${isTa ? 'கணக்கீடுகளில் தவறுகள் எதுவும் இல்லை.' : 'No accounting or arithmetic errors found in your submitted answer.'}</div>`;

    const altHtml = Array.isArray(report.alternativeValidTreatments) && report.alternativeValidTreatments.length
      ? `
        <div class="solver-section-card" style="margin-top:14px; border-color:var(--border-accent);">
          <div class="solver-section-label">${isTa ? 'ஏற்கத்தக்க மாற்று கணக்கியல் முறைகள் (Alternative Valid Treatments)' : 'Alternative Valid Accounting Treatments'}</div>
          <ul class="ai-bullet-list">${report.alternativeValidTreatments.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
        </div>
      `
      : '';

    const calcHtml = Array.isArray(report.correctedCalculations) && report.correctedCalculations.length
      ? `<ol class="ai-steps-list">${report.correctedCalculations.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ol>`
      : '<p class="text-muted">—</p>';

    const tableHtml = renderAccountingTableHtml(report.correctedTable);

    const suggestionsHtml = Array.isArray(report.learningSuggestions) && report.learningSuggestions.length
      ? `<ul class="ai-bullet-list">${report.learningSuggestions.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>`
      : '';

    return `
      <div class="solver-result-head">
        <span class="badge ${meta.cls}">${escapeHtml(meta.label)}</span>
        <button type="button" class="btn btn-sm btn-secondary" data-copy-detective="true">
          ${getIcon('copy')}
          <span>Copy Diagnostic Report</span>
        </button>
      </div>

      <div class="form-feedback visible ${meta.banner}" style="margin-bottom:14px;">
        <strong>${escapeHtml(report.verdictSummary)}</strong>
      </div>

      ${renderVerificationBadge(verification)}

      <div class="solver-section-card" style="margin-top:14px;">
        <div class="solver-section-label">${isTa ? 'பற்று & வரவு சரிபார்ப்பு (Debit & Credit Check)' : 'Debit & Credit Treatment Check'}</div>
        <p>${escapeHtml(report.debitCreditCheck)}</p>
      </div>

      <div class="solver-section-card" style="margin-top:14px;">
        <div class="solver-section-label">${isTa ? 'கண்டறியப்பட்ட தவறுகள் & திருத்தங்கள் (Identified Errors)' : 'Identified Errors & Explanations'}</div>
        <div style="display:flex; flex-direction:column; gap:10px;">${errorsHtml}</div>
      </div>

      ${altHtml}

      <div class="solver-section-card" style="margin-top:14px;">
        <div class="solver-section-label">${isTa ? 'திருத்தப்பட்ட கணக்கீடுகள் (Corrected Calculations)' : 'Corrected Calculations'}</div>
        ${calcHtml}
        ${tableHtml}
      </div>

      <div class="solver-final-banner" style="margin-top:14px;">
        <div class="solver-section-label">${isTa ? 'சரியான இறுதி விடை (Correct Final Answer)' : 'Correct Final Answer'}</div>
        <p class="solver-final-answer">${escapeHtml(report.correctAnswer)}</p>
      </div>

      ${suggestionsHtml ? `
        <div class="solver-section-card" style="margin-top:14px;">
          <div class="solver-section-label">${isTa ? 'கற்றல் பரிந்துரைகள் (Learning Suggestions)' : 'Learning Suggestions'}</div>
          ${suggestionsHtml}
        </div>
      ` : ''}
    `;
  }

  function detectiveReportToPlainText(report) {
    if (!report) return '';
    const parts = [
      `Verdict: ${report.verdict}\n${report.verdictSummary}`,
      `Debit/Credit Check:\n${report.debitCreditCheck}`
    ];
    if (Array.isArray(report.identifiedErrors) && report.identifiedErrors.length) {
      parts.push(
        'Errors:\n' +
          report.identifiedErrors
            .map((e, i) => `${i + 1}. [${e.area}] ${e.explanation} -> Fix: ${e.correction}`)
            .join('\n')
      );
    }
    if (Array.isArray(report.correctedCalculations) && report.correctedCalculations.length) {
      parts.push('Corrected Calculations:\n' + report.correctedCalculations.map((c, i) => `${i + 1}. ${c}`).join('\n'));
    }
    parts.push(`Correct Answer:\n${report.correctAnswer}`);
    if (Array.isArray(report.learningSuggestions) && report.learningSuggestions.length) {
      parts.push('Learning Suggestions:\n' + report.learningSuggestions.map((s) => `- ${s}`).join('\n'));
    }
    return parts.join('\n\n');
  }

  async function copyTextWithFeedback(text, btnEl) {
    const clean = String(text || '').trim();
    if (!clean) return;
    try {
      await navigator.clipboard.writeText(clean);
      if (btnEl) {
        const prevHtml = btnEl.innerHTML;
        btnEl.innerHTML = `${getIcon('check')}<span>Copied</span>`;
        setTimeout(() => {
          btnEl.innerHTML = prevHtml;
        }, 1600);
      }
    } catch (_) {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = clean;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(ta);
      }
    }
  }

  window.AccountifyAiRenderer = {
    renderAccountingTableHtml,
    renderVerificationBadge,
    renderAiErrorCard,
    renderLoadingBubble,
    renderTutorStructuredHtml,
    tutorOutputToPlainText,
    renderSolverSolutionHtml,
    solverOutputToPlainText,
    renderErrorDetectiveHtml,
    detectiveReportToPlainText,
    copyTextWithFeedback
  };
})();
