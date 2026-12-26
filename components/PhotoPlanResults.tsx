import type { PhotoPick, PhotoPlan } from '@/lib/photo-plan-result';

function Pick({ pick, url, rank }: { pick: PhotoPick; url?: string; rank?: number }) {
  return (
    <li className="flex gap-4 border border-hair rounded-lg bg-inkraised p-4">
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="w-20 h-24 object-cover rounded shrink-0" />
      )}
      <div className="text-sm min-w-0">
        <p className="eyebrow text-mist mb-1">
          {rank !== undefined && <span className="text-brass">Post {rank} · </span>}
          Photo {pick.index + 1} · {pick.archetype}
        </p>
        <p className="text-bone/90 mb-1">{pick.description}</p>
        <p className="text-bone/60">{pick.reason}</p>
        {pick.caption && (
          <p className="text-bone/85 italic border-l-2 border-brass/50 pl-3 mt-2">{pick.caption}</p>
        )}
      </div>
    </li>
  );
}

export default function PhotoPlanResults({
  plan,
  previewUrls,
}: {
  plan: PhotoPlan;
  // Omitted for a saved plan: photos are never stored.
  previewUrls?: string[];
}) {
  const byIndex = new Map(plan.photos.map((p) => [p.index, p]));
  const only = (placement: PhotoPick['placement']) =>
    plan.photos.filter((p) => p.placement === placement);
  const highlights = only('highlight');

  const sections: { title: string; hint: string; picks: PhotoPick[]; ranked?: boolean }[] = [
    {
      title: 'Post to your grid',
      hint: 'In this order',
      picks: plan.gridOrder.flatMap((i) => byIndex.get(i) ?? []),
      ranked: true,
    },
    ...[...new Set(highlights.map((p) => p.highlightName ?? 'Unnamed'))].map((name) => ({
      title: `Highlight: ${name}`,
      hint: 'Save together',
      picks: highlights.filter((p) => (p.highlightName ?? 'Unnamed') === name),
    })),
    { title: 'Use as stories', hint: 'Good for a day', picks: only('story') },
    { title: 'Leave out', hint: "Don't post", picks: only('skip') },
  ];

  return (
    <div className="space-y-10">
      <p className="font-display text-xl leading-snug text-bone">{plan.summary}</p>
      {!previewUrls && (
        <p className="text-sm text-mist">
          We don&apos;t store photos, so they&apos;re described and numbered in the order you uploaded
          them.
        </p>
      )}
      {plan.unreviewedCount > 0 && (
        <p className="text-sm text-signal">
          {plan.unreviewedCount} photo{plan.unreviewedCount > 1 ? 's' : ''} couldn&apos;t be reviewed.
        </p>
      )}
      {sections
        .filter((section) => section.picks.length > 0)
        .map((section) => (
          <section key={section.title}>
            <div className="flex items-baseline justify-between gap-4 mb-4">
              <h2 className="font-display text-lg text-bone">{section.title}</h2>
              <span className="eyebrow text-mist">{section.hint}</span>
            </div>
            <ul className="space-y-3">
              {section.picks.map((pick, i) => (
                <Pick
                  key={pick.index}
                  pick={pick}
                  url={previewUrls?.[pick.index]}
                  rank={section.ranked ? i + 1 : undefined}
                />
              ))}
            </ul>
          </section>
        ))}
      {plan.stillMissing.length > 0 && (
        <section className="border border-hair rounded-lg bg-inkraised p-6">
          <h2 className="font-display text-lg text-bone mb-2">Still worth taking</h2>
          <p className="text-sm text-bone/60 mb-3">
            Photo types that neither these picks nor your latest audit cover.
          </p>
          <ul className="text-sm text-bone/85 space-y-1">
            {plan.stillMissing.map((type) => (
              <li key={type} className="flex gap-2">
                <span className="text-brass">·</span>
                <span>{type}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
