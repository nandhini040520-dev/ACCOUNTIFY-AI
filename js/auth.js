/**
 * Accountify AI — Supabase Authentication Flows (Phase 2)
 * Powers register.html, login.html, forgot-password.html, and reset-password.html.
 */

import {
  getSupabaseClient,
  isSupabaseConfigured,
  getConfigurationError,
  saveRuntimeSupabaseConfig,
  testSupabaseConnection,
  REMEMBER_EMAIL_STORAGE_KEY,
  clearLocalAccountifyState
} from './supabase-config.js';

function initRuntimeSupabaseSetup(configBanner, feedbackEl) {
  const urlInput = document.getElementById('cfgSupabaseUrl');
  const keyInput = document.getElementById('cfgSupabaseKey');
  const saveBtn = document.getElementById('cfgSaveConnectBtn');
  if (!saveBtn || !urlInput || !keyInput) return;

  saveBtn.addEventListener('click', async () => {
    const saveRes = saveRuntimeSupabaseConfig(urlInput.value, keyInput.value);
    if (!saveRes.ok) {
      setFeedback(feedbackEl, 'error', saveRes.error);
      return;
    }

    setButtonLoading(saveBtn, true, 'Testing Connection...', 'Save & Connect Supabase');
    const conn = await testSupabaseConnection();
    setButtonLoading(saveBtn, false, 'Testing Connection...', 'Save & Connect Supabase');

    if (!conn.ok) {
      setFeedback(feedbackEl, 'error', conn.message);
      return;
    }

    if (configBanner) configBanner.classList.add('hidden');
    setFeedback(
      feedbackEl,
      'success',
      `${conn.message} (Make sure you also ran supabase/schema.sql in your Supabase SQL Editor.)`
    );
  });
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
 * Initializes login.html with Supabase signInWithPassword() and session auto-redirect.
 */
async function initLoginPage() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  const emailInput = document.getElementById('loginEmail');
  const passInput = document.getElementById('loginPassword');
  const rememberCheckbox = document.getElementById('rememberMe');
  const emailErr = document.getElementById('loginEmailError');
  const passErr = document.getElementById('loginPasswordError');
  const feedback = document.getElementById('loginFeedback');
  const submitBtn = document.getElementById('loginSubmitBtn');
  const configBanner = document.getElementById('supabaseConfigBanner');
  const resendBtn = document.getElementById('resendConfirmBtn');

  const params = new URLSearchParams(window.location.search);
  const redirectTarget = getSafeRedirectTarget(params.get('redirect'));
  const reason = params.get('reason');

  // Restore remembered email hint if saved
  try {
    const savedEmail = localStorage.getItem(REMEMBER_EMAIL_STORAGE_KEY);
    if (savedEmail && emailInput) {
      emailInput.value = savedEmail;
      if (rememberCheckbox) rememberCheckbox.checked = true;
    }
  } catch (_) {
    // Ignore storage access errors
  }

  initRuntimeSupabaseSetup(configBanner, feedback);

  if (!isSupabaseConfigured()) {
    if (configBanner) configBanner.classList.remove('hidden');
    if (reason === 'config') {
      setFeedback(feedback, 'info', getConfigurationError());
    }
  } else {
    // If already authenticated, send student straight to destination
    const supabase = getSupabaseClient();
    const { data } = await supabase.auth.getSession();
    if (data && data.session) {
      window.location.replace(redirectTarget);
      return;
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

  let isSubmitting = false;

  if (resendBtn) {
    resendBtn.addEventListener('click', async () => {
      const email = emailInput.value.trim();
      if (!isValidEmail(email)) {
        setFieldError(emailInput, emailErr, 'Enter your registered email above before resending confirmation.');
        return;
      }
      if (!isSupabaseConfigured()) {
        setFeedback(feedback, 'error', getConfigurationError());
        return;
      }
      resendBtn.disabled = true;
      try {
        const supabase = getSupabaseClient();
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email,
          options: {
            emailRedirectTo: new URL('login.html?confirmed=1', window.location.href).href
          }
        });
        if (error) throw error;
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

    if (!isValidEmail(emailInput.value)) {
      setFieldError(emailInput, emailErr, 'Please enter a valid student email address.');
      valid = false;
    } else {
      setFieldError(emailInput, emailErr, '');
    }

    if (!passInput.value) {
      setFieldError(passInput, passErr, 'Please enter your password.');
      valid = false;
    } else {
      setFieldError(passInput, passErr, '');
    }

    if (!valid) {
      setFeedback(feedback, 'error', 'Please fix the highlighted fields above.');
      return;
    }

    if (!isSupabaseConfigured()) {
      setFeedback(feedback, 'error', getConfigurationError());
      return;
    }

    isSubmitting = true;
    setButtonLoading(submitBtn, true, 'Signing In...', 'Sign In');
    setFeedback(feedback, '', '');

    try {
      const supabase = getSupabaseClient();
      const email = emailInput.value.trim();
      const password = passInput.value;

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      if (!data || !data.session) {
        throw new Error('No active session was returned. Please verify your email and try again.');
      }

      try {
        if (rememberCheckbox && rememberCheckbox.checked) {
          localStorage.setItem(REMEMBER_EMAIL_STORAGE_KEY, email);
        } else {
          localStorage.removeItem(REMEMBER_EMAIL_STORAGE_KEY);
        }
      } catch (_) {
        // Ignore storage errors
      }

      clearLocalAccountifyState();
      const { data: prof } = await supabase
        .from('profiles')
        .select('role, account_status')
        .eq('id', data.session.user.id)
        .maybeSingle();

      if (prof && prof.account_status === 'suspended') {
        await supabase.auth.signOut();
        throw new Error('Your account is currently suspended. Contact an administrator.');
      }

      await recordLoginEvent(supabase, data.session.user, (prof && prof.role) || 'student');
      setFeedback(feedback, 'success', 'Signed in successfully! Redirecting to your Student Dashboard...');

      window.location.replace(redirectTarget);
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
async function initRegisterPage() {
  const form = document.getElementById('registerForm');
  if (!form) return;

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
  const configBanner = document.getElementById('supabaseConfigBanner');

  wirePasswordStrengthMeter('regPassword', 'regStrengthMeter', 'regStrengthLabel');
  initRuntimeSupabaseSetup(configBanner, feedback);

  if (!isSupabaseConfigured()) {
    if (configBanner) configBanner.classList.remove('hidden');
  } else {
    const supabase = getSupabaseClient();
    const { data } = await supabase.auth.getSession();
    if (data && data.session) {
      window.location.replace('dashboard.html');
      return;
    }
  }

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

    if (!isSupabaseConfigured()) {
      setFeedback(feedback, 'error', getConfigurationError());
      return;
    }

    isSubmitting = true;
    setButtonLoading(submitBtn, true, 'Creating Account...', 'Create Account');
    setFeedback(feedback, '', '');

    try {
      const supabase = getSupabaseClient();
      const email = emailInput.value.trim();
      const password = passInput.value;
      const currentLang = (window.AccountifyI18n && window.AccountifyI18n.getLanguage()) || 'en';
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
        options: {
          data: metadata,
          emailRedirectTo: new URL('login.html?confirmed=1', window.location.href).href
        }
      });

      if (error) throw error;

      // Supabase returns empty identities when email confirmation is enabled and account already exists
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
  if (!form) return;

  const emailInput = document.getElementById('forgotEmail');
  const emailErr = document.getElementById('forgotEmailError');
  const feedback = document.getElementById('forgotFeedback');
  const submitBtn = document.getElementById('forgotSubmitBtn');
  const configBanner = document.getElementById('supabaseConfigBanner');

  if (!isSupabaseConfigured() && configBanner) {
    configBanner.classList.remove('hidden');
  }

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

    if (!isSupabaseConfigured()) {
      setFeedback(feedback, 'error', getConfigurationError());
      return;
    }

    isSubmitting = true;
    setButtonLoading(submitBtn, true, 'Sending Reset Link...', 'Send Password Reset Link');
    setFeedback(feedback, '', '');

    try {
      const supabase = getSupabaseClient();
      const email = emailInput.value.trim();
      const redirectTo = new URL('reset-password.html', window.location.href).href;

      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;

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
async function initResetPasswordPage() {
  const form = document.getElementById('resetPasswordForm');
  if (!form) return;

  const newPassInput = document.getElementById('resetNewPassword');
  const confirmPassInput = document.getElementById('resetConfirmPassword');
  const newPassErr = document.getElementById('resetNewPasswordError');
  const confirmPassErr = document.getElementById('resetConfirmPasswordError');
  const feedback = document.getElementById('resetFeedback');
  const submitBtn = document.getElementById('resetSubmitBtn');
  const recoveryStatusBanner = document.getElementById('recoveryStatusBanner');
  const requestNewLinkWrap = document.getElementById('requestNewLinkWrap');
  const configBanner = document.getElementById('supabaseConfigBanner');

  wirePasswordStrengthMeter('resetNewPassword', 'resetStrengthMeter', 'resetStrengthLabel');

  if (!isSupabaseConfigured()) {
    if (configBanner) configBanner.classList.remove('hidden');
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  const supabase = getSupabaseClient();
  let recoveryReady = false;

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

  // Check for explicit error parameters returned by Supabase in query or hash
  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const urlError = searchParams.get('error_description') || hashParams.get('error_description');

  if (urlError) {
    showInvalidRecovery(`Recovery link error: ${urlError}`);
    return;
  }

  // Listen for recovery auth event fired during URL token/code exchange
  supabase.auth.onAuthStateChange((event, session) => {
    if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session) {
      enableRecoveryForm('Recovery link verified. Enter and confirm your new password below.');
    }
  });

  // Also check if Supabase already established the recovery session during client initialization
  const { data } = await supabase.auth.getSession();
  if (data && data.session) {
    enableRecoveryForm('Recovery session verified. Choose a strong new password below.');
  } else if (!searchParams.has('code') && !hashParams.has('access_token')) {
    showInvalidRecovery('No active password reset session found. Please request a fresh reset link from Forgot Password.');
  } else {
    // Allow brief window for PKCE code exchange to finish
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

  let isSubmitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting || !recoveryReady) return;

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
      const { error } = await supabase.auth.updateUser({
        password: newPassInput.value
      });
      if (error) throw error;

      setFeedback(
        feedback,
        'success',
        'Password updated successfully! Redirecting to sign in with your new password...'
      );

      await supabase.auth.signOut();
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
}

/**
 * Initializes admin-login.html with Supabase Auth + strict profiles.role === 'admin' check.
 * Never hardcodes passwords anywhere in frontend code.
 */
async function initAdminLoginPage() {
  const form = document.getElementById('adminLoginForm');
  if (!form) return;

  const emailInput = document.getElementById('adminEmail');
  const passInput = document.getElementById('adminPassword');
  const emailErr = document.getElementById('adminEmailError');
  const passErr = document.getElementById('adminPasswordError');
  const feedback = document.getElementById('adminLoginFeedback');
  const submitBtn = document.getElementById('adminLoginSubmitBtn');
  const configBanner = document.getElementById('supabaseConfigBanner');

  initRuntimeSupabaseSetup(configBanner, feedback);

  if (!isSupabaseConfigured()) {
    if (configBanner) configBanner.classList.remove('hidden');
  } else {
    const supabase = getSupabaseClient();
    const { data } = await supabase.auth.getSession();
    if (data && data.session) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.session.user.id)
        .maybeSingle();
      if (prof && prof.role === 'admin') {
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

  let isSubmitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    let valid = true;
    const email = emailInput.value.trim();
    if (!isValidEmail(email)) {
      setFieldError(emailInput, emailErr, 'Enter a valid administrator email address.');
      valid = false;
    } else {
      setFieldError(emailInput, emailErr, '');
    }

    if (!passInput.value) {
      setFieldError(passInput, passErr, 'Enter your administrator password.');
      valid = false;
    } else {
      setFieldError(passInput, passErr, '');
    }

    if (!valid) {
      setFeedback(feedback, 'error', 'Please fill in both email and password.');
      return;
    }

    if (!isSupabaseConfigured()) {
      setFeedback(feedback, 'error', getConfigurationError());
      return;
    }

    isSubmitting = true;
    setButtonLoading(submitBtn, true, 'Verifying Admin Role...', 'Verify & Open Admin Dashboard');
    setFeedback(feedback, '', '');

    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: passInput.value
      });
      if (error) throw error;
      if (!data || !data.session || !data.session.user) {
        throw new Error('Authentication did not return a valid session.');
      }

      const { data: prof, error: profErr } = await supabase
        .from('profiles')
        .select('role, account_status')
        .eq('id', data.session.user.id)
        .maybeSingle();

      if (profErr || !prof || prof.role !== 'admin') {
        await supabase.auth.signOut();
        setFeedback(
          feedback,
          'error',
          `Access Denied: ${email} does not have administrator privileges in Supabase. Students cannot access the Admin Dashboard.`
        );
        return;
      }

      // Secondary server-side verification via SECURITY DEFINER RPC (public.is_admin())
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

      if (prof.account_status === 'suspended') {
        await supabase.auth.signOut();
        setFeedback(feedback, 'error', 'Administrator account is suspended.');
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

// Initialize matching auth view automatically
if (window.AccountifyUI && typeof window.AccountifyUI.initPasswordToggles === 'function') {
  window.AccountifyUI.initPasswordToggles();
}
initLoginPage();
initAdminLoginPage();
initRegisterPage();
initForgotPasswordPage();
initResetPasswordPage();
