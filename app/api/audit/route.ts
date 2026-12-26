import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserId } from '@/lib/auth';
import { query } from '@/lib/db';
import { runProfileAudit } from '@/lib/anthropic';
import { quotaDenial } from '@/lib/quota-response';
import { readPhotos } from '@/lib/photo-upload';
import { checkBioStaleness } from '@/lib/bio-staleness';
import { trackEvent } from '@/lib/analytics';

const PRIOR_BIOS_TO_CHECK = 5;

const DEFAULT_PLATFORM = 'Instagram';

export async function POST(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in to run an audit.' }, { status: 401 });
  }

  const denied = await quotaDenial(userId);
  if (denied) return denied;

  const form = await req.formData();
  const bio = form.get('bio');
  const bioText = typeof bio === 'string' && bio.trim() ? bio.trim().slice(0, 600) : undefined;
  // Trust the client's platform value only when other platforms are
  // actually enabled -- otherwise ignore it so the UI toggle can't be
  // bypassed by crafting the request directly.
  const otherPlatformsEnabled = process.env.ENABLE_OTHER_PLATFORMS === 'true';
  const platformRaw = form.get('platform');
  const platform =
    otherPlatformsEnabled && typeof platformRaw === 'string' && platformRaw.trim()
      ? platformRaw.trim().slice(0, 40)
      : DEFAULT_PLATFORM;

  const upload = await readPhotos(form, 'audit');
  if (!upload.ok) return NextResponse.json({ error: upload.error }, { status: upload.status });
  const { photos } = upload;

  let result, transcribedBio;
  try {
    ({ result, transcribedBio } = await runProfileAudit(photos, bioText, platform));
  } catch (err) {
    console.error('Audit generation failed:', err);
    return NextResponse.json(
      { error: 'The audit could not be generated. Try again in a moment.' },
      { status: 502 }
    );
  }

  let bioStaleness = null;
  if (transcribedBio) {
    try {
      const priorRows = await query<{ transcribed_bio: string | null }>(
        'select transcribed_bio from audits where user_id = ? order by created_at desc limit ?',
        [userId, PRIOR_BIOS_TO_CHECK]
      );
      const priorBios = priorRows.map((row) => row.transcribed_bio ?? '');
      bioStaleness = checkBioStaleness(transcribedBio, priorBios);
    } catch (err) {
      // Not knowing bio history shouldn't block the response.
      console.error('Failed to check bio staleness:', err);
    }
  }
  const finalResult = { ...result, bioStaleness };
  trackEvent('audit_completed');

  // Null tells the client there is no saved copy to link to.
  let auditId: string | null = randomUUID();
  try {
    await query(
      'insert into audits (id, user_id, bio_text, photo_count, result, transcribed_bio) values (?, ?, ?, ?, ?, ?)',
      [
        auditId,
        userId,
        bioText ?? null,
        photos.length,
        JSON.stringify(finalResult),
        transcribedBio,
      ]
    );
  } catch (err) {
    // Don't fail the response if persistence fails — the user still gets their result.
    console.error('Failed to persist audit:', err);
    auditId = null;
  }

  return NextResponse.json({ ...finalResult, auditId });
}
