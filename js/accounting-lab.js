/**
 * Accountify AI — Practical Accounting Lab Controller
 * Interactive UI for all 10 Practical Accounting Modules (A through J)
 * powered by AccountifyEngine + persistent Supabase `accounting_lab_runs` storage.
 */

import {
  fetchAccountingLabRuns,
  saveAccountingLabRun,
  deleteAccountingLabRun,
  subscribeToRealtimeChanges
} from './content-service.js';

(function () {
  if (!window.AccountifyUI || !window.AccountifyEngine) return;

  const ui = window.AccountifyUI;
  const engine = window.AccountifyEngine;
  const i18n = window.AccountifyI18n;

  const TOOLS = [
    { key: 'journal', i18n: 'lab.journal', label: 'A. Journal Entry' },
    { key: 'ledger', i18n: 'lab.ledger', label: 'B. Ledger' },
    { key: 'trial_balance', i18n: 'lab.trial_balance', label: 'C. Trial Balance' },
    { key: 'cash_book', i18n: 'lab.cash_book', label: 'D. Cash Book' },
    { key: 'trading', i18n: 'lab.trading', label: 'E. Trading Account' },
    { key: 'pnl', i18n: 'lab.pnl', label: 'F. Profit & Loss A/c' },
    { key: 'balance_sheet', i18n: 'lab.balance_sheet', label: 'G. Balance Sheet' },
    { key: 'brs', i18n: 'lab.brs', label: 'H. BRS' },
    { key: 'depreciation', i18n: 'lab.depreciation', label: 'I. Depreciation' },
    { key: 'ratios', i18n: 'lab.ratios', label: 'J. Ratio Analysis' }
  ];

  let activeTool = 'journal';
  let journalEntries = [
    {
      date: '2026-04-01',
      debitAccount: 'Cash A/c',
      creditAccount: 'Capital A/c',
      amount: 250000,
      debitType: 'Real',
      creditType: 'Personal',
      narration: 'Started business with cash'
    },
    {
      date: '2026-04-03',
      debitAccount: 'Purchases A/c',
      creditAccount: 'Cash A/c',
      amount: 45000,
      debitType: 'Nominal',
      creditType: 'Real',
      narration: 'Purchased goods for cash'
    }
  ];

  let tbRows = [
    { account: 'Cash A/c', side: 'Debit', amount: 205000 },
    { account: 'Purchases A/c', side: 'Debit', amount: 45000 },
    { account: 'Capital A/c', side: 'Credit', amount: 250000 }
  ];

  let cashBookRows = [
    { date: '2026-04-01', type: 'Receipt', particulars: 'To Capital A/c', cash: 150000, bank: 100000, discount: 0 },
    { date: '2026-04-05', type: 'Receipt', particulars: 'To Meena Traders', cash: 0, bank: 39200, discount: 800 },
    { date: '2026-04-08', type: 'Payment', particulars: 'By Rent A/c', cash: 12000, bank: 0, discount: 0 }
  ];

  const tabsNav = document.getElementById('labTabsNav');
  const workspace = document.getElementById('labWorkspace');
  const statusBanner = document.getElementById('labStatusBanner');
  const savedListEl = document.getElementById('labSavedRunsList');
  const saveBtn = document.getElementById('labSaveToDbBtn');
  const saveTitleInput = document.getElementById('labSaveTitleInput');

  let savedRuns = [];
  let labRealtimeCleanup = null;

  function showLabStatus(type, msg) {
    if (!statusBanner) return;
    if (!msg) {
      statusBanner.className = 'form-feedback';
      statusBanner.textContent = '';
      return;
    }
    statusBanner.className = `form-feedback visible ${type}`;
    statusBanner.textContent = msg;
  }

  function captureActiveLabPayload() {
    if (activeTool === 'journal' || activeTool === 'ledger') {
      return {
        toolKey: activeTool,
        defaultTitle: `Journal Register (${journalEntries.length} entries)`,
        inputPayload: { journalEntries },
        outputPayload: { entriesCount: journalEntries.length }
      };
    }
    if (activeTool === 'trial_balance') {
      return {
        toolKey: activeTool,
        defaultTitle: `Trial Balance (${tbRows.length} rows)`,
        inputPayload: { tbRows },
        outputPayload: { rowsCount: tbRows.length }
      };
    }
    if (activeTool === 'cash_book') {
      return {
        toolKey: activeTool,
        defaultTitle: `Cash Book (${cashBookRows.length} rows)`,
        inputPayload: { cashBookRows },
        outputPayload: { rowsCount: cashBookRows.length }
      };
    }

    const fieldValues = {};
    if (workspace) {
      workspace.querySelectorAll('input, select, textarea').forEach((el) => {
        if (el.id) fieldValues[el.id] = el.value;
      });
    }
    const toolMeta = TOOLS.find((t) => t.key === activeTool);
    return {
      toolKey: activeTool,
      defaultTitle: toolMeta ? toolMeta.label : `${activeTool} Worksheet`,
      inputPayload: { fields: fieldValues },
      outputPayload: { capturedAt: new Date().toISOString() }
    };
  }

  function renderSavedRuns() {
    if (!savedListEl) return;
    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) {
      savedListEl.innerHTML = '<p class="text-muted" style="font-size:13.5px;">Sign in with Supabase on the Login page to save and restore Accounting Lab worksheets.</p>';
      return;
    }
    if (!savedRuns.length) {
      savedListEl.innerHTML = '<p class="text-muted" style="font-size:13.5px;">No saved worksheets yet in Supabase. Click <strong>Save Current Worksheet</strong> above to store your work.</p>';
      return;
    }

    savedListEl.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Tool</th><th>Worksheet Title</th><th>Saved At</th><th>Actions</th></tr></thead>
          <tbody>
            ${savedRuns.map((run, idx) => `
              <tr>
                <td><span class="badge badge-blue">${ui.escapeHtml(run.tool_key)}</span></td>
                <td><strong>${ui.escapeHtml(run.title || 'Worksheet')}</strong></td>
                <td class="text-muted" style="font-size:12px;">${new Date(run.created_at).toLocaleString()}</td>
                <td>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-secondary btn-sm" data-restore-lab="${idx}">Load</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-delete-lab="${ui.escapeHtml(run.id)}">Delete</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function refreshLabRuns() {
    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) {
      savedRuns = [];
      renderSavedRuns();
      return;
    }
    savedRuns = await fetchAccountingLabRuns(authCtx.user.id);
    renderSavedRuns();

    if (!labRealtimeCleanup) {
      labRealtimeCleanup = subscribeToRealtimeChanges(
        `lab-runs-${authCtx.user.id}`,
        [{ table: 'accounting_lab_runs', filter: `user_id=eq.${authCtx.user.id}` }],
        () => refreshLabRuns()
      );
    }
  }

  function formatRs(val) {
    return `Rs. ${Number(val || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function renderTabs() {
    if (!tabsNav) return;
    tabsNav.innerHTML = TOOLS.map((tool) => {
      const label = i18n ? i18n.t(tool.i18n, tool.label) : tool.label;
      return `
        <button type="button" class="lab-tab ${tool.key === activeTool ? 'active' : ''}" data-lab-tool="${tool.key}">
          ${ui.escapeHtml(label)}
        </button>
      `;
    }).join('');

    tabsNav.querySelectorAll('[data-lab-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTool = btn.getAttribute('data-lab-tool');
        renderTabs();
        renderActiveTool();
      });
    });
  }

  function showResultError(boxId, message) {
    const el = document.getElementById(boxId);
    if (!el) return;
    el.innerHTML = `<div class="form-feedback visible error" style="margin:0;">${ui.escapeHtml(message)}</div>`;
  }

  function renderJournalTool() {
    workspace.innerHTML = `
      <div class="lab-split">
        <form id="labJournalForm" class="card" novalidate>
          <div class="panel-header">
            <h2 class="panel-title">A. Journal Entry Generator</h2>
            <span class="badge badge-green">Double-Entry Rules</span>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="jDate" class="form-label">Date</label>
              <input type="date" id="jDate" class="form-control" value="2026-04-10">
            </div>
            <div class="form-group">
              <label for="jAmount" class="form-label">Amount (Rs.)</label>
              <input type="number" step="0.01" id="jAmount" class="form-control" placeholder="e.g., 15000" required>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="jDebitAcc" class="form-label">Debit Account (Dr.)</label>
              <input type="text" id="jDebitAcc" class="form-control" placeholder="e.g., Furniture A/c" required>
            </div>
            <div class="form-group">
              <label for="jDebitType" class="form-label">Debit Class</label>
              <select id="jDebitType" class="form-control">
                <option value="Real">Real A/c</option>
                <option value="Personal">Personal A/c</option>
                <option value="Nominal">Nominal A/c</option>
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="jCreditAcc" class="form-label">Credit Account (Cr.)</label>
              <input type="text" id="jCreditAcc" class="form-control" placeholder="e.g., Bank A/c" required>
            </div>
            <div class="form-group">
              <label for="jCreditType" class="form-label">Credit Class</label>
              <select id="jCreditType" class="form-control">
                <option value="Real">Real A/c</option>
                <option value="Personal">Personal A/c</option>
                <option value="Nominal">Nominal A/c</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label for="jNarration" class="form-label">Narration</label>
            <input type="text" id="jNarration" class="form-control" placeholder="Being office furniture purchased via bank">
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary">Add Journal Entry</button>
            <button type="button" id="jSampleBtn" class="btn btn-secondary">Load Sample</button>
            <button type="button" id="jClearBtn" class="btn btn-ghost">Clear Journal</button>
          </div>
        </form>

        <div class="card">
          <div class="panel-header">
            <h2 class="panel-title">Generated Journal Register</h2>
            <span class="badge">${journalEntries.length} entries</span>
          </div>
          <div id="labJournalResult"></div>
        </div>
      </div>
    `;

    function drawJournalTable(explanationEn = '', explanationTa = '') {
      const box = document.getElementById('labJournalResult');
      if (!box) return;
      if (!journalEntries.length) {
        box.innerHTML = '<p class="text-muted">No journal entries yet. Add a transaction or click Load Sample.</p>';
        return;
      }
      const total = journalEntries.reduce((s, e) => s + Number(e.amount), 0);
      const rows = journalEntries.map((e) => `
        <tr>
          <td class="mono">${ui.escapeHtml(e.date)}</td>
          <td>
            <div><strong>${ui.escapeHtml(e.debitAccount)} Dr.</strong></div>
            <div class="indent">To ${ui.escapeHtml(e.creditAccount)}</div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">(${ui.escapeHtml(e.narration)})</div>
          </td>
          <td class="num">${formatRs(e.amount)}</td>
          <td class="num">${formatRs(e.amount)}</td>
        </tr>
      `).join('');

      box.innerHTML = `
        <div class="ledger-table-wrap">
          <table class="ledger-table">
            <thead>
              <tr><th>Date</th><th>Particulars</th><th class="num">Dr.</th><th class="num">Cr.</th></tr>
            </thead>
            <tbody>
              ${rows}
              <tr>
                <td colspan="2"><strong>Total (Journal Tallied)</strong></td>
                <td class="num"><strong>${formatRs(total)}</strong></td>
                <td class="num"><strong>${formatRs(total)}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
        ${explanationEn ? `<div style="margin-top:12px; padding:10px 12px; border-radius:8px; background:var(--accent-soft); border:1px solid var(--border-subtle); font-size:12.5px;"><p><strong>Rule (EN):</strong> ${ui.escapeHtml(explanationEn)}</p><p style="margin-top:5px; color:var(--text-accent-ta);"><strong>விதி (தமிழ்):</strong> ${ui.escapeHtml(explanationTa)}</p></div>` : ''}
      `;
    }

    drawJournalTable();

    document.getElementById('jSampleBtn').addEventListener('click', () => {
      document.getElementById('jDebitAcc').value = 'Rent A/c';
      document.getElementById('jDebitType').value = 'Nominal';
      document.getElementById('jCreditAcc').value = 'Bank A/c';
      document.getElementById('jCreditType').value = 'Real';
      document.getElementById('jAmount').value = '18000';
      document.getElementById('jNarration').value = 'Being office rent paid through NEFT';
    });

    document.getElementById('jClearBtn').addEventListener('click', () => {
      journalEntries = [];
      drawJournalTable();
    });

    document.getElementById('labJournalForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const res = engine.generateJournalEntry({
        date: document.getElementById('jDate').value,
        debitAccount: document.getElementById('jDebitAcc').value,
        debitType: document.getElementById('jDebitType').value,
        creditAccount: document.getElementById('jCreditAcc').value,
        creditType: document.getElementById('jCreditType').value,
        amount: document.getElementById('jAmount').value,
        narration: document.getElementById('jNarration').value
      });
      if (!res.ok) {
        showResultError('labJournalResult', res.error);
        return;
      }
      journalEntries.push(res.entry);
      drawJournalTable(res.explanationEn, res.explanationTa);
    });
  }

  function renderLedgerTool() {
    const res = engine.prepareLedgersFromJournal(journalEntries);
    const bodyHtml = !res.ok
      ? `<div class="form-feedback visible error">${ui.escapeHtml(res.error)}</div>`
      : `<div class="grid-2">${res.ledgers.map((acc) => `
          <article class="card" style="padding:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <h3 style="font-size:15px; font-weight:700;">${ui.escapeHtml(acc.name)}</h3>
              <span class="badge ${acc.closingSide === 'Settled' ? 'badge-green' : 'badge-blue'}">
                ${acc.closingSide === 'Settled' ? 'Settled' : `${acc.closingSide} Bal: ${formatRs(acc.closingBalance)}`}
              </span>
            </div>
            <div class="t-account-grid">
              <div class="t-account-col">
                <strong style="font-size:11.5px; color:var(--accent-bright); display:block; margin-bottom:6px;">Dr. (Debit)</strong>
                ${acc.debits.map((d) => `<div class="t-account-row"><span>${ui.escapeHtml(d.particulars)}</span><span class="mono">${formatRs(d.amount)}</span></div>`).join('') || '<p class="text-dim" style="font-size:12px;">—</p>'}
                ${acc.closingSide === 'Credit' ? `<div class="t-account-row" style="color:var(--success);"><span>To Balance c/d</span><span class="mono">${formatRs(acc.closingBalance)}</span></div>` : ''}
                <div class="t-account-row" style="border-top:1px solid var(--border-medium); margin-top:6px; padding-top:6px;"><strong>Total</strong><strong class="mono">${formatRs(acc.grandTotal)}</strong></div>
              </div>
              <div class="t-account-col">
                <strong style="font-size:11.5px; color:var(--success); display:block; margin-bottom:6px;">Cr. (Credit)</strong>
                ${acc.credits.map((c) => `<div class="t-account-row"><span>${ui.escapeHtml(c.particulars)}</span><span class="mono">${formatRs(c.amount)}</span></div>`).join('') || '<p class="text-dim" style="font-size:12px;">—</p>'}
                ${acc.closingSide === 'Debit' ? `<div class="t-account-row" style="color:var(--warning);"><span>By Balance c/d</span><span class="mono">${formatRs(acc.closingBalance)}</span></div>` : ''}
                <div class="t-account-row" style="border-top:1px solid var(--border-medium); margin-top:6px; padding-top:6px;"><strong>Total</strong><strong class="mono">${formatRs(acc.grandTotal)}</strong></div>
              </div>
            </div>
          </article>
        `).join('')}</div>`;

    workspace.innerHTML = `
      <div class="card">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">B. Automated Ledger Preparation (T-Accounts)</h2>
            <p class="text-dim" style="font-size:12.5px;">Posted automatically from your ${journalEntries.length} Journal entries in Tab A.</p>
          </div>
          <button type="button" id="ledgerJumpJournal" class="btn btn-secondary btn-sm">Add More Journal Entries</button>
        </div>
        ${bodyHtml}
      </div>
    `;
    document.getElementById('ledgerJumpJournal').addEventListener('click', () => {
      activeTool = 'journal';
      renderTabs();
      renderActiveTool();
    });
  }

  function renderTrialBalanceTool() {
    workspace.innerHTML = `
      <div class="lab-split">
        <form id="labTbForm" class="card" novalidate>
          <div class="panel-header">
            <h2 class="panel-title">C. Trial Balance Builder</h2>
            <span class="badge badge-blue">Dr = Cr Check</span>
          </div>
          <div class="form-group">
            <label for="tbAccount" class="form-label">Ledger Account Name</label>
            <input type="text" id="tbAccount" class="form-control" placeholder="e.g., Sales A/c" required>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="tbSide" class="form-label">Balance Type</label>
              <select id="tbSide" class="form-control">
                <option value="Debit">Debit Balance</option>
                <option value="Credit">Credit Balance</option>
              </select>
            </div>
            <div class="form-group">
              <label for="tbAmount" class="form-label">Amount (Rs.)</label>
              <input type="number" step="0.01" id="tbAmount" class="form-control" placeholder="e.g., 85000" required>
            </div>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary">Add to Trial Balance</button>
            <button type="button" id="tbClearBtn" class="btn btn-ghost">Reset Rows</button>
          </div>
        </form>

        <div class="card">
          <div class="panel-header">
            <h2 class="panel-title">Trial Balance Statement</h2>
          </div>
          <div id="labTbResult"></div>
        </div>
      </div>
    `;

    function drawTb() {
      const box = document.getElementById('labTbResult');
      const res = engine.computeTrialBalance(tbRows);
      if (!res.ok) {
        showResultError('labTbResult', res.error);
        return;
      }
      box.innerHTML = `
        <div class="form-feedback visible ${res.isTallied ? 'success' : 'error'}" style="margin-bottom:12px;">
          ${ui.escapeHtml(res.messageEn)}<br><small>${ui.escapeHtml(res.messageTa)}</small>
        </div>
        <div class="ledger-table-wrap">
          <table class="ledger-table">
            <thead><tr><th>Particulars</th><th class="num">Debit (Rs.)</th><th class="num">Credit (Rs.)</th><th></th></tr></thead>
            <tbody>
              ${res.rows.map((r, i) => `
                <tr>
                  <td>${ui.escapeHtml(r.account)}</td>
                  <td class="num">${r.side === 'Debit' ? formatRs(r.amount) : '—'}</td>
                  <td class="num">${r.side === 'Credit' ? formatRs(r.amount) : '—'}</td>
                  <td><button type="button" class="btn btn-ghost btn-sm" data-del-tb="${i}">Remove</button></td>
                </tr>
              `).join('')}
              <tr>
                <td><strong>Grand Total</strong></td>
                <td class="num"><strong>${formatRs(res.totalDebit)}</strong></td>
                <td class="num"><strong>${formatRs(res.totalCredit)}</strong></td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
      box.querySelectorAll('[data-del-tb]').forEach((b) => {
        b.addEventListener('click', () => {
          tbRows.splice(Number(b.getAttribute('data-del-tb')), 1);
          drawTb();
        });
      });
    }

    drawTb();
    document.getElementById('tbClearBtn').addEventListener('click', () => {
      tbRows = [];
      drawTb();
    });
    document.getElementById('labTbForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const acc = document.getElementById('tbAccount').value.trim();
      const side = document.getElementById('tbSide').value;
      const amt = document.getElementById('tbAmount').value;
      const check = engine.computeTrialBalance([{ account: acc, side, amount: amt }]);
      if (!check.ok) {
        showResultError('labTbResult', check.error);
        return;
      }
      tbRows.push(check.rows[0]);
      drawTb();
      document.getElementById('tbAccount').value = '';
      document.getElementById('tbAmount').value = '';
    });
  }

  function renderCashBookTool() {
    workspace.innerHTML = `
      <div class="lab-split">
        <form id="labCbForm" class="card" novalidate>
          <div class="panel-header">
            <h2 class="panel-title">D. Three-Column Cash Book</h2>
            <span class="badge">Cash • Bank • Discount</span>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="cbType" class="form-label">Transaction Side</label>
              <select id="cbType" class="form-control">
                <option value="Receipt">Receipt (Dr.)</option>
                <option value="Payment">Payment (Cr.)</option>
              </select>
            </div>
            <div class="form-group">
              <label for="cbDate" class="form-label">Date</label>
              <input type="date" id="cbDate" class="form-control" value="2026-04-12">
            </div>
          </div>
          <div class="form-group">
            <label for="cbPart" class="form-label">Particulars</label>
            <input type="text" id="cbPart" class="form-control" placeholder="e.g., To Sales / By Supplier" required>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="cbCash" class="form-label">Cash (Rs.)</label>
              <input type="number" step="0.01" id="cbCash" class="form-control" value="0">
            </div>
            <div class="form-group">
              <label for="cbBank" class="form-label">Bank (Rs.)</label>
              <input type="number" step="0.01" id="cbBank" class="form-control" value="0">
            </div>
          </div>
          <div class="form-group">
            <label for="cbDisc" class="form-label">Discount Allowed / Received (Rs.)</label>
            <input type="number" step="0.01" id="cbDisc" class="form-control" value="0">
          </div>
          <button type="submit" class="btn btn-primary">Add Cash Book Entry</button>
        </form>

        <div class="card">
          <div class="panel-header"><h2 class="panel-title">Cash Book Summary &amp; Closing Balances</h2></div>
          <div id="labCbResult"></div>
        </div>
      </div>
    `;

    function drawCb() {
      const box = document.getElementById('labCbResult');
      const res = engine.computeCashBook(cashBookRows);
      if (!res.ok) {
        showResultError('labCbResult', res.error);
        return;
      }
      box.innerHTML = `
        <div class="grid-2" style="margin-bottom:14px;">
          <div class="profile-meta-row"><span class="profile-meta-label">Closing Cash Balance</span><strong class="mono">${formatRs(res.closingCashBalance)}</strong></div>
          <div class="profile-meta-row"><span class="profile-meta-label">Closing Bank Balance</span><strong class="mono">${formatRs(res.closingBankBalance)}</strong></div>
          <div class="profile-meta-row"><span class="profile-meta-label">Discount Allowed (Dr.)</span><strong class="mono">${formatRs(res.discountAllowed)}</strong></div>
          <div class="profile-meta-row"><span class="profile-meta-label">Discount Received (Cr.)</span><strong class="mono">${formatRs(res.discountReceived)}</strong></div>
        </div>
        <div class="ledger-table-wrap">
          <table class="ledger-table">
            <thead><tr><th>Side</th><th>Particulars</th><th class="num">Cash</th><th class="num">Bank</th><th class="num">Discount</th></tr></thead>
            <tbody>
              ${cashBookRows.map((r) => `
                <tr>
                  <td><span class="badge ${r.type === 'Receipt' ? 'badge-green' : 'badge-amber'}">${r.type}</span></td>
                  <td>${ui.escapeHtml(r.particulars)}</td>
                  <td class="num">${formatRs(r.cash)}</td>
                  <td class="num">${formatRs(r.bank)}</td>
                  <td class="num">${formatRs(r.discount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    drawCb();
    document.getElementById('labCbForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const row = {
        date: document.getElementById('cbDate').value,
        type: document.getElementById('cbType').value,
        particulars: document.getElementById('cbPart').value.trim(),
        cash: document.getElementById('cbCash').value,
        bank: document.getElementById('cbBank').value,
        discount: document.getElementById('cbDisc').value
      };
      const chk = engine.computeCashBook([row]);
      if (!chk.ok) {
        showResultError('labCbResult', chk.error);
        return;
      }
      cashBookRows.push(row);
      drawCb();
      document.getElementById('cbPart').value = '';
    });
  }

  function renderTradingTool() {
    workspace.innerHTML = `
      <div class="lab-split">
        <form id="labTradingForm" class="card" novalidate>
          <div class="panel-header"><h2 class="panel-title">E. Trading Account Calculator</h2></div>
          <div class="form-grid-2">
            <div class="form-group"><label for="trOpen" class="form-label">Opening Stock</label><input type="number" step="0.01" id="trOpen" class="form-control" value="40000"></div>
            <div class="form-group"><label for="trClose" class="form-label">Closing Stock</label><input type="number" step="0.01" id="trClose" class="form-control" value="55000"></div>
            <div class="form-group"><label for="trPurch" class="form-label">Purchases</label><input type="number" step="0.01" id="trPurch" class="form-control" value="220000"></div>
            <div class="form-group"><label for="trPret" class="form-label">Purchase Returns</label><input type="number" step="0.01" id="trPret" class="form-control" value="10000"></div>
            <div class="form-group"><label for="trSales" class="form-label">Sales</label><input type="number" step="0.01" id="trSales" class="form-control" value="360000"></div>
            <div class="form-group"><label for="trSret" class="form-label">Sales Returns</label><input type="number" step="0.01" id="trSret" class="form-control" value="15000"></div>
          </div>
          <div class="form-group"><label for="trDirect" class="form-label">Direct Expenses (Wages, Carriage Inwards)</label><input type="number" step="0.01" id="trDirect" class="form-control" value="25000"></div>
          <button type="submit" class="btn btn-primary">Calculate Trading Account</button>
        </form>
        <div class="card"><div class="panel-header"><h2 class="panel-title">Trading Account Result</h2></div><div id="labTradingResult"></div></div>
      </div>
    `;

    function calc() {
      const res = engine.computeTradingAccount({
        openingStock: document.getElementById('trOpen').value,
        purchases: document.getElementById('trPurch').value,
        purchaseReturns: document.getElementById('trPret').value,
        directExpenses: document.getElementById('trDirect').value,
        sales: document.getElementById('trSales').value,
        salesReturns: document.getElementById('trSret').value,
        closingStock: document.getElementById('trClose').value
      });
      if (!res.ok) {
        showResultError('labTradingResult', res.error);
        return;
      }
      document.getElementById('labTradingResult').innerHTML = `
        <div class="form-feedback visible ${res.isGrossProfit ? 'success' : 'error'}" style="margin-bottom:14px;">
          <strong>${res.isGrossProfit ? 'Gross Profit' : 'Gross Loss'}: ${formatRs(res.grossAmount)}</strong><br>
          <small>${res.isGrossProfit ? 'மொத்த இலாபம்' : 'மொத்த நட்டம்'}: ${formatRs(res.grossAmount)} • COGS: ${formatRs(res.cogs)}</small>
        </div>
        <div class="ledger-table-wrap">
          <table class="ledger-table">
            <thead><tr><th>Dr. Particulars</th><th class="num">Amount</th><th>Cr. Particulars</th><th class="num">Amount</th></tr></thead>
            <tbody>
              <tr><td>To Opening Stock</td><td class="num">${formatRs(document.getElementById('trOpen').value)}</td><td>By Net Sales</td><td class="num">${formatRs(res.netSales)}</td></tr>
              <tr><td>To Net Purchases</td><td class="num">${formatRs(res.netPurchases)}</td><td>By Closing Stock</td><td class="num">${formatRs(document.getElementById('trClose').value)}</td></tr>
              <tr><td>To Direct Expenses</td><td class="num">${formatRs(document.getElementById('trDirect').value)}</td><td>${res.isGrossProfit ? '' : 'By Gross Loss c/d'}</td><td class="num">${res.isGrossProfit ? '' : formatRs(res.grossAmount)}</td></tr>
              <tr><td>${res.isGrossProfit ? '<strong>To Gross Profit c/d</strong>' : ''}</td><td class="num">${res.isGrossProfit ? `<strong>${formatRs(res.grossAmount)}</strong>` : ''}</td><td></td><td></td></tr>
              <tr><td><strong>Total</strong></td><td class="num"><strong>${formatRs(res.accountTotal)}</strong></td><td><strong>Total</strong></td><td class="num"><strong>${formatRs(res.accountTotal)}</strong></td></tr>
            </tbody>
          </table>
        </div>
      `;
    }

    calc();
    document.getElementById('labTradingForm').addEventListener('submit', (e) => {
      e.preventDefault();
      calc();
    });
  }

  function renderPnlTool() {
    workspace.innerHTML = `
      <div class="lab-split">
        <form id="labPnlForm" class="card" novalidate>
          <div class="panel-header"><h2 class="panel-title">F. Profit &amp; Loss Account Calculator</h2></div>
          <div class="form-grid-2">
            <div class="form-group"><label for="pnlGp" class="form-label">Gross Profit b/d</label><input type="number" step="0.01" id="pnlGp" class="form-control" value="125000"></div>
            <div class="form-group"><label for="pnlGl" class="form-label">Gross Loss b/d</label><input type="number" step="0.01" id="pnlGl" class="form-control" value="0"></div>
            <div class="form-group"><label for="pnlInc" class="form-label">Indirect Income (Discount/Rent Recd)</label><input type="number" step="0.01" id="pnlInc" class="form-control" value="8000"></div>
            <div class="form-group"><label for="pnlSal" class="form-label">Salaries &amp; Rent</label><input type="number" step="0.01" id="pnlSal" class="form-control" value="42000"></div>
            <div class="form-group"><label for="pnlAdmin" class="form-label">Office &amp; Selling Expenses</label><input type="number" step="0.01" id="pnlAdmin" class="form-control" value="18000"></div>
            <div class="form-group"><label for="pnlDep" class="form-label">Depreciation</label><input type="number" step="0.01" id="pnlDep" class="form-control" value="12000"></div>
          </div>
          <div class="form-group"><label for="pnlBad" class="form-label">Bad Debts &amp; Finance Charges</label><input type="number" step="0.01" id="pnlBad" class="form-control" value="3000"></div>
          <button type="submit" class="btn btn-primary">Calculate Net Profit / Loss</button>
        </form>
        <div class="card"><div class="panel-header"><h2 class="panel-title">Profit &amp; Loss Statement</h2></div><div id="labPnlResult"></div></div>
      </div>
    `;

    function calc() {
      const res = engine.computeProfitAndLoss({
        grossProfit: document.getElementById('pnlGp').value,
        grossLoss: document.getElementById('pnlGl').value,
        otherIncome: document.getElementById('pnlInc').value,
        salariesRent: document.getElementById('pnlSal').value,
        adminSelling: document.getElementById('pnlAdmin').value,
        depreciation: document.getElementById('pnlDep').value,
        badDebts: document.getElementById('pnlBad').value
      });
      if (!res.ok) {
        showResultError('labPnlResult', res.error);
        return;
      }
      document.getElementById('labPnlResult').innerHTML = `
        <div class="form-feedback visible ${res.isNetProfit ? 'success' : 'error'}" style="margin-bottom:14px;">
          <strong>${res.isNetProfit ? 'Net Profit' : 'Net Loss'}: ${formatRs(res.netAmount)}</strong><br>
          <small>${res.isNetProfit ? 'நிகர இலாபம் (முதலுடன் கூட்டப்படும்)' : 'நிகர நட்டம்'} • Indirect Expenses: ${formatRs(res.totalIndirectExpenses)}</small>
        </div>
        <div class="profile-meta-list">
          <div class="profile-meta-row"><span class="profile-meta-label">Total P&amp;L Credits (Gross Profit + Indirect Income)</span><strong class="mono">${formatRs(res.totalCredits)}</strong></div>
          <div class="profile-meta-row"><span class="profile-meta-label">Total P&amp;L Debits (Gross Loss + Indirect Expenses)</span><strong class="mono">${formatRs(res.totalDebits)}</strong></div>
          <div class="profile-meta-row"><span class="profile-meta-label">Account Grand Total</span><strong class="mono">${formatRs(res.accountTotal)}</strong></div>
        </div>
      `;
    }

    calc();
    document.getElementById('labPnlForm').addEventListener('submit', (e) => {
      e.preventDefault();
      calc();
    });
  }

  function renderBalanceSheetTool() {
    workspace.innerHTML = `
      <div class="lab-split">
        <form id="labBsForm" class="card" novalidate>
          <div class="panel-header"><h2 class="panel-title">G. Balance Sheet Builder</h2></div>
          <div class="form-grid-2">
            <div class="form-group"><label for="bsCap" class="form-label">Opening Capital</label><input type="number" step="0.01" id="bsCap" class="form-control" value="300000"></div>
            <div class="form-group"><label for="bsNp" class="form-label">Add: Net Profit</label><input type="number" step="0.01" id="bsNp" class="form-control" value="58000"></div>
            <div class="form-group"><label for="bsDraw" class="form-label">Less: Drawings</label><input type="number" step="0.01" id="bsDraw" class="form-control" value="18000"></div>
            <div class="form-group"><label for="bsLtl" class="form-label">Long-Term Loans</label><input type="number" step="0.01" id="bsLtl" class="form-control" value="100000"></div>
            <div class="form-group"><label for="bsCl" class="form-label">Current Liabilities</label><input type="number" step="0.01" id="bsCl" class="form-control" value="60000"></div>
            <div class="form-group"><label for="bsFa" class="form-label">Gross Fixed Assets</label><input type="number" step="0.01" id="bsFa" class="form-control" value="280000"></div>
            <div class="form-group"><label for="bsDep" class="form-label">Less: Depreciation</label><input type="number" step="0.01" id="bsDep" class="form-control" value="20000"></div>
            <div class="form-group"><label for="bsInv" class="form-label">Investments</label><input type="number" step="0.01" id="bsInv" class="form-control" value="50000"></div>
          </div>
          <div class="form-group"><label for="bsCa" class="form-label">Current Assets (Cash, Bank, Debtors, Closing Stock)</label><input type="number" step="0.01" id="bsCa" class="form-control" value="190000"></div>
          <button type="submit" class="btn btn-primary">Verify Balance Sheet</button>
        </form>
        <div class="card"><div class="panel-header"><h2 class="panel-title">Balance Sheet Verification</h2></div><div id="labBsResult"></div></div>
      </div>
    `;

    function calc() {
      const res = engine.computeBalanceSheet({
        capital: document.getElementById('bsCap').value,
        netProfit: document.getElementById('bsNp').value,
        drawings: document.getElementById('bsDraw').value,
        longTermLiabilities: document.getElementById('bsLtl').value,
        currentLiabilities: document.getElementById('bsCl').value,
        fixedAssets: document.getElementById('bsFa').value,
        lessDepreciation: document.getElementById('bsDep').value,
        investments: document.getElementById('bsInv').value,
        currentAssets: document.getElementById('bsCa').value
      });
      if (!res.ok) {
        showResultError('labBsResult', res.error);
        return;
      }
      document.getElementById('labBsResult').innerHTML = `
        <div class="form-feedback visible ${res.isTallied ? 'success' : 'error'}" style="margin-bottom:14px;">
          ${res.isTallied
            ? `Balance Sheet Tallied! Assets = Liabilities + Capital = ${formatRs(res.totalAssets)}`
            : `Not Tallied: Difference of ${formatRs(res.difference)} (Liabilities ${formatRs(res.totalLiabilities)} vs Assets ${formatRs(res.totalAssets)})`}
        </div>
        <div class="ledger-table-wrap">
          <table class="ledger-table">
            <thead><tr><th>Liabilities</th><th class="num">Amount</th><th>Assets</th><th class="num">Amount</th></tr></thead>
            <tbody>
              <tr><td>Closing Capital</td><td class="num">${formatRs(res.closingCapital)}</td><td>Net Fixed Assets</td><td class="num">${formatRs(res.netFixedAssets)}</td></tr>
              <tr><td>Long-Term Loans</td><td class="num">${formatRs(document.getElementById('bsLtl').value)}</td><td>Investments</td><td class="num">${formatRs(document.getElementById('bsInv').value)}</td></tr>
              <tr><td>Current Liabilities</td><td class="num">${formatRs(document.getElementById('bsCl').value)}</td><td>Current Assets</td><td class="num">${formatRs(document.getElementById('bsCa').value)}</td></tr>
              <tr><td><strong>Total Liabilities</strong></td><td class="num"><strong>${formatRs(res.totalLiabilities)}</strong></td><td><strong>Total Assets</strong></td><td class="num"><strong>${formatRs(res.totalAssets)}</strong></td></tr>
            </tbody>
          </table>
        </div>
      `;
    }

    calc();
    document.getElementById('labBsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      calc();
    });
  }

  function renderBrsTool() {
    workspace.innerHTML = `
      <div class="lab-split">
        <form id="labBrsForm" class="card" novalidate>
          <div class="panel-header"><h2 class="panel-title">H. Bank Reconciliation Statement (BRS)</h2></div>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="brsBase" class="form-label">Starting Book</label>
              <select id="brsBase" class="form-control">
                <option value="cashbook">Balance as per Cash Book</option>
                <option value="passbook">Balance as per Pass Book</option>
              </select>
            </div>
            <div class="form-group"><label for="brsStart" class="form-label">Starting Balance (Rs.)</label><input type="number" step="0.01" id="brsStart" class="form-control" value="45000"></div>
          </div>
          <div class="form-group"><label for="brsIssued" class="form-label">Cheques Issued but Not Presented</label><input type="number" step="0.01" id="brsIssued" class="form-control" value="12000"></div>
          <div class="form-group"><label for="brsDeposited" class="form-label">Cheques Deposited but Not Cleared</label><input type="number" step="0.01" id="brsDeposited" class="form-control" value="8500"></div>
          <div class="form-grid-2">
            <div class="form-group"><label for="brsDirect" class="form-label">Direct Customer Deposits</label><input type="number" step="0.01" id="brsDirect" class="form-control" value="5000"></div>
            <div class="form-group"><label for="brsInt" class="form-label">Bank Interest Credited</label><input type="number" step="0.01" id="brsInt" class="form-control" value="750"></div>
          </div>
          <div class="form-group"><label for="brsCharges" class="form-label">Bank Charges Debited</label><input type="number" step="0.01" id="brsCharges" class="form-control" value="250"></div>
          <button type="submit" class="btn btn-primary">Reconcile Bank Balance</button>
        </form>
        <div class="card"><div class="panel-header"><h2 class="panel-title">Reconciliation Schedule</h2></div><div id="labBrsResult"></div></div>
      </div>
    `;

    function calc() {
      const res = engine.computeBRS({
        startingBase: document.getElementById('brsBase').value,
        startingBalance: document.getElementById('brsStart').value,
        chequesIssuedNotPresented: document.getElementById('brsIssued').value,
        chequesDepositedNotCleared: document.getElementById('brsDeposited').value,
        directCustomerDeposits: document.getElementById('brsDirect').value,
        bankInterestCredited: document.getElementById('brsInt').value,
        bankChargesDebited: document.getElementById('brsCharges').value
      });
      if (!res.ok) {
        showResultError('labBrsResult', res.error);
        return;
      }
      document.getElementById('labBrsResult').innerHTML = `
        <div class="form-feedback visible success" style="margin-bottom:14px;">
          <strong>${ui.escapeHtml(res.targetLabel)}: ${formatRs(res.reconciledBalance)}</strong>
        </div>
        <div class="ledger-table-wrap">
          <table class="ledger-table">
            <thead><tr><th>Particulars</th><th class="num">Amount (Rs.)</th></tr></thead>
            <tbody>
              <tr><td><strong>Starting Balance</strong></td><td class="num"><strong>${formatRs(res.startingBalance)}</strong></td></tr>
              ${res.addItems.map((i) => `<tr><td>Add: ${ui.escapeHtml(i.label)}</td><td class="num">+ ${formatRs(i.amount)}</td></tr>`).join('')}
              ${res.lessItems.map((i) => `<tr><td>Less: ${ui.escapeHtml(i.label)}</td><td class="num">- ${formatRs(i.amount)}</td></tr>`).join('')}
              <tr><td><strong>${ui.escapeHtml(res.targetLabel)}</strong></td><td class="num"><strong>${formatRs(res.reconciledBalance)}</strong></td></tr>
            </tbody>
          </table>
        </div>
      `;
    }

    calc();
    document.getElementById('labBrsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      calc();
    });
  }

  function renderDepreciationTool() {
    workspace.innerHTML = `
      <div class="lab-split">
        <form id="labDepForm" class="card" novalidate>
          <div class="panel-header"><h2 class="panel-title">I. Depreciation Schedule Calculator</h2></div>
          <div class="form-group">
            <label for="depMethod" class="form-label">Depreciation Method</label>
            <select id="depMethod" class="form-control">
              <option value="SLM">Straight Line Method (SLM)</option>
              <option value="WDV">Written Down Value (WDV)</option>
            </select>
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label for="depCost" class="form-label">Asset Cost (Rs.)</label><input type="number" step="0.01" id="depCost" class="form-control" value="200000"></div>
            <div class="form-group"><label for="depScrap" class="form-label">Scrap Value (Rs.)</label><input type="number" step="0.01" id="depScrap" class="form-control" value="20000"></div>
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label for="depLife" class="form-label">Useful Life (Years)</label><input type="number" id="depLife" class="form-control" value="5" min="1" max="30"></div>
            <div class="form-group"><label for="depRate" class="form-label">WDV Rate (% p.a.)</label><input type="number" step="0.01" id="depRate" class="form-control" value="20"></div>
          </div>
          <button type="submit" class="btn btn-primary">Generate Schedule</button>
        </form>
        <div class="card"><div class="panel-header"><h2 class="panel-title">Year-Wise Depreciation Schedule</h2></div><div id="labDepResult"></div></div>
      </div>
    `;

    function calc() {
      const res = engine.computeDepreciationSchedule({
        method: document.getElementById('depMethod').value,
        assetCost: document.getElementById('depCost').value,
        scrapValue: document.getElementById('depScrap').value,
        usefulLife: document.getElementById('depLife').value,
        ratePercent: document.getElementById('depRate').value
      });
      if (!res.ok) {
        showResultError('labDepResult', res.error);
        return;
      }
      document.getElementById('labDepResult').innerHTML = `
        <div class="form-feedback visible info" style="margin-bottom:14px;">
          Method: <strong>${res.method}</strong> • Effective Rate: <strong>${res.effectiveRatePercent}%</strong> • Total Depreciation: <strong>${formatRs(res.totalDepreciation)}</strong>
        </div>
        <div class="ledger-table-wrap">
          <table class="ledger-table">
            <thead><tr><th>Year</th><th class="num">Opening WDV</th><th class="num">Depreciation</th><th class="num">Closing WDV</th></tr></thead>
            <tbody>
              ${res.schedule.map((row) => `
                <tr>
                  <td>Year ${row.year}</td>
                  <td class="num">${formatRs(row.openingWdv)}</td>
                  <td class="num">${formatRs(row.depreciation)}</td>
                  <td class="num">${formatRs(row.closingWdv)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    calc();
    document.getElementById('labDepForm').addEventListener('submit', (e) => {
      e.preventDefault();
      calc();
    });
  }

  function renderRatioTool() {
    workspace.innerHTML = `
      <div class="lab-split">
        <form id="labRatioForm" class="card" novalidate>
          <div class="panel-header"><h2 class="panel-title">J. Ratio Analysis Calculator</h2></div>
          <div class="form-grid-2">
            <div class="form-group"><label for="rCa" class="form-label">Current Assets</label><input type="number" step="0.01" id="rCa" class="form-control" value="400000"></div>
            <div class="form-group"><label for="rInv" class="form-label">Closing Inventory</label><input type="number" step="0.01" id="rInv" class="form-control" value="120000"></div>
            <div class="form-group"><label for="rCl" class="form-label">Current Liabilities</label><input type="number" step="0.01" id="rCl" class="form-control" value="160000"></div>
            <div class="form-group"><label for="rDebt" class="form-label">Total Debt</label><input type="number" step="0.01" id="rDebt" class="form-control" value="240000"></div>
            <div class="form-group"><label for="rEq" class="form-label">Shareholders Equity</label><input type="number" step="0.01" id="rEq" class="form-control" value="320000"></div>
            <div class="form-group"><label for="rSales" class="form-label">Net Sales</label><input type="number" step="0.01" id="rSales" class="form-control" value="900000"></div>
            <div class="form-group"><label for="rGp" class="form-label">Gross Profit</label><input type="number" step="0.01" id="rGp" class="form-control" value="270000"></div>
            <div class="form-group"><label for="rNp" class="form-label">Net Profit</label><input type="number" step="0.01" id="rNp" class="form-control" value="117000"></div>
            <div class="form-group"><label for="rCogs" class="form-label">COGS</label><input type="number" step="0.01" id="rCogs" class="form-control" value="630000"></div>
            <div class="form-group"><label for="rAvgInv" class="form-label">Average Inventory</label><input type="number" step="0.01" id="rAvgInv" class="form-control" value="105000"></div>
          </div>
          <button type="submit" class="btn btn-primary">Analyze All Ratios</button>
        </form>
        <div class="card"><div class="panel-header"><h2 class="panel-title">Computed Financial Ratios</h2></div><div id="labRatioResult"></div></div>
      </div>
    `;

    function calc() {
      const res = engine.computeFinancialRatios({
        currentAssets: document.getElementById('rCa').value,
        inventory: document.getElementById('rInv').value,
        currentLiabilities: document.getElementById('rCl').value,
        totalDebt: document.getElementById('rDebt').value,
        shareholdersEquity: document.getElementById('rEq').value,
        netSales: document.getElementById('rSales').value,
        grossProfit: document.getElementById('rGp').value,
        netProfit: document.getElementById('rNp').value,
        cogs: document.getElementById('rCogs').value,
        averageInventory: document.getElementById('rAvgInv').value
      });
      if (!res.ok) {
        showResultError('labRatioResult', res.error);
        return;
      }
      document.getElementById('labRatioResult').innerHTML = `
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${res.ratios.map((r) => `
            <div class="profile-meta-row" style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
              <div>
                <strong style="font-size:13.5px; display:block;">${ui.escapeHtml(r.name)}</strong>
                <span class="mono" style="font-size:11.5px; color:var(--text-muted);">${ui.escapeHtml(r.formula)}</span>
                <div style="font-size:11.5px; color:var(--text-secondary);">${ui.escapeHtml(r.benchmark)}</div>
              </div>
              <span class="badge ${r.healthy ? 'badge-green' : 'badge-amber'} mono" style="font-size:13px;">${ui.escapeHtml(r.value)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    calc();
    document.getElementById('labRatioForm').addEventListener('submit', (e) => {
      e.preventDefault();
      calc();
    });
  }

  function renderActiveTool() {
    if (!workspace) return;
    if (activeTool === 'journal') renderJournalTool();
    else if (activeTool === 'ledger') renderLedgerTool();
    else if (activeTool === 'trial_balance') renderTrialBalanceTool();
    else if (activeTool === 'cash_book') renderCashBookTool();
    else if (activeTool === 'trading') renderTradingTool();
    else if (activeTool === 'pnl') renderPnlTool();
    else if (activeTool === 'balance_sheet') renderBalanceSheetTool();
    else if (activeTool === 'brs') renderBrsTool();
    else if (activeTool === 'depreciation') renderDepreciationTool();
    else if (activeTool === 'ratios') renderRatioTool();
  }

  function bootLab(authContext) {
    if (authContext) window.AccountifyAuthContext = authContext;
    const titleText = i18n ? i18n.t('page.lab.title', 'Practical Accounting Lab') : 'Practical Accounting Lab';
    const subText = i18n ? i18n.t('page.lab.sub', 'Interactive accounting calculators saved to Supabase') : 'Interactive accounting calculators saved to Supabase';
    ui.initAppShell('lab', titleText, subText);
    renderTabs();
    renderActiveTool();
    refreshLabRuns();
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      const authCtx = window.AccountifyAuthContext;
      if (!authCtx || !authCtx.user) {
        showLabStatus('error', 'Please sign in with Supabase to save worksheets.');
        return;
      }
      const captured = captureActiveLabPayload();
      const customTitle = saveTitleInput ? saveTitleInput.value.trim() : '';
      saveBtn.disabled = true;
      const res = await saveAccountingLabRun(authCtx.user.id, {
        toolKey: captured.toolKey,
        title: customTitle || captured.defaultTitle,
        inputPayload: captured.inputPayload,
        outputPayload: captured.outputPayload
      });
      saveBtn.disabled = false;
      if (!res || !res.ok) {
        showLabStatus('error', (res && res.error) || 'Failed to save worksheet to Supabase.');
        return;
      }
      if (saveTitleInput) saveTitleInput.value = '';
      showLabStatus('success', `Saved "${res.run.title}" to Supabase!`);
      await refreshLabRuns();
    });
  }

  document.addEventListener('click', async (e) => {
    const restoreBtn = e.target.closest('[data-restore-lab]');
    if (restoreBtn) {
      const idx = Number(restoreBtn.getAttribute('data-restore-lab'));
      const run = savedRuns[idx];
      if (!run) return;
      const payload = run.input_payload || {};
      if (Array.isArray(payload.journalEntries)) journalEntries = payload.journalEntries;
      if (Array.isArray(payload.tbRows)) tbRows = payload.tbRows;
      if (Array.isArray(payload.cashBookRows)) cashBookRows = payload.cashBookRows;
      activeTool = run.tool_key || activeTool;
      renderTabs();
      renderActiveTool();
      if (payload.fields && workspace) {
        Object.entries(payload.fields).forEach(([id, val]) => {
          const el = document.getElementById(id);
          if (el) el.value = val;
        });
        const submitForm = workspace.querySelector('form');
        if (submitForm) submitForm.dispatchEvent(new Event('submit', { cancelable: true }));
      }
      showLabStatus('success', `Loaded "${run.title}" from Supabase.`);
      return;
    }

    const delBtn = e.target.closest('[data-delete-lab]');
    if (delBtn && window.AccountifyAuthContext && window.AccountifyAuthContext.user) {
      const runId = delBtn.getAttribute('data-delete-lab');
      const res = await deleteAccountingLabRun(window.AccountifyAuthContext.user.id, runId);
      if (!res || !res.ok) {
        showLabStatus('error', (res && res.error) || 'Could not delete saved worksheet.');
        return;
      }
      showLabStatus('success', 'Worksheet deleted from Supabase.');
      await refreshLabRuns();
    }
  });

  window.addEventListener('accountify:language-changed', () => {
    renderTabs();
  });

  window.addEventListener('beforeunload', () => {
    if (labRealtimeCleanup) labRealtimeCleanup();
  });

  if (window.AccountifyAuthContext) {
    bootLab(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => bootLab(e.detail), { once: true });
  }
})();
