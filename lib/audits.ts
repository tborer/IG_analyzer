import { query } from './db';
import { parseStoredAudit, type AuditResult } from './audit-result';

type AuditRow = { id: string; created_at: string; result: string | null };

export type SavedAudit = { id: string; createdAt: string; result: AuditResult | null };

function toSavedAudit(row: AuditRow): SavedAudit {
  return { id: row.id, createdAt: row.created_at, result: parseStoredAudit(row.result) };
}

// Every read is scoped by user_id, so another user's audit id is
// indistinguishable from one that doesn't exist.
export async function getAudit(userId: string, auditId: string): Promise<SavedAudit | null> {
  const rows = await query<AuditRow>(
    'select id, created_at, result from audits where id = ? and user_id = ?',
    [auditId, userId]
  );
  return rows[0] ? toSavedAudit(rows[0]) : null;
}

export async function listAudits(userId: string, limit = 50): Promise<SavedAudit[]> {
  const rows = await query<AuditRow>(
    'select id, created_at, result from audits where user_id = ? order by created_at desc, rowid desc limit ?',
    [userId, limit]
  );
  return rows.map(toSavedAudit);
}

/** Readable audits that ran before this one, newest first. Ordered by rowid
 * because created_at only has one-second resolution. */
export async function listEarlierAudits(userId: string, auditId: string): Promise<SavedAudit[]> {
  const rows = await query<AuditRow>(
    `select id, created_at, result from audits
     where user_id = ? and rowid < (select rowid from audits where id = ?)
     order by rowid desc limit 50`,
    [userId, auditId]
  );
  return rows.map(toSavedAudit).filter((audit) => audit.result !== null);
}

export async function getCompletedPlanItems(auditId: string): Promise<string[]> {
  const rows = await query<{ item_key: string }>(
    'select item_key from plan_progress where audit_id = ?',
    [auditId]
  );
  return rows.map((row) => row.item_key);
}

export async function setPlanItemDone(auditId: string, itemKey: string, done: boolean) {
  if (done) {
    await query(
      'insert into plan_progress (audit_id, item_key) values (?, ?) on conflict (audit_id, item_key) do nothing',
      [auditId, itemKey]
    );
  } else {
    await query('delete from plan_progress where audit_id = ? and item_key = ?', [
      auditId,
      itemKey,
    ]);
  }
}
