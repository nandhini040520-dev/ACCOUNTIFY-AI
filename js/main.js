/**
 * Accountify AI — Core UI Utilities, Icon Registry, Navigation & Auth Validation
 * Modular vanilla JavaScript shared across all Phase 1 pages.
 */

window.AccountifyUI = (function () {
  /**
   * Clean Lucide-compatible 24x24 inline SVG icon paths.
   * Keeps rendering instant and free of external CDN failures.
   */
  const ICONS = {
    'layout-dashboard': '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    'book-open': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    'sparkles': '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    'scan': '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/>',
    'calculator': '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10.01"/><line x1="12" y1="10" x2="12" y2="10.01"/><line x1="16" y1="10" x2="16" y2="10.01"/><line x1="8" y1="14" x2="8" y2="14.01"/><line x1="12" y1="14" x2="12" y2="14.01"/><line x1="16" y1="14" x2="16" y2="14.01"/><line x1="8" y1="18" x2="16" y2="18"/>',
    'award': '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    'file-text': '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    'check-square': '<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    'pie-chart': '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    'settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    'building': '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
    'layers': '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    'bar-chart': '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
    'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'receipt': '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/>',
    'shield-check': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    'trending-up': '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    'menu': '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
    'x': '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    'bell': '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    'search': '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    'eye': '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/>',
    'arrow-right': '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    'send': '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    'plus': '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    'globe': '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    'info': '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    'check': '<polyline points="20 6 9 17 4 12"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    'user': '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    'sigma': '<path d="M18 7V4H6l6 8-6 8h12v-3"/>',
    'video': '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>',
    'crown': '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>',
    'lock': '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'bookmark': '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    'play': '<polygon points="5 3 19 12 5 21 5 3"/>',
    'shield': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    'trash': '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    'clock': '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    'copy': '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    'camera': '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    'alert-triangle': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    'refresh-cw': '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    'file-check': '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/>'
  };

  /**
   * Returns an inline SVG element markup for a named icon.
   */
  function getIcon(name, extraClass = '') {
    const paths = ICONS[name] || ICONS['info'];
    const cls = extraClass ? ` class="${extraClass}"` : '';
    return `<svg${cls} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  }

  /**
   * Escapes raw HTML strings before inserting user-provided text into DOM.
   */
  function escapeHtml(text) {
    const str = String(text ?? '');
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getInitials(name) {
    const parts = String(name || 'AS').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'AS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getStudentProfile() {
    if (window.AccountifyAuthContext && window.AccountifyAuthContext.profile) {
      const p = window.AccountifyAuthContext.profile;
      return {
        id: p.id,
        fullName: p.full_name || p.email || 'Student',
        email: p.email || '',
        college: p.college_name || 'Institution not set',
        degree: p.degree || 'Commerce Student',
        department: p.department || 'Commerce',
        academicYear: p.academic_year || 'Academic Year',
        currentSemester: p.current_semester || (p.academic_year === '1st Year' ? 'Semester II' : p.academic_year === '2nd Year' ? 'Semester IV' : 'Semester VI'),
        learnerCategory: p.learner_category || 'college',
        preferredLanguage: p.preferred_language || 'en',
        role: p.role || 'student',
        subscriptionTier: p.subscription_tier || 'free',
        subscriptionStatus: p.subscription_status || 'inactive',
        accountStatus: p.account_status || 'active',
        semester: p.current_semester || (p.academic_year === '1st Year' ? 'Semester II' : p.academic_year === '2nd Year' ? 'Semester IV' : 'Semester VI'),
        createdAt: p.created_at || null,
        updatedAt: p.updated_at || null,
        isAuthenticated: true
      };
    }

    if (window.AccountifyAuthContext && window.AccountifyAuthContext.isGuest) {
      return {
        fullName: 'Guest Learner',
        email: 'Free public access',
        college: 'Sign in to sync profile',
        degree: 'Free Learning Mode',
        academicYear: 'Guest',
        learnerCategory: 'college',
        preferredLanguage: 'en',
        role: 'guest',
        subscriptionTier: 'free',
        subscriptionStatus: 'inactive',
        semester: '',
        isAuthenticated: false,
        isGuest: true
      };
    }

    return {
      fullName: 'Loading student...',
      email: '',
      college: 'Accountify AI',
      degree: 'Verifying session',
      academicYear: '',
      learnerCategory: 'college',
      preferredLanguage: 'en',
      role: 'student',
      subscriptionTier: 'free',
      subscriptionStatus: 'inactive',
      semester: '',
      isAuthenticated: false,
      isGuest: false
    };
  }

  function saveStudentProfile(partialProfile) {
    return partialProfile;
  }

  function t(key, fallback) {
    if (window.AccountifyI18n) {
      return window.AccountifyI18n.t(key, fallback);
    }
    return fallback || key;
  }

  /**
   * Consistent student dashboard sidebar configuration covering all Phase 2 modules.
   */
  const SIDEBAR_ITEMS = [
    { key: 'overview', i18n: 'nav.overview', label: 'Overview', href: 'dashboard.html', icon: 'layout-dashboard' },
    { key: 'subjects', i18n: 'nav.subjects', label: 'My Subjects', href: 'subjects.html', icon: 'book-open' },
    { key: 'books', i18n: 'nav.books', label: 'Books & PDFs', href: 'books.html', icon: 'book-open' },
    { key: 'notes', i18n: 'nav.notes', label: 'Smart Notes', href: 'notes.html', icon: 'file-text' },
    { key: 'formulas', i18n: 'nav.formulas', label: 'Formula Library', href: 'formulas.html', icon: 'sigma' },
    { key: 'videos', i18n: 'nav.videos', label: 'Video Centre', href: 'videos.html', icon: 'video' },
    { key: 'practice-panel', i18n: 'nav.practice', label: 'AI Practice', href: 'practice-panel.html', icon: 'file-check' },
    { key: 'tests', i18n: 'nav.tests', label: 'Mock Tests', href: 'mock-tests.html', icon: 'check-square' },
    { key: 'lab', i18n: 'nav.lab', label: 'Accounting Lab', href: 'accounting-lab.html', icon: 'calculator' },
    { key: 'tutor', i18n: 'nav.tutor', label: 'AI Tutor', href: 'tutor.html', icon: 'sparkles' },
    { key: 'solver', i18n: 'nav.solver', label: 'Problem Solver', href: 'solver.html', icon: 'file-check' },
    { key: 'question-scanner', i18n: 'nav.scanner', label: 'Question Scanner', href: 'question-scanner.html', icon: 'scan' },
    { key: 'error-detective', i18n: 'nav.detective', label: 'Error Detective', href: 'error-detective.html', icon: 'shield-check' },
    { key: 'exam-preparation', i18n: 'nav.exams', label: 'Exam Preparation', href: 'exam-preparation.html', icon: 'award' },
    { key: 'exam-analytics', i18n: 'nav.exam_analytics', label: 'Exam Analytics', href: 'exam-analytics.html', icon: 'bar-chart' },
    { key: 'revision-planner', i18n: 'nav.revision_planner', label: 'Revision Planner', href: 'revision-planner.html', icon: 'clock' },
    { key: 'pricing', i18n: 'nav.pricing', label: 'Free & Premium', href: 'pricing.html', icon: 'crown' },
    { key: 'profile', i18n: 'nav.profile', label: 'My Profile', href: 'profile.html', icon: 'user' },
    { key: 'admin', i18n: 'nav.admin', label: 'Admin CMS', href: 'admin.html', icon: 'shield', adminOnly: true }
  ];

  let lastShellArgs = null;

  /**
   * Renders the shared sidebar and top header bar for authenticated portal pages.
   */
  function initAppShell(activeKey, pageTitle, pageSubtitle) {
    lastShellArgs = { activeKey, pageTitle, pageSubtitle };
    const sidebarEl = document.getElementById('appSidebar');
    const topbarEl = document.getElementById('appTopbar');
    const backdropEl = document.getElementById('sidebarBackdrop');
    const student = getStudentProfile();
    const initials = student.isAuthenticated ? getInitials(student.fullName) : 'ST';
    const activeLang = (window.AccountifyI18n && window.AccountifyI18n.getLanguage()) || 'en';
    const isAdmin = student.role === 'admin';
    const isPremium = isAdmin || (student.subscriptionTier === 'premium' && student.subscriptionStatus === 'active');

    if (sidebarEl) {
      const navLinksHtml = SIDEBAR_ITEMS
        .filter((item) => !item.adminOnly || isAdmin)
        .map((item) => {
          const isActive = item.key === activeKey;
          const badgeHtml = item.tag ? `<span class="sidebar-tag">${escapeHtml(item.tag)}</span>` : '';
          const displayLabel = item.i18n ? t(item.i18n, item.label) : item.label;
          return `
            <a href="${item.href}" class="sidebar-link ${isActive ? 'active' : ''}" ${isActive ? 'aria-current="page"' : ''}>
              <span class="sidebar-link-main">
                ${getIcon(item.icon)}
                <span>${escapeHtml(displayLabel)}</span>
              </span>
              ${badgeHtml}
            </a>
          `;
        })
        .join('');

      sidebarEl.innerHTML = `
        <div class="sidebar-header">
          <a href="index.html" class="brand-link" aria-label="Accountify AI Home">
            <img src="assets/images/logo-mark.svg" alt="" class="brand-logo" width="34" height="34">
            <span class="brand-text">
              <span class="brand-name">Accountify AI</span>
              <span class="brand-sub">${escapeHtml(t('brand.portal', 'Student Portal'))}</span>
            </span>
          </a>
          <button type="button" id="sidebarCloseBtn" class="btn-icon sidebar-close-btn" aria-label="Close navigation menu">
            ${getIcon('x')}
          </button>
        </div>

        <nav class="sidebar-scroll" aria-label="Student Dashboard Navigation">
          <div class="sidebar-section-label">Learning &amp; Practice</div>
          <div class="sidebar-nav">
            ${navLinksHtml}
          </div>
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-student-card">
            <a href="${student.isGuest ? 'login.html' : 'profile.html'}" style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;" title="${student.isGuest ? 'Sign in with Supabase' : 'View & Edit Student Profile'}">
              <div class="avatar-circle" aria-hidden="true">${escapeHtml(student.isGuest ? 'G' : initials)}</div>
              <div style="min-width: 0; flex: 1;">
                <div id="sidebarStudentName" style="font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  ${escapeHtml(student.fullName)}
                </div>
                <div id="sidebarStudentMeta" style="font-size: 11.5px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  ${escapeHtml(student.isGuest ? 'Guest Mode • Free Tools' : ([student.academicYear, isAdmin ? 'Admin' : isPremium ? 'Premium' : 'Free'].filter(Boolean).join(' • ') || 'Student Profile'))}
                </div>
              </div>
            </a>
            ${
              student.isGuest
                ? `<a href="login.html" class="btn-icon" title="Sign In" aria-label="Sign in" style="width:32px;height:32px;">${getIcon('user')}</a>`
                : `<button type="button" id="sidebarLogoutBtn" class="btn-icon" title="Sign Out" aria-label="Sign out of Accountify AI" style="width:32px;height:32px;">${getIcon('log-out')}</button>`
            }
          </div>
        </div>
      `;
    }

    if (topbarEl) {
      const notifications = (window.AccountifyData && window.AccountifyData.notifications) || [];
      const notifItemsHtml = notifications.map((n) => `
        <div style="padding: 10px 0; border-bottom: 1px solid var(--border-subtle);">
          <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:2px;">
            <strong style="font-size:12.5px;">${escapeHtml(n.title)}</strong>
            <span style="font-size:11px; color:var(--text-muted);">${escapeHtml(n.time)}</span>
          </div>
          <p style="font-size:12px; color:var(--text-secondary);">${escapeHtml(n.detail)}</p>
        </div>
      `).join('');

      topbarEl.innerHTML = `
        <div class="topbar-left">
          <button type="button" id="sidebarToggleBtn" class="btn-icon sidebar-toggle-btn" aria-label="Open navigation menu" aria-expanded="false">
            ${getIcon('menu')}
          </button>
          <div class="topbar-title-group">
            <h1>${escapeHtml(pageTitle)}</h1>
            <p>${escapeHtml(pageSubtitle)}</p>
          </div>
        </div>

        <div class="topbar-right">
          <div class="lang-selector" role="group" aria-label="Global Language Switcher">
            <button type="button" class="lang-btn ${activeLang === 'en' ? 'active' : ''}" data-global-lang="en" aria-pressed="${activeLang === 'en'}">EN</button>
            <button type="button" class="lang-btn ${activeLang === 'ta' ? 'active' : ''}" data-global-lang="ta" aria-pressed="${activeLang === 'ta'}">தமிழ்</button>
          </div>
          <a href="${student.isGuest ? 'login.html' : 'pricing.html'}" class="badge ${isPremium ? 'badge-amber' : 'badge-blue'} topbar-hide-mobile" title="${student.isGuest ? 'Sign in to unlock student portal' : 'View Free & Premium Plan'}">
            ${getIcon(student.isGuest ? 'user' : 'crown')}
            <span>${student.isGuest ? 'Guest (Free)' : isAdmin ? 'Admin' : isPremium ? t('label.premium', 'Premium') : t('label.free', 'Free')}</span>
          </a>
          ${
            student.isGuest
              ? `<a href="login.html" class="btn btn-sm btn-primary topbar-hide-mobile">${escapeHtml(t('nav.login', 'Login'))}</a>`
              : `<button type="button" id="topbarLogoutBtn" class="btn btn-sm btn-secondary topbar-hide-mobile">${getIcon('log-out')}<span>${escapeHtml(t('nav.logout', 'Logout'))}</span></button>`
          }
          <div class="popover-wrap">
            <button type="button" id="notifToggleBtn" class="btn-icon" aria-label="View notifications" aria-expanded="false">
              ${getIcon('bell')}
            </button>
            <div id="notifPopover" class="popover-panel" role="dialog" aria-label="Notifications">
              <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
                <strong style="font-size:13.5px;">Notifications</strong>
                <span class="badge">Portal</span>
              </div>
              <div>${notifItemsHtml}</div>
            </div>
          </div>
        </div>
      `;

      topbarEl.querySelectorAll('[data-global-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const lang = btn.getAttribute('data-global-lang') || 'en';
          if (window.AccountifyI18n) {
            window.AccountifyI18n.setLanguage(lang);
            refreshShellAuth(window.AccountifyAuthContext);
          }
        });
      });
    }

    if (window.AccountifyI18n) {
      window.AccountifyI18n.applyDomTranslations();
    }

    const sidebarLogoutBtn = document.getElementById('sidebarLogoutBtn');
    const topbarLogoutBtn = document.getElementById('topbarLogoutBtn');
    [sidebarLogoutBtn, topbarLogoutBtn].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (window.AccountifyAuthContext && typeof window.AccountifyAuthContext.signOut === 'function') {
          window.AccountifyAuthContext.signOut();
        } else {
          window.location.replace('login.html');
        }
      });
    });

    // Drawer open / close wiring
    const toggleBtn = document.getElementById('sidebarToggleBtn');
    const closeBtn = document.getElementById('sidebarCloseBtn');

    function setSidebarOpen(open) {
      if (!sidebarEl || !backdropEl) return;
      sidebarEl.classList.toggle('open', open);
      backdropEl.classList.toggle('open', open);
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(open));
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => setSidebarOpen(true));
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', () => setSidebarOpen(false));
    }
    if (backdropEl && !backdropEl.dataset.bound) {
      backdropEl.dataset.bound = '1';
      backdropEl.addEventListener('click', () => setSidebarOpen(false));
    }

    // Notifications popover
    const notifBtn = document.getElementById('notifToggleBtn');
    const notifPopover = document.getElementById('notifPopover');
    if (notifBtn && notifPopover) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextOpen = !notifPopover.classList.contains('open');
        notifPopover.classList.toggle('open', nextOpen);
        notifBtn.setAttribute('aria-expanded', String(nextOpen));
      });
    }

    if (!window.__accountifyGlobalListenersBound) {
      window.__accountifyGlobalListenersBound = true;
      document.addEventListener('click', (e) => {
        const pop = document.getElementById('notifPopover');
        const btn = document.getElementById('notifToggleBtn');
        if (pop && btn && !pop.contains(e.target) && !btn.contains(e.target)) {
          pop.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const sEl = document.getElementById('appSidebar');
          const bEl = document.getElementById('sidebarBackdrop');
          const tBtn = document.getElementById('sidebarToggleBtn');
          if (sEl && bEl) {
            sEl.classList.remove('open');
            bEl.classList.remove('open');
            if (tBtn) tBtn.setAttribute('aria-expanded', 'false');
          }
          const nPop = document.getElementById('notifPopover');
          const nBtn = document.getElementById('notifToggleBtn');
          if (nPop) {
            nPop.classList.remove('open');
            if (nBtn) nBtn.setAttribute('aria-expanded', 'false');
          }
        }
      });
    }
  }

  function refreshShellAuth(authContext) {
    if (authContext) {
      window.AccountifyAuthContext = authContext;
    }
    if (lastShellArgs) {
      initAppShell(lastShellArgs.activeKey, lastShellArgs.pageTitle, lastShellArgs.pageSubtitle);
    }
  }

  /**
   * Public Landing Navbar mobile drawer behavior.
   */
  function initPublicNavbar() {
    const publicLangButtons = document.querySelectorAll('[data-public-lang]');
    if (publicLangButtons.length && window.AccountifyI18n) {
      const syncPublicLangBtns = (activeLang) => {
        publicLangButtons.forEach((btn) => {
          const isMatch = btn.getAttribute('data-public-lang') === activeLang;
          btn.classList.toggle('active', isMatch);
          btn.setAttribute('aria-pressed', String(isMatch));
        });
      };
      syncPublicLangBtns(window.AccountifyI18n.getLanguage());
      window.AccountifyI18n.applyDomTranslations();

      publicLangButtons.forEach((btn) => {
        if (btn.dataset.langBound) return;
        btn.dataset.langBound = '1';
        btn.addEventListener('click', () => {
          const next = btn.getAttribute('data-public-lang') || 'en';
          try {
            sessionStorage.setItem('accountify_lang_manual_override', '1');
          } catch (_) {
            // Ignore
          }
          window.AccountifyI18n.setLanguage(next);
          syncPublicLangBtns(next);
        });
      });
    }

    const menuBtn = document.getElementById('publicMobileMenuBtn');
    const drawer = document.getElementById('publicMobileDrawer');
    if (!menuBtn || !drawer) return;

    function toggleDrawer(forceState) {
      const next = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('open');
      drawer.classList.toggle('open', next);
      menuBtn.setAttribute('aria-expanded', String(next));
      menuBtn.innerHTML = getIcon(next ? 'x' : 'menu');
    }

    menuBtn.addEventListener('click', () => toggleDrawer());
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => toggleDrawer(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        toggleDrawer(false);
      }
    });
  }

  /**
   * Initializes password visibility toggle buttons across all auth forms.
   */
  function initPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      if (btn.dataset.toggleBound) return;
      btn.dataset.toggleBound = '1';
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;

      btn.innerHTML = getIcon('eye');
      btn.addEventListener('click', () => {
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        btn.setAttribute('aria-pressed', String(!showing));
        btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
        btn.innerHTML = getIcon(showing ? 'eye' : 'eye-off');
      });
    });
  }

  /**
   * Kept as a lightweight alias for backward compatibility.
   */
  function initAuthPages() {
    initPasswordToggles();
  }

  /**
   * Populates coming-soon.html dynamically for each Phase 2 sidebar item.
   */
  function initComingSoonPage() {
    const container = document.getElementById('comingSoonContainer');
    if (!container || !window.AccountifyData) return;

    const params = new URLSearchParams(window.location.search);
    const pageKey = params.get('page') || 'question-scanner';
    const mod = window.AccountifyData.comingSoonModules[pageKey] || window.AccountifyData.comingSoonModules['question-scanner'];
    const activeKey = window.AccountifyData.comingSoonModules[pageKey] ? pageKey : 'question-scanner';

    initAppShell(activeKey, mod.title, 'Phase 2 Module Roadmap Preview');
    document.title = `${mod.title} — Accountify AI`;

    const roadmapHtml = mod.roadmap.map((item, idx) => `
      <div class="card">
        <div class="step-number" style="margin-bottom:10px;">0${idx + 1}</div>
        <h3 class="card-title">${escapeHtml(item.title)}</h3>
        <p class="card-desc">${escapeHtml(item.desc)}</p>
      </div>
    `).join('');

    container.innerHTML = `
      <div class="coming-soon-hero fade-in">
        <div style="display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:20px;">
          <div style="max-width:680px;">
            <span class="badge badge-amber" style="margin-bottom:14px;">
              ${getIcon(mod.icon)}
              <span>${escapeHtml(mod.badge)} • Coming Soon</span>
            </span>
            <h2 style="font-size:28px; font-weight:800; letter-spacing:-0.025em; margin-bottom:10px;">
              ${escapeHtml(mod.title)}
            </h2>
            <p style="font-size:16px; color:var(--text-primary); margin-bottom:10px;">
              ${escapeHtml(mod.subtitle)}
            </p>
            <p class="text-muted" style="font-size:14px; line-height:1.6;">
              ${escapeHtml(mod.description)}
            </p>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <a href="${mod.ctaHref}" class="btn btn-primary">
              <span>${escapeHtml(mod.ctaLabel)}</span>
              ${getIcon('arrow-right')}
            </a>
            <a href="dashboard.html" class="btn btn-secondary">Back to Overview</a>
          </div>
        </div>
      </div>

      <div style="margin-bottom:14px; display:flex; align-items:center; justify-content:space-between;">
        <h3 style="font-size:16px; font-weight:700;">Planned Capabilities for Phase 2</h3>
        <span class="badge">UI Preview Only</span>
      </div>
      <div class="roadmap-grid fade-in">
        ${roadmapHtml}
      </div>
    `;
  }

  const PAGE_BG_THEMES = {
    'index.html': 'cap-books',
    'subjects.html': 'cap-books',
    'books.html': 'cap-books',
    'register.html': 'bronze-workspace',
    'register': 'bronze-workspace',
    'dashboard.html': 'growth-laptop',
    'videos.html': 'growth-laptop',
    'pricing.html': 'growth-laptop',
    'tutor.html': 'ai-tutor',
    'coming-soon.html': 'ai-tutor',
    'mock-tests.html': 'mock-test',
    'exam-preparation.html': 'mock-test',
    'exam-analytics.html': 'result-trophy',
    'practice-panel.html': 'result-trophy',
    'revision-planner.html': 'revision-plan',
    'notes.html': 'revision-plan',
    'accounting-lab.html': 'calculator-charts',
    'formulas.html': 'calculator-charts',
    'solver.html': 'calculator-charts',
    'login.html': 'login-desk',
    'login': 'login-desk',
    'admin-login.html': 'login-desk',
    'admin-login': 'login-desk',
    'admin.html': 'commerce-globe',
    'profile.html': 'certificate',
    'forgot-password.html': 'certificate',
    'reset-password.html': 'certificate',
    'question-scanner.html': 'lightbulb-books',
    'error-detective.html': 'lightbulb-books'
  };

  function initPageBackdropTheme() {
    if (typeof document === 'undefined' || !document.body) return;
    const rawPath = (typeof window !== 'undefined' && window.location && window.location.pathname) || '';
    const pageName = (rawPath.split('/').pop() || 'index.html').toLowerCase() || 'index.html';
    const theme = PAGE_BG_THEMES[pageName] || 'cap-books';
    document.body.setAttribute('data-bg-theme', theme);
  }

  initPageBackdropTheme();

  return {
    getIcon,
    escapeHtml,
    getInitials,
    getStudentProfile,
    saveStudentProfile,
    initAppShell,
    refreshShellAuth,
    initPublicNavbar,
    initPasswordToggles,
    initAuthPages,
    initComingSoonPage
  };
})();
