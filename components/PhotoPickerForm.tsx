'use client';

import { useState } from 'react';
import type { PhotoPlan } from '@/lib/photo-plan-result';
import { trackEvent } from '@/lib/analytics';
import PhotoInputGrid from './PhotoInputGrid';
import PhotoPlanResults from './PhotoPlanResults';
import UploadError, { postUpload, UploadFailure } from './UploadError';
import { usePhotoFiles } from './usePhotoFiles';

export default function PhotoPickerForm() {
  const photos = usePhotoFiles();
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<UploadFailure | null>(null);
  const [plan, setPlan] = useState<(PhotoPlan & { planId: string | null }) | null>(null);

  async function submit() {
    const invalid = photos.validate('photo');
    if (invalid) {
      setFailure({ message: invalid });
      return;
    }
    setFailure(null);
    setLoading(true);
    trackEvent('photo_plan_submitted');
    const form = new FormData();
    photos.files.forEach((f) => form.append('photos', f));
    const response = await postUpload<PhotoPlan & { planId: string | null }>(
      '/api/photo-plan',
      form
    );
    if (response.ok) setPlan(response.data);
    else setFailure(response.failure);
    setLoading(false);
  }

  if (plan) {
    return (
      <div>
        <button
          onClick={() => setPlan(null)}
          className="eyebrow text-mist hover:text-brass mb-6 inline-block"
        >
          ← Sort more photos
        </button>
        <p className="text-sm text-mist mb-6">
          {plan.planId
            ? 'Saved to your history.'
            : "This plan couldn't be saved, so copy anything you need before leaving."}
        </p>
        <PhotoPlanResults plan={plan} previewUrls={photos.previewUrls} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PhotoInputGrid photos={photos} title="Photos" noun="photo" />
      <UploadError failure={failure} />
      <button
        onClick={submit}
        disabled={loading || photos.compressing}
        className="w-full sm:w-auto px-6 py-3 bg-brass text-ink font-medium rounded-lg hover:bg-brass/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Sorting your photos…' : 'Sort my photos'}
      </button>
    </div>
  );
}
