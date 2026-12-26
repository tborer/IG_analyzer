import { z } from 'zod';

// The stored/UI-facing audit shape. Reads are deliberately lenient: audits
// saved before a field existed must still open, so each optional section
// falls back to empty rather than failing the whole audit.
const scoredNotes = z.object({ score: z.number(), notes: z.array(z.string()) });

const StoredAuditSchema = z.object({
  overallScore: z.number(),
  headline: z.string(),
  profileCoverage: z
    .array(z.object({ aspect: z.string(), covered: z.boolean(), note: z.string() }))
    .catch([]),
  avatar: z
    .object({
      score: z.number(),
      identifiable: z.boolean(),
      issues: z.array(z.string()),
      note: z.string(),
    })
    .nullable()
    .catch(null),
  displayName: z
    .object({ value: z.string(), usesRealName: z.boolean(), note: z.string() })
    .nullable()
    .catch(null),
  profileHeader: scoredNotes.nullable().catch(null),
  gridCohesion: scoredNotes.nullable().catch(null),
  photos: z
    .array(
      z.object({
        index: z.number(),
        score: z.number(),
        archetype: z.string(),
        strengths: z.array(z.string()),
        issues: z.array(z.string()),
        datingSignal: z.string(),
        verdict: z.enum(['feature', 'keep', 'refresh', 'retire']),
      })
    )
    .catch([]),
  recommendedOrder: z.array(z.number()).catch([]),
  photoArchetypeCoverage: z
    .array(z.object({ archetype: z.string(), covered: z.boolean(), recommendation: z.string() }))
    .catch([]),
  bio: z
    .object({
      score: z.number(),
      feedback: z.string(),
      closestArchetype: z.string().catch(''),
      rewriteSuggestion: z.string().catch(''),
      redFlags: z
        .array(z.object({ flag: z.string(), present: z.boolean(), note: z.string() }))
        .catch([]),
      link: z
        .object({
          present: z.boolean(),
          value: z.string().nullable(),
          signalsStatus: z.boolean(),
          note: z.string(),
        })
        .nullable()
        .catch(null),
      emojiDensity: z
        .object({
          emojiCount: z.number(),
          totalGraphemes: z.number(),
          ratio: z.number(),
          verdict: z.enum(['clean', 'moderate', 'heavy']),
        })
        .nullable()
        .catch(null),
    })
    .nullable()
    .catch(null),
  contentStrategy: z.array(z.string()).catch([]),
  topActions: z.array(z.string()).catch([]),
  actionPlan: z
    .array(
      z.object({ title: z.string(), detail: z.string(), week: z.number(), category: z.string() })
    )
    .catch([]),
  bioStaleness: z.object({ streak: z.number(), note: z.string() }).nullable().catch(null),
});

export type AuditResult = z.infer<typeof StoredAuditSchema>;

/** Null when the row is too malformed to show at all (no score or headline). */
export function parseStoredAudit(json: string | null): AuditResult | null {
  if (!json) return null;
  try {
    const parsed = StoredAuditSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
