import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/** A throwaway SQLite database with the real schema, applied the way
 * production does it. For tests of the SQL itself, where a mocked query()
 * would only prove that the string was passed along. */
export function createTempDb() {
  const dir = mkdtempSync(path.join(tmpdir(), 'caliber-db-'));
  const url = `file:${path.join(dir, 'test.db')}`;
  const applySchema = () =>
    execFileSync('node', [path.resolve('scripts/init-db.mjs')], {
      env: { ...process.env, TURSO_DATABASE_URL: url },
      stdio: 'pipe',
    });
  applySchema();
  process.env.TURSO_DATABASE_URL = url;
  return {
    applySchema,
    cleanup() {
      global.__tursoClient?.close();
      global.__tursoClient = undefined;
      delete process.env.TURSO_DATABASE_URL;
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
