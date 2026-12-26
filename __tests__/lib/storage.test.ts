import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTempDb } from '../helpers/temp-db';
import { query } from '@/lib/db';
import {
  getAudit,
  getCompletedPlanItems,
  listAudits,
  listEarlierAudits,
  setPlanItemDone,
} from '@/lib/audits';
import { isLockedOut, recordLoginAttempt } from '@/lib/login-rate-limit';
import { getPhotoPlan, listPhotoPlans, savePhotoPlan } from '@/lib/photo-plans';
import { canRunAudit, getTokenBalance } from '@/lib/rate-limit';

let db: ReturnType<typeof createTempDb>;
beforeAll(() => {
  db = createTempDb();
});
afterAll(() => db.cleanup());
beforeEach(async () => {
  for (const table of ['users', 'audits', 'photo_plans', 'plan_progress']) {
    await query(`delete from ${table}`);
  }
});

const RESULT = JSON.stringify({ overallScore: 70, headline: 'Fine' });
const PLAN = { summary: 's', photos: [], gridOrder: [], stillMissing: [], unreviewedCount: 0 };

const addAudit = (id: string, userId = 'u1', result: string | null = RESULT) =>
  query('insert into audits (id, user_id, photo_count, result) values (?, ?, 1, ?)', [
    id,
    userId,
    result,
  ]);
const addUser = (allotment: number, periodStart: string) =>
  query(
    "insert into users (id, email, password_hash, token_allotment, token_period_start) values ('u1', 'a@example.com', 'x', ?, ?)",
    [allotment, periodStart]
  );

describe('schema', () => {
  it('can be applied again without error', () => {
    expect(() => db.applySchema()).not.toThrow();
  });
});

describe('token usage', () => {
  it('counts an audit run on the same day the period started (regression)', async () => {
    await addUser(1, new Date(Date.now() - 5000).toISOString());
    expect(await getTokenBalance('u1')).toBe(1);
    await addAudit('a1');
    expect(await getTokenBalance('u1')).toBe(0);
    expect(await canRunAudit('u1')).toEqual({ allowed: false, reason: 'no_tokens' });
  });

  it('spends one shared balance on audits and photo plans', async () => {
    await addUser(3, new Date(Date.now() - 5000).toISOString());
    await addAudit('a1');
    await savePhotoPlan('p1', 'u1', 2, PLAN);
    await addAudit('other', 'u2');
    expect(await getTokenBalance('u1')).toBe(1);
  });

  it('ignores usage from before the period started', async () => {
    await addAudit('a1');
    await addUser(1, new Date(Date.now() + 60_000).toISOString());
    expect(await getTokenBalance('u1')).toBe(1);
  });
});

describe('saved audits', () => {
  it("does not return another user's audit", async () => {
    await addAudit('a1', 'u2');
    expect(await getAudit('u1', 'a1')).toBeNull();
    expect((await getAudit('u2', 'a1'))?.result?.headline).toBe('Fine');
  });

  it('lists only readable, earlier audits by the same user, newest first', async () => {
    await addAudit('a1');
    await addAudit('broken', 'u1', 'not json');
    await addAudit('theirs', 'u2');
    await addAudit('a2');
    await addAudit('a3');
    await addAudit('a4');
    expect((await listEarlierAudits('u1', 'a3')).map((a) => a.id)).toEqual(['a2', 'a1']);
    expect((await listAudits('u1', 2)).map((a) => a.id)).toEqual(['a4', 'a3']);
  });

  it('stores plan progress idempotently', async () => {
    await setPlanItemDone('a1', 'p0', true);
    await setPlanItemDone('a1', 'p0', true);
    await setPlanItemDone('a1', 'p1', true);
    await setPlanItemDone('a1', 'p1', false);
    expect(await getCompletedPlanItems('a1')).toEqual(['p0']);
  });
});

describe('saved photo plans', () => {
  it('round-trips for the owner only', async () => {
    await savePhotoPlan('p1', 'u1', 2, PLAN);
    expect((await getPhotoPlan('u1', 'p1'))?.result).toEqual(PLAN);
    expect(await getPhotoPlan('u2', 'p1')).toBeNull();
    expect((await listPhotoPlans('u1'))[0].photoCount).toBe(2);
  });
});

describe('login lockout', () => {
  it('runs against a real database (regression: double-quoted SQL strings)', async () => {
    expect(await isLockedOut('a@example.com', 'ip')).toBe(false);
    await recordLoginAttempt('a@example.com', 'ip', 0);
    expect(await isLockedOut('a@example.com', 'ip')).toBe(false);
  });
});
