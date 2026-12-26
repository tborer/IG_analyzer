import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserId } from '@/lib/auth';
import { listAudits } from '@/lib/audits';
import { runPhotoPicker } from '@/lib/photo-picker';
import { savePhotoPlan } from '@/lib/photo-plans';
import { readPhotos } from '@/lib/photo-upload';
import { quotaDenial } from '@/lib/quota-response';
import { trackEvent } from '@/lib/analytics';

export async function POST(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in to sort your photos.' }, { status: 401 });
  }
  const denied = await quotaDenial(userId);
  if (denied) return denied;

  const upload = await readPhotos(await req.formData(), 'batch');
  if (!upload.ok) return NextResponse.json({ error: upload.error }, { status: upload.status });

  let plan;
  try {
    // The latest audit says what the profile lacks. Without one the picker
    // still works, it just judges the photos on their own.
    const [latest] = await listAudits(userId, 1);
    plan = await runPhotoPicker(upload.photos, latest?.result ?? null);
  } catch (err) {
    console.error('Photo plan generation failed:', err);
    return NextResponse.json(
      { error: 'Your photos could not be sorted. Try again in a moment.' },
      { status: 502 }
    );
  }
  trackEvent('photo_plan_completed');

  let planId: string | null = randomUUID();
  try {
    await savePhotoPlan(planId, userId, upload.photos.length, plan);
  } catch (err) {
    // Same policy as audits: the user still gets their result.
    console.error('Failed to persist photo plan:', err);
    planId = null;
  }
  return NextResponse.json({ ...plan, planId });
}
