import { NextResponse } from 'next/server';
import { canRunAudit, getEffectivePlan, getSubscriptionStatus } from './rate-limit';

/** The 429 to send when this user can't spend a token, or null if they can.
 * Shared by every route that spends one (audits and photo plans). */
export async function quotaDenial(userId: string): Promise<NextResponse | null> {
  const { allowed, reason } = await canRunAudit(userId);
  if (allowed) return null;

  // §4.11: a past_due user needs to know *why* they're blocked -- a
  // billing problem, not the free-tier wall -- distinctly from a free
  // user's generic upgrade nudge.
  if ((await getSubscriptionStatus(userId)) === 'past_due') {
    return NextResponse.json(
      {
        error:
          'There was a problem with your last payment. Update your billing details to keep your paid plan active.',
        billingIssue: true,
      },
      { status: 429 }
    );
  }
  if (reason === 'daily_cap') {
    return NextResponse.json(
      { error: "You've hit today's audit limit. Try again tomorrow." },
      { status: 429 }
    );
  }
  const plan = await getEffectivePlan(userId);
  return NextResponse.json(
    {
      error:
        plan === 'paid'
          ? "You've used all your tokens for this billing period. They refresh when your subscription renews."
          : "You've used your free token. Upgrade for 20 audits a month.",
      upgrade: plan !== 'paid',
    },
    { status: 429 }
  );
}
