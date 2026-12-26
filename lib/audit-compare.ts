import type { AuditResult } from './audit-result';

// Scores come from a model, so two runs over an identical profile can land a
// few points apart. Moves this small are shown as "about the same" rather
// than sold to the user as progress. A judgement call, not a measured bound.
export const NOISE_THRESHOLD = 3;

export type Trend = 'up' | 'down' | 'same' | 'unknown';

export type ScoreChange = {
  label: string;
  before: number | null;
  after: number | null;
  delta: number | null;
  trend: Trend;
};

export type AuditComparison = {
  scores: ScoreChange[];
  improved: string[];
  regressed: string[];
  caveats: string[];
};

const norm = (s: string) => s.trim().toLowerCase();

function change(label: string, before: number | null, after: number | null): ScoreChange {
  const b = before === null ? null : Math.round(before);
  const a = after === null ? null : Math.round(after);
  if (a === null || b === null) return { label, before: b, after: a, delta: null, trend: 'unknown' };
  const delta = a - b;
  const trend = Math.abs(delta) <= NOISE_THRESHOLD ? 'same' : delta > 0 ? 'up' : 'down';
  return { label, before: b, after: a, delta, trend };
}

function averagePhotoScore(result: AuditResult): number | null {
  if (result.photos.length === 0) return null;
  return result.photos.reduce((sum, p) => sum + p.score, 0) / result.photos.length;
}

export function compareAudits(before: AuditResult, after: AuditResult): AuditComparison {
  const scores = [
    change('Overall', before.overallScore, after.overallScore),
    change('Photos (average)', averagePhotoScore(before), averagePhotoScore(after)),
    change('Bio', before.bio?.score ?? null, after.bio?.score ?? null),
    change('Profile picture', before.avatar?.score ?? null, after.avatar?.score ?? null),
    change('Bio & header', before.profileHeader?.score ?? null, after.profileHeader?.score ?? null),
    change('Grid cohesion', before.gridCohesion?.score ?? null, after.gridCohesion?.score ?? null),
  ].filter((s) => s.before !== null || s.after !== null);

  const improved: string[] = [];
  const regressed: string[] = [];
  // Only facts visible in BOTH audits count: a section missing from one set
  // of screenshots says nothing about whether the profile changed.
  const flip = (was: boolean, is: boolean, good: string, bad: string) => {
    if (!was && is) improved.push(good);
    if (was && !is) regressed.push(bad);
  };

  const beforeTypes = new Map(
    before.photoArchetypeCoverage.map((a) => [norm(a.archetype), a.covered])
  );
  for (const type of after.photoArchetypeCoverage) {
    const was = beforeTypes.get(norm(type.archetype));
    if (was === undefined) continue;
    flip(
      was,
      type.covered,
      `New photo type covered: ${type.archetype}`,
      `Photo type no longer seen: ${type.archetype}`
    );
  }

  if (before.bio && after.bio) {
    const beforeFlags = new Map(before.bio.redFlags.map((f) => [norm(f.flag), f.present]));
    for (const flag of after.bio.redFlags) {
      const was = beforeFlags.get(norm(flag.flag));
      if (was === undefined) continue;
      flip(!was, !flag.present, `Removed from bio: ${flag.flag}`, `New in bio: ${flag.flag}`);
    }
  }
  if (before.avatar && after.avatar) {
    flip(
      before.avatar.identifiable,
      after.avatar.identifiable,
      'Profile picture now clearly shows you',
      'Profile picture no longer clearly shows you'
    );
  }
  if (before.displayName && after.displayName) {
    flip(
      before.displayName.usesRealName,
      after.displayName.usesRealName,
      'Display name now reads as a real name',
      'Display name no longer reads as a real name'
    );
  }

  const caveats: string[] = [];
  if (
    before.displayName &&
    after.displayName &&
    norm(before.displayName.value) !== norm(after.displayName.value)
  ) {
    caveats.push(
      `The display names differ ("${before.displayName.value}" and "${after.displayName.value}"). If these are two different profiles, this comparison won't mean much.`
    );
  }
  const seenBefore = new Map(before.profileCoverage.map((c) => [norm(c.aspect), c.covered]));
  const differing = after.profileCoverage
    .filter((c) => {
      const was = seenBefore.get(norm(c.aspect));
      return was !== undefined && was !== c.covered;
    })
    .map((c) => c.aspect);
  if (differing.length > 0) {
    caveats.push(
      `The two audits didn't see the same things (${differing.join(', ')}), so some changes may come from the screenshots rather than your profile.`
    );
  }

  return { scores, improved, regressed, caveats };
}
