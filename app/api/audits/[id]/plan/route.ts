import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUserId } from '@/lib/auth';
import { getAudit, setPlanItemDone } from '@/lib/audits';
import { buildActionPlan } from '@/lib/action-plan';

const BodySchema = z.object({ itemKey: z.string().max(10), done: z.boolean() });

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in to update your plan.' }, { status: 401 });
  }
  const body = BodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const audit = await getAudit(userId, (await params).id);
  if (!audit?.result) {
    return NextResponse.json({ error: 'Audit not found.' }, { status: 404 });
  }
  const { itemKey, done } = body.data;
  if (!buildActionPlan(audit.result).some((item) => item.key === itemKey)) {
    return NextResponse.json({ error: 'That task is not in this plan.' }, { status: 400 });
  }

  await setPlanItemDone(audit.id, itemKey, done);
  return NextResponse.json({ itemKey, done });
}
