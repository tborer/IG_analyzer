import { z } from 'zod';

export const PLACEMENTS = ['grid', 'story', 'highlight', 'skip'] as const;

const PhotoPlanSchema = z.object({
  summary: z.string(),
  photos: z.array(
    z.object({
      index: z.number(),
      description: z.string(),
      placement: z.enum(PLACEMENTS),
      archetype: z.string(),
      reason: z.string(),
      highlightName: z.string().nullable(),
      caption: z.string().nullable(),
    })
  ),
  // Indices of the grid photos, in the order to post them.
  gridOrder: z.array(z.number()),
  // Photo types neither the profile nor these picks cover.
  stillMissing: z.array(z.string()),
  // Uploads the model returned nothing for.
  unreviewedCount: z.number(),
});

export type PhotoPlan = z.infer<typeof PhotoPlanSchema>;
export type PhotoPick = PhotoPlan['photos'][number];

export function parseStoredPhotoPlan(json: string | null): PhotoPlan | null {
  if (!json) return null;
  try {
    const parsed = PhotoPlanSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
