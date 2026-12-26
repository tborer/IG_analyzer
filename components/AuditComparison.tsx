import type { AuditComparison as Comparison, ScoreChange } from '@/lib/audit-compare';

const TREND_CLASS = { up: 'text-moss', down: 'text-signal', same: 'text-mist', unknown: 'text-mist' };

function trendLabel({ trend, delta }: ScoreChange): string {
  if (trend === 'unknown') return 'Not in both audits';
  if (trend === 'same') return 'About the same';
  return `${delta! > 0 ? '+' : '−'}${Math.abs(delta!)}`;
}

function ChangeList({ title, items, mark }: { title: string; items: string[]; mark: 'up' | 'down' }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className={`eyebrow mb-2 ${TREND_CLASS[mark]}`}>{title}</h3>
      <ul className="text-sm text-bone/85 space-y-1">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className={TREND_CLASS[mark]}>{mark === 'up' ? '+' : '−'}</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AuditComparison({ comparison }: { comparison: Comparison }) {
  const { scores, improved, regressed, caveats } = comparison;
  return (
    <div className="space-y-6">
      {caveats.map((caveat) => (
        <p key={caveat} className="text-sm text-bone/85 border-l-2 border-brass/50 pl-4">
          {caveat}
        </p>
      ))}
      <table className="w-full text-sm">
        <thead>
          <tr className="eyebrow text-mist text-left">
            <th className="font-normal pb-2">Score</th>
            <th className="font-normal pb-2 text-right">Before</th>
            <th className="font-normal pb-2 text-right">After</th>
            <th className="font-normal pb-2 text-right">Change</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hair">
          {scores.map((score) => (
            <tr key={score.label}>
              <td className="py-2 text-bone/90">{score.label}</td>
              <td className="py-2 text-right font-mono text-bone/60">{score.before ?? '–'}</td>
              <td className="py-2 text-right font-mono text-bone">{score.after ?? '–'}</td>
              <td className={`py-2 pl-3 text-right ${TREND_CLASS[score.trend]}`}>
                {trendLabel(score)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ChangeList title="Better than before" items={improved} mark="up" />
      <ChangeList title="Slipped" items={regressed} mark="down" />
      {improved.length === 0 && regressed.length === 0 && (
        <p className="text-sm text-mist">
          No fixes or new problems stood out between these two audits.
        </p>
      )}
    </div>
  );
}
