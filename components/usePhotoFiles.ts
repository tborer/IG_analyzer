'use client';

import { useEffect, useRef, useState } from 'react';
import { compressImages } from '@/lib/image-client';

export const MAX_PHOTOS = 12;
const MAX_TOTAL_BYTES = 4 * 1024 * 1024; // stay comfortably under Vercel's request-body ceiling

/** Selected photos plus their local previews, compressed before upload. */
export function usePhotoFiles() {
  const [items, setItems] = useState<{ file: File; url: string }[]>([]);
  const [compressing, setCompressing] = useState(false);

  // Revoke whatever is still outstanding when the component unmounts.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => () => itemsRef.current.forEach((item) => URL.revokeObjectURL(item.url)), []);

  const files = items.map((item) => item.file);

  return {
    files,
    previewUrls: items.map((item) => item.url),
    compressing,
    async add(list: FileList | null) {
      // Copy first: the caller may clear the input, which empties the list.
      const picked = Array.from(list ?? []).slice(0, MAX_PHOTOS - items.length);
      if (picked.length === 0) return;
      setCompressing(true);
      try {
        const compressed = await compressImages(picked);
        const added = compressed.map((file) => ({ file, url: URL.createObjectURL(file) }));
        setItems((current) => [...current, ...added]);
      } finally {
        setCompressing(false);
      }
    },
    removeAt(index: number) {
      URL.revokeObjectURL(items[index].url);
      setItems(items.filter((_, i) => i !== index));
    },
    validate(noun: string): string | null {
      if (files.length === 0) return `Add at least one ${noun}.`;
      if (files.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_BYTES) {
        return `Your ${noun}s are still too large after compression — remove one or two and try again.`;
      }
      return null;
    },
  };
}

export type PhotoFiles = ReturnType<typeof usePhotoFiles>;
