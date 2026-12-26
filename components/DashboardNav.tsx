'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function DashboardNav() {
  const router = useRouter();

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-y-3 mb-12">
      <Link href="/" className="font-display text-lg tracking-tight">
        Caliber
      </Link>
      <nav className="flex items-center gap-4 sm:gap-6 flex-wrap">
        <Link href="/dashboard" className="eyebrow text-mist hover:text-bone transition-colors">
          New audit
        </Link>
        <Link href="/dashboard/photos" className="eyebrow text-mist hover:text-bone transition-colors">
          Pick photos
        </Link>
        <Link href="/dashboard/history" className="eyebrow text-mist hover:text-bone transition-colors">
          History
        </Link>
        <Link href="/dashboard/settings" className="eyebrow text-mist hover:text-bone transition-colors">
          Settings
        </Link>
        <button onClick={logout} className="eyebrow text-mist hover:text-bone transition-colors">
          Log out
        </button>
      </nav>
    </header>
  );
}
