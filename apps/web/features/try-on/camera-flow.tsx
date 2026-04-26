'use client';

import type { ChangeEvent } from 'react';
import styles from './try-on-flow.module.css';

interface CameraFlowProps {
  disabled?: boolean;
  onFileSelected: (file: File | null) => void;
}

export function CameraFlow({ disabled = false, onFileSelected }: CameraFlowProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.currentTarget.files?.[0] ?? null;
    onFileSelected(file);
  }

  return (
    <label className={`${styles.uploadCard} ${disabled ? styles.uploadCardDisabled : ''}`}>
      <span className={styles.uploadTitle}>Use camera</span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="user"
        onChange={handleChange}
        disabled={disabled}
        className={styles.fileInput}
      />
    </label>
  );
}
