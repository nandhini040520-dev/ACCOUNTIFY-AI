/**
 * Accountify AI — Pure Exam Analytics, Pool Selection & Timer Utilities (Phase 5)
 * Environment-agnostic pure functions shared across browser modules and Node unit tests.
 */

export function computeRemainingSecondsFromExpiry(expiresAtIso, nowMs = Date.now()) {
  const parsed = Date.parse(String(expiresAtIso || ''));
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.floor((parsed - nowMs) / 1000));
}

export function buildQuestionPoolFromCatalog(allQuestions, {
  subjectId = 'all',
  unitNumber = 'all',
  difficulty = 'all',
  allowedTypes = null,
  maxQuestions = 10,
  pattern = null
} = {}) {
  let pool = (allQuestions || []).filter((q) => {
    if (subjectId && subjectId !== 'all' && q.subject_id !== subjectId) return false;
    if (unitNumber && unitNumber !== 'all' && Number(q.unit_number) !== Number(unitNumber)) return false;
    if (difficulty && difficulty !== 'all' && q.difficulty !== difficulty) return false;
    if (allowedTypes && allowedTypes.length && !allowedTypes.includes(q.question_type)) return false;
    return true;
  });

  if (!pool.length && subjectId && subjectId !== 'all') {
    pool = (allQuestions || []).filter((q) => q.subject_id === subjectId);
  }
  if (!pool.length) {
    pool = (allQuestions || []).slice();
  }

  if (pattern && Array.isArray(pattern.sections) && pattern.sections.length) {
    const picked = [];
    const seenIds = new Set();
    pattern.sections.forEach((sec) => {
      const sectionMatches = pool.filter(
        (q) => !seenIds.has(q.id) && (!sec.types || sec.types.includes(q.question_type))
      );
      const count = Math.min(sec.count || 3, sectionMatches.length);
      for (let i = 0; i < count; i += 1) {
        const item = {
          ...sectionMatches[i],
          marks: sec.marksEach || sectionMatches[i].marks || 2,
          sectionLabel: sec.name
        };
        seenIds.add(item.id);
        picked.push(item);
      }
    });
    if (picked.length) return picked;
  }

  return pool.slice(0, Math.max(1, Math.min(30, Number(maxQuestions) || 10)));
}

/**
 * Pure analytics builder: computes metrics strictly from real recorded DB rows.
 * Never fabricates baseline percentages when zero attempts exist.
 */
export function computeStudentExamAnalytics({
  subjects = [],
  attempts = [],
  answers = []
} = {}) {
  const completedAttempts = (attempts || []).filter((a) => a.status !== 'in_progress');
  const subjectNameMap = new Map(
    (subjects || []).map((s) => [s.id, s.title || s.name || s.id])
  );

  const count = completedAttempts.length;
  const percentages = completedAttempts.map((a) => Number(a.percentage || 0));
  const avgScore = count > 0
    ? Math.round((percentages.reduce((acc, p) => acc + p, 0) / count) * 10) / 10
    : 0;
  const highestScore = count > 0 ? Math.max(...percentages) : 0;

  let totalTimeSpent = 0;
  let totalTimeBudget = 0;
  completedAttempts.forEach((a) => {
    totalTimeSpent += Number(a.time_taken_seconds || 0);
    totalTimeBudget += Number(a.duration_minutes || 30) * 60;
  });

  const avgTimeSeconds = count > 0 ? Math.round(totalTimeSpent / count) : 0;
  const timeUtilizationPct = totalTimeBudget > 0
    ? Math.min(100, Math.round((totalTimeSpent / totalTimeBudget) * 100))
    : 0;

  const subjectBuckets = {};
  completedAttempts.forEach((a) => {
    const sid = a.subject_id || 'general';
    if (!subjectBuckets[sid]) {
      subjectBuckets[sid] = {
        subjectId: sid,
        subjectName: subjectNameMap.get(sid) || sid,
        attempts: 0,
        totalMarksObtained: 0,
        totalMaxMarks: 0,
        percentages: []
      };
    }
    subjectBuckets[sid].attempts += 1;
    subjectBuckets[sid].totalMarksObtained += Number(a.marks_obtained || 0);
    subjectBuckets[sid].totalMaxMarks += Number(a.total_marks || 0);
    subjectBuckets[sid].percentages.push(Number(a.percentage || 0));
  });

  const subjectStats = Object.values(subjectBuckets).map((b) => ({
    ...b,
    avgPercentage: b.percentages.length
      ? Math.round((b.percentages.reduce((x, y) => x + y, 0) / b.percentages.length) * 10) / 10
      : 0
  }));

  const unitBuckets = {};
  const attemptSubjectLookup = new Map(completedAttempts.map((a) => [a.id, a.subject_id]));

  (answers || []).forEach((ans) => {
    const sid = attemptSubjectLookup.get(ans.attempt_id) || 'general';
    const unitNum = Number(ans.unit_number || 1);
    const key = `${sid}::U${unitNum}`;
    if (!unitBuckets[key]) {
      unitBuckets[key] = {
        key,
        subjectId: sid,
        subjectName: subjectNameMap.get(sid) || sid,
        unitNumber: unitNum,
        totalQuestions: 0,
        correctCount: 0,
        marksAwarded: 0,
        maxMarks: 0
      };
    }
    unitBuckets[key].totalQuestions += 1;
    if (ans.is_correct) unitBuckets[key].correctCount += 1;
    unitBuckets[key].marksAwarded += Number(ans.marks_awarded || 0);
    unitBuckets[key].maxMarks += Number(ans.max_marks || 0);
  });

  const unitStats = Object.values(unitBuckets).map((u) => ({
    ...u,
    accuracyPct: u.totalQuestions > 0 ? Math.round((u.correctCount / u.totalQuestions) * 100) : 0,
    scorePct: u.maxMarks > 0 ? Math.round((u.marksAwarded / u.maxMarks) * 1000) / 10 : 0
  }));

  const weakUnits = unitStats
    .filter((u) => u.scorePct < 60)
    .sort((a, b) => a.scorePct - b.scorePct);
  const strongUnits = unitStats
    .filter((u) => u.scorePct >= 75)
    .sort((a, b) => b.scorePct - a.scorePct);

  const totalAnswersCount = (answers || []).length;
  const totalCorrectAnswers = (answers || []).filter((a) => a.is_correct).length;
  const overallAccuracyPct = totalAnswersCount > 0
    ? Math.round((totalCorrectAnswers / totalAnswersCount) * 1000) / 10
    : 0;

  const trend = completedAttempts
    .slice()
    .reverse()
    .slice(-12)
    .map((a) => ({
      id: a.id,
      label: a.test_title || subjectNameMap.get(a.subject_id) || 'Exam',
      date: a.submitted_at || a.created_at,
      percentage: Number(a.percentage || 0),
      marksObtained: Number(a.marks_obtained || 0),
      totalMarks: Number(a.total_marks || 0)
    }));

  const recommendations = [];
  if (weakUnits.length > 0) {
    weakUnits.slice(0, 4).forEach((u) => {
      recommendations.push({
        type: 'weak_unit',
        subjectId: u.subjectId,
        unitNumber: u.unitNumber,
        messageEn: `Revise ${u.subjectName} — Unit ${u.unitNumber} (current average ${u.scorePct}% across ${u.totalQuestions} tested questions).`,
        messageTa: `${u.subjectName} — அலகு ${u.unitNumber} பகுதிகளை மீண்டும் படிக்கவும் (தற்போதைய மதிப்பெண் ${u.scorePct}%).`
      });
    });
  } else if (count === 0) {
    recommendations.push({
      type: 'no_attempts',
      subjectId: (subjects[0] && subjects[0].id) || 'financial-accounting',
      unitNumber: 1,
      messageEn: 'Take your first timed mock test to unlock unit-by-unit weak-area detection and real score trends.',
      messageTa: 'உங்கள் பலவீனமான அலகுகளைக் கண்டறிய முதலில் ஒரு மாதிரித் தேர்வை எழுதுங்கள்.'
    });
  }

  return {
    completedCount: count,
    inProgressCount: (attempts || []).filter((a) => a.status === 'in_progress').length,
    averageScore: avgScore,
    highestScore,
    overallAccuracyPct,
    avgTimeSeconds,
    timeUtilizationPct,
    subjectStats,
    unitStats,
    weakUnits,
    strongUnits,
    trend,
    recommendations
  };
}
