/**
 * Accountify AI — Smart Notes Library Controller
 * Supports subject/chapter/unit/topic browsing, 2/5/10/16-mark filters,
 * search & sorting, Free vs Premium access gates, downloads & Supabase bookmarks.
 */

import {
  fetchSubjectsList,
  fetchNotesList,
  fetchUserBookmarks,
  toggleUserBookmark,
  getNotePdfDownloadUrl,
  subscribeToRealtimeChanges
} from './content-service.js';
import { hasPremiumAccess } from './subscription.js';

function initNotesLibrary() {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  if (!ui) return;

  const gridEl = document.getElementById('notesGrid');
  const emptyEl = document.getElementById('notesEmptyState');
  const statusBanner = document.getElementById('notesStatusBanner');
  const searchInput = document.getElementById('notesSearchInput');
  const audienceSelect = document.getElementById('notesAudienceFilter');
  const subjectSelect = document.getElementById('notesSubjectFilter');
  const typeSelect = document.getElementById('notesTypeFilter');
  const marksSelect = document.getElementById('notesMarksFilter');
  const sortSelect = document.getElementById('notesSortSelect');

  const drawerBackdrop = document.getElementById('noteDrawerBackdrop');
  const drawerEl = document.getElementById('noteDrawer');
  const drawerCloseBtn = document.getElementById('noteDrawerCloseBtn');
  const drawerBadges = document.getElementById('noteDrawerBadges');
  const drawerTitle = document.getElementById('noteDrawerTitle');
  const drawerBody = document.getElementById('noteDrawerBody');
  const drawerFooter = document.getElementById('noteDrawerFooter');

  let authContext = null;
  let allNotes = [];
  let subjectsMap = {};
  let bookmarkedIds = new Set();
  let realtimeCleanup = null;

  function showStatus(type, text) {
    if (!statusBanner) return;
    if (!text) {
      statusBanner.className = 'form-feedback';
      statusBanner.textContent = '';
      return;
    }
    statusBanner.className = `form-feedback visible ${type}`;
    statusBanner.textContent = text;
  }

  function formatTypeLabel(type) {
    const map = {
      pdf: 'PDF Notes',
      text: 'Text Notes',
      handwritten: 'Handwritten',
      important: 'Important Q&A',
      pyq: 'Previous Year Q'
    };
    return map[type] || 'Notes';
  }

  function formatAudience(aud) {
    if (aud === 'school') return 'School (11–12)';
    if (aud === 'professional') return 'Professional';
    if (aud === 'all') return 'All Levels';
    return 'College';
  }

  function getFilteredNotes() {
    const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const aud = audienceSelect ? audienceSelect.value : 'all';
    const subj = subjectSelect ? subjectSelect.value : 'all';
    const typ = typeSelect ? typeSelect.value : 'all';
    const mrk = marksSelect ? marksSelect.value : 'all';
    const sortBy = sortSelect ? sortSelect.value : 'newest';

    const list = allNotes.filter((n) => {
      const matchAud = aud === 'all' || n.audience === 'all' || n.audience === aud;
      const matchSubj = subj === 'all' || n.subject_id === subj;
      const matchType = typ === 'all' || n.note_type === typ;
      const matchMarks = mrk === 'all' || String(n.marks_weightage || '') === mrk;
      const hay = `${n.title} ${n.title_ta || ''} ${n.chapter_name || ''} ${n.unit_label || ''} ${n.topic || ''}`.toLowerCase();
      const matchQ = !q || hay.includes(q);
      return matchAud && matchSubj && matchType && matchMarks && matchQ;
    });

    if (sortBy === 'title') {
      list.sort((a, b) => String(a.title).localeCompare(String(b.title)));
    } else if (sortBy === 'marks_desc') {
      list.sort((a, b) => Number(b.marks_weightage || 0) - Number(a.marks_weightage || 0));
    } else if (sortBy === 'bookmarked') {
      list.sort((a, b) => Number(bookmarkedIds.has(String(b.id))) - Number(bookmarkedIds.has(String(a.id))));
    }
    return list;
  }

  function renderNotes() {
    if (!gridEl) return;
    const filtered = getFilteredNotes();
    const userHasPremium = hasPremiumAccess(authContext);

    if (filtered.length === 0) {
      gridEl.innerHTML = '';
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }
    if (emptyEl) emptyEl.classList.add('hidden');

    gridEl.innerHTML = filtered.map((note) => {
      const isSaved = bookmarkedIds.has(String(note.id));
      const locked = Boolean(note.is_premium) && !userHasPremium;
      const displayTitle = i18n ? i18n.pickText(note, 'title', 'title_ta') : note.title;
      const subjName = (subjectsMap[note.subject_id] && subjectsMap[note.subject_id].name) || note.subject_id;

      return `
        <article class="card card-interactive fade-in" style="display:flex; flex-direction:column; justify-content:space-between; gap:14px;">
          <div>
            <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; margin-bottom:10px;">
              <span class="badge badge-blue">${ui.escapeHtml(formatTypeLabel(note.note_type))}</span>
              <div style="display:flex; gap:6px; align-items:center;">
                ${note.marks_weightage ? `<span class="badge">${note.marks_weightage} Marks</span>` : ''}
                <span class="badge ${note.is_premium ? 'badge-amber' : 'badge-green'}">
                  ${note.is_premium ? 'Premium' : 'Free'}
                </span>
              </div>
            </div>
            <h2 class="card-title">${ui.escapeHtml(displayTitle)}</h2>
            <p style="font-size:12px; color:var(--accent-bright); margin-bottom:6px;">
              ${ui.escapeHtml(subjName)} • ${ui.escapeHtml(note.unit_label || '')} • ${ui.escapeHtml(formatAudience(note.audience))}
            </p>
            <p class="card-desc">
              ${ui.escapeHtml(note.chapter_name || note.topic || '')}
            </p>
          </div>

          <div style="display:flex; gap:8px; align-items:center;">
            <button type="button" class="btn ${locked ? 'btn-secondary' : 'btn-primary'} btn-sm" style="flex:1;" data-open-note="${ui.escapeHtml(note.id)}">
              ${locked ? ui.getIcon('lock') : ui.getIcon('book-open')}
              <span>${locked ? 'Locked (Premium)' : 'Read Note'}</span>
            </button>
            <button type="button" class="btn-icon" data-bookmark-note="${ui.escapeHtml(note.id)}" title="${isSaved ? 'Remove bookmark' : 'Bookmark note'}" aria-label="Toggle bookmark" style="color:${isSaved ? 'var(--accent-bright)' : ''}; border-color:${isSaved ? 'var(--border-accent)' : ''};">
              ${ui.getIcon('bookmark')}
            </button>
          </div>
        </article>
      `;
    }).join('');

    gridEl.querySelectorAll('[data-open-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-note');
        const note = allNotes.find((n) => String(n.id) === String(id));
        if (note) openNoteDrawer(note);
      });
    });

    gridEl.querySelectorAll('[data-bookmark-note]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!authContext || !authContext.user) {
          showStatus('info', 'Guest Mode: Sign in with Supabase on the Login page to save bookmarks to your student account.');
          return;
        }
        const id = btn.getAttribute('data-bookmark-note');
        const currentlySaved = bookmarkedIds.has(String(id));
        btn.disabled = true;
        const res = await toggleUserBookmark(authContext.user.id, 'note', id, currentlySaved);
        btn.disabled = false;
        if (!res.ok) {
          showStatus('error', res.error || 'Could not update bookmark.');
          return;
        }
        if (res.bookmarked) bookmarkedIds.add(String(id));
        else bookmarkedIds.delete(String(id));
        showStatus('success', res.bookmarked ? 'Note saved to your bookmarks.' : 'Note removed from bookmarks.');
        renderNotes();
      });
    });
  }

  async function downloadNoteContent(note) {
    if (note.pdf_path) {
      const { url, error } = await getNotePdfDownloadUrl(note.pdf_path);
      if (error || !url) {
        showStatus('error', error || 'Could not retrieve signed PDF download URL.');
        return;
      }
      window.open(url, '_blank', 'noopener');
      return;
    }

    if (note.pdf_url) {
      window.open(note.pdf_url, '_blank', 'noopener');
      return;
    }

    // Export clean bilingual study note text document for offline study
    const textContent = [
      `ACCOUNTIFY AI — SMART STUDY NOTE`,
      `Title: ${note.title}`,
      note.title_ta ? `Tamil Title: ${note.title_ta}` : '',
      `Chapter: ${note.chapter_name || ''} | ${note.unit_label || ''}`,
      note.marks_weightage ? `Exam Weightage: ${note.marks_weightage} Marks` : '',
      `------------------------------------------------------------`,
      `ENGLISH EXPLANATION:\n${note.content_en || ''}`,
      `------------------------------------------------------------`,
      `TAMIL EXPLANATION:\n${note.content_ta || ''}`
    ].filter(Boolean).join('\n\n');

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(note.title || 'accountify-note').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function openNoteDrawer(note) {
    if (!drawerEl || !drawerBackdrop) return;
    const locked = Boolean(note.is_premium) && !hasPremiumAccess(authContext);
    const subjName = (subjectsMap[note.subject_id] && subjectsMap[note.subject_id].name) || note.subject_id;

    drawerBadges.textContent = `${subjName} • ${formatTypeLabel(note.note_type)}${note.marks_weightage ? ` • ${note.marks_weightage} Marks` : ''}`;
    drawerTitle.textContent = i18n ? i18n.pickText(note, 'title', 'title_ta') : note.title;

    if (locked) {
      drawerBody.innerHTML = `
        <div class="premium-lock-box">
          <div style="display:flex; align-items:center; gap:8px; color:var(--warning); font-weight:700;">
            ${ui.getIcon('crown')}
            <span>Premium Study Material</span>
          </div>
          <p class="card-desc">
            This ${note.marks_weightage ? `${note.marks_weightage}-mark ` : ''}resource is part of the Premium tier. Upgrade through verified checkout to unlock full notes and PDF downloads.
          </p>
          <a href="pricing.html" class="btn btn-primary btn-sm" style="width:fit-content;">View Free &amp; Premium Plans</a>
        </div>
      `;
      drawerFooter.innerHTML = `<a href="pricing.html" class="btn btn-primary" style="flex:1;">Upgrade to Premium</a>`;
    } else {
      drawerBody.innerHTML = `
        <div>
          <span class="badge">${ui.escapeHtml(note.chapter_name || 'Chapter Notes')}</span>
          <span class="badge">${ui.escapeHtml(note.topic || '')}</span>
        </div>

        <div class="card" style="padding:16px;">
          <h3 style="font-size:13px; text-transform:uppercase; color:var(--accent-bright); margin-bottom:8px;">English Explanation</h3>
          <pre style="white-space:pre-wrap; font-family:var(--font-sans); font-size:13.5px; margin:0; line-height:1.65;">${ui.escapeHtml(note.content_en || 'No English text provided.')}</pre>
        </div>

        <div class="card" style="padding:16px; border-color:var(--border-subtle);">
          <h3 style="font-size:13px; text-transform:uppercase; color:var(--text-accent-ta); margin-bottom:8px;">தமிழ் விளக்கம் (Tamil Explanation)</h3>
          <pre style="white-space:pre-wrap; font-family:var(--font-sans); font-size:13.5px; margin:0; line-height:1.7;">${ui.escapeHtml(note.content_ta || 'தமிழ் விளக்கம் விரைவில் சேர்க்கப்படும்.')}</pre>
        </div>
      `;

      drawerFooter.innerHTML = `
        <button type="button" id="drawerDownloadNoteBtn" class="btn btn-primary" style="flex:1;">
          ${ui.getIcon('download')}
          <span>${note.pdf_path || note.pdf_url ? 'Download PDF' : 'Download Study Note (.txt)'}</span>
        </button>
      `;

      const dlBtn = document.getElementById('drawerDownloadNoteBtn');
      if (dlBtn) {
        dlBtn.addEventListener('click', () => downloadNoteContent(note));
      }
    }

    drawerBackdrop.classList.add('open');
    drawerEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
    if (drawerCloseBtn) drawerCloseBtn.focus();
  }

  function closeNoteDrawer() {
    if (!drawerEl || !drawerBackdrop) return;
    drawerBackdrop.classList.remove('open');
    drawerEl.classList.remove('open');
    drawerEl.setAttribute('aria-hidden', 'true');
  }

  async function boot(ctx) {
    authContext = ctx;
    const titleText = i18n ? i18n.t('page.notes.title', 'Smart Notes Library') : 'Smart Notes Library';
    const subText = i18n ? i18n.t('page.notes.sub', 'Subject, chapter & unit notes') : 'Subject, chapter & unit notes';
    ui.initAppShell('notes', titleText, subText);

    const [subjects, notesRes, bookmarks] = await Promise.all([
      fetchSubjectsList(),
      fetchNotesList(),
      ctx.user ? fetchUserBookmarks(ctx.user.id, 'note') : Promise.resolve([])
    ]);
    if (notesRes && notesRes.dbError) {
      showStatus('error', `Supabase notes query issue: ${notesRes.dbError}`);
    } else if (!ctx.user) {
      showStatus('info', 'Free Guest Mode active — read and download Free study notes. Sign in with Supabase to save bookmarks and unlock Premium materials.');
    }

    if (!realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        'notes-catalog',
        [{ table: 'notes' }],
        async () => {
          const latest = await fetchNotesList();
          if (latest && Array.isArray(latest.items)) {
            allNotes = latest.items;
            renderNotes();
          }
        }
      );
    }

    allNotes = notesRes.items || [];
    subjectsMap = {};
    subjects.forEach((s) => {
      subjectsMap[s.id] = s;
    });

    if (subjectSelect && subjectSelect.options.length <= 1) {
      subjects.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.name;
        subjectSelect.appendChild(opt);
      });
    }

    bookmarkedIds = new Set(bookmarks.map((b) => String(b.item_id)));

    if (ctx.profile && ctx.profile.learner_category && audienceSelect) {
      // Pre-select matching audience only if user hasn't changed it yet
      if (!audienceSelect.dataset.userTouched) {
        audienceSelect.value = 'all';
      }
    }

    renderNotes();
  }

  [searchInput, audienceSelect, subjectSelect, typeSelect, marksSelect, sortSelect].forEach((el) => {
    if (!el) return;
    const evt = el.tagName === 'INPUT' ? 'input' : 'change';
    el.addEventListener(evt, () => {
      if (el === audienceSelect) el.dataset.userTouched = '1';
      renderNotes();
    });
  });

  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeNoteDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeNoteDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNoteDrawer();
  });

  window.addEventListener('accountify:language-changed', () => {
    if (authContext) renderNotes();
  });

  window.addEventListener('beforeunload', () => {
    if (realtimeCleanup) realtimeCleanup();
  });

  if (window.AccountifyAuthContext) {
    boot(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => boot(e.detail), { once: true });
  }
}

initNotesLibrary();
