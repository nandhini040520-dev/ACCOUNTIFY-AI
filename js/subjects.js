/**
 * Accountify AI — 13-Subject Bilingual Learning Library Controller
 * Connected directly to Supabase (`learning_subjects`, `chapters`, `student_progress`) + Realtime updates.
 */

import {
  fetchSubjectsList,
  fetchChaptersList,
  fetchStudentProgress,
  recordChapterProgress,
  subscribeToRealtimeChanges
} from './content-service.js';
import { mountCurriculumSelector } from './curriculum-selector.js';

(function () {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  if (!ui) return;

  let yearFilter = 'all';
  let levelFilter = 'all';
  let searchQuery = '';
  let allSubjects = [];
  let dbChaptersBySubject = {};
  let studiedChaptersMap = {};
  let curriculumFilter = { selection: { universityId: 'all' }, resolution: null };
  let activeSubject = null;
  let activeChapterKey = '';
  let lastFocusedEl = null;
  let realtimeCleanup = null;

  function showStatus(msg, type) {
    const banner = document.getElementById('subjectsStatusBanner');
    if (!banner) return;
    if (!msg) {
      banner.className = 'form-feedback';
      banner.textContent = '';
      return;
    }
    banner.textContent = msg;
    banner.className = `form-feedback visible ${type || 'info'}`;
  }

  function getLang() {
    return i18n ? i18n.getLanguage() : 'en';
  }

  function buildMergedSubjects(dbSubjects) {
    const richList = (window.AccountifyLibraryData && Array.isArray(window.AccountifyLibraryData.subjects))
      ? window.AccountifyLibraryData.subjects
      : ((window.AccountifyData && window.AccountifyData.subjects) || []);

    const richById = {};
    richList.forEach((item) => {
      if (item && item.id) richById[item.id] = item;
    });

    const merged = richList.map((item) => ({ ...item }));

    if (Array.isArray(dbSubjects)) {
      dbSubjects.forEach((row) => {
        const slug = row.slug || row.id;
        if (!slug) return;
        if (richById[slug]) {
          const existingIdx = merged.findIndex((s) => s.id === slug);
          if (existingIdx >= 0) {
            merged[existingIdx] = {
              ...merged[existingIdx],
              dbId: row.id,
              name: row.name || merged[existingIdx].name,
              name_ta: row.name_ta || merged[existingIdx].name_ta
            };
          }
        } else if (slug !== 'taxation-gst') {
          merged.push({
            id: slug,
            dbId: row.id,
            name: row.name || row.title || slug,
            name_ta: row.name_ta || row.name || slug,
            level: row.level || 'Intermediate',
            yearGroup: row.year_group || 'year-2',
            yearLabel: row.year_label || row.yearLabel || 'College',
            semester: row.semester || row.level_label || 'Core',
            icon: row.icon || row.icon_name || 'book-open',
            accent: row.accent || '',
            shortDesc: row.description_en || row.shortDesc || row.short_desc || '',
            shortDesc_ta: row.description_ta || row.shortDesc_ta || '',
            intro_en: row.description_en || row.shortDesc || '',
            intro_ta: row.description_ta || row.shortDesc_ta || '',
            keyFormulas: [],
            chapters: []
          });
        }
      });
    }

    return merged;
  }

  function getSubjectChapters(subj) {
    const baseChapters = Array.isArray(subj.chapters) ? subj.chapters.slice() : [];
    const extraDb = dbChaptersBySubject[subj.id] || dbChaptersBySubject[subj.dbId] || [];
    if (Array.isArray(extraDb) && extraDb.length) {
      const seenKeys = new Set(baseChapters.map((c) => c.key));
      const seenTitles = new Set(baseChapters.map((c) => String(c.title || '').toLowerCase()));
      extraDb.forEach((ch) => {
        const k = ch.chapter_key || ch.id;
        const titleLower = String(ch.title || ch.title_en || '').toLowerCase();
        if (!seenKeys.has(k) && !seenTitles.has(titleLower)) {
          baseChapters.push({
            key: k,
            unit: ch.unit_number ? `Unit ${ch.unit_number}` : (ch.unit_label || `Unit ${baseChapters.length + 1}`),
            title: ch.title_en || ch.title || 'Chapter',
            title_ta: ch.title_ta || ch.title_en || ch.title || '',
            topics: Array.isArray(ch.topics_json) ? ch.topics_json : (Array.isArray(ch.topics) ? ch.topics : []),
            explanation_en: ch.explanation_en || ch.intro_en || '',
            explanation_ta: ch.explanation_ta || ch.intro_ta || '',
            definitions: Array.isArray(ch.definitions_json) ? ch.definitions_json : [],
            concepts_en: ch.concepts_en || '',
            concepts_ta: ch.concepts_ta || '',
            formulas: Array.isArray(ch.formulas_json) ? ch.formulas_json : [],
            practicalExample_en: ch.practical_example_en || '',
            practicalExample_ta: ch.practical_example_ta || '',
            examQuestions: Array.isArray(ch.exam_questions_json) ? ch.exam_questions_json : [],
            practiceQuestions: Array.isArray(ch.practice_questions_json) ? ch.practice_questions_json : []
          });
        }
      });
    }
    return baseChapters;
  }

  function getFilteredSubjects() {
    const q = searchQuery.trim().toLowerCase();
    const activeSet = (curriculumFilter.resolution && Array.isArray(curriculumFilter.resolution.subjectIds))
      ? new Set(curriculumFilter.resolution.subjectIds)
      : null;

    return allSubjects.filter((subj) => {
      if (activeSet && !activeSet.has(subj.id)) return false;
      if (yearFilter !== 'all' && subj.yearGroup !== yearFilter) return false;
      if (levelFilter !== 'all' && (subj.level || 'Intermediate').toLowerCase() !== levelFilter.toLowerCase()) return false;
      if (!q) return true;
      const chapters = getSubjectChapters(subj);
      const chapterText = chapters.map((c) => [c.title, c.title_ta, (c.topics || []).join(' '), c.explanation_en].join(' ')).join(' ');
      const blob = [subj.name, subj.name_ta, subj.subjectCode || '', subj.shortDesc, subj.shortDesc_ta, subj.intro_en, subj.yearLabel, subj.level, chapterText]
        .join(' ')
        .toLowerCase();
      return blob.includes(q);
    });
  }

  function getLevelBadgeClass(level) {
    if (level === 'Beginner') return 'badge-green';
    if (level === 'Advanced') return 'badge-amber';
    return 'badge-blue';
  }

  function renderSubjects() {
    const grid = document.getElementById('subjectsGrid');
    const empty = document.getElementById('subjectsEmptyState');
    if (!grid) return;

    const lang = getLang();
    const filtered = getFilteredSubjects();

    const allPill = document.querySelector('[data-year-filter="all"]');
    if (allPill) {
      allPill.textContent = `${lang === 'ta' ? 'அனைத்துப் பாடங்கள்' : 'All Subjects'} (${allSubjects.length})`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');

    grid.innerHTML = filtered.map((subj) => {
      const chapters = getSubjectChapters(subj);
      const completedCount = chapters.filter((ch) => Boolean(studiedChaptersMap[ch.key])).length;
      const titlePrimary = lang === 'ta' && subj.name_ta ? subj.name_ta : subj.name;
      const desc = lang === 'ta' && subj.shortDesc_ta ? subj.shortDesc_ta : (subj.shortDesc || '');
      const previewTopics = chapters.slice(0, 3).map((ch) => {
        const cTitle = lang === 'ta' && ch.title_ta ? ch.title_ta : ch.title;
        return `<li style="display:flex; align-items:center; justify-content:space-between; gap:8px;"><span>${ui.escapeHtml(`${ch.unit}: ${cTitle}`)}</span>${studiedChaptersMap[ch.key] ? `<span class="badge badge-green" style="font-size:10px; padding:2px 6px;">${lang === 'ta' ? 'முடிந்தது' : 'Done'}</span>` : ''}</li>`;
      }).join('');

      return `
        <article class="subject-card" data-subject-card="${ui.escapeHtml(subj.id)}">
          <div class="subject-card-head">
            <div class="subject-icon ${ui.escapeHtml(subj.accent || '')}">${ui.getIcon(subj.icon || 'book-open')}</div>
            <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
              <span class="badge ${getLevelBadgeClass(subj.level || 'Intermediate')}">${ui.escapeHtml(subj.level || 'Core')}</span>
              <span class="subject-year-tag">${ui.escapeHtml(subj.semester || subj.yearLabel || '')}</span>
            </div>
          </div>
          <div>
            <h3 style="font-size:17px; font-weight:750;">${ui.escapeHtml(titlePrimary)}</h3>
            <p style="margin-top:8px;">${ui.escapeHtml(desc)}</p>
          </div>
          ${previewTopics ? `<ul class="chapter-preview-list">${previewTopics}</ul>` : ''}
          <div class="subject-meta">
            <span>${chapters.length} ${lang === 'ta' ? 'அத்தியாயங்கள்' : 'Chapters'} • ${completedCount} ${lang === 'ta' ? 'முடித்தவை' : 'studied'}</span>
            <button type="button" class="btn btn-primary btn-sm" data-explore-subject="${ui.escapeHtml(subj.id)}">
              <span>${lang === 'ta' ? 'பாடத்தைத் திற' : 'Open Chapter Library'}</span>
              ${ui.getIcon('arrow-right')}
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderSolvedTable(tableObj) {
    if (!tableObj || !Array.isArray(tableObj.headers) || !Array.isArray(tableObj.rows)) return '';
    return `
      <div class="ai-table-scroll" style="margin-top:10px;">
        <table class="ai-accounting-table">
          <thead><tr>${tableObj.headers.map((h) => `<th>${ui.escapeHtml(h)}</th>`).join('')}</tr></thead>
          <tbody>${tableObj.rows.map((row) => `<tr>${row.map((cell) => `<td>${ui.escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    `;
  }

  function renderActiveChapterDetail(subj, chapter) {
    const lang = getLang();
    const isTa = lang === 'ta';
    if (!chapter) {
      return `<div class="card" style="padding:16px;"><p class="text-muted">${ui.escapeHtml(isTa ? 'இந்தப் பாடத்திற்கான அத்தியாயங்களை Admin CMS மூலம் சேர்க்கலாம். உடனடி உதவிக்கு AI ஆசிரியர் அல்லது கணக்குத் தீர்வியைப் பயன்படுத்தவும்.' : 'Chapters for this subject can be added in Admin CMS. Ask the AI Tutor or open Problem Solver below for instant help.')}</p></div>`;
    }

    const isStudied = Boolean(studiedChaptersMap[chapter.key]);
    const chTitle = isTa && chapter.title_ta ? chapter.title_ta : chapter.title;
    const explanationPrimary = isTa && chapter.explanation_ta ? chapter.explanation_ta : chapter.explanation_en;
    const conceptsText = isTa && chapter.concepts_ta ? chapter.concepts_ta : (chapter.concepts_en || '');
    const practicalText = isTa && chapter.practicalExample_ta ? chapter.practicalExample_ta : (chapter.practicalExample_en || '');

    return `
      <div class="chapter-reader-panel" style="display:flex; flex-direction:column; gap:14px; margin-top:10px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap; background:var(--bg-muted-panel); border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:14px;">
          <div>
            <span class="badge badge-blue" style="margin-bottom:6px;">${ui.escapeHtml(chapter.unit || (isTa ? 'அலகு' : 'Unit'))}</span>
            <h3 style="font-size:16.5px; font-weight:750;">${ui.escapeHtml(chTitle)}</h3>
            ${chapter.topics && chapter.topics.length ? `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">${chapter.topics.map((t) => `<span class="badge badge-amber" style="font-size:11px;">${ui.escapeHtml(t)}</span>`).join('')}</div>` : ''}
          </div>
          <button type="button" id="markChapterStudiedBtn" class="btn btn-sm ${isStudied ? 'btn-secondary' : 'btn-primary'}">
            ${isStudied ? (isTa ? 'படித்து முடித்தது ✓' : 'Studied ✓') : (isTa ? 'படித்ததாகக் குறிக்கவும்' : 'Mark Chapter Studied')}
          </button>
        </div>

        <div class="drawer-section">
          <h4>${isTa ? 'அத்தியாய விளக்கம்' : 'Chapter Explanation'}</h4>
          <p style="font-size:14px; line-height:1.65;">${ui.escapeHtml(explanationPrimary || '')}</p>
        </div>

        ${chapter.definitions && chapter.definitions.length
          ? `<div class="drawer-section"><h4>${isTa ? 'முக்கிய வரையறைகள்' : 'Important Definitions'}</h4><ul class="drawer-list">${chapter.definitions.map((d) => `<li><strong>${ui.escapeHtml(d.term)}:</strong> ${ui.escapeHtml(d.def)}</li>`).join('')}</ul></div>`
          : ''}

        ${conceptsText ? `<div class="drawer-section"><h4>${isTa ? 'கணக்கியல் கோட்பாடுகள் & தரநிலைகள்' : 'Accounting Concepts & Standards'}</h4><p style="font-size:13.5px;">${ui.escapeHtml(conceptsText)}</p></div>` : ''}

        ${chapter.formulas && chapter.formulas.length
          ? `<div class="drawer-section"><h4>${isTa ? 'முக்கிய சூத்திரங்கள்' : 'Key Formulas'}</h4>${chapter.formulas.map((f) => `<div class="drawer-formula">${ui.escapeHtml(f)}</div>`).join('')}</div>`
          : ''}

        ${chapter.solvedProblem
          ? `<div class="drawer-section">
              <h4>${isTa ? 'தீர்க்கப்பட்ட கணக்கு & அட்டவணை' : 'Solved Problem & Structured Table'}</h4>
              <p style="font-size:13.5px; font-weight:600; color:var(--text-primary); margin-bottom:8px;">${ui.escapeHtml(chapter.solvedProblem.question || '')}</p>
              ${chapter.solvedProblem.steps && chapter.solvedProblem.steps.length ? `<ol style="padding-left:18px; font-size:13px; color:var(--text-secondary); display:flex; flex-direction:column; gap:4px;">${chapter.solvedProblem.steps.map((st) => `<li>${ui.escapeHtml(st)}</li>`).join('')}</ol>` : ''}
              ${renderSolvedTable(chapter.solvedProblem.table)}
            </div>`
          : ''}

        ${practicalText ? `<div class="drawer-section"><h4>${isTa ? 'நடைமுறை எடுத்துக்காட்டு' : 'Practical Real-World Example'}</h4><p style="font-size:13.5px;">${ui.escapeHtml(practicalText)}</p></div>` : ''}

        ${((chapter.examQuestions && chapter.examQuestions.length) || (chapter.practiceQuestions && chapter.practiceQuestions.length))
          ? `<div class="drawer-section">
              <h4>${isTa ? 'முக்கியத் தேர்வு & பயிற்சி வினாக்கள்' : 'Important Examination & Practice Questions'}</h4>
              <ul class="drawer-list">
                ${(chapter.examQuestions || []).map((q) => `<li><span class="badge badge-blue" style="margin-right:6px;">${isTa ? 'தேர்வு' : 'Exam'}</span>${ui.escapeHtml(q)}</li>`).join('')}
                ${(chapter.practiceQuestions || []).map((q) => `<li><span class="badge badge-green" style="margin-right:6px;">${isTa ? 'பயிற்சி' : 'Practice'}</span>${ui.escapeHtml(q)}</li>`).join('')}
              </ul>
            </div>`
          : ''}
      </div>
    `;
  }

  function renderDrawerContent() {
    if (!activeSubject) return;
    const subj = activeSubject;
    const lang = getLang();
    const chapters = getSubjectChapters(subj);
    if (!activeChapterKey || !chapters.some((c) => c.key === activeChapterKey)) {
      activeChapterKey = chapters[0] ? chapters[0].key : '';
    }
    const currentChapter = chapters.find((c) => c.key === activeChapterKey) || null;

    const badgeEl = document.getElementById('drawerSubjectBadge');
    const titleEl = document.getElementById('drawerSubjectTitle');
    const bodyEl = document.getElementById('drawerSubjectBody');
    const tutorEl = document.getElementById('drawerTutorLink');
    const practiceEl = document.getElementById('drawerPracticeLink');
    const videosEl = document.getElementById('drawerVideosLink');
    const booksEl = document.getElementById('drawerBooksLink');

    if (badgeEl) badgeEl.textContent = `${subj.level || 'Core'} • ${subj.semester || subj.yearLabel || ''}`;
    if (titleEl) titleEl.textContent = lang === 'ta' && subj.name_ta ? subj.name_ta : subj.name;

    const chapterPillsHtml = chapters.length
      ? `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
          ${chapters.map((ch) => {
            const active = ch.key === activeChapterKey;
            const done = Boolean(studiedChaptersMap[ch.key]);
            return `<button type="button" class="filter-pill ${active ? 'active' : ''}" data-select-chapter="${ui.escapeHtml(ch.key)}">${ui.escapeHtml(`${ch.unit}: ${lang === 'ta' && ch.title_ta ? ch.title_ta : ch.title}`)}${done ? ' ✓' : ''}</button>`;
          }).join('')}
        </div>`
      : '';

    const introText = lang === 'ta' && subj.intro_ta ? subj.intro_ta : (subj.intro_en || subj.shortDesc || '');
    const curriculumRow = (curriculumFilter.resolution && Array.isArray(curriculumFilter.resolution.rows))
      ? curriculumFilter.resolution.rows.find((r) => r.subject_id === subj.id)
      : null;
    const displayCode = (curriculumRow && curriculumRow.subject_code) || subj.subject_code || subj.subjectCode || '';
    const syllabusSourceUrl = (curriculumRow && curriculumRow.source_url) || subj.source_url || '';
    const verificationBadge = curriculumRow
      ? `<span class="badge ${curriculumRow.verification_status === 'verified' ? 'badge-green' : 'badge-amber'}">${ui.escapeHtml(curriculumRow.verification_status === 'verified' ? (lang === 'ta' ? 'சரிபார்க்கப்பட்ட பல்கலைக்கழகப் பாடத்திட்டம்' : 'Verified University Syllabus') : (lang === 'ta' ? 'பாடத்திட்டம் மதிப்பாய்வில் உள்ளது' : 'Syllabus Pending Review'))}</span>`
      : `<span class="badge badge-blue">${ui.escapeHtml(lang === 'ta' ? 'பொது பாடத்திட்டக் குறிப்பு' : 'General Curriculum Reference')}</span>`;

    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="drawer-section">
          <h4>${lang === 'ta' ? 'பாட அறிமுகம்' : 'Subject Introduction'}</h4>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
            ${displayCode ? `<span class="badge badge-indigo">${ui.escapeHtml(lang === 'ta' ? 'குறியீடு:' : 'Code:')} ${ui.escapeHtml(displayCode)}</span>` : ''}
            ${verificationBadge}
            ${syllabusSourceUrl ? `<a href="${ui.escapeHtml(syllabusSourceUrl)}" target="_blank" rel="noopener noreferrer" class="badge badge-blue">${ui.escapeHtml(lang === 'ta' ? 'அதிகாரப்பூர்வ பாடத்திட்ட இணைப்பு ↗' : 'Official Syllabus Source ↗')}</a>` : ''}
            <a href="exam-preparation.html?subject=${encodeURIComponent(subj.id)}" class="badge badge-amber">${ui.escapeHtml(lang === 'ta' ? 'மாதிரி & முந்தைய வினாத்தாள்கள் →' : 'Model & PYQ Papers →')}</a>
          </div>
          <p style="font-size:13.5px; line-height:1.6;">${ui.escapeHtml(introText)}</p>
          ${curriculumRow && curriculumRow.syllabus_summary_en ? `<p style="font-size:13px; margin-top:8px; color:var(--text-secondary);"><strong>${ui.escapeHtml(lang === 'ta' ? 'பல்கலைக்கழகப் பாடத்திட்டச் சுருக்கம்:' : 'University Syllabus Summary:')}</strong> ${ui.escapeHtml(lang === 'ta' && curriculumRow.syllabus_summary_ta ? curriculumRow.syllabus_summary_ta : curriculumRow.syllabus_summary_en)}</p>` : ''}
        </div>
        <div class="drawer-section">
          <h4>${lang === 'ta' ? 'பாடப் பிரிவுகள் & அத்தியாயங்கள்' : 'Unit-Wise Syllabus & Chapters'}</h4>
          ${chapterPillsHtml}
        </div>
        ${renderActiveChapterDetail(subj, currentChapter)}
      `;
    }

    const encodedPrompt = encodeURIComponent(subj.samplePrompt || `Explain key concepts in ${subj.name}`);
    if (tutorEl) tutorEl.href = `tutor.html?prompt=${encodedPrompt}`;
    if (practiceEl) practiceEl.href = `practice-panel.html?subject=${encodeURIComponent(subj.id)}${activeChapterKey ? `&chapter=${encodeURIComponent(activeChapterKey)}` : ''}`;
    if (videosEl) videosEl.href = `videos.html?subject=${encodeURIComponent(subj.id)}`;
    if (booksEl) booksEl.href = `books.html?subject=${encodeURIComponent(subj.id)}`;

    if (currentChapter) {
      handleChapterProgress(subj, currentChapter, 'started', 50, true);
    }
  }

  async function handleChapterProgress(subj, chapter, status, pct, silent) {
    if (!chapter) return;
    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) {
      if (!silent) {
        showStatus('Sign in with Supabase on Login page to save chapter study progress permanently.', 'info');
      }
      return;
    }

    if (silent && studiedChaptersMap[chapter.key]) return;
    const res = await recordChapterProgress(authCtx.user.id, {
      subjectId: subj.id,
      chapterKey: chapter.key,
      chapterTitle: chapter.title,
      status,
      progressPercent: status === 'completed' ? 100 : pct
    });

    if (!res || !res.ok) {
      if (!silent) showStatus((res && res.error) || 'Could not save chapter progress to Supabase.', 'error');
      return;
    }

    if (status === 'completed') {
      studiedChaptersMap[chapter.key] = 'completed';
    }
    if (!silent) {
      showStatus(`Saved "${chapter.title}" progress to Supabase.`, 'success');
      renderDrawerContent();
      renderSubjects();
    }
  }

  function openSubjectDrawer(subjectId) {
    const subj = allSubjects.find((s) => s.id === subjectId);
    if (!subj) return;

    activeSubject = subj;
    const chapters = getSubjectChapters(subj);
    activeChapterKey = chapters[0] ? chapters[0].key : '';
    renderDrawerContent();

    const backdrop = document.getElementById('subjectDrawerBackdrop');
    const drawer = document.getElementById('subjectDrawer');
    const closeBtn = document.getElementById('drawerCloseBtn');
    lastFocusedEl = document.activeElement;

    if (backdrop) {
      backdrop.classList.add('open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    if (drawer) {
      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
    }
    if (closeBtn) closeBtn.focus();
  }

  function closeSubjectDrawer() {
    const backdrop = document.getElementById('subjectDrawerBackdrop');
    const drawer = document.getElementById('subjectDrawer');
    if (backdrop) {
      backdrop.classList.remove('open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (drawer) {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
    }
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  async function initDataAndProgress() {
    const [dbSubjects, dbChapters] = await Promise.all([
      fetchSubjectsList(),
      fetchChaptersList()
    ]);

    dbChaptersBySubject = {};
    if (Array.isArray(dbChapters)) {
      dbChapters.forEach((ch) => {
        const key = ch.subject_id || '';
        if (!key) return;
        if (!dbChaptersBySubject[key]) dbChaptersBySubject[key] = [];
        dbChaptersBySubject[key].push(ch);
      });
    }

    allSubjects = buildMergedSubjects(dbSubjects);

    const authCtx = window.AccountifyAuthContext;
    if (authCtx && authCtx.user) {
      const rows = await fetchStudentProgress(authCtx.user.id);
      studiedChaptersMap = {};
      (rows || []).forEach((r) => {
        if (r.status === 'completed' || Number(r.progress_percent) >= 100) {
          studiedChaptersMap[r.chapter_key] = 'completed';
        }
      });
    } else {
      showStatus('Free Guest Mode — browse all 13 subjects. Sign in with Supabase to persist chapter completion.', 'info');
    }

    renderSubjects();

    const params = new URLSearchParams(window.location.search);
    const requestedSubject = params.get('subject');
    if (requestedSubject && !activeSubject) {
      const match = allSubjects.find((s) => s.id === requestedSubject);
      if (match) openSubjectDrawer(match.id);
    }

    if (!realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        'subjects-catalog',
        [{ table: 'learning_subjects' }, { table: 'chapters' }],
        () => initDataAndProgress()
      );
    }
  }

  function bindEvents() {
    const yearPills = document.querySelectorAll('[data-year-filter]');
    yearPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        yearPills.forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        yearFilter = pill.getAttribute('data-year-filter') || 'all';
        renderSubjects();
      });
    });

    const levelPills = document.querySelectorAll('[data-level-filter]');
    levelPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        levelPills.forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        levelFilter = pill.getAttribute('data-level-filter') || 'all';
        renderSubjects();
      });
    });

    const searchEl = document.getElementById('subjectSearchInput');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        searchQuery = searchEl.value || '';
        renderSubjects();
      });
    }

    const grid = document.getElementById('subjectsGrid');
    if (grid) {
      grid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-explore-subject]');
        if (btn) openSubjectDrawer(btn.getAttribute('data-explore-subject'));
      });
    }

    const drawerBody = document.getElementById('drawerSubjectBody');
    if (drawerBody) {
      drawerBody.addEventListener('click', (e) => {
        const chBtn = e.target.closest('[data-select-chapter]');
        if (chBtn && activeSubject) {
          activeChapterKey = chBtn.getAttribute('data-select-chapter') || '';
          renderDrawerContent();
          return;
        }
        const doneBtn = e.target.closest('#markChapterStudiedBtn');
        if (doneBtn && activeSubject) {
          const chapters = getSubjectChapters(activeSubject);
          const current = chapters.find((c) => c.key === activeChapterKey);
          handleChapterProgress(activeSubject, current, 'completed', 100, false);
        }
      });
    }

    const closeBtn = document.getElementById('drawerCloseBtn');
    const backdrop = document.getElementById('subjectDrawerBackdrop');
    if (closeBtn) closeBtn.addEventListener('click', closeSubjectDrawer);
    if (backdrop) backdrop.addEventListener('click', closeSubjectDrawer);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSubjectDrawer();
    });

    window.addEventListener('accountify:language-changed', () => {
      renderSubjects();
      if (activeSubject) renderDrawerContent();
    });

    window.addEventListener('beforeunload', () => {
      if (realtimeCleanup) realtimeCleanup();
    });
  }

  function start(authContext) {
    if (authContext) window.AccountifyAuthContext = authContext;
    ui.initAppShell(
      'subjects',
      'Accountancy Learning Library',
      '13 complete subjects — bilingual unit-wise lessons, definitions, solved tables & practice questions'
    );
    allSubjects = buildMergedSubjects([]);
    bindEvents();
    mountCurriculumSelector('subjectsCurriculumHost', {
      title: 'University • Course • Semester • Regulation Library Filter',
      compact: true,
      onChange: (next) => {
        curriculumFilter = next || { selection: { universityId: 'all' }, resolution: null };
        renderSubjects();
      }
    }).then((initial) => {
      if (initial && initial.selection && initial.selection.universityId !== 'all') {
        curriculumFilter = initial;
        renderSubjects();
      }
    });
    renderSubjects();
    initDataAndProgress();
  }

  if (window.AccountifyAuthContext) {
    start(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => start(e.detail), { once: true });
  }
})();
