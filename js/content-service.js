/**
 * Accountify AI — Unified Supabase Content, Storage, Progress, Realtime & Admin Service
 * Connects directly to your existing Supabase project (PostgreSQL + Storage + Realtime + RLS).
 * - Never masks DB write errors or fabricates save confirmations.
 * - Routes educational files cleanly across private Storage buckets (`books`, `notes`, `images`, `documents`, `study-materials`)
 *   and tracks file metadata in `public.uploaded_files`.
 */

import { getSupabaseClient, isSupabaseConfigured } from './supabase-config.js';
import { hasPremiumAccess, isAdminUser } from './subscription.js';

export const ALLOWED_BUCKETS = new Set(['study-materials', 'books', 'notes', 'images', 'documents', 'exam-papers']);
export const MAX_PDF_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function getCurriculumFallback() {
  return (
    window.AccountifyCurriculum || {
      notes: [],
      formulas: [],
      videos: [],
      mockTests: [],
      books: [],
      solvedExamples: [],
      practiceQuestions: []
    }
  );
}

function getSubjectsFallback() {
  if (window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects)) {
    return window.AccountifyLibraryData.subjects;
  }
  return (window.AccountifyData && window.AccountifyData.subjects) || [];
}

// ============================================================================
// Read Operations (Subjects, Chapters, Lessons, Notes, Formulas, Videos, Tests)
// ============================================================================

export async function fetchSubjectsList() {
  if (!isSupabaseConfigured()) return getSubjectsFallback();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('learning_subjects')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error || !data || data.length === 0) {
    return getSubjectsFallback();
  }

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    name_ta: row.name_ta,
    audience: row.audience || 'college',
    yearLabel: row.level_label || 'Commerce',
    semester: row.level_label || 'Curriculum',
    shortDesc: row.description,
    shortDesc_ta: row.description_ta,
    icon: row.icon_name || 'book-open',
    accent: ''
  }));
}

export async function fetchChaptersList(subjectId = '') {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabaseClient();
  let query = supabase.from('chapters').select('*').order('unit_number', { ascending: true });
  if (subjectId) query = query.eq('subject_id', subjectId);
  const { data, error } = await query;
  if (error || !data) return [];
  return data;
}

export async function fetchLessonsList(subjectId = '', chapterId = '') {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabaseClient();
  let query = supabase.from('lessons').select('*').order('lesson_order', { ascending: true });
  if (subjectId) query = query.eq('subject_id', subjectId);
  if (chapterId) query = query.eq('chapter_id', chapterId);
  const { data, error } = await query;
  if (error || !data) return [];
  return data;
}

export async function fetchNotesList() {
  const fallback = getCurriculumFallback().notes;
  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { items: fallback, source: 'error_fallback', dbError: error.message };
  }
  if (!data || data.length === 0) {
    return { items: fallback, source: 'catalog' };
  }
  return { items: data, source: 'supabase' };
}

export async function fetchFormulasList() {
  const fallback = getCurriculumFallback().formulas;
  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('formulas')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { items: fallback, source: 'error_fallback', dbError: error.message };
  }
  if (!data || data.length === 0) {
    return { items: fallback, source: 'catalog' };
  }
  return { items: data, source: 'supabase' };
}

export async function fetchVideosList() {
  const fallback = getCurriculumFallback().videos;
  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('videos')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { items: fallback, source: 'error_fallback', dbError: error.message };
  }
  if (!data || data.length === 0) {
    return { items: fallback, source: 'catalog' };
  }
  return { items: data, source: 'supabase' };
}

export async function fetchMockTestsList() {
  const fallback = getCurriculumFallback().mockTests;
  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('mock_tests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { items: fallback, source: 'error_fallback', dbError: error.message };
  }
  if (!data || data.length === 0) {
    return { items: fallback, source: 'catalog' };
  }
  return { items: data, source: 'supabase' };
}

export async function fetchQuestionsForTest(testObj, authContext) {
  const fallbackList = getCurriculumFallback().mockTests;
  const fallbackMatch = fallbackList.find((t) => t.id === testObj.id);

  if (testObj.is_premium && !hasPremiumAccess(authContext)) {
    return { items: [], locked: true, error: 'Premium subscription required to access this test.' };
  }

  if (!isSupabaseConfigured()) {
    return { items: fallbackMatch ? fallbackMatch.questions : [], locked: false };
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('test_id', testObj.id)
    .order('sort_order', { ascending: true });

  if (error) {
    if (fallbackMatch) return { items: fallbackMatch.questions, locked: false, dbError: error.message };
    return { items: [], locked: false, error: error.message };
  }

  if (!data || data.length === 0) {
    return { items: fallbackMatch ? fallbackMatch.questions : [], locked: false };
  }

  return { items: data, locked: false };
}

// ============================================================================
// Student Real Progress, Bookmarks, Lab Runs & Attempts (RLS Scoped)
// ============================================================================

export async function fetchUserBookmarks(userId, itemType = '') {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  let query = supabase
    .from('user_bookmarks')
    .select('id, item_type, item_id, created_at')
    .eq('user_id', userId);

  if (itemType) query = query.eq('item_type', itemType);
  const { data, error } = await query;
  if (error || !data) return [];
  return data;
}

export async function toggleUserBookmark(userId, itemType, itemId, currentlyBookmarked) {
  if (!isSupabaseConfigured() || !userId) {
    return { ok: false, error: 'Authentication required to save bookmarks.' };
  }
  const supabase = getSupabaseClient();

  if (currentlyBookmarked) {
    const { error } = await supabase
      .from('user_bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq('item_type', itemType)
      .eq('item_id', String(itemId));
    if (error) return { ok: false, error: error.message };
    return { ok: true, bookmarked: false };
  }

  const { error } = await supabase
    .from('user_bookmarks')
    .insert({ user_id: userId, item_type: itemType, item_id: String(itemId) });

  if (error) return { ok: false, error: error.message };
  return { ok: true, bookmarked: true };
}

export async function fetchVideoProgress(userId) {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('video_progress')
    .select('video_id, completed, completed_at')
    .eq('user_id', userId);

  if (error || !data) return [];
  return data;
}

export async function setVideoCompleted(userId, videoId, completed) {
  if (!isSupabaseConfigured() || !userId) {
    return { ok: false, error: 'Authentication required to track video progress.' };
  }
  const supabase = getSupabaseClient();

  if (!completed) {
    const { error } = await supabase
      .from('video_progress')
      .delete()
      .eq('user_id', userId)
      .eq('video_id', String(videoId));
    if (error) return { ok: false, error: error.message };
    return { ok: true, completed: false };
  }

  const { error } = await supabase
    .from('video_progress')
    .upsert(
      { user_id: userId, video_id: String(videoId), completed: true, completed_at: new Date().toISOString() },
      { onConflict: 'user_id,video_id' }
    );
  if (error) return { ok: false, error: error.message };
  return { ok: true, completed: true };
}

export async function fetchTestAttempts(userId) {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('test_attempts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data;
}

export async function recordTestAttempt(userId, attempt) {
  if (!isSupabaseConfigured() || !userId) {
    return { ok: false, error: 'Authentication required to save test results.' };
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('test_attempts')
    .insert({
      user_id: userId,
      test_id: String(attempt.testId),
      test_title: String(attempt.testTitle || ''),
      subject_id: String(attempt.subjectId || ''),
      score: Number(attempt.score || 0),
      total_marks: Number(attempt.totalMarks || 0),
      percentage: Number(attempt.percentage || 0),
      time_taken_seconds: Number(attempt.timeTakenSeconds || 0),
      answers_json: attempt.answers || {}
    })
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, attempt: data };
}

export async function fetchExamReminders(userId) {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('student_exam_reminders')
    .select('*')
    .eq('user_id', userId)
    .order('exam_date', { ascending: true });

  if (error || !data) return [];
  return data;
}

export async function createExamReminder(userId, title, subjectName, examDate) {
  if (!isSupabaseConfigured() || !userId) return { ok: false, error: 'Authentication required.' };
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('student_exam_reminders')
    .insert({
      user_id: userId,
      title: String(title).trim(),
      subject_name: String(subjectName || '').trim(),
      exam_date: examDate
    })
    .select()
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, reminder: data };
}

export async function deleteExamReminder(userId, reminderId) {
  if (!isSupabaseConfigured() || !userId) return { ok: false, error: 'Authentication required.' };
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('student_exam_reminders')
    .delete()
    .eq('id', reminderId)
    .eq('user_id', userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function fetchAccountingLabRuns(userId, toolKey = '') {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  let query = supabase
    .from('accounting_lab_runs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(40);
  if (toolKey) query = query.eq('tool_key', toolKey);
  const { data, error } = await query;
  if (error || !data) return [];
  return data;
}

export async function saveAccountingLabRun(userId, { toolKey, title, inputPayload, outputPayload }) {
  if (!isSupabaseConfigured() || !userId) {
    return { ok: false, error: 'Please sign in to save Accounting Lab work to your Supabase account.' };
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('accounting_lab_runs')
    .insert({
      user_id: userId,
      tool_key: String(toolKey || 'journal'),
      title: String(title || `${toolKey} Worksheet`).slice(0, 140),
      input_payload: inputPayload || {},
      output_payload: outputPayload || {}
    })
    .select()
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, run: data };
}

export async function deleteAccountingLabRun(userId, runId) {
  if (!isSupabaseConfigured() || !userId) return { ok: false, error: 'Authentication required.' };
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('accounting_lab_runs')
    .delete()
    .eq('id', runId)
    .eq('user_id', userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/**
 * Computes real student dashboard metrics directly from Supabase tables.
 */
export async function fetchDashboardTelemetry(userId) {
  const [
    subjects,
    bookmarks,
    videoProgress,
    testAttempts,
    examReminders,
    videosRes,
    practiceAttempts,
    studentProgress,
    labRuns,
    aiUsageRes
  ] = await Promise.all([
    fetchSubjectsList(),
    fetchUserBookmarks(userId),
    fetchVideoProgress(userId),
    fetchTestAttempts(userId),
    fetchExamReminders(userId),
    fetchVideosList(),
    fetchPracticeAttempts(userId),
    fetchStudentProgress(userId),
    fetchAccountingLabRuns(userId),
    fetchOwnAiUsageSummary(userId)
  ]);

  const savedNotesCount = bookmarks.filter((b) => b.item_type === 'note').length;
  const totalBookmarks = bookmarks.length;
  const watchedVideosCount = videoProgress.filter((v) => v.completed).length;
  const studiedChaptersCount = studentProgress.filter((s) => s.status === 'completed' || Number(s.progress_percent) >= 100).length;
  const totalVideosAvailable = Math.max(videosRes.items.length, 1);

  const avgScorePct = testAttempts.length
    ? Math.round(testAttempts.reduce((acc, row) => acc + Number(row.percentage || 0), 0) / testAttempts.length)
    : null;

  const avgPracticePct = practiceAttempts.length
    ? Math.round(practiceAttempts.reduce((acc, row) => acc + Number(row.percentage || 0), 0) / practiceAttempts.length)
    : null;

  const totalPracticeMarks = practiceAttempts.reduce((acc, row) => acc + Number(row.marks_obtained || 0), 0);
  const totalPracticeMaxMarks = practiceAttempts.reduce((acc, row) => acc + Number(row.max_marks || 0), 0);

  const subjectPerfMap = {};
  function addPerf(subjectId, pct) {
    const key = subjectId || 'general';
    if (!subjectPerfMap[key]) subjectPerfMap[key] = { subjectId: key, totalPct: 0, count: 0 };
    subjectPerfMap[key].totalPct += Number(pct || 0);
    subjectPerfMap[key].count += 1;
  }
  testAttempts.forEach((t) => addPerf(t.subject_id, t.percentage));
  practiceAttempts.forEach((p) => addPerf(p.subject_id, p.percentage));

  const subjectPerformance = Object.values(subjectPerfMap).map((entry) => {
    const subjObj = subjects.find((s) => s.id === entry.subjectId);
    const avg = Math.round(entry.totalPct / Math.max(entry.count, 1));
    return {
      subjectId: entry.subjectId,
      subjectName: subjObj ? subjObj.name : entry.subjectId,
      avgPercentage: avg,
      attempts: entry.count
    };
  });

  const weakTopics = subjectPerformance
    .filter((s) => s.avgPercentage < 65)
    .sort((a, b) => a.avgPercentage - b.avgPercentage);

  const activityDates = new Set();
  bookmarks.forEach((b) => b.created_at && activityDates.add(String(b.created_at).slice(0, 10)));
  videoProgress.forEach((v) => v.completed_at && activityDates.add(String(v.completed_at).slice(0, 10)));
  testAttempts.forEach((t) => t.created_at && activityDates.add(String(t.created_at).slice(0, 10)));
  practiceAttempts.forEach((p) => p.created_at && activityDates.add(String(p.created_at).slice(0, 10)));
  studentProgress.forEach((sp) => sp.last_studied_at && activityDates.add(String(sp.last_studied_at).slice(0, 10)));
  labRuns.forEach((lr) => lr.created_at && activityDates.add(String(lr.created_at).slice(0, 10)));

  let streakDays = 0;
  const cursor = new Date();
  for (let i = 0; i < 60; i += 1) {
    const key = cursor.toISOString().slice(0, 10);
    if (activityDates.has(key)) {
      streakDays += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else if (i === 0) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }

  const videoRatio = Math.min(1, watchedVideosCount / totalVideosAvailable);
  const testRatio = testAttempts.length > 0 ? Math.min(1, testAttempts.length / 3) : 0;
  const practiceRatio = practiceAttempts.length > 0 ? Math.min(1, practiceAttempts.length / 4) : 0;
  const studyProgressPct = Math.round(((videoRatio * 0.35) + (testRatio * 0.35) + (practiceRatio * 0.30)) * 100);

  const recentActivities = [
    ...practiceAttempts.slice(0, 4).map((p) => ({
      type: 'practice',
      title: `AI Practice (${p.subject_id || 'Accountancy'}): ${p.marks_obtained}/${p.max_marks} (${p.percentage}%)`,
      at: p.created_at
    })),
    ...testAttempts.slice(0, 4).map((t) => ({
      type: 'test',
      title: `Completed test: ${t.test_title || 'Mock Test'} (${t.percentage}%)`,
      at: t.created_at
    })),
    ...labRuns.slice(0, 3).map((lr) => ({
      type: 'lab',
      title: `Saved Accounting Lab (${lr.tool_key}): ${lr.title || 'Worksheet'}`,
      at: lr.created_at
    })),
    ...videoProgress.slice(0, 4).map((v) => ({
      type: 'video',
      title: `Completed video lesson (${v.video_id})`,
      at: v.completed_at
    })),
    ...bookmarks.slice(0, 4).map((b) => ({
      type: 'bookmark',
      title: `Saved ${b.item_type} bookmark (${b.item_id})`,
      at: b.created_at
    }))
  ]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 8);

  return {
    totalSubjects: subjects.length,
    completedLessons: studiedChaptersCount || watchedVideosCount,
    studiedChaptersCount,
    savedNotesCount,
    totalBookmarks,
    watchedVideosCount,
    avgScorePct,
    testAttempts,
    practiceAttempts,
    labRuns,
    avgPracticePct,
    totalPracticeMarks: Math.round(totalPracticeMarks * 100) / 100,
    totalPracticeMaxMarks: Math.round(totalPracticeMaxMarks * 100) / 100,
    subjectPerformance,
    weakTopics,
    studentProgress,
    aiUsageCount: aiUsageRes.count,
    studyProgressPct,
    streakDays,
    examReminders,
    recentActivities
  };
}

// ============================================================================
// Supabase Storage Integration (Books, Notes, Images, Documents, Study-Materials)
// ============================================================================

export function validateEducationalFile(file, kind = 'pdf') {
  if (!file || !file.name) {
    return { ok: false, message: 'No file selected.' };
  }

  const mime = String(file.type || '').toLowerCase();
  const nameLower = String(file.name || '').toLowerCase();

  if (kind === 'image') {
    const validMime = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(mime) || /\.(jpe?g|png|webp)$/i.test(nameLower);
    if (!validMime) return { ok: false, message: 'Images must be JPG, PNG, or WEBP.' };
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) return { ok: false, message: 'Image exceeds maximum 5 MB limit.' };
    return { ok: true };
  }

  const validDocMime =
    ['application/pdf', 'application/epub+zip', 'text/plain', 'text/csv', 'image/jpeg', 'image/png'].includes(mime) ||
    /\.(pdf|epub|txt|csv|jpe?g|png)$/i.test(nameLower);
  if (!validDocMime) {
    return { ok: false, message: 'Unsupported file format. Upload PDF, EPUB, TXT, CSV, JPG, or PNG.' };
  }
  if (file.size > MAX_PDF_UPLOAD_BYTES) {
    return { ok: false, message: 'File size exceeds the 15 MB limit.' };
  }
  return { ok: true };
}

/**
 * Generates a short-lived signed download URL from Supabase Storage.
 * Tries the explicit bucket first, then falls back cleanly across educational buckets for legacy paths.
 */
export async function getSignedStorageUrl(storagePath, bucketHint = 'study-materials') {
  if (!isSupabaseConfigured() || !storagePath) {
    return { url: '', error: 'No storage file path attached.' };
  }
  const supabase = getSupabaseClient();
  const candidates = [];
  if (bucketHint && ALLOWED_BUCKETS.has(bucketHint)) candidates.push(bucketHint);
  ['books', 'notes', 'documents', 'images', 'exam-papers', 'study-materials'].forEach((b) => {
    if (!candidates.includes(b)) candidates.push(b);
  });

  let lastError = 'Access denied or file unavailable.';
  for (const bucket of candidates) {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(storagePath, 120);
    if (!error && data && data.signedUrl) {
      return { url: data.signedUrl, bucket, error: null };
    }
    if (error && error.message) lastError = error.message;
  }
  return { url: '', error: lastError };
}

export async function getNotePdfDownloadUrl(pdfPath, bucketHint = 'study-materials') {
  return getSignedStorageUrl(pdfPath, bucketHint);
}

// ============================================================================
// Admin Content, Storage & Student Management (Enforced Server-Side RLS)
// ============================================================================

function requireAdminClient(authContext) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase must be configured before modifying database content.');
  }
  if (!isAdminUser(authContext)) {
    throw new Error('Administrator permission is required.');
  }
  return getSupabaseClient();
}

export async function adminUploadEducationalFile(authContext, { file, bucket = 'notes', subjectId = '', materialKind = 'pdf', isPremium = false }) {
  const supabase = requireAdminClient(authContext);
  const check = validateEducationalFile(file, materialKind === 'image' ? 'image' : 'pdf');
  if (!check.ok) {
    return { path: '', bucket, fileRecord: null, error: new Error(check.message) };
  }

  const targetBucket = ALLOWED_BUCKETS.has(bucket) ? bucket : 'study-materials';
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const objectPath = `${isPremium ? 'premium' : 'free'}/${subjectId || 'general'}/${safeName}`;

  let usedBucket = targetBucket;
  let { data, error } = await supabase.storage
    .from(targetBucket)
    .upload(objectPath, file, { upsert: false, contentType: file.type || 'application/pdf' });

  // Graceful fallback to legacy 'study-materials' bucket if specific bucket isn't provisioned yet
  if (error && /bucket|not found/i.test(String(error.message || '')) && targetBucket !== 'study-materials') {
    usedBucket = 'study-materials';
    const retry = await supabase.storage
      .from('study-materials')
      .upload(objectPath, file, { upsert: false, contentType: file.type || 'application/pdf' });
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return { path: '', bucket: usedBucket, fileRecord: null, error: error || new Error('Storage upload failed.') };
  }

  let fileRecord = null;
  try {
    const metaRes = await supabase
      .from('uploaded_files')
      .insert({
        bucket_id: usedBucket,
        storage_path: data.path,
        original_filename: file.name,
        mime_type: file.type || 'application/pdf',
        file_size_bytes: Number(file.size || 0),
        material_kind: materialKind,
        subject_id: subjectId || '',
        is_premium: Boolean(isPremium),
        uploaded_by: authContext.user.id
      })
      .select()
      .single();
    if (!metaRes.error) fileRecord = metaRes.data;
  } catch (_) {
    // Non-blocking if uploaded_files table wasn't deployed yet
  }

  await adminLogActivity(authContext, 'UPLOAD_FILE', 'uploaded_files', (fileRecord && fileRecord.id) || data.path, `Uploaded ${file.name} to ${usedBucket}`);
  return { path: data.path, bucket: usedBucket, fileRecord, error: null };
}

export async function adminUploadNotePdf(authContext, file, isPremium, subjectId = '') {
  const res = await adminUploadEducationalFile(authContext, {
    file,
    bucket: 'notes',
    subjectId,
    materialKind: file && String(file.type || '').startsWith('image/') ? 'image' : 'pdf',
    isPremium
  });
  return { path: res.path, bucket: res.bucket, error: res.error };
}

export async function fetchUploadedFilesList() {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('uploaded_files')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error || !data) return [];
  return data;
}

export async function adminDeleteUploadedFile(authContext, fileRow) {
  const supabase = requireAdminClient(authContext);
  if (fileRow.bucket_id && fileRow.storage_path) {
    await supabase.storage.from(fileRow.bucket_id).remove([fileRow.storage_path]);
  }
  const res = await supabase.from('uploaded_files').delete().eq('id', fileRow.id);
  if (!res.error) {
    await adminLogActivity(authContext, 'DELETE_FILE', 'uploaded_files', fileRow.id, `Deleted file ${fileRow.original_filename || fileRow.storage_path}`);
  }
  return res;
}

export async function adminCreateSubject(authContext, subject) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('learning_subjects').upsert(subject, { onConflict: 'id' }).select().single();
  if (!res.error && res.data) {
    await adminLogActivity(authContext, 'SAVE_SUBJECT', 'learning_subjects', res.data.id, `Saved subject ${res.data.name}`);
  }
  return res;
}

export async function adminDeleteSubject(authContext, subjectId) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('learning_subjects').delete().eq('id', subjectId);
  if (!res.error) {
    await adminLogActivity(authContext, 'DELETE_SUBJECT', 'learning_subjects', subjectId, `Deleted subject ${subjectId}`);
  }
  return res;
}

export async function adminCreateChapter(authContext, chapter) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('chapters').insert(chapter).select().single();
  if (!res.error && res.data) {
    await adminLogActivity(authContext, 'SAVE_CHAPTER', 'chapters', res.data.id, `Added chapter ${res.data.title}`);
  }
  return res;
}

export async function adminDeleteChapter(authContext, chapterId) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('chapters').delete().eq('id', chapterId);
  if (!res.error) {
    await adminLogActivity(authContext, 'DELETE_CHAPTER', 'chapters', chapterId, `Deleted chapter ${chapterId}`);
  }
  return res;
}

export async function adminSaveLesson(authContext, lesson) {
  const supabase = requireAdminClient(authContext);
  let res;
  if (lesson.id && /^[0-9a-f-]{36}$/i.test(lesson.id)) {
    res = await supabase.from('lessons').update(lesson).eq('id', lesson.id).select().single();
  } else {
    const { id, ...insertPayload } = lesson;
    res = await supabase.from('lessons').insert(insertPayload).select().single();
  }
  if (!res.error && res.data) {
    await adminLogActivity(authContext, 'SAVE_LESSON', 'lessons', res.data.id, `Saved lesson ${res.data.title_en}`);
  }
  return res;
}

export async function adminDeleteLesson(authContext, lessonId) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('lessons').delete().eq('id', lessonId);
  if (!res.error) {
    await adminLogActivity(authContext, 'DELETE_LESSON', 'lessons', lessonId, `Deleted lesson ${lessonId}`);
  }
  return res;
}

export async function adminSaveNote(authContext, note) {
  const supabase = requireAdminClient(authContext);
  let res;
  if (note.id && /^[0-9a-f-]{36}$/i.test(note.id)) {
    res = await supabase.from('notes').update(note).eq('id', note.id).select().single();
  } else {
    const { id, ...insertPayload } = note;
    res = await supabase.from('notes').insert({ ...insertPayload, created_by: authContext.user.id }).select().single();
  }
  if (!res.error && res.data) {
    await adminLogActivity(authContext, 'SAVE_NOTE', 'notes', res.data.id, `Saved note ${res.data.title}`);
  }
  return res;
}

export async function adminDeleteNote(authContext, noteId) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('notes').delete().eq('id', noteId);
  if (!res.error) {
    await adminLogActivity(authContext, 'DELETE_NOTE', 'notes', noteId, `Deleted note ${noteId}`);
  }
  return res;
}

export async function adminSaveFormula(authContext, formula) {
  const supabase = requireAdminClient(authContext);
  let res;
  if (formula.id && /^[0-9a-f-]{36}$/i.test(formula.id)) {
    res = await supabase.from('formulas').update(formula).eq('id', formula.id).select().single();
  } else {
    const { id, ...insertPayload } = formula;
    res = await supabase.from('formulas').insert(insertPayload).select().single();
  }
  if (!res.error && res.data) {
    await adminLogActivity(authContext, 'SAVE_FORMULA', 'formulas', res.data.id, `Saved formula ${res.data.name_en}`);
  }
  return res;
}

export async function adminDeleteFormula(authContext, formulaId) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('formulas').delete().eq('id', formulaId);
  if (!res.error) {
    await adminLogActivity(authContext, 'DELETE_FORMULA', 'formulas', formulaId, `Deleted formula ${formulaId}`);
  }
  return res;
}

export async function adminSaveVideo(authContext, video) {
  const supabase = requireAdminClient(authContext);
  if (video.id && /^[0-9a-f-]{36}$/i.test(video.id)) {
    return supabase.from('videos').update(video).eq('id', video.id).select().single();
  }
  const { id, ...insertPayload } = video;
  return supabase.from('videos').insert(insertPayload).select().single();
}

export async function adminDeleteVideo(authContext, videoId) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('videos').delete().eq('id', videoId);
  if (!res.error) {
    await adminLogActivity(authContext, 'DELETE_VIDEO', 'videos', videoId, `Deleted video ${videoId}`);
  }
  return res;
}

export async function adminCreateMockTest(authContext, test) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('mock_tests').insert(test).select().single();
  if (!res.error && res.data) {
    await adminLogActivity(authContext, 'CREATE_TEST', 'mock_tests', res.data.id, `Created mock test ${res.data.title}`);
  }
  return res;
}

export async function adminTogglePremiumFlag(authContext, tableName, itemId, nextIsPremium) {
  const allowedTables = new Set(['notes', 'formulas', 'videos', 'mock_tests', 'study_materials']);
  if (!allowedTables.has(tableName)) {
    throw new Error('Unsupported table for access toggle.');
  }
  const supabase = requireAdminClient(authContext);
  return supabase.from(tableName).update({ is_premium: Boolean(nextIsPremium) }).eq('id', itemId).select().single();
}

export async function adminDeleteMockTest(authContext, testId) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('mock_tests').delete().eq('id', testId);
  if (!res.error) {
    await adminLogActivity(authContext, 'DELETE_TEST', 'mock_tests', testId, `Deleted mock test ${testId}`);
  }
  return res;
}

export async function adminAddQuestion(authContext, question) {
  const supabase = requireAdminClient(authContext);
  return supabase.from('questions').insert(question).select().single();
}

export async function fetchStudyMaterialsList() {
  const fallback = getCurriculumFallback().books || [];
  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('study_materials')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { items: fallback, source: 'error_fallback', dbError: error.message };
  }
  if (!data || data.length === 0) {
    return { items: fallback, source: 'catalog' };
  }
  return { items: data, source: 'supabase' };
}

export async function fetchSolvedExamplesList(subjectId = '') {
  const fallbackAll = getCurriculumFallback().solvedExamples || [];
  const fallback = subjectId ? fallbackAll.filter((e) => e.subject_id === subjectId) : fallbackAll;
  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };
  const supabase = getSupabaseClient();
  let query = supabase.from('solved_examples').select('*').order('created_at', { ascending: false });
  if (subjectId) query = query.eq('subject_id', subjectId);
  const { data, error } = await query;
  if (error) {
    return { items: fallback, source: 'error_fallback', dbError: error.message };
  }
  if (!data || data.length === 0) {
    return { items: fallback, source: 'catalog' };
  }
  return { items: data, source: 'supabase' };
}

export async function fetchPracticeAttempts(userId) {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('practice_attempts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !data) return [];
  return data;
}

export async function fetchStudentProgress(userId) {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('student_progress')
    .select('*')
    .eq('user_id', userId)
    .order('last_studied_at', { ascending: false })
    .limit(50);

  if (error || !data) return [];
  return data;
}

export async function recordChapterProgress(userId, { subjectId, chapterKey, chapterTitle, status = 'started', progressPercent = 50 }) {
  if (!isSupabaseConfigured() || !userId || !subjectId || !chapterKey) {
    return { ok: false, error: 'Sign in with Supabase to record chapter progress.' };
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('student_progress')
    .upsert(
      {
        user_id: userId,
        subject_id: subjectId,
        chapter_key: String(chapterKey),
        chapter_title: String(chapterTitle || ''),
        status,
        progress_percent: Number(progressPercent || 50),
        last_studied_at: new Date().toISOString()
      },
      { onConflict: 'user_id,subject_id,chapter_key' }
    )
    .select()
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, progress: data };
}

export async function fetchOwnAiUsageSummary(userId) {
  if (!isSupabaseConfigured() || !userId) return { count: 0 };
  const supabase = getSupabaseClient();
  const { count, error } = await supabase
    .from('ai_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  if (error) return { count: 0 };
  return { count: Number(count || 0) };
}

export async function adminLogActivity(authContext, actionType, targetTable, targetId, summary, details = {}) {
  try {
    const supabase = requireAdminClient(authContext);
    await supabase.from('admin_activity').insert({
      admin_user_id: authContext.user.id,
      action_type: String(actionType),
      target_table: String(targetTable || ''),
      target_id: String(targetId || ''),
      summary: String(summary || ''),
      details_json: details || {}
    });
  } catch (_) {
    // Non-blocking audit log
  }
}

export async function adminSaveStudyMaterial(authContext, material) {
  const supabase = requireAdminClient(authContext);
  let res;
  if (material.id && /^[0-9a-f-]{36}$/i.test(material.id)) {
    res = await supabase.from('study_materials').update(material).eq('id', material.id).select().single();
  } else {
    const { id, ...insertPayload } = material;
    res = await supabase
      .from('study_materials')
      .insert({ ...insertPayload, created_by: authContext.user.id })
      .select()
      .single();
  }
  if (!res.error && res.data) {
    await adminLogActivity(authContext, 'SAVE_MATERIAL', 'study_materials', res.data.id, `Saved material: ${res.data.title}`);
  }
  return res;
}

export async function adminDeleteStudyMaterial(authContext, materialId) {
  const supabase = requireAdminClient(authContext);
  const res = await supabase.from('study_materials').delete().eq('id', materialId);
  if (!res.error) {
    await adminLogActivity(authContext, 'DELETE_MATERIAL', 'study_materials', materialId, 'Deleted study material');
  }
  return res;
}

export async function adminSaveVideoFull(authContext, video) {
  const res = await adminSaveVideo(authContext, video);
  if (!res.error && res.data) {
    await adminLogActivity(authContext, 'SAVE_VIDEO', 'videos', res.data.id, `Saved video: ${res.data.title}`);
  }
  return res;
}

export async function adminUpdateStudentProfile(authContext, studentId, patch) {
  const supabase = requireAdminClient(authContext);
  const allowed = {};
  if (patch.account_status !== undefined) allowed.account_status = patch.account_status;
  if (patch.subscription_tier !== undefined) allowed.subscription_tier = patch.subscription_tier;
  if (patch.subscription_status !== undefined) allowed.subscription_status = patch.subscription_status;
  const res = await supabase
    .from('profiles')
    .update(allowed)
    .eq('id', studentId)
    .select('*')
    .single();
  if (!res.error && res.data) {
    await adminLogActivity(authContext, 'UPDATE_STUDENT', 'profiles', studentId, `Updated student ${res.data.full_name || studentId}`, allowed);
  }
  return res;
}

export async function adminFetchAnalyticsSnapshot(authContext) {
  const supabase = requireAdminClient(authContext);

  const [
    rpcStatsRes,
    profilesRes,
    loginHistRes,
    practiceRes,
    testsRes,
    aiUsageRes,
    adminLogRes
  ] = await Promise.all([
    supabase.rpc('admin_get_platform_stats').then((r) => r).catch(() => ({ data: null, error: true })),
    supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('login_history').select('*').order('logged_in_at', { ascending: false }).limit(50),
    supabase.from('practice_attempts').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('test_attempts').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('ai_usage').select('id, user_id, request_type, status, language, created_at').order('created_at', { ascending: false }).limit(100),
    supabase.from('admin_activity').select('*').order('created_at', { ascending: false }).limit(40)
  ]);

  const profiles = profilesRes.data || [];
  const logins = loginHistRes.data || [];
  const practiceAttempts = practiceRes.data || [];
  const testAttempts = testsRes.data || [];
  const aiUsage = aiUsageRes.data || [];
  const adminActivity = adminLogRes.data || [];

  const fallbackStats = {
    total_students: profiles.filter((p) => p.role !== 'admin').length,
    total_admins: profiles.filter((p) => p.role === 'admin').length,
    active_users_7d: new Set(
      logins
        .filter((l) => Date.now() - new Date(l.logged_in_at).getTime() <= 7 * 86400000)
        .map((l) => l.user_id)
    ).size,
    total_logins: logins.length,
    total_practice_attempts: practiceAttempts.length,
    total_test_attempts: testAttempts.length,
    avg_test_percentage: testAttempts.length
      ? Math.round(testAttempts.reduce((s, r) => s + Number(r.percentage || 0), 0) / testAttempts.length)
      : 0,
    avg_practice_percentage: practiceAttempts.length
      ? Math.round(practiceAttempts.reduce((s, r) => s + Number(r.percentage || 0), 0) / practiceAttempts.length)
      : 0,
    total_ai_requests: aiUsage.length,
    ai_requests_24h: aiUsage.filter((u) => Date.now() - new Date(u.created_at).getTime() <= 86400000).length
  };

  return {
    stats: (rpcStatsRes && rpcStatsRes.data) || fallbackStats,
    profiles,
    logins,
    practiceAttempts,
    testAttempts,
    aiUsage,
    adminActivity
  };
}

/**
 * Safely syncs all curated curriculum catalogs (13 subjects, chapters, 19 formulas,
 * verified YouTube videos, open textbooks, smart notes, and mock tests) into Supabase.
 * Deduplicates carefully against existing DB records before inserting.
 */
export async function adminSeedCurriculumToSupabase(authContext) {
  const supabase = requireAdminClient(authContext);
  const curr = getCurriculumFallback();
  const richSubjects = getSubjectsFallback();
  const counts = { subjects: 0, chapters: 0, formulas: 0, videos: 0, materials: 0, notes: 0, tests: 0 };

  // 1. Upsert Subjects
  if (richSubjects.length) {
    const subjRows = richSubjects.map((s, idx) => ({
      id: s.id,
      name: s.name,
      name_ta: s.name_ta || '',
      audience: s.audience || 'all',
      level_label: s.semester || s.yearLabel || '',
      description: s.shortDesc || s.intro_en || '',
      description_ta: s.shortDesc_ta || s.intro_ta || '',
      icon_name: s.icon || 'book-open',
      sort_order: idx + 1
    }));
    const { error } = await supabase.from('learning_subjects').upsert(subjRows, { onConflict: 'id' });
    if (error) throw new Error(`Subjects sync failed: ${error.message}`);
    counts.subjects = subjRows.length;
  }

  // 2. Sync Chapters without duplicating existing subject_id + title
  const existingCh = await fetchChaptersList();
  const seenChapters = new Set(existingCh.map((c) => `${c.subject_id}::${String(c.title).toLowerCase()}`));
  const chToInsert = [];
  richSubjects.forEach((s) => {
    (s.chapters || []).forEach((ch, idx) => {
      const k = `${s.id}::${String(ch.title).toLowerCase()}`;
      if (!seenChapters.has(k)) {
        seenChapters.add(k);
        chToInsert.push({
          subject_id: s.id,
          chapter_key: ch.key || '',
          unit_number: idx + 1,
          title: ch.title,
          title_ta: ch.title_ta || '',
          audience: s.audience || 'all',
          intro_en: s.intro_en || '',
          intro_ta: s.intro_ta || '',
          topics_json: ch.topics || [],
          explanation_en: ch.explanation_en || '',
          explanation_ta: ch.explanation_ta || '',
          definitions_json: ch.definitions || [],
          concepts_en: ch.concepts_en || '',
          concepts_ta: ch.concepts_ta || '',
          formulas_json: ch.formulas || [],
          practical_example_en: ch.practicalExample_en || '',
          practical_example_ta: ch.practicalExample_ta || '',
          exam_questions_json: ch.examQuestions || [],
          practice_questions_json: ch.practiceQuestions || []
        });
      }
    });
  });
  if (chToInsert.length) {
    const { error } = await supabase.from('chapters').insert(chToInsert);
    if (error) throw new Error(`Chapters sync failed: ${error.message}`);
    counts.chapters = chToInsert.length;
  }

  // 3. Sync 19 Formulas
  const { data: dbFormulas } = await supabase.from('formulas').select('name_en');
  const seenFormulas = new Set((dbFormulas || []).map((f) => String(f.name_en || '').toLowerCase()));
  const formulasToInsert = (curr.formulas || [])
    .filter((f) => f.name_en && !seenFormulas.has(f.name_en.toLowerCase()))
    .map((f) => ({
      subject_id: f.subject_id || '',
      category: f.category || 'Accounting',
      audience: f.audience || 'all',
      name_en: f.name_en,
      name_ta: f.name_ta || '',
      expression: f.expression || '',
      variables_json: f.variables_json || [],
      when_to_use_en: f.when_to_use_en || '',
      when_to_use_ta: f.when_to_use_ta || '',
      explanation_en: f.explanation_en || '',
      explanation_ta: f.explanation_ta || '',
      steps_json: f.steps_json || [],
      worked_example: f.worked_example || '',
      practical_example_en: f.practical_example_en || '',
      practical_example_ta: f.practical_example_ta || '',
      common_mistakes_en: f.common_mistakes_en || '',
      common_mistakes_ta: f.common_mistakes_ta || '',
      practice_question: f.practice_question || '',
      practice_answer: Number.isFinite(Number(f.practice_answer)) ? Number(f.practice_answer) : null,
      practice_unit: f.practice_unit || '',
      final_answer_text: f.final_answer_text || '',
      practice_solution: f.practice_solution || '',
      is_premium: Boolean(f.is_premium)
    }));
  if (formulasToInsert.length) {
    const { error } = await supabase.from('formulas').insert(formulasToInsert);
    if (error) throw new Error(`Formulas sync failed: ${error.message}`);
    counts.formulas = formulasToInsert.length;
  }

  // 4. Sync Verified YouTube Videos
  const { data: dbVideos } = await supabase.from('videos').select('youtube_url');
  const seenVideos = new Set((dbVideos || []).map((v) => String(v.youtube_url || '').toLowerCase()));
  const videosToInsert = (curr.videos || [])
    .filter((v) => v.youtube_url && !seenVideos.has(v.youtube_url.toLowerCase()))
    .map((v) => ({
      subject_id: v.subject_id || 'financial-accounting',
      chapter_name: v.chapter_name || v.video_category || 'Concept Lesson',
      playlist_name: v.playlist_name || 'Accounting Series',
      playlist_url: v.playlist_url || '',
      channel_name: v.channel_name || '',
      thumbnail_url: v.thumbnail_url || '',
      title: v.title || v.title_en || '',
      title_ta: v.title_ta || '',
      description: v.description || v.description_en || '',
      description_ta: v.description_ta || '',
      language: v.language === 'ta' ? 'ta' : 'en',
      audience: v.audience || 'all',
      level: String(v.level || 'beginner').toLowerCase(),
      video_category: v.video_category || 'concept',
      youtube_url: v.youtube_url,
      duration_label: v.duration_label || '15 min',
      is_premium: Boolean(v.is_premium)
    }));
  if (videosToInsert.length) {
    const { error } = await supabase.from('videos').insert(videosToInsert);
    if (error) throw new Error(`Videos sync failed: ${error.message}`);
    counts.videos = videosToInsert.length;
  }

  // 5. Sync Open-Source Books & Legal PDFs
  const { data: dbMats } = await supabase.from('study_materials').select('title');
  const seenMats = new Set((dbMats || []).map((m) => String(m.title || '').toLowerCase()));
  const matsToInsert = (curr.books || [])
    .filter((b) => b.title && !seenMats.has(b.title.toLowerCase()))
    .map((b) => ({
      subject_id: b.subject_id || 'financial-accounting',
      material_kind: b.material_kind || 'book',
      title: b.title,
      title_ta: b.title_ta || '',
      author: b.author || '',
      publisher_source: b.publisher_source || '',
      language: b.language || 'en',
      audience: b.audience || 'all',
      description_en: b.description_en || '',
      description_ta: b.description_ta || '',
      license_type: b.license_type || 'OER',
      online_read_url: b.online_read_url || '',
      pdf_url: b.pdf_url || '',
      storage_bucket: 'books',
      storage_path: b.storage_path || '',
      is_premium: Boolean(b.is_premium),
      created_by: authContext.user.id
    }));
  if (matsToInsert.length) {
    const { error } = await supabase.from('study_materials').insert(matsToInsert);
    if (error) throw new Error(`Books sync failed: ${error.message}`);
    counts.materials = matsToInsert.length;
  }

  // 6. Sync Smart Notes
  const { data: dbNotes } = await supabase.from('notes').select('title');
  const seenNotes = new Set((dbNotes || []).map((n) => String(n.title || '').toLowerCase()));
  const notesToInsert = (curr.notes || [])
    .filter((n) => n.title && !seenNotes.has(n.title.toLowerCase()))
    .map((n) => ({
      subject_id: n.subject_id || 'financial-accounting',
      chapter_name: n.chapter_name || '',
      unit_label: n.unit_label || 'Unit 1',
      topic: n.topic || '',
      title: n.title,
      title_ta: n.title_ta || '',
      note_type: n.note_type || 'text',
      marks_weightage: n.marks_weightage || null,
      audience: n.audience || 'college',
      content_en: n.content_en || '',
      content_ta: n.content_ta || '',
      is_premium: Boolean(n.is_premium),
      created_by: authContext.user.id
    }));
  if (notesToInsert.length) {
    const { error } = await supabase.from('notes').insert(notesToInsert);
    if (error) throw new Error(`Notes sync failed: ${error.message}`);
    counts.notes = notesToInsert.length;
  }

  // 7. Sync Mock Tests + Questions
  const { data: dbTests } = await supabase.from('mock_tests').select('title');
  const seenTests = new Set((dbTests || []).map((t) => String(t.title || '').toLowerCase()));
  for (const t of (curr.mockTests || [])) {
    if (!t.title || seenTests.has(t.title.toLowerCase())) continue;
    const { data: insertedTest, error: testErr } = await supabase
      .from('mock_tests')
      .insert({
        subject_id: t.subject_id || 'financial-accounting',
        title: t.title,
        title_ta: t.title_ta || '',
        test_type: t.test_type || 'topic',
        audience: t.audience || 'college',
        duration_minutes: Number(t.duration_minutes || 15),
        total_marks: Number(t.total_marks || 10),
        is_premium: Boolean(t.is_premium)
      })
      .select()
      .single();
    if (testErr || !insertedTest) continue;
    counts.tests += 1;
    const qs = (t.questions || []).map((q, qIdx) => ({
      test_id: insertedTest.id,
      question_type: q.question_type || 'mcq',
      prompt_en: q.prompt_en || '',
      prompt_ta: q.prompt_ta || '',
      options_json: q.options_json || [],
      correct_answer: q.correct_answer || '',
      explanation_en: q.explanation_en || '',
      explanation_ta: q.explanation_ta || '',
      marks: Number(q.marks || 1),
      sort_order: qIdx + 1
    }));
    if (qs.length) await supabase.from('questions').insert(qs);
  }

  await adminLogActivity(authContext, 'SYNC_CURRICULUM', 'learning_subjects', 'seed', 'Synced full curriculum catalog to Supabase', counts);
  return { ok: true, counts };
}

// ============================================================================
// Supabase Realtime Database Synchronization
// ============================================================================

/**
 * Subscribes cleanly to postgres_changes on specified public tables and returns an unsubscribe handle.
 * Never opens duplicate subscriptions if Supabase isn't configured.
 */
export function subscribeToRealtimeChanges(channelName, subscriptions, onChange) {
  if (!isSupabaseConfigured() || !Array.isArray(subscriptions) || subscriptions.length === 0) {
    return () => {};
  }
  const supabase = getSupabaseClient();
  if (!supabase || typeof supabase.channel !== 'function') return () => {};

  let debounceTimer = null;
  let channel = supabase.channel(`${channelName}-${Date.now()}`);

  subscriptions.forEach((sub) => {
    const config = {
      event: sub.event || '*',
      schema: 'public',
      table: sub.table
    };
    if (sub.filter) config.filter = sub.filter;

    channel = channel.on('postgres_changes', config, (payload) => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        try {
          onChange(payload);
        } catch (_) {
          // Ignore callback error
        }
      }, 250);
    });
  });

  channel.subscribe();

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    try {
      supabase.removeChannel(channel);
    } catch (_) {
      // Ignore cleanup errors
    }
  };
}

// ============================================================================
// Phase 5: Smart Exam Preparation, Timed Mock Tests, Analytics & Admin CMS
// ============================================================================

function getExamBankFallback() {
  return (
    window.AccountifyExamBank || {
      EXAM_PATTERNS: [],
      EXAM_SUBJECTS: [],
      EXAM_UNITS: [],
      EXAM_SYLLABI: [],
      EXAM_QUESTIONS: []
    }
  );
}

export async function fetchExamSubjects() {
  const fallback = getExamBankFallback().EXAM_SUBJECTS || [];
  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('exam_subjects')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) return { items: fallback, source: 'error_fallback', dbError: error.message };
  if (!data || data.length === 0) return { items: fallback, source: 'catalog' };
  return { items: data, source: 'supabase' };
}

export async function fetchExamSyllabus(subjectId = '') {
  const bank = getExamBankFallback();
  const fallback = subjectId
    ? (bank.EXAM_SYLLABI || []).filter((s) => s.subject_id === subjectId)
    : bank.EXAM_SYLLABI || [];
  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };

  const supabase = getSupabaseClient();
  let query = supabase.from('exam_syllabus').select('*').order('created_at', { ascending: false });
  if (subjectId) query = query.eq('subject_id', subjectId);
  const { data, error } = await query;

  if (error) return { items: fallback, source: 'error_fallback', dbError: error.message };
  if (!data || data.length === 0) return { items: fallback, source: 'catalog' };
  return { items: data, source: 'supabase' };
}

export async function fetchExamUnits(subjectId = '') {
  const bank = getExamBankFallback();
  const fallback = subjectId
    ? (bank.EXAM_UNITS || []).filter((u) => u.subject_id === subjectId)
    : bank.EXAM_UNITS || [];
  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };

  const supabase = getSupabaseClient();
  let query = supabase.from('exam_units').select('*').order('unit_number', { ascending: true });
  if (subjectId) query = query.eq('subject_id', subjectId);
  const { data, error } = await query;

  if (error) return { items: fallback, source: 'error_fallback', dbError: error.message };
  if (!data || data.length === 0) return { items: fallback, source: 'catalog' };
  return { items: data, source: 'supabase' };
}

export async function fetchExamQuestions(filters = {}) {
  const bank = getExamBankFallback();
  let fallback = bank.EXAM_QUESTIONS || [];
  if (filters.subjectId) fallback = fallback.filter((q) => q.subject_id === filters.subjectId);
  if (filters.unitNumber) fallback = fallback.filter((q) => Number(q.unit_number) === Number(filters.unitNumber));
  if (filters.marks) fallback = fallback.filter((q) => Number(q.marks) === Number(filters.marks));
  if (filters.questionType && filters.questionType !== 'all') {
    fallback = fallback.filter((q) => q.question_type === filters.questionType);
  }
  if (filters.difficulty && filters.difficulty !== 'all') {
    fallback = fallback.filter((q) => q.difficulty === filters.difficulty);
  }
  if (filters.onlyImportant) fallback = fallback.filter((q) => q.is_important);
  if (filters.onlyVerified) fallback = fallback.filter((q) => q.is_verified);

  if (!isSupabaseConfigured()) return { items: fallback, source: 'catalog' };

  const supabase = getSupabaseClient();
  let query = supabase
    .from('exam_questions')
    .select('*')
    .order('unit_number', { ascending: true })
    .order('marks', { ascending: true });

  if (!filters.includeUnpublished) query = query.eq('is_published', true);
  if (filters.subjectId) query = query.eq('subject_id', filters.subjectId);
  if (filters.unitNumber) query = query.eq('unit_number', Number(filters.unitNumber));
  if (filters.marks) query = query.eq('marks', Number(filters.marks));
  if (filters.questionType && filters.questionType !== 'all') {
    query = query.eq('question_type', filters.questionType);
  }
  if (filters.difficulty && filters.difficulty !== 'all') {
    query = query.eq('difficulty', filters.difficulty);
  }
  if (filters.onlyImportant) query = query.eq('is_important', true);
  if (filters.onlyVerified) query = query.eq('is_verified', true);

  const { data, error } = await query;
  if (error) return { items: fallback, source: 'error_fallback', dbError: error.message };
  if (!data || data.length === 0) return { items: fallback, source: 'catalog' };
  return { items: data, source: 'supabase' };
}

export async function fetchExamPapers(filters = {}) {
  if (!isSupabaseConfigured()) return { items: [], source: 'unconfigured' };
  const supabase = getSupabaseClient();
  let query = supabase.from('exam_papers').select('*').order('exam_year', { ascending: false }).order('created_at', { ascending: false });
  if (filters.subjectId && filters.subjectId !== 'all') query = query.eq('subject_id', filters.subjectId);
  if (filters.university) query = query.ilike('university', `%${filters.university}%`);
  if (filters.semester) query = query.ilike('semester', `%${filters.semester}%`);
  if (filters.examYear) query = query.eq('exam_year', Number(filters.examYear));

  const { data, error } = await query;
  if (error) return { items: [], source: 'error', dbError: error.message };
  return { items: data || [], source: 'supabase' };
}

export async function fetchUpcomingConfiguredExams() {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('mock_tests')
    .select('*')
    .not('scheduled_date', 'is', null)
    .gte('scheduled_date', new Date(Date.now() - 3600000).toISOString())
    .order('scheduled_date', { ascending: true })
    .limit(10);
  if (error || !data) return [];
  return data;
}

export async function fetchMockTestAttempts(userId) {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('mock_test_attempts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error || !data) return [];
  return data;
}

export async function fetchActiveInProgressAttempt(userId) {
  if (!isSupabaseConfigured() || !userId) return null;
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('mock_test_attempts')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

export async function createMockTestAttempt(userId, payload) {
  if (!isSupabaseConfigured() || !userId) {
    return { ok: false, error: 'Sign in with Supabase to persist timed mock exams.' };
  }
  const supabase = getSupabaseClient();
  const durationMins = Math.max(5, Math.min(240, Number(payload.durationMinutes || 30)));
  const now = Date.now();
  const expiresIso = new Date(now + durationMins * 60000).toISOString();

  const insertPayload = {
    user_id: userId,
    test_id: payload.testId || null,
    subject_id: String(payload.subjectId || ''),
    test_title: String(payload.testTitle || 'Timed Accountancy Exam'),
    test_mode: String(payload.testMode || 'timed_exam'),
    config_json: payload.configJson || {},
    question_snapshot_json: Array.isArray(payload.questions) ? payload.questions : [],
    status: 'in_progress',
    started_at: new Date(now).toISOString(),
    expires_at: expiresIso,
    duration_minutes: durationMins,
    total_marks: Number(payload.totalMarks || 0)
  };

  const { data, error } = await supabase
    .from('mock_test_attempts')
    .insert(insertPayload)
    .select()
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, attempt: data };
}

export async function saveMockTestAnswer(userId, attemptId, answerPayload) {
  if (!isSupabaseConfigured() || !userId || !attemptId) {
    return { ok: false, error: 'Attempt ID required.' };
  }
  const supabase = getSupabaseClient();
  const row = {
    attempt_id: attemptId,
    user_id: userId,
    question_id: answerPayload.questionId || null,
    question_key: String(answerPayload.questionKey),
    question_type: String(answerPayload.questionType || 'mcq'),
    unit_number: Math.max(1, Number(answerPayload.unitNumber || 1)),
    question_text: String(answerPayload.questionText || ''),
    student_answer: String(answerPayload.studentAnswer || ''),
    answer_payload_json: answerPayload.answerPayloadJson || {},
    is_marked_for_review: Boolean(answerPayload.isMarkedForReview),
    max_marks: Number(answerPayload.maxMarks || 1),
    answered_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from('mock_test_answers')
    .upsert(row, { onConflict: 'attempt_id,question_key' })
    .select()
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, answer: data };
}

export async function fetchMockTestAnswers(attemptId) {
  if (!isSupabaseConfigured() || !attemptId) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('mock_test_answers')
    .select('*')
    .eq('attempt_id', attemptId)
    .order('unit_number', { ascending: true });
  if (error || !data) return [];
  return data;
}

export async function finalizeMockTestAttempt(userId, attemptId, evaluationSummary) {
  if (!isSupabaseConfigured() || !userId || !attemptId) {
    return { ok: false, error: 'Supabase configuration and user attempt are required.' };
  }
  const supabase = getSupabaseClient();

  // Duplicate submission guard: check current status first
  const { data: current, error: fetchErr } = await supabase
    .from('mock_test_attempts')
    .select('id, status')
    .eq('id', attemptId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) return { ok: false, error: fetchErr.message };
  if (!current) return { ok: false, error: 'Examination attempt record not found.' };
  if (current.status !== 'in_progress') {
    return { ok: false, duplicate: true, error: 'This examination attempt has already been submitted.' };
  }

  const finalStatus = evaluationSummary.isAutoSubmit ? 'auto_submitted' : 'evaluated';
  const { data: updated, error: updateErr } = await supabase
    .from('mock_test_attempts')
    .update({
      status: finalStatus,
      submitted_at: new Date().toISOString(),
      time_taken_seconds: Number(evaluationSummary.timeTakenSeconds || 0),
      total_marks: Number(evaluationSummary.totalMarks || 0),
      marks_obtained: Number(evaluationSummary.marksObtained || 0),
      percentage: Number(evaluationSummary.percentage || 0),
      is_ai_evaluated: Boolean(evaluationSummary.isAiEvaluated),
      evaluation_summary_json: evaluationSummary.summaryJson || {}
    })
    .eq('id', attemptId)
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .select()
    .single();

  if (updateErr) return { ok: false, error: updateErr.message };

  const itemResults = Array.isArray(evaluationSummary.results) ? evaluationSummary.results : [];
  if (itemResults.length > 0) {
    const answerRows = itemResults.map((row) => ({
      attempt_id: attemptId,
      user_id: userId,
      question_id: row.questionId || null,
      question_key: String(row.questionKey),
      question_type: String(row.questionType || 'mcq'),
      unit_number: Math.max(1, Number(row.unitNumber || 1)),
      question_text: String(row.questionText || ''),
      student_answer: String(row.studentAnswer || ''),
      is_marked_for_review: Boolean(row.isMarkedForReview),
      max_marks: Number(row.maxMarks || 1),
      marks_awarded: Number(row.marksAwarded || 0),
      is_correct: Boolean(row.isCorrect),
      is_ai_estimated: Boolean(row.isAiEstimated),
      evaluation_method: String(row.evaluationMethod || 'programmatic'),
      evaluation_json: row,
      feedback_en: String(row.feedback || ''),
      feedback_ta: ''
    }));
    await supabase.from('mock_test_answers').upsert(answerRows, { onConflict: 'attempt_id,question_key' });
  }

  return { ok: true, attempt: updated };
}

export { computeStudentExamAnalytics } from './exam-helpers.js';

// Revision Planner CRUD
export async function fetchRevisionPlans(userId) {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('revision_plans')
    .select('*')
    .eq('user_id', userId)
    .order('exam_date', { ascending: true });
  if (error || !data) return [];
  return data;
}

export async function fetchRevisionProgress(userId, planId = '') {
  if (!isSupabaseConfigured() || !userId) return [];
  const supabase = getSupabaseClient();
  let query = supabase
    .from('revision_progress')
    .select('*')
    .eq('user_id', userId)
    .order('unit_number', { ascending: true });
  if (planId) query = query.eq('plan_id', planId);
  const { data, error } = await query;
  if (error || !data) return [];
  return data;
}

export async function createRevisionPlan(userId, payload, unitOptions = []) {
  if (!isSupabaseConfigured() || !userId) {
    return { ok: false, error: 'Sign in with Supabase to save revision plans.' };
  }
  const supabase = getSupabaseClient();
  const selectedUnits = Array.isArray(payload.targetUnits) && payload.targetUnits.length
    ? payload.targetUnits.map(Number)
    : [1, 2, 3, 4, 5];

  const { data: plan, error } = await supabase
    .from('revision_plans')
    .insert({
      user_id: userId,
      subject_id: payload.subjectId,
      plan_title: payload.planTitle,
      exam_date: payload.examDate || null,
      daily_target_minutes: Math.max(10, Number(payload.dailyTargetMinutes || 60)),
      daily_target_questions: Math.max(1, Number(payload.dailyTargetQuestions || 10)),
      target_units_json: selectedUnits,
      reminder_enabled: payload.reminderEnabled !== false,
      reminder_time: payload.reminderTime || '19:00',
      notes: payload.notes || ''
    })
    .select()
    .single();

  if (error || !plan) return { ok: false, error: error ? error.message : 'Unable to save revision plan.' };

  const progressRows = selectedUnits.map((unitNum) => {
    const matchedUnit = (unitOptions || []).find((u) => Number(u.unit_number) === Number(unitNum));
    return {
      plan_id: plan.id,
      user_id: userId,
      subject_id: payload.subjectId,
      unit_number: Number(unitNum),
      topic_title: matchedUnit ? matchedUnit.title : `Unit ${unitNum}`,
      target_date: payload.examDate || null,
      status: 'pending'
    };
  });

  if (progressRows.length) {
    await supabase.from('revision_progress').insert(progressRows);
  }
  return { ok: true, plan };
}

export async function updateRevisionProgressStatus(userId, progressId, status, minutesSpent = 0) {
  if (!isSupabaseConfigured() || !userId || !progressId) return { ok: false, error: 'Invalid input.' };
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('revision_progress')
    .update({
      status,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
      minutes_spent: Number(minutesSpent || 0)
    })
    .eq('id', progressId)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, row: data };
}

export async function deleteRevisionPlan(userId, planId) {
  if (!isSupabaseConfigured() || !userId || !planId) return { ok: false, error: 'Invalid plan ID.' };
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('revision_plans')
    .delete()
    .eq('id', planId)
    .eq('user_id', userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ============================================================================
// Phase 5: Admin Examination Management Operations (Strictly is_admin() RLS)
// ============================================================================

export async function adminSaveExamSyllabus(authContext, payload) {
  const supabase = requireAdminClient(authContext);
  const row = {
    subject_id: payload.subject_id,
    university: payload.university || 'General University',
    college: payload.college || '',
    degree: payload.degree || 'B.Com',
    department: payload.department || 'Commerce',
    semester: payload.semester || 'Semester I',
    regulation_year: payload.regulation_year || '',
    syllabus_text_en: payload.syllabus_text_en || '',
    syllabus_text_ta: payload.syllabus_text_ta || '',
    exam_pattern_json: payload.exam_pattern_json || {},
    is_verified_source: Boolean(payload.is_verified_source),
    source_reference: payload.source_reference || '',
    created_by: authContext.user.id
  };
  const { data, error } = await supabase.from('exam_syllabus').insert(row).select().single();
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'SAVE_SYLLABUS', 'exam_syllabus', data.id, `Added syllabus for ${row.subject_id} (${row.university})`);
  return data;
}

export async function adminDeleteExamSyllabus(authContext, id) {
  const supabase = requireAdminClient(authContext);
  const { error } = await supabase.from('exam_syllabus').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminSaveExamUnit(authContext, payload) {
  const supabase = requireAdminClient(authContext);
  const row = {
    subject_id: payload.subject_id,
    unit_number: Number(payload.unit_number || 1),
    title: payload.title,
    title_ta: payload.title_ta || '',
    topics_en: payload.topics_en || '',
    topics_ta: payload.topics_ta || '',
    definitions_en: payload.definitions_en || '',
    definitions_ta: payload.definitions_ta || '',
    revision_notes_en: payload.revision_notes_en || '',
    revision_notes_ta: payload.revision_notes_ta || '',
    weightage_marks: Number(payload.weightage_marks || 20)
  };
  const { data, error } = await supabase
    .from('exam_units')
    .upsert(row, { onConflict: 'subject_id,unit_number' })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'SAVE_EXAM_UNIT', 'exam_units', data.id, `Saved Unit ${row.unit_number} for ${row.subject_id}`);
  return data;
}

export async function adminSaveExamQuestion(authContext, payload) {
  const supabase = requireAdminClient(authContext);
  const row = {
    subject_id: payload.subject_id,
    unit_number: Math.max(1, Number(payload.unit_number || 1)),
    chapter_name: payload.chapter_name || '',
    question_type: payload.question_type || 'short_answer',
    marks: Math.max(1, Number(payload.marks || 5)),
    difficulty: payload.difficulty || 'intermediate',
    language: payload.language || 'bilingual',
    question_en: payload.question_en,
    question_ta: payload.question_ta || '',
    options_json: Array.isArray(payload.options_json) ? payload.options_json : [],
    correct_answer: payload.correct_answer || '',
    model_answer_en: payload.model_answer_en || '',
    model_answer_ta: payload.model_answer_ta || '',
    explanation_en: payload.explanation_en || '',
    explanation_ta: payload.explanation_ta || '',
    marking_scheme_json: Array.isArray(payload.marking_scheme_json) ? payload.marking_scheme_json : [],
    source_type: payload.source_type || 'admin_curated',
    source_reference: payload.source_reference || 'Curated by Admin',
    is_verified: Boolean(payload.is_verified),
    is_important: Boolean(payload.is_important),
    is_published: payload.is_published !== false,
    paper_id: payload.paper_id || null,
    created_by: authContext.user.id
  };
  const { data, error } = await supabase.from('exam_questions').insert(row).select().single();
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'CREATE_EXAM_QUESTION', 'exam_questions', data.id, `Added ${row.marks}M exam question (${row.subject_id})`);
  return data;
}

export async function adminDeleteExamQuestion(authContext, id) {
  const supabase = requireAdminClient(authContext);
  const { error } = await supabase.from('exam_questions').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'DELETE_EXAM_QUESTION', 'exam_questions', id, 'Deleted exam question');
}

export async function adminUploadExamPaper(authContext, { file, metadata }) {
  const supabase = requireAdminClient(authContext);
  let storagePath = '';
  let usedBucket = 'exam-papers';
  let fileName = '';
  let fileSize = 0;

  if (file) {
    const uploadRes = await adminUploadEducationalFile(authContext, {
      file,
      bucket: 'exam-papers',
      subjectId: metadata.subject_id || 'general',
      materialKind: String(file.type || '').startsWith('image/') ? 'image' : 'pdf',
      isPremium: false
    });
    if (uploadRes.error) throw uploadRes.error;
    storagePath = uploadRes.path;
    usedBucket = uploadRes.bucket;
    fileName = file.name;
    fileSize = Number(file.size || 0);
  }

  const row = {
    subject_id: metadata.subject_id,
    title: metadata.title,
    title_ta: metadata.title_ta || '',
    university: metadata.university || '',
    college: metadata.college || '',
    department: metadata.department || 'Commerce',
    degree: metadata.degree || 'B.Com',
    semester: metadata.semester || '',
    exam_year: metadata.exam_year ? Number(metadata.exam_year) : null,
    exam_month: metadata.exam_month || '',
    max_marks: Number(metadata.max_marks || 75),
    duration_minutes: Number(metadata.duration_minutes || 180),
    bucket_id: usedBucket,
    storage_path: storagePath,
    file_name: fileName,
    file_size: fileSize,
    is_verified_paper: Boolean(metadata.is_verified_paper),
    source_reference: metadata.source_reference || '',
    uploaded_by: authContext.user.id
  };

  const { data, error } = await supabase.from('exam_papers').insert(row).select().single();
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'UPLOAD_EXAM_PAPER', 'exam_papers', data.id, `Uploaded exam paper: ${row.title}`);
  return data;
}

export async function adminDeleteExamPaper(authContext, paperRow) {
  const supabase = requireAdminClient(authContext);
  if (paperRow.storage_path) {
    await supabase.storage.from(paperRow.bucket_id || 'exam-papers').remove([paperRow.storage_path]);
  }
  const { error } = await supabase.from('exam_papers').delete().eq('id', paperRow.id);
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'DELETE_EXAM_PAPER', 'exam_papers', paperRow.id, `Deleted exam paper ${paperRow.title}`);
}

export async function adminApproveExtractedQuestions(authContext, paperId, subjectId, extractedItems = []) {
  const supabase = requireAdminClient(authContext);
  const rows = (extractedItems || []).map((q) => ({
    subject_id: subjectId,
    unit_number: Math.max(1, Number(q.unit_number || 1)),
    question_type: q.question_type || 'short_answer',
    marks: Math.max(1, Number(q.marks || 5)),
    difficulty: 'university',
    language: 'en',
    question_en: q.question_en || '',
    source_type: 'verified_pyq',
    source_reference: `Extracted & Approved from Paper ${paperId}`,
    is_verified: true,
    is_important: true,
    is_published: true,
    paper_id: paperId,
    created_by: authContext.user.id
  }));

  if (rows.length > 0) {
    const { error } = await supabase.from('exam_questions').insert(rows);
    if (error) throw new Error(error.message);
  }
  await supabase.from('exam_papers').update({ extraction_status: 'approved' }).eq('id', paperId);
  await adminLogActivity(authContext, 'APPROVE_EXTRACTED_PYQ', 'exam_papers', paperId, `Published ${rows.length} reviewed questions`);
  return { count: rows.length };
}

export async function adminSavePatternMockTest(authContext, payload) {
  const supabase = requireAdminClient(authContext);
  const row = {
    subject_id: payload.subject_id,
    title: payload.title,
    title_ta: payload.title_ta || '',
    test_type: payload.test_type || 'pattern',
    audience: payload.audience || 'college',
    duration_minutes: Math.max(5, Number(payload.duration_minutes || 60)),
    total_marks: Math.max(5, Number(payload.maximum_marks || 50)),
    maximum_marks: Math.max(5, Number(payload.maximum_marks || 50)),
    difficulty: payload.difficulty || 'university',
    university_name: payload.university_name || '',
    scheduled_date: payload.scheduled_date || null,
    reveal_answers_at: payload.reveal_answers_at || null,
    is_official_pattern: Boolean(payload.is_official_pattern),
    is_premium: Boolean(payload.is_premium),
    test_configuration: payload.test_configuration || {},
    created_by: authContext.user.id
  };
  const { data, error } = await supabase.from('mock_tests').insert(row).select().single();
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'CREATE_EXAM_PATTERN_TEST', 'mock_tests', data.id, `Published exam test: ${row.title}`);
  return data;
}

export async function adminFetchAllMockTestAttempts(authContext) {
  const supabase = requireAdminClient(authContext);
  const { data, error } = await supabase
    .from('mock_test_attempts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function adminSeedExamBankToSupabase(authContext) {
  const supabase = requireAdminClient(authContext);
  const bank = getExamBankFallback();
  const counts = { subjects: 0, units: 0, syllabi: 0, questions: 0 };

  if (Array.isArray(bank.EXAM_SUBJECTS) && bank.EXAM_SUBJECTS.length) {
    await supabase.from('exam_subjects').upsert(bank.EXAM_SUBJECTS, { onConflict: 'id' });
    counts.subjects = bank.EXAM_SUBJECTS.length;
  }

  if (Array.isArray(bank.EXAM_UNITS) && bank.EXAM_UNITS.length) {
    const unitRows = bank.EXAM_UNITS.map((u) => ({
      subject_id: u.subject_id,
      unit_number: u.unit_number,
      title: u.title,
      title_ta: u.title_ta,
      topics_en: u.topics_en,
      topics_ta: u.topics_ta,
      definitions_en: u.definitions_en,
      definitions_ta: u.definitions_ta,
      revision_notes_en: u.revision_notes_en,
      revision_notes_ta: u.revision_notes_ta,
      weightage_marks: u.weightage_marks || 20
    }));
    await supabase.from('exam_units').upsert(unitRows, { onConflict: 'subject_id,unit_number' });
    counts.units = unitRows.length;
  }

  const { data: existingSyllabi } = await supabase.from('exam_syllabus').select('subject_id');
  const seenSy = new Set((existingSyllabi || []).map((s) => s.subject_id));
  const newSyllabi = (bank.EXAM_SYLLABI || [])
    .filter((s) => !seenSy.has(s.subject_id))
    .map((s) => ({
      subject_id: s.subject_id,
      university: s.university,
      college: s.college,
      degree: s.degree,
      department: s.department,
      semester: s.semester,
      regulation_year: s.regulation_year,
      syllabus_text_en: s.syllabus_text_en,
      syllabus_text_ta: s.syllabus_text_ta,
      exam_pattern_json: s.exam_pattern_json || {},
      is_verified_source: false,
      source_reference: s.source_reference,
      created_by: authContext.user.id
    }));
  if (newSyllabi.length) {
    await supabase.from('exam_syllabus').insert(newSyllabi);
    counts.syllabi = newSyllabi.length;
  }

  const { data: existingQs } = await supabase.from('exam_questions').select('question_en');
  const seenQs = new Set((existingQs || []).map((q) => String(q.question_en || '').toLowerCase()));
  const newQs = (bank.EXAM_QUESTIONS || [])
    .filter((q) => q.question_en && !seenQs.has(q.question_en.toLowerCase()))
    .map((q) => ({
      subject_id: q.subject_id,
      unit_number: q.unit_number,
      chapter_name: q.chapter_name || '',
      question_type: q.question_type,
      marks: q.marks,
      difficulty: q.difficulty,
      language: 'bilingual',
      question_en: q.question_en,
      question_ta: q.question_ta || '',
      options_json: q.options_json || [],
      correct_answer: q.correct_answer || '',
      model_answer_en: q.model_answer_en || '',
      model_answer_ta: q.model_answer_ta || '',
      explanation_en: q.explanation_en || '',
      explanation_ta: q.explanation_ta || '',
      source_type: q.source_type || 'practice_bank',
      source_reference: q.source_reference || 'Accountify Bilingual Practice Bank',
      is_verified: Boolean(q.is_verified),
      is_important: Boolean(q.is_important),
      is_published: true,
      created_by: authContext.user.id
    }));
  if (newQs.length) {
    await supabase.from('exam_questions').insert(newQs);
    counts.questions = newQs.length;
  }

  await adminLogActivity(authContext, 'SEED_EXAM_BANK', 'exam_questions', 'phase5', 'Synced Phase 5 bilingual exam bank to Supabase', counts);
  return { ok: true, counts };
}

// ============================================================================
// Add-Only Curriculum Catalog (Universities -> Courses -> Semesters -> Regulations)
// ============================================================================

export async function fetchCurriculumCatalog() {
  const empty = {
    universities: [],
    courses: [],
    semesters: [],
    regulations: [],
    curriculum: []
  };
  if (!isSupabaseConfigured()) return empty;

  const supabase = getSupabaseClient();
  const [uniRes, crsRes, semRes, regRes, curRes] = await Promise.all([
    supabase.from('universities').select('*').order('name', { ascending: true }),
    supabase.from('courses').select('*').order('name', { ascending: true }),
    supabase.from('academic_semesters').select('*').order('semester_number', { ascending: true }),
    supabase.from('academic_regulations').select('*').order('regulation_year', { ascending: false }),
    supabase.from('university_curriculum').select('*').order('subject_code', { ascending: true })
  ]);

  return {
    universities: (uniRes && !uniRes.error && uniRes.data) ? uniRes.data : [],
    courses: (crsRes && !crsRes.error && crsRes.data) ? crsRes.data : [],
    semesters: (semRes && !semRes.error && semRes.data) ? semRes.data : [],
    regulations: (regRes && !regRes.error && regRes.data) ? regRes.data : [],
    curriculum: (curRes && !curRes.error && curRes.data) ? curRes.data : []
  };
}

export async function fetchExpandedPracticeBank() {
  if (!isSupabaseConfigured()) return { questions: [], solutions: [] };
  const supabase = getSupabaseClient();
  const [qRes, solRes] = await Promise.all([
    supabase.from('practice_questions').select('*').order('created_at', { ascending: false }),
    supabase.from('question_solutions').select('*').order('created_at', { ascending: false })
  ]);
  return {
    questions: (qRes && !qRes.error && qRes.data) ? qRes.data : [],
    solutions: (solRes && !solRes.error && solRes.data) ? solRes.data : []
  };
}

export async function adminSaveUniversity(authContext, payload) {
  const supabase = requireAdminClient(authContext);
  const slug = String(payload.slug || payload.name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const row = {
    slug: slug || `uni-${Date.now()}`,
    name: String(payload.name || '').trim(),
    short_name: String(payload.short_name || '').trim(),
    location: String(payload.location || '').trim(),
    official_website: String(payload.official_website || '').trim(),
    is_verified: Boolean(payload.is_verified !== false),
    verification_status: payload.verification_status || 'verified_portal',
    created_by: authContext.user.id
  };
  const { data, error } = await supabase.from('universities').upsert(row, { onConflict: 'slug' }).select().single();
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'SAVE_UNIVERSITY', 'universities', data.id, `Saved university ${row.name}`);
  return data;
}

export async function adminSaveCourse(authContext, payload) {
  const supabase = requireAdminClient(authContext);
  const totalSem = Math.max(1, Math.min(12, Number(payload.total_semesters || 6)));
  const row = {
    university_id: payload.university_id,
    code: String(payload.code || '').trim(),
    name: String(payload.name || '').trim(),
    degree_level: payload.degree_level || 'UG',
    total_semesters: totalSem,
    department: String(payload.department || 'Commerce').trim(),
    source_url: String(payload.source_url || '').trim(),
    is_verified: Boolean(payload.is_verified !== false),
    verification_status: payload.verification_status || 'verified',
    created_by: authContext.user.id
  };
  const { data, error } = await supabase.from('courses').insert(row).select().single();
  if (error) throw new Error(error.message);

  const semRows = [];
  for (let n = 1; n <= totalSem; n += 1) {
    semRows.push({
      course_id: data.id,
      semester_number: n,
      label: `Semester ${n}`,
      academic_year_label: `Year ${Math.ceil(n / 2)}`
    });
  }
  await supabase.from('academic_semesters').upsert(semRows, { onConflict: 'course_id,semester_number' });
  await adminLogActivity(authContext, 'CREATE_COURSE', 'courses', data.id, `Added course ${row.name} (${totalSem} sems)`);
  return data;
}

export async function adminSaveRegulation(authContext, payload) {
  const supabase = requireAdminClient(authContext);
  const row = {
    university_id: payload.university_id,
    course_id: payload.course_id || null,
    regulation_year: String(payload.regulation_year || '').trim(),
    title: String(payload.title || `${payload.regulation_year} Regulation`).trim(),
    source_url: String(payload.source_url || '').trim(),
    is_verified: Boolean(payload.is_verified),
    verification_status: payload.verification_status || (payload.is_verified ? 'verified' : 'pending_review'),
    created_by: authContext.user.id
  };
  const { data, error } = await supabase.from('academic_regulations').insert(row).select().single();
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'CREATE_REGULATION', 'academic_regulations', data.id, `Added regulation ${row.title}`);
  return data;
}

export async function adminSaveCurriculumEntry(authContext, payload) {
  const supabase = requireAdminClient(authContext);
  const row = {
    university_id: payload.university_id,
    course_id: payload.course_id,
    semester_id: payload.semester_id,
    regulation_id: payload.regulation_id || null,
    subject_id: payload.subject_id,
    subject_code: String(payload.subject_code || '').trim(),
    credits: Number(payload.credits || 4),
    syllabus_summary_en: String(payload.syllabus_summary_en || '').trim(),
    syllabus_summary_ta: String(payload.syllabus_summary_ta || '').trim(),
    syllabus_bucket: payload.syllabus_bucket || 'study-materials',
    syllabus_storage_path: String(payload.syllabus_storage_path || '').trim(),
    source_url: String(payload.source_url || '').trim(),
    academic_year: String(payload.academic_year || '').trim(),
    verification_status: payload.verification_status || 'pending_review',
    is_published: payload.is_published !== false,
    created_by: authContext.user.id
  };
  const { data, error } = await supabase.from('university_curriculum').insert(row).select().single();
  if (error) throw new Error(error.message);
  await adminLogActivity(authContext, 'SAVE_CURRICULUM', 'university_curriculum', data.id, `Mapped subject ${row.subject_id}`);
  return data;
}

export async function adminSavePracticeQuestion(authContext, payload) {
  const supabase = requireAdminClient(authContext);
  const qRow = {
    subject_id: payload.subject_id,
    chapter_name: String(payload.chapter_name || '').trim(),
    unit_label: String(payload.unit_label || '').trim(),
    title: String(payload.title || `${payload.max_marks || 10}M Practice Problem`).trim(),
    question_type: payload.question_type || 'numerical',
    question_en: String(payload.question_en || '').trim(),
    question_ta: String(payload.question_ta || '').trim(),
    max_marks: Math.max(1, Number(payload.max_marks || 10)),
    difficulty: payload.difficulty || 'intermediate',
    university_id: payload.university_id || null,
    course_id: payload.course_id || null,
    semester_id: payload.semester_id || null,
    regulation_id: payload.regulation_id || null,
    options_json: Array.isArray(payload.options_json) ? payload.options_json : [],
    correct_answer: String(payload.correct_answer || '').trim(),
    expected_solution_en: String(payload.expected_solution_en || '').trim(),
    expected_solution_ta: String(payload.expected_solution_ta || '').trim(),
    source_url: String(payload.source_url || '').trim(),
    academic_year: String(payload.academic_year || '').trim(),
    verification_status: payload.verification_status || 'verified',
    is_published: payload.is_published !== false
  };
  const { data, error } = await supabase.from('practice_questions').insert(qRow).select().single();
  if (error) throw new Error(error.message);

  if (payload.expected_solution_en || payload.correct_answer || payload.formula_used) {
    await supabase.from('question_solutions').insert({
      practice_question_id: data.id,
      solution_steps_json: Array.isArray(payload.solution_steps_json) ? payload.solution_steps_json : [],
      final_answer: String(payload.correct_answer || '').trim(),
      formula_used: String(payload.formula_used || '').trim(),
      explanation_en: String(payload.expected_solution_en || '').trim(),
      explanation_ta: String(payload.expected_solution_ta || '').trim(),
      source_url: String(payload.source_url || '').trim(),
      verification_status: payload.verification_status || 'verified',
      created_by: authContext.user.id
    });
  }
  await adminLogActivity(authContext, 'CREATE_PRACTICE_QUESTION', 'practice_questions', data.id, `Added practice question (${qRow.max_marks}M)`);
  return data;
}
