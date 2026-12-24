import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import type { Player } from "../../game/types";
import { getCharacter, powerEffect } from "../../game/characters";
import { playCard } from "../../audio/sound";
import cardBack from "../../assets/card-back.webp";
import styles from "./CardDrawScreen.module.css";

interface CardDrawScreenProps {
  players: Player[];
  onComplete: () => void;
}

/** Each player in turn flips their own card: face down first, then the character and its power. */
export function CardDrawScreen({ players, onComplete }: CardDrawScreenProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const reduced = useReducedMotion();
  const player = players[index];
  const character = getCharacter(player.characterId);
  const isLast = index === players.length - 1;

  function flip() {
    if (flipped) return;
    playCard();
    setFlipped(true);
  }

  function next() {
    if (isLast) {
      onComplete();
      return;
    }
    setFlipped(false);
    setIndex(index + 1);
  }

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.title}>{flipped ? player.name : `${player.name}, à toi de tirer`}</h1>
        <p className={styles.progress}>
          Carte {index + 1} sur {players.length}
        </p>
      </header>

      <div className={styles.stage}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.button
            key={player.id}
            type="button"
            className={styles.deal}
            aria-label={flipped ? character?.name : `Retourner la carte de ${player.name}`}
            onClick={flip}
            initial={{ opacity: 0, x: 90, rotate: 7 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            exit={{ opacity: 0, x: -90, rotate: -5 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <motion.span
              className={styles.card}
              initial={false}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 16 }}
            >
              <img src={cardBack} alt="" className={styles.face} />
              <img src={character?.image} alt="" className={`${styles.face} ${styles.front}`} />
            </motion.span>
          </motion.button>
        </AnimatePresence>
      </div>

      <motion.p className={styles.power} initial={false} animate={{ opacity: flipped ? 1 : 0 }} transition={{ delay: flipped ? 0.35 : 0, duration: 0.2 }}>
        {flipped && character ? powerEffect(character.power) : ""}
      </motion.p>

      <footer className={styles.footer}>
        <button type="button" className={styles.nextBtn} onClick={flipped ? next : flip}>
          {!flipped ? "Retourner la carte" : isLast ? "Voir la table" : "Joueur suivant"}
        </button>
      </footer>
    </div>
  );
}
