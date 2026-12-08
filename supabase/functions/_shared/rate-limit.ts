/**
 * Accountify AI — Request Throttling & Daily Usage Quota Enforcement
 * Combines:
 * 1. In-memory sliding-window burst throttling per authenticated user
 * 2. Persistent PostgreSQL `public.ai_usage` counting for per-minute and 24-hour limits
 */

export type AiRequestType =
  | 'ai-tutor'
  | 'ai-accounting-solver'
  | 'ai-question-scanner'
  | 'ai-error-detective'
  | 'ai-practice-evaluator'
  | 'ai-exam-evaluator'
  | 'ai-paper-extractor';

export interface RateLimitDecision {
  allowed: boolean;
  status?: number;
  code?: string;
  message?: string;
  retryAfterSeconds?: number;
  usageId?: string | null;
  remainingMinute?: number;
  remainingDaily?: number;
  dailyLimit?: number;
}

export interface RateLimitConfig {
  perMinuteLimit: number;
  freeDailyLimit: number;
  premiumDailyLimit: number;
}

const DEFAULT_LIMITS: Record<AiRequestType, RateLimitConfig> = {
  'ai-tutor': { perMinuteLimit: 10, freeDailyLimit: 60, premiumDailyLimit: 300 },
  'ai-accounting-solver': { perMinuteLimit: 8, freeDailyLimit: 50, premiumDailyLimit: 250 },
  'ai-question-scanner': { perMinuteLimit: 6, freeDailyLimit: 30, premiumDailyLimit: 150 },
  'ai-error-detective': { perMinuteLimit: 8, freeDailyLimit: 50, premiumDailyLimit: 250 },
  'ai-practice-evaluator': { perMinuteLimit: 10, freeDailyLimit: 60, premiumDailyLimit: 300 },
  'ai-exam-evaluator': { perMinuteLimit: 8, freeDailyLimit: 40, premiumDailyLimit: 250 },
  'ai-paper-extractor': { perMinuteLimit: 4, freeDailyLimit: 20, premiumDailyLimit: 100 }
};

// Per-isolate burst window guard (defense-in-depth alongside ai_usage table)
const memoryBurstBuckets = new Map<string, number[]>();

export function checkMemoryBurstLimit(
  userId: string,
  maxPerMinute: number,
  nowMs = Date.now()
): { allowed: boolean; retryAfterSeconds: number; count: number } {
  const windowStart = nowMs - 60_000;
  const existing = (memoryBurstBuckets.get(userId) || []).filter((ts) => ts > windowStart);

  if (existing.length >= maxPerMinute) {
    const oldest = existing[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + 60_000 - nowMs) / 1000));
    memoryBurstBuckets.set(userId, existing);
    return { allowed: false, retryAfterSeconds, count: existing.length };
  }

  existing.push(nowMs);
  memoryBurstBuckets.set(userId, existing);
  return { allowed: true, retryAfterSeconds: 0, count: existing.length };
}

export function resetMemoryBurstBucketsForTest(): void {
  memoryBurstBuckets.clear();
}

export interface UsageStoreAdapter {
  getProfileTier(userId: string): Promise<{ isPremiumOrAdmin: boolean }>;
  countRecentUsage(userId: string, sinceIso: string): Promise<{ count: number; error: string | null }>;
  insertUsage(row: {
    user_id: string;
    request_type: AiRequestType;
    status: string;
    language: string;
  }): Promise<{ id: string | null }>;
  updateUsageStatus(id: string, status: string): Promise<void>;
}

export function createSupabaseUsageStore(client: {
  from(table: string): unknown;
} | null): UsageStoreAdapter | null {
  if (!client) return null;

  return {
    async getProfileTier(userId: string) {
      try {
        // deno-lint-ignore no-explicit-any
        const q = (client as any)
          .from('profiles')
          .select('role, subscription_tier, subscription_status')
          .eq('id', userId)
          .maybeSingle();
        const { data } = await q;
        if (!data) return { isPremiumOrAdmin: false };
        const isPremiumOrAdmin =
          data.role === 'admin' ||
          (data.subscription_tier === 'premium' && data.subscription_status === 'active');
        return { isPremiumOrAdmin };
      } catch {
        return { isPremiumOrAdmin: false };
      }
    },

    async countRecentUsage(userId: string, sinceIso: string) {
      try {
        // deno-lint-ignore no-explicit-any
        const { count, error } = await (client as any)
          .from('ai_usage')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .neq('status', 'rate_limited')
          .gte('created_at', sinceIso);

        if (error) {
          return { count: 0, error: error.message || 'Usage query failed' };
        }
        return { count: Number(count || 0), error: null };
      } catch (err) {
        return { count: 0, error: err instanceof Error ? err.message : 'Usage query failed' };
      }
    },

    async insertUsage(row) {
      try {
        // deno-lint-ignore no-explicit-any
        const { data, error } = await (client as any)
          .from('ai_usage')
          .insert(row)
          .select('id')
          .single();
        if (error || !data?.id) return { id: null };
        return { id: String(data.id) };
      } catch {
        return { id: null };
      }
    },

    async updateUsageStatus(id: string, status: string) {
      if (!id) return;
      try {
        // deno-lint-ignore no-explicit-any
        await (client as any).from('ai_usage').update({ status }).eq('id', id);
      } catch {
        // Best-effort status update
      }
    }
  };
}

export async function enforceRateLimit(params: {
  userId: string;
  requestType: AiRequestType;
  language: 'en' | 'ta';
  store: UsageStoreAdapter | null;
  nowMs?: number;
  limitsOverride?: Partial<RateLimitConfig>;
}): Promise<RateLimitDecision> {
  const nowMs = params.nowMs ?? Date.now();
  const baseLimits = DEFAULT_LIMITS[params.requestType];
  const limits: RateLimitConfig = {
    perMinuteLimit: params.limitsOverride?.perMinuteLimit ?? baseLimits.perMinuteLimit,
    freeDailyLimit: params.limitsOverride?.freeDailyLimit ?? baseLimits.freeDailyLimit,
    premiumDailyLimit: params.limitsOverride?.premiumDailyLimit ?? baseLimits.premiumDailyLimit
  };

  // 1. Fast in-memory burst throttle
  const burst = checkMemoryBurstLimit(params.userId, limits.perMinuteLimit, nowMs);
  if (!burst.allowed) {
    return {
      allowed: false,
      status: 429,
      code: 'RATE_LIMITED',
      retryAfterSeconds: burst.retryAfterSeconds,
      message:
        params.language === 'ta'
          ? `அதிக கோரிக்கைகள் அனுப்பப்பட்டுள்ளன. தயவுசெய்து ${burst.retryAfterSeconds} வினாடிகள் கழித்து மீண்டும் முயற்சிக்கவும்.`
          : `Too many AI requests in a short window. Please wait ${burst.retryAfterSeconds} seconds and try again.`
    };
  }

  if (!params.store) {
    return {
      allowed: true,
      usageId: null,
      remainingMinute: Math.max(0, limits.perMinuteLimit - burst.count),
      remainingDaily: limits.freeDailyLimit,
      dailyLimit: limits.freeDailyLimit
    };
  }

  // 2. Persistent DB per-minute & 24h checks
  const oneMinuteAgoIso = new Date(nowMs - 60_000).toISOString();
  const oneDayAgoIso = new Date(nowMs - 86_400_000).toISOString();

  const [tierInfo, minuteCheck, dailyCheck] = await Promise.all([
    params.store.getProfileTier(params.userId),
    params.store.countRecentUsage(params.userId, oneMinuteAgoIso),
    params.store.countRecentUsage(params.userId, oneDayAgoIso)
  ]);

  const dailyLimit = tierInfo.isPremiumOrAdmin ? limits.premiumDailyLimit : limits.freeDailyLimit;

  if (!minuteCheck.error && minuteCheck.count >= limits.perMinuteLimit) {
    return {
      allowed: false,
      status: 429,
      code: 'RATE_LIMITED',
      retryAfterSeconds: 45,
      dailyLimit,
      remainingDaily: Math.max(0, dailyLimit - dailyCheck.count),
      message:
        params.language === 'ta'
          ? 'நிமிட வரம்பு நிறைவடைந்தது. 45 வினாடிகள் கழித்து மீண்டும் முயற்சிக்கவும்.'
          : 'Per-minute AI request limit reached. Please wait ~45 seconds before sending another request.'
    };
  }

  if (!dailyCheck.error && dailyCheck.count >= dailyLimit) {
    return {
      allowed: false,
      status: 429,
      code: 'DAILY_QUOTA_EXCEEDED',
      retryAfterSeconds: 3600,
      dailyLimit,
      remainingDaily: 0,
      message:
        params.language === 'ta'
          ? `இன்றைய ${dailyLimit} AI கோரிக்கை வரம்பு நிறைவடைந்துள்ளது. நாளை மீண்டும் தொடரவும்.`
          : `Daily AI usage limit (${dailyLimit} requests) reached. Please try again tomorrow or upgrade your plan.`
    };
  }

  const inserted = await params.store.insertUsage({
    user_id: params.userId,
    request_type: params.requestType,
    status: 'pending',
    language: params.language
  });

  return {
    allowed: true,
    usageId: inserted.id,
    remainingMinute: Math.max(0, limits.perMinuteLimit - (minuteCheck.count + 1)),
    remainingDaily: Math.max(0, dailyLimit - (dailyCheck.count + 1)),
    dailyLimit
  };
}
