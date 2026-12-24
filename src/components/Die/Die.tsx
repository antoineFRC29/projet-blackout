import { motion } from "framer-motion";
import { Cube } from "./Cube";
import styles from "./Die.module.css";

interface DieProps {
  values: [number, number];
  isRolling: boolean;
  /** True once a roll has settled and its total is still relevant on screen (walking, resolving a malus, or showing the effect). */
  showTotal: boolean;
  /** The move total for the settled roll — dice faces plus any power bonus folded in (e.g. Carl's +28). */
  total: number;
  disabled: boolean;
  onRoll: () => void;
}

export function Die({ values, isRolling, showTotal, total, disabled, onRoll }: DieProps) {
  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={`${styles.diceRow} ${isRolling ? styles.rolling : ""}`}
        onClick={onRoll}
        disabled={disabled}
        aria-label="Lancer les dés"
      >
        <span className={styles.die}>
          <Cube value={values[0]} isRolling={isRolling} direction={1} />
        </span>
        <span className={styles.die}>
          <Cube value={values[1]} isRolling={isRolling} direction={-1} />
        </span>
      </button>
      <motion.span
        className={styles.total}
        initial={false}
        animate={{ opacity: showTotal ? 1 : 0, y: showTotal ? 0 : -4 }}
        transition={{ duration: 0.25 }}
      >
        Total : {total}
      </motion.span>
    </div>
  );
}
