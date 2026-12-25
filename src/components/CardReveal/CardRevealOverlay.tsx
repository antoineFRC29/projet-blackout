import { motion, AnimatePresence } from "framer-motion";
import type { Reveal } from "../../game/types";
import { getCharacter } from "../../game/characters";
import { useTapGuard } from "../../hooks/useTapGuard";
import { MomentScene } from "../Moments/MomentScene";
import { useMoment } from "../Moments/useMoment";
import cardAction from "../../assets/board/card-action.webp";
import cardEvent from "../../assets/board/card-event.webp";
import styles from "./CardRevealOverlay.module.css";

interface CardRevealOverlayProps {
  reveal: Reveal | null;
  onDismiss: () => void;
  /** Stack this above a same-time regular reveal — used for Lucien's roll-triggered flavor toast, which can land on screen at the same moment as the square's own effect card. */
  priority?: boolean;
}

/** The two drawn-card families: artwork, banner wording, and where to crop the artwork. */
const decks: Partial<Record<Reveal["kind"], { art: string; label: string; focus: string }>> = {
  action: { art: cardAction, label: "Carte Action", focus: "38%" },
  event: { art: cardEvent, label: "Carte Événement", focus: "43%" },
};

/** Long card quotes and sentences step down a size so the card keeps its artwork. */
function sizeClass(text: string, medium: number, long: number) {
  if (text.length > long) return styles.long;
  return text.length > medium ? styles.medium : "";
}

function Seal({ kind }: { kind: Reveal["kind"] }) {
  return (
    <span className={`${styles.seal} ${styles[kind]}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {kind === "positive" && <path d="M5 8h10v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM15 11h2.5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H15M5 8a3 3 0 0 1 3-4 3 3 0 0 1 5 0 2.5 2.5 0 0 1 2 4" />}
        {kind === "negative" && <path d="M4 12h14M13 6l6 6-6 6" />}
        {kind !== "positive" && kind !== "negative" && <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z" />}
      </svg>
    </span>
  );
}

export function CardRevealOverlay({ reveal, onDismiss, priority }: CardRevealOverlayProps) {
  // A character-specific reveal (a power result, Loïc's skip…) shows that character's own
  // card; a genuinely drawn Action/Event card shows its own art; anything else (goulée
  // amounts, "retour à la case départ") stays plain — no card justifies a picture there.
  const deck = reveal && !reveal.image ? decks[reveal.kind] : undefined;
  const mover = reveal?.move ? getCharacter(reveal.move.characterId) : undefined;
  // A duel or a death is acted out first; its text and button wait for the end, or for a tap.
  const moment = reveal?.moment;
  const onStage = moment && moment.kind !== "home";
  const { step, done, finish } = useMoment(reveal);
  const guard = useTapGuard(done ? reveal : null);

  return (
    <AnimatePresence>
      {reveal && (
        <motion.div
          className={`${styles.backdrop} ${deck ? styles[`${reveal.kind}Glow`] : ""}`}
          style={priority ? { zIndex: 25 } : undefined}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className={styles.frame}
            initial={{ y: 24, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.inner} onClick={done ? undefined : finish}>
              {onStage && <MomentScene key={reveal.body} moment={moment} step={step} />}
              {deck && (
                <>
                  <div
                    className={styles.art}
                    role="img"
                    aria-label={deck.label}
                    style={{ backgroundImage: `url(${deck.art})`, backgroundPositionY: deck.focus }}
                  />
                  <div className={`${styles.ribbon} ${styles[reveal.kind]}`} aria-hidden="true">
                    <svg viewBox="0 0 280 44" preserveAspectRatio="none">
                      <path d="M2 3H278L262 22L278 41H2L18 22Z" />
                    </svg>
                    <span>{deck.label}</span>
                  </div>
                </>
              )}
              {reveal.image && <img src={reveal.image} alt="" className={styles.portrait} />}

              <div className={`${styles.parchment} ${done ? "" : styles.waiting}`}>
                {moment?.kind === "home" ? (
                  !deck && <MomentScene moment={moment} step={step} />
                ) : (
                  !deck && !reveal.image && !moment && <Seal kind={reveal.kind} />
                )}
                <h2 className={`${styles.title} ${sizeClass(reveal.title, 18, 40)}`}>{reveal.title}</h2>
                {deck && reveal.kind === "event" && (
                  <svg className={styles.divider} viewBox="0 0 150 12" aria-hidden="true">
                    <path d="M4 6h56M90 6h56" />
                    <path className={styles.gem} d="M75 1l6 5-6 5-6-5z" />
                  </svg>
                )}
                <p className={`${styles.body} ${sizeClass(reveal.body, 45, 110)}`}>{reveal.body}</p>
                {deck && moment?.kind === "home" && <MomentScene moment={moment} step={step} />}
                {reveal.move && (
                  <div className={styles.move} role="img" aria-label={`Le pion passe de la case ${reveal.move.from} à la case ${reveal.move.to}`}>
                    {mover && <img src={mover.token} alt="" />}
                    <span>{reveal.move.from}</span>
                    <svg viewBox="0 0 54 18" aria-hidden="true">
                      <path d="M2 9h46" strokeDasharray="4 8" />
                      <path d="M42 3l9 6-9 6" />
                    </svg>
                    <span className={styles.destination}>{reveal.move.to}</span>
                  </div>
                )}
                <button
                  type="button"
                  className={`${styles.button} ${deck ? styles[`${reveal.kind}Button`] : ""}`}
                  onClick={() => guard(onDismiss)}
                >
                  Continuer
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
