import { motion, AnimatePresence } from "framer-motion";
import type { Player } from "../../game/types";
import { getCharacter } from "../../game/characters";
import { useTapGuard } from "../../hooks/useTapGuard";
import styles from "./PlayerChoiceOverlay.module.css";

interface PlayerChoiceOverlayProps {
  /** The pending choice, or null when there is nothing to pick. */
  choice: { playerId: string } | null;
  players: Player[];
  /** The question, given the first name of the player who decides. */
  question: (name: string) => string;
  /** Leaves out eliminated players (a power needs a pawn on the board; a drink doesn't). */
  onBoardOnly?: boolean;
  onChoose: (targetId: string) => void;
}

/** "Pick another player": who receives the goulées, or who a power targets. */
export function PlayerChoiceOverlay({ choice, players, question, onBoardOnly, onChoose }: PlayerChoiceOverlayProps) {
  const chooser = players.find((p) => p.id === choice?.playerId);
  const options = players.filter((p) => p.id !== chooser?.id && !(onBoardOnly && p.isDead));
  const guard = useTapGuard(choice);

  return (
    <AnimatePresence>
      {choice && chooser && (
        <motion.div className={styles.backdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            className={styles.card}
            role="dialog"
            aria-label={question(chooser.name)}
            initial={{ y: 24, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <img src={getCharacter(chooser.characterId)?.token} alt="" className={styles.chooser} />
            <h2 className={styles.question}>{question(chooser.name)}</h2>
            <ul className={styles.list}>
              {options.map((p) => {
                const character = getCharacter(p.characterId);
                return (
                  <li key={p.id}>
                    <button type="button" className={styles.option} onClick={() => guard(() => onChoose(p.id))}>
                      <img src={character?.token} alt="" className={styles.token} />
                      <span className={styles.text}>
                        <span className={styles.name}>{p.name}</span>
                        <span className={styles.character}>{character?.name}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
