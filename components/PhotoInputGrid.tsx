'use client';

import { useRef } from 'react';
import { MAX_PHOTOS, type PhotoFiles } from './usePhotoFiles';

export default function PhotoInputGrid({
  photos,
  title,
  noun,
}: {
  photos: PhotoFiles;
  title: string;
  noun: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <p className="eyebrow text-mist mb-3">
        {title} ({photos.files.length}/{MAX_PHOTOS})
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {photos.previewUrls.map((url, i) => (
          <div key={i} className="relative aspect-[4/5] rounded-lg overflow-hidden border border-hair group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="w-full h-full object-cover" />
            <button
              onClick={() => photos.removeAt(i)}
              className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-ink/90 border border-hair text-bone text-xs flex items-center justify-center opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              aria-label={`Remove ${noun} ${i + 1}`}
            >
              ✕
            </button>
          </div>
        ))}
        {photos.files.length < MAX_PHOTOS && (
          <button
            onClick={() => inputRef.current?.click()}
            disabled={photos.compressing}
            className="aspect-[4/5] rounded-lg border border-dashed border-hair flex flex-col items-center justify-center gap-2 text-mist hover:text-brass hover:border-brass/50 transition-colors disabled:opacity-50"
          >
            <span className="text-2xl leading-none">{photos.compressing ? '…' : '+'}</span>
            <span className="eyebrow">{photos.compressing ? 'Optimizing' : `Add ${noun}`}</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          photos.add(e.target.files);
          e.target.value = ''; // let the same file be picked again after removing it
        }}
      />
    </div>
  );
}
