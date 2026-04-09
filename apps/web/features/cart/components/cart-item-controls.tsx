import {
  removeCartItemAction,
  updateCartItemAction
} from '../server/actions';
import styles from './cart-item-controls.module.css';

interface CartItemControlsProps {
  itemId: string;
  quantity: number;
}

export function CartItemControls({ itemId, quantity }: CartItemControlsProps) {
  return (
    <div className={styles.row}>
      <form action={updateCartItemAction} className={styles.form}>
        <input type="hidden" name="itemId" value={itemId} />
        <label className={styles.label}>
          Qty
          <input
            type="number"
            name="quantity"
            min={1}
            max={99}
            defaultValue={quantity}
            className={styles.input}
          />
        </label>
        <button type="submit" className={styles.button}>
          Update
        </button>
      </form>
      <form action={removeCartItemAction}>
        <input type="hidden" name="itemId" value={itemId} />
        <button type="submit" className={`${styles.button} ${styles.remove}`}>
          Remove
        </button>
      </form>
    </div>
  );
}
