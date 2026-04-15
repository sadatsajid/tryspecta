'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { signOut } from 'next-auth/react';
import styles from '@/components/landing/marketing-header.module.css';

interface AuthSessionCTAProps {
  email: string;
  fullName?: string | null;
}

function getDisplayName(email: string, fullName?: string | null): string {
  const normalizedFullName = fullName?.trim();
  if (normalizedFullName) {
    return normalizedFullName;
  }

  const localPart = email.split('@')[0] ?? 'account';
  const words = localPart
    .split(/[^a-zA-Z0-9]+/)
    .map((word) => word.trim())
    .filter(Boolean);

  if (words.length === 0) {
    return 'Account';
  }

  return words.join(' ');
}

function getInitials(email: string, fullName?: string | null): string {
  const normalizedFullName = fullName?.trim();
  const source = normalizedFullName && normalizedFullName.length > 0
    ? normalizedFullName
    : email.split('@')[0] ?? '';
  const words = source
    .split(/[^a-zA-Z0-9]+/)
    .map((word) => word.trim())
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase();
  }

  if (words.length === 1) {
    return words[0]?.slice(0, 2).toUpperCase() ?? 'AC';
  }

  return 'AC';
}

export function AuthSessionCTA({ email, fullName }: AuthSessionCTAProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const initials = getInitials(email, fullName);
  const displayName = getDisplayName(email, fullName);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  function handleSignOut() {
    startTransition(() => {
      void signOut({ callbackUrl: '/' });
    });
  }

  return (
    <div className={styles.accountMenu} ref={containerRef}>
      <button
        type="button"
        className={styles.avatarButton}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="Open account menu"
        onClick={() => setIsOpen((current) => !current)}
      >
        <span className={styles.avatarCircle} aria-hidden="true">
          {initials}
        </span>
      </button>

      {isOpen ? (
        <div className={styles.accountPopover} role="menu">
          <div className={styles.accountPopoverHeader}>
            <span className={styles.accountPopoverName}>{displayName}</span>
            <span className={styles.accountPopoverEmail}>{email}</span>
          </div>

          <div className={styles.accountPopoverActions}>
            <Link
              href="/profile"
              className={styles.accountPopoverLink}
              role="menuitem"
              onClick={() => setIsOpen(false)}
            >
              My profile
            </Link>
            <Link
              href="/settings"
              className={styles.accountPopoverLink}
              role="menuitem"
              onClick={() => setIsOpen(false)}
            >
              Settings
            </Link>
            <button
              type="button"
              className={styles.accountPopoverButton}
              role="menuitem"
              onClick={handleSignOut}
              disabled={isPending}
            >
              {isPending ? 'Signing out...' : 'Log out'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
