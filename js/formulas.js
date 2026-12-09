/**
 * Accountify AI — 19-Method Accounting Formula & Problem-Solving Database
 * Connected to Supabase (`formulas`, `learning_subjects`) + Realtime updates.
 */

import { fetchFormulasList, fetchSubjectsList, subscribeToRealtimeChanges } from './content-service.js';
import { hasPremiumAccess } from './subscription.js';
import { mountCurriculumSelector } from './curriculum-selector.js';

(function () {
  const ui = window.AccountifyUI;
  const i18n = window.AccountifyI18n;
  if (!ui) return;

  let allFormulas = [];
  let allSubjects = [];
  let curriculumFilter = { selection: { universityId: 'all' }, resolution: null };
  const feedbackState = {};
  const revealedSolutionIds = {};
  let eventsBound = false;
  let realtimeCleanup = null;

  const filters = {
    query: '',
    subject: 'all',
    unit: 'all',
    chapter: 'all',
    category: 'all',
    audience: 'all'
  };

  function getLang() {
    return i18n ? i18n.getLanguage() : 'en';
  }

  function populateCategoryDropdown() {
    const subSel = document.getElementById('formulaSubjectFilter');
    if (subSel) {
      const prevSub = filters.subject || 'all';
      subSel.innerHTML = `<option value="all">All Subjects</option>${allSubjects
        .map((s) => `<option value="${ui.escapeHtml(s.id)}">${ui.escapeHtml(s.name)}</option>`)
        .join('')}`;
      subSel.value = prevSub;
    }

    const unitSel = document.getElementById('formulaUnitFilter');
    if (unitSel) {
      const prevUnit = filters.unit || 'all';
      const units = Array.from(new Set(allFormulas.map((f) => f.unit_label).filter(Boolean))).sort();
      unitSel.innerHTML = `<option value="all">All Units</option>${units
        .map((u) => `<option value="${ui.escapeHtml(u)}">${ui.escapeHtml(u)}</option>`)
        .join('')}`;
      unitSel.value = prevUnit;
    }

    const chapSel = document.getElementById('formulaChapterFilter');
    if (chapSel) {
      const prevChap = filters.chapter || 'all';
      const chaps = Array.from(new Set(allFormulas.map((f) => f.chapter_name || f.topic).filter(Boolean))).sort();
      chapSel.innerHTML = `<option value="all">All Chapters / Topics</option>${chaps
        .map((c) => `<option value="${ui.escapeHtml(c)}">${ui.escapeHtml(c)}</option>`)
        .join('')}`;
      chapSel.value = prevChap;
    }

    const sel = document.getElementById('formulaCategoryFilter');
    if (!sel) return;

    const current = filters.category || 'all';
    const seen = {};
    const categories = [];
    allFormulas.forEach((f) => {
      if (f.category && !seen[f.category]) {
        seen[f.category] = true;
        categories.push(f.category);
      }
    });

    sel.innerHTML = `<option value="all">All ${allFormulas.length} Accounting Methods &amp; Formulas</option>${categories
      .map((cat) => `<option value="${ui.escapeHtml(cat)}">${ui.escapeHtml(cat)}</option>`)
      .join('')}`;
    sel.value = current;
  }

  function getFilteredFormulas() {
    const q = filters.query.trim().toLowerCase();
    const activeSubjects = (curriculumFilter.resolution && Array.isArray(curriculumFilter.resolution.subjectIds))
      ? new Set(curriculumFilter.resolution.subjectIds)
      : null;

    return allFormulas.filter((f) => {
      if (activeSubjects && f.subject_id && !activeSubjects.has(f.subject_id)) return false;
      if (filters.subject !== 'all' && f.subject_id !== filters.subject) return false;
      if (filters.unit !== 'all' && (f.unit_label || '') !== filters.unit) return false;
      if (filters.chapter !== 'all' && (f.chapter_name || f.topic || '') !== filters.chapter) return false;
      if (filters.category !== 'all' && f.category !== filters.category) return false;
      if (filters.audience !== 'all' && (f.audience || 'all') !== 'all' && f.audience !== filters.audience) return false;
      if (!q) return true;

      const blob = [
        f.name_en,
        f.name_ta,
        f.category,
        f.unit_label,
        f.chapter_name,
        f.topic,
        f.expression,
        f.when_to_use_en,
        f.explanation_en,
        f.worked_example,
        f.practice_question,
        (f.steps_json || []).join(' ')
      ].join(' ').toLowerCase();
      return blob.includes(q);
    });
  }

  function renderFormulas() {
    const grid = document.getElementById('formulasGrid');
    const empty = document.getElementById('formulasEmptyState');
    if (!grid) return;

    const lang = getLang();
    const filtered = getFilteredFormulas();

    if (filtered.length === 0) {
      grid.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');

    const authCtx = window.AccountifyAuthContext;
    grid.innerHTML = filtered.map((f) => {
      const locked = Boolean(f.is_premium) && !hasPremiumAccess(authCtx);
      const titlePrimary = lang === 'ta' && f.name_ta ? f.name_ta : (f.name_en || '');
      const titleSecondary = lang === 'ta' ? (f.name_en || '') : (f.name_ta || '');
      const whenToUse = lang === 'ta' && f.when_to_use_ta ? f.when_to_use_ta : (f.when_to_use_en || '');
      const explanation = lang === 'ta' && f.explanation_ta ? f.explanation_ta : (f.explanation_en || '');
      const practical = lang === 'ta' && f.practical_example_ta ? f.practical_example_ta : (f.practical_example_en || '');
      const mistakes = lang === 'ta' && f.common_mistakes_ta ? f.common_mistakes_ta : (f.common_mistakes_en || '');
      const variables = Array.isArray(f.variables_json) ? f.variables_json : [];
      const steps = Array.isArray(f.steps_json) ? f.steps_json : [];
      const fb = feedbackState[f.id] || null;
      const showSol = Boolean(revealedSolutionIds[f.id]) || Boolean(fb && fb.ok);

      const aiPracticeHref = `practice-panel.html?subject=${encodeURIComponent(f.subject_id || 'financial-accounting')}&question=${encodeURIComponent(f.practice_question || '')}`;

      return `
        <article class="card" style="display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <div>
              <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
                <span class="badge badge-blue">${ui.escapeHtml(f.category || 'Accounting Method')}</span>
                ${f.unit_label ? `<span class="badge badge-indigo">${ui.escapeHtml(f.unit_label)}</span>` : ''}
                ${f.chapter_name ? `<span class="badge">${ui.escapeHtml(f.chapter_name)}</span>` : ''}
              </div>
              <h2 style="font-size:16.5px; font-weight:750;">${ui.escapeHtml(titlePrimary)}</h2>
              ${titleSecondary ? `<p style="font-size:12.5px; color:var(--brand-accent); margin-top:2px;">${ui.escapeHtml(titleSecondary)}</p>` : ''}
            </div>
            ${locked ? '<span class="badge badge-amber">Pro</span>' : '<span class="badge badge-green">10-Point Guide</span>'}
          </div>

          <div class="drawer-formula" style="font-family:ui-monospace,Consolas,monospace; font-size:13px;">${ui.escapeHtml(f.expression || '')}</div>

          ${variables.length
            ? `<div><div class="text-dim" style="font-size:11.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:4px;">Variables Meaning</div><ul class="drawer-list">${variables.map((v) => `<li><strong>${ui.escapeHtml(v.symbol)}:</strong> ${ui.escapeHtml(v.meaning)}</li>`).join('')}</ul></div>`
            : ''}

          ${whenToUse ? `<div style="font-size:13px;"><strong>When to Use:</strong> <span class="text-muted">${ui.escapeHtml(whenToUse)}</span></div>` : ''}

          <div>
            <div class="text-dim" style="font-size:11.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:4px;">Step-by-Step Method</div>
            ${explanation ? `<p class="text-muted" style="font-size:13px; margin-bottom:6px;">${ui.escapeHtml(explanation)}</p>` : ''}
            ${steps.length ? `<ol style="padding-left:18px; font-size:12.8px; color:var(--text-secondary); display:flex; flex-direction:column; gap:3px;">${steps.map((s) => `<li>${ui.escapeHtml(s)}</li>`).join('')}</ol>` : ''}
          </div>

          ${f.worked_example ? `<div style="background:var(--bg-muted-panel); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:10px 12px; font-size:13px;"><strong style="color:var(--brand-accent);">Solved Example:</strong> ${ui.escapeHtml(f.worked_example)}</div>` : ''}

          ${practical ? `<div style="font-size:12.8px;"><strong>Practical Example:</strong> <span class="text-muted">${ui.escapeHtml(practical)}</span></div>` : ''}
          ${mistakes ? `<div style="font-size:12.8px; background:rgba(245,158,11,0.08); border-left:3px solid var(--warning); padding:8px 10px; border-radius:4px;"><strong style="color:var(--warning);">Common Mistake to Avoid:</strong> <span class="text-muted">${ui.escapeHtml(mistakes)}</span></div>` : ''}

          ${f.practice_question && !locked
            ? `<div style="border-top:1px solid var(--border-subtle); padding-top:12px;">
                <div class="text-dim" style="font-size:11.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:4px;">Practice Question</div>
                <p style="font-size:13px; margin-bottom:8px;">${ui.escapeHtml(f.practice_question)}</p>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <input type="number" step="any" class="form-control" style="max-width:170px;" placeholder="Answer (${ui.escapeHtml(f.practice_unit || 'value')})" id="formulaInput-${ui.escapeHtml(f.id)}">
                  <button type="button" class="btn btn-primary btn-sm" data-check-formula="${ui.escapeHtml(f.id)}">Check Answer</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-toggle-solution="${ui.escapeHtml(f.id)}">${showSol ? 'Hide Solution' : 'Show Solution'}</button>
                  <a href="${ui.escapeHtml(aiPracticeHref)}" class="btn btn-secondary btn-sm">Evaluate in AI Panel →</a>
                </div>
                ${fb ? `<p style="font-size:12.5px; margin-top:8px; font-weight:600; color:${fb.ok ? 'var(--success)' : 'var(--danger)'};">${ui.escapeHtml(fb.text)}</p>` : ''}
                ${showSol
                  ? `<div style="margin-top:10px; background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.28); border-radius:var(--radius-sm); padding:10px 12px; font-size:12.8px;">
                      <div><strong style="color:var(--success);">Final Answer:</strong> ${ui.escapeHtml(f.final_answer_text || `${f.practice_answer} ${f.practice_unit || ''}`)}</div>
                      <div style="margin-top:4px;" class="text-muted"><strong>Working Solution:</strong> ${ui.escapeHtml(f.practice_solution || '')}</div>
                    </div>`
                  : ''}
              </div>`
            : ''}
        </article>
      `;
    }).join('');
  }

  async function loadFormulas() {
    const [formulasRes, dbSubjects] = await Promise.all([
      fetchFormulasList(),
      fetchSubjectsList()
    ]);

    allSubjects = dbSubjects || [];
    const dbFormulas = (formulasRes && Array.isArray(formulasRes.items)) ? formulasRes.items : [];
    const catalog = Array.isArray(window.AccountifyFormulasCatalog) && window.AccountifyFormulasCatalog.length
      ? window.AccountifyFormulasCatalog
      : ((window.AccountifyCurriculum && Array.isArray(window.AccountifyCurriculum.formulas)) ? window.AccountifyCurriculum.formulas : []);

    const seenNames = new Set();
    const combined = [];
    dbFormulas.forEach((row) => {
      const key = (row.name_en || '').toLowerCase();
      if (key) seenNames.add(key);
      combined.push(row);
    });
    catalog.forEach((item) => {
      const key = (item.name_en || '').toLowerCase();
      if (!key || !seenNames.has(key)) {
        if (key) seenNames.add(key);
        combined.push(item);
      }
    });

    allFormulas = combined;
    populateCategoryDropdown();
    renderFormulas();

    if (!realtimeCleanup) {
      realtimeCleanup = subscribeToRealtimeChanges(
        'formulas-catalog',
        [{ table: 'formulas' }],
        () => loadFormulas()
      );
    }
  }

  function handleCheckFormula(formulaId) {
    const f = allFormulas.find((item) => String(item.id) === String(formulaId));
    const input = document.getElementById(`formulaInput-${formulaId}`);
    if (!f || !input) return;

    const userVal = Number(input.value);
    const expected = Number(f.practice_answer);
    if (Number.isNaN(userVal) || input.value.trim() === '') {
      feedbackState[formulaId] = { ok: false, text: 'Please enter a numeric answer before checking.' };
      renderFormulas();
      return;
    }

    const diff = Math.abs(userVal - expected);
    if (diff <= 0.5) {
      feedbackState[formulaId] = {
        ok: true,
        text: `Correct! Expected: ${f.final_answer_text || `${expected} ${f.practice_unit || ''}`}`
      };
      revealedSolutionIds[formulaId] = true;
    } else {
      feedbackState[formulaId] = {
        ok: false,
        text: `Not quite (${userVal}). Review the complete working solution below or open AI Practice Panel.`
      };
      revealedSolutionIds[formulaId] = true;
    }
    renderFormulas();
  }

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;

    const searchEl = document.getElementById('formulaSearchInput');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        filters.query = searchEl.value || '';
        renderFormulas();
      });
    }

    const bindSel = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        filters[key] = el.value || 'all';
        renderFormulas();
      });
    };

    bindSel('formulaSubjectFilter', 'subject');
    bindSel('formulaUnitFilter', 'unit');
    bindSel('formulaChapterFilter', 'chapter');
    bindSel('formulaCategoryFilter', 'category');
    bindSel('formulaAudienceFilter', 'audience');

    document.addEventListener('click', (e) => {
      const checkBtn = e.target.closest('[data-check-formula]');
      if (checkBtn) {
        handleCheckFormula(checkBtn.getAttribute('data-check-formula'));
        return;
      }

      const solBtn = e.target.closest('[data-toggle-solution]');
      if (solBtn) {
        const fid = solBtn.getAttribute('data-toggle-solution');
        revealedSolutionIds[fid] = !revealedSolutionIds[fid];
        renderFormulas();
      }
    });

    window.addEventListener('accountify:language-changed', renderFormulas);
    window.addEventListener('beforeunload', () => {
      if (realtimeCleanup) realtimeCleanup();
    });
  }

  function start(authContext) {
    if (authContext) window.AccountifyAuthContext = authContext;
    ui.initAppShell(
      'formulas',
      'Accounting Formulas & Problem-Solving Database',
      '19 core accounting methods with variables, Tamil/English guides, common mistakes & solved practice checks'
    );
    bindEvents();
    mountCurriculumSelector('formulasCurriculumHost', {
      title: 'Filter Formulas by University • Course • Semester • Regulation',
      compact: true,
      onChange: (next) => {
        curriculumFilter = next || { selection: { universityId: 'all' }, resolution: null };
        renderFormulas();
      }
    }).then((initial) => {
      if (initial && initial.selection && initial.selection.universityId !== 'all') {
        curriculumFilter = initial;
        renderFormulas();
      }
    });
    loadFormulas();
  }

  if (window.AccountifyAuthContext) {
    start(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => start(e.detail), { once: true });
  }
})();
