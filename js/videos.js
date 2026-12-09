/**
 * Accountify AI — Tamil & English YouTube Accounting Video Learning Centre
 * Connected to Supabase (`videos`, `learning_subjects`, `video_progress`, `user_bookmarks`) + Realtime updates.
 */

import {
  fetchVideosList,
  fetchSubjectsList,
  fetchUserBookmarks,
  toggleUserBookmark,
  fetchVideoProgress,
  setVideoCompleted,
  subscribeToRealtimeChanges
} from './content-service.js';
import { hasPremiumAccess } from './subscription.js';

(function () {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  if (!ui) return;

  let allVideos = [];
  let allSubjects = [];
  let activeVideoId = '';
  let completedVideoIds = new Set();
  let bookmarkMap = {};
  let eventsBound = false;
  let realtimeCleanup = null;

  const filters = {
    query: '',
    language: 'all',
    subject: 'all',
    unit: 'all',
    level: 'all',
    category: 'all',
    audience: 'all'
  };

  function getLang() {
    return i18n ? i18n.getLanguage() : 'en';
  }

  function extractYoutubeId(urlOrId) {
    if (!urlOrId) return '';
    const trimmed = String(urlOrId).trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : '';
  }

  function buildThumbnailUrl(video) {
    if (video.thumbnail_url) return video.thumbnail_url;
    const ytId = extractYoutubeId(video.youtube_video_id || video.youtube_url);
    return ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '';
  }

  function buildOriginalYoutubeUrl(video) {
    if (video.youtube_url && /^https?:\/\//i.test(video.youtube_url)) return video.youtube_url;
    const ytId = extractYoutubeId(video.youtube_video_id);
    return ytId ? `https://www.youtube.com/watch?v=${ytId}` : 'https://www.youtube.com';
  }

  function getSubjectName(subjectId) {
    const found = allSubjects.find((s) => s.id === subjectId);
    if (found) return getLang() === 'ta' && found.name_ta ? found.name_ta : found.name;
    return subjectId ? subjectId.replace(/-/g, ' ') : 'Accounting';
  }

  function showStatus(msg, type) {
    const banner = document.getElementById('videosStatusBanner');
    if (!banner) return;
    if (!msg) {
      banner.className = 'form-feedback';
      banner.textContent = '';
      return;
    }
    banner.textContent = msg;
    banner.className = `form-feedback visible ${type || 'info'}`;
  }

  function populateSubjectFilter() {
    const sel = document.getElementById('videoSubjectFilter');
    if (sel) {
      const currentVal = filters.subject || sel.value || 'all';
      sel.innerHTML = `<option value="all">All Subjects</option>${allSubjects
        .map((subj) => `<option value="${ui.escapeHtml(subj.id)}">${ui.escapeHtml(subj.name)}</option>`)
        .join('')}`;
      sel.value = currentVal;
    }

    const unitSel = document.getElementById('videoUnitFilter');
    if (unitSel) {
      const currentUnit = filters.unit || 'all';
      const units = Array.from(new Set((allVideos || []).map((v) => v.unit_label || v.chapter_name).filter(Boolean))).sort();
      unitSel.innerHTML = `<option value="all">All Units / Chapters</option>${units
        .map((u) => `<option value="${ui.escapeHtml(u)}">${ui.escapeHtml(u)}</option>`)
        .join('')}`;
      unitSel.value = currentUnit;
    }
  }

  function getFilteredVideos() {
    const q = filters.query.trim().toLowerCase();
    return allVideos.filter((v) => {
      if (filters.language !== 'all' && (v.language || 'en') !== filters.language) return false;
      if (filters.subject !== 'all' && v.subject_id !== filters.subject) return false;
      if (filters.unit !== 'all' && (v.unit_label || v.chapter_name || '') !== filters.unit) return false;
      if (filters.level !== 'all' && (v.level || 'Beginner').toLowerCase() !== filters.level.toLowerCase()) return false;
      if (filters.category !== 'all' && (v.video_category || 'Concept').toLowerCase() !== filters.category.toLowerCase()) return false;
      if (filters.audience !== 'all' && (v.audience || 'all') !== 'all' && v.audience !== filters.audience) return false;
      if (!q) return true;

      const blob = [
        v.title_en || v.title,
        v.title_ta,
        v.description_en || v.description,
        v.description_ta,
        v.channel_name,
        v.level,
        v.video_category,
        getSubjectName(v.subject_id)
      ].join(' ').toLowerCase();
      return blob.includes(q);
    });
  }

  function renderActivePlayer() {
    const playerWrap = document.getElementById('videoPlayerContainer');
    const detailsWrap = document.getElementById('activeVideoDetails');
    if (!playerWrap || !detailsWrap) return;

    const lang = getLang();
    const current = allVideos.find((v) => String(v.id) === String(activeVideoId)) || getFilteredVideos()[0] || allVideos[0];
    if (!current) {
      playerWrap.innerHTML = '<div class="video-fallback-box"><p class="text-secondary" style="font-size:14px;">Select a video lesson to start watching.</p></div>';
      detailsWrap.innerHTML = '';
      return;
    }
    activeVideoId = current.id;

    const ytId = extractYoutubeId(current.youtube_video_id || current.youtube_url);
    const authCtx = window.AccountifyAuthContext;
    const isLocked = Boolean(current.is_premium) && !hasPremiumAccess(authCtx);

    if (isLocked) {
      playerWrap.innerHTML = `
        <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:300px; text-align:center; padding:24px; background:var(--bg-muted-panel); border:1px solid var(--border-subtle); border-radius:var(--radius-md);">
          <span class="badge badge-amber" style="margin-bottom:10px;">Premium Lesson</span>
          <h3 style="font-size:18px; margin-bottom:6px;">Upgrade to unlock this lesson</h3>
          <p class="text-muted" style="font-size:13.5px; max-width:380px; margin-bottom:14px;">All core Tamil and English YouTube accounting lessons are free.</p>
          <a href="pricing.html" class="btn btn-primary btn-sm">View Plans</a>
        </div>
      `;
    } else if (ytId) {
      playerWrap.innerHTML = `
        <iframe
          src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?rel=0"
          title="${ui.escapeHtml(current.title_en || current.title || 'Accounting Video Lesson')}"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen>
        </iframe>
      `;
    } else {
      playerWrap.innerHTML = '<div class="video-fallback-box"><p class="text-secondary" style="font-size:14px;">Unable to load embed preview. Use the Open on YouTube link below.</p></div>';
    }

    const title = lang === 'ta' && current.title_ta ? current.title_ta : (current.title_en || current.title || '');
    const desc = lang === 'ta' && current.description_ta ? current.description_ta : (current.description_en || current.description || '');
    const isCompleted = completedVideoIds.has(String(current.id));
    const isBookmarked = Boolean(bookmarkMap[String(current.id)]);
    const watchUrl = buildOriginalYoutubeUrl(current);

    detailsWrap.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
        <div style="flex:1; min-width:220px;">
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
            <span class="badge badge-blue">${ui.escapeHtml(getSubjectName(current.subject_id))}</span>
            <span class="badge ${current.language === 'ta' ? 'badge-amber' : 'badge-green'}">${current.language === 'ta' ? 'தமிழ் (Tamil)' : 'English'}</span>
            <span class="badge badge-blue">${ui.escapeHtml(current.level || 'Beginner')}</span>
            ${(current.unit_label || current.chapter_name) ? `<span class="badge">${ui.escapeHtml(current.unit_label || current.chapter_name)}</span>` : ''}
            ${ytId ? '<span class="badge badge-green">Verified YouTube ID</span>' : ''}
            ${current.video_category ? `<span class="badge badge-green">${ui.escapeHtml(current.video_category)}</span>` : ''}
          </div>
          <h1 style="font-size:20px; font-weight:750;">${ui.escapeHtml(title)}</h1>
          ${current.channel_name ? `<p class="text-dim" style="font-size:12.5px; margin-top:4px;">Channel: <strong>${ui.escapeHtml(current.channel_name)}</strong> • ${ui.escapeHtml(current.duration_label || 'Lesson')}</p>` : ''}
          <p class="text-muted" style="font-size:13.5px; margin-top:8px; line-height:1.6;">${ui.escapeHtml(desc)}</p>
        </div>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:14px;">
        <button type="button" id="toggleWatchedBtn" class="btn btn-sm ${isCompleted ? 'btn-secondary' : 'btn-primary'}">
          ${isCompleted ? 'Watched ✓ (Click to Unmark)' : 'Mark Video Watched'}
        </button>
        <button type="button" id="toggleVideoBookmarkBtn" class="btn btn-sm btn-secondary">
          ${isBookmarked ? 'Saved Bookmark ★' : 'Bookmark Video ☆'}
        </button>
        <a href="${ui.escapeHtml(watchUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-secondary">Open on YouTube ↗</a>
        ${current.playlist_url ? `<a href="${ui.escapeHtml(current.playlist_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-secondary">Full Playlist ↗</a>` : ''}
        <a href="practice-panel.html?subject=${encodeURIComponent(current.subject_id || 'financial-accounting')}" class="btn btn-sm btn-secondary">Practice Topic with AI</a>
      </div>
    `;

    const watchedBtn = document.getElementById('toggleWatchedBtn');
    if (watchedBtn) watchedBtn.addEventListener('click', () => handleToggleWatched(current.id));
    const bmBtn = document.getElementById('toggleVideoBookmarkBtn');
    if (bmBtn) bmBtn.addEventListener('click', () => handleToggleBookmark(current.id));
  }

  function renderPlaylist(filtered) {
    const listEl = document.getElementById('videoPlaylistContainer');
    const countEl = document.getElementById('playlistCountText');
    if (!listEl) return;

    const lang = getLang();
    if (countEl) countEl.textContent = `${filtered.length} verified videos available`;

    listEl.innerHTML = filtered.map((v, idx) => {
      const isActive = String(v.id) === String(activeVideoId);
      const isDone = completedVideoIds.has(String(v.id));
      const title = lang === 'ta' && v.title_ta ? v.title_ta : (v.title_en || v.title || '');
      return `
        <button type="button" class="playlist-item ${isActive ? 'active' : ''}" data-select-video="${ui.escapeHtml(v.id)}" style="text-align:left;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; width:100%;">
            <div style="min-width:0;">
              <div style="font-size:12.5px; font-weight:700; color:var(--text-primary);">${idx + 1}. ${ui.escapeHtml(title)}</div>
              <div class="text-dim" style="font-size:11.5px; margin-top:2px;">
                ${ui.escapeHtml(v.channel_name || 'Educational Channel')} • ${v.language === 'ta' ? 'தமிழ்' : 'English'} • ${ui.escapeHtml(v.level || 'Beginner')}
              </div>
            </div>
            ${isDone ? '<span class="badge badge-green" style="font-size:10px;">Done</span>' : ''}
          </div>
        </button>
      `;
    }).join('');
  }

  function renderVideosGrid(filtered) {
    const grid = document.getElementById('videosGrid');
    const empty = document.getElementById('videosEmptyState');
    if (!grid) return;

    if (filtered.length === 0) {
      grid.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');

    const lang = getLang();
    grid.innerHTML = filtered.map((v) => {
      const title = lang === 'ta' && v.title_ta ? v.title_ta : (v.title_en || v.title || '');
      const desc = lang === 'ta' && v.description_ta ? v.description_ta : (v.description_en || v.description || '');
      const thumb = buildThumbnailUrl(v);
      const watchUrl = buildOriginalYoutubeUrl(v);
      const isDone = completedVideoIds.has(String(v.id));
      const isSaved = Boolean(bookmarkMap[String(v.id)]);

      return `
        <article class="card" style="padding:0; overflow:hidden; display:flex; flex-direction:column;">
          <div style="position:relative; aspect-ratio:16/9; background:var(--text-primary); overflow:hidden; cursor:pointer;" data-play-video="${ui.escapeHtml(v.id)}">
            ${thumb ? `<img src="${ui.escapeHtml(thumb)}" alt="${ui.escapeHtml(title)}" loading="lazy" style="width:100%; height:100%; object-fit:cover;">` : ''}
            <span style="position:absolute; bottom:8px; right:8px; background:rgba(30,42,50,0.88); color:#FAF8F4; font-size:11px; padding:3px 8px; border-radius:999px; font-weight:600;">${ui.escapeHtml(v.duration_label || 'Video')}</span>
            <span style="position:absolute; top:8px; left:8px;" class="badge ${v.language === 'ta' ? 'badge-amber' : 'badge-green'}">${v.language === 'ta' ? 'தமிழ்' : 'English'}</span>
          </div>
          <div style="padding:16px; display:flex; flex-direction:column; gap:8px; flex:1;">
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <span class="badge badge-blue">${ui.escapeHtml(getSubjectName(v.subject_id))}</span>
              <span class="badge badge-blue">${ui.escapeHtml(v.level || 'Beginner')}</span>
              ${v.video_category ? `<span class="badge badge-green">${ui.escapeHtml(v.video_category)}</span>` : ''}
            </div>
            <h3 style="font-size:15.5px; font-weight:750; line-height:1.4;">${ui.escapeHtml(title)}</h3>
            ${v.channel_name ? `<p class="text-dim" style="font-size:12px;">By ${ui.escapeHtml(v.channel_name)}</p>` : ''}
            <p class="text-muted" style="font-size:13px; line-height:1.5; flex:1;">${ui.escapeHtml(desc)}</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">
              <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-play-video="${ui.escapeHtml(v.id)}">${isDone ? 'Rewatch ✓' : 'Watch Here ▶'}</button>
              <a href="${ui.escapeHtml(watchUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">YouTube ↗</a>
              ${v.playlist_url ? `<a href="${ui.escapeHtml(v.playlist_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Playlist</a>` : ''}
              <button type="button" class="btn btn-secondary btn-sm" data-bookmark-video="${ui.escapeHtml(v.id)}" aria-label="Bookmark video">${isSaved ? '★' : '☆'}</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderAll() {
    const filtered = getFilteredVideos();
    if (!filtered.some((v) => String(v.id) === String(activeVideoId)) && filtered.length) {
      activeVideoId = filtered[0].id;
    }
    renderActivePlayer();
    renderPlaylist(filtered);
    renderVideosGrid(filtered);
  }

  async function handleToggleWatched(videoId) {
    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) {
      showStatus('Sign in with Supabase on the Login page to save watched video progress.', 'info');
      return;
    }
    const currentlyDone = completedVideoIds.has(String(videoId));
    const res = await setVideoCompleted(authCtx.user.id, videoId, !currentlyDone);
    if (!res || !res.ok) {
      showStatus((res && res.error) || 'Could not update video watch progress.', 'error');
      return;
    }
    if (res.completed) completedVideoIds.add(String(videoId));
    else completedVideoIds.delete(String(videoId));
    showStatus(res.completed ? 'Marked video watched in Supabase.' : 'Unmarked video.', 'success');
    renderAll();
  }

  async function handleToggleBookmark(videoId) {
    const authCtx = window.AccountifyAuthContext;
    if (!authCtx || !authCtx.user) {
      showStatus('Sign in with Supabase to save video bookmarks to your dashboard.', 'info');
      return;
    }
    const currentlySaved = Boolean(bookmarkMap[String(videoId)]);
    const res = await toggleUserBookmark(authCtx.user.id, 'video', videoId, currentlySaved);
    if (!res || !res.ok) {
      showStatus((res && res.error) || 'Could not update video bookmark.', 'error');
      return;
    }
    bookmarkMap[String(videoId)] = res.bookmarked;
    showStatus(res.bookmarked ? 'Video bookmarked to Supabase.' : 'Video removed from bookmarks.', 'success');
    renderAll();
  }

  async function loadVideosAndProgress() {
    const [videosRes, dbSubjects] = await Promise.all([
      fetchVideosList(),
      fetchSubjectsList()
    ]);

    if (videosRes && videosRes.dbError) {
      showStatus(`Supabase videos query fallback: ${videosRes.dbError}`, 'error');
    }

    const dbVideos = (videosRes && Array.isArray(videosRes.items)) ? videosRes.items : [];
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

    const localVideos = (window.AccountifyCurriculum && Array.isArray(window.AccountifyCurriculum.videos))
      ? window.AccountifyCurriculum.videos
      : [];

    const seenYoutube = new Set();
    const combined = [];
    dbVideos.forEach((v) => {
      const yt = extractYoutubeId(v.youtube_video_id || v.youtube_url);
      if (yt) seenYoutube.add(yt);
      combined.push(v);
    });
    localVideos.forEach((v) => {
      const yt = extractYoutubeId(v.youtube_video_id || v.youtube_url);
      if (!yt || !seenYoutube.has(yt)) {
        if (yt) seenYoutube.add(yt);
        combined.push(v);
      }
    });
    allVideos = combined;
    populateSubjectFilter();

    const authCtx = window.AccountifyAuthContext;
    if (authCtx && authCtx.user) {
      const [progressRows, bookmarks] = await Promise.all([
        fetchVideoProgress(authCtx.user.id),
        fetchUserBookmarks(authCtx.user.id, 'video')
      ]);
      completedVideoIds = new Set();
      (progressRows || []).forEach((p) => {
        if (p.completed) completedVideoIds.add(String(p.video_id));
      });
      bookmarkMap = {};
      (bookmarks || []).forEach((b) => {
        bookmarkMap[String(b.item_id)] = true;
      });
    } else if (!(videosRes && videosRes.dbError)) {
      showStatus('Guest Mode: Watch videos freely. Sign in with Supabase to save progress and bookmarks.', 'info');
    }

    renderAll();

    if (!realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        'videos-catalog',
        [{ table: 'videos' }],
        () => loadVideosAndProgress()
      );
    }
  }

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;

    const searchInput = document.getElementById('videoSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        filters.query = searchInput.value || '';
        renderAll();
      });
    }

    const bindSelect = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        filters[key] = el.value || 'all';
        renderAll();
      });
    };

    bindSelect('videoLangFilter', 'language');
    bindSelect('videoSubjectFilter', 'subject');
    bindSelect('videoUnitFilter', 'unit');
    bindSelect('videoLevelFilter', 'level');
    bindSelect('videoCategoryFilter', 'category');
    bindSelect('videoAudienceFilter', 'audience');

    document.addEventListener('click', (e) => {
      const playBtn = e.target.closest('[data-select-video], [data-play-video]');
      if (playBtn) {
        activeVideoId = playBtn.getAttribute('data-select-video') || playBtn.getAttribute('data-play-video') || '';
        renderAll();
        const playerEl = document.getElementById('videoPlayerContainer');
        if (playerEl) playerEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }

      const bmBtn = e.target.closest('[data-bookmark-video]');
      if (bmBtn) {
        handleToggleBookmark(bmBtn.getAttribute('data-bookmark-video'));
      }
    });

    window.addEventListener('accountify:language-changed', renderAll);
    window.addEventListener('beforeunload', () => {
      if (realtimeCleanup) realtimeCleanup();
    });
  }

  function start(authContext) {
    if (authContext) window.AccountifyAuthContext = authContext;
    ui.initAppShell(
      'videos',
      'Accounting Video Learning Centre',
      'Verified Tamil & English YouTube lessons, playlists, formula guides & exam prep'
    );

    const params = new URLSearchParams(window.location.search);
    if (params.get('subject')) filters.subject = params.get('subject');
    if (params.get('lang')) filters.language = params.get('lang');

    const langSel = document.getElementById('videoLangFilter');
    if (langSel && filters.language) langSel.value = filters.language;

    bindEvents();
    loadVideosAndProgress();
  }

  if (window.AccountifyAuthContext) {
    start(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => start(e.detail), { once: true });
  }
})();
