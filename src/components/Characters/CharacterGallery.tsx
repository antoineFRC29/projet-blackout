import type { Character } from "../../game/types";
import styles from "./CharacterGallery.module.css";

export interface GalleryItem {
  character: Character;
  /** First name of the player holding this character, if any. */
  player?: string;
}

interface CharacterGalleryProps {
  items: GalleryItem[];
  /** Fades out characters already held by a player (while others are still choosing). */
  dimTaken?: boolean;
  onSelect: (index: number) => void;
}

/** The creator's cards laid out on the table; tapping one opens it. */
export function CharacterGallery({ items, dimTaken, onSelect }: CharacterGalleryProps) {
  return (
    <ul className={`${styles.gallery} ${items.length <= 4 ? styles.large : ""}`}>
      {items.map(({ character, player }, i) => (
        <li key={character.id}>
          <button type="button" className={`${styles.item} ${dimTaken && player ? styles.taken : ""}`} onClick={() => onSelect(i)}>
            <img src={character.image} alt="" className={styles.card} />
            {player && <span className={styles.player}>{player}</span>}
            <span className={styles.character}>{character.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
