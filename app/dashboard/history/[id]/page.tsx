import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import ActionPlan from '@/components/ActionPlan';
import AuditComparison from '@/components/AuditComparison';
import AuditResults from '@/components/AuditResults';
import DashboardNav from '@/components/DashboardNav';
import { buildActionPlan } from '@/lib/action-plan';
import { compareAudits } from '@/lib/audit-compare';
import { getAudit, getCompletedPlanItems, listEarlierAudits } from '@/lib/audits';
import { getCurrentUserId } from '@/lib/auth';
import { formatCreatedAt } from '@/lib/dates';

export const metadata: Metadata = {
  title: 'Saved audit',
};

export default async function SavedAuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ compare?: string | string[] }>;
}) {
  const userId = await getCurrentUserId();
  if (!userId) redirect('/login');

  const { id } = await params;
  const { compare } = await searchParams;
  const audit = await getAudit(userId, id);
  if (!audit) notFound();

  const [completed, earlier] = await Promise.all([
    getCompletedPlanItems(audit.id),
    listEarlierAudits(userId, audit.id),
  ]);
  // Defaults to the audit just before this one.
  const baseline = earlier.find((a) => a.id === compare) ?? earlier[0];

  return (
    <main className="max-w-4xl mx-auto px-6 py-12 sm:py-16">
      <DashboardNav />
      <Link href="/dashboard/history" className="eyebrow text-mist hover:text-brass mb-6 inline-block">
        ← All audits
      </Link>
      <p className="eyebrow text-brass mb-3">Saved audit</p>
      <h1 className="font-display text-3xl mb-10">{formatCreatedAt(audit.createdAt)}</h1>

      {!audit.result ? (
        <p className="text-sm text-mist">This audit is in an old format that can&apos;t be opened.</p>
      ) : (
        <div className="space-y-10">
          <ActionPlan
            auditId={audit.id}
            createdAt={audit.createdAt}
            items={buildActionPlan(audit.result)}
            initialCompleted={completed}
          />

          {baseline?.result && (
            <section className="border border-hair rounded-lg bg-inkraised p-6">
              <h2 className="font-display text-lg text-bone mb-4">What changed</h2>
              {earlier.length > 1 ? (
                <form className="flex flex-wrap items-center gap-3 mb-6 text-sm">
                  <label htmlFor="compare" className="text-bone/60">
                    Compared with
                  </label>
                  <select
                    id="compare"
                    name="compare"
                    key={baseline.id}
                    defaultValue={baseline.id}
                    className="max-w-full bg-ink border border-hair rounded-lg px-3 py-2 text-bone"
                  >
                    {earlier.map((a) => (
                      <option key={a.id} value={a.id}>
                        {formatCreatedAt(a.createdAt)} (score {Math.round(a.result!.overallScore)})
                      </option>
                    ))}
                  </select>
                  <button className="px-4 py-2 border border-hair rounded-lg hover:border-brass/50 transition-colors">
                    Compare
                  </button>
                </form>
              ) : (
                <p className="text-sm text-bone/60 mb-6">
                  Compared with your audit from {formatCreatedAt(baseline.createdAt)}
                </p>
              )}
              <AuditComparison comparison={compareAudits(baseline.result, audit.result)} />
            </section>
          )}

          <AuditResults result={audit.result} />
        </div>
      )}
    </main>
  );
}
