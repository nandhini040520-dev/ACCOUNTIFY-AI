/**
 * Accountify AI — Live Exam Preparation Workspace Controller
 * Connects directly to Supabase (`learning_subjects`, `notes`, `mock_tests`, `student_exam_reminders`,
 * and `fetchDashboardTelemetry` weak-topic analytics) + Realtime synchronization.
 */

import {
  fetchSubjectsList,
  fetchNotesList,
  fetchMockTestsList,
  fetchDashboardTelemetry,
  subscribeToRealtimeChanges
} from './content-service.js';

(function () {
  const ui = window.AccountifyUI;
  if (!ui) return;

  let realtimeCleanup = null;

  async function renderExamPrep(authContext) {
    if (!authContext || !authContext.user) return;
    ui.initAppShell('exam-preparation', 'Exam Preparation', 'Database-Synced Semester Revision & Question Bank');

    const student = ui.getStudentProfile();
    const [subjects, notesRes, testsRes, telemetry] = await Promise.all([
      fetchSubjectsList(),
      fetchNotesList(),
      fetchMockTestsList(),
      fetchDashboardTelemetry(authContext.user.id)
    ]);

    const richLibrary = (window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects))
      ? window.AccountifyLibraryData.subjects
      : [];
    const richById = {};
    richLibrary.forEach((s) => { richById[s.id] = s; });

    const heroEl = document.getElementById('examPrepHero');
    if (heroEl) {
      heroEl.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:20px;">
          <div style="max-width:680px;">
            <span class="badge badge-blue" style="margin-bottom:12px;">
              ${ui.getIcon('award')}
              <span>${ui.escapeHtml(student.degree)} • ${ui.escapeHtml(student.academicYear)} • ${ui.escapeHtml(student.currentSemester || student.semester)}</span>
            </span>
            <h1 style="font-size:26px; font-weight:800; letter-spacing:-0.02em; margin-bottom:8px;">
              Semester Exam Readiness, ${ui.escapeHtml(student.fullName)}
            </h1>
            <p class="text-muted" style="font-size:14.5px; line-height:1.6;">
              Focus your revision using live Supabase test &amp; AI practice scores (${telemetry.practiceAttempts.length} AI practice submissions, ${telemetry.testAttempts.length} mock tests), PYQ notes, and syllabus modules across all ${subjects.length} subjects.
            </p>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <a href="practice-panel.html" class="btn btn-primary">${ui.getIcon('file-check')}<span>Open AI Practice Panel</span></a>
            <a href="mock-tests.html" class="btn btn-secondary">Timed Mock Tests</a>
            <a href="subjects.html" class="btn btn-secondary">13-Subject Library</a>
          </div>
        </div>
      `;
    }

    const weakEl = document.getElementById('examPrepWeakTopics');
    if (weakEl) {
      const weak = (telemetry && Array.isArray(telemetry.weakTopics)) ? telemetry.weakTopics : [];
      if (!weak.length) {
        weakEl.innerHTML = '<p class="text-muted" style="font-size:13.5px;">No weak topics (< 65%) detected yet. Keep completing AI Practice questions and timed Mock Tests to track exam readiness.</p>';
      } else {
        weakEl.innerHTML = weak.map((w) => `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px; border-radius:8px; background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.28); margin-bottom:8px;">
            <div>
              <strong>${ui.escapeHtml(w.subjectName || w.subjectId)}</strong>
              <div class="text-dim" style="font-size:12px;">Average Score: ${Math.round(w.avgPercentage)}% (${w.attempts} attempts)</div>
            </div>
            <a href="practice-panel.html?subject=${encodeURIComponent(w.subjectId)}" class="btn btn-sm btn-secondary">Drill Topic →</a>
          </div>
        `).join('');
      }
    }

    const resEl = document.getElementById('examPrepResourcesList');
    if (resEl) {
      const pyqNotes = ((notesRes && notesRes.items) || []).filter((n) => n.note_type === 'pyq' || n.note_type === 'important').slice(0, 3);
      const mockTests = ((testsRes && testsRes.items) || []).slice(0, 3);
      const reminders = (telemetry && Array.isArray(telemetry.examReminders)) ? telemetry.examReminders.slice(0, 3) : [];

      resEl.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${reminders.length ? `<div class="text-dim" style="font-size:12px; font-weight:700;">UPCOMING EXAMS (${reminders.length})</div>` + reminders.map((r) => `<div class="profile-meta-row"><span>${ui.escapeHtml(r.title)}</span><span class="badge badge-blue">${ui.escapeHtml(r.exam_date)}</span></div>`).join('') : ''}
          ${pyqNotes.length ? `<div class="text-dim" style="font-size:12px; font-weight:700; margin-top:4px;">IMPORTANT &amp; PYQ NOTES</div>` + pyqNotes.map((n) => `<a href="notes.html" class="profile-meta-row" style="text-decoration:none; color:inherit;"><span>${ui.escapeHtml(n.title)}</span><span class="badge badge-green">${n.marks_weightage || 'Important'}M</span></a>`).join('') : ''}
          ${mockTests.length ? `<div class="text-dim" style="font-size:12px; font-weight:700; margin-top:4px;">TIMED MOCK EXAMS</div>` + mockTests.map((t) => `<a href="mock-tests.html" class="profile-meta-row" style="text-decoration:none; color:inherit;"><span>${ui.escapeHtml(t.title)}</span><span class="badge">${t.total_marks}M • ${t.duration_minutes}m</span></a>`).join('') : ''}
        </div>
      `;
    }

    const countBadge = document.getElementById('examPrepSubjectCount');
    if (countBadge) countBadge.textContent = `${subjects.length} Subjects Synced`;

    const gridEl = document.getElementById('examPrepTopicsGrid');
    if (gridEl) {
      gridEl.innerHTML = subjects
        .filter((s) => s.id !== 'taxation-gst' || subjects.length <= 8)
        .map((subj) => {
          const rich = richById[subj.id] || {};
          const firstChapter = (rich.chapters && rich.chapters[0]) ? rich.chapters[0].title : subj.shortDesc;
          const prompt = rich.samplePrompt || `Give important 5-mark and 10-mark university exam questions with solutions for ${subj.name}`;
          return `
            <article class="card card-interactive" style="display:flex; flex-direction:column; justify-content:space-between; gap:14px;">
              <div>
                <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                  <span class="icon-box ${subj.accent || ''}" style="margin-bottom:0;">${ui.getIcon(subj.icon || 'book-open')}</span>
                  <span class="badge">${ui.escapeHtml(subj.semester || subj.yearLabel || 'Core')}</span>
                </div>
                <h3 class="card-title">${ui.escapeHtml(subj.name)}</h3>
                <p class="card-desc" style="margin-bottom:10px;">Focus: ${ui.escapeHtml(firstChapter || '')}</p>
              </div>
              <div style="display:flex; gap:8px;">
                <a href="subjects.html?subject=${encodeURIComponent(subj.id)}" class="btn btn-sm btn-secondary" style="flex:1;">Chapters</a>
                <a href="practice-panel.html?subject=${encodeURIComponent(subj.id)}&question=${encodeURIComponent(prompt)}" class="btn btn-sm btn-primary">Practice AI</a>
              </div>
            </article>
          `;
        })
        .join('');
    }

    if (!realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        `exam-prep-${authContext.user.id}`,
        [
          { table: 'practice_attempts', filter: `user_id=eq.${authContext.user.id}` },
          { table: 'test_attempts', filter: `user_id=eq.${authContext.user.id}` },
          { table: 'student_exam_reminders', filter: `user_id=eq.${authContext.user.id}` }
        ],
        () => renderExamPrep(window.AccountifyAuthContext)
      );
    }
  }

  window.addEventListener('beforeunload', () => {
    if (realtimeCleanup) realtimeCleanup();
  });

  if (window.AccountifyAuthContext) {
    renderExamPrep(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => renderExamPrep(e.detail), { once: true });
  }
})();
