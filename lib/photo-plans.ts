import { query } from './db';
import { parseStoredPhotoPlan, type PhotoPlan } from './photo-plan-result';

type Row = { id: string; created_at: string; photo_count: number; result: string };

export type SavedPhotoPlan = {
  id: string;
  createdAt: string;
  photoCount: number;
  result: PhotoPlan | null;
};

function toSaved(row: Row): SavedPhotoPlan {
  return {
    id: row.id,
    createdAt: row.created_at,
    photoCount: Number(row.photo_count),
    result: parseStoredPhotoPlan(row.result),
  };
}

export async function getPhotoPlan(userId: string, id: string): Promise<SavedPhotoPlan | null> {
  const rows = await query<Row>(
    'select id, created_at, photo_count, result from photo_plans where id = ? and user_id = ?',
    [id, userId]
  );
  return rows[0] ? toSaved(rows[0]) : null;
}

export async function listPhotoPlans(userId: string): Promise<SavedPhotoPlan[]> {
  const rows = await query<Row>(
    'select id, created_at, photo_count, result from photo_plans where user_id = ? order by created_at desc, rowid desc limit 50',
    [userId]
  );
  return rows.map(toSaved);
}

export async function savePhotoPlan(
  id: string,
  userId: string,
  photoCount: number,
  plan: PhotoPlan
) {
  await query('insert into photo_plans (id, user_id, photo_count, result) values (?, ?, ?, ?)', [
    id,
    userId,
    photoCount,
    JSON.stringify(plan),
  ]);
}
