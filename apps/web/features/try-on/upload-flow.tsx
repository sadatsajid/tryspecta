'use client';

import type { ChangeEvent } from 'react';
import styles from './try-on-flow.module.css';

interface UploadFlowProps {
  disabled?: boolean;
  onFileSelected: (file: File | null) => void;
}

export function UploadFlow({ disabled = false, onFileSelected }: UploadFlowProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.currentTarget.files?.[0] ?? null;
    onFileSelected(file);
  }

  return (
    <label className={`${styles.uploadCard} ${disabled ? styles.uploadCardDisabled : ''}`}>
      <span className={styles.uploadTitle}>Upload photo</span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        disabled={disabled}
        className={styles.fileInput}
      />
    </label>
  );
}
