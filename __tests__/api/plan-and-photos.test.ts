import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { getCurrentUserId } from '@/lib/auth';
import { getAudit, listAudits, setPlanItemDone } from '@/lib/audits';
import { runPhotoPicker } from '@/lib/photo-picker';
import { savePhotoPlan } from '@/lib/photo-plans';
import { canRunAudit } from '@/lib/rate-limit';
import { PUT } from '@/app/api/audits/[id]/plan/route';
import { POST } from '@/app/api/photo-plan/route';

vi.mock('@/lib/auth', () => ({ getCurrentUserId: vi.fn() }));
vi.mock('@/lib/audits', () => ({ getAudit: vi.fn(), listAudits: vi.fn(), setPlanItemDone: vi.fn() }));
vi.mock('@/lib/photo-picker', () => ({ runPhotoPicker: vi.fn() }));
vi.mock('@/lib/photo-plans', () => ({ savePhotoPlan: vi.fn() }));
vi.mock('@/lib/rate-limit', () => ({
  canRunAudit: vi.fn(),
  getEffectivePlan: vi.fn(async () => 'free'),
  getSubscriptionStatus: vi.fn(async () => null),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUserId).mockResolvedValue('u1');
  vi.mocked(canRunAudit).mockResolvedValue({ allowed: true });
  vi.mocked(listAudits).mockResolvedValue([]);
});

describe('PUT /api/audits/[id]/plan', () => {
  const put = (body: unknown) =>
    PUT(
      new NextRequest('http://localhost/x', { method: 'PUT', body: JSON.stringify(body) }),
      { params: Promise.resolve({ id: 'a1' }) }
    );
  const found = () =>
    vi.mocked(getAudit).mockResolvedValue({
      id: 'a1',
      createdAt: '',
      result: { actionPlan: [], topActions: ['x'] },
    } as never);

  it('saves a tick', async () => {
    found();
    expect((await put({ itemKey: 'a0', done: true })).status).toBe(200);
    expect(getAudit).toHaveBeenCalledWith('u1', 'a1');
    expect(setPlanItemDone).toHaveBeenCalledWith('a1', 'a0', true);
  });

  it.each([
    ['a task not in the plan', { itemKey: 'a7', done: true }],
    ['a malformed body', { itemKey: 'a0' }],
  ])('rejects %s', async (_name, body) => {
    found();
    expect((await put(body)).status).toBe(400);
    expect(setPlanItemDone).not.toHaveBeenCalled();
  });

  it("404s for an audit the user doesn't own, 401s when signed out", async () => {
    vi.mocked(getAudit).mockResolvedValue(null);
    expect((await put({ itemKey: 'a0', done: true })).status).toBe(404);
    vi.mocked(getCurrentUserId).mockResolvedValue(null);
    expect((await put({ itemKey: 'a0', done: true })).status).toBe(401);
    expect(setPlanItemDone).not.toHaveBeenCalled();
  });
});

describe('POST /api/photo-plan', () => {
  const post = () => {
    const form = new FormData();
    form.append('photos', new File([new Uint8Array([1])], 'a.jpg', { type: 'image/jpeg' }));
    return POST(new NextRequest('http://localhost/x', { method: 'POST', body: form }));
  };

  it('uses the latest audit as context and saves the plan', async () => {
    const result = { headline: 'latest' };
    vi.mocked(listAudits).mockResolvedValue([{ id: 'a', createdAt: '', result }] as never);
    vi.mocked(runPhotoPicker).mockResolvedValue({ summary: 'ok' } as never);
    const res = await post();
    expect(await res.json()).toEqual({ summary: 'ok', planId: expect.any(String) });
    expect(runPhotoPicker).toHaveBeenCalledWith([expect.any(Object)], result);
    expect(savePhotoPlan).toHaveBeenCalledWith(expect.any(String), 'u1', 1, { summary: 'ok' });
  });

  it('does not call the model without tokens', async () => {
    vi.mocked(canRunAudit).mockResolvedValue({ allowed: false, reason: 'no_tokens' });
    const res = await post();
    expect(res.status).toBe(429);
    expect((await res.json()).upgrade).toBe(true);
    expect(runPhotoPicker).not.toHaveBeenCalled();
  });

  it('returns 502 and spends nothing when the model fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(runPhotoPicker).mockRejectedValue(new Error('boom'));
    expect((await post()).status).toBe(502);
    expect(savePhotoPlan).not.toHaveBeenCalled();
  });
});
