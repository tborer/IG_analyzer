import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUserId } from '@/lib/auth';
import { listAudits } from '@/lib/audits';
import { formatCreatedAt } from '@/lib/dates';
import { listPhotoPlans } from '@/lib/photo-plans';
import DashboardNav from '@/components/DashboardNav';

export const metadata: Metadata = {
  title: 'Past audits',
};

const ROW =
  'border border-hair rounded-lg bg-inkraised p-4 flex items-center justify-between gap-4';

export default async function HistoryPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect('/login');

  const [audits, photoPlans] = await Promise.all([listAudits(userId), listPhotoPlans(userId)]);

  return (
    <main className="max-w-4xl mx-auto px-6 py-12 sm:py-16">
      <DashboardNav />
      <p className="eyebrow text-brass mb-3">History</p>
      <h1 className="font-display text-3xl mb-10">Past audits</h1>

      {audits.length === 0 ? (
        <p className="text-sm text-mist">
          No audits yet.{' '}
          <Link href="/dashboard" className="text-brass hover:underline">
            Run your first one
          </Link>
          .
        </p>
      ) : (
        <ul className="space-y-3">
          {audits.map((a) => (
            <li key={a.id}>
              <Link
                href={`/dashboard/history/${a.id}`}
                className={`${ROW} hover:border-brass/50 transition-colors`}
              >
                <div>
                  <p className="text-sm text-bone/90">{a.result?.headline ?? 'Audit'}</p>
                  <p className="text-xs text-mist mt-1">{formatCreatedAt(a.createdAt)}</p>
                </div>
                {a.result && (
                  <span className="font-mono text-brass text-lg shrink-0">
                    {Math.round(a.result.overallScore)}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {photoPlans.length > 0 && (
        <>
          <h2 className="font-display text-2xl mt-14 mb-6">Photo plans</h2>
          <ul className="space-y-3">
            {photoPlans.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/dashboard/photos/${p.id}`}
                  className={`${ROW} hover:border-brass/50 transition-colors`}
                >
                  <div>
                    <p className="text-sm text-bone/90">{p.result?.summary ?? 'Photo plan'}</p>
                    <p className="text-xs text-mist mt-1">{formatCreatedAt(p.createdAt)}</p>
                  </div>
                  <span className="eyebrow text-mist shrink-0">
                    {p.photoCount} photo{p.photoCount === 1 ? '' : 's'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
