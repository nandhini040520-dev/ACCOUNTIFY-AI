/**
 * Accountify AI — Deterministic Practical Accounting Calculation Engine
 * Powers all 10 interactive calculators in the Practical Accounting Lab,
 * YouTube embed parsing, and Mock Test evaluation.
 * Designed as pure, side-effect-free logic usable in browser & Node unit tests.
 */

(function (root) {
  function toFiniteNumber(value, fieldLabel = 'Value') {
    if (value === '' || value === null || value === undefined) {
      return { ok: false, error: `${fieldLabel} is required.` };
    }
    const num = Number(value);
    if (!Number.isFinite(num)) {
      return { ok: false, error: `${fieldLabel} must be a valid number.` };
    }
    return { ok: true, value: num };
  }

  function toNonNegativeNumber(value, fieldLabel = 'Value') {
    const parsed = toFiniteNumber(value, fieldLabel);
    if (!parsed.ok) return parsed;
    if (parsed.value < 0) {
      return { ok: false, error: `${fieldLabel} cannot be negative.` };
    }
    return parsed;
  }

  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  // A. Journal Entry Generator
  function generateJournalEntry(input) {
    const date = String(input.date || '').trim() || new Date().toISOString().slice(0, 10);
    const debitAccount = String(input.debitAccount || '').trim();
    const creditAccount = String(input.creditAccount || '').trim();
    const narration = String(input.narration || '').trim() || 'Being transaction recorded in the journal.';
    const debitType = String(input.debitType || 'Real');
    const creditType = String(input.creditType || 'Real');

    if (!debitAccount || !creditAccount) {
      return { ok: false, error: 'Both Debit Account and Credit Account names are required.' };
    }
    if (debitAccount.toLowerCase() === creditAccount.toLowerCase()) {
      return { ok: false, error: 'Debit Account and Credit Account cannot be the same account.' };
    }
    const amtCheck = toFiniteNumber(input.amount, 'Transaction Amount');
    if (!amtCheck.ok) return amtCheck;
    if (amtCheck.value <= 0) {
      return { ok: false, error: 'Transaction Amount must be greater than zero.' };
    }

    const amount = round2(amtCheck.value);
    const rulesEn = {
      Personal: 'Debit the receiver, Credit the giver.',
      Real: 'Debit what comes in, Credit what goes out.',
      Nominal: 'Debit all expenses and losses, Credit all incomes and gains.'
    };
    const rulesTa = {
      Personal: 'ஆள்சார் கணக்கு: பெறுபவரைப் பற்று வை; தருபவரை வரவு வை.',
      Real: 'சொத்து கணக்கு: உள்வருவதைப் பற்று வை; வெளிச்செல்வதை வரவு வை.',
      Nominal: 'பெயரளவு கணக்கு: செலவு/நட்டங்களைப் பற்று வை; வருமானம்/இலாபங்களை வரவு வை.'
    };

    return {
      ok: true,
      entry: {
        date,
        debitAccount,
        creditAccount,
        amount,
        narration,
        debitType,
        creditType
      },
      explanationEn: `${debitAccount} (${debitType} A/c) is debited [${rulesEn[debitType] || rulesEn.Real}] and ${creditAccount} (${creditType} A/c) is credited [${rulesEn[creditType] || rulesEn.Real}].`,
      explanationTa: `${debitAccount} பற்று வைக்கப்படுகிறது (${rulesTa[debitType] || rulesTa.Real}) மற்றும் ${creditAccount} வரவு வைக்கப்படுகிறது (${rulesTa[creditType] || rulesTa.Real}).`
    };
  }

  // B. Ledger Preparation (auto-posts journal entries into T-accounts)
  function prepareLedgersFromJournal(entries) {
    if (!Array.isArray(entries) || entries.length === 0) {
      return { ok: false, error: 'Add at least one valid journal entry to prepare ledger accounts.' };
    }

    const accounts = {};
    function ensureAccount(name) {
      if (!accounts[name]) {
        accounts[name] = { name, debits: [], credits: [], totalDr: 0, totalCr: 0, closingSide: 'Nil', closingBalance: 0 };
      }
      return accounts[name];
    }

    for (const e of entries) {
      const amt = round2(e.amount);
      if (!(amt > 0)) continue;
      const drAcc = ensureAccount(e.debitAccount);
      drAcc.debits.push({ date: e.date, particulars: `To ${e.creditAccount}`, amount: amt });
      drAcc.totalDr = round2(drAcc.totalDr + amt);

      const crAcc = ensureAccount(e.creditAccount);
      crAcc.credits.push({ date: e.date, particulars: `By ${e.debitAccount}`, amount: amt });
      crAcc.totalCr = round2(crAcc.totalCr + amt);
    }

    const ledgerList = Object.values(accounts).map((acc) => {
      const diff = round2(acc.totalDr - acc.totalCr);
      if (diff > 0) {
        acc.closingSide = 'Debit';
        acc.closingBalance = diff;
      } else if (diff < 0) {
        acc.closingSide = 'Credit';
        acc.closingBalance = Math.abs(diff);
      } else {
        acc.closingSide = 'Settled';
        acc.closingBalance = 0;
      }
      acc.grandTotal = Math.max(acc.totalDr, acc.totalCr);
      return acc;
    });

    return { ok: true, ledgers: ledgerList };
  }

  // C. Trial Balance
  function computeTrialBalance(rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return { ok: false, error: 'Add at least one ledger balance row.' };
    }

    let totalDebit = 0;
    let totalCredit = 0;
    const normalized = [];

    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const name = String(r.account || '').trim();
      if (!name) {
        return { ok: false, error: `Row ${i + 1}: Account name is required.` };
      }
      const amtCheck = toNonNegativeNumber(r.amount, `Row ${i + 1} (${name}) amount`);
      if (!amtCheck.ok) return amtCheck;
      const side = r.side === 'Credit' ? 'Credit' : 'Debit';
      const amt = round2(amtCheck.value);
      if (side === 'Debit') totalDebit = round2(totalDebit + amt);
      else totalCredit = round2(totalCredit + amt);
      normalized.push({ account: name, side, amount: amt });
    }

    const difference = round2(Math.abs(totalDebit - totalCredit));
    return {
      ok: true,
      rows: normalized,
      totalDebit,
      totalCredit,
      isTallied: difference === 0,
      difference,
      messageEn: difference === 0
        ? `Trial Balance tallied cleanly at Rs. ${totalDebit.toLocaleString()}.`
        : `Trial Balance shows a difference of Rs. ${difference.toLocaleString()} (Debit Rs. ${totalDebit.toLocaleString()} vs Credit Rs. ${totalCredit.toLocaleString()}).`,
      messageTa: difference === 0
        ? `இருப்பாய்வு ரூ. ${totalDebit.toLocaleString()} எனச் சரியாகச் சமன் செய்யப்பட்டது.`
        : `இருப்பாய்வில் ரூ. ${difference.toLocaleString()} வேறுபாடு உள்ளது.`
    };
  }

  // D. Cash Book (Three-Column: Cash, Bank, Discount)
  function computeCashBook(rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return { ok: false, error: 'Add at least one cash or bank transaction.' };
    }

    let cashDr = 0;
    let cashCr = 0;
    let bankDr = 0;
    let bankCr = 0;
    let discountAllowed = 0;
    let discountReceived = 0;

    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      if (!String(r.particulars || '').trim()) {
        return { ok: false, error: `Row ${i + 1}: Particulars description is required.` };
      }
      const cashCheck = toNonNegativeNumber(r.cash ?? 0, `Row ${i + 1} Cash`);
      const bankCheck = toNonNegativeNumber(r.bank ?? 0, `Row ${i + 1} Bank`);
      const discCheck = toNonNegativeNumber(r.discount ?? 0, `Row ${i + 1} Discount`);
      if (!cashCheck.ok) return cashCheck;
      if (!bankCheck.ok) return bankCheck;
      if (!discCheck.ok) return discCheck;

      if (r.type === 'Receipt') {
        cashDr = round2(cashDr + cashCheck.value);
        bankDr = round2(bankDr + bankCheck.value);
        discountAllowed = round2(discountAllowed + discCheck.value);
      } else {
        cashCr = round2(cashCr + cashCheck.value);
        bankCr = round2(bankCr + bankCheck.value);
        discountReceived = round2(discountReceived + discCheck.value);
      }
    }

    return {
      ok: true,
      cashReceipts: cashDr,
      cashPayments: cashCr,
      closingCashBalance: round2(cashDr - cashCr),
      bankReceipts: bankDr,
      bankPayments: bankCr,
      closingBankBalance: round2(bankDr - bankCr),
      discountAllowed,
      discountReceived
    };
  }

  // E. Trading Account
  function computeTradingAccount(input) {
    const fields = [
      ['openingStock', 'Opening Stock'],
      ['purchases', 'Purchases'],
      ['purchaseReturns', 'Purchase Returns'],
      ['directExpenses', 'Direct Expenses (Wages / Carriage Inwards)'],
      ['sales', 'Sales'],
      ['salesReturns', 'Sales Returns'],
      ['closingStock', 'Closing Stock']
    ];
    const v = {};
    for (const [k, label] of fields) {
      const chk = toNonNegativeNumber(input[k] ?? 0, label);
      if (!chk.ok) return chk;
      v[k] = round2(chk.value);
    }
    if (v.purchaseReturns > v.purchases) {
      return { ok: false, error: 'Purchase Returns cannot exceed total Purchases.' };
    }
    if (v.salesReturns > v.sales) {
      return { ok: false, error: 'Sales Returns cannot exceed total Sales.' };
    }

    const netPurchases = round2(v.purchases - v.purchaseReturns);
    const netSales = round2(v.sales - v.salesReturns);
    const debitTotalBeforeProfit = round2(v.openingStock + netPurchases + v.directExpenses);
    const creditTotal = round2(netSales + v.closingStock);
    const diff = round2(creditTotal - debitTotalBeforeProfit);
    const cogs = round2(v.openingStock + netPurchases + v.directExpenses - v.closingStock);

    return {
      ok: true,
      netPurchases,
      netSales,
      cogs,
      debitTotalBeforeProfit,
      creditTotal,
      isGrossProfit: diff >= 0,
      grossAmount: Math.abs(diff),
      accountTotal: Math.max(debitTotalBeforeProfit, creditTotal)
    };
  }

  // F. Profit and Loss Account
  function computeProfitAndLoss(input) {
    const fields = [
      ['grossProfit', 'Gross Profit (enter 0 if Gross Loss)'],
      ['grossLoss', 'Gross Loss'],
      ['otherIncome', 'Indirect Incomes'],
      ['salariesRent', 'Salaries & Rent'],
      ['adminSelling', 'Office & Selling Expenses'],
      ['depreciation', 'Depreciation'],
      ['badDebts', 'Bad Debts / Finance Charges']
    ];
    const v = {};
    for (const [k, label] of fields) {
      const chk = toNonNegativeNumber(input[k] ?? 0, label);
      if (!chk.ok) return chk;
      v[k] = round2(chk.value);
    }

    const totalCredits = round2(v.grossProfit + v.otherIncome);
    const totalIndirectExpenses = round2(v.salariesRent + v.adminSelling + v.depreciation + v.badDebts);
    const totalDebits = round2(v.grossLoss + totalIndirectExpenses);
    const diff = round2(totalCredits - totalDebits);

    return {
      ok: true,
      totalCredits,
      totalIndirectExpenses,
      totalDebits,
      isNetProfit: diff >= 0,
      netAmount: Math.abs(diff),
      accountTotal: Math.max(totalCredits, totalDebits)
    };
  }

  // G. Balance Sheet
  function computeBalanceSheet(input) {
    const fields = [
      ['capital', 'Opening Capital'],
      ['netProfit', 'Net Profit (add)'],
      ['drawings', 'Drawings (less)'],
      ['longTermLiabilities', 'Long-Term Loans / Liabilities'],
      ['currentLiabilities', 'Current Liabilities (Creditors, Outstanding)'],
      ['fixedAssets', 'Fixed Assets (Gross)'],
      ['lessDepreciation', 'Less: Depreciation'],
      ['investments', 'Investments'],
      ['currentAssets', 'Current Assets (Cash, Bank, Debtors, Stock)']
    ];
    const v = {};
    for (const [k, label] of fields) {
      const chk = toNonNegativeNumber(input[k] ?? 0, label);
      if (!chk.ok) return chk;
      v[k] = round2(chk.value);
    }
    if (v.lessDepreciation > v.fixedAssets) {
      return { ok: false, error: 'Depreciation cannot exceed Gross Fixed Assets.' };
    }

    const closingCapital = round2(v.capital + v.netProfit - v.drawings);
    const totalLiabilities = round2(closingCapital + v.longTermLiabilities + v.currentLiabilities);
    const netFixedAssets = round2(v.fixedAssets - v.lessDepreciation);
    const totalAssets = round2(netFixedAssets + v.investments + v.currentAssets);
    const difference = round2(Math.abs(totalAssets - totalLiabilities));

    return {
      ok: true,
      closingCapital,
      netFixedAssets,
      totalLiabilities,
      totalAssets,
      isTallied: difference === 0,
      difference
    };
  }

  // H. Bank Reconciliation Statement (BRS)
  function computeBRS(input) {
    const baseMode = input.startingBase === 'passbook' ? 'passbook' : 'cashbook';
    const fields = [
      ['startingBalance', 'Starting Balance'],
      ['chequesIssuedNotPresented', 'Cheques Issued but Not Presented'],
      ['chequesDepositedNotCleared', 'Cheques Deposited but Not Cleared'],
      ['directCustomerDeposits', 'Direct Deposits by Customers into Bank'],
      ['bankInterestCredited', 'Interest Credited by Bank'],
      ['bankChargesDebited', 'Bank Charges / Commission Debited']
    ];
    const v = {};
    for (const [k, label] of fields) {
      const chk = toFiniteNumber(input[k] ?? 0, label);
      if (!chk.ok) return chk;
      if (k !== 'startingBalance' && chk.value < 0) {
        return { ok: false, error: `${label} cannot be negative.` };
      }
      v[k] = round2(chk.value);
    }

    let addItems = [];
    let lessItems = [];

    if (baseMode === 'cashbook') {
      addItems = [
        { label: 'Cheques issued but not yet presented for payment', amount: v.chequesIssuedNotPresented },
        { label: 'Direct deposits by customers into bank', amount: v.directCustomerDeposits },
        { label: 'Interest credited by bank', amount: v.bankInterestCredited }
      ];
      lessItems = [
        { label: 'Cheques deposited but not yet cleared', amount: v.chequesDepositedNotCleared },
        { label: 'Bank charges / commission debited by bank', amount: v.bankChargesDebited }
      ];
    } else {
      // Starting from Pass Book favourable balance -> reverse sign logic to arrive at Cash Book balance
      addItems = [
        { label: 'Cheques deposited but not yet cleared', amount: v.chequesDepositedNotCleared },
        { label: 'Bank charges / commission debited by bank', amount: v.bankChargesDebited }
      ];
      lessItems = [
        { label: 'Cheques issued but not yet presented for payment', amount: v.chequesIssuedNotPresented },
        { label: 'Direct deposits by customers into bank', amount: v.directCustomerDeposits },
        { label: 'Interest credited by bank', amount: v.bankInterestCredited }
      ];
    }

    const totalAdd = round2(addItems.reduce((sum, item) => sum + item.amount, 0));
    const totalLess = round2(lessItems.reduce((sum, item) => sum + item.amount, 0));
    const reconciledBalance = round2(v.startingBalance + totalAdd - totalLess);

    return {
      ok: true,
      startingBase: baseMode,
      targetLabel: baseMode === 'cashbook' ? 'Balance as per Pass Book' : 'Balance as per Cash Book',
      startingBalance: v.startingBalance,
      addItems: addItems.filter((i) => i.amount > 0),
      lessItems: lessItems.filter((i) => i.amount > 0),
      totalAdd,
      totalLess,
      reconciledBalance
    };
  }

  // I. Depreciation Calculator (SLM & WDV)
  function computeDepreciationSchedule(input) {
    const method = input.method === 'WDV' ? 'WDV' : 'SLM';
    const costChk = toFiniteNumber(input.assetCost, 'Asset Cost');
    const scrapChk = toNonNegativeNumber(input.scrapValue ?? 0, 'Scrap / Residual Value');
    const yearsChk = toFiniteNumber(input.usefulLife, 'Useful Life (Years)');
    if (!costChk.ok) return costChk;
    if (!scrapChk.ok) return scrapChk;
    if (!yearsChk.ok) return yearsChk;

    if (costChk.value <= 0) return { ok: false, error: 'Asset Cost must be greater than zero.' };
    if (scrapChk.value >= costChk.value) {
      return { ok: false, error: 'Scrap Value must be less than Asset Cost.' };
    }
    const years = Math.floor(yearsChk.value);
    if (years < 1 || years > 30) {
      return { ok: false, error: 'Useful Life must be between 1 and 30 years.' };
    }

    const cost = round2(costChk.value);
    const scrap = round2(scrapChk.value);
    let ratePct = 0;

    if (method === 'WDV') {
      const rateChk = toFiniteNumber(input.ratePercent, 'WDV Depreciation Rate (%)');
      if (!rateChk.ok) return rateChk;
      if (rateChk.value <= 0 || rateChk.value >= 100) {
        return { ok: false, error: 'WDV Depreciation Rate must be between 0.01% and 99.99%.' };
      }
      ratePct = round2(rateChk.value);
    } else {
      ratePct = round2((((cost - scrap) / years) / cost) * 100);
    }

    const schedule = [];
    let openingWdv = cost;
    let totalDepreciation = 0;

    for (let yr = 1; yr <= years; yr += 1) {
      const annualDep = method === 'SLM'
        ? round2((cost - scrap) / years)
        : round2(openingWdv * (ratePct / 100));
      const closingWdv = round2(Math.max(0, openingWdv - annualDep));
      schedule.push({
        year: yr,
        openingWdv,
        depreciation: annualDep,
        closingWdv
      });
      totalDepreciation = round2(totalDepreciation + annualDep);
      openingWdv = closingWdv;
    }

    return {
      ok: true,
      method,
      assetCost: cost,
      scrapValue: scrap,
      usefulLife: years,
      effectiveRatePercent: ratePct,
      yearOneDepreciation: schedule[0].depreciation,
      totalDepreciation,
      finalBookValue: schedule[schedule.length - 1].closingWdv,
      schedule
    };
  }

  // J. Ratio Analysis
  function computeFinancialRatios(input) {
    const keys = [
      ['currentAssets', 'Current Assets'],
      ['inventory', 'Inventory / Stock'],
      ['currentLiabilities', 'Current Liabilities'],
      ['totalDebt', 'Total Debt'],
      ['shareholdersEquity', 'Shareholders Equity'],
      ['netSales', 'Net Sales'],
      ['grossProfit', 'Gross Profit'],
      ['netProfit', 'Net Profit'],
      ['cogs', 'Cost of Goods Sold (COGS)'],
      ['averageInventory', 'Average Inventory']
    ];
    const v = {};
    for (const [k, label] of keys) {
      const chk = toNonNegativeNumber(input[k] ?? 0, label);
      if (!chk.ok) return chk;
      v[k] = round2(chk.value);
    }

    const liquidAssets = round2(Math.max(0, v.currentAssets - v.inventory));
    const currentRatio = v.currentLiabilities > 0 ? round2(v.currentAssets / v.currentLiabilities) : null;
    const quickRatio = v.currentLiabilities > 0 ? round2(liquidAssets / v.currentLiabilities) : null;
    const debtEquityRatio = v.shareholdersEquity > 0 ? round2(v.totalDebt / v.shareholdersEquity) : null;
    const grossProfitRatio = v.netSales > 0 ? round2((v.grossProfit / v.netSales) * 100) : null;
    const netProfitRatio = v.netSales > 0 ? round2((v.netProfit / v.netSales) * 100) : null;
    const inventoryTurnover = v.averageInventory > 0 ? round2(v.cogs / v.averageInventory) : null;

    return {
      ok: true,
      ratios: [
        {
          name: 'Current Ratio',
          formula: 'Current Assets / Current Liabilities',
          value: currentRatio !== null ? `${currentRatio.toFixed(2)} : 1` : 'N/A (Current Liabilities = 0)',
          benchmark: 'Ideal benchmark: 2 : 1',
          healthy: currentRatio !== null && currentRatio >= 1.5
        },
        {
          name: 'Quick (Acid-Test) Ratio',
          formula: '(Current Assets − Inventory) / Current Liabilities',
          value: quickRatio !== null ? `${quickRatio.toFixed(2)} : 1` : 'N/A (Current Liabilities = 0)',
          benchmark: 'Ideal benchmark: 1 : 1',
          healthy: quickRatio !== null && quickRatio >= 1.0
        },
        {
          name: 'Debt-to-Equity Ratio',
          formula: 'Total Debt / Shareholders Equity',
          value: debtEquityRatio !== null ? `${debtEquityRatio.toFixed(2)} : 1` : 'N/A (Equity = 0)',
          benchmark: 'Lower leverage (< 2 : 1) reduces solvency risk',
          healthy: debtEquityRatio !== null && debtEquityRatio <= 2.0
        },
        {
          name: 'Gross Profit Ratio',
          formula: '(Gross Profit / Net Sales) × 100',
          value: grossProfitRatio !== null ? `${grossProfitRatio.toFixed(2)}%` : 'N/A (Net Sales = 0)',
          benchmark: 'Measures core trading margin',
          healthy: grossProfitRatio !== null && grossProfitRatio >= 20
        },
        {
          name: 'Net Profit Ratio',
          formula: '(Net Profit / Net Sales) × 100',
          value: netProfitRatio !== null ? `${netProfitRatio.toFixed(2)}%` : 'N/A (Net Sales = 0)',
          benchmark: 'Measures overall profitability after all expenses',
          healthy: netProfitRatio !== null && netProfitRatio >= 10
        },
        {
          name: 'Inventory Turnover Ratio',
          formula: 'Cost of Goods Sold / Average Inventory',
          value: inventoryTurnover !== null ? `${inventoryTurnover.toFixed(2)} times` : 'N/A (Avg Inventory = 0)',
          benchmark: 'Higher turnover reflects faster stock movement',
          healthy: inventoryTurnover !== null && inventoryTurnover >= 4
        }
      ]
    };
  }

  // YouTube Embed URL Parser (validates and normalizes YouTube URLs safely)
  function parseYouTubeEmbedUrl(rawUrl) {
    const str = String(rawUrl || '').trim();
    if (!str) return { valid: false, videoId: '', embedUrl: '' };

    try {
      const parsed = new URL(str);
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
      let videoId = '';

      if (host === 'youtu.be') {
        videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
      } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
        if (parsed.pathname === '/watch') {
          videoId = parsed.searchParams.get('v') || '';
        } else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
          videoId = parsed.pathname.split('/')[2] || '';
        }
      }

      if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
        return { valid: false, videoId: '', embedUrl: '' };
      }

      return {
        valid: true,
        videoId,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        watchUrl: `https://www.youtube.com/watch?v=${videoId}`
      };
    } catch (_) {
      return { valid: false, videoId: '', embedUrl: '' };
    }
  }

  // Mock Test Evaluation Engine
  function gradeMockTest(questions, userAnswers) {
    const list = Array.isArray(questions) ? questions : [];
    const answersMap = userAnswers || {};
    let score = 0;
    let totalMarks = 0;
    let correctCount = 0;

    const breakdown = list.map((q) => {
      const marks = Number(q.marks || 1);
      totalMarks += marks;
      const givenRaw = answersMap[q.id];
      const expectedNorm = String(q.correct_answer ?? '').trim().toLowerCase();
      const givenNorm = String(givenRaw ?? '').trim().toLowerCase();
      const isCorrect = Boolean(givenNorm) && givenNorm === expectedNorm;

      if (isCorrect) {
        score += marks;
        correctCount += 1;
      }

      return {
        questionId: q.id,
        questionType: q.question_type,
        givenAnswer: givenRaw ?? '',
        correctAnswer: q.correct_answer,
        isCorrect,
        marksAwarded: isCorrect ? marks : 0,
        maxMarks: marks
      };
    });

    const percentage = totalMarks > 0 ? round2((score / totalMarks) * 100) : 0;
    return {
      score: round2(score),
      totalMarks: round2(totalMarks),
      correctCount,
      totalQuestions: list.length,
      percentage,
      breakdown
    };
  }

  const api = {
    generateJournalEntry,
    prepareLedgersFromJournal,
    computeTrialBalance,
    computeCashBook,
    computeTradingAccount,
    computeProfitAndLoss,
    computeBalanceSheet,
    computeBRS,
    computeDepreciationSchedule,
    computeFinancialRatios,
    parseYouTubeEmbedUrl,
    gradeMockTest
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.AccountifyEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
