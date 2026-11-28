/**
 * Single source of truth for plan limits on the client.
 * firestore.rules enforces the same numbers — change both together.
 */

export type CampaignPlan = 'free' | 'basic' | 'pro' | 'enterprise';
export type PaidPlan = 'basic' | 'pro';

export const CAMPAIGN_PLAN_LIMITS: Record<CampaignPlan, { downloadLimit: number | null; expiryDays: number | null; price: number }> = {
    free: { downloadLimit: 200, expiryDays: 30, price: 0 },
    basic: { downloadLimit: 400, expiryDays: null, price: 29 },
    pro: { downloadLimit: 800, expiryDays: null, price: 99 },
    enterprise: { downloadLimit: null, expiryDays: null, price: 0 },
};

const PLAN_RANK: Record<CampaignPlan, number> = { free: 0, basic: 1, pro: 2, enterprise: 3 };

/** Returns whichever plan is higher, so approving a Basic credit never downgrades a Pro user. */
export const higherPlan = (a: string | undefined, b: CampaignPlan): CampaignPlan => {
    const current = (a && a in PLAN_RANK ? a : 'free') as CampaignPlan;
    return PLAN_RANK[current] >= PLAN_RANK[b] ? current : b;
};

/** Older credits were created before Basic existed and have no plan field: they are Pro. */
export const creditPlan = (data: { plan?: string }): PaidPlan => (data.plan === 'basic' ? 'basic' : 'pro');

/** Bootstrap admins. Only honoured when the sign-in provider has verified the email. */
export const ADMIN_EMAILS = ['admin@campaigo.com', 'ihsanmohammed320@gmail.com'];
