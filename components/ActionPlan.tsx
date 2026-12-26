'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getPlanStatus, type PlanItem } from '@/lib/action-plan';

export default function ActionPlan({
  auditId,
  createdAt,
  items,
  initialCompleted,
}: {
  auditId: string;
  createdAt: string;
  items: PlanItem[];
  initialCompleted: string[];
}) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [saving, setSaving] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (items.length === 0) return null;
  const status = getPlanStatus(items, completed, createdAt);
  const weeks = [...new Set(items.map((item) => item.week))];

  const mark = (key: string, done: boolean) =>
    setCompleted((prev) => (done ? [...prev, key] : prev.filter((k) => k !== key)));

  async function toggle(key: string, done: boolean) {
    setError(null);
    mark(key, done);
    setSaving((prev) => [...prev, key]);
    try {
      const res = await fetch(`/api/audits/${auditId}/plan`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemKey: key, done }),
      });
      if (!res.ok) throw new Error();
      router.refresh(); // keep the dashboard's progress card from going stale
    } catch {
      mark(key, !done);
      setError("That change didn't save. Try again.");
    } finally {
      setSaving((prev) => prev.filter((k) => k !== key));
    }
  }

  return (
    <section className="border border-hair rounded-lg bg-inkraised p-6">
      <div className="flex items-baseline justify-between gap-4 mb-3">
        <h2 className="font-display text-lg text-bone">Your 4-week plan</h2>
        <span className="eyebrow text-mist">
          {status.done} of {status.total} done
        </span>
      </div>
      <div className="h-1 rounded-full bg-hair overflow-hidden mb-6" aria-hidden="true">
        <div
          className="h-full bg-moss transition-all"
          style={{ width: `${(status.done / status.total) * 100}%` }}
        />
      </div>

      <div className="space-y-6">
        {weeks.map((week) => (
          <div key={week}>
            <h3 className="eyebrow text-brass mb-3">
              Week {week}
              {week === status.currentWeek && <span className="text-mist"> · this week</span>}
            </h3>
            <ul className="space-y-3">
              {items
                .filter((item) => item.week === week)
                .map((item) => {
                  const done = completed.includes(item.key);
                  return (
                    <li key={item.key}>
                      <label className="flex gap-3 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={done}
                          disabled={saving.includes(item.key)}
                          onChange={(e) => toggle(item.key, e.target.checked)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-moss"
                        />
                        <span>
                          <span className={done ? 'text-bone/50 line-through' : 'text-bone/90'}>
                            {item.title}
                          </span>
                          {item.detail && !done && (
                            <span className="block text-bone/60 mt-0.5">{item.detail}</span>
                          )}
                        </span>
                      </label>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </div>

      {error && (
        <p className="text-sm text-signal mt-4" role="alert">
          {error}
        </p>
      )}
      {status.readyToReaudit && (
        <p className="text-sm text-bone/90 border-t border-hair pt-4 mt-6">
          {status.done === status.total ? 'Every task is done. ' : 'Four weeks are up. '}
          <Link href="/dashboard" className="text-brass hover:underline">
            Run a new audit
          </Link>{' '}
          to see what changed.
        </p>
      )}
    </section>
  );
}
