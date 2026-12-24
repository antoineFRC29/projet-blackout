import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";
import { powerEffect } from "../../game/characters";
import type { GalleryItem } from "./CharacterGallery";
import styles from "./CharacterSheet.module.css";

interface CharacterSheetProps {
  items: GalleryItem[];
  /** The card held up, or null when none is. */
  index: number | null;
  onIndex: (index: number) => void;
  onClose: () => void;
  /** Main button for this card; "Fermer" alone when absent. */
  action?: (item: GalleryItem) => ReactNode;
}

/** One card held up close, with its power and arrows to leaf through the others. */
export function CharacterSheet({ items, index, onIndex, onClose, action }: CharacterSheetProps) {
  const item = index === null ? undefined : items[index];
  const step = (by: number) => index !== null && onIndex((index + by + items.length) % items.length);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          className={styles.backdrop}
          role="dialog"
          aria-label={item.character.name}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.img
            key={item.character.id}
            src={item.character.image}
            alt={item.character.name}
            className={styles.card}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          />
          <div className={styles.text}>
            {item.player && <p className={styles.player}>{item.player}</p>}
            <p className={styles.power}>{powerEffect(item.character.power)}</p>
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.arrow} onClick={() => step(-1)} aria-label="Personnage précédent">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M16 3v18L5 12Z" />
              </svg>
            </button>
            {action?.(item)}
            <button type="button" className={styles.close} onClick={onClose}>
              {action ? "Retour" : "Fermer"}
            </button>
            <button type="button" className={styles.arrow} onClick={() => step(1)} aria-label="Personnage suivant">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 3v18l11-9Z" />
              </svg>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
