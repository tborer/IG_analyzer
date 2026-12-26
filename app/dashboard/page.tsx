import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUserId } from '@/lib/auth';
import { query } from '@/lib/db';
import { buildActionPlan, getPlanStatus } from '@/lib/action-plan';
import { getCompletedPlanItems, listAudits } from '@/lib/audits';
import { getTokenBalance } from '@/lib/rate-limit';
import DashboardNav from '@/components/DashboardNav';
import UploadForm from '@/components/UploadForm';
import VerifyEmailBanner from '@/components/VerifyEmailBanner';

export const metadata: Metadata = {
  title: 'New audit',
};

export default async function DashboardPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect('/login');

  const rows = await query<{ email_verified_at: string | null }>(
    'select email_verified_at from users where id = ?',
    [userId]
  );
  const isVerified = Boolean(rows[0]?.email_verified_at);
  const tokenBalance = await getTokenBalance(userId);
  const [latest] = await listAudits(userId, 1);
  const planItems = latest?.result ? buildActionPlan(latest.result) : [];
  const planStatus =
    planItems.length > 0
      ? getPlanStatus(planItems, await getCompletedPlanItems(latest.id), latest.createdAt)
      : null;
  const verificationEnabled = process.env.ENABLE_EMAIL_VERIFICATION === 'true';
  const otherPlatformsEnabled = process.env.ENABLE_OTHER_PLATFORMS === 'true';

  return (
    <main className="max-w-4xl mx-auto px-6 py-12 sm:py-16">
      <DashboardNav />
      {verificationEnabled && !isVerified && <VerifyEmailBanner />}
      {planStatus && (
        <Link
          href={`/dashboard/history/${latest.id}`}
          className="flex items-center justify-between gap-4 border border-hair rounded-lg bg-inkraised p-4 mb-10 hover:border-brass/50 transition-colors"
        >
          <span>
            <span className="block text-sm text-bone/90">
              Your plan: {planStatus.done} of {planStatus.total} done
            </span>
            <span className="block text-xs text-mist mt-1">
              {planStatus.readyToReaudit
                ? 'Time for a new audit to see what changed.'
                : `Week ${planStatus.currentWeek} of 4`}
            </span>
          </span>
          <span className="text-sm text-brass shrink-0">Open plan →</span>
        </Link>
      )}
      <p className="eyebrow text-brass mb-3">New audit</p>
      <h1 className="font-display text-3xl mb-3">Let&apos;s look at your profile.</h1>
      <p className="eyebrow text-mist mb-10">
        {tokenBalance} audit{tokenBalance === 1 ? '' : 's'} remaining this period
      </p>
      <UploadForm otherPlatformsEnabled={otherPlatformsEnabled} />
    </main>
  );
}
