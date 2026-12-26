import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import DashboardNav from '@/components/DashboardNav';
import PhotoPlanResults from '@/components/PhotoPlanResults';
import { getCurrentUserId } from '@/lib/auth';
import { formatCreatedAt } from '@/lib/dates';
import { getPhotoPlan } from '@/lib/photo-plans';

export const metadata: Metadata = {
  title: 'Saved photo plan',
};

export default async function SavedPhotoPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await getCurrentUserId();
  if (!userId) redirect('/login');
  const saved = await getPhotoPlan(userId, (await params).id);
  if (!saved?.result) notFound();

  return (
    <main className="max-w-4xl mx-auto px-6 py-12 sm:py-16">
      <DashboardNav />
      <Link href="/dashboard/history" className="eyebrow text-mist hover:text-brass mb-6 inline-block">
        ← History
      </Link>
      <p className="eyebrow text-brass mb-3">Saved photo plan</p>
      <h1 className="font-display text-3xl mb-10">{formatCreatedAt(saved.createdAt)}</h1>
      <PhotoPlanResults plan={saved.result} />
    </main>
  );
}
