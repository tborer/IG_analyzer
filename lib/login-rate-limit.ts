import { randomUUID } from 'crypto';
import { query } from '@/lib/db';

export interface LoginAttempt {
  id: string;
  email: string;
  ip: string;
  succeeded: number;
  created_at: string;
}

export async function recordLoginAttempt(email: string, ip: string, succeeded: number): Promise<void> {
  const id = randomUUID();
  await query<LoginAttempt>(
    'insert into login_attempts (id, email, ip, succeeded, created_at) values (?, ?, ?, ?, ?)',
    [id, email, ip, succeeded, new Date().toISOString()]
  );

  // The privacy policy promises these records are deleted after 30 days.
  // Best-effort: a failed cleanup must not block a login, and the next
  // attempt retries it.
  try {
    await query("delete from login_attempts where datetime(created_at) < datetime(?, '-30 days')", [
      new Date().toISOString(),
    ]);
  } catch (err) {
    console.error('Failed to delete old login attempts:', err);
  }
}

export async function isLockedOut(email: string, ip: string): Promise<boolean> {
  // datetime() on both sides: created_at is stored as ISO ("...T...Z"), which
  // sorts after any same-day "YYYY-MM-DD HH:MM:SS" when compared as raw text,
  // so a lockout would last until the end of the UTC day.
  // Email-based lockout: 5 failed attempts within 15 minutes
  const emailLockout = await query<{ count: number }>(
    "select count(*) as count from login_attempts where email = ? and succeeded = 0 and datetime(created_at) >= datetime(?, '-15 minutes')",
    [email, new Date().toISOString()]
  );

  // IP-based lockout: 20 failed attempts within 1 hour
  const ipLockout = await query<{ count: number }>(
    "select count(*) as count from login_attempts where ip = ? and succeeded = 0 and datetime(created_at) >= datetime(?, '-1 hour')",
    [ip, new Date().toISOString()]
  );

  return emailLockout[0]?.count >= 5 || ipLockout[0]?.count >= 20;
}
