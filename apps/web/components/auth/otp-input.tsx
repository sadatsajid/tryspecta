"use client";

import { useState } from 'react';
import { OTPInput, REGEXP_ONLY_DIGITS } from 'input-otp';
import styles from './auth-form.module.css';

interface VerificationCodeInputProps {
  id: string;
  name: string;
  maxLength?: number;
  required?: boolean;
  hasError?: boolean;
  describedBy?: string;
}

function joinClassNames(...classNames: Array<string | false | null | undefined>): string {
  return classNames.filter(Boolean).join(' ');
}

export function VerificationCodeInput({
  id,
  name,
  maxLength = 6,
  required = false,
  hasError = false,
  describedBy,
}: VerificationCodeInputProps) {
  const [value, setValue] = useState('');

  return (
    <OTPInput
      id={id}
      name={name}
      value={value}
      onChange={setValue}
      maxLength={maxLength}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      textAlign="center"
      pasteTransformer={(pastedValue) => pastedValue.replace(/\D/g, '')}
      containerClassName={styles.otpGroup}
      aria-invalid={hasError || undefined}
      aria-describedby={describedBy}
      required={required}
      render={({ slots }) => (
        <div className={styles.otpSlots}>
          {slots.map((slot, index) => (
            <div
              key={index}
              className={joinClassNames(
                styles.otpSlot,
                slot.isActive && styles.otpSlotActive,
                slot.char && styles.otpSlotFilled,
                hasError && styles.otpSlotError,
              )}
            >
              {slot.char ? <span className={styles.otpDigit}>{slot.char}</span> : null}
              {slot.hasFakeCaret ? <span className={styles.otpCaret} /> : null}
            </div>
          ))}
        </div>
      )}
    />
  );
}
