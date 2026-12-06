/**
 * Accountify AI — Protected Page Session Guard & Optional Free Guest Mode (Phase 2)
 * - Strictly redirects unauthenticated users on protected pages (dashboard, profile, admin, etc.)
 * - Supports data-allow-guest="true" on Free Learning Tools (notes, formulas, videos, tests, lab)
 *   so visitors can still use Free educational tools even before configuring Supabase.
 */

import { getSupabaseClient, isSupabaseConfigured, clearLocalAccountifyState } from './supabase-config.js';
import { fetchOwnProfile, updateOwnProfile } from './profile.js';

function redirectToLogin(reason) {
  const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
  const currentSearch = window.location.search || '';
  const target = `${currentPage}${currentSearch}`;
  const params = new URLSearchParams();
  if (reason) params.set('reason', reason);
  if (target && !target.startsWith('login.html')) {
    params.set('redirect', target);
  }
  window.location.replace(`login.html?${params.toString()}`);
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

  if (!isSupabaseConfigured()) {
    if (allowGuest && !requiresAdmin) {
      revealPage({ session: null, user: null, profile: null, isGuest: true, signOut: null });
      return;
    }
    redirectToLogin('config');
    return;
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    if (allowGuest && !requiresAdmin) {
      revealPage({ session: null, user: null, profile: null, isGuest: true, signOut: null });
      return;
    }
    redirectToLogin('config');
    return;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    const session = data && data.session;

    if (error || !session || !session.user) {
      if (allowGuest && !requiresAdmin) {
        revealPage({ session: null, user: null, profile: null, isGuest: true, signOut: null });
        return;
      }
      redirectToLogin('auth_required');
      return;
    }

    const profile = await fetchOwnProfile(session.user);

    if (profile && profile.account_status === 'suspended') {
      await supabase.auth.signOut();
      clearLocalAccountifyState();
      redirectToLogin('suspended');
      return;
    }

    async function signOut() {
      try {
        await supabase.auth.signOut();
      } finally {
        clearLocalAccountifyState();
        window.location.replace('login.html?logged_out=1');
      }
    }

    const authContext = {
      session,
      user: session.user,
      profile,
      isGuest: false,
      signOut
    };

    if (window.AccountifyI18n && profile && profile.preferred_language) {
      let localLang = null;
      try {
        localLang = localStorage.getItem('accountify_lang_v1');
      } catch (_) {
        localLang = null;
      }
      if (!localLang) {
        window.AccountifyI18n.setLanguage(profile.preferred_language, { silent: true, persistToDb: false });
      }
    }

    window.addEventListener('accountify:language-changed', async (e) => {
      const detail = e.detail || {};
      if (detail.persistToDb === false || !profile || profile.profileMissingInDb) return;
      try {
        const { data: updated } = await updateOwnProfile(session.user.id, {
          preferred_language: detail.language
        });
        if (updated) {
          authContext.profile = { ...authContext.profile, ...updated };
        }
      } catch (_) {
        // Non-blocking preference save
      }
    });

    if (requiresAdmin && (!profile || profile.role !== 'admin')) {
      const deniedPanel = document.getElementById('adminAccessDenied');
      const adminWorkspace = document.getElementById('adminWorkspace');
      if (adminWorkspace) adminWorkspace.classList.add('hidden');
      if (deniedPanel) deniedPanel.classList.remove('hidden');
    }

    revealPage(authContext);

    supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'SIGNED_OUT' || !nextSession) {
        clearLocalAccountifyState();
        window.location.replace('login.html?logged_out=1');
      }
    });
  } catch (_) {
    if (allowGuest && !requiresAdmin) {
      revealPage({ session: null, user: null, profile: null, isGuest: true, signOut: null });
      return;
    }
    redirectToLogin('auth_required');
  }
}

guardProtectedPage();
