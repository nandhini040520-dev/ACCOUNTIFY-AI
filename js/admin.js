/**
 * Accountify AI — Role-Protected Admin Content Management & Analytics Dashboard
 * Enforced strictly by profiles.role === 'admin' and PostgreSQL RLS is_admin().
 * Features:
 * - Platform Overview, AI Usage Stats & Database Activity
 * - Registered Students Management, Login History, Practice Activity & Test Results
 * - Books & Legal PDF Library Management (including Storage PDF uploads)
 * - YouTube Video Management (Add, Edit, Delete, Toggle Free/Premium)
 * - Notes, Formulas, Mock Tests, Subjects & Chapters Management
 */

import {
  fetchSubjectsList,
  fetchChaptersList,
  fetchLessonsList,
  fetchNotesList,
  fetchFormulasList,
  fetchVideosList,
  fetchMockTestsList,
  fetchStudyMaterialsList,
  fetchUploadedFilesList,
  adminCreateSubject,
  adminDeleteSubject,
  adminCreateChapter,
  adminDeleteChapter,
  adminSaveLesson,
  adminDeleteLesson,
  adminUploadNotePdf,
  adminUploadEducationalFile,
  adminDeleteUploadedFile,
  getSignedStorageUrl,
  adminSaveNote,
  adminDeleteNote,
  adminSaveFormula,
  adminDeleteFormula,
  adminSaveVideoFull,
  adminDeleteVideo,
  adminCreateMockTest,
  adminDeleteMockTest,
  adminAddQuestion,
  adminTogglePremiumFlag,
  adminSaveStudyMaterial,
  adminDeleteStudyMaterial,
  adminUpdateStudentProfile,
  adminFetchAnalyticsSnapshot,
  adminSeedCurriculumToSupabase,
  fetchExamSubjects,
  fetchExamUnits,
  fetchExamSyllabus,
  fetchExamQuestions,
  fetchExamPapers,
  adminSaveExamSyllabus,
  adminDeleteExamSyllabus,
  adminSaveExamUnit,
  adminSaveExamQuestion,
  adminDeleteExamQuestion,
  adminUploadExamPaper,
  adminDeleteExamPaper,
  adminApproveExtractedQuestions,
  adminSavePatternMockTest,
  adminFetchAllMockTestAttempts,
  adminSeedExamBankToSupabase,
  fetchCurriculumCatalog,
  fetchExpandedPracticeBank,
  adminSaveUniversity,
  adminSaveCourse,
  adminSaveRegulation,
  adminSaveCurriculumEntry,
  adminSavePracticeQuestion,
  subscribeToRealtimeChanges
} from './content-service.js';
import { invokeAiEdgeFunction } from './ai-service.js';
import { isAdminUser } from './subscription.js';

function initAdminCms() {
  const ui = window.AccountifyUI;
  const engine = window.AccountifyEngine;
  if (!ui) return;

  const tabsNav = document.getElementById('adminTabsNav');
  const container = document.getElementById('adminSectionContainer');
  const statusBanner = document.getElementById('adminStatusBanner');
  const workspace = document.getElementById('adminWorkspace');
  const deniedPanel = document.getElementById('adminAccessDenied');

  const TABS = [
    { key: 'overview', label: 'Analytics & AI Stats' },
    { key: 'students', label: 'Students & Activity' },
    { key: 'books', label: 'Books & PDFs' },
    { key: 'videos', label: 'YouTube Videos' },
    { key: 'notes', label: 'Notes' },
    { key: 'formulas', label: 'Formulas' },
    { key: 'tests', label: 'Mock Tests' },
    { key: 'exams', label: 'Exam Management' },
    { key: 'curriculum', label: 'Universities & Curriculum' },
    { key: 'subjects', label: 'Subjects & Chapters' }
  ];

  let activeTab = 'overview';
  let authContext = null;
  let subjects = [];
  let chapters = [];
  let lessons = [];
  let notes = [];
  let formulas = [];
  let videos = [];
  let tests = [];
  let books = [];
  let uploadedFiles = [];
  let examSubjects = [];
  let examUnits = [];
  let examSyllabi = [];
  let examQuestions = [];
  let examPapers = [];
  let studentExamAttempts = [];
  let curriculumCatalog = { universities: [], courses: [], semesters: [], regulations: [], curriculum: [] };
  let expandedPracticeQuestions = [];
  let realtimeCleanup = null;
  let analytics = {
    stats: {},
    profiles: [],
    logins: [],
    practiceAttempts: [],
    testAttempts: [],
    aiUsage: [],
    adminActivity: []
  };
  let editingVideoId = '';
  let editingBookId = '';

  function showStatus(type, msg) {
    if (!statusBanner) return;
    if (!msg) {
      statusBanner.className = 'form-feedback';
      statusBanner.textContent = '';
      return;
    }
    statusBanner.className = `form-feedback visible ${type}`;
    statusBanner.textContent = msg;
  }

  function isUuid(id) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''));
  }

  function subjectOptionsHtml() {
    return subjects.map((s) => `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(s.name)}</option>`).join('');
  }

  function renderTabs() {
    if (!tabsNav) return;
    tabsNav.innerHTML = TABS.map(
      (t) => `
      <button type="button" class="lab-tab ${t.key === activeTab ? 'active' : ''}" data-admin-tab="${t.key}">
        ${ui.escapeHtml(t.label)}
      </button>
    `
    ).join('');

    tabsNav.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-admin-tab');
        renderTabs();
        renderSection();
      });
    });
  }

  function renderOverviewAdmin() {
    const st = analytics.stats || {};
    const aiByType = {};
    (analytics.aiUsage || []).forEach((u) => {
      aiByType[u.request_type] = (aiByType[u.request_type] || 0) + 1;
    });

    const kpis = [
      { label: 'Registered Students', value: st.total_students ?? analytics.profiles.length, sub: `${st.active_users_7d ?? 0} active in last 7 days` },
      { label: 'Login Events', value: st.total_logins ?? analytics.logins.length, sub: 'Tracked in login_history' },
      { label: 'Practice & Mock Tests', value: (st.total_practice_attempts || 0) + (st.total_test_attempts || 0), sub: `Avg Practice ${st.avg_practice_percentage ?? 0}% • Avg Test ${st.avg_test_percentage ?? 0}%` },
      { label: 'AI Usage (Total / 24h)', value: `${st.total_ai_requests ?? analytics.aiUsage.length} / ${st.ai_requests_24h ?? 0}`, sub: `${books.length} books • ${notes.length} notes • ${videos.length} videos` }
    ];

    container.innerHTML = `
      <section class="kpi-grid" style="margin-bottom:20px;">
        ${kpis
          .map(
            (k) => `
          <article class="kpi-card">
            <span class="kpi-label">${ui.escapeHtml(k.label)}</span>
            <div class="kpi-value">${ui.escapeHtml(String(k.value))}</div>
            <div class="kpi-sub">${ui.escapeHtml(k.sub)}</div>
          </article>
        `
          )
          .join('')}
      </section>

      <div class="lab-split">
        <div class="card">
          <div class="panel-header">
            <h2 class="panel-title">AI Usage Breakdown by Endpoint</h2>
            <span class="badge badge-blue">Server Logged</span>
          </div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>AI Endpoint</th><th class="num">Requests</th></tr></thead>
              <tbody>
                ${Object.keys(aiByType).length
                  ? Object.entries(aiByType)
                      .map(([k, v]) => `<tr><td class="mono">${ui.escapeHtml(k)}</td><td class="num"><strong>${v}</strong></td></tr>`)
                      .join('')
                  : '<tr><td colspan="2" class="text-muted">No AI usage records logged yet.</td></tr>'}
              </tbody>
            </table>
          </div>

          <div style="margin-top:18px;">
            <h3 class="panel-title" style="font-size:15px; margin-bottom:10px;">Database Content Inventory</h3>
            <div class="grid-2" style="gap:10px;">
              <div class="profile-meta-row"><span class="profile-meta-label">Subjects</span><strong>${subjects.length}</strong></div>
              <div class="profile-meta-row"><span class="profile-meta-label">Study Notes &amp; PDFs</span><strong>${notes.length}</strong></div>
              <div class="profile-meta-row"><span class="profile-meta-label">Books &amp; OER Materials</span><strong>${books.length}</strong></div>
              <div class="profile-meta-row"><span class="profile-meta-label">YouTube Videos</span><strong>${videos.length}</strong></div>
              <div class="profile-meta-row"><span class="profile-meta-label">Formulas</span><strong>${formulas.length}</strong></div>
              <div class="profile-meta-row"><span class="profile-meta-label">Mock Tests</span><strong>${tests.length}</strong></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="panel-header" style="flex-wrap:wrap; gap:8px;">
            <h2 class="panel-title">Database &amp; Admin Activity Overview</h2>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" id="syncCurriculumToDbBtn" class="btn btn-sm btn-primary">Sync Catalog to Supabase</button>
              <button type="button" id="refreshAdminStatsBtn" class="btn btn-sm btn-secondary">Refresh</button>
            </div>
          </div>
          <p class="text-muted" style="font-size:12.5px; margin-bottom:12px;">
            Sync pushes all 13 subjects, chapters, 19 formulas, verified YouTube videos, open textbooks &amp; mock tests into PostgreSQL without duplicating existing records. Uploaded files: <strong>${uploadedFiles.length}</strong>.
          </p>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Action</th><th>Summary</th><th>Time</th></tr></thead>
              <tbody>
                ${(analytics.adminActivity || []).length
                  ? analytics.adminActivity
                      .slice(0, 12)
                      .map(
                        (a) => `
                    <tr>
                      <td><span class="badge">${ui.escapeHtml(a.action_type)}</span></td>
                      <td>${ui.escapeHtml(a.summary || a.target_table)}</td>
                      <td class="text-muted" style="font-size:11.5px;">${new Date(a.created_at).toLocaleString()}</td>
                    </tr>
                  `
                      )
                      .join('')
                  : '<tr><td colspan="3" class="text-muted">No admin audit logs recorded yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const refBtn = document.getElementById('refreshAdminStatsBtn');
    if (refBtn) {
      refBtn.addEventListener('click', async () => {
        analytics = await adminFetchAnalyticsSnapshot(authContext);
        showStatus('success', 'Analytics snapshot refreshed from Supabase.');
        renderSection();
      });
    }

    const syncBtn = document.getElementById('syncCurriculumToDbBtn');
    if (syncBtn) {
      syncBtn.addEventListener('click', async () => {
        syncBtn.disabled = true;
        syncBtn.textContent = 'Syncing to Supabase...';
        try {
          const res = await adminSeedCurriculumToSupabase(authContext);
          const c = res.counts || {};
          showStatus(
            'success',
            `Synced to Supabase: ${c.subjects || 0} subjects, ${c.chapters || 0} chapters, ${c.formulas || 0} formulas, ${c.videos || 0} videos, ${c.materials || 0} books, ${c.notes || 0} notes, ${c.tests || 0} tests!`
          );
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err && err.message ? err.message : 'Curriculum sync failed.');
        } finally {
          syncBtn.disabled = false;
          syncBtn.textContent = 'Sync Catalog to Supabase';
        }
      });
    }
  }

  function renderStudentsAdmin() {
    const profiles = analytics.profiles || [];
    const logins = analytics.logins || [];
    const practice = analytics.practiceAttempts || [];
    const testRes = analytics.testAttempts || [];

    container.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="card">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Registered Students &amp; Account Management (${profiles.length})</h2>
              <p class="text-dim" style="font-size:12.5px;">Authorized admins can manage student tier or suspension status via RLS.</p>
            </div>
          </div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Student</th><th>College / Dept / Sem</th><th>Role &amp; Plan</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${profiles.length
                  ? profiles
                      .map(
                        (p) => `
                    <tr>
                      <td>
                        <strong>${ui.escapeHtml(p.full_name || 'Student')}</strong>
                        <div class="mono text-muted" style="font-size:11px;">${ui.escapeHtml(p.id)}</div>
                      </td>
                      <td>
                        <div>${ui.escapeHtml(p.college_name || '—')}</div>
                        <div class="text-muted" style="font-size:11.5px;">${ui.escapeHtml([p.degree, p.department, p.current_semester || p.academic_year].filter(Boolean).join(' • '))}</div>
                      </td>
                      <td>
                        <span class="badge ${p.role === 'admin' ? 'badge-indigo' : 'badge-blue'}">${ui.escapeHtml(p.role)}</span>
                        <span class="badge ${p.subscription_tier === 'premium' ? 'badge-amber' : ''}">${ui.escapeHtml(p.subscription_tier)}</span>
                      </td>
                      <td><span class="badge ${p.account_status === 'suspended' ? 'badge-amber' : 'badge-green'}">${ui.escapeHtml(p.account_status || 'active')}</span></td>
                      <td>
                        ${p.role !== 'admin'
                          ? `<div style="display:flex; gap:6px; flex-wrap:wrap;">
                               <button type="button" class="btn btn-sm btn-secondary" data-toggle-student-tier="${ui.escapeHtml(p.id)}:${ui.escapeHtml(p.subscription_tier)}">
                                 ${p.subscription_tier === 'premium' ? 'Set Free' : 'Set Premium'}
                               </button>
                               <button type="button" class="btn btn-sm btn-ghost" data-toggle-student-status="${ui.escapeHtml(p.id)}:${ui.escapeHtml(p.account_status || 'active')}">
                                 ${p.account_status === 'suspended' ? 'Activate' : 'Suspend'}
                               </button>
                             </div>`
                          : '<span class="text-muted" style="font-size:12px;">Admin Protected</span>'}
                      </td>
                    </tr>
                  `
                      )
                      .join('')
                  : '<tr><td colspan="5" class="text-muted">No student profiles loaded yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="lab-split">
          <div class="card">
            <h2 class="panel-title" style="margin-bottom:12px;">Recent Student Login History (${logins.length})</h2>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead><tr><th>Email</th><th>Role</th><th>Logged In At</th></tr></thead>
                <tbody>
                  ${logins.length
                    ? logins
                        .slice(0, 20)
                        .map(
                          (l) => `
                      <tr>
                        <td>${ui.escapeHtml(l.user_email || l.user_id)}</td>
                        <td><span class="badge">${ui.escapeHtml(l.role)}</span></td>
                        <td class="text-muted" style="font-size:11.5px;">${new Date(l.logged_in_at).toLocaleString()}</td>
                      </tr>
                    `
                        )
                        .join('')
                    : '<tr><td colspan="3" class="text-muted">No login events recorded yet.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h2 class="panel-title" style="margin-bottom:12px;">AI Practice Activity &amp; Mock Test Marks</h2>
            <div class="data-table-wrap" style="margin-bottom:14px;">
              <table class="data-table">
                <thead><tr><th>AI Practice Subject</th><th>Marks</th><th>Time</th></tr></thead>
                <tbody>
                  ${practice.length
                    ? practice
                        .slice(0, 10)
                        .map(
                          (pa) => `
                      <tr>
                        <td><strong>${ui.escapeHtml(pa.subject_id || 'Accountancy')}</strong><div class="text-muted" style="font-size:11px;">${ui.escapeHtml(pa.question_text.slice(0, 50))}</div></td>
                        <td><span class="badge badge-blue">${pa.marks_obtained}/${pa.max_marks} (${pa.percentage}%)</span></td>
                        <td class="text-muted" style="font-size:11px;">${new Date(pa.created_at).toLocaleDateString()}</td>
                      </tr>
                    `
                        )
                        .join('')
                    : '<tr><td colspan="3" class="text-muted">No AI practice submissions yet.</td></tr>'}
                </tbody>
              </table>
            </div>

            <div class="data-table-wrap">
              <table class="data-table">
                <thead><tr><th>Mock Test</th><th>Score</th><th>Date</th></tr></thead>
                <tbody>
                  ${testRes.length
                    ? testRes
                        .slice(0, 10)
                        .map(
                          (tr) => `
                      <tr>
                        <td>${ui.escapeHtml(tr.test_title || tr.test_id)}</td>
                        <td><span class="badge badge-green">${tr.score}/${tr.total_marks} (${tr.percentage}%)</span></td>
                        <td class="text-muted" style="font-size:11px;">${new Date(tr.created_at).toLocaleDateString()}</td>
                      </tr>
                    `
                        )
                        .join('')
                    : '<tr><td colspan="3" class="text-muted">No mock test submissions yet.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-toggle-student-tier]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [uid, cur] = btn.getAttribute('data-toggle-student-tier').split(':');
        const nextTier = cur === 'premium' ? 'free' : 'premium';
        const { data, error } = await adminUpdateStudentProfile(authContext, uid, {
          subscription_tier: nextTier,
          subscription_status: nextTier === 'premium' ? 'active' : 'inactive'
        });
        if (error) {
          showStatus('error', error.message || 'Could not update student tier.');
          return;
        }
        const idx = analytics.profiles.findIndex((p) => p.id === uid);
        if (idx !== -1 && data) analytics.profiles[idx] = data;
        showStatus('success', `Updated student tier to ${nextTier}.`);
        renderSection();
      });
    });

    container.querySelectorAll('[data-toggle-student-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [uid, cur] = btn.getAttribute('data-toggle-student-status').split(':');
        const nextStatus = cur === 'suspended' ? 'active' : 'suspended';
        const { data, error } = await adminUpdateStudentProfile(authContext, uid, { account_status: nextStatus });
        if (error) {
          showStatus('error', error.message || 'Could not update account status.');
          return;
        }
        const idx = analytics.profiles.findIndex((p) => p.id === uid);
        if (idx !== -1 && data) analytics.profiles[idx] = data;
        showStatus('success', `Account status set to ${nextStatus}.`);
        renderSection();
      });
    });
  }

  function renderBooksAdmin() {
    const editingBook = books.find((b) => String(b.id) === String(editingBookId) && isUuid(b.id)) || null;
    container.innerHTML = `
      <div class="lab-split">
        <form id="adminBookForm" class="card" novalidate>
          <div class="panel-header">
            <h2 class="panel-title">${editingBook ? 'Edit Book / PDF Resource' : 'Add Open-Source Book / Legal PDF'}</h2>
            ${editingBook ? '<button type="button" id="cancelEditBookBtn" class="btn btn-sm btn-ghost">Cancel Edit</button>' : ''}
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label for="abSubject" class="form-label">Subject</label><select id="abSubject" class="form-control">${subjectOptionsHtml()}</select></div>
            <div class="form-group">
              <label for="abKind" class="form-label">Resource Kind</label>
              <select id="abKind" class="form-control">
                <option value="book">Open Textbook</option>
                <option value="pdf">Educational PDF</option>
                <option value="standard">Accounting Standards</option>
                <option value="exam_guide">Exam Prep Guide</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label for="abTitle" class="form-label">Title</label><input type="text" id="abTitle" class="form-control" value="${ui.escapeHtml(editingBook ? editingBook.title : '')}" required></div>
          <div class="form-grid-2">
            <div class="form-group"><label for="abAuthor" class="form-label">Author(s)</label><input type="text" id="abAuthor" class="form-control" value="${ui.escapeHtml(editingBook ? editingBook.author : '')}" required></div>
            <div class="form-group"><label for="abPublisher" class="form-label">Publisher / Source</label><input type="text" id="abPublisher" class="form-control" value="${ui.escapeHtml(editingBook ? editingBook.publisher_source : '')}" placeholder="e.g., OpenStax / ICAI BoS" required></div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="abLang" class="form-label">Language</label>
              <select id="abLang" class="form-control">
                <option value="en">English</option>
                <option value="ta">Tamil (தமிழ்)</option>
                <option value="bilingual">Bilingual</option>
              </select>
            </div>
            <div class="form-group"><label for="abLicense" class="form-label">License / Permission</label><input type="text" id="abLicense" class="form-control" value="${ui.escapeHtml(editingBook ? editingBook.license_type : 'CC BY 4.0 Open Access')}"></div>
          </div>
          <div class="form-group"><label for="abReadUrl" class="form-label">Online Reading URL (https://)</label><input type="url" id="abReadUrl" class="form-control" value="${ui.escapeHtml(editingBook ? editingBook.online_read_url : '')}"></div>
          <div class="form-group"><label for="abPdfUrl" class="form-label">Direct Legal PDF URL (optional)</label><input type="url" id="abPdfUrl" class="form-control" value="${ui.escapeHtml(editingBook ? editingBook.pdf_url : '')}"></div>
          <div class="form-group"><label for="abPdfFile" class="form-label">Or Upload Educational PDF (Supabase Storage)</label><input type="file" id="abPdfFile" accept="application/pdf" class="form-control"></div>
          <div class="form-group"><label for="abDesc" class="form-label">Short Description</label><textarea id="abDesc" class="form-control" rows="2">${ui.escapeHtml(editingBook ? editingBook.description_en : '')}</textarea></div>
          <div class="form-group"><label class="checkbox-label"><input type="checkbox" id="abPremium" ${editingBook && editingBook.is_premium ? 'checked' : ''}><span>Premium Resource</span></label></div>
          <button type="submit" class="btn btn-primary">${editingBook ? 'Update Book / PDF' : 'Save Book / PDF to Library'}</button>
        </form>

        <div style="display:flex; flex-direction:column; gap:18px;">
          <div class="card">
            <h2 class="panel-title" style="margin-bottom:14px;">Manage Books &amp; PDFs (${books.length})</h2>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead><tr><th>Book / PDF</th><th>Source</th><th>Actions</th></tr></thead>
                <tbody>
                  ${books
                    .map(
                      (b) => `
                    <tr>
                      <td>
                        <strong>${ui.escapeHtml(b.title)}</strong>
                        <div class="text-muted" style="font-size:11.5px;">${ui.escapeHtml(b.author || '')} • ${ui.escapeHtml(b.subject_id || '')}</div>
                      </td>
                      <td><span class="badge">${ui.escapeHtml(b.publisher_source || b.license_type || 'OER')}</span></td>
                      <td>
                        <div style="display:flex; gap:6px;">
                          <button type="button" class="btn btn-secondary btn-sm" data-edit-book="${ui.escapeHtml(b.id)}" ${isUuid(b.id) ? '' : 'disabled title="Catalog seed item — click Sync Catalog to Supabase first"'}>Edit</button>
                          <button type="button" class="btn btn-ghost btn-sm" data-del-book="${ui.escapeHtml(b.id)}" ${isUuid(b.id) ? '' : 'disabled'}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h2 class="panel-title" style="margin-bottom:14px;">Supabase Storage Uploaded Files (${uploadedFiles.length})</h2>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead><tr><th>File</th><th>Bucket</th><th>Actions</th></tr></thead>
                <tbody>
                  ${uploadedFiles.length
                    ? uploadedFiles
                        .map(
                          (f) => `
                        <tr>
                          <td>
                            <strong>${ui.escapeHtml(f.original_filename)}</strong>
                            <div class="text-muted" style="font-size:11px;">${Math.round(Number(f.file_size_bytes || 0) / 1024)} KB • ${ui.escapeHtml(f.mime_type)}</div>
                          </td>
                          <td><span class="badge badge-blue">${ui.escapeHtml(f.bucket_id)}</span></td>
                          <td>
                            <div style="display:flex; gap:6px;">
                              <button type="button" class="btn btn-secondary btn-sm" data-dl-storage-file="${ui.escapeHtml(f.bucket_id)}:${ui.escapeHtml(f.storage_path)}">Download</button>
                              <button type="button" class="btn btn-ghost btn-sm" data-del-storage-file="${ui.escapeHtml(f.id)}">Delete</button>
                            </div>
                          </td>
                        </tr>
                      `
                        )
                        .join('')
                    : '<tr><td colspan="3" class="text-muted">No files uploaded to Supabase Storage yet.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    if (editingBook) {
      document.getElementById('abSubject').value = editingBook.subject_id;
      document.getElementById('abKind').value = editingBook.material_kind || 'book';
      document.getElementById('abLang').value = editingBook.language || 'en';
      const cancelBtn = document.getElementById('cancelEditBookBtn');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
          editingBookId = '';
          renderSection();
        });
      }
    }

    document.getElementById('adminBookForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const isPremium = document.getElementById('abPremium').checked;
        const subjVal = document.getElementById('abSubject').value;
        const kindVal = document.getElementById('abKind').value;
        const fileInp = document.getElementById('abPdfFile');
        let storageBucket = editingBook ? editingBook.storage_bucket || 'books' : 'books';
        let storagePath = editingBook ? editingBook.storage_path || '' : '';
        if (fileInp.files && fileInp.files[0]) {
          const up = await adminUploadEducationalFile(authContext, {
            file: fileInp.files[0],
            bucket: kindVal === 'book' ? 'books' : 'documents',
            subjectId: subjVal,
            materialKind: kindVal === 'book' ? 'book' : 'pdf',
            isPremium
          });
          if (up.error) throw up.error;
          storageBucket = up.bucket;
          storagePath = up.path;
          if (up.fileRecord) uploadedFiles.unshift(up.fileRecord);
        }
        const payload = {
          subject_id: subjVal,
          material_kind: kindVal,
          title: document.getElementById('abTitle').value.trim(),
          author: document.getElementById('abAuthor').value.trim(),
          publisher_source: document.getElementById('abPublisher').value.trim(),
          language: document.getElementById('abLang').value,
          license_type: document.getElementById('abLicense').value.trim(),
          online_read_url: document.getElementById('abReadUrl').value.trim(),
          pdf_url: document.getElementById('abPdfUrl').value.trim(),
          storage_bucket: storageBucket,
          storage_path: storagePath,
          description_en: document.getElementById('abDesc').value.trim(),
          is_premium: isPremium
        };
        if (editingBook) payload.id = editingBook.id;

        const { data, error } = await adminSaveStudyMaterial(authContext, payload);
        if (error) throw error;
        if (editingBook) {
          const idx = books.findIndex((b) => b.id === data.id);
          if (idx !== -1) books[idx] = data;
          editingBookId = '';
        } else {
          books.unshift(data);
        }
        showStatus('success', 'Book / PDF resource saved!');
        renderSection();
      } catch (err) {
        showStatus('error', err && err.message ? err.message : 'Unable to save book/PDF.');
      }
    });

    container.querySelectorAll('[data-edit-book]').forEach((btn) => {
      btn.addEventListener('click', () => {
        editingBookId = btn.getAttribute('data-edit-book');
        renderSection();
      });
    });

    container.querySelectorAll('[data-del-book]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-del-book');
        const { error } = await adminDeleteStudyMaterial(authContext, id);
        if (error) {
          showStatus('error', error.message || 'Delete failed.');
          return;
        }
        books = books.filter((b) => String(b.id) !== String(id));
        showStatus('success', 'Material deleted.');
        renderSection();
      });
    });

    container.querySelectorAll('[data-dl-storage-file]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [bucket, ...rest] = btn.getAttribute('data-dl-storage-file').split(':');
        const path = rest.join(':');
        const res = await getSignedStorageUrl(path, bucket);
        if (!res || !res.url) {
          showStatus('error', (res && res.error) || 'Could not generate download link.');
          return;
        }
        window.open(res.url, '_blank', 'noopener,noreferrer');
      });
    });

    container.querySelectorAll('[data-del-storage-file]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-del-storage-file');
        const row = uploadedFiles.find((f) => String(f.id) === String(id));
        if (!row) return;
        const { error } = await adminDeleteUploadedFile(authContext, row);
        if (error) {
          showStatus('error', error.message || 'Could not delete Storage file.');
          return;
        }
        uploadedFiles = uploadedFiles.filter((f) => String(f.id) !== String(id));
        showStatus('success', 'File deleted from Supabase Storage & metadata table.');
        renderSection();
      });
    });
  }

  function renderNotesAdmin() {
    container.innerHTML = `
      <div class="lab-split">
        <form id="adminNoteForm" class="card" novalidate>
          <h2 class="panel-title" style="margin-bottom:14px;">Add Study Note / Upload PDF</h2>
          <div class="form-grid-2">
            <div class="form-group"><label for="anSubject" class="form-label">Subject</label><select id="anSubject" class="form-control" required>${subjectOptionsHtml()}</select></div>
            <div class="form-group">
              <label for="anAudience" class="form-label">Target Audience</label>
              <select id="anAudience" class="form-control">
                <option value="school">School (11th &amp; 12th)</option>
                <option value="college">College</option>
                <option value="professional">Professionals</option>
                <option value="all">All Audiences</option>
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="anType" class="form-label">Material Type</label>
              <select id="anType" class="form-control">
                <option value="pdf">PDF Notes</option>
                <option value="text">Text Notes</option>
                <option value="handwritten">Handwritten Notes</option>
                <option value="important">Important Questions</option>
                <option value="pyq">Previous Year Questions</option>
              </select>
            </div>
            <div class="form-group">
              <label for="anMarks" class="form-label">Exam Answer Marks</label>
              <select id="anMarks" class="form-control">
                <option value="2">2 Marks</option>
                <option value="5">5 Marks</option>
                <option value="10">10 Marks</option>
                <option value="16">16 Marks</option>
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label for="anChapter" class="form-label">Chapter Name</label><input type="text" id="anChapter" class="form-control" required></div>
            <div class="form-group"><label for="anUnit" class="form-label">Unit / Topic</label><input type="text" id="anUnit" class="form-control" required></div>
          </div>
          <div class="form-group"><label for="anTitleEn" class="form-label">Title (English)</label><input type="text" id="anTitleEn" class="form-control" required></div>
          <div class="form-group"><label for="anTitleTa" class="form-label">Title (Tamil / தமிழ்)</label><input type="text" id="anTitleTa" class="form-control"></div>
          <div class="form-group"><label for="anContentEn" class="form-label">Content / Answer (English)</label><textarea id="anContentEn" class="form-control" rows="3" required></textarea></div>
          <div class="form-group"><label for="anContentTa" class="form-label">Content / Answer (Tamil)</label><textarea id="anContentTa" class="form-control" rows="3"></textarea></div>
          <div class="form-group"><label for="anPdfFile" class="form-label">Upload PDF / Handwritten Scan</label><input type="file" id="anPdfFile" accept="application/pdf,image/*" class="form-control"></div>
          <div class="form-group"><label class="checkbox-label"><input type="checkbox" id="anPremium"><span>Mark as Premium Content</span></label></div>
          <button type="submit" class="btn btn-primary">Save Study Note to Database</button>
        </form>

        <div class="card">
          <h2 class="panel-title" style="margin-bottom:14px;">Manage Notes (${notes.length})</h2>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Title</th><th>Type</th><th>Access</th><th>Actions</th></tr></thead>
              <tbody>
                ${notes
                  .map(
                    (n) => `
                  <tr>
                    <td><strong>${ui.escapeHtml(n.title)}</strong><div class="text-muted" style="font-size:11.5px;">${ui.escapeHtml(n.subject_id)} • ${n.marks_weightage || '-'}M</div></td>
                    <td><span class="badge">${ui.escapeHtml(n.note_type)}</span></td>
                    <td>
                      <button type="button" class="btn btn-sm ${n.is_premium ? 'btn-secondary' : 'btn-ghost'}" data-toggle-premium="notes:${ui.escapeHtml(n.id)}:${n.is_premium}" ${isUuid(n.id) ? '' : 'disabled'}>
                        ${n.is_premium ? 'Premium' : 'Free'}
                      </button>
                    </td>
                    <td><button type="button" class="btn btn-ghost btn-sm" data-delete-item="notes:${ui.escapeHtml(n.id)}" ${isUuid(n.id) ? '' : 'disabled'}>Delete</button></td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('adminNoteForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const isPremium = document.getElementById('anPremium').checked;
        const fileInput = document.getElementById('anPdfFile');
        let pdfPath = '';
        if (fileInput.files && fileInput.files[0]) {
          const uploadRes = await adminUploadNotePdf(authContext, fileInput.files[0], isPremium);
          if (uploadRes.error) throw uploadRes.error;
          pdfPath = uploadRes.path;
        }
        const { data, error } = await adminSaveNote(authContext, {
          subject_id: document.getElementById('anSubject').value,
          audience: document.getElementById('anAudience').value,
          note_type: document.getElementById('anType').value,
          marks_weightage: Number(document.getElementById('anMarks').value),
          chapter_name: document.getElementById('anChapter').value.trim(),
          unit_label: document.getElementById('anUnit').value.trim(),
          topic: document.getElementById('anUnit').value.trim(),
          title: document.getElementById('anTitleEn').value.trim(),
          title_ta: document.getElementById('anTitleTa').value.trim(),
          content_en: document.getElementById('anContentEn').value.trim(),
          content_ta: document.getElementById('anContentTa').value.trim(),
          pdf_path: pdfPath,
          is_premium: isPremium
        });
        if (error) throw error;
        notes.unshift(data);
        showStatus('success', 'Study note saved to Supabase!');
        renderSection();
      } catch (err) {
        showStatus('error', err && err.message ? err.message : 'Unable to save note.');
      }
    });
  }

  function renderFormulasAdmin() {
    container.innerHTML = `
      <div class="lab-split">
        <form id="adminFormulaForm" class="card" novalidate>
          <h2 class="panel-title" style="margin-bottom:14px;">Add Accounting Formula &amp; Solved Method</h2>
          <div class="form-grid-2">
            <div class="form-group">
              <label for="afCat" class="form-label">Category</label>
              <select id="afCat" class="form-control">
                <option value="Basic Accounting">Basic Accounting</option>
                <option value="Financial Accounting">Financial Accounting</option>
                <option value="Cost Accounting">Cost Accounting</option>
                <option value="Management Accounting">Management Accounting</option>
                <option value="Financial Management">Financial Management</option>
                <option value="Ratio Analysis">Ratio Analysis</option>
                <option value="Depreciation">Depreciation</option>
                <option value="GST & Taxation">GST &amp; Taxation</option>
              </select>
            </div>
            <div class="form-group">
              <label for="afAud" class="form-label">Audience</label>
              <select id="afAud" class="form-control">
                <option value="all">All Learners</option>
                <option value="school">School</option>
                <option value="college">College</option>
                <option value="professional">Professionals</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label for="afNameEn" class="form-label">Formula Name (English)</label><input type="text" id="afNameEn" class="form-control" required></div>
          <div class="form-group"><label for="afNameTa" class="form-label">Formula Name (Tamil)</label><input type="text" id="afNameTa" class="form-control"></div>
          <div class="form-group"><label for="afExpr" class="form-label">Mathematical Formula</label><input type="text" id="afExpr" class="form-control mono" required></div>
          <div class="form-group"><label for="afWhen" class="form-label">When to Use</label><input type="text" id="afWhen" class="form-control"></div>
          <div class="form-group"><label for="afExpEn" class="form-label">Step-by-Step Explanation (English)</label><textarea id="afExpEn" class="form-control" rows="2" required></textarea></div>
          <div class="form-group"><label for="afExpTa" class="form-label">Tamil Explanation</label><textarea id="afExpTa" class="form-control" rows="2"></textarea></div>
          <div class="form-group"><label for="afEx" class="form-label">Simple &amp; Practical Solved Example</label><textarea id="afEx" class="form-control" rows="2" required></textarea></div>
          <div class="form-group"><label for="afMistakes" class="form-label">Common Mistakes</label><input type="text" id="afMistakes" class="form-control"></div>
          <div class="form-grid-2">
            <div class="form-group"><label for="afPq" class="form-label">Practice Question</label><input type="text" id="afPq" class="form-control" required></div>
            <div class="form-group"><label for="afPa" class="form-label">Final Numeric Answer</label><input type="number" step="any" id="afPa" class="form-control" required></div>
          </div>
          <div class="form-group"><label class="checkbox-label"><input type="checkbox" id="afPremium"><span>Premium Formula</span></label></div>
          <button type="submit" class="btn btn-primary">Save Formula</button>
        </form>

        <div class="card">
          <h2 class="panel-title" style="margin-bottom:14px;">Manage Formulas (${formulas.length})</h2>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Formula</th><th>Category</th><th>Access</th><th>Actions</th></tr></thead>
              <tbody>
                ${formulas
                  .map(
                    (f) => `
                  <tr>
                    <td><strong>${ui.escapeHtml(f.name_en)}</strong><div class="mono text-muted" style="font-size:11px;">${ui.escapeHtml(f.expression)}</div></td>
                    <td><span class="badge">${ui.escapeHtml(f.category)}</span></td>
                    <td>
                      <button type="button" class="btn btn-sm ${f.is_premium ? 'btn-secondary' : 'btn-ghost'}" data-toggle-premium="formulas:${ui.escapeHtml(f.id)}:${f.is_premium}" ${isUuid(f.id) ? '' : 'disabled'}>
                        ${f.is_premium ? 'Premium' : 'Free'}
                      </button>
                    </td>
                    <td><button type="button" class="btn btn-ghost btn-sm" data-delete-item="formulas:${ui.escapeHtml(f.id)}" ${isUuid(f.id) ? '' : 'disabled'}>Delete</button></td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('adminFormulaForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const { data, error } = await adminSaveFormula(authContext, {
          category: document.getElementById('afCat').value,
          audience: document.getElementById('afAud').value,
          name_en: document.getElementById('afNameEn').value.trim(),
          name_ta: document.getElementById('afNameTa').value.trim(),
          expression: document.getElementById('afExpr').value.trim(),
          when_to_use_en: document.getElementById('afWhen').value.trim(),
          common_mistakes_en: document.getElementById('afMistakes').value.trim(),
          variables_json: [],
          explanation_en: document.getElementById('afExpEn').value.trim(),
          explanation_ta: document.getElementById('afExpTa').value.trim(),
          worked_example: document.getElementById('afEx').value.trim(),
          practice_question: document.getElementById('afPq').value.trim(),
          practice_answer: Number(document.getElementById('afPa').value),
          is_premium: document.getElementById('afPremium').checked
        });
        if (error) throw error;
        formulas.unshift(data);
        showStatus('success', 'Formula saved to Supabase!');
        renderSection();
      } catch (err) {
        showStatus('error', err && err.message ? err.message : 'Unable to save formula.');
      }
    });
  }

  function renderVideosAdmin() {
    const editingVideo = videos.find((v) => String(v.id) === String(editingVideoId) && isUuid(v.id)) || null;
    container.innerHTML = `
      <div class="lab-split">
        <form id="adminVideoForm" class="card" novalidate>
          <div class="panel-header">
            <h2 class="panel-title">${editingVideo ? 'Edit YouTube Video Lesson' : 'Add YouTube Video Lesson'}</h2>
            ${editingVideo ? '<button type="button" id="cancelEditVideoBtn" class="btn btn-sm btn-ghost">Cancel Edit</button>' : ''}
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label for="avSubject" class="form-label">Subject</label><select id="avSubject" class="form-control">${subjectOptionsHtml()}</select></div>
            <div class="form-group"><label for="avLang" class="form-label">Language</label><select id="avLang" class="form-control"><option value="en">English</option><option value="ta">Tamil (தமிழ்)</option></select></div>
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label for="avLevel" class="form-label">Difficulty Level</label><select id="avLevel" class="form-control"><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></div>
            <div class="form-group"><label for="avCat" class="form-label">Video Category</label><select id="avCat" class="form-control"><option value="concept">Concept Lesson</option><option value="formula">Formula Explanation</option><option value="problem">Problem Solving</option><option value="practical">Practical / Tally</option><option value="gst">GST &amp; Taxation</option><option value="exam">Exam Preparation</option></select></div>
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label for="avChapter" class="form-label">Chapter / Unit</label><input type="text" id="avChapter" class="form-control" value="${ui.escapeHtml(editingVideo ? editingVideo.chapter_name : '')}" required></div>
            <div class="form-group"><label for="avChannel" class="form-label">Channel Name</label><input type="text" id="avChannel" class="form-control" value="${ui.escapeHtml(editingVideo ? editingVideo.channel_name || '' : '')}" placeholder="e.g., Kauserwise Tamil"></div>
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label for="avPlaylist" class="form-label">Playlist Name</label><input type="text" id="avPlaylist" class="form-control" value="${ui.escapeHtml(editingVideo ? editingVideo.playlist_name : '')}" required></div>
            <div class="form-group"><label for="avPlaylistUrl" class="form-label">Playlist URL (optional)</label><input type="url" id="avPlaylistUrl" class="form-control" value="${ui.escapeHtml(editingVideo ? editingVideo.playlist_url || '' : '')}" placeholder="https://www.youtube.com/playlist?list=..."></div>
          </div>
          <div class="form-group"><label for="avTitle" class="form-label">Video Title</label><input type="text" id="avTitle" class="form-control" value="${ui.escapeHtml(editingVideo ? editingVideo.title : '')}" required></div>
          <div class="form-group"><label for="avUrl" class="form-label">YouTube URL (watch, youtu.be, or embed)</label><input type="url" id="avUrl" class="form-control" value="${ui.escapeHtml(editingVideo ? editingVideo.youtube_url : '')}" placeholder="https://www.youtube.com/watch?v=..." required></div>
          <div class="form-group"><label for="avDesc" class="form-label">Description</label><textarea id="avDesc" class="form-control" rows="2">${ui.escapeHtml(editingVideo ? editingVideo.description : '')}</textarea></div>
          <div class="form-group"><label class="checkbox-label"><input type="checkbox" id="avPremium" ${editingVideo && editingVideo.is_premium ? 'checked' : ''}><span>Premium Video Course</span></label></div>
          <button type="submit" class="btn btn-primary">${editingVideo ? 'Update Video Lesson' : 'Add Video Lesson'}</button>
        </form>

        <div class="card">
          <h2 class="panel-title" style="margin-bottom:14px;">Manage Videos (${videos.length})</h2>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Title</th><th>Lang</th><th>Access</th><th>Actions</th></tr></thead>
              <tbody>
                ${videos
                  .map(
                    (v) => `
                  <tr>
                    <td><strong>${ui.escapeHtml(v.title)}</strong><div class="text-muted" style="font-size:11.5px;">${ui.escapeHtml(v.channel_name || v.chapter_name || '')}</div></td>
                    <td><span class="badge">${v.language === 'ta' ? 'தமிழ்' : 'EN'}</span></td>
                    <td>
                      <button type="button" class="btn btn-sm ${v.is_premium ? 'btn-secondary' : 'btn-ghost'}" data-toggle-premium="videos:${ui.escapeHtml(v.id)}:${v.is_premium}" ${isUuid(v.id) ? '' : 'disabled'}>
                        ${v.is_premium ? 'Premium' : 'Free'}
                      </button>
                    </td>
                    <td>
                      <div style="display:flex; gap:6px;">
                        <button type="button" class="btn btn-secondary btn-sm" data-edit-video="${ui.escapeHtml(v.id)}" ${isUuid(v.id) ? '' : 'disabled title="Catalog seed item"'}>Edit</button>
                        <button type="button" class="btn btn-ghost btn-sm" data-delete-item="videos:${ui.escapeHtml(v.id)}" ${isUuid(v.id) ? '' : 'disabled'}>Delete</button>
                      </div>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    if (editingVideo) {
      document.getElementById('avSubject').value = editingVideo.subject_id;
      document.getElementById('avLang').value = editingVideo.language || 'en';
      document.getElementById('avLevel').value = editingVideo.level || 'beginner';
      document.getElementById('avCat').value = editingVideo.video_category || 'concept';
      const cancelBtn = document.getElementById('cancelEditVideoBtn');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
          editingVideoId = '';
          renderSection();
        });
      }
    }

    container.querySelectorAll('[data-edit-video]').forEach((btn) => {
      btn.addEventListener('click', () => {
        editingVideoId = btn.getAttribute('data-edit-video');
        renderSection();
      });
    });

    document.getElementById('adminVideoForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const rawUrl = document.getElementById('avUrl').value.trim();
        const parsed = engine ? engine.parseYouTubeEmbedUrl(rawUrl) : { valid: true, videoId: '' };
        if (!parsed.valid) {
          throw new Error('Please enter a valid YouTube video URL (youtube.com/watch?v=..., youtu.be/..., or embed URL).');
        }
        const payload = {
          subject_id: document.getElementById('avSubject').value,
          language: document.getElementById('avLang').value,
          level: document.getElementById('avLevel').value,
          video_category: document.getElementById('avCat').value,
          chapter_name: document.getElementById('avChapter').value.trim(),
          channel_name: document.getElementById('avChannel').value.trim(),
          playlist_name: document.getElementById('avPlaylist').value.trim(),
          playlist_url: document.getElementById('avPlaylistUrl').value.trim(),
          title: document.getElementById('avTitle').value.trim(),
          youtube_url: rawUrl,
          thumbnail_url: parsed.videoId ? `https://i.ytimg.com/vi/${parsed.videoId}/hqdefault.jpg` : '',
          description: document.getElementById('avDesc').value.trim(),
          is_premium: document.getElementById('avPremium').checked
        };
        if (editingVideo) payload.id = editingVideo.id;

        const { data, error } = await adminSaveVideoFull(authContext, payload);
        if (error) throw error;
        if (editingVideo) {
          const idx = videos.findIndex((v) => v.id === data.id);
          if (idx !== -1) videos[idx] = data;
          editingVideoId = '';
        } else {
          videos.unshift(data);
        }
        showStatus('success', 'YouTube video lesson saved!');
        renderSection();
      } catch (err) {
        showStatus('error', err && err.message ? err.message : 'Unable to save video.');
      }
    });
  }

  function renderTestsAdmin() {
    const dbTests = tests.filter((t) => isUuid(t.id));
    container.innerHTML = `
      <div class="lab-split">
        <div style="display:flex; flex-direction:column; gap:18px;">
          <form id="adminTestForm" class="card" novalidate>
            <h2 class="panel-title" style="margin-bottom:14px;">Create Mock Test</h2>
            <div class="form-grid-2">
              <div class="form-group"><label for="atSubject" class="form-label">Subject</label><select id="atSubject" class="form-control">${subjectOptionsHtml()}</select></div>
              <div class="form-group"><label for="atType" class="form-label">Test Type</label><select id="atType" class="form-control"><option value="topic">Topic-Wise</option><option value="unit">Unit-Wise</option><option value="full_syllabus">Full Syllabus</option><option value="semester">Semester Exam</option></select></div>
            </div>
            <div class="form-group"><label for="atTitle" class="form-label">Test Title</label><input type="text" id="atTitle" class="form-control" required></div>
            <div class="form-grid-2">
              <div class="form-group"><label for="atDuration" class="form-label">Duration (Mins)</label><input type="number" id="atDuration" class="form-control" value="15" min="1"></div>
              <div class="form-group"><label for="atMarks" class="form-label">Total Marks</label><input type="number" id="atMarks" class="form-control" value="20" min="1"></div>
            </div>
            <div class="form-group"><label class="checkbox-label"><input type="checkbox" id="atPremium"><span>Premium Mock Test</span></label></div>
            <button type="submit" class="btn btn-primary">Create Mock Test</button>
          </form>

          <form id="adminQuestionForm" class="card" novalidate>
            <h2 class="panel-title" style="margin-bottom:14px;">Add Question to Test</h2>
            <div class="form-group">
              <label for="aqTestId" class="form-label">Select Supabase Mock Test</label>
              <select id="aqTestId" class="form-control" required>
                ${dbTests.length ? dbTests.map((t) => `<option value="${ui.escapeHtml(t.id)}">${ui.escapeHtml(t.title)}</option>`).join('') : '<option value="">Create a database Mock Test first</option>'}
              </select>
            </div>
            <div class="form-grid-2">
              <div class="form-group"><label for="aqType" class="form-label">Question Type</label><select id="aqType" class="form-control"><option value="mcq">MCQ</option><option value="true_false">True / False</option><option value="fill_blank">Fill in the Blank</option></select></div>
              <div class="form-group"><label for="aqMarks" class="form-label">Marks</label><input type="number" id="aqMarks" class="form-control" value="2" min="1"></div>
            </div>
            <div class="form-group"><label for="aqPromptEn" class="form-label">Question (English)</label><input type="text" id="aqPromptEn" class="form-control" required></div>
            <div class="form-group"><label for="aqOpts" class="form-label">MCQ Options (comma-separated)</label><input type="text" id="aqOpts" class="form-control" placeholder="Option A, Option B, Option C, Option D"></div>
            <div class="form-group"><label for="aqAns" class="form-label">Correct Answer (Exact Text)</label><input type="text" id="aqAns" class="form-control" required></div>
            <div class="form-group"><label for="aqExpEn" class="form-label">Explanation (English)</label><input type="text" id="aqExpEn" class="form-control"></div>
            <button type="submit" class="btn btn-secondary" ${dbTests.length ? '' : 'disabled'}>Add Question</button>
          </form>
        </div>

        <div class="card">
          <h2 class="panel-title" style="margin-bottom:14px;">Manage Mock Tests (${tests.length})</h2>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Test Title</th><th>Type</th><th>Access</th><th>Actions</th></tr></thead>
              <tbody>
                ${tests
                  .map(
                    (t) => `
                  <tr>
                    <td><strong>${ui.escapeHtml(t.title)}</strong><div class="text-muted" style="font-size:11.5px;">${t.duration_minutes}m • ${t.total_marks} Marks</div></td>
                    <td><span class="badge">${ui.escapeHtml(t.test_type)}</span></td>
                    <td>
                      <button type="button" class="btn btn-sm ${t.is_premium ? 'btn-secondary' : 'btn-ghost'}" data-toggle-premium="mock_tests:${ui.escapeHtml(t.id)}:${t.is_premium}" ${isUuid(t.id) ? '' : 'disabled'}>
                        ${t.is_premium ? 'Premium' : 'Free'}
                      </button>
                    </td>
                    <td><button type="button" class="btn btn-ghost btn-sm" data-delete-item="mock_tests:${ui.escapeHtml(t.id)}" ${isUuid(t.id) ? '' : 'disabled'}>Delete</button></td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('adminTestForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const { data, error } = await adminCreateMockTest(authContext, {
          subject_id: document.getElementById('atSubject').value,
          test_type: document.getElementById('atType').value,
          title: document.getElementById('atTitle').value.trim(),
          duration_minutes: Number(document.getElementById('atDuration').value),
          total_marks: Number(document.getElementById('atMarks').value),
          is_premium: document.getElementById('atPremium').checked
        });
        if (error) throw error;
        tests.unshift(data);
        showStatus('success', 'Mock test created!');
        renderSection();
      } catch (err) {
        showStatus('error', err && err.message ? err.message : 'Unable to create test.');
      }
    });

    document.getElementById('adminQuestionForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const testId = document.getElementById('aqTestId').value;
        const qType = document.getElementById('aqType').value;
        const optsRaw = document.getElementById('aqOpts').value;
        const opts = qType === 'true_false'
          ? ['True', 'False']
          : qType === 'fill_blank'
            ? []
            : optsRaw.split(',').map((s) => s.trim()).filter(Boolean);

        const { error } = await adminAddQuestion(authContext, {
          test_id: testId,
          question_type: qType,
          marks: Number(document.getElementById('aqMarks').value),
          prompt_en: document.getElementById('aqPromptEn').value.trim(),
          options_json: opts,
          correct_answer: document.getElementById('aqAns').value.trim(),
          explanation_en: document.getElementById('aqExpEn').value.trim()
        });
        if (error) throw error;
        showStatus('success', 'Question added to test bank!');
        e.target.reset();
      } catch (err) {
        showStatus('error', err && err.message ? err.message : 'Unable to add question.');
      }
    });
  }

  function renderSubjectsAdmin() {
    container.innerHTML = `
      <div class="lab-split">
        <div style="display:flex; flex-direction:column; gap:18px;">
          <form id="adminSubjectForm" class="card" novalidate>
            <h2 class="panel-title" style="margin-bottom:14px;">Create / Update Subject</h2>
            <div class="form-grid-2">
              <div class="form-group"><label for="asId" class="form-label">Subject Slug ID</label><input type="text" id="asId" class="form-control mono" required></div>
              <div class="form-group"><label for="asAudience" class="form-label">Target Audience</label><select id="asAudience" class="form-control"><option value="school">School</option><option value="college">College</option><option value="professional">Professionals</option><option value="all">All</option></select></div>
            </div>
            <div class="form-group"><label for="asName" class="form-label">Subject Name</label><input type="text" id="asName" class="form-control" required></div>
            <div class="form-group"><label for="asLevel" class="form-label">Level / Semester Label</label><input type="text" id="asLevel" class="form-control"></div>
            <div class="form-group"><label for="asDesc" class="form-label">Description</label><textarea id="asDesc" class="form-control" rows="2"></textarea></div>
            <button type="submit" class="btn btn-primary">Save Subject</button>
          </form>

          <form id="adminChapterForm" class="card" novalidate>
            <h2 class="panel-title" style="margin-bottom:14px;">Create Chapter / Unit</h2>
            <div class="form-grid-2">
              <div class="form-group"><label for="acSubject" class="form-label">Subject</label><select id="acSubject" class="form-control">${subjectOptionsHtml()}</select></div>
              <div class="form-group"><label for="acUnitNo" class="form-label">Unit Number</label><input type="number" id="acUnitNo" class="form-control" value="1" min="1"></div>
            </div>
            <div class="form-group"><label for="acTitle" class="form-label">Chapter / Unit Title</label><input type="text" id="acTitle" class="form-control" required></div>
            <div class="form-group"><label for="acExp" class="form-label">Explanation (English)</label><textarea id="acExp" class="form-control" rows="2"></textarea></div>
            <button type="submit" class="btn btn-secondary">Add Chapter</button>
          </form>

          <form id="adminLessonForm" class="card" novalidate>
            <h2 class="panel-title" style="margin-bottom:14px;">Add Lesson</h2>
            <div class="form-grid-2">
              <div class="form-group"><label for="alSubject" class="form-label">Subject</label><select id="alSubject" class="form-control">${subjectOptionsHtml()}</select></div>
              <div class="form-group">
                <label for="alDifficulty" class="form-label">Difficulty</label>
                <select id="alDifficulty" class="form-control"><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select>
              </div>
            </div>
            <div class="form-group"><label for="alTitle" class="form-label">Lesson Title</label><input type="text" id="alTitle" class="form-control" required></div>
            <div class="form-group"><label for="alBody" class="form-label">Lesson Explanation</label><textarea id="alBody" class="form-control" rows="2"></textarea></div>
            <button type="submit" class="btn btn-secondary">Save Lesson</button>
          </form>
        </div>

        <div style="display:flex; flex-direction:column; gap:18px;">
          <div class="card">
            <h2 class="panel-title" style="margin-bottom:14px;">Subjects (${subjects.length}) &amp; Chapters (${chapters.length})</h2>
            <div class="data-table-wrap" style="margin-bottom:16px;">
              <table class="data-table">
                <thead><tr><th>ID</th><th>Subject</th><th>Level</th><th>Action</th></tr></thead>
                <tbody>
                  ${subjects
                    .map(
                      (s) => `
                    <tr>
                      <td class="mono">${ui.escapeHtml(s.id)}</td>
                      <td><strong>${ui.escapeHtml(s.name)}</strong></td>
                      <td>${ui.escapeHtml(s.yearLabel || '')}</td>
                      <td><button type="button" class="btn btn-ghost btn-sm" data-del-subj="${ui.escapeHtml(s.id)}">Delete</button></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>

            <h3 class="panel-title" style="font-size:15px; margin-bottom:10px;">Database Chapters (${chapters.length}) &amp; Lessons (${lessons.length})</h3>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead><tr><th>Chapter / Lesson</th><th>Subject</th><th>Action</th></tr></thead>
                <tbody>
                  ${chapters.map((c) => `<tr><td><strong>Ch ${c.unit_number || 1}: ${ui.escapeHtml(c.title)}</strong></td><td>${ui.escapeHtml(c.subject_id)}</td><td><button type="button" class="btn btn-ghost btn-sm" data-del-chap="${ui.escapeHtml(c.id)}">Delete</button></td></tr>`).join('')}
                  ${lessons.map((l) => `<tr><td>Lesson: ${ui.escapeHtml(l.title_en)}</td><td>${ui.escapeHtml(l.subject_id)}</td><td><button type="button" class="btn btn-ghost btn-sm" data-del-lesson="${ui.escapeHtml(l.id)}">Delete</button></td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('adminSubjectForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const { data, error } = await adminCreateSubject(authContext, {
          id: document.getElementById('asId').value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
          name: document.getElementById('asName').value.trim(),
          audience: document.getElementById('asAudience').value,
          level_label: document.getElementById('asLevel').value.trim(),
          description: document.getElementById('asDesc').value.trim()
        });
        if (error) throw error;
        subjects = await fetchSubjectsList();
        showStatus('success', `Subject "${data.name}" saved!`);
        renderSection();
      } catch (err) {
        showStatus('error', err && err.message ? err.message : 'Unable to save subject.');
      }
    });

    document.getElementById('adminChapterForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const { data, error } = await adminCreateChapter(authContext, {
          subject_id: document.getElementById('acSubject').value,
          unit_number: Number(document.getElementById('acUnitNo').value),
          title: document.getElementById('acTitle').value.trim(),
          explanation_en: document.getElementById('acExp').value.trim()
        });
        if (error) throw error;
        chapters.push(data);
        showStatus('success', `Chapter "${data.title}" added!`);
        renderSection();
      } catch (err) {
        showStatus('error', err && err.message ? err.message : 'Unable to add chapter.');
      }
    });

    document.getElementById('adminLessonForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const { data, error } = await adminSaveLesson(authContext, {
          subject_id: document.getElementById('alSubject').value,
          difficulty: document.getElementById('alDifficulty').value,
          title_en: document.getElementById('alTitle').value.trim(),
          body_en: document.getElementById('alBody').value.trim()
        });
        if (error) throw error;
        lessons.unshift(data);
        showStatus('success', `Lesson "${data.title_en}" added!`);
        renderSection();
      } catch (err) {
        showStatus('error', err && err.message ? err.message : 'Unable to save lesson.');
      }
    });

    container.querySelectorAll('[data-del-chap]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-del-chap');
        const { error } = await adminDeleteChapter(authContext, id);
        if (error) {
          showStatus('error', error.message || 'Could not delete chapter.');
          return;
        }
        chapters = chapters.filter((c) => String(c.id) !== String(id));
        showStatus('success', 'Chapter deleted.');
        renderSection();
      });
    });

    container.querySelectorAll('[data-del-lesson]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-del-lesson');
        const { error } = await adminDeleteLesson(authContext, id);
        if (error) {
          showStatus('error', error.message || 'Could not delete lesson.');
          return;
        }
        lessons = lessons.filter((l) => String(l.id) !== String(id));
        showStatus('success', 'Lesson deleted.');
        renderSection();
      });
    });

    container.querySelectorAll('[data-del-subj]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const id = btn.getAttribute('data-del-subj');
          const { error } = await adminDeleteSubject(authContext, id);
          if (error) throw error;
          subjects = subjects.filter((s) => s.id !== id);
          showStatus('success', `Subject "${id}" removed.`);
          renderSection();
        } catch (err) {
          showStatus('error', err && err.message ? err.message : 'Delete failed.');
        }
      });
    });
  }

  function wireSharedTableActions() {
    container.querySelectorAll('[data-toggle-premium]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const [table, id, currentVal] = btn.getAttribute('data-toggle-premium').split(':');
          const nextVal = currentVal !== 'true';
          const { data, error } = await adminTogglePremiumFlag(authContext, table, id, nextVal);
          if (error) throw error;
          const collection = table === 'notes' ? notes : table === 'formulas' ? formulas : table === 'videos' ? videos : tests;
          const idx = collection.findIndex((item) => String(item.id) === String(id));
          if (idx !== -1) collection[idx] = data;
          showStatus('success', `Access tier updated to ${nextVal ? 'Premium' : 'Free'}.`);
          renderSection();
        } catch (err) {
          showStatus('error', err && err.message ? err.message : 'Could not update access tier.');
        }
      });
    });

    container.querySelectorAll('[data-delete-item]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const [table, id] = btn.getAttribute('data-delete-item').split(':');
          let error = null;
          if (table === 'notes') ({ error } = await adminDeleteNote(authContext, id));
          else if (table === 'formulas') ({ error } = await adminDeleteFormula(authContext, id));
          else if (table === 'videos') ({ error } = await adminDeleteVideo(authContext, id));
          else if (table === 'mock_tests') ({ error } = await adminDeleteMockTest(authContext, id));
          if (error) throw error;

          if (table === 'notes') notes = notes.filter((n) => String(n.id) !== id);
          if (table === 'formulas') formulas = formulas.filter((f) => String(f.id) !== id);
          if (table === 'videos') videos = videos.filter((v) => String(v.id) !== id);
          if (table === 'mock_tests') tests = tests.filter((t) => String(t.id) !== id);

          showStatus('success', 'Material deleted from database.');
          renderSection();
        } catch (err) {
          showStatus('error', err && err.message ? err.message : 'Delete failed.');
        }
      });
    });
  }

  function renderExamsAdmin() {
    const subjOpts = (examSubjects.length ? examSubjects : subjects)
      .map((s) => `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(s.title || s.name || s.id)}</option>`)
      .join('');
    const profById = new Map((analytics.profiles || []).map((p) => [p.id, p]));

    container.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Phase 5 Examination Bank &amp; Assessment Management</h2>
            <p class="text-dim" style="font-size:12.5px;">Manage 10 exam subjects, university syllabi, units, 2/5/10/13/16-mark questions, PYQ PDFs + AI extraction review, scheduled exam dates &amp; reveal locks.</p>
          </div>
          <button type="button" id="seedExamBankBtn" class="btn btn-primary btn-sm">Sync 10-Subject Exam Bank to Supabase</button>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <span class="badge badge-blue">Exam Subjects: ${examSubjects.length}</span>
          <span class="badge badge-blue">Units: ${examUnits.length}</span>
          <span class="badge badge-green">Syllabi: ${examSyllabi.length}</span>
          <span class="badge badge-indigo">Questions: ${examQuestions.length}</span>
          <span class="badge badge-amber">Papers: ${examPapers.length}</span>
          <span class="badge badge-green">Student Exam Attempts: ${studentExamAttempts.length}</span>
        </div>
      </div>

      <div class="grid-2" style="align-items:start; margin-bottom:18px;">
        <!-- Add Exam Question -->
        <article class="card">
          <h3 class="panel-title" style="margin-bottom:12px;">Add Exam / Important Question &amp; Marking Key</h3>
          <form id="adminExamQuestionForm">
            <div class="grid-2" style="gap:10px;">
              <div class="form-group">
                <label class="form-label">Subject</label>
                <select id="adminEqSubject" class="form-control">${subjOpts}</select>
              </div>
              <div class="form-group">
                <label class="form-label">Unit Number</label>
                <input id="adminEqUnit" type="number" class="form-control" min="1" max="10" value="1">
              </div>
            </div>
            <div class="grid-3" style="gap:10px;">
              <div class="form-group">
                <label class="form-label">Question Type</label>
                <select id="adminEqType" class="form-control">
                  <option value="mcq">MCQ</option>
                  <option value="true_false">True/False</option>
                  <option value="fill_blank">Fill Blank</option>
                  <option value="short_answer" selected>Short Answer</option>
                  <option value="long_answer">Long Answer</option>
                  <option value="numerical">Numerical</option>
                  <option value="journal_entry">Journal Entry</option>
                  <option value="ledger">Ledger</option>
                  <option value="financial_statement">Financial Statement</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Marks</label>
                <input id="adminEqMarks" type="number" class="form-control" min="1" max="100" value="5">
              </div>
              <div class="form-group">
                <label class="form-label">Difficulty</label>
                <select id="adminEqDifficulty" class="form-control">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate" selected>Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="university">University</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Question Text (English)</label>
              <textarea id="adminEqEn" class="form-control" rows="2" required></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Question Text (Tamil / தமிழ்)</label>
              <textarea id="adminEqTa" class="form-control" rows="2"></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Options (Comma-separated for MCQ/T-F)</label>
              <input id="adminEqOptions" type="text" class="form-control" placeholder="Option A, Option B, Option C, Option D">
            </div>
            <div class="form-group">
              <label class="form-label">Short Correct Answer Key</label>
              <input id="adminEqCorrect" type="text" class="form-control" placeholder="Exact MCQ option or key answer">
            </div>
            <div class="form-group">
              <label class="form-label">Model Solution (English)</label>
              <textarea id="adminEqModelEn" class="form-control" rows="2"></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Source Reference</label>
              <input id="adminEqSource" type="text" class="form-control" value="Admin Curated Question Bank">
            </div>
            <div style="display:flex; gap:12px; margin-bottom:12px;">
              <label class="badge" style="cursor:pointer;"><input id="adminEqVerified" type="checkbox" checked> Verified Syllabus / PYQ</label>
              <label class="badge" style="cursor:pointer;"><input id="adminEqImportant" type="checkbox" checked> Mark Important</label>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Save Exam Question</button>
          </form>
        </article>

        <!-- Publish Pattern Mock Test & Reveal Settings -->
        <article class="card">
          <h3 class="panel-title" style="margin-bottom:12px;">Configure Pattern / Scheduled Exam</h3>
          <form id="adminPatternTestForm" style="margin-bottom:18px;">
            <div class="grid-2" style="gap:10px;">
              <div class="form-group">
                <label class="form-label">Subject</label>
                <select id="adminPtSubject" class="form-control">${subjOpts}</select>
              </div>
              <div class="form-group">
                <label class="form-label">Exam Title</label>
                <input id="adminPtTitle" type="text" class="form-control" placeholder="e.g., B.Com Sem I Model Exam" required>
              </div>
            </div>
            <div class="grid-3" style="gap:10px;">
              <div class="form-group">
                <label class="form-label">Duration (Mins)</label>
                <input id="adminPtDuration" type="number" class="form-control" min="5" max="180" value="60">
              </div>
              <div class="form-group">
                <label class="form-label">Max Marks</label>
                <input id="adminPtMarks" type="number" class="form-control" min="5" max="100" value="50">
              </div>
              <div class="form-group">
                <label class="form-label">University Name</label>
                <input id="adminPtUni" type="text" class="form-control" placeholder="e.g., University of Madras">
              </div>
            </div>
            <div class="grid-2" style="gap:10px;">
              <div class="form-group">
                <label class="form-label">Scheduled Exam Date (Optional)</label>
                <input id="adminPtScheduled" type="datetime-local" class="form-control">
              </div>
              <div class="form-group">
                <label class="form-label">Reveal Answer Key At (Optional)</label>
                <input id="adminPtRevealAt" type="datetime-local" class="form-control">
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Publish Exam Configuration</button>
          </form>

          <hr style="border-color:var(--border-subtle); margin:16px 0;">

          <h3 class="panel-title" style="margin-bottom:10px;">Add University / College Syllabus</h3>
          <form id="adminSyllabusForm">
            <div class="grid-2" style="gap:10px;">
              <div class="form-group">
                <label class="form-label">Subject</label>
                <select id="adminSySubject" class="form-control">${subjOpts}</select>
              </div>
              <div class="form-group">
                <label class="form-label">University &amp; Semester</label>
                <input id="adminSyUni" type="text" class="form-control" placeholder="e.g., Bharathiar University — Sem II" required>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Syllabus Topics (EN)</label>
              <textarea id="adminSyText" class="form-control" rows="2" required></textarea>
            </div>
            <button type="submit" class="btn btn-secondary btn-sm">Save University Syllabus</button>
          </form>
        </article>
      </div>

      <!-- Previous Year Paper Upload & AI OCR Review Queue -->
      <div class="grid-2" style="align-items:start; margin-bottom:18px;">
        <article class="card">
          <h3 class="panel-title" style="margin-bottom:12px;">Upload PYQ Paper &amp; AI Extraction</h3>
          <form id="adminExamPaperForm" style="margin-bottom:16px;">
            <div class="grid-2" style="gap:10px;">
              <div class="form-group">
                <label class="form-label">Subject</label>
                <select id="adminEpSubject" class="form-control">${subjOpts}</select>
              </div>
              <div class="form-group">
                <label class="form-label">Paper Title</label>
                <input id="adminEpTitle" type="text" class="form-control" placeholder="e.g., Corporate Accounting Nov 2024" required>
              </div>
            </div>
            <div class="grid-3" style="gap:10px;">
              <div class="form-group">
                <label class="form-label">University</label>
                <input id="adminEpUni" type="text" class="form-control" placeholder="University">
              </div>
              <div class="form-group">
                <label class="form-label">Exam Year</label>
                <input id="adminEpYear" type="number" class="form-control" value="2024">
              </div>
              <div class="form-group">
                <label class="form-label">Semester</label>
                <input id="adminEpSem" type="text" class="form-control" placeholder="Sem III">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Upload Paper PDF or Scan Image (max 15 MB)</label>
              <input id="adminEpFile" type="file" class="form-control" accept=".pdf,image/png,image/jpeg,image/webp">
            </div>
            <div class="form-group">
              <label class="form-label">Optional Pasted Paper Text for Instant AI Extraction</label>
              <textarea id="adminEpRawText" class="form-control" rows="2" placeholder="Paste raw paper text to run ai-paper-extractor review..."></textarea>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary btn-sm">Upload Exam Paper</button>
              <button type="button" id="runPaperExtractBtn" class="btn btn-secondary btn-sm">Run AI Question Extractor (Admin Review)</button>
            </div>
          </form>

          <h4 style="font-size:13.5px; margin-bottom:8px;">Uploaded Exam Papers (${examPapers.length})</h4>
          <div style="max-height:240px; overflow-y:auto;">
            ${examPapers.length ? examPapers.map((p) => `
              <div style="padding:8px; border:1px solid var(--border-subtle); border-radius:8px; margin-bottom:8px;">
                <div style="display:flex; justify-content:space-between; gap:8px;">
                  <strong>${ui.escapeHtml(p.title)} (${p.exam_year || '—'})</strong>
                  <span class="badge">${ui.escapeHtml(p.extraction_status || 'none')}</span>
                </div>
                <div style="display:flex; gap:8px; margin-top:6px;">
                  ${p.extraction_status === 'pending_review' ? `<button type="button" class="btn btn-primary btn-sm approve-paper-extract-btn" data-paper-id="${ui.escapeHtml(p.id)}">Approve Extracted Qs</button>` : ''}
                  <button type="button" class="btn btn-secondary btn-sm delete-exam-paper-btn" data-paper-id="${ui.escapeHtml(p.id)}">Delete</button>
                </div>
              </div>
            `).join('') : '<p class="text-muted" style="font-size:12.5px;">No PYQ papers uploaded yet.</p>'}
          </div>
        </article>

        <!-- Student Exam Results Viewer -->
        <article class="card">
          <h3 class="panel-title" style="margin-bottom:12px;">Student Mock Exam Results Inspector</h3>
          <div style="max-height:420px; overflow:auto;">
            ${studentExamAttempts.length ? `
              <table class="data-table">
                <thead><tr><th>Student</th><th>Exam</th><th>Marks</th><th>%</th><th>Status</th></tr></thead>
                <tbody>
                  ${studentExamAttempts.slice(0, 40).map((a) => {
                    const prof = profById.get(a.user_id);
                    return `
                      <tr>
                        <td>${ui.escapeHtml((prof && (prof.full_name || prof.email)) || a.user_id.slice(0, 8))}</td>
                        <td>${ui.escapeHtml(a.test_title || a.subject_id)}</td>
                        <td>${a.marks_obtained}/${a.total_marks}</td>
                        <td><span class="badge ${Number(a.percentage) >= 60 ? 'badge-green' : 'badge-amber'}">${a.percentage}%</span></td>
                        <td>${ui.escapeHtml(a.status)}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            ` : '<p class="text-muted" style="font-size:13px;">No Phase 5 student mock test attempts recorded yet.</p>'}
          </div>
        </article>
      </div>

      <!-- Recent Curated Exam Questions List -->
      <article class="card">
        <h3 class="panel-title" style="margin-bottom:10px;">Published Exam Question Bank (${examQuestions.length})</h3>
        <div style="max-height:320px; overflow:auto;">
          <table class="data-table">
            <thead><tr><th>Subject</th><th>Unit</th><th>Marks</th><th>Type</th><th>Question</th><th>Verified</th><th>Action</th></tr></thead>
            <tbody>
              ${examQuestions.slice(0, 40).map((q) => `
                <tr>
                  <td>${ui.escapeHtml(q.subject_id)}</td>
                  <td>U${q.unit_number}</td>
                  <td>${q.marks}M</td>
                  <td>${ui.escapeHtml(q.question_type)}</td>
                  <td>${ui.escapeHtml(String(q.question_en || '').slice(0, 80))}...</td>
                  <td>${q.is_verified ? '<span class="badge badge-green">Yes</span>' : '<span class="badge">Practice</span>'}</td>
                  <td>${/^[0-9a-f-]{36}$/i.test(String(q.id)) ? `<button type="button" class="btn btn-secondary btn-sm delete-exam-q-btn" data-eq-id="${ui.escapeHtml(q.id)}">Delete</button>` : 'Catalog'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </article>
    `;

    const seedBtn = document.getElementById('seedExamBankBtn');
    if (seedBtn) {
      seedBtn.addEventListener('click', async () => {
        try {
          seedBtn.disabled = true;
          const res = await adminSeedExamBankToSupabase(authContext);
          showStatus('success', `Exam bank synced: ${res.counts.subjects} subjects, ${res.counts.units} units, ${res.counts.questions} new questions.`);
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'Exam bank sync failed.');
        } finally {
          seedBtn.disabled = false;
        }
      });
    }

    const eqForm = document.getElementById('adminExamQuestionForm');
    if (eqForm) {
      eqForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const optsRaw = document.getElementById('adminEqOptions').value.trim();
          await adminSaveExamQuestion(authContext, {
            subject_id: document.getElementById('adminEqSubject').value,
            unit_number: Number(document.getElementById('adminEqUnit').value || 1),
            question_type: document.getElementById('adminEqType').value,
            marks: Number(document.getElementById('adminEqMarks').value || 5),
            difficulty: document.getElementById('adminEqDifficulty').value,
            question_en: document.getElementById('adminEqEn').value.trim(),
            question_ta: document.getElementById('adminEqTa').value.trim(),
            options_json: optsRaw ? optsRaw.split(',').map((s) => s.trim()).filter(Boolean) : [],
            correct_answer: document.getElementById('adminEqCorrect').value.trim(),
            model_answer_en: document.getElementById('adminEqModelEn').value.trim(),
            source_reference: document.getElementById('adminEqSource').value.trim(),
            is_verified: document.getElementById('adminEqVerified').checked,
            is_important: document.getElementById('adminEqImportant').checked
          });
          showStatus('success', 'Exam question saved to Supabase!');
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'Failed to save exam question.');
        }
      });
    }

    const ptForm = document.getElementById('adminPatternTestForm');
    if (ptForm) {
      ptForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const sched = document.getElementById('adminPtScheduled').value;
          const rev = document.getElementById('adminPtRevealAt').value;
          await adminSavePatternMockTest(authContext, {
            subject_id: document.getElementById('adminPtSubject').value,
            title: document.getElementById('adminPtTitle').value.trim(),
            duration_minutes: Number(document.getElementById('adminPtDuration').value || 60),
            maximum_marks: Number(document.getElementById('adminPtMarks').value || 50),
            university_name: document.getElementById('adminPtUni').value.trim(),
            scheduled_date: sched ? new Date(sched).toISOString() : null,
            reveal_answers_at: rev ? new Date(rev).toISOString() : null,
            is_official_pattern: true
          });
          showStatus('success', 'Exam test configuration published!');
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'Failed to publish exam configuration.');
        }
      });
    }

    const syForm = document.getElementById('adminSyllabusForm');
    if (syForm) {
      syForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await adminSaveExamSyllabus(authContext, {
            subject_id: document.getElementById('adminSySubject').value,
            university: document.getElementById('adminSyUni').value.trim(),
            syllabus_text_en: document.getElementById('adminSyText').value.trim(),
            is_verified_source: true,
            source_reference: document.getElementById('adminSyUni').value.trim()
          });
          showStatus('success', 'University syllabus saved!');
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'Failed to save syllabus.');
        }
      });
    }

    const epForm = document.getElementById('adminExamPaperForm');
    let lastUploadedPaper = null;
    if (epForm) {
      epForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const fileInput = document.getElementById('adminEpFile');
          const file = fileInput && fileInput.files ? fileInput.files[0] : null;
          lastUploadedPaper = await adminUploadExamPaper(authContext, {
            file,
            metadata: {
              subject_id: document.getElementById('adminEpSubject').value,
              title: document.getElementById('adminEpTitle').value.trim(),
              university: document.getElementById('adminEpUni').value.trim(),
              exam_year: document.getElementById('adminEpYear').value,
              semester: document.getElementById('adminEpSem').value.trim(),
              is_verified_paper: true
            }
          });
          showStatus('success', 'Previous year exam paper uploaded to Supabase!');
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'Paper upload failed.');
        }
      });
    }

    const extractBtn = document.getElementById('runPaperExtractBtn');
    if (extractBtn) {
      extractBtn.addEventListener('click', async () => {
        try {
          const rawText = document.getElementById('adminEpRawText').value.trim();
          const subj = document.getElementById('adminEpSubject').value;
          if (!rawText) {
            showStatus('info', 'Paste question paper text above to extract candidate questions for Admin Review.');
            return;
          }
          extractBtn.disabled = true;
          const res = await invokeAiEdgeFunction('ai-paper-extractor', {
            paperId: lastUploadedPaper ? lastUploadedPaper.id : undefined,
            subjectName: subj,
            rawText,
            language: 'en'
          });
          if (!res.ok) throw new Error(res.message || 'Extraction failed');
          showStatus('success', `Extracted ${(res.data.extractedQuestions || []).length} candidate questions (pending admin review).`);
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'AI paper extractor unavailable.');
        } finally {
          extractBtn.disabled = false;
        }
      });
    }

    container.querySelectorAll('.approve-paper-extract-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const paper = examPapers.find((p) => p.id === btn.getAttribute('data-paper-id'));
        if (!paper) return;
        try {
          const res = await adminApproveExtractedQuestions(authContext, paper.id, paper.subject_id, paper.extracted_questions_json);
          showStatus('success', `Approved and published ${res.count} extracted questions.`);
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'Approval failed.');
        }
      });
    });

    container.querySelectorAll('.delete-exam-paper-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const paper = examPapers.find((p) => p.id === btn.getAttribute('data-paper-id'));
        if (!paper) return;
        try {
          await adminDeleteExamPaper(authContext, paper);
          showStatus('success', 'Exam paper removed.');
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'Delete paper failed.');
        }
      });
    });

    container.querySelectorAll('.delete-exam-q-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await adminDeleteExamQuestion(authContext, btn.getAttribute('data-eq-id'));
          showStatus('success', 'Exam question deleted.');
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'Delete failed.');
        }
      });
    });
  }

  function renderCurriculumAdmin() {
    const resolved = window.AccountifyAcademicCatalog
      ? window.AccountifyAcademicCatalog.resolveCatalog(curriculumCatalog)
      : curriculumCatalog;

    const uniOptions = (resolved.universities || [])
      .map((u) => `<option value="${ui.escapeHtml(u.id)}">${ui.escapeHtml(u.name)}</option>`)
      .join('');
    const crsOptions = (resolved.courses || [])
      .map((c) => `<option value="${ui.escapeHtml(c.id)}">${ui.escapeHtml(c.name)}</option>`)
      .join('');
    const semOptions = (resolved.semesters || [])
      .map((s) => `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(s.label)} (${ui.escapeHtml(s.course_id)})</option>`)
      .join('');
    const regOptions = (resolved.regulations || [])
      .map((r) => `<option value="${ui.escapeHtml(r.id)}">${ui.escapeHtml(r.title || r.regulation_year)}</option>`)
      .join('');

    container.innerHTML = `
      <div class="grid-2" style="margin-bottom:20px; align-items:start;">
        <div class="card">
          <div class="panel-header"><h2 class="panel-title">Add University &amp; Course</h2></div>
          <form id="adminUniForm" style="display:flex; flex-direction:column; gap:10px; margin-bottom:18px;">
            <input name="name" class="form-control" placeholder="University Name (e.g. Bharathidasan University)" required>
            <div class="grid-2" style="gap:10px;">
              <input name="short_name" class="form-control" placeholder="Short Name (e.g. BDU)">
              <input name="location" class="form-control" placeholder="City / State">
            </div>
            <input name="official_website" class="form-control" type="url" placeholder="Official University Portal URL (https://...)">
            <button type="submit" class="btn btn-primary btn-sm">Save University</button>
          </form>

          <form id="adminCourseForm" style="display:flex; flex-direction:column; gap:10px; padding-top:14px; border-top:1px solid var(--border-subtle);">
            <h3 style="font-size:14.5px; font-weight:700;">Add Course (Auto-Creates Valid Semesters)</h3>
            <select name="university_id" class="form-control">${uniOptions}</select>
            <div class="grid-2" style="gap:10px;">
              <input name="name" class="form-control" placeholder="Course Name (e.g. B.Com CA)" required>
              <input name="code" class="form-control" placeholder="Code (e.g. B.Com)">
            </div>
            <div class="grid-2" style="gap:10px;">
              <select name="degree_level" class="form-control"><option value="UG">UG</option><option value="PG">PG</option><option value="Diploma">Diploma</option><option value="Professional">Professional</option></select>
              <input name="total_semesters" type="number" min="1" max="12" value="6" class="form-control" placeholder="Total Semesters">
            </div>
            <input name="source_url" class="form-control" type="url" placeholder="Official Course / Handbook URL">
            <button type="submit" class="btn btn-secondary btn-sm">Add Course &amp; Semesters</button>
          </form>
        </div>

        <div class="card">
          <div class="panel-header"><h2 class="panel-title">Add Regulation &amp; University Syllabus Mapping</h2></div>
          <form id="adminRegForm" style="display:flex; flex-direction:column; gap:10px; margin-bottom:18px;">
            <select name="university_id" class="form-control">${uniOptions}</select>
            <div class="grid-2" style="gap:10px;">
              <input name="regulation_year" class="form-control" placeholder="Regulation Year (e.g. 2024)" required>
              <input name="title" class="form-control" placeholder="Title (e.g. 2024 CBCS Regulation)">
            </div>
            <input name="source_url" class="form-control" type="url" placeholder="Official Regulation Notification URL">
            <label style="font-size:12.5px;"><input type="checkbox" name="is_verified" checked> Mark as verified official regulation</label>
            <button type="submit" class="btn btn-primary btn-sm">Save Regulation</button>
          </form>

          <form id="adminCurriculumMapForm" style="display:flex; flex-direction:column; gap:10px; padding-top:14px; border-top:1px solid var(--border-subtle);">
            <h3 style="font-size:14.5px; font-weight:700;">Map Subject to University + Course + Semester + Regulation</h3>
            <select name="university_id" class="form-control">${uniOptions}</select>
            <div class="grid-2" style="gap:10px;">
              <select name="course_id" class="form-control">${crsOptions}</select>
              <select name="semester_id" class="form-control">${semOptions}</select>
            </div>
            <div class="grid-2" style="gap:10px;">
              <select name="regulation_id" class="form-control"><option value="">Any / Optional Regulation</option>${regOptions}</select>
              <select name="subject_id" class="form-control">${subjectOptionsHtml()}</select>
            </div>
            <div class="grid-2" style="gap:10px;">
              <input name="subject_code" class="form-control" placeholder="Verified Subject Code (optional)">
              <select name="verification_status" class="form-control"><option value="verified">Verified</option><option value="pending_review">Pending Review</option></select>
            </div>
            <input name="source_url" class="form-control" type="url" placeholder="Official Syllabus PDF / Portal URL">
            <textarea name="syllabus_summary_en" rows="2" class="form-control" placeholder="Verified syllabus summary (English)"></textarea>
            <button type="submit" class="btn btn-secondary btn-sm">Publish Curriculum Mapping</button>
          </form>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:20px; align-items:start;">
        <div class="card">
          <div class="panel-header"><h2 class="panel-title">Add Practice Bank Question &amp; Solution (1–16M)</h2></div>
          <form id="adminPracticeBankForm" style="display:flex; flex-direction:column; gap:10px;">
            <div class="grid-2" style="gap:10px;">
              <select name="subject_id" class="form-control">${subjectOptionsHtml()}</select>
              <input name="unit_label" class="form-control" placeholder="Unit (e.g. Unit 1)" value="Unit 1">
            </div>
            <div class="grid-2" style="gap:10px;">
              <select name="question_type" class="form-control">
                <option value="mcq">MCQ</option>
                <option value="short_answer">Short Answer</option>
                <option value="long_answer">Long Answer</option>
                <option value="numerical" selected>Numerical Problem</option>
                <option value="case_study">Case Study</option>
              </select>
              <select name="max_marks" class="form-control">
                <option value="1">1 Mark</option><option value="2">2 Marks</option><option value="5">5 Marks</option>
                <option value="8">8 Marks</option><option value="10" selected>10 Marks</option>
                <option value="13">13 Marks</option><option value="16">16 Marks</option>
              </select>
            </div>
            <textarea name="question_en" rows="3" class="form-control" placeholder="Question text (English)" required></textarea>
            <textarea name="question_ta" rows="2" class="form-control" placeholder="Question text (Tamil - optional)"></textarea>
            <input name="correct_answer" class="form-control" placeholder="Final / Key Answer (optional)">
            <textarea name="expected_solution_en" rows="2" class="form-control" placeholder="Step-by-step verified solution"></textarea>
            <input name="source_url" class="form-control" type="url" placeholder="Source Reference URL (optional)">
            <button type="submit" class="btn btn-primary btn-sm">Save Practice Question &amp; Solution</button>
          </form>
        </div>

        <div class="card">
          <div class="panel-header"><h2 class="panel-title">Add Verified Model / Previous-Year Paper Link</h2></div>
          <form id="adminPaperLinkForm" style="display:flex; flex-direction:column; gap:10px;">
            <div class="grid-2" style="gap:10px;">
              <select name="subject_id" class="form-control">${subjectOptionsHtml()}</select>
              <select name="paper_category" class="form-control">
                <option value="official_pyq">Official Previous-Year Paper</option>
                <option value="official_model">Official Model Question Paper</option>
                <option value="ai_generated_practice">Accountify AI Practice Paper</option>
              </select>
            </div>
            <input name="title" class="form-control" placeholder="Paper Title (e.g. Nov 2024 University Exam Paper)" required>
            <div class="grid-2" style="gap:10px;">
              <input name="university" class="form-control" placeholder="University Name">
              <input name="degree" class="form-control" placeholder="Course (e.g. B.Com)">
            </div>
            <div class="grid-2" style="gap:10px;">
              <input name="semester" class="form-control" placeholder="Semester">
              <input name="regulation_year" class="form-control" placeholder="Regulation Year">
            </div>
            <div class="grid-2" style="gap:10px;">
              <input name="exam_year" type="number" class="form-control" placeholder="Exam Year (e.g. 2024)">
              <input name="max_marks" type="number" class="form-control" value="75" placeholder="Max Marks">
            </div>
            <input name="source_url" class="form-control" type="url" placeholder="Original Official PDF / Portal URL">
            <label style="font-size:12.5px;"><input type="checkbox" name="download_permitted" checked> Legal download permitted</label>
            <button type="submit" class="btn btn-secondary btn-sm">Publish Question Paper Entry</button>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="panel-header"><h2 class="panel-title">Active Curriculum Catalog (${(curriculumCatalog.curriculum || []).length} DB Mappings • ${expandedPracticeQuestions.length} Practice Bank Rows)</h2></div>
        <p class="text-dim" style="font-size:12.5px;">Universities configured: ${(curriculumCatalog.universities || []).length} in Supabase • Courses: ${(curriculumCatalog.courses || []).length} • Regulations: ${(curriculumCatalog.regulations || []).length}</p>
      </div>
    `;

    const bind = (id, fn) => {
      const form = document.getElementById(id);
      if (!form) return;
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await fn(new FormData(form), form);
          await reloadAllAdminData();
        } catch (err) {
          showStatus('error', err.message || 'Operation failed.');
        }
      });
    };

    bind('adminUniForm', async (fd) => {
      await adminSaveUniversity(authContext, {
        name: fd.get('name'),
        short_name: fd.get('short_name'),
        location: fd.get('location'),
        official_website: fd.get('official_website')
      });
      showStatus('success', 'University saved.');
    });

    bind('adminCourseForm', async (fd) => {
      await adminSaveCourse(authContext, {
        university_id: fd.get('university_id'),
        name: fd.get('name'),
        code: fd.get('code'),
        degree_level: fd.get('degree_level'),
        total_semesters: Number(fd.get('total_semesters') || 6),
        source_url: fd.get('source_url')
      });
      showStatus('success', 'Course and semesters saved.');
    });

    bind('adminRegForm', async (fd) => {
      await adminSaveRegulation(authContext, {
        university_id: fd.get('university_id'),
        regulation_year: fd.get('regulation_year'),
        title: fd.get('title'),
        source_url: fd.get('source_url'),
        is_verified: Boolean(fd.get('is_verified'))
      });
      showStatus('success', 'Regulation saved.');
    });

    bind('adminCurriculumMapForm', async (fd) => {
      await adminSaveCurriculumEntry(authContext, {
        university_id: fd.get('university_id'),
        course_id: fd.get('course_id'),
        semester_id: fd.get('semester_id'),
        regulation_id: fd.get('regulation_id') || null,
        subject_id: fd.get('subject_id'),
        subject_code: fd.get('subject_code'),
        verification_status: fd.get('verification_status'),
        source_url: fd.get('source_url'),
        syllabus_summary_en: fd.get('syllabus_summary_en')
      });
      showStatus('success', 'University curriculum mapping published.');
    });

    bind('adminPracticeBankForm', async (fd) => {
      await adminSavePracticeQuestion(authContext, {
        subject_id: fd.get('subject_id'),
        unit_label: fd.get('unit_label'),
        question_type: fd.get('question_type'),
        max_marks: Number(fd.get('max_marks') || 10),
        question_en: fd.get('question_en'),
        question_ta: fd.get('question_ta'),
        correct_answer: fd.get('correct_answer'),
        expected_solution_en: fd.get('expected_solution_en'),
        source_url: fd.get('source_url')
      });
      showStatus('success', 'Practice question and solution saved.');
    });

    bind('adminPaperLinkForm', async (fd) => {
      const cat = String(fd.get('paper_category') || 'official_pyq');
      const token = authContext && authContext.session && authContext.session.access_token;
      const res = await fetch('/api/admin/exam-papers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          subject_id: fd.get('subject_id'),
          paper_category: cat,
          title: fd.get('title'),
          university: fd.get('university'),
          degree: fd.get('degree'),
          semester: fd.get('semester'),
          regulation_year: fd.get('regulation_year'),
          exam_year: fd.get('exam_year') ? Number(fd.get('exam_year')) : null,
          max_marks: Number(fd.get('max_marks') || 75),
          source_url: fd.get('source_url'),
          download_permitted: Boolean(fd.get('download_permitted')),
          is_verified_paper: cat !== 'ai_generated_practice'
        })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error((json && json.error && json.error.message) || 'Failed to save question paper entry.');
      }
      showStatus('success', 'Question paper entry saved.');
    });
  }

  function renderSection() {
    if (!container) return;
    if (activeTab === 'overview') renderOverviewAdmin();
    else if (activeTab === 'students') renderStudentsAdmin();
    else if (activeTab === 'books') renderBooksAdmin();
    else if (activeTab === 'videos') renderVideosAdmin();
    else if (activeTab === 'notes') renderNotesAdmin();
    else if (activeTab === 'formulas') renderFormulasAdmin();
    else if (activeTab === 'tests') renderTestsAdmin();
    else if (activeTab === 'exams') renderExamsAdmin();
    else if (activeTab === 'curriculum') renderCurriculumAdmin();
    else renderSubjectsAdmin();

    wireSharedTableActions();
  }

  async function reloadAllAdminData() {
    if (!authContext || !isAdminUser(authContext)) return;
    const [subjList, chapList, lessonList, notesRes, formulasRes, videosRes, testsRes, booksRes, filesList, snap, exSubRes, exUnitRes, exSyRes, exQRes, exPaperRes, exAttRows, curCat, expPractice] = await Promise.all([
      fetchSubjectsList(),
      fetchChaptersList(),
      fetchLessonsList(),
      fetchNotesList(),
      fetchFormulasList(),
      fetchVideosList(),
      fetchMockTestsList(),
      fetchStudyMaterialsList(),
      fetchUploadedFilesList(),
      adminFetchAnalyticsSnapshot(authContext),
      fetchExamSubjects(),
      fetchExamUnits(),
      fetchExamSyllabus(),
      fetchExamQuestions({ includeUnpublished: true }),
      fetchExamPapers(),
      adminFetchAllMockTestAttempts(authContext).catch(() => []),
      fetchCurriculumCatalog().catch(() => ({ universities: [], courses: [], semesters: [], regulations: [], curriculum: [] })),
      fetchExpandedPracticeBank().catch(() => ({ questions: [], solutions: [] }))
    ]);

    subjects = subjList || [];
    chapters = chapList || [];
    lessons = lessonList || [];
    notes = notesRes.items || [];
    formulas = formulasRes.items || [];
    videos = videosRes.items || [];
    tests = testsRes.items || [];
    books = booksRes.items || [];
    uploadedFiles = filesList || [];
    analytics = snap || analytics;
    examSubjects = exSubRes.items || [];
    examUnits = exUnitRes.items || [];
    examSyllabi = exSyRes.items || [];
    examQuestions = exQRes.items || [];
    examPapers = exPaperRes.items || [];
    studentExamAttempts = exAttRows || [];
    curriculumCatalog = curCat || curriculumCatalog;
    expandedPracticeQuestions = (expPractice && expPractice.questions) || [];
    renderSection();
  }

  async function bootAdmin(ctx) {
    authContext = ctx;
    ui.initAppShell('admin', 'Admin Dashboard & CMS', 'Role-protected analytics, student activity & content management');

    if (!isAdminUser(ctx)) {
      if (workspace) workspace.classList.add('hidden');
      if (deniedPanel) deniedPanel.classList.remove('hidden');
      return;
    }

    await reloadAllAdminData();
    renderTabs();

    if (!realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        'admin-live-sync',
        [
          { table: 'profiles' },
          { table: 'login_history' },
          { table: 'practice_attempts' },
          { table: 'test_attempts' },
          { table: 'ai_usage' },
          { table: 'admin_activity' },
          { table: 'exam_questions' },
          { table: 'exam_papers' },
          { table: 'mock_test_attempts' },
          { table: 'mock_tests' }
        ],
        () => reloadAllAdminData()
      );
      window.addEventListener('beforeunload', () => {
        if (realtimeCleanup) realtimeCleanup();
      });
    }
  }

  if (window.AccountifyAuthContext) {
    bootAdmin(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => bootAdmin(e.detail), { once: true });
  }
}

initAdminCms();
