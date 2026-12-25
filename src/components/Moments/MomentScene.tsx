import { motion } from "framer-motion";
import { useEffect } from "react";
import { playClash, playDeath, playDice, playFall } from "../../audio/sound";
import { getCharacter } from "../../game/characters";
import type { DuelSide, Moment } from "../../game/types";
import { Cube } from "../Die/Cube";
import startArt from "../../assets/board/square-start.webp";
import swordsArt from "../../assets/board/square-action.webp";
import styles from "./MomentScene.module.css";

interface MomentSceneProps {
  moment: Moment;
  /** How far the scene has got (see useMoment). */
  step: number;
}

/** The big moments of a game, acted out at the top of their card. */
export function MomentScene({ moment, step }: MomentSceneProps) {
  if (moment.kind === "duel") return <Duel sides={moment.sides} step={step} />;
  if (moment.kind === "death") return <Death characterId={moment.characterId} torn={step >= 1} />;
  return <Home characterId={moment.characterId} from={moment.from} />;
}

const sum = (dice: [number, number]) => dice[0] + dice[1];

function Duel({ sides, step }: { sides: [DuelSide, DuelSide]; step: number }) {
  useEffect(() => {
    if (step === 0) playClash();
    else if (step < 3) playDice();
  }, [step]);

  const over = step >= 3;
  const totals = sides.map((s) => sum(s.dice));

  return (
    <div className={styles.duel}>
      {sides.map((side, i) => {
        const character = getCharacter(side.characterId);
        const thrown = step > i;
        const outcome = !over || totals[0] === totals[1] ? "" : totals[i] > totals[1 - i] ? styles.winner : styles.loser;
        return (
          <motion.div
            key={side.characterId}
            className={`${styles.fighter} ${outcome}`}
            initial={{ x: i === 0 ? "-60%" : "60%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.38, ease: [0.5, 0, 0.9, 0.6] }}
          >
            <div className={styles.portrait} role="img" aria-label={character?.name} style={{ backgroundImage: `url(${character?.image})` }} />
            <div className={styles.throw} style={{ opacity: thrown ? 1 : 0 }}>
              {side.dice.map((value, d) => (
                <span key={d} className={styles.die}>
                  <Cube value={value} isRolling={step === i + 1} direction={d === 0 ? 1 : -1} />
                </span>
              ))}
            </div>
            <span className={styles.total} style={{ opacity: step > i + 1 ? 1 : 0 }}>
              {totals[i]}
            </span>
          </motion.div>
        );
      })}
      <motion.img
        src={swordsArt}
        alt=""
        className={styles.swords}
        initial={{ scale: 2.4, opacity: 0, rotate: -40 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ delay: 0.28, type: "spring", stiffness: 260, damping: 15 }}
      />
    </div>
  );
}

function Death({ characterId, torn }: { characterId: string; torn: boolean }) {
  const image = getCharacter(characterId)?.image;
  useEffect(() => {
    if (torn) playDeath();
  }, [torn]);

  return (
    <div className={`${styles.death} ${torn ? styles.torn : ""}`}>
      {[styles.leftHalf, styles.rightHalf].map((half, i) => (
        <motion.img
          key={half}
          src={image}
          alt=""
          className={half}
          animate={torn ? { x: i ? "13%" : "-13%", y: i ? "7%" : "3%", rotate: i ? 9 : -7 } : { x: 0, y: 0, rotate: 0 }}
          transition={{ duration: 0.7, ease: [0.2, 0.8, 0.3, 1] }}
        />
      ))}
    </div>
  );
}

/** Where the token touches the road on its way down, from its square to the start medallion. */
const FALL = {
  left: ["84%", "68%", "52%", "38%", "19%"],
  y: [0, -34, 0, -20, 0, -10, 0, -16, 0],
};

function Home({ characterId, from }: { characterId: string | null; from: number }) {
  const token = getCharacter(characterId)?.token;
  useEffect(playFall, []);

  return (
    <div className={styles.home} role="img" aria-label={`Le pion retourne de la case ${from} au départ`}>
      <svg className={styles.road} viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="M40 10H262" />
      </svg>
      <motion.img
        src={startArt}
        alt=""
        className={styles.start}
        animate={{ scale: [1, 1, 1.09, 0.98, 1] }}
        transition={{ duration: 1.35, times: [0, 0.7, 0.78, 0.9, 1] }}
      />
      <span className={styles.from}>{from}</span>
      <motion.img
        src={token}
        alt=""
        className={styles.token}
        initial={{ left: FALL.left[0], y: 0, rotate: 0 }}
        animate={{ left: FALL.left, y: FALL.y, rotate: -720 }}
        transition={{ duration: 0.95, ease: "easeIn", y: { duration: 0.95, ease: "easeInOut" } }}
      />
    </div>
  );
}
