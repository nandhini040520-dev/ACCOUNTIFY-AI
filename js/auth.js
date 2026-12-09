/**
 * Accountify AI — Supabase Authentication Flows (Phase 2)
 * Powers register.html, login.html, forgot-password.html, and reset-password.html.
 */

import {
  ensureSupabaseInitialized,
  getSupabaseClient,
  isSupabaseConfigured,
  isBackendServerAvailable,
  getConfigurationError,
  testSupabaseConnection,
  REMEMBER_EMAIL_STORAGE_KEY,
  clearLocalAccountifyState
} from './supabase-config.js';

async function postAuthApi(path, body) {
  if (!isBackendServerAvailable()) return null;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 12000) : null;
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
      signal: controller ? controller.signal : undefined
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, ok: res.ok, json };
  } catch (_) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function resolvePostLoginRedirect(role, params) {
  const explicit = params && typeof params.get === 'function' ? params.get('redirect') : '';
  if (explicit) {
    return getSafeRedirectTarget(explicit);
  }
  return role === 'admin' ? 'admin.html' : 'dashboard.html';
}

async function resolveUserRoleAndProfile(supabase, userId, initialProfile = null, initialRole = '') {
  let profile = initialProfile || null;
  let role = initialRole || (profile && profile.role) || '';

  if (supabase && userId) {
    if (!profile) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('role, account_status, full_name')
        .eq('id', userId)
        .maybeSingle();
      if (prof) profile = prof;
    }

    if (!role || role !== 'admin') {
      const { data: roleRow } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();
      if (roleRow && roleRow.role === 'admin') {
        role = 'admin';
      } else if (!role && profile && profile.role) {
        role = profile.role;
      } else if (!role && roleRow && roleRow.role) {
        role = roleRow.role;
      }
    }
  }

  return { profile, role: role || 'student' };
}

async function verifyStartupBackendOrShowError(feedbackEl) {
  const conn = await testSupabaseConnection();
  if (!conn.ok) {
    setFeedback(feedbackEl, 'error', conn.message || getConfigurationError());
    return false;
  }
  return true;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

/**
 * Evaluates password strength against student security criteria.
 * Requires >= 8 characters with uppercase, lowercase, and a digit.
 */
function evaluatePasswordStrength(password) {
  const value = String(password || '');
  const checks = {
    length: value.length >= 8,
    upper: /[A-Z]/.test(value),
    lower: /[a-z]/.test(value),
    number: /[0-9]/.test(value),
    special: /[^A-Za-z0-9]/.test(value)
  };
  const score = Object.values(checks).filter(Boolean).length;
  const meetsMinimum = checks.length && checks.upper && checks.lower && checks.number;

  let label = 'Too weak';
  let tier = 'weak';
  if (meetsMinimum && score >= 5) {
    label = 'Strong password';
    tier = 'strong';
  } else if (meetsMinimum) {
    label = 'Good password';
    tier = 'good';
  } else if (value.length >= 6) {
    label = 'Add uppercase, lowercase & number';
    tier = 'fair';
  }

  return { checks, score, meetsMinimum, label, tier };
}

function setFieldError(inputEl, errorEl, message) {
  if (!inputEl || !errorEl) return;
  if (message) {
    inputEl.classList.add('is-invalid');
    errorEl.textContent = message;
    errorEl.classList.add('visible');
  } else {
    inputEl.classList.remove('is-invalid');
    errorEl.textContent = '';
    errorEl.classList.remove('visible');
  }
}

function setFeedback(feedbackEl, type, message) {
  if (!feedbackEl) return;
  if (!message) {
    feedbackEl.className = 'form-feedback';
    feedbackEl.textContent = '';
    return;
  }
  feedbackEl.className = `form-feedback visible ${type}`;
  feedbackEl.textContent = message;
}

function setButtonLoading(btnEl, isLoading, loadingText, defaultText) {
  if (!btnEl) return;
  btnEl.disabled = isLoading;
  if (isLoading) {
    btnEl.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${loadingText}</span>`;
  } else {
    btnEl.textContent = defaultText;
  }
}

function wirePasswordStrengthMeter(inputId, meterId, labelId) {
  const input = document.getElementById(inputId);
  const meter = document.getElementById(meterId);
  const label = document.getElementById(labelId);
  if (!input || !meter || !label) return;

  input.addEventListener('input', () => {
    const val = input.value;
    if (!val) {
      meter.dataset.strength = 'none';
      label.textContent = 'Use 8+ chars with uppercase, lowercase, and a number.';
      return;
    }
    const res = evaluatePasswordStrength(val);
    meter.dataset.strength = res.tier;
    label.textContent = res.label;
  });
}

function getSafeRedirectTarget(rawTarget) {
  const allowedPages = new Set([
    'dashboard.html',
    'subjects.html',
    'notes.html',
    'formulas.html',
    'videos.html',
    'books.html',
    'mock-tests.html',
    'accounting-lab.html',
    'tutor.html',
    'solver.html',
    'question-scanner.html',
    'error-detective.html',
    'practice-panel.html',
    'profile.html',
    'exam-preparation.html',
    'exam-analytics.html',
    'revision-planner.html',
    'pricing.html',
    'admin.html',
    'admin-login.html',
    'coming-soon.html'
  ]);
  if (!rawTarget) return 'dashboard.html';
  const base = rawTarget.split('?')[0].trim();
  if (!allowedPages.has(base)) return 'dashboard.html';
  return rawTarget;
}

async function recordLoginEvent(supabase, user, role = 'student') {
  if (!supabase || !user || !user.id) return;
  try {
    await supabase.from('login_history').insert({
      user_id: user.id,
      user_email: String(user.email || '').slice(0, 120),
      role: role || 'student',
      user_agent: String(navigator.userAgent || '').slice(0, 200)
    });
  } catch (_) {
    // Non-blocking if Phase 4 SQL has not yet been applied
  }
  try {
    await supabase
      .from('profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', user.id);
  } catch (_) {
    // Non-blocking
  }
}

function mapSupabaseAuthError(error) {
  const msg = String((error && error.message) || '').toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please verify your credentials and try again.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Your email address has not been confirmed yet. Please verify your email using the link sent to your inbox.';
  }
  if (msg.includes('user already registered')) {
    return 'An account with this email already exists. Try logging in or resetting your password.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (msg.includes('password should be at least')) {
    return 'Password does not meet Supabase minimum security requirements.';
  }
  return (error && error.message) || 'Authentication request failed. Please try again.';
}

/**
 * Initializes login.html (and landing quick-login) with synchronous event binding,
 * input validation, loading spinner state, Supabase Auth, profile/role check, and redirect.
 */
function initLoginPage() {
  const form = document.getElementById('loginForm');
  if (!form || form.dataset.loginBound === '1') return;
  form.dataset.loginBound = '1';

  const emailInput = document.getElementById('loginEmail');
  const passInput = document.getElementById('loginPassword');
  const rememberCheckbox = document.getElementById('rememberMe');
  const emailErr = document.getElementById('loginEmailError');
  const passErr = document.getElementById('loginPasswordError');
  const feedback = document.getElementById('loginFeedback');
  const submitBtn = document.getElementById('loginSubmitBtn');
  const resendBtn = document.getElementById('resendConfirmBtn');

  if (submitBtn) submitBtn.disabled = false;

  const params = new URLSearchParams(window.location.search);
  const reason = params.get('reason');
  const noAutoRedirect = form.hasAttribute('data-no-autoredirect');
  const activeCta = document.getElementById('landingActiveSessionCta');

  try {
    const savedEmail = localStorage.getItem(REMEMBER_EMAIL_STORAGE_KEY);
    if (savedEmail && emailInput) {
      emailInput.value = savedEmail;
      if (rememberCheckbox) rememberCheckbox.checked = true;
    }
  } catch (_) {
    // Ignore storage access errors
  }

  let isSubmitting = false;

  // Run startup initialization & active session check asynchronously WITHOUT blocking submit listener binding
  const startupPromise = (async () => {
    try {
      await ensureSupabaseInitialized();
      const ready = await verifyStartupBackendOrShowError(feedback);

      if (ready && isSupabaseConfigured()) {
        const supabase = getSupabaseClient();
        if (supabase && supabase.auth) {
          const { data } = await supabase.auth.getSession();
          if (data && data.session && data.session.user) {
            let activeUser = data.session.user;
            if (typeof supabase.auth.getUser === 'function') {
              const { data: userData, error: userErr } = await supabase.auth.getUser(data.session.access_token);
              if (userErr || !userData || !userData.user) {
                await supabase.auth.signOut().catch(() => {});
                clearLocalAccountifyState();
                activeUser = null;
              } else {
                activeUser = userData.user;
              }
            }
            if (activeUser) {
              const { role } = await resolveUserRoleAndProfile(supabase, activeUser.id);
              const target = resolvePostLoginRedirect(role, params);
              if (!noAutoRedirect) {
                window.location.replace(target);
                return;
              }
              if (activeCta) {
                activeCta.classList.remove('hidden');
                const ctaLink = activeCta.querySelector('a');
                if (ctaLink) {
                  ctaLink.href = target;
                  ctaLink.textContent = role === 'admin' ? 'Continue to Admin Dashboard →' : 'Continue to Student Dashboard →';
                }
              }
              setFeedback(
                feedback,
                'info',
                `Signed in as ${activeUser.email || 'student'}. Continue to your dashboard or sign in with another account.`
              );
            }
          }
        }

        if (params.get('confirmed') === '1') {
          setFeedback(feedback, 'success', 'Email verified! Sign in with your email and password to access your student dashboard.');
        } else if (params.get('reset') === '1') {
          setFeedback(feedback, 'success', 'Your password has been updated. Sign in with your new password.');
        } else if (params.get('logged_out') === '1') {
          setFeedback(feedback, 'info', 'You have been signed out safely.');
        } else if (reason === 'suspended') {
          setFeedback(feedback, 'error', 'This account has been suspended by an administrator. Please contact support.');
        } else if (reason === 'auth_required') {
          setFeedback(feedback, 'info', 'Please sign in to access your Accountify AI student portal.');
        }
      }
    } catch (_) {
      // Never block manual form submit if startup probe fails
    }
  })();

  if (resendBtn) {
    resendBtn.addEventListener('click', async () => {
      const email = emailInput ? emailInput.value.trim() : '';
      if (!isValidEmail(email)) {
        setFieldError(emailInput, emailErr, 'Enter your registered email above before resending confirmation.');
        return;
      }
      resendBtn.disabled = true;
      try {
        await startupPromise;
        await ensureSupabaseInitialized();
        if (!isSupabaseConfigured()) {
          setFeedback(feedback, 'error', getConfigurationError());
          return;
        }
        const emailRedirectTo = new URL('login.html?confirmed=1', window.location.href).href;
        const apiRes = await postAuthApi('/api/auth/resend-verification', { email, emailRedirectTo });
        if (apiRes) {
          if (!apiRes.ok || !apiRes.json || !apiRes.json.ok) {
            throw new Error((apiRes.json && apiRes.json.error && apiRes.json.error.message) || 'Could not resend verification email.');
          }
        } else {
          const supabase = getSupabaseClient();
          if (!supabase || !supabase.auth) throw new Error(getConfigurationError());
          const { error } = await supabase.auth.resend({
            type: 'signup',
            email,
            options: { emailRedirectTo }
          });
          if (error) throw error;
        }
        setFeedback(feedback, 'success', `Confirmation email resent to ${email}. Please check your inbox and spam folder.`);
      } catch (err) {
        setFeedback(feedback, 'error', mapSupabaseAuthError(err));
      } finally {
        resendBtn.disabled = false;
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (resendBtn) resendBtn.classList.add('hidden');
    let valid = true;

    const emailValue = emailInput ? emailInput.value.trim() : '';
    const passwordValue = passInput ? passInput.value : '';

    if (!isValidEmail(emailValue)) {
      setFieldError(emailInput, emailErr, 'Please enter a valid student email address.');
      valid = false;
    } else {
      setFieldError(emailInput, emailErr, '');
    }

    if (!passwordValue) {
      setFieldError(passInput, passErr, 'Please enter your password.');
      valid = false;
    } else {
      setFieldError(passInput, passErr, '');
    }

    if (!valid) {
      setFeedback(feedback, 'error', 'Please fix the highlighted fields above.');
      return;
    }

    isSubmitting = true;
    setButtonLoading(submitBtn, true, 'Signing In...', 'Sign In');
    setFeedback(feedback, '', '');

    try {
      await startupPromise;
      await ensureSupabaseInitialized();

      if (!isSupabaseConfigured()) {
        throw new Error(getConfigurationError());
      }

      const supabase = getSupabaseClient();
      const apiRes = await postAuthApi('/api/auth/login', { email: emailValue, password: passwordValue });
      let session = null;
      let user = null;
      let profile = null;
      let role = 'student';

      if (apiRes) {
        if (!apiRes.ok || !apiRes.json || !apiRes.json.ok) {
          const msg = (apiRes.json && apiRes.json.error && apiRes.json.error.message) || 'Authentication failed.';
          if (resendBtn && apiRes.json && apiRes.json.unverified) {
            resendBtn.classList.remove('hidden');
          }
          throw new Error(msg);
        }
        session = apiRes.json.session;
        user = apiRes.json.user;
        profile = apiRes.json.profile || null;
        role = apiRes.json.role || (profile && profile.role) || '';

        if (supabase && supabase.auth && session && session.access_token && session.refresh_token) {
          await supabase.auth.setSession({
            access_token: session.access_token,
            refresh_token: session.refresh_token
          });
        }

        if (supabase && user && user.id && (!profile || !role)) {
          const resolved = await resolveUserRoleAndProfile(supabase, user.id, profile, role);
          profile = resolved.profile;
          role = resolved.role;
        }
      } else {
        if (!supabase || !supabase.auth) {
          throw new Error('Authentication client failed to initialize. Reload the page and ensure local Supabase configuration is reachable.');
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: emailValue,
          password: passwordValue
        });
        if (error) throw error;
        if (!data || !data.session || !data.session.user) {
          throw new Error('No active session was returned. Please verify your email and try again.');
        }
        session = data.session;
        user = data.session.user;

        const resolved = await resolveUserRoleAndProfile(supabase, user.id);
        profile = resolved.profile;
        role = resolved.role;

        if (profile && profile.account_status === 'suspended') {
          await supabase.auth.signOut();
          throw new Error('Your account is currently suspended. Contact an administrator.');
        }
        await recordLoginEvent(supabase, user, role);
      }

      if (profile && profile.account_status === 'suspended') {
        if (supabase && supabase.auth) await supabase.auth.signOut().catch(() => {});
        throw new Error('Your account is currently suspended. Contact an administrator.');
      }

      role = role || (profile && profile.role) || 'student';

      try {
        if (rememberCheckbox && rememberCheckbox.checked) {
          localStorage.setItem(REMEMBER_EMAIL_STORAGE_KEY, emailValue);
        } else {
          localStorage.removeItem(REMEMBER_EMAIL_STORAGE_KEY);
        }
      } catch (_) {
        // Ignore storage errors
      }

      clearLocalAccountifyState();
      const targetUrl = resolvePostLoginRedirect(role, params);
      setFeedback(
        feedback,
        'success',
        role === 'admin'
          ? 'Administrator signed in! Redirecting to Admin Dashboard...'
          : 'Signed in successfully! Redirecting to your Student Dashboard...'
      );
      window.location.replace(targetUrl);
    } catch (err) {
      const message = mapSupabaseAuthError(err);
      setFeedback(feedback, 'error', message);
      if (resendBtn && String((err && err.message) || '').toLowerCase().includes('email not confirmed')) {
        resendBtn.classList.remove('hidden');
      }
    } finally {
      isSubmitting = false;
      setButtonLoading(submitBtn, false, 'Signing In...', 'Sign In');
    }
  });
}

/**
 * Initializes register.html with Supabase signUp(), confirm password, and metadata storage.
 */
function initRegisterPage() {
  const form = document.getElementById('registerForm');
  if (!form || form.dataset.registerBound === '1') return;
  form.dataset.registerBound = '1';

  const nameInput = document.getElementById('regName');
  const emailInput = document.getElementById('regEmail');
  const passInput = document.getElementById('regPassword');
  const confirmInput = document.getElementById('regConfirmPassword');
  const collegeInput = document.getElementById('regCollege');
  const categoryInput = document.getElementById('regCategory');
  const degreeInput = document.getElementById('regDegree');
  const yearInput = document.getElementById('regYear');
  const deptInput = document.getElementById('regDepartment');
  const semesterInput = document.getElementById('regSemester');
  const feedback = document.getElementById('registerFeedback');
  const submitBtn = document.getElementById('registerSubmitBtn');

  if (submitBtn) submitBtn.disabled = false;
  wirePasswordStrengthMeter('regPassword', 'regStrengthMeter', 'regStrengthLabel');

  const startupPromise = (async () => {
    try {
      await ensureSupabaseInitialized();
      const ready = await verifyStartupBackendOrShowError(feedback);
      if (ready && isSupabaseConfigured()) {
        const supabase = getSupabaseClient();
        if (supabase && supabase.auth) {
          const { data } = await supabase.auth.getSession();
          if (data && data.session) {
            window.location.replace('dashboard.html');
          }
        }
      }
    } catch (_) {
      // Non-blocking startup initialization
    }
  })();

  let isSubmitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const strength = evaluatePasswordStrength(passInput.value);
    const checks = [
      [nameInput, 'regNameError', nameInput.value.trim().length >= 2, 'Enter your full name (minimum 2 characters).'],
      [emailInput, 'regEmailError', isValidEmail(emailInput.value), 'Enter a valid email address.'],
      [passInput, 'regPasswordError', strength.meetsMinimum, 'Password must be at least 8 characters and include uppercase, lowercase, and a number.'],
      [confirmInput, 'regConfirmPasswordError', Boolean(confirmInput.value) && confirmInput.value === passInput.value, 'Passwords do not match.'],
      [collegeInput, 'regCollegeError', collegeInput.value.trim().length >= 2, 'Enter your school, college, or firm name.'],
      [categoryInput, 'regCategoryError', !categoryInput || Boolean(categoryInput.value), 'Select your learner category.'],
      [degreeInput, 'regDegreeError', Boolean(degreeInput.value), 'Select your course or qualification.'],
      [yearInput, 'regYearError', Boolean(yearInput.value), 'Select your current academic year.'],
      [deptInput, 'regDepartmentError', !deptInput || deptInput.value.trim().length >= 2, 'Enter your department (e.g., Commerce).'],
      [semesterInput, 'regSemesterError', !semesterInput || Boolean(semesterInput.value), 'Select your current semester.']
    ];

    let valid = true;
    checks.forEach(([el, errId, condition, msg]) => {
      const errEl = document.getElementById(errId);
      setFieldError(el, errEl, condition ? '' : msg);
      if (!condition) valid = false;
    });

    if (!valid) {
      setFeedback(feedback, 'error', 'Please complete all required registration fields accurately.');
      return;
    }

    isSubmitting = true;
    setButtonLoading(submitBtn, true, 'Creating Account...', 'Create Account');
    setFeedback(feedback, '', '');

    try {
      await startupPromise;
      await ensureSupabaseInitialized();
      if (!isSupabaseConfigured()) {
        throw new Error(getConfigurationError());
      }

      const supabase = getSupabaseClient();
      const email = emailInput.value.trim();
      const password = passInput.value;
      const currentLang = (window.AccountifyI18n && window.AccountifyI18n.getLanguage()) || 'en';
      const emailRedirectTo = new URL('login.html?confirmed=1', window.location.href).href;

      const apiRes = await postAuthApi('/api/auth/register', {
        fullName: nameInput.value.trim(),
        email,
        password,
        confirmPassword: confirmInput.value,
        collegeName: collegeInput.value.trim(),
        degree: degreeInput.value,
        department: deptInput ? deptInput.value.trim() : '',
        academicYear: yearInput.value,
        currentSemester: semesterInput ? semesterInput.value : '',
        preferredLanguage: currentLang,
        emailRedirectTo
      });

      if (apiRes) {
        if (!apiRes.ok || !apiRes.json || !apiRes.json.ok) {
          throw new Error((apiRes.json && apiRes.json.error && apiRes.json.error.message) || 'Registration failed.');
        }
        if (apiRes.json.session && supabase && apiRes.json.session.access_token) {
          await supabase.auth.setSession({
            access_token: apiRes.json.session.access_token,
            refresh_token: apiRes.json.session.refresh_token
          });
          clearLocalAccountifyState();
          setFeedback(feedback, 'success', 'Account and student profile created! Redirecting to your dashboard...');
          window.location.replace('dashboard.html');
          return;
        }
      } else {
        const metadata = {
          full_name: nameInput.value.trim(),
          college_name: collegeInput.value.trim(),
          learner_category: categoryInput ? categoryInput.value : 'college',
          degree: degreeInput.value,
          department: deptInput ? deptInput.value.trim() : '',
          academic_year: yearInput.value,
          current_semester: semesterInput ? semesterInput.value : '',
          preferred_language: currentLang
        };

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: metadata, emailRedirectTo }
        });

        if (error) throw error;

        if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setFeedback(
            feedback,
            'info',
            'An account with this email may already exist. Try signing in or resetting your password.'
          );
          return;
        }

        if (data && data.session) {
          clearLocalAccountifyState();
          setFeedback(feedback, 'success', 'Account and student profile created! Redirecting to your dashboard...');
          window.location.replace('dashboard.html');
          return;
        }
      }

      form.reset();
      const meter = document.getElementById('regStrengthMeter');
      const label = document.getElementById('regStrengthLabel');
      if (meter) meter.dataset.strength = 'none';
      if (label) label.textContent = 'Use 8+ chars with uppercase, lowercase, and a number.';

      setFeedback(
        feedback,
        'success',
        `Account created for ${email}! Email confirmation is enabled — please check your inbox and verify your email before logging in.`
      );
    } catch (err) {
      setFeedback(feedback, 'error', mapSupabaseAuthError(err));
    } finally {
      isSubmitting = false;
      setButtonLoading(submitBtn, false, 'Creating Account...', 'Create Account');
    }
  });
}

/**
 * Initializes forgot-password.html with resetPasswordForEmail().
 */
function initForgotPasswordPage() {
  const form = document.getElementById('forgotPasswordForm');
  if (!form || form.dataset.forgotBound === '1') return;
  form.dataset.forgotBound = '1';

  const emailInput = document.getElementById('forgotEmail');
  const emailErr = document.getElementById('forgotEmailError');
  const feedback = document.getElementById('forgotFeedback');
  const submitBtn = document.getElementById('forgotSubmitBtn');

  if (submitBtn) submitBtn.disabled = false;

  const startupPromise = (async () => {
    try {
      await ensureSupabaseInitialized();
      await verifyStartupBackendOrShowError(feedback);
    } catch (_) {
      // Ignore startup probe errors
    }
  })();

  let isSubmitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!isValidEmail(emailInput.value)) {
      setFieldError(emailInput, emailErr, 'Please enter a valid registered student email address.');
      setFeedback(feedback, 'error', 'Please enter a valid email address.');
      return;
    }
    setFieldError(emailInput, emailErr, '');

    isSubmitting = true;
    setButtonLoading(submitBtn, true, 'Sending Reset Link...', 'Send Password Reset Link');
    setFeedback(feedback, '', '');

    try {
      await startupPromise;
      await ensureSupabaseInitialized();
      if (!isSupabaseConfigured()) {
        throw new Error(getConfigurationError());
      }

      const email = emailInput.value.trim();
      const redirectTo = new URL('reset-password.html', window.location.href).href;
      const apiRes = await postAuthApi('/api/auth/forgot-password', { email, redirectTo });

      if (apiRes) {
        if (!apiRes.ok || !apiRes.json || !apiRes.json.ok) {
          throw new Error((apiRes.json && apiRes.json.error && apiRes.json.error.message) || 'Password reset request failed.');
        }
      } else {
        const supabase = getSupabaseClient();
        if (!supabase || !supabase.auth) throw new Error(getConfigurationError());
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) throw error;
      }

      setFeedback(
        feedback,
        'success',
        `If an account exists for ${email}, a password reset link has been sent. Please check your inbox and spam folder.`
      );
    } catch (err) {
      setFeedback(feedback, 'error', mapSupabaseAuthError(err));
    } finally {
      isSubmitting = false;
      setButtonLoading(submitBtn, false, 'Sending Reset Link...', 'Send Password Reset Link');
    }
  });
}

/**
 * Initializes reset-password.html and handles Supabase recovery links.
 */
function initResetPasswordPage() {
  const form = document.getElementById('resetPasswordForm');
  if (!form || form.dataset.resetBound === '1') return;
  form.dataset.resetBound = '1';

  const newPassInput = document.getElementById('resetNewPassword');
  const confirmPassInput = document.getElementById('resetConfirmPassword');
  const newPassErr = document.getElementById('resetNewPasswordError');
  const confirmPassErr = document.getElementById('resetConfirmPasswordError');
  const feedback = document.getElementById('resetFeedback');
  const submitBtn = document.getElementById('resetSubmitBtn');
  const recoveryStatusBanner = document.getElementById('recoveryStatusBanner');
  const requestNewLinkWrap = document.getElementById('requestNewLinkWrap');

  wirePasswordStrengthMeter('resetNewPassword', 'resetStrengthMeter', 'resetStrengthLabel');

  let recoveryReady = false;
  let activeSupabase = null;
  let isSubmitting = false;

  function enableRecoveryForm(message) {
    recoveryReady = true;
    if (submitBtn) submitBtn.disabled = false;
    if (requestNewLinkWrap) requestNewLinkWrap.classList.add('hidden');
    if (recoveryStatusBanner && message) {
      recoveryStatusBanner.className = 'form-feedback visible info';
      recoveryStatusBanner.textContent = message;
    }
  }

  function showInvalidRecovery(message) {
    recoveryReady = false;
    if (submitBtn) submitBtn.disabled = true;
    if (requestNewLinkWrap) requestNewLinkWrap.classList.remove('hidden');
    if (recoveryStatusBanner) {
      recoveryStatusBanner.className = 'form-feedback visible error';
      recoveryStatusBanner.textContent = message;
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting || !recoveryReady || !activeSupabase || !activeSupabase.auth) return;

    const strength = evaluatePasswordStrength(newPassInput.value);
    let valid = true;

    if (!strength.meetsMinimum) {
      setFieldError(
        newPassInput,
        newPassErr,
        'Password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      valid = false;
    } else {
      setFieldError(newPassInput, newPassErr, '');
    }

    if (!confirmPassInput.value || confirmPassInput.value !== newPassInput.value) {
      setFieldError(confirmPassInput, confirmPassErr, 'Passwords do not match.');
      valid = false;
    } else {
      setFieldError(confirmPassInput, confirmPassErr, '');
    }

    if (!valid) {
      setFeedback(feedback, 'error', 'Please fix the highlighted password fields.');
      return;
    }

    isSubmitting = true;
    setButtonLoading(submitBtn, true, 'Updating Password...', 'Update Password');
    setFeedback(feedback, '', '');

    try {
      const { error } = await activeSupabase.auth.updateUser({
        password: newPassInput.value
      });
      if (error) throw error;

      setFeedback(
        feedback,
        'success',
        'Password updated successfully! Redirecting to sign in with your new password...'
      );

      await activeSupabase.auth.signOut();
      setTimeout(() => {
        window.location.replace('login.html?reset=1');
      }, 900);
    } catch (err) {
      setFeedback(feedback, 'error', mapSupabaseAuthError(err));
    } finally {
      isSubmitting = false;
      setButtonLoading(submitBtn, false, 'Updating Password...', 'Update Password');
    }
  });

  (async () => {
    try {
      await ensureSupabaseInitialized();
      if (!isSupabaseConfigured()) {
        setFeedback(feedback, 'error', getConfigurationError());
        if (submitBtn) submitBtn.disabled = true;
        return;
      }

      const supabase = getSupabaseClient();
      activeSupabase = supabase;
      if (!supabase || !supabase.auth) {
        showInvalidRecovery('Authentication client could not initialize. Please reload the page.');
        return;
      }

      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const urlError = searchParams.get('error_description') || hashParams.get('error_description');

      if (urlError) {
        showInvalidRecovery(`Recovery link error: ${urlError}`);
        return;
      }

      supabase.auth.onAuthStateChange((event, session) => {
        if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session) {
          enableRecoveryForm('Recovery link verified. Enter and confirm your new password below.');
        }
      });

      const { data } = await supabase.auth.getSession();
      if (data && data.session) {
        enableRecoveryForm('Recovery session verified. Choose a strong new password below.');
      } else if (!searchParams.has('code') && !hashParams.has('access_token')) {
        showInvalidRecovery('No active password reset session found. Please request a fresh reset link from Forgot Password.');
      } else {
        setTimeout(async () => {
          if (recoveryReady) return;
          const retry = await supabase.auth.getSession();
          if (retry.data && retry.data.session) {
            enableRecoveryForm('Recovery link verified. Enter and confirm your new password below.');
          } else {
            showInvalidRecovery('This password reset link is invalid or has expired. Please request a new reset email.');
          }
        }, 1200);
      }
    } catch (err) {
      showInvalidRecovery(mapSupabaseAuthError(err));
    }
  })();
}

/**
 * Initializes admin-login.html with Supabase Auth + strict profiles.role === 'admin' check.
 * Never hardcodes passwords anywhere in frontend code.
 */
function initAdminLoginPage() {
  const form = document.getElementById('adminLoginForm');
  if (!form || form.dataset.adminBound === '1') return;
  form.dataset.adminBound = '1';

  const emailInput = document.getElementById('adminEmail');
  const passInput = document.getElementById('adminPassword');
  const emailErr = document.getElementById('adminEmailError');
  const passErr = document.getElementById('adminPasswordError');
  const feedback = document.getElementById('adminLoginFeedback');
  const submitBtn = document.getElementById('adminLoginSubmitBtn');

  if (submitBtn) submitBtn.disabled = false;

  const startupPromise = (async () => {
    try {
      await ensureSupabaseInitialized();
      const ready = await verifyStartupBackendOrShowError(feedback);

      if (ready && isSupabaseConfigured()) {
        const supabase = getSupabaseClient();
        if (supabase && supabase.auth) {
          const { data } = await supabase.auth.getSession();
          if (data && data.session && data.session.user) {
            const { role } = await resolveUserRoleAndProfile(supabase, data.session.user.id);
            if (role === 'admin') {
              window.location.replace('admin.html');
              return;
            }
            setFeedback(
              feedback,
              'error',
              `Signed in as ${data.session.user.email} (student role). Administrator role is required to enter Admin Dashboard.`
            );
          }
        }
      }
    } catch (_) {
      // Never block form binding if startup check fails
    }
  })();

  let isSubmitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    let valid = true;
    const email = emailInput ? emailInput.value.trim() : '';
    const passwordValue = passInput ? passInput.value : '';

    if (!isValidEmail(email)) {
      setFieldError(emailInput, emailErr, 'Enter a valid administrator email address.');
      valid = false;
    } else {
      setFieldError(emailInput, emailErr, '');
    }

    if (!passwordValue) {
      setFieldError(passInput, passErr, 'Enter your administrator password.');
      valid = false;
    } else {
      setFieldError(passInput, passErr, '');
    }

    if (!valid) {
      setFeedback(feedback, 'error', 'Please fill in both email and password.');
      return;
    }

    isSubmitting = true;
    setButtonLoading(submitBtn, true, 'Verifying Admin Role...', 'Verify & Open Admin Dashboard');
    setFeedback(feedback, '', '');

    try {
      await startupPromise;
      await ensureSupabaseInitialized();
      if (!isSupabaseConfigured()) {
        throw new Error(getConfigurationError());
      }

      const supabase = getSupabaseClient();
      const apiRes = await postAuthApi('/api/auth/admin-login', { email, password: passwordValue });

      if (apiRes) {
        if (!apiRes.ok || !apiRes.json || !apiRes.json.ok) {
          throw new Error((apiRes.json && apiRes.json.error && apiRes.json.error.message) || 'Administrator verification failed.');
        }
        const session = apiRes.json.session;
        if (supabase && supabase.auth && session && session.access_token && session.refresh_token) {
          await supabase.auth.setSession({
            access_token: session.access_token,
            refresh_token: session.refresh_token
          });
        }
        setFeedback(feedback, 'success', 'Administrator verified! Opening Admin Dashboard...');
        window.location.replace('admin.html');
        return;
      }

      if (!supabase || !supabase.auth) {
        throw new Error('Authentication client failed to initialize. Please reload the page.');
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: passwordValue
      });
      if (error) throw error;
      if (!data || !data.session || !data.session.user) {
        throw new Error('Authentication did not return a valid session.');
      }

      const { profile: resolvedProf, role: resolvedRole } = await resolveUserRoleAndProfile(supabase, data.session.user.id);

      if (resolvedRole !== 'admin') {
        await supabase.auth.signOut();
        setFeedback(
          feedback,
          'error',
          `Access Denied: ${email} does not have administrator privileges in Supabase. Students cannot access the Admin Dashboard.`
        );
        return;
      }

      if (resolvedProf && resolvedProf.account_status === 'suspended') {
        await supabase.auth.signOut();
        setFeedback(feedback, 'error', 'Administrator account is suspended.');
        return;
      }

      const { error: rpcErr } = await supabase.rpc('admin_get_platform_stats');
      if (rpcErr && /forbidden|permission|denied/i.test(String(rpcErr.message || ''))) {
        await supabase.auth.signOut();
        setFeedback(
          feedback,
          'error',
          'Server role verification failed. Only active administrators verified in PostgreSQL may sign in here.'
        );
        return;
      }

      await recordLoginEvent(supabase, data.session.user, 'admin');
      setFeedback(feedback, 'success', 'Administrator verified! Opening Admin Dashboard...');
      window.location.replace('admin.html');
    } catch (err) {
      setFeedback(feedback, 'error', mapSupabaseAuthError(err));
    } finally {
      isSubmitting = false;
      setButtonLoading(submitBtn, false, 'Verifying Admin Role...', 'Verify & Open Admin Dashboard');
    }
  });
}

function bootAuthFlows() {
  if (window.AccountifyUI && typeof window.AccountifyUI.initPasswordToggles === 'function') {
    window.AccountifyUI.initPasswordToggles();
  }
  initLoginPage();
  initAdminLoginPage();
  initRegisterPage();
  initForgotPasswordPage();
  initResetPasswordPage();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootAuthFlows, { once: true });
} else {
  bootAuthFlows();
}
