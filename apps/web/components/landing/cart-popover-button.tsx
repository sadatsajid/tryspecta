'use client';

import type { CartItem } from '@repo/types';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { clearCartAction } from '@/features/cart/server/actions';
import styles from './marketing-header.module.css';

type CartPopoverButtonProps = {
  items: CartItem[];
  totalItems: number;
};

function BagIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 01-8 0" />
    </svg>
  );
}

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(priceCents / 100);
}

export function CartPopoverButton({
  items,
  totalItems,
}: CartPopoverButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClearing, startClearCartTransition] = useTransition();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const hasItems = items.length > 0;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  function handleClearCart() {
    startClearCartTransition(async () => {
      await clearCartAction();
      setIsOpen(false);
      router.refresh();
    });
  }

  return (
    <div className={styles.cartPopoverRoot} ref={rootRef}>
      <button
        type="button"
        className={`${styles.iconButton} ${styles.cartButton}`}
        aria-label={
          totalItems > 0
            ? `Shopping bag with ${totalItems} item${totalItems === 1 ? '' : 's'}`
            : 'Shopping bag'
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((current) => !current)}
      >
        <BagIcon />
        {totalItems > 0 ? (
          <span className={styles.cartBadge} aria-hidden="true">
            {totalItems > 99 ? '99+' : totalItems}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className={styles.cartPopover} role="dialog" aria-label="Cart preview">
          <div className={styles.cartPopoverHeader}>
            <div>
              <p className={styles.cartPopoverTitle}>Cart</p>
              <p className={styles.cartPopoverCount}>
                {totalItems} item{totalItems === 1 ? '' : 's'}
              </p>
            </div>
            {hasItems ? (
              <button
                type="button"
                className={styles.cartPopoverHeaderLink}
                onClick={handleClearCart}
                disabled={isClearing}
              >
                {isClearing ? 'Clearing...' : 'Clear cart'}
              </button>
            ) : null}
          </div>

          {items.length === 0 ? (
            <div className={styles.cartPopoverEmpty}>
              <p>Your cart is empty.</p>
              <Link
                href="/products"
                className={styles.cartPopoverProductsLink}
                onClick={() => setIsOpen(false)}
              >
                Browse products
              </Link>
            </div>
          ) : (
            <>
              <div className={styles.cartPopoverItems}>
                {items.map((item) => (
                  <article key={item.id} className={styles.cartPopoverItem}>
                    <div className={styles.cartPopoverImageWrap}>
                      <Image
                        src={item.imageUrl}
                        alt={item.imageAlt}
                        fill
                        sizes="56px"
                        className={styles.cartPopoverImage}
                      />
                    </div>
                    <div className={styles.cartPopoverItemBody}>
                      <Link
                        href={`/products/${item.slug}`}
                        className={styles.cartPopoverItemName}
                        onClick={() => setIsOpen(false)}
                      >
                        {item.name}
                      </Link>
                      <p className={styles.cartPopoverItemMeta}>
                        Qty {item.quantity} ·{' '}
                        {formatPrice(item.priceCents, item.currency)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              <div className={styles.cartPopoverFooter}>
                <Link
                  href="/cart"
                  className={styles.cartPopoverPrimary}
                  onClick={() => setIsOpen(false)}
                >
                  Open cart
                </Link>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
