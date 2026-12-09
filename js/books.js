/**
 * Accountify AI — Open-Source Books & Legal PDF Library Controller
 * Connected directly to Supabase (`study_materials`, `user_bookmarks`, Supabase Storage, Realtime).
 */

import {
  fetchStudyMaterialsList,
  fetchSubjectsList,
  fetchUserBookmarks,
  toggleUserBookmark,
  getSignedStorageUrl,
  subscribeToRealtimeChanges
} from './content-service.js';

(function () {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  if (!ui) return;

  let allMaterials = [];
  let allSubjects = [];
  let bookmarkMap = {};
  let eventsBound = false;
  let realtimeCleanup = null;

  const filters = {
    query: '',
    subject: 'all',
    kind: 'all',
    language: 'all'
  };

  function getLang() {
    return i18n ? i18n.getLanguage() : 'en';
  }

  function showStatus(msg, type) {
    const banner = document.getElementById('booksStatusBanner');
    if (!banner) return;
    if (!msg) {
      banner.className = 'form-feedback';
      banner.textContent = '';
      return;
    }
    banner.textContent = msg;
    banner.className = `form-feedback visible ${type || 'info'}`;
  }

  function getSubjectName(subjectId) {
    const found = allSubjects.find((s) => s.id === subjectId);
    if (found) return getLang() === 'ta' && found.name_ta ? found.name_ta : found.name;
    return subjectId ? subjectId.replace(/-/g, ' ') : 'Accounting';
  }

  function populateSubjectFilter() {
    const sel = document.getElementById('bookSubjectFilter');
    if (!sel) return;

    const current = filters.subject || 'all';
    sel.innerHTML = `<option value="all">All Subjects</option>${allSubjects
      .map((s) => `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(s.name)}</option>`)
      .join('')}`;
    sel.value = current;
  }

  function getFilteredMaterials() {
    const q = filters.query.trim().toLowerCase();
    return allMaterials.filter((m) => {
      if (filters.subject !== 'all' && m.subject_id !== filters.subject) return false;
      if (filters.kind !== 'all' && (m.material_kind || 'book') !== filters.kind) return false;
      if (filters.language !== 'all' && (m.language || 'en') !== filters.language) return false;
      if (!q) return true;

      const blob = [
        m.title,
        m.title_ta,
        m.author,
        m.publisher_source,
        m.description_en,
        m.description_ta,
        m.license_type,
        getSubjectName(m.subject_id)
      ].join(' ').toLowerCase();
      return blob.includes(q);
    });
  }

  function formatKindLabel(kind) {
    if (kind === 'pdf') return 'Study PDF';
    if (kind === 'standard') return 'Accounting Standard';
    if (kind === 'exam_guide') return 'Exam Module';
    return 'Open Textbook';
  }

  function renderMaterials() {
    const grid = document.getElementById('booksGrid');
    const empty = document.getElementById('booksEmptyState');
    if (!grid) return;

    const lang = getLang();
    const list = getFilteredMaterials();

    if (list.length === 0) {
      grid.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');

    grid.innerHTML = list.map((item) => {
      const titlePrimary = lang === 'ta' && item.title_ta ? item.title_ta : (item.title || '');
      const desc = lang === 'ta' && item.description_ta ? item.description_ta : (item.description_en || '');
      const isSaved = Boolean(bookmarkMap[String(item.id)]);

      const hasDirectPdf = Boolean(item.pdf_url && /^https?:\/\//i.test(item.pdf_url)) && item.download_permitted !== false;
      const hasStoragePdf = Boolean(item.storage_path) && item.download_permitted !== false;
      const hasOnlineRead = Boolean(item.online_read_url && /^https?:\/\//i.test(item.online_read_url));
      const bucketHint = item.storage_bucket || 'books';

      return `
        <article class="card" style="display:flex; flex-direction:column; gap:10px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <span class="badge badge-blue">${ui.escapeHtml(getSubjectName(item.subject_id))}</span>
              <span class="badge badge-green">${ui.escapeHtml(formatKindLabel(item.material_kind))}</span>
              <span class="badge badge-amber">${ui.escapeHtml((item.language || 'en').toUpperCase())}</span>
              ${item.academic_year ? `<span class="badge">${ui.escapeHtml(item.academic_year)}</span>` : ''}
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-bookmark-book="${ui.escapeHtml(item.id)}" aria-label="Bookmark book">
              ${isSaved ? 'Saved ★' : 'Save ☆'}
            </button>
          </div>

          <div>
            <h2 style="font-size:16.5px; font-weight:750; line-height:1.35;">${ui.escapeHtml(titlePrimary)}</h2>
            <p class="text-dim" style="font-size:12.5px; margin-top:4px;">
              <strong>Author:</strong> ${ui.escapeHtml(item.author || 'Academic Faculty')} • <strong>Source:</strong> ${ui.escapeHtml(item.publisher_source || 'Open Access')}
            </p>
          </div>

          <p class="text-muted" style="font-size:13.5px; line-height:1.55; flex:1;">${ui.escapeHtml(desc)}</p>

          <div style="font-size:11.5px; color:var(--brand-accent); font-weight:600;">
            License: ${ui.escapeHtml(item.license_type || 'Educational Open Access')} • ${item.verification_status === 'unverified' ? 'Unverified Source' : 'Verified Educational Source'}
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:4px; padding-top:10px; border-top:1px solid var(--border-subtle);">
            ${hasOnlineRead ? `<a href="${ui.escapeHtml(item.online_read_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" style="flex:1;">Read Online ↗</a>` : ''}
            ${hasDirectPdf ? `<a href="${ui.escapeHtml(item.pdf_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Download / PDF Portal ↗</a>` : ''}
            ${hasStoragePdf ? `<button type="button" class="btn btn-secondary btn-sm" data-storage-pdf="${ui.escapeHtml(item.storage_path)}" data-storage-bucket="${ui.escapeHtml(bucketHint)}">Download Uploaded PDF ↓</button>` : ''}
            <a href="subjects.html?subject=${encodeURIComponent(item.subject_id || 'financial-accounting')}" class="btn btn-secondary btn-sm">Subject Syllabus</a>
          </div>
        </article>
      `;
    }).join('');
  }

  async function loadLibrary() {
    const [materialsRes, dbSubjects] = await Promise.all([
      fetchStudyMaterialsList(),
      fetchSubjectsList()
    ]);

    if (materialsRes && materialsRes.dbError) {
      showStatus(`Supabase study_materials notice: ${materialsRes.dbError}`, 'error');
    }

    const dbMaterials = (materialsRes && Array.isArray(materialsRes.items)) ? materialsRes.items : [];
    const localSubjects = (window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects))
      ? window.AccountifyLibraryData.subjects
      : ((window.AccountifyData && window.AccountifyData.subjects) || []);

    const subjMap = {};
    localSubjects.forEach((s) => { subjMap[s.id] = s; });
    if (Array.isArray(dbSubjects)) {
      dbSubjects.forEach((s) => {
        const slug = s.slug || s.id;
        if (slug && !subjMap[slug] && slug !== 'taxation-gst') {
          subjMap[slug] = { id: slug, name: s.name, name_ta: s.name_ta || s.name };
        }
      });
    }
    allSubjects = Object.values(subjMap);
    populateSubjectFilter();

    const localBooks = (window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.books))
      ? window.AccountifyLibraryData.books
      : ((window.AccountifyCurriculum && Array.isArray(window.AccountifyCurriculum.books)) ? window.AccountifyCurriculum.books : []);

    const seenIds = new Set();
    const seenTitles = new Set();
    const combined = [];

    dbMaterials.forEach((m) => {
      seenIds.add(String(m.id));
      seenTitles.add((m.title || '').toLowerCase());
      combined.push(m);
    });
    localBooks.forEach((b) => {
      const titleKey = (b.title || '').toLowerCase();
      if (!seenIds.has(String(b.id)) && !seenTitles.has(titleKey)) {
        combined.push(b);
      }
    });

    allMaterials = combined;

    const authCtx = window.AccountifyAuthContext;
    if (authCtx && authCtx.user) {
      const bookmarks = await fetchUserBookmarks(authCtx.user.id, 'material');
      bookmarkMap = {};
      (bookmarks || []).forEach((b) => { bookmarkMap[String(b.item_id)] = true; });
    } else if (!(materialsRes && materialsRes.dbError)) {
      showStatus('Guest Mode: Open-access books are available. Sign in with Supabase to bookmark materials and download uploaded PDFs.', 'info');
    }

    renderMaterials();

    if (!realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        'books-catalog',
        [{ table: 'study_materials' }],
        () => loadLibrary()
      );
    }
  }

  async function handleStorageDownload(path, bucketHint) {
    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) {
      showStatus('Sign in with Supabase on the Login page to download protected Storage PDFs.', 'error');
      return;
    }
    const res = await getSignedStorageUrl(path, bucketHint || 'books');
    if (!res || !res.url) {
      showStatus((res && res.error) || 'Unable to generate signed PDF download link.', 'error');
      return;
    }
    window.open(res.url, '_blank', 'noopener,noreferrer');
  }

  async function handleBookmark(itemId) {
    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) {
      showStatus('Please sign in with Supabase to save bookmarked study materials to your dashboard.', 'info');
      return;
    }
    const current = Boolean(bookmarkMap[String(itemId)]);
    const res = await toggleUserBookmark(authCtx.user.id, 'material', itemId, current);
    if (!res || !res.ok) {
      showStatus((res && res.error) || 'Could not update bookmark.', 'error');
      return;
    }
    bookmarkMap[String(itemId)] = res.bookmarked;
    showStatus(res.bookmarked ? 'Book saved to your Supabase bookmarks.' : 'Book removed from bookmarks.', 'success');
    renderMaterials();
  }

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;

    const searchEl = document.getElementById('bookSearchInput');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        filters.query = searchEl.value || '';
        renderMaterials();
      });
    }

    const bindSel = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        filters[key] = el.value || 'all';
        renderMaterials();
      });
    };

    bindSel('bookSubjectFilter', 'subject');
    bindSel('bookKindFilter', 'kind');
    bindSel('bookLangFilter', 'language');

    document.addEventListener('click', (e) => {
      const dlBtn = e.target.closest('[data-storage-pdf]');
      if (dlBtn) {
        handleStorageDownload(dlBtn.getAttribute('data-storage-pdf'), dlBtn.getAttribute('data-storage-bucket'));
        return;
      }

      const bmBtn = e.target.closest('[data-bookmark-book]');
      if (bmBtn) {
        handleBookmark(bmBtn.getAttribute('data-bookmark-book'));
      }
    });

    window.addEventListener('accountify:language-changed', renderMaterials);
    window.addEventListener('beforeunload', () => {
      if (realtimeCleanup) realtimeCleanup();
    });
  }

  function start(authContext) {
    if (authContext) window.AccountifyAuthContext = authContext;
    ui.initAppShell(
      'books',
      'Open-Source Books & Legal PDF Library',
      'Legally open-access textbooks, ICAI BoS public study modules, IFRS standards & study PDFs'
    );

    const params = new URLSearchParams(window.location.search);
    if (params.get('subject')) filters.subject = params.get('subject');

    bindEvents();
    loadLibrary();
  }

  if (window.AccountifyAuthContext) {
    start(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => start(e.detail), { once: true });
  }
})();
