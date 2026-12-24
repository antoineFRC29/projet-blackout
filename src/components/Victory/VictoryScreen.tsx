import { motion, useReducedMotion } from "framer-motion";
import type { Player } from "../../game/types";
import { getCharacter } from "../../game/characters";
import { useTapGuard } from "../../hooks/useTapGuard";
import styles from "./VictoryScreen.module.css";

interface VictoryScreenProps {
  winner: Player;
  /** Won because everyone else is out, not by reaching the finish. */
  lastStanding?: boolean;
  onNewGame: () => void;
}

/** Coins and gems that rain down behind the card. Laid out once, from the index, so the
 *  shower never reshuffles on a re-render. */
const shower = Array.from({ length: 30 }, (_, i) => ({
  kind: i % 3 === 0 ? (i % 2 === 0 ? styles.ruby : styles.sapphire) : styles.coin,
  style: {
    left: `${(i * 37) % 100}%`,
    "--size": `${10 + ((i * 7) % 11)}px`,
    "--sway": `${((i * 29) % 60) - 30}px`,
    animationDelay: `${((i * 13) % 24) / 10}s`,
    animationDuration: `${2.6 + ((i * 11) % 18) / 10}s`,
  } as React.CSSProperties,
}));

export function VictoryScreen({ winner, lastStanding, onNewGame }: VictoryScreenProps) {
  const character = getCharacter(winner.characterId);
  const reduced = useReducedMotion();
  // A tap meant to hurry the pawn along must not start a new game by accident.
  const guard = useTapGuard(winner.id);

  /** Each element's entrance; a plain fade when the phone asks for reduced motion. */
  const enter = (from: Record<string, number>, delay: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, ...from },
    animate: { opacity: 1, x: 0, y: 0, scale: 1, rotateY: 0 },
    transition: reduced ? { duration: 0.2 } : { delay, type: "spring" as const, stiffness: 130, damping: 15 },
  });

  return (
    <div className={styles.screen} role="dialog" aria-label="Victoire">
      <div className={styles.rays} aria-hidden="true" />
      <div className={styles.shower} aria-hidden="true">
        {shower.map((piece, i) => (
          <span key={i} className={`${styles.piece} ${piece.kind}`} style={piece.style} />
        ))}
      </div>

      <motion.div className={styles.ribbon} {...enter({ y: -60, scale: 0.7 }, 0.1)}>
        <svg viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M3 4H297L277 30L297 56H3L23 30Z" />
        </svg>
        <h2>Victoire !</h2>
      </motion.div>

      {/* Turns in from edge-on: any wider and the art would show mirrored on the way. */}
      <motion.div className={styles.card} {...enter({ scale: 0.35, rotateY: 90, y: 60 }, 0.3)}>
        <img src={character?.image ?? character?.token} alt={character?.name ?? winner.name} />
      </motion.div>

      <motion.div className={styles.text} {...enter({ y: 24 }, 0.75)}>
        <p className={styles.name}>{character?.name ?? winner.name}</p>
        <p className={styles.player}>{lastStanding ? `Dernier en jeu : ${winner.name} remporte la partie` : `${winner.name} remporte la partie`}</p>
      </motion.div>

      <motion.button type="button" className={styles.button} onClick={() => guard(onNewGame)} {...enter({ y: 24 }, 1)}>
        Nouvelle partie
      </motion.button>
    </div>
  );
}
