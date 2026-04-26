'use client';

import styles from './try-on-flow.module.css';

interface ConsentGateProps {
  checked: boolean;
  onChange: (value: boolean) => void;
}

export function ConsentGate({ checked, onChange }: ConsentGateProps) {
  return (
    <label className={styles.consentCard}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span>
        I agree to use this photo to generate my virtual try-on. The raw upload is deleted after
        the job completes or fails.
      </span>
    </label>
  );
}
