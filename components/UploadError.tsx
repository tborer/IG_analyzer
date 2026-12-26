import Link from 'next/link';

export type UploadFailure = { message: string; cta?: 'upgrade' | 'billing' };

/** Posts a form and turns any failure into something UploadError can show. */
export async function postUpload<T>(
  url: string,
  form: FormData
): Promise<{ ok: true; data: T } | { ok: false; failure: UploadFailure }> {
  try {
    const res = await fetch(url, { method: 'POST', body: form });
    if (res.ok) return { ok: true, data: await res.json() };
    const body = await res.json().catch(() => ({}));
    // §4.11: turn the rate-limit wall into a conversion opportunity, and
    // give a past_due user a distinct path to fix billing.
    return {
      ok: false,
      failure: {
        message: body.error || `Request failed (${res.status})`,
        cta: body.billingIssue ? 'billing' : body.upgrade ? 'upgrade' : undefined,
      },
    };
  } catch (e) {
    return { ok: false, failure: { message: (e as Error).message } };
  }
}

export default function UploadError({ failure }: { failure: UploadFailure | null }) {
  if (!failure) return null;
  return (
    <p className="text-sm text-signal" role="alert">
      {failure.message}
      {failure.cta && (
        <>
          {' '}
          <Link href="/dashboard/settings" className="underline hover:text-brass">
            {failure.cta === 'billing' ? 'Update billing' : 'Upgrade for more audits'}
          </Link>
        </>
      )}
    </p>
  );
}
