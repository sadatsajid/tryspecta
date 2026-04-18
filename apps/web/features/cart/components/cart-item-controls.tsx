import {
  removeCartItemAction
} from '../server/actions';
import styles from './cart-item-controls.module.css';

interface CartItemControlsProps {
  itemId: string;
  quantity: number;
}

export function CartItemControls({ itemId, quantity }: CartItemControlsProps) {
  return (
    <div className={styles.row}>
      <label className={styles.label}>
        Qty
        <input
          type="number"
          name={`quantity:${itemId}`}
          min={1}
          max={99}
          defaultValue={quantity}
          className={styles.input}
        />
      </label>
      <button
        type="submit"
        formAction={removeCartItemAction}
        name="removeItemId"
        value={itemId}
        className={`${styles.button} ${styles.remove}`}
      >
        Remove
      </button>
    </div>
  );
}
