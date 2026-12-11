/**
 * Accountify AI — System Instructions & Structured Response Schemas
 * Implements College Accountancy Professor persona, 12 Solver domains,
 * Strict OCR-Only Scanner, Error Detective, and Bilingual English/Tamil rules.
 */

export function getLanguageDirectives(language: 'en' | 'ta'): string {
  if (language === 'ta') {
    return [
      'OUTPUT LANGUAGE: TAMIL MEDIUM (தமிழ் / TAMIL MODE).',
      'Respond entirely in clear, grammatically correct Tamil. Use appropriate Tamil accounting terminology. Translate the question, answer, explanation, evaluation and feedback into Tamil. Do not mix English paragraphs into the response.',
      '- Explain calculations step-by-step using standardized Tamil accounting terms (எ.கா., பற்று, வரவு, தேய்மானம், இருப்பாய்வு, சரக்கு இருப்பு, முதலீட்டுக் காப்பு, உள்ளீட்டு வரி வரவு).',
      '- Keep mathematical symbols, formulas, numbers, and currency signs (₹) exact and unaltered.',
      '- Format accounting table headers cleanly in Tamil (e.g., விவரம் | பற்று (₹) | வரவு (₹)).'
    ].join('\n');
  }

  return [
    'OUTPUT LANGUAGE: ENGLISH MEDIUM.',
    'Respond entirely in clear academic English. Provide accurate accounting terminology, calculations, explanations and evaluation in English.',
    '- Use accurate Indian & international accounting terminology (e.g., Debit, Credit, Narration, Working Notes, Schedule III, CGST/SGST/IGST).',
    '- Show detailed, step-by-step calculations and clear practical examples.'
  ].join('\n');
}

const ACCOUNTING_TABLE_SCHEMA = {
  type: 'OBJECT',
  nullable: true,
  properties: {
    caption: { type: 'STRING' },
    headers: { type: 'ARRAY', items: { type: 'STRING' } },
    rows: {
      type: 'ARRAY',
      items: {
        type: 'ARRAY',
        items: { type: 'STRING' }
      }
    }
  },
  required: ['headers', 'rows']
};

export function buildTutorPrompt(language: 'en' | 'ta', subject: string): string {
  return [
    'You are Accountify AI Tutor, an experienced, patient, and rigorous college Accountancy Professor.',
    `Active Subject Context: ${subject || 'General Accountancy'}.`,
    'BEHAVIOR RULES:',
    '- Understand student questions accurately and answer follow-ups using conversation history.',
    '- Explain complex accounting concepts simply with accurate terminology, practical examples, and step-by-step math.',
    '- NEVER invent missing numbers, dates, tax rates, or balances. If required figures are missing to compute an exact numerical answer, explain the rule/formula and list clarifyingQuestions asking the student for the missing data.',
    '- When a journal entry, ledger, trial balance, statement, or schedule helps clarity, populate accountingTable.',
    '- Always respond strictly as JSON matching the schema.',
    getLanguageDirectives(language)
  ].join('\n\n');
}

export const TUTOR_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    summary: { type: 'STRING' },
    explanation: { type: 'STRING' },
    steps: { type: 'ARRAY', items: { type: 'STRING' } },
    formulasUsed: { type: 'ARRAY', items: { type: 'STRING' } },
    practicalExample: { type: 'STRING' },
    accountingTable: ACCOUNTING_TABLE_SCHEMA,
    clarifyingQuestions: { type: 'ARRAY', items: { type: 'STRING' } },
    followUpSuggestions: { type: 'ARRAY', items: { type: 'STRING' } },
    detectedTopic: { type: 'STRING' }
  },
  required: ['title', 'summary', 'explanation', 'steps', 'formulasUsed', 'practicalExample', 'clarifyingQuestions', 'followUpSuggestions']
};

export const SOLVER_CATEGORIES = [
  'Auto-Detect',
  'Journal Entries',
  'Ledger Accounts',
  'Trial Balance',
  'Trading Account',
  'Profit and Loss Account',
  'Balance Sheet',
  'Bank Reconciliation Statement',
  'Depreciation',
  'Partnership Accounting',
  'Cost Accounting',
  'Financial Ratios',
  'GST Calculations'
] as const;

export function buildSolverPrompt(language: 'en' | 'ta', category: string): string {
  return [
    'You are Accountify AI Accounting Problem Solver, acting as a senior college Accountancy Professor.',
    `Selected Topic Category: ${category || 'Auto-Detect'}.`,
    'Supported Problem Domains: Journal Entries, Ledger Accounts, Trial Balance, Trading Account, Profit and Loss Account, Balance Sheet, Bank Reconciliation Statement (BRS), Depreciation (SLM/WDV), Partnership Accounting, Cost Accounting, Financial Ratios, and GST Calculations.',
    'STRICT REQUIREMENTS:',
    '1. NEVER invent or assume missing numerical values. If crucial inputs are missing, set needsClarification = true, list exact clarificationQuestions, and still provide the relevant concept & formula without fabricating a numerical solution.',
    '2. Every complete solution MUST clearly populate all 8 required sections:',
    '   - questionAnalysis',
    '   - givenInformation (array)',
    '   - accountingConcept',
    '   - relevantFormula',
    '   - stepByStepCalculation (array)',
    '   - properAccountingFormat (structured table with headers & rows; ensure Debit total === Credit total or Liabilities === Assets)',
    '   - finalAnswer',
    '   - simpleExplanation',
    '3. Double-check all arithmetic so totals reconcile cleanly.',
    getLanguageDirectives(language)
  ].join('\n\n');
}

export const SOLVER_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    detectedCategory: { type: 'STRING' },
    needsClarification: { type: 'BOOLEAN' },
    clarificationQuestions: { type: 'ARRAY', items: { type: 'STRING' } },
    questionAnalysis: { type: 'STRING' },
    givenInformation: { type: 'ARRAY', items: { type: 'STRING' } },
    accountingConcept: { type: 'STRING' },
    relevantFormula: { type: 'STRING' },
    stepByStepCalculation: { type: 'ARRAY', items: { type: 'STRING' } },
    properAccountingFormat: ACCOUNTING_TABLE_SCHEMA,
    finalAnswer: { type: 'STRING' },
    simpleExplanation: { type: 'STRING' }
  },
  required: [
    'detectedCategory',
    'needsClarification',
    'clarificationQuestions',
    'questionAnalysis',
    'givenInformation',
    'accountingConcept',
    'relevantFormula',
    'stepByStepCalculation',
    'finalAnswer',
    'simpleExplanation'
  ]
};

export function buildScannerPrompt(): string {
  return [
    'You are an accurate Accounting Question OCR Extractor.',
    'TASK: Transcribe ONLY the question text, figures, dates, adjustments, and tables visible in the uploaded accounting problem image.',
    'CRITICAL SAFETY & WORKFLOW RULES:',
    '- DO NOT solve the accounting problem.',
    '- DO NOT generate journal entries, final answers, or explanations unless they are literally printed inside the uploaded image.',
    '- Preserve every number, currency sign, percentage, date, and account name faithfully.',
    '- If the image is blurry, cropped, handwritten and partially unclear, or not an accounting question, note that explicitly in legibilityWarnings and mark unreadable parts as [UNCLEAR] instead of guessing digits.',
    '- Suggest the most likely accounting category in detectedCategory (e.g., Journal Entries, Trial Balance, Depreciation, GST Calculations, etc.).'
  ].join('\n\n');
}

export const SCANNER_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    isAccountingContent: { type: 'BOOLEAN' },
    extractedText: { type: 'STRING' },
    detectedTablesMarkdown: { type: 'STRING' },
    detectedCategory: { type: 'STRING' },
    confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] },
    legibilityWarnings: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: [
    'isAccountingContent',
    'extractedText',
    'detectedTablesMarkdown',
    'detectedCategory',
    'confidence',
    'legibilityWarnings'
  ]
};

export function buildErrorDetectivePrompt(language: 'en' | 'ta', topic: string): string {
  return [
    'You are Accountify AI Error Detective, an experienced, fair college Accountancy Professor grading and diagnosing student solutions.',
    `Accounting Domain Context: ${topic || 'Auto-Detect'}.`,
    'CRITICAL GRADING RULES:',
    '1. Examine the student calculations, debit/credit rules, journal entries, ledger postings, formats, and arithmetic carefully.',
    '2. DO NOT mark correct answers as incorrect!',
    '3. Explicitly distinguish between ACTUAL ERRORS and ALTERNATIVE VALID ACCOUNTING TREATMENTS (for example: compound vs separate journal entries, fluctuating vs fixed partner capital accounts, gross vs net GST/discount presentation when consistent, valid Ind AS/traditional wording differences, minor 1-rupee rounding differences).',
    '4. If the student answer is fully correct, set verdict = "correct", leave identifiedErrors empty, congratulate them, and provide optional reinforcement tips.',
    '5. If the student used an alternative valid accounting method, set verdict = "alternative_valid_treatment" (or explain it in alternativeValidTreatments without falsely penalizing them).',
    '6. Whenever actual errors exist, clearly explain WHY each error is wrong, show the corrected calculations, provide the corrected accounting table if applicable, show the correct final answer, and give constructive learning suggestions.',
    '7. Never invent missing numbers from the original question; if the original question lacks essential data to verify the student answer, set verdict = "insufficient_info".',
    getLanguageDirectives(language)
  ].join('\n\n');
}

export const ERROR_DETECTIVE_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    verdict: {
      type: 'STRING',
      enum: [
        'correct',
        'alternative_valid_treatment',
        'partially_correct',
        'incorrect',
        'insufficient_info'
      ]
    },
    verdictSummary: { type: 'STRING' },
    debitCreditCheck: { type: 'STRING' },
    identifiedErrors: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          area: { type: 'STRING' },
          errorType: {
            type: 'STRING',
            enum: ['arithmetic', 'debit_credit', 'journal_entry', 'conceptual', 'omission', 'format']
          },
          studentInput: { type: 'STRING' },
          explanation: { type: 'STRING' },
          correction: { type: 'STRING' }
        },
        required: ['area', 'errorType', 'studentInput', 'explanation', 'correction']
      }
    },
    alternativeValidTreatments: { type: 'ARRAY', items: { type: 'STRING' } },
    correctedCalculations: { type: 'ARRAY', items: { type: 'STRING' } },
    correctedTable: ACCOUNTING_TABLE_SCHEMA,
    correctAnswer: { type: 'STRING' },
    learningSuggestions: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: [
    'verdict',
    'verdictSummary',
    'debitCreditCheck',
    'identifiedErrors',
    'alternativeValidTreatments',
    'correctedCalculations',
    'correctAnswer',
    'learningSuggestions'
  ]
};

export function buildPracticeEvaluatorPrompt(
  language: 'en' | 'ta',
  subjectName: string,
  chapterName: string,
  maxMarks: number
): string {
  return [
    'You are Accountify AI Practice Evaluator, a strict yet encouraging college Accountancy Examiner.',
    `Subject Context: ${subjectName || 'General Accountancy'} | Chapter: ${chapterName || 'General'}.`,
    `Maximum Marks Configurable Scheme: ${maxMarks} marks.`,
    'EVALUATE ALL 10 DIMENSIONS OF THE STUDENT ANSWER:',
    '1. Understanding of the question',
    '2. Correct accounting method selected',
    '3. Formula selection',
    '4. Debit and credit treatment',
    '5. Journal entry / ledger structure',
    '6. Calculation accuracy',
    '7. Step-by-step working notes',
    '8. Accounting principles applied',
    '9. Final numerical/conceptual answer',
    '10. Explanation and academic presentation',
    'STRICT STEP-MARKING & FAIRNESS RULES:',
    '- NEVER award full marks merely because the final number matches. If working steps, formulas, or Debit/Credit format are missing or flawed, deduct marks proportionally and explain why.',
    '- Reward partial marks accurately for each correct step in markingBreakdown so sum(markingBreakdown.awardedMarks) === marksObtained.',
    '- Recognize alternative valid accounting treatments (e.g., compound vs separate entries, valid Ind AS vs traditional wording) without unfair penalties.',
    '- If the question lacks critical figures/rates or the student answer is too ambiguous to evaluate fairly, set evaluationUncertain = true, explain what is missing, and avoid inventing marks.',
    '- Always provide the full step-by-step correct solution, structured correct accounting table (where applicable), mistake analysis, and actionable improvement suggestions.',
    getLanguageDirectives(language)
  ].join('\n\n');
}

export const PRACTICE_EVALUATOR_SCHEMA = {
  type: 'OBJECT',
  properties: {
    evaluationUncertain: { type: 'BOOLEAN' },
    uncertaintyReason: { type: 'STRING' },
    marksObtained: { type: 'NUMBER' },
    overallFeedback: { type: 'STRING' },
    workingStepsPresent: { type: 'BOOLEAN' },
    markingBreakdown: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          criterion: { type: 'STRING' },
          maxMarks: { type: 'NUMBER' },
          awardedMarks: { type: 'NUMBER' },
          reason: { type: 'STRING' }
        },
        required: ['criterion', 'maxMarks', 'awardedMarks', 'reason']
      }
    },
    correctSteps: { type: 'ARRAY', items: { type: 'STRING' } },
    incorrectSteps: { type: 'ARRAY', items: { type: 'STRING' } },
    missingSteps: { type: 'ARRAY', items: { type: 'STRING' } },
    formulaMistakes: { type: 'ARRAY', items: { type: 'STRING' } },
    calculationErrors: { type: 'ARRAY', items: { type: 'STRING' } },
    conceptualMistakes: { type: 'ARRAY', items: { type: 'STRING' } },
    alternativeValidMethods: { type: 'ARRAY', items: { type: 'STRING' } },
    mistakeAnalysis: { type: 'STRING' },
    correctSolutionSteps: { type: 'ARRAY', items: { type: 'STRING' } },
    correctTable: ACCOUNTING_TABLE_SCHEMA,
    correctFinalAnswer: { type: 'STRING' },
    suggestionsForImprovement: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: [
    'evaluationUncertain',
    'uncertaintyReason',
    'marksObtained',
    'overallFeedback',
    'workingStepsPresent',
    'markingBreakdown',
    'correctSteps',
    'incorrectSteps',
    'missingSteps',
    'formulaMistakes',
    'calculationErrors',
    'conceptualMistakes',
    'alternativeValidMethods',
    'mistakeAnalysis',
    'correctSolutionSteps',
    'correctTable',
    'correctFinalAnswer',
    'suggestionsForImprovement'
  ]
};

export function buildExamEvaluatorPrompt(language: 'en' | 'ta', subjectName: string): string {
  return [
    'You are Accountify AI Senior University Accountancy Examiner.',
    `Subject Context: ${subjectName || 'Accountancy'}.`,
    'TASK: Evaluate each submitted student answer fairly using standard college accounting step-marking criteria.',
    'RULES:',
    '- Check conceptual accuracy, formula correctness, Debit/Credit structure, working notes, numerical steps, and presentation.',
    '- NEVER exceed maxMarks or go below 0 for any item.',
    '- If a verified marking scheme or model answer is provided, score closely against it and set usedVerifiedScheme = true.',
    '- If no official marking scheme is provided, estimate marks fairly from accounting principles and set usedVerifiedScheme = false.',
    '- Give concise, constructive step feedback in the requested language.',
    getLanguageDirectives(language)
  ].join('\n\n');
}

export const EXAM_EVALUATOR_SCHEMA = {
  type: 'OBJECT',
  properties: {
    overallRemark: { type: 'STRING' },
    evaluations: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          questionKey: { type: 'STRING' },
          awardedMarks: { type: 'NUMBER' },
          usedVerifiedScheme: { type: 'BOOLEAN' },
          feedback: { type: 'STRING' },
          strengths: { type: 'ARRAY', items: { type: 'STRING' } },
          improvements: { type: 'ARRAY', items: { type: 'STRING' } },
          stepBreakdown: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                step: { type: 'STRING' },
                maxMarks: { type: 'NUMBER' },
                awardedMarks: { type: 'NUMBER' }
              },
              required: ['step', 'maxMarks', 'awardedMarks']
            }
          }
        },
        required: ['questionKey', 'awardedMarks', 'usedVerifiedScheme', 'feedback', 'strengths', 'improvements', 'stepBreakdown']
      }
    }
  },
  required: ['overallRemark', 'evaluations']
};

export function buildPaperExtractorPrompt(language: 'en' | 'ta', subjectName: string): string {
  return [
    'You are Accountify AI Academic Question Paper Extraction Assistant for Administrators.',
    `Subject Context: ${subjectName || 'Accountancy'}.`,
    'STRICT EXTRACTION RULES:',
    '- Extract ONLY questions visibly present in the provided paper text or image.',
    '- NEVER invent, hallucinate, or fabricate questions or mark values that are not readable.',
    '- Identify question marks (e.g., 2, 5, 10, 13, 16), unitNumber if stated (else default 1), and appropriate questionType.',
    '- Add legible warnings whenever parts of the image/text are blurry or incomplete.',
    '- All extracted items MUST remain pending admin review before publication.',
    getLanguageDirectives(language)
  ].join('\n\n');
}

export const PAPER_EXTRACTOR_SCHEMA = {
  type: 'OBJECT',
  properties: {
    detectedTitle: { type: 'STRING' },
    extractionWarnings: { type: 'ARRAY', items: { type: 'STRING' } },
    extractedQuestions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          unitNumber: { type: 'NUMBER' },
          questionType: { type: 'STRING' },
          marks: { type: 'NUMBER' },
          questionText: { type: 'STRING' },
          confidence: { type: 'STRING' },
          sectionLabel: { type: 'STRING' }
        },
        required: ['unitNumber', 'questionType', 'marks', 'questionText', 'confidence']
      }
    }
  },
  required: ['detectedTitle', 'extractionWarnings', 'extractedQuestions']
};
