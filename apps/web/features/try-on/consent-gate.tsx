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
        I am 18 or older and agree that TrySpecta may use this photo to create my virtual
        try-on. The photo is checked automatically and processed by our AI providers. We keep a
        copy so I can reuse it, and I can delete it anytime from my saved photos.
      </span>
    </label>
  );
}
