'use client';

import { useState } from 'react';
import Link from 'next/link';
import AuditResults, { AuditResult } from './AuditResults';
import PhotoInputGrid from './PhotoInputGrid';
import UploadError, { postUpload, UploadFailure } from './UploadError';
import { usePhotoFiles } from './usePhotoFiles';
import { trackEvent } from '@/lib/analytics';

type SavedResult = AuditResult & { auditId: string | null };

const PLATFORMS = ['Instagram', 'TikTok', 'X / Twitter', 'Facebook', 'LinkedIn', 'Other'];

const INCLUDE_TIPS = [
  'Your profile header — photo, bio, name',
  'A full grid or feed overview (scroll and screenshot in pieces if needed)',
  'A handful of individual posts, captions included',
  'Highlights or pinned content, if the platform has them',
];

export default function UploadForm({ otherPlatformsEnabled = false }: { otherPlatformsEnabled?: boolean }) {
  const availablePlatforms = otherPlatformsEnabled ? PLATFORMS : [PLATFORMS[0]];
  const [platform, setPlatform] = useState(availablePlatforms[0]);
  const [customPlatform, setCustomPlatform] = useState('');
  const photos = usePhotoFiles();
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<UploadFailure | null>(null);
  const [result, setResult] = useState<SavedResult | null>(null);

  async function submit() {
    const invalid = photos.validate('screenshot');
    if (invalid) {
      setFailure({ message: invalid });
      return;
    }
    setFailure(null);
    setLoading(true);
    trackEvent('audit_submitted');
    const form = new FormData();
    photos.files.forEach((f) => form.append('photos', f));
    if (bio.trim()) form.append('bio', bio.trim());
    form.append('platform', platform === 'Other' ? customPlatform.trim() || 'Other' : platform);

    const response = await postUpload<SavedResult>('/api/audit', form);
    if (response.ok) setResult(response.data);
    else setFailure(response.failure);
    setLoading(false);
  }

  if (result) {
    return (
      <div>
        <button
          onClick={() => setResult(null)}
          className="eyebrow text-mist hover:text-brass mb-6 inline-block"
        >
          ← Run another audit
        </button>
        {result.auditId && (
          <Link
            href={`/dashboard/history/${result.auditId}`}
            className="flex items-center justify-between gap-4 border border-brass/40 rounded-lg bg-brass/5 p-4 mb-10 text-sm text-bone/90 hover:border-brass transition-colors"
          >
            <span>Your audit is saved, with a 4-week plan to work through.</span>
            <span className="text-brass shrink-0">Open your plan →</span>
          </Link>
        )}
        <AuditResults result={result} previewUrls={photos.previewUrls} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        {otherPlatformsEnabled && (
          <>
            <label className="eyebrow text-mist mb-3 block" htmlFor="platform">
              Platform
            </label>
            <div className="flex flex-wrap gap-2">
              {availablePlatforms.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`eyebrow px-3 py-2 rounded-full border transition-colors ${
                    platform === p
                      ? 'border-brass/60 text-brass bg-brass/10'
                      : 'border-hair text-mist hover:text-bone'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </>
        )}
        {platform === 'Other' && (
          <input
            type="text"
            value={customPlatform}
            onChange={(e) => setCustomPlatform(e.target.value)}
            placeholder="Which platform?"
            maxLength={40}
            className="mt-3 w-full sm:w-64 bg-inkraised border border-hair rounded-lg px-4 py-2 text-sm text-bone placeholder:text-mist/60 focus:border-brass/50"
          />
        )}
      </div>

      <div className="border border-hair rounded-lg bg-inkraised p-4">
        <p className="eyebrow text-brass mb-2">For the fullest audit, include screenshots of</p>
        <ul className="text-sm text-bone/75 space-y-1">
          {INCLUDE_TIPS.map((tip) => (
            <li key={tip} className="flex gap-2">
              <span className="text-mist">·</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-mist mt-2">
          Missing something is fine — the audit will call out what it couldn&apos;t assess.
        </p>
      </div>

      <PhotoInputGrid photos={photos} title="Screenshots" noun="screenshot" />

      <div>
        <label className="eyebrow text-mist mb-3 block" htmlFor="bio">
          Extra text context (optional)
        </label>
        <textarea
          id="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={4}
          maxLength={600}
          placeholder="Paste your bio or a caption if it's hard to read in the screenshot."
          className="w-full bg-inkraised border border-hair rounded-lg p-4 text-sm text-bone placeholder:text-mist/60 focus:border-brass/50 resize-none"
        />
      </div>

      <UploadError failure={failure} />

      <button
        onClick={submit}
        disabled={loading || photos.compressing}
        className="w-full sm:w-auto px-6 py-3 bg-brass text-ink font-medium rounded-lg hover:bg-brass/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Reviewing your profile…' : 'Run the audit'}
      </button>
    </div>
  );
}
