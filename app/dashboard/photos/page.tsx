import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import DashboardNav from '@/components/DashboardNav';
import PhotoPickerForm from '@/components/PhotoPickerForm';
import { getCurrentUserId } from '@/lib/auth';
import { getTokenBalance } from '@/lib/rate-limit';

export const metadata: Metadata = {
  title: 'Pick photos',
};

export default async function PhotosPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect('/login');
  const balance = await getTokenBalance(userId);

  return (
    <main className="max-w-4xl mx-auto px-6 py-12 sm:py-16">
      <DashboardNav />
      <p className="eyebrow text-brass mb-3">Pick photos</p>
      <h1 className="font-display text-3xl mb-3">What should you post next?</h1>
      <p className="text-sm text-bone/70 leading-relaxed max-w-xl mb-3">
        Add up to 12 photos you haven&apos;t posted. You&apos;ll find out which belong on your grid
        and in what order, which work better as stories or Highlights, and which to leave out. If
        you&apos;ve run an audit, your latest one guides the picks.
      </p>
      <p className="text-sm text-mist mb-10">
        Each batch uses one audit. You have {balance} left this period. Photos are never stored.
      </p>
      <PhotoPickerForm />
    </main>
  );
}
