/**
 * Accountify AI — Programmatic Accounting Calculation & Format Validator
 * Runs server-side inside Edge Functions (and in unit tests) to verify
 * debit/credit balance, balance sheet equations, GST splits, and structured sections.
 */

export interface AccountingTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface ProgrammaticVerification {
  checked: boolean;
  passed: boolean;
  checks: string[];
  warnings: string[];
}

export function parseAccountingNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  const str = String(raw ?? '').trim();
  if (!str || str === '—' || str === '-' || str === '--' || str.toLowerCase() === 'nil') {
    return null;
  }

  // Handle accounting negatives like "(1,500)" or "-1,500"
  const isParenNegative = /^\([^)]+\)$/.test(str);
  const cleaned = str
    .replace(/^(?:rs\.?|inr|₹)\s*/i, '')
    .replace(/[,()\s]/g, '')
    .replace(/(?:dr\.?|cr\.?)$/i, '')
    .trim();

  if (!/^-?\d+(?:\.\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return isParenNegative ? -Math.abs(num) : num;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function isTotalRowLabel(cell: string): boolean {
  const lower = String(cell || '').trim().toLowerCase();
  return (
    lower === 'total' ||
    lower.startsWith('total ') ||
    lower.includes('grand total') ||
    lower.includes('மொத்தம்')
  );
}

export function validateAccountingTable(table: AccountingTable | null | undefined): ProgrammaticVerification {
  const checks: string[] = [];
  const warnings: string[] = [];

  if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows) || table.rows.length === 0) {
    return { checked: false, passed: true, checks, warnings };
  }

  const headersLower = table.headers.map((h) => String(h || '').toLowerCase());

  // 1. Debit / Credit paired columns check (Journal Entries, Trial Balance, Ledger)
  const drCol = headersLower.findIndex((h) => /\bdr\b|debit|பற்று/.test(h));
  const crCol = headersLower.findIndex((h) => /\bcr\b|credit|வரவு/.test(h));

  if (drCol !== -1 && crCol !== -1 && drCol !== crCol) {
    let drSum = 0;
    let crSum = 0;
    let explicitTotalDr: number | null = null;
    let explicitTotalCr: number | null = null;
    let numericCount = 0;

    for (const row of table.rows) {
      const label = String(row[0] ?? '');
      const drVal = parseAccountingNumber(row[drCol]);
      const crVal = parseAccountingNumber(row[crCol]);

      if (isTotalRowLabel(label) || row.some((c) => isTotalRowLabel(String(c ?? '')))) {
        if (drVal !== null) explicitTotalDr = round2(drVal);
        if (crVal !== null) explicitTotalCr = round2(crVal);
        continue;
      }

      if (drVal !== null) {
        drSum = round2(drSum + drVal);
        numericCount += 1;
      }
      if (crVal !== null) {
        crSum = round2(crSum + crVal);
        numericCount += 1;
      }
    }

    if (numericCount > 0) {
      const drMatchesCr = Math.abs(drSum - crSum) <= 0.05;
      if (drMatchesCr) {
        checks.push(`Debit and Credit columns balance at Rs. ${drSum.toLocaleString('en-IN')}.`);
      } else {
        warnings.push(
          `Debit sum (${drSum.toLocaleString('en-IN')}) does not match Credit sum (${crSum.toLocaleString('en-IN')}). Verify entries or check for missing figures.`
        );
      }

      if (explicitTotalDr !== null && Math.abs(explicitTotalDr - drSum) > 0.05) {
        warnings.push(
          `Reported Debit total (${explicitTotalDr}) differs from line-item sum (${drSum}).`
        );
      }
      if (explicitTotalCr !== null && Math.abs(explicitTotalCr - crSum) > 0.05) {
        warnings.push(
          `Reported Credit total (${explicitTotalCr}) differs from line-item sum (${crSum}).`
        );
      }

      return {
        checked: true,
        passed: warnings.length === 0,
        checks,
        warnings
      };
    }
  }

  // 2. Balance Sheet / Trading / P&L two-sided T-statement check (4 columns: Left Label, Left Amt, Right Label, Right Amt)
  if (table.headers.length >= 4) {
    const leftAmtCol = 1;
    const rightAmtCol = 3;
    const looksLikeTwoSided =
      /liabilit|dr|particular|பொறுப்பு/.test(headersLower[0]) &&
      /asset|cr|particular|சொத்து/.test(headersLower[2]);

    if (looksLikeTwoSided) {
      let leftSum = 0;
      let rightSum = 0;
      let numericCount = 0;

      for (const row of table.rows) {
        const leftLabel = String(row[0] ?? '');
        const rightLabel = String(row[2] ?? '');
        if (isTotalRowLabel(leftLabel) || isTotalRowLabel(rightLabel)) continue;

        const lVal = parseAccountingNumber(row[leftAmtCol]);
        const rVal = parseAccountingNumber(row[rightAmtCol]);
        if (lVal !== null) {
          leftSum = round2(leftSum + lVal);
          numericCount += 1;
        }
        if (rVal !== null) {
          rightSum = round2(rightSum + rVal);
          numericCount += 1;
        }
      }

      if (numericCount > 0) {
        if (Math.abs(leftSum - rightSum) <= 0.05) {
          checks.push(`Statement two sides tally evenly at Rs. ${leftSum.toLocaleString('en-IN')}.`);
        } else {
          warnings.push(
            `Left side sum (${leftSum.toLocaleString('en-IN')}) differs from right side sum (${rightSum.toLocaleString('en-IN')}).`
          );
        }
        return {
          checked: true,
          passed: warnings.length === 0,
          checks,
          warnings
        };
      }
    }
  }

  return { checked: false, passed: true, checks, warnings };
}

export function validateSlmDepreciation(cost: number, scrap: number, years: number): {
  annualDepreciation: number;
  ratePercent: number;
} | null {
  if (!(cost > 0) || scrap < 0 || scrap >= cost || years <= 0) return null;
  const annualDepreciation = round2((cost - scrap) / years);
  const ratePercent = round2((annualDepreciation / cost) * 100);
  return { annualDepreciation, ratePercent };
}

export function validateGstBreakdown(
  baseAmount: number,
  gstRatePercent: number,
  supplyType: 'intra' | 'inter'
): {
  totalGst: number;
  cgst: number;
  sgst: number;
  igst: number;
  invoiceTotal: number;
} | null {
  if (!(baseAmount >= 0) || !(gstRatePercent >= 0)) return null;
  const totalGst = round2((baseAmount * gstRatePercent) / 100);
  if (supplyType === 'intra') {
    const cgst = round2(totalGst / 2);
    const sgst = round2(totalGst - cgst);
    return {
      totalGst,
      cgst,
      sgst,
      igst: 0,
      invoiceTotal: round2(baseAmount + totalGst)
    };
  }
  return {
    totalGst,
    cgst: 0,
    sgst: 0,
    igst: totalGst,
    invoiceTotal: round2(baseAmount + totalGst)
  };
}

export interface SolverResponseShape {
  needsClarification?: boolean;
  questionAnalysis?: string;
  givenInformation?: string[];
  accountingConcept?: string;
  relevantFormula?: string;
  stepByStepCalculation?: string[];
  properAccountingFormat?: AccountingTable | null;
  finalAnswer?: string;
  simpleExplanation?: string;
}

export function validateSolverOutput(solution: SolverResponseShape): ProgrammaticVerification {
  const checks: string[] = [];
  const warnings: string[] = [];

  if (solution.needsClarification) {
    checks.push('Clarification requested because required input data is missing.');
    return { checked: true, passed: true, checks, warnings };
  }

  const requiredStrings: Array<[keyof SolverResponseShape, string]> = [
    ['questionAnalysis', 'Question Analysis'],
    ['accountingConcept', 'Accounting Concept'],
    ['relevantFormula', 'Relevant Formula'],
    ['finalAnswer', 'Final Answer'],
    ['simpleExplanation', 'Simple Explanation']
  ];

  for (const [key, label] of requiredStrings) {
    if (!String(solution[key] ?? '').trim()) {
      warnings.push(`Missing structured section: ${label}.`);
    }
  }

  if (!Array.isArray(solution.givenInformation) || solution.givenInformation.length === 0) {
    warnings.push('Given information list is empty.');
  }
  if (!Array.isArray(solution.stepByStepCalculation) || solution.stepByStepCalculation.length === 0) {
    warnings.push('Step-by-step calculation is empty.');
  }

  const tableCheck = validateAccountingTable(solution.properAccountingFormat);
  checks.push(...tableCheck.checks);
  warnings.push(...tableCheck.warnings);

  if (warnings.length === 0) {
    checks.push('All 8 required accounting solution sections are present.');
  }

  return {
    checked: true,
    passed: warnings.length === 0,
    checks,
    warnings
  };
}
