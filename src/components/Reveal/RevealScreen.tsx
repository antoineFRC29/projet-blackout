import { useState } from "react";
import type { Player } from "../../game/types";
import { getCharacter } from "../../game/characters";
import { CharacterGallery } from "../Characters/CharacterGallery";
import { CharacterSheet } from "../Characters/CharacterSheet";
import styles from "./RevealScreen.module.css";

interface RevealScreenProps {
  players: Player[];
  onContinue: () => void;
}

export function RevealScreen({ players, onContinue }: RevealScreenProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const items = players.flatMap((p) => {
    const character = getCharacter(p.characterId);
    return character ? [{ character, player: p.name }] : [];
  });

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.title}>Autour de la table</h1>
        <p className={styles.hint}>Touchez une carte pour lire son pouvoir.</p>
      </header>

      <div className={styles.body}>
        <CharacterGallery items={items} onSelect={setSelected} />
      </div>

      <footer className={styles.footer}>
        <button type="button" className={styles.continueBtn} onClick={onContinue}>
          C'est parti !
        </button>
      </footer>

      <CharacterSheet items={items} index={selected} onIndex={setSelected} onClose={() => setSelected(null)} />
    </div>
  );
}
