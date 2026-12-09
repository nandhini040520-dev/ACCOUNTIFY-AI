/**
 * Accountify AI — Add-Only Academic Curriculum & Cascading Filter Catalog
 * Supports University -> Course -> Semester -> Regulation selection without inventing syllabus codes.
 * Merged seamlessly with live Supabase `universities`, `courses`, `academic_semesters`,
 * `academic_regulations`, and `university_curriculum` records managed by Administrators.
 */

(function (globalScope) {
  const SELECTION_KEY = 'accountify_academic_selection_v1';

  const DEFAULT_UNIVERSITIES = [
    {
      id: 'uni-anna',
      slug: 'anna-university',
      name: 'Anna University',
      short_name: 'AU',
      location: 'Chennai, Tamil Nadu',
      official_website: 'https://www.annauniv.edu',
      is_verified: true,
      verification_status: 'verified_portal'
    },
    {
      id: 'uni-periyar',
      slug: 'periyar-university',
      name: 'Periyar University',
      short_name: 'PU',
      location: 'Salem, Tamil Nadu',
      official_website: 'https://www.periyaruniversity.ac.in',
      is_verified: true,
      verification_status: 'verified_portal'
    },
    {
      id: 'uni-bharathiar',
      slug: 'bharathiar-university',
      name: 'Bharathiar University',
      short_name: 'BU',
      location: 'Coimbatore, Tamil Nadu',
      official_website: 'https://b-u.ac.in',
      is_verified: true,
      verification_status: 'verified_portal'
    },
    {
      id: 'uni-madras',
      slug: 'madras-university',
      name: 'University of Madras',
      short_name: 'UNOM',
      location: 'Chennai, Tamil Nadu',
      official_website: 'https://www.unom.ac.in',
      is_verified: true,
      verification_status: 'verified_portal'
    },
    {
      id: 'uni-general',
      slug: 'general-commerce',
      name: 'General / Autonomous / Other Universities',
      short_name: 'All Universities',
      location: 'India',
      official_website: '',
      is_verified: true,
      verification_status: 'verified_portal'
    }
  ];

  // Authentic degree options scoped per university (admins can add/edit any course)
  const DEFAULT_COURSES = [
    // Anna University (Engineering + Management PG — does not offer B.Com directly)
    { id: 'crs-au-mba', university_id: 'uni-anna', code: 'MBA', name: 'MBA (Financial & Management Accounting)', degree_level: 'PG', total_semesters: 4, department: 'Management Studies', is_verified: true, verification_status: 'verified' },
    { id: 'crs-au-be', university_id: 'uni-anna', code: 'B.E.', name: 'B.E. (Engineering Economics & Cost Accounting Elective)', degree_level: 'UG', total_semesters: 8, department: 'Engineering & Humanities', is_verified: true, verification_status: 'verified' },
    { id: 'crs-au-bsc', university_id: 'uni-anna', code: 'B.Sc.', name: 'B.Sc. (Applied Sciences & Finance Foundation)', degree_level: 'UG', total_semesters: 6, department: 'Science & Humanities', is_verified: true, verification_status: 'verified' },

    // Periyar University
    { id: 'crs-pu-bcom', university_id: 'uni-periyar', code: 'B.Com', name: 'B.Com (General)', degree_level: 'UG', total_semesters: 6, department: 'Commerce', is_verified: true, verification_status: 'verified' },
    { id: 'crs-pu-bcom-ca', university_id: 'uni-periyar', code: 'B.Com CA', name: 'B.Com (Computer Applications)', degree_level: 'UG', total_semesters: 6, department: 'Commerce with CA', is_verified: true, verification_status: 'verified' },
    { id: 'crs-pu-bcom-af', university_id: 'uni-periyar', code: 'B.Com AF', name: 'B.Com (Accounting & Finance)', degree_level: 'UG', total_semesters: 6, department: 'Accounting & Finance', is_verified: true, verification_status: 'verified' },
    { id: 'crs-pu-bba', university_id: 'uni-periyar', code: 'BBA', name: 'BBA (Bachelor of Business Administration)', degree_level: 'UG', total_semesters: 6, department: 'Business Administration', is_verified: true, verification_status: 'verified' },
    { id: 'crs-pu-mcom', university_id: 'uni-periyar', code: 'M.Com', name: 'M.Com (Master of Commerce)', degree_level: 'PG', total_semesters: 4, department: 'Commerce', is_verified: true, verification_status: 'verified' },

    // Bharathiar University
    { id: 'crs-bu-bcom', university_id: 'uni-bharathiar', code: 'B.Com', name: 'B.Com', degree_level: 'UG', total_semesters: 6, department: 'Commerce', is_verified: true, verification_status: 'verified' },
    { id: 'crs-bu-bcom-ca', university_id: 'uni-bharathiar', code: 'B.Com CA', name: 'B.Com CA', degree_level: 'UG', total_semesters: 6, department: 'Commerce with CA', is_verified: true, verification_status: 'verified' },
    { id: 'crs-bu-bcom-af', university_id: 'uni-bharathiar', code: 'B.Com AF', name: 'B.Com Accounting and Finance', degree_level: 'UG', total_semesters: 6, department: 'Accounting & Finance', is_verified: true, verification_status: 'verified' },
    { id: 'crs-bu-bba', university_id: 'uni-bharathiar', code: 'BBA', name: 'BBA', degree_level: 'UG', total_semesters: 6, department: 'Management', is_verified: true, verification_status: 'verified' },
    { id: 'crs-bu-mcom', university_id: 'uni-bharathiar', code: 'M.Com', name: 'M.Com', degree_level: 'PG', total_semesters: 4, department: 'Commerce', is_verified: true, verification_status: 'verified' },
    { id: 'crs-bu-mba', university_id: 'uni-bharathiar', code: 'MBA', name: 'MBA', degree_level: 'PG', total_semesters: 4, department: 'Management', is_verified: true, verification_status: 'verified' },

    // University of Madras
    { id: 'crs-unom-bcom', university_id: 'uni-madras', code: 'B.Com', name: 'B.Com (General)', degree_level: 'UG', total_semesters: 6, department: 'Commerce', is_verified: true, verification_status: 'verified' },
    { id: 'crs-unom-bcom-af', university_id: 'uni-madras', code: 'B.Com AF', name: 'B.Com (Accounting and Finance)', degree_level: 'UG', total_semesters: 6, department: 'Accounting & Finance', is_verified: true, verification_status: 'verified' },
    { id: 'crs-unom-bcom-ca', university_id: 'uni-madras', code: 'B.Com CA', name: 'B.Com (Computer Applications)', degree_level: 'UG', total_semesters: 6, department: 'Commerce', is_verified: true, verification_status: 'verified' },
    { id: 'crs-unom-bba', university_id: 'uni-madras', code: 'BBA', name: 'BBA', degree_level: 'UG', total_semesters: 6, department: 'Business Administration', is_verified: true, verification_status: 'verified' },
    { id: 'crs-unom-mcom', university_id: 'uni-madras', code: 'M.Com', name: 'M.Com', degree_level: 'PG', total_semesters: 4, department: 'Commerce', is_verified: true, verification_status: 'verified' },

    // General / Autonomous / Other
    { id: 'crs-gen-bcom', university_id: 'uni-general', code: 'B.Com', name: 'B.Com / Autonomous Commerce', degree_level: 'UG', total_semesters: 6, department: 'Commerce', is_verified: true, verification_status: 'verified' },
    { id: 'crs-gen-bba', university_id: 'uni-general', code: 'BBA', name: 'BBA / Business Administration', degree_level: 'UG', total_semesters: 6, department: 'Management', is_verified: true, verification_status: 'verified' },
    { id: 'crs-gen-mcom', university_id: 'uni-general', code: 'M.Com', name: 'M.Com / PG Commerce', degree_level: 'PG', total_semesters: 4, department: 'Commerce', is_verified: true, verification_status: 'verified' },
    { id: 'crs-gen-mba', university_id: 'uni-general', code: 'MBA', name: 'MBA Finance & Accounting', degree_level: 'PG', total_semesters: 4, department: 'Management', is_verified: true, verification_status: 'verified' },
    { id: 'crs-gen-other', university_id: 'uni-general', code: 'Other', name: 'Other Accounting / Professional Track', degree_level: 'Other', total_semesters: 8, department: 'Accounting', is_verified: true, verification_status: 'verified' }
  ];

  const DEFAULT_SEMESTERS = DEFAULT_COURSES.flatMap((course) => {
    const out = [];
    for (let n = 1; n <= course.total_semesters; n += 1) {
      out.push({
        id: `${course.id}-sem-${n}`,
        course_id: course.id,
        semester_number: n,
        label: `Semester ${n}`,
        academic_year_label: `Year ${Math.ceil(n / 2)}`
      });
    }
    return out;
  });

  const DEFAULT_REGULATIONS = [
    { id: 'reg-au-2021', university_id: 'uni-anna', course_id: null, regulation_year: '2021', title: '2021 Regulation (R2021)', source_url: 'https://www.annauniv.edu', is_verified: true, verification_status: 'verified' },
    { id: 'reg-au-2025', university_id: 'uni-anna', course_id: null, regulation_year: '2025', title: '2025 Regulation (Other / New)', source_url: 'https://www.annauniv.edu', is_verified: false, verification_status: 'pending_review' },
    { id: 'reg-pu-2022', university_id: 'uni-periyar', course_id: null, regulation_year: '2022', title: '2022–2023 Regulation (TANSCHE CBCS)', source_url: 'https://www.periyaruniversity.ac.in', is_verified: false, verification_status: 'pending_review' },
    { id: 'reg-pu-2023', university_id: 'uni-periyar', course_id: null, regulation_year: '2023', title: '2023–2024 Regulation', source_url: 'https://www.periyaruniversity.ac.in', is_verified: false, verification_status: 'pending_review' },
    { id: 'reg-bu-2022', university_id: 'uni-bharathiar', course_id: null, regulation_year: '2022', title: '2022 Regulation', source_url: 'https://b-u.ac.in', is_verified: false, verification_status: 'pending_review' },
    { id: 'reg-bu-2024', university_id: 'uni-bharathiar', course_id: null, regulation_year: '2024', title: '2024 Regulation', source_url: 'https://b-u.ac.in', is_verified: false, verification_status: 'pending_review' },
    { id: 'reg-unom-2023', university_id: 'uni-madras', course_id: null, regulation_year: '2023', title: '2023 Regulation (CBCS)', source_url: 'https://www.unom.ac.in', is_verified: false, verification_status: 'pending_review' },
    { id: 'reg-unom-2024', university_id: 'uni-madras', course_id: null, regulation_year: '2024', title: '2024 Regulation', source_url: 'https://www.unom.ac.in', is_verified: false, verification_status: 'pending_review' },
    { id: 'reg-gen-2023', university_id: 'uni-general', course_id: null, regulation_year: '2023', title: '2023 Regulation', source_url: '', is_verified: false, verification_status: 'pending_review' },
    { id: 'reg-gen-2024', university_id: 'uni-general', course_id: null, regulation_year: '2024', title: '2024 Regulation', source_url: '', is_verified: false, verification_status: 'pending_review' },
    { id: 'reg-gen-2025', university_id: 'uni-general', course_id: null, regulation_year: '2025', title: '2025 Regulation', source_url: '', is_verified: false, verification_status: 'pending_review' }
  ];

  // Subject recommendations by course type & semester number (clearly marked as general curriculum guidance unless admin attaches official syllabus)
  function inferSubjectsForTrack(courseCode, semesterNumber) {
    const code = String(courseCode || '').toUpperCase();
    const sem = Number(semesterNumber || 1);

    if (code.includes('B.E.') || code.includes('B.SC.')) {
      return ['financial-accounting', 'cost-accounting', 'management-accounting'];
    }
    if (code.includes('M.COM') || code.includes('MBA')) {
      if (sem === 1) return ['financial-accounting', 'management-accounting', 'accounting-standards'];
      if (sem === 2) return ['corporate-accounting', 'cost-accounting', 'financial-management'];
      if (sem === 3) return ['advanced-accounting', 'taxation', 'gst', 'auditing'];
      return ['financial-management', 'taxation-gst', 'banking-finance', 'computerized-accounting'];
    }
    if (code.includes('CA') && sem >= 4) {
      return ['computerized-accounting', 'taxation', 'gst', 'management-accounting', 'auditing'];
    }
    if (sem === 1) return ['financial-accounting', 'partnership-accounting', 'banking-finance'];
    if (sem === 2) return ['financial-accounting', 'partnership-accounting', 'accounting-standards'];
    if (sem === 3) return ['corporate-accounting', 'cost-accounting', 'banking-finance'];
    if (sem === 4) return ['corporate-accounting', 'cost-accounting', 'computerized-accounting'];
    if (sem === 5) return ['management-accounting', 'taxation', 'auditing', 'advanced-accounting'];
    if (sem >= 6) return ['management-accounting', 'gst', 'taxation-gst', 'financial-management', 'auditing'];
    return ['financial-accounting'];
  }

  function mergeByIdOrKey(baseList, dbList, keyBuilder) {
    const map = new Map();
    for (const item of baseList || []) {
      map.set(keyBuilder(item), { ...item });
    }
    for (const row of dbList || []) {
      const key = keyBuilder(row);
      const prev = map.get(key) || {};
      map.set(key, { ...prev, ...row });
    }
    return Array.from(map.values());
  }

  function resolveCatalog(dbCatalog = {}) {
    const universities = mergeByIdOrKey(
      DEFAULT_UNIVERSITIES,
      dbCatalog.universities,
      (u) => String(u.slug || u.id || '').toLowerCase()
    );

    const uniBySlug = new Map(universities.map((u) => [String(u.slug || u.id).toLowerCase(), u]));
    const uniById = new Map(universities.map((u) => [String(u.id), u]));

    const courses = mergeByIdOrKey(
      DEFAULT_COURSES,
      (dbCatalog.courses || []).map((c) => {
        const matchedUni = uniById.get(String(c.university_id)) || uniBySlug.get(String(c.university_slug || '').toLowerCase());
        return { ...c, university_id: (matchedUni && matchedUni.id) || c.university_id };
      }),
      (c) => `${c.university_id}::${String(c.name || '').toLowerCase()}`
    );

    const semesters = mergeByIdOrKey(
      DEFAULT_SEMESTERS,
      dbCatalog.semesters,
      (s) => `${s.course_id}::${s.semester_number}`
    ).sort((a, b) => Number(a.semester_number || 0) - Number(b.semester_number || 0));

    const regulations = mergeByIdOrKey(
      DEFAULT_REGULATIONS,
      dbCatalog.regulations,
      (r) => `${r.university_id}::${r.course_id || 'all'}::${String(r.regulation_year || '').toLowerCase()}`
    );

    const curriculum = Array.isArray(dbCatalog.curriculum) ? dbCatalog.curriculum.slice() : [];
    return { universities, courses, semesters, regulations, curriculum };
  }

  function getCoursesForUniversity(universityId, dbCatalog = {}) {
    if (!universityId || universityId === 'all') return [];
    const { courses, universities } = resolveCatalog(dbCatalog);
    const targetUni = universities.find((u) => String(u.id) === String(universityId) || String(u.slug) === String(universityId));
    const targetIds = new Set([String(universityId), targetUni ? String(targetUni.id) : ''].filter(Boolean));
    return courses.filter((c) => targetIds.has(String(c.university_id)));
  }

  function getSemestersForCourse(courseId, dbCatalog = {}) {
    if (!courseId || courseId === 'all') return [];
    const { semesters } = resolveCatalog(dbCatalog);
    return semesters.filter((s) => String(s.course_id) === String(courseId));
  }

  function getRegulationsForUniversityCourse(universityId, courseId, dbCatalog = {}) {
    if (!universityId || universityId === 'all') return [];
    const { regulations } = resolveCatalog(dbCatalog);
    return regulations.filter((r) => {
      if (String(r.university_id) !== String(universityId)) return false;
      if (!r.course_id || !courseId || courseId === 'all') return true;
      return String(r.course_id) === String(courseId);
    });
  }

  function resolveSubjectIdsForSelection(selection, dbCatalog = {}) {
    const sel = selection || {};
    if (!sel.universityId || sel.universityId === 'all') return null;

    const { courses, semesters, curriculum } = resolveCatalog(dbCatalog);
    // 1. Prefer verified/admin-configured `university_curriculum` rows first
    const matchedRows = curriculum.filter((row) => {
      if (row.is_published === false) return false;
      if (String(row.university_id) !== String(sel.universityId)) return false;
      if (sel.courseId && sel.courseId !== 'all' && String(row.course_id) !== String(sel.courseId)) return false;
      if (sel.semesterId && sel.semesterId !== 'all' && String(row.semester_id) !== String(sel.semesterId)) return false;
      if (sel.regulationId && sel.regulationId !== 'all' && row.regulation_id && String(row.regulation_id) !== String(sel.regulationId)) return false;
      return true;
    });

    if (matchedRows.length > 0) {
      return {
        mode: 'admin_curriculum',
        rows: matchedRows,
        subjectIds: Array.from(new Set(matchedRows.map((r) => r.subject_id)))
      };
    }

    // 2. General Commerce curriculum guidance (clearly labeled non-official until admin configures codes)
    const course = courses.find((c) => String(c.id) === String(sel.courseId));
    const sem = semesters.find((s) => String(s.id) === String(sel.semesterId));
    if (!course) return null;

    if (!sem) {
      const union = new Set();
      for (let n = 1; n <= (course.total_semesters || 6); n += 1) {
        inferSubjectsForTrack(course.code || course.name, n).forEach((sid) => union.add(sid));
      }
      return {
        mode: 'general_track_guidance',
        rows: [],
        subjectIds: Array.from(union)
      };
    }

    return {
      mode: 'general_track_guidance',
      rows: [],
      subjectIds: inferSubjectsForTrack(course.code || course.name, sem.semester_number)
    };
  }

  function getSelection() {
    const defaults = { universityId: 'all', courseId: 'all', semesterId: 'all', regulationId: 'all' };
    try {
      const raw = globalScope.localStorage && globalScope.localStorage.getItem(SELECTION_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        universityId: parsed.universityId || 'all',
        courseId: parsed.courseId || 'all',
        semesterId: parsed.semesterId || 'all',
        regulationId: parsed.regulationId || 'all'
      };
    } catch (_) {
      return defaults;
    }
  }

  function saveSelection(next) {
    const safe = {
      universityId: (next && next.universityId) || 'all',
      courseId: (next && next.courseId) || 'all',
      semesterId: (next && next.semesterId) || 'all',
      regulationId: (next && next.regulationId) || 'all'
    };
    try {
      if (globalScope.localStorage) {
        globalScope.localStorage.setItem(SELECTION_KEY, JSON.stringify(safe));
      }
    } catch (_) {
      // Ignore storage errors
    }
    return safe;
  }

  const api = {
    DEFAULT_UNIVERSITIES,
    DEFAULT_COURSES,
    DEFAULT_SEMESTERS,
    DEFAULT_REGULATIONS,
    resolveCatalog,
    getCoursesForUniversity,
    getSemestersForCourse,
    getRegulationsForUniversityCourse,
    resolveSubjectIdsForSelection,
    getSelection,
    saveSelection
  };

  globalScope.AccountifyAcademicCatalog = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
