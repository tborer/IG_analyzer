import type { PhotoInput } from './anthropic';

export const MAX_PHOTOS = 12;
const MAX_BYTES = 8 * 1024 * 1024; // 8MB per-photo safety ceiling
const MAX_TOTAL_BYTES = 4 * 1024 * 1024; // stay under Vercel's Route Handler request-body ceiling
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export type PhotoUpload =
  | { ok: true; photos: PhotoInput[] }
  | { ok: false; error: string; status: number };

/** Validates and reads the `photos` entries of a form, in upload order. */
export async function readPhotos(form: FormData, noun: string): Promise<PhotoUpload> {
  const files = form.getAll('photos').filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return { ok: false, error: 'Add at least one photo.', status: 400 };
  }
  if (files.length > MAX_PHOTOS) {
    return { ok: false, error: `Max ${MAX_PHOTOS} photos per ${noun}.`, status: 400 };
  }
  if (files.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_BYTES) {
    return {
      ok: false,
      error: 'Total upload is too large. Remove a photo or two and try again.',
      status: 413,
    };
  }

  const photos: PhotoInput[] = [];
  for (const file of files) {
    if (!ALLOWED_TYPES.has(file.type)) {
      return {
        ok: false,
        error: `Unsupported file type: ${file.type || 'unknown'}. Use JPEG, PNG, or WebP.`,
        status: 400,
      };
    }
    if (file.size > MAX_BYTES) {
      return { ok: false, error: 'Each photo must be under 8MB.', status: 400 };
    }
    photos.push({
      mediaType: file.type as PhotoInput['mediaType'],
      base64: Buffer.from(await file.arrayBuffer()).toString('base64'),
    });
  }
  return { ok: true, photos };
}
