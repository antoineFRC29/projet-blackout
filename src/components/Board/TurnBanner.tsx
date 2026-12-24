import { motion, AnimatePresence } from "framer-motion";
import type { Player } from "../../game/types";
import { getCharacter } from "../../game/characters";
import styles from "./TurnBanner.module.css";

interface TurnBannerProps {
  player: Player;
  hasPower?: boolean;
  powerDisabled?: boolean;
  powerLabel?: string;
  onUsePower?: () => void;
}

export function TurnBanner({ player, hasPower, powerDisabled, powerLabel, onUsePower }: TurnBannerProps) {
  const character = getCharacter(player.characterId);
  const displayName = character?.name ?? player.name;
  const initial = (character?.name ?? player.name).charAt(0).toUpperCase();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={player.id}
        className={styles.banner}
        style={{ "--player-color": character?.color } as React.CSSProperties}
        initial={{ opacity: 0, y: -10, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.94 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <span className={styles.avatar}>{character ? <img src={character.token} alt="" className={styles.avatarImg} /> : initial}</span>
        <span className={styles.text}>
          <span className={styles.kicker}>{character ? `${player.name}, à toi de jouer` : "À toi de jouer"}</span>
          <span className={styles.name}>{displayName}</span>
        </span>
        {hasPower && (
          <button
            type="button"
            className={styles.powerBtn}
            onClick={onUsePower}
            disabled={powerDisabled}
            aria-label={powerLabel === "Pouvoir" ? "Utiliser le pouvoir" : `Pouvoir : ${powerLabel}`}
          >
            {/* A torch flame. */}
            <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
              <path d="M12.500 1c.8 4.300 6.500 6.700 6.500 13a7 7 0 0 1-14 0c0-3.200 1.700-4.800 2.600-7.300 1.200.9 1.900 2 2.100 3.400C11.600 7.800 12.700 4.800 12.500 1ZM12.200 12c-.4 2-2.700 2.800-2.700 5.200a2.600 2.600 0 0 0 5.200 0c0-2-1.700-3-2.500-5.200Z" />
            </svg>
            <span>{powerLabel}</span>
          </button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
