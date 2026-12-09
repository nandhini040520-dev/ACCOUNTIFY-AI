/**
 * Accountify AI — Reusable Academic Curriculum Selector (ES Module)
 * Renders cascading University -> Course -> Semester -> Regulation filters using existing UI classes.
 */

import { fetchCurriculumCatalog } from './content-service.js';

export async function mountCurriculumSelector(containerId, options = {}) {
  const host = document.getElementById(containerId);
  if (!host || !window.AccountifyAcademicCatalog) return { selection: { universityId: 'all' }, catalog: {} };

  const ui = window.AccountifyUI;
  const Catalog = window.AccountifyAcademicCatalog;
  const onChange = typeof options.onChange === 'function' ? options.onChange : () => {};
  const titleText = options.title || 'Academic Curriculum Filter (University • Course • Semester • Regulation)';
  const compact = Boolean(options.compact);

  let dbCatalog = { universities: [], courses: [], semesters: [], regulations: [], curriculum: [] };
  try {
    dbCatalog = await fetchCurriculumCatalog();
  } catch (_) {
    // Catalog falls back cleanly to default portals
  }

  const resolved = Catalog.resolveCatalog(dbCatalog);
  let state = Catalog.getSelection();

  host.innerHTML = `
    <section class="card fade-in" style="margin-bottom:${compact ? '14px' : '18px'}; padding:${compact ? '14px 16px' : '18px 20px'};" aria-label="University, Course, Semester and Regulation Filter">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
        <div>
          <h2 style="font-size:${compact ? '14.5px' : '16px'}; font-weight:750; margin:0;">${ui ? ui.escapeHtml(titleText) : titleText}</h2>
          <p id="${containerId}-meta" class="text-dim" style="font-size:12px; margin-top:2px;">Showing all 13 subjects. Select your University, Course, Semester &amp; Regulation to personalize syllabus &amp; resources.</p>
        </div>
        <button type="button" id="${containerId}-resetBtn" class="btn btn-secondary btn-sm">Show All Tracks</button>
      </div>
      <div class="grid-4" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px;">
        <div>
          <label for="${containerId}-uni" class="form-label" style="font-size:11.5px; margin-bottom:4px;">University</label>
          <select id="${containerId}-uni" class="form-control" style="font-size:13px;"></select>
        </div>
        <div>
          <label for="${containerId}-course" class="form-label" style="font-size:11.5px; margin-bottom:4px;">Course</label>
          <select id="${containerId}-course" class="form-control" style="font-size:13px;"></select>
        </div>
        <div>
          <label for="${containerId}-sem" class="form-label" style="font-size:11.5px; margin-bottom:4px;">Semester</label>
          <select id="${containerId}-sem" class="form-control" style="font-size:13px;"></select>
        </div>
        <div>
          <label for="${containerId}-reg" class="form-label" style="font-size:11.5px; margin-bottom:4px;">Regulation</label>
          <select id="${containerId}-reg" class="form-control" style="font-size:13px;"></select>
        </div>
      </div>
    </section>
  `;

  const uniEl = document.getElementById(`${containerId}-uni`);
  const courseEl = document.getElementById(`${containerId}-course`);
  const semEl = document.getElementById(`${containerId}-sem`);
  const regEl = document.getElementById(`${containerId}-reg`);
  const metaEl = document.getElementById(`${containerId}-meta`);
  const resetBtn = document.getElementById(`${containerId}-resetBtn`);

  function populateUniversities() {
    if (!uniEl) return;
    uniEl.innerHTML = `<option value="all">All Universities (Complete Library)</option>${resolved.universities
      .map((u) => `<option value="${ui.escapeHtml(u.id)}">${ui.escapeHtml(u.name)}</option>`)
      .join('')}`;
    if (!resolved.universities.some((u) => String(u.id) === String(state.universityId))) {
      state.universityId = 'all';
    }
    uniEl.value = state.universityId;
  }

  function populateCourses() {
    if (!courseEl) return;
    if (!state.universityId || state.universityId === 'all') {
      courseEl.innerHTML = '<option value="all">Select University First</option>';
      courseEl.disabled = true;
      state.courseId = 'all';
      return;
    }
    const list = Catalog.getCoursesForUniversity(state.universityId, resolved);
    courseEl.disabled = list.length === 0;
    courseEl.innerHTML = `<option value="all">All Courses (${list.length})</option>${list
      .map((c) => `<option value="${ui.escapeHtml(c.id)}">${ui.escapeHtml(c.name)}</option>`)
      .join('')}`;
    if (!list.some((c) => String(c.id) === String(state.courseId))) {
      state.courseId = 'all';
    }
    courseEl.value = state.courseId;
  }

  function populateSemesters() {
    if (!semEl) return;
    if (!state.courseId || state.courseId === 'all') {
      semEl.innerHTML = '<option value="all">Select Course First</option>';
      semEl.disabled = true;
      state.semesterId = 'all';
      return;
    }
    const list = Catalog.getSemestersForCourse(state.courseId, resolved);
    semEl.disabled = list.length === 0;
    semEl.innerHTML = `<option value="all">All Semesters (1–${list.length})</option>${list
      .map((s) => `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(s.label)}</option>`)
      .join('')}`;
    if (!list.some((s) => String(s.id) === String(state.semesterId))) {
      state.semesterId = 'all';
    }
    semEl.value = state.semesterId;
  }

  function populateRegulations() {
    if (!regEl) return;
    if (!state.universityId || state.universityId === 'all') {
      regEl.innerHTML = '<option value="all">All Regulations</option>';
      regEl.disabled = true;
      state.regulationId = 'all';
      return;
    }
    const list = Catalog.getRegulationsForUniversityCourse(state.universityId, state.courseId, resolved);
    regEl.disabled = list.length === 0;
    regEl.innerHTML = `<option value="all">All Regulations (${list.length})</option>${list
      .map((r) => `<option value="${ui.escapeHtml(r.id)}">${ui.escapeHtml(r.title || `${r.regulation_year} Regulation`)}</option>`)
      .join('')}`;
    if (!list.some((r) => String(r.id) === String(state.regulationId))) {
      state.regulationId = 'all';
    }
    regEl.value = state.regulationId;
  }

  function updateSummary() {
    if (!metaEl) return;
    if (state.universityId === 'all') {
      metaEl.textContent = 'Showing complete Accounting Library across all tracks. Select University -> Course -> Semester -> Regulation to narrow syllabus & papers.';
      return;
    }
    const uni = resolved.universities.find((u) => String(u.id) === String(state.universityId));
    const crs = resolved.courses.find((c) => String(c.id) === String(state.courseId));
    const sem = resolved.semesters.find((s) => String(s.id) === String(state.semesterId));
    const reg = resolved.regulations.find((r) => String(r.id) === String(state.regulationId));
    const resolution = Catalog.resolveSubjectIdsForSelection(state, resolved);
    const parts = [uni && uni.name, crs && crs.name, sem && sem.label, reg && (reg.title || reg.regulation_year)].filter(Boolean);
    const modeNote = resolution && resolution.mode === 'admin_curriculum'
      ? 'Verified University Curriculum loaded.'
      : 'Course track guidance active (official university syllabus & codes can be configured by Admin).';
    metaEl.textContent = `${parts.join(' • ')} — ${modeNote}`;
  }

  function syncAndEmit() {
    Catalog.saveSelection(state);
    updateSummary();
    onChange({
      selection: { ...state },
      catalog: resolved,
      resolution: Catalog.resolveSubjectIdsForSelection(state, resolved)
    });
  }

  populateUniversities();
  populateCourses();
  populateSemesters();
  populateRegulations();
  updateSummary();

  if (uniEl) {
    uniEl.addEventListener('change', () => {
      state.universityId = uniEl.value;
      state.courseId = 'all';
      state.semesterId = 'all';
      state.regulationId = 'all';
      populateCourses();
      populateSemesters();
      populateRegulations();
      syncAndEmit();
    });
  }

  if (courseEl) {
    courseEl.addEventListener('change', () => {
      state.courseId = courseEl.value;
      state.semesterId = 'all';
      populateSemesters();
      populateRegulations();
      syncAndEmit();
    });
  }

  if (semEl) {
    semEl.addEventListener('change', () => {
      state.semesterId = semEl.value;
      syncAndEmit();
    });
  }

  if (regEl) {
    regEl.addEventListener('change', () => {
      state.regulationId = regEl.value;
      syncAndEmit();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state = { universityId: 'all', courseId: 'all', semesterId: 'all', regulationId: 'all' };
      populateUniversities();
      populateCourses();
      populateSemesters();
      populateRegulations();
      syncAndEmit();
    });
  }

  return {
    selection: { ...state },
    catalog: resolved,
    resolution: Catalog.resolveSubjectIdsForSelection(state, resolved)
  };
}
