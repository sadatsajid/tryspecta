import { addToCartAction, buyNowAction } from '../server/actions';
import styles from './product-actions.module.css';

interface ProductActionsProps {
  productId: string;
}

export function ProductActions({ productId }: ProductActionsProps) {
  return (
    <div className={styles.row}>
      <form action={buyNowAction} className={styles.form}>
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="quantity" value="1" />
        <button type="submit" className={`${styles.button} ${styles.primary}`}>
          Buy Now
        </button>
      </form>
      <form action={addToCartAction} className={styles.form}>
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="quantity" value="1" />
        <button type="submit" className={`${styles.button} ${styles.secondary}`}>
          Add to cart
        </button>
      </form>
    </div>
  );
}
