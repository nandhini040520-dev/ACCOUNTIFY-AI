/**
 * Accountify AI — Protected Page Session Guard & Optional Free Guest Mode (Phase 2)
 * - Strictly redirects unauthenticated users on protected pages (dashboard, profile, admin, etc.)
 * - Supports data-allow-guest="true" on Free Learning Tools (notes, formulas, videos, tests, lab)
 *   so visitors can still use Free educational tools even before configuring Supabase.
 */

import {
  ensureSupabaseInitialized,
  getSupabaseClient,
  isSupabaseConfigured,
  clearLocalAccountifyState
} from './supabase-config.js';
import { fetchOwnProfile, updateOwnProfile } from './profile.js';

function redirectToLogin(reason, requiresAdmin = false) {
  const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
  const currentSearch = window.location.search || '';
  const target = `${currentPage}${currentSearch}`;
  const params = new URLSearchParams();
  if (reason) params.set('reason', reason);
  if (target && !target.startsWith('login.html') && !target.startsWith('admin-login.html')) {
    params.set('redirect', target);
  }
  const loginPage = requiresAdmin ? 'admin-login.html' : 'login.html';
  window.location.replace(`${loginPage}?${params.toString()}`);
}

function revealPage(authContext) {
  window.AccountifyAuthContext = authContext;
  document.body.classList.remove('auth-pending');
  const gateOverlay = document.getElementById('authGateOverlay');
  if (gateOverlay) {
    gateOverlay.classList.add('hidden');
  }
  if (window.AccountifyUI && typeof window.AccountifyUI.refreshShellAuth === 'function') {
    window.AccountifyUI.refreshShellAuth(authContext);
  }
  window.dispatchEvent(new CustomEvent('accountify:auth-ready', { detail: authContext }));
}

async function guardProtectedPage() {
  const allowGuest = document.body.getAttribute('data-allow-guest') === 'true';
  const requiresAdmin = document.body.getAttribute('data-require-admin') === 'true';

  await ensureSupabaseInitialized();

  if (!isSupabaseConfigured()) {
    if (allowGuest && !requiresAdmin) {
      revealPage({ session: null, user: null, profile: null, role: 'guest', isAdmin: false, isGuest: true, signOut: null });
      return;
    }
    redirectToLogin('config', requiresAdmin);
    return;
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    if (allowGuest && !requiresAdmin) {
      revealPage({ session: null, user: null, profile: null, role: 'guest', isAdmin: false, isGuest: true, signOut: null });
      return;
    }
    redirectToLogin('config', requiresAdmin);
    return;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    const session = data && data.session;

    if (error || !session || !session.user) {
      if (allowGuest && !requiresAdmin) {
        revealPage({ session: null, user: null, profile: null, role: 'guest', isAdmin: false, isGuest: true, signOut: null });
        return;
      }
      redirectToLogin('auth_required', requiresAdmin);
      return;
    }

    // Never trust unvalidated local storage session user alone; confirm JWT via Auth server (`getUser`)
    let verifiedUser = session.user;
    if (supabase.auth && typeof supabase.auth.getUser === 'function') {
      const { data: userData, error: userErr } = await supabase.auth.getUser(session.access_token);
      if (userErr || !userData || !userData.user) {
        await supabase.auth.signOut().catch(() => {});
        clearLocalAccountifyState();
        if (allowGuest && !requiresAdmin) {
          revealPage({ session: null, user: null, profile: null, role: 'guest', isAdmin: false, isGuest: true, signOut: null });
          return;
        }
        redirectToLogin('auth_required', requiresAdmin);
        return;
      }
      verifiedUser = userData.user;
    }

    const profile = await fetchOwnProfile(verifiedUser, session);

    if (profile && profile.account_status === 'suspended') {
      await supabase.auth.signOut().catch(() => {});
      clearLocalAccountifyState();
      redirectToLogin('suspended', requiresAdmin);
      return;
    }

    const resolvedRole = (profile && profile.role) || 'student';
    const isAdmin = resolvedRole === 'admin';

    async function signOut() {
      try {
        await supabase.auth.signOut();
      } finally {
        clearLocalAccountifyState();
        try {
          sessionStorage.removeItem('accountify_lang_manual_override');
        } catch (_) {
          // Ignore
        }
        window.location.replace(requiresAdmin ? 'admin-login.html?logged_out=1' : 'login.html?logged_out=1');
      }
    }

    const authContext = {
      session,
      user: verifiedUser,
      profile,
      role: resolvedRole,
      isAdmin,
      isGuest: false,
      signOut
    };

    if (window.AccountifyI18n && profile && profile.preferred_language) {
      let manualOverride = null;
      try {
        manualOverride = sessionStorage.getItem('accountify_lang_manual_override');
      } catch (_) {
        manualOverride = null;
      }
      if (!manualOverride && profile.preferred_language !== window.AccountifyI18n.getLanguage()) {
        window.AccountifyI18n.setLanguage(profile.preferred_language, { silent: true, persistToDb: false });
      }
    }

    window.addEventListener('accountify:language-changed', async (e) => {
      const detail = e.detail || {};
      try {
        sessionStorage.setItem('accountify_lang_manual_override', '1');
      } catch (_) {
        // Ignore
      }
      if (detail.persistToDb === false || !profile || profile.profileMissingInDb) return;
      try {
        const { data: updated } = await updateOwnProfile(verifiedUser.id, {
          preferred_language: detail.language
        });
        if (updated) {
          authContext.profile = { ...authContext.profile, ...updated };
        }
      } catch (_) {
        // Non-blocking preference save
      }
    });

    if (requiresAdmin && !isAdmin) {
      const deniedPanel = document.getElementById('adminAccessDenied');
      const adminWorkspace = document.getElementById('adminWorkspace');
      if (adminWorkspace) adminWorkspace.classList.add('hidden');
      if (deniedPanel) deniedPanel.classList.remove('hidden');
    }

    revealPage(authContext);

    if (typeof supabase.auth.onAuthStateChange === 'function') {
      supabase.auth.onAuthStateChange((event, nextSession) => {
        if (event === 'SIGNED_OUT' || !nextSession) {
          clearLocalAccountifyState();
          window.location.replace(requiresAdmin ? 'admin-login.html?logged_out=1' : 'login.html?logged_out=1');
        } else {
          authContext.session = nextSession;
          if (nextSession.user) authContext.user = nextSession.user;
        }
      });
    }
  } catch (_) {
    if (allowGuest && !requiresAdmin) {
      revealPage({ session: null, user: null, profile: null, role: 'guest', isAdmin: false, isGuest: true, signOut: null });
      return;
    }
    redirectToLogin('auth_required', requiresAdmin);
  }
}

guardProtectedPage();
