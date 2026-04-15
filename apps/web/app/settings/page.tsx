import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { getCurrentSession } from '@/features/auth/server/session';
import styles from './settings-page.module.css';

export const metadata: Metadata = {
  title: 'Settings | TrySpecta',
  description: 'Manage your TrySpecta account settings.',
};

const SETTINGS_SECTIONS = [
  {
    title: 'Profile settings',
    description:
      'Name, profile photo, and personal details will live here once those fields exist in the account model.',
  },
  {
    title: 'Security',
    description:
      'Password changes, device visibility, and future session controls will land here.',
  },
  {
    title: 'Notifications',
    description:
      'Email preferences for orders, try-on updates, and product drops will be managed from this section.',
  },
] as const;

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/settings');
  }

  return (
    <>
      <MarketingHeader />
      <main className={styles.page}>
        <section className={styles.header}>
          <p className={styles.eyebrow}>Account</p>
          <h1 className={styles.title}>Settings</h1>
          <p className={styles.lead}>
            This page is intentionally simple for now, but it gives the menu a
            real destination and a clean place to expand account controls.
          </p>
        </section>

        <section className={styles.grid}>
          {SETTINGS_SECTIONS.map((section) => (
            <article key={section.title} className={styles.card}>
              <h2>{section.title}</h2>
              <p>{section.description}</p>
            </article>
          ))}
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
