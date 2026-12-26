import { describe, expect, it } from 'vitest';
import { buildActionPlan, getPlanStatus } from '@/lib/action-plan';
import { compareAudits } from '@/lib/audit-compare';
import { parseStoredAudit, type AuditResult } from '@/lib/audit-result';
import { PHOTO_ARCHETYPES } from '@/lib/anthropic';
import { normalizePhotoPlan, type RawPhotoPlan } from '@/lib/photo-picker';

function audit(overrides: Partial<AuditResult> = {}): AuditResult {
  const base = parseStoredAudit(JSON.stringify({ overallScore: 60, headline: 'h' }))!;
  return { ...base, ...overrides };
}
const bio = (score: number, present: boolean): AuditResult['bio'] => ({
  score,
  feedback: '',
  closestArchetype: '',
  rewriteSuggestion: '',
  redFlags: [{ flag: 'Quotes', present, note: '' }],
  link: null,
  emojiDensity: null,
});

describe('parseStoredAudit', () => {
  it('opens an old audit that lacks newer fields', () => {
    expect(audit()).toMatchObject({ actionPlan: [], topActions: [], bio: null });
  });

  it('returns null for malformed rows', () => {
    expect(parseStoredAudit('nope')).toBeNull();
    expect(parseStoredAudit('{}')).toBeNull();
    expect(parseStoredAudit(null)).toBeNull();
  });
});

describe('buildActionPlan', () => {
  it('orders by week, clamps bad weeks, and keeps keys tied to stored positions', () => {
    const item = (title: string, week: number) => ({ title, detail: '', week, category: 'Bio' });
    const plan = buildActionPlan(audit({ actionPlan: [item('late', 9), item('first', 0)] }));
    expect(plan.map((p) => [p.key, p.week, p.title])).toEqual([
      ['p1', 1, 'first'],
      ['p0', 4, 'late'],
    ]);
  });

  it('falls back to top actions over three weeks for older audits', () => {
    const plan = buildActionPlan(audit({ topActions: ['a', 'b', 'c', 'd'] }));
    expect(plan.map((p) => [p.key, p.week])).toEqual([
      ['a0', 1],
      ['a1', 1],
      ['a2', 2],
      ['a3', 3],
    ]);
  });
});

describe('getPlanStatus', () => {
  const items = buildActionPlan(audit({ topActions: ['a', 'b'] }));
  const at = (day: number) => Date.parse('2026-12-01T00:00:00Z') + day * 86_400_000;
  const status = (keys: string[], day: number) =>
    getPlanStatus(items, keys, '2026-12-01 00:00:00', at(day));

  it('tracks the week and ignores unknown keys', () => {
    expect(status(['a0', 'gone'], 8)).toEqual({
      done: 1,
      total: 2,
      currentWeek: 2,
      readyToReaudit: false,
    });
  });

  it('suggests a new audit once everything is done, or after four weeks', () => {
    expect(status(['a0', 'a1'], 1).readyToReaudit).toBe(true);
    expect(status([], 27).readyToReaudit).toBe(false);
    expect(status([], 28).readyToReaudit).toBe(true);
  });
});

describe('compareAudits', () => {
  it('reports real moves and treats small ones as noise', () => {
    const { scores } = compareAudits(
      audit({ overallScore: 60, bio: bio(50, true) }),
      audit({ overallScore: 63, bio: bio(70, false) })
    );
    expect(scores.map((s) => [s.label, s.delta, s.trend])).toEqual([
      ['Overall', 3, 'same'],
      ['Bio', 20, 'up'],
    ]);
  });

  it('lists fixes and slips', () => {
    const coverage = (a: boolean, b: boolean) => [
      { archetype: 'Full body', covered: a, recommendation: '' },
      { archetype: 'Pet', covered: b, recommendation: '' },
    ];
    const result = compareAudits(
      audit({ bio: bio(50, true), photoArchetypeCoverage: coverage(false, true) }),
      audit({ bio: bio(50, false), photoArchetypeCoverage: coverage(true, false) })
    );
    expect(result.improved).toEqual(['New photo type covered: Full body', 'Removed from bio: Quotes']);
    expect(result.regressed).toEqual(['Photo type no longer seen: Pet']);
  });

  it('does not credit a change when a section was missing from one audit', () => {
    const result = compareAudits(audit({ bio: bio(50, true) }), audit());
    expect(result.scores.find((s) => s.label === 'Bio')).toMatchObject({
      delta: null,
      trend: 'unknown',
    });
    expect(result.improved).toEqual([]);
  });

  it('warns about different profiles and different screenshots', () => {
    const name = (value: string) => ({ value, usesRealName: true, note: '' });
    const seen = (covered: boolean) => [{ aspect: 'Grid', covered, note: '' }];
    const { caveats } = compareAudits(
      audit({ displayName: name('Sam'), profileCoverage: seen(true) }),
      audit({ displayName: name('Alex'), profileCoverage: seen(false) })
    );
    expect(caveats).toHaveLength(2);
  });
});

describe('normalizePhotoPlan', () => {
  const photo = (
    index: number,
    placement: 'grid' | 'skip',
    archetype: RawPhotoPlan['photos'][number]['archetype'] = 'Full body'
  ) => ({ index, placement, archetype, description: '', reason: '', highlightName: null, caption: null });

  it('drops photos that do not exist and repairs the posting order', () => {
    const plan = normalizePhotoPlan(
      {
        summary: '',
        photos: [photo(2, 'grid'), photo(0, 'grid'), photo(1, 'skip'), photo(1, 'grid'), photo(9, 'grid')],
        gridOrder: [2, 1, 9, 2],
      },
      4,
      null
    );
    expect(plan.photos.map((p) => p.index)).toEqual([0, 1, 2]);
    expect(plan.gridOrder).toEqual([2, 0]);
    expect(plan.unreviewedCount).toBe(1);
  });

  it('counts a type as covered by the profile or a grid pick, but not a skipped photo', () => {
    const plan = normalizePhotoPlan(
      { summary: '', photos: [photo(0, 'grid'), photo(1, 'skip', 'Pet')], gridOrder: [0] },
      2,
      audit({
        photoArchetypeCoverage: [
          { archetype: PHOTO_ARCHETYPES[0], covered: true, recommendation: '' },
        ],
      })
    );
    expect(plan.stillMissing).not.toContain('Full body');
    expect(plan.stillMissing).not.toContain(PHOTO_ARCHETYPES[0]);
    expect(plan.stillMissing).toContain('Pet');
  });
});
