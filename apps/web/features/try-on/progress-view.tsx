'use client';

import styles from './try-on-flow.module.css';

interface ProgressViewProps {
  startedAt: string | null;
  status: 'pending' | 'processing';
}

function getStatusCopy(startedAt: string | null): string {
  if (!startedAt) {
    return 'Analyzing your photo...';
  }

  const elapsedSeconds = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
  if (elapsedSeconds < 5) {
    return 'Analyzing your photo...';
  }

  if (elapsedSeconds < 20) {
    return 'Generating your try-on...';
  }

  return "Almost there, this one's taking a moment...";
}

export function ProgressView({ startedAt, status }: ProgressViewProps) {
  return (
    <section className={styles.progressCard}>
      <div className={styles.spinner} aria-hidden="true" />
      <h2 className={styles.sectionTitle}>
        {status === 'pending' ? 'Preparing your try-on' : 'Generating your try-on'}
      </h2>
      <p className={styles.sectionBody}>{getStatusCopy(startedAt)}</p>
    </section>
  );
}
