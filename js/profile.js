/**
 * Accountify AI — Student Profile Data Access & Profile Page Controller
 * All queries rely on Supabase Row Level Security (auth.uid() = id).
 */

import {
  getSupabaseClient,
  isSupabaseConfigured,
  isBackendServerAvailable,
  getConfigurationError
} from './supabase-config.js';

const BASE_PROFILE_COLUMNS =
  'id, full_name, college_name, degree, academic_year, learner_category, preferred_language, role, subscription_tier, subscription_status, created_at, updated_at';

const EXTENDED_PROFILE_COLUMNS =
  `${BASE_PROFILE_COLUMNS}, department, current_semester, account_status, last_login_at`;

/**
 * Fetches the authenticated student's own profile row from public.profiles.
 * Never queries or exposes another student's profile.
 */
export async function fetchOwnProfile(user, session = null) {
  if (!user || !user.id) return null;
  const supabase = getSupabaseClient();
  const meta = user.user_metadata || {};

  const fallbackProfile = {
    id: user.id,
    email: user.email || '',
    full_name: meta.full_name || (user.email ? user.email.split('@')[0] : 'Student'),
    college_name: meta.college_name || '',
    degree: meta.degree || '',
    department: meta.department || '',
    academic_year: meta.academic_year || '',
    current_semester: meta.current_semester || '',
    learner_category: meta.learner_category || 'college',
    preferred_language: meta.preferred_language || 'en',
    role: 'student',
    subscription_tier: 'free',
    subscription_status: 'inactive',
    account_status: 'active',
    last_login_at: null,
    created_at: user.created_at || null,
    updated_at: null,
    profileMissingInDb: true
  };

  if (isBackendServerAvailable() && session && session.access_token && typeof fetch === 'function') {
    try {
      const res = await fetch('/api/student/profile', {
        method: 'GET',
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json && json.ok && json.profile) {
          const p = json.profile;
          return {
            ...fallbackProfile,
            ...p,
            email: user.email || p.email || '',
            full_name: p.full_name || fallbackProfile.full_name,
            role: json.role === 'admin' || p.role === 'admin' ? 'admin' : (json.role || p.role || 'student'),
            profileMissingInDb: false
          };
        }
      }
    } catch (_) {
      // Fallback cleanly to direct Supabase RLS lookup below
    }
  }

  if (!supabase) return fallbackProfile;

  let { data, error } = await supabase
    .from('profiles')
    .select(EXTENDED_PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle();

  // Graceful fallback if Phase 4 SQL migration columns have not been applied yet
  if (error && /column|does not exist/i.test(String(error.message || ''))) {
    const retry = await supabase
      .from('profiles')
      .select(BASE_PROFILE_COLUMNS)
      .eq('id', user.id)
      .maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  let resolvedRole = (data && data.role) || 'student';
  if (resolvedRole !== 'admin') {
    try {
      const { data: roleRow } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();
      if (roleRow && roleRow.role) {
        resolvedRole = roleRow.role;
      }
    } catch (_) {
      // Non-blocking if user_roles migration has not been applied yet
    }
  }

  if (error || !data) {
    return {
      ...fallbackProfile,
      role: resolvedRole
    };
  }

  return {
    id: data.id,
    email: user.email || '',
    full_name: data.full_name || fallbackProfile.full_name,
    college_name: data.college_name || '',
    degree: data.degree || '',
    department: data.department !== undefined ? (data.department || '') : fallbackProfile.department,
    academic_year: data.academic_year || '',
    current_semester: data.current_semester !== undefined ? (data.current_semester || '') : fallbackProfile.current_semester,
    learner_category: data.learner_category || 'college',
    preferred_language: data.preferred_language || 'en',
    role: resolvedRole,
    subscription_tier: data.subscription_tier || 'free',
    subscription_status: data.subscription_status || 'inactive',
    account_status: data.account_status || 'active',
    last_login_at: data.last_login_at || null,
    created_at: data.created_at || user.created_at || null,
    updated_at: data.updated_at || null,
    profileMissingInDb: false
  };
}

/**
 * Updates only the authenticated student's own editable profile columns in public.profiles.
 * Protected columns (role, subscription_tier, subscription_status) are never written from the client.
 */
export async function updateOwnProfile(userId, updates) {
  if (!isSupabaseConfigured()) {
    return { data: null, error: new Error(getConfigurationError()) };
  }
  const supabase = getSupabaseClient();
  if (!supabase || !userId) {
    return { data: null, error: new Error('Authenticated user session is required.') };
  }

  const payload = {};
  if (updates.full_name !== undefined) payload.full_name = String(updates.full_name || '').trim();
  if (updates.college_name !== undefined) payload.college_name = String(updates.college_name || '').trim();
  if (updates.degree !== undefined) payload.degree = String(updates.degree || '').trim();
  if (updates.department !== undefined) payload.department = String(updates.department || '').trim();
  if (updates.academic_year !== undefined) payload.academic_year = String(updates.academic_year || '').trim();
  if (updates.current_semester !== undefined) payload.current_semester = String(updates.current_semester || '').trim();
  if (updates.learner_category !== undefined) payload.learner_category = String(updates.learner_category || 'college').trim();
  if (updates.preferred_language !== undefined) payload.preferred_language = updates.preferred_language === 'ta' ? 'ta' : 'en';

  if (isBackendServerAvailable()) {
    try {
      const sess = await supabase.auth.getSession();
      const token = sess && sess.data && sess.data.session && sess.data.session.access_token;
      if (token) {
        const res = await fetch('/api/student/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json && json.ok) {
          return { data: json.profile, error: null };
        }
        return { data: null, error: new Error((json && json.error && json.error.message) || 'Profile update failed.') };
      }
    } catch (_) {
      // Fallback to direct RLS update below if network route unavailable
    }
  }

  const res = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select(EXTENDED_PROFILE_COLUMNS)
    .single();

  if (res.error && /column|does not exist/i.test(String(res.error.message || ''))) {
    const legacyPayload = { ...payload };
    delete legacyPayload.department;
    delete legacyPayload.current_semester;
    return supabase
      .from('profiles')
      .update(legacyPayload)
      .eq('id', userId)
      .select(BASE_PROFILE_COLUMNS)
      .single();
  }
  return res;
}

export function formatProfileDate(isoValue) {
  if (!isoValue) return 'Not available';
  const dt = new Date(isoValue);
  if (Number.isNaN(dt.getTime())) return 'Not available';
  return dt.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatCategoryLabel(category) {
  if (category === 'school') return 'School (11th & 12th Std)';
  if (category === 'professional') return 'Accounting Professional';
  return 'College (B.Com / BBA / M.Com)';
}

/**
 * Initializes profile.html view, edit form, validation, and save handler.
 */
export function initProfilePage() {
  const form = document.getElementById('profileEditForm');
  if (!form) return;

  const ui = window.AccountifyUI;

  function renderProfileDetails(authContext) {
    if (!authContext || !authContext.user) return;
    const { user, profile, signOut } = authContext;

    const nameInput = document.getElementById('profileFullName');
    const collegeInput = document.getElementById('profileCollege');
    const degreeSelect = document.getElementById('profileDegree');
    const yearSelect = document.getElementById('profileAcademicYear');
    const deptInput = document.getElementById('profileDepartment');
    const semesterSelect = document.getElementById('profileSemester');
    const categorySelect = document.getElementById('profileCategory');
    const langSelect = document.getElementById('profileLanguage');
    const emailInput = document.getElementById('profileEmail');

    const headerAvatar = document.getElementById('profileAvatar');
    const headerName = document.getElementById('profileDisplayName');
    const headerMeta = document.getElementById('profileDisplayMeta');
    const planBadge = document.getElementById('profilePlanBadge');
    const studentIdEl = document.getElementById('profileStudentId');
    const createdAtEl = document.getElementById('profileCreatedAt');
    const updatedAtEl = document.getElementById('profileUpdatedAt');
    const dbMissingNotice = document.getElementById('profileDbMissingNotice');
    const logoutBtn = document.getElementById('profileLogoutBtn');

    if (ui) {
      ui.initAppShell('profile', 'My Profile', 'Manage your Accountify AI student details & preferences');
    }

    const fullName = profile.full_name || 'Student';
    const degree = profile.degree || 'Degree not set';
    const year = profile.academic_year || 'Year not set';
    const college = profile.college_name || 'Institution not set';
    const isPremium = profile.role === 'admin' || (profile.subscription_tier === 'premium' && profile.subscription_status === 'active');

    if (headerAvatar && ui) headerAvatar.textContent = ui.getInitials(fullName);
    if (headerName) headerName.textContent = fullName;
    if (headerMeta) headerMeta.textContent = `${formatCategoryLabel(profile.learner_category)} • ${degree} • ${year} • ${college}`;
    if (planBadge) {
      planBadge.className = `badge ${profile.role === 'admin' ? 'badge-indigo' : isPremium ? 'badge-amber' : 'badge-green'}`;
      planBadge.textContent = profile.role === 'admin'
        ? 'Administrator Role'
        : isPremium
          ? 'Premium Active'
          : 'Free Tier';
    }
    if (studentIdEl) studentIdEl.textContent = user.id;
    if (createdAtEl) createdAtEl.textContent = formatProfileDate(profile.created_at);
    if (updatedAtEl) updatedAtEl.textContent = formatProfileDate(profile.updated_at);
    if (emailInput) emailInput.value = user.email || profile.email || '';

    if (nameInput) nameInput.value = profile.full_name || '';
    if (collegeInput) collegeInput.value = profile.college_name || '';
    if (deptInput) deptInput.value = profile.department || '';
    if (categorySelect) categorySelect.value = profile.learner_category || 'college';
    if (langSelect) langSelect.value = profile.preferred_language || 'en';
    if (semesterSelect) {
      const hasSem = Array.from(semesterSelect.options).some((opt) => opt.value === profile.current_semester);
      if (profile.current_semester && !hasSem) {
        const extraS = document.createElement('option');
        extraS.value = profile.current_semester;
        extraS.textContent = profile.current_semester;
        semesterSelect.appendChild(extraS);
      }
      semesterSelect.value = profile.current_semester || '';
    }

    if (degreeSelect) {
      const hasOption = Array.from(degreeSelect.options).some((opt) => opt.value === profile.degree);
      if (profile.degree && !hasOption) {
        const extra = document.createElement('option');
        extra.value = profile.degree;
        extra.textContent = profile.degree;
        degreeSelect.appendChild(extra);
      }
      degreeSelect.value = profile.degree || '';
    }
    if (yearSelect) {
      const hasYear = Array.from(yearSelect.options).some((opt) => opt.value === profile.academic_year);
      if (profile.academic_year && !hasYear) {
        const extraY = document.createElement('option');
        extraY.value = profile.academic_year;
        extraY.textContent = profile.academic_year;
        yearSelect.appendChild(extraY);
      }
      yearSelect.value = profile.academic_year || '';
    }

    if (dbMissingNotice) {
      dbMissingNotice.classList.toggle('hidden', !profile.profileMissingInDb);
    }

    if (logoutBtn && !logoutBtn.dataset.bound) {
      logoutBtn.dataset.bound = '1';
      logoutBtn.addEventListener('click', () => signOut());
    }

    if (!form.dataset.bound) {
      form.dataset.bound = '1';
      let isSaving = false;

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSaving) return;

        const feedback = document.getElementById('profileFeedback');
        const saveBtn = document.getElementById('profileSaveBtn');
        const fullNameVal = nameInput.value.trim();
        const collegeVal = collegeInput.value.trim();
        const degreeVal = degreeSelect.value.trim();
        const yearVal = yearSelect.value.trim();
        const deptVal = deptInput ? deptInput.value.trim() : '';
        const semVal = semesterSelect ? semesterSelect.value.trim() : '';
        const categoryVal = categorySelect ? categorySelect.value : 'college';
        const langVal = langSelect ? langSelect.value : 'en';

        const fieldErrors = [
          [nameInput, 'profileFullNameError', fullNameVal.length >= 2, 'Enter your full name (at least 2 characters).'],
          [collegeInput, 'profileCollegeError', collegeVal.length >= 2, 'Enter your school, college, or firm name.'],
          [degreeSelect, 'profileDegreeError', Boolean(degreeVal), 'Select your course / qualification.'],
          [yearSelect, 'profileYearError', Boolean(yearVal), 'Select your level / academic year.']
        ];

        let valid = true;
        fieldErrors.forEach(([inputEl, errId, ok, msg]) => {
          const errEl = document.getElementById(errId);
          if (!ok) {
            inputEl.classList.add('is-invalid');
            if (errEl) {
              errEl.textContent = msg;
              errEl.classList.add('visible');
            }
            valid = false;
          } else {
            inputEl.classList.remove('is-invalid');
            if (errEl) {
              errEl.textContent = '';
              errEl.classList.remove('visible');
            }
          }
        });

        if (!valid) {
          if (feedback) {
            feedback.className = 'form-feedback visible error';
            feedback.textContent = 'Please complete all highlighted profile fields.';
          }
          return;
        }

        isSaving = true;
        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span><span>Saving Changes...</span>';
        }
        if (feedback) {
          feedback.className = 'form-feedback';
          feedback.textContent = '';
        }

        try {
          const { data, error } = await updateOwnProfile(user.id, {
            full_name: fullNameVal,
            college_name: collegeVal,
            degree: degreeVal,
            department: deptVal,
            academic_year: yearVal,
            current_semester: semVal,
            learner_category: categoryVal,
            preferred_language: langVal
          });

          if (error) {
            throw error;
          }

          const updatedProfile = {
            ...authContext.profile,
            ...data,
            email: user.email || '',
            profileMissingInDb: false
          };
          authContext.profile = updatedProfile;
          window.AccountifyAuthContext.profile = updatedProfile;

          if (window.AccountifyI18n) {
            window.AccountifyI18n.setLanguage(updatedProfile.preferred_language, { persistToDb: false });
          }

          renderProfileDetails(authContext);

          if (feedback) {
            feedback.className = 'form-feedback visible success';
            feedback.textContent = 'Your profile and language preferences have been saved to Supabase.';
          }
        } catch (err) {
          if (feedback) {
            feedback.className = 'form-feedback visible error';
            feedback.textContent = err && err.message
              ? `Could not update profile: ${err.message}`
              : 'Unable to update your profile right now. Please try again.';
          }
        } finally {
          isSaving = false;
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save Profile Changes';
          }
        }
      });
    }
  }

  if (window.AccountifyAuthContext) {
    renderProfileDetails(window.AccountifyAuthContext);
  } else {
    window.addEventListener('accountify:auth-ready', (e) => renderProfileDetails(e.detail), { once: true });
  }
}

if (document.getElementById('profileEditForm')) {
  initProfilePage();
}
