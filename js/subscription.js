/**
 * Accountify AI — Free & Premium Entitlement & Payment-Ready Checkout Architecture
 * Never fabricates payment success; requires verified backend webhook/Edge Function activation.
 */

import { getSupabaseClient, isSupabaseConfigured } from './supabase-config.js';

export const PAYMENT_BACKEND_CONFIG = {
  // Replace with your deployed Supabase Edge Function URL for Stripe / Razorpay checkout creation
  CREATE_CHECKOUT_URL: 'YOUR_CREATE_CHECKOUT_EDGE_FUNCTION_URL',
  CURRENCY: 'INR',
  PLANS: [
    {
      code: 'free',
      name_en: 'Free Student Tier',
      name_ta: 'இலவச மாணவர் திட்டம்',
      priceLabel: '₹0 / Forever',
      features_en: [
        'Selected subject notes (2 & 5 Marks)',
        'Basic & core accounting formulas',
        'Selected English & Tamil video lessons',
        'Topic & unit practice tests',
        'Basic Accounting Lab calculators (Journal, Ledger, Trial Balance, Depreciation)'
      ],
      features_ta: [
        'தேர்ந்தெடுக்கப்பட்ட 2 & 5 மதிப்பெண் குறிப்புகள்',
        'அடிப்படைக் கணக்கியல் சூத்திரங்கள்',
        'தேர்ந்தெடுக்கப்பட்ட தமிழ் & ஆங்கிலக் காணொளிகள்',
        'பாட வாரியான பயிற்சித் தேர்வுகள்',
        'அடிப்படை கணக்கியல் ஆய்வகக் கருவிகள்'
      ]
    },
    {
      code: 'premium_semester',
      name_en: 'Premium Semester Pass',
      name_ta: 'பிரீமியம் பருவத் திட்டம்',
      priceLabel: '₹299 / Semester',
      features_en: [
        'Complete PDF & handwritten notes archive',
        '10 & 16-Mark University PYQ model solutions',
        'Full video courses across all 8 subjects',
        'Full-syllabus timed mock examinations',
        'Detailed topic-wise performance reports'
      ],
      features_ta: [
        'முழுமையான PDF & கையெழுத்து குறிப்புகள்',
        '10 & 16 மதிப்பெண் முந்தைய ஆண்டு வினாத் தீர்வுகள்',
        'அனைத்து 8 பாடங்களின் முழுமையான காணொளிகள்',
        'முழுப் பாடத்திட்ட மாதிரித் தேர்வுகள்',
        'விரிவான மதிப்பெண் & திறன் அறிக்கைகள்'
      ]
    }
  ]
};

export function hasPremiumAccess(authContext) {
  const profile = authContext && authContext.profile;
  if (!profile) return false;
  if (profile.role === 'admin') return true;
  return profile.subscription_tier === 'premium' && profile.subscription_status === 'active';
}

export function isAdminUser(authContext) {
  return Boolean(authContext && authContext.profile && authContext.profile.role === 'admin');
}

export function isPaymentGatewayConfigured() {
  const url = String(PAYMENT_BACKEND_CONFIG.CREATE_CHECKOUT_URL || '').trim();
  return /^https?:\/\/.+/.test(url) && !url.includes('YOUR_');
}

/**
 * Fetches the authenticated student's subscription record from public.subscriptions.
 */
export async function fetchOwnSubscription(userId) {
  if (!isSupabaseConfigured() || !userId) return null;
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('subscriptions')
    .select('id, plan_code, status, provider, verified_at, expires_at, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return null;
  return data;
}

/**
 * Payment-ready checkout initiator.
 * Never activates premium access client-side; requires verified server payment confirmation.
 */
export async function initiateVerifiedCheckout(planCode, authContext) {
  if (!authContext || !authContext.session) {
    return {
      ok: false,
      message: 'Please sign in before upgrading your account.'
    };
  }

  if (!isPaymentGatewayConfigured()) {
    return {
      ok: false,
      requiresBackendSetup: true,
      message:
        'Payment gateway verification endpoint is not configured yet. Premium access can ONLY be activated after verified payment confirmation from your Stripe/Razorpay Edge Function webhook—never simulated client-side.'
    };
  }

  try {
    const response = await fetch(PAYMENT_BACKEND_CONFIG.CREATE_CHECKOUT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authContext.session.access_token}`
      },
      body: JSON.stringify({
        planCode,
        successUrl: new URL('pricing.html?payment=pending_verification', window.location.href).href,
        cancelUrl: new URL('pricing.html?payment=cancelled', window.location.href).href
      })
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.checkoutUrl) {
      return {
        ok: false,
        message: payload.error || 'Unable to start payment checkout session. Please try again.'
      };
    }

    return {
      ok: true,
      checkoutUrl: payload.checkoutUrl
    };
  } catch (err) {
    return {
      ok: false,
      message: err && err.message ? err.message : 'Network error starting verified checkout.'
    };
  }
}
