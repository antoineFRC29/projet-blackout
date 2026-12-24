import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { characters } from "../../data/characters";
import type { Player } from "../../game/types";
import { CharacterGallery } from "./CharacterGallery";
import { CharacterSheet } from "./CharacterSheet";
import styles from "./CharactersOverlay.module.css";

interface CharactersOverlayProps {
  open: boolean;
  /** Players of the current game: their characters come first, with their first names. */
  players?: Player[];
  onClose: () => void;
}

export function CharactersOverlay({ open, players = [], onClose }: CharactersOverlayProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const held = players.flatMap((p) => {
    const character = characters.find((c) => c.id === p.characterId);
    return character ? [{ character, player: p.name }] : [];
  });
  const others = characters.filter((c) => !held.some((h) => h.character.id === c.id)).map((character) => ({ character }));

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            className={styles.screen}
            role="dialog"
            aria-label="Les personnages"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.body}>
              {held.length > 0 && (
                <>
                  <h2 className={styles.title}>Autour de la table</h2>
                  <CharacterGallery items={held} onSelect={setSelected} />
                </>
              )}
              <h2 className={styles.title}>{held.length > 0 ? "Restés au comptoir" : "Les personnages"}</h2>
              <CharacterGallery items={others} onSelect={(i) => setSelected(held.length + i)} />
            </div>
            <footer className={styles.footer}>
              <button type="button" className={styles.close} onClick={onClose}>
                Fermer
              </button>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
      <CharacterSheet items={[...held, ...others]} index={selected} onIndex={setSelected} onClose={() => setSelected(null)} />
    </>
  );
}
