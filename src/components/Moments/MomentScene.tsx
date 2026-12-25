import { motion } from "framer-motion";
import { useEffect } from "react";
import { playChain, playClash, playDeath, playDice, playDrag, playFall, playSwap } from "../../audio/sound";
import { getCharacter } from "../../game/characters";
import type { DuelSide, Moment, SwapSide } from "../../game/types";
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
  if (moment.kind === "pull") return <Pull {...moment} step={step} />;
  if (moment.kind === "swap") return <Swap sides={moment.sides} swapped={step >= 1} />;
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

interface PullProps {
  characterId: string;
  targetId: string | null;
  from: number;
  to: number;
  step: number;
}

/** Céssou's chain flies to the leader's token and drags it back to his square. */
function Pull({ characterId, targetId, from, to, step }: PullProps) {
  const puller = getCharacter(characterId);
  const target = getCharacter(targetId);
  useEffect(() => {
    if (step === 1) playChain();
    else if (step === 2) playDrag();
  }, [step]);

  const caught = step >= 2;
  // Both start from the far square, so the chain is taut even if a slow phone skipped its flight.
  const drag = { duration: 0.75, ease: [0.5, 0, 0.3, 1] as const };

  return (
    <div className={styles.pull} role="img" aria-label={`${puller?.name} ramène ${target?.name} de la case ${from} à la case ${to}`}>
      <motion.div
        className={styles.puller}
        style={{ backgroundImage: `url(${puller?.image})` }}
        initial={{ scale: 1.12 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
      <div className={styles.lane}>
        <svg className={styles.road} viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 10H300" />
        </svg>
        <span className={styles.from} style={{ left: "17%" }}>
          {to}
        </span>
        <span className={styles.from}>{from}</span>
        <motion.span
          className={styles.chain}
          initial={{ width: "0%" }}
          animate={{ width: step === 0 ? "0%" : caught ? ["66%", "16%"] : "66%" }}
          transition={caught ? drag : { duration: 0.3, ease: "easeOut" }}
        />
        <img src={puller?.token} alt="" className={styles.token} style={{ left: "17%" }} />
        <motion.img
          src={target?.token}
          alt=""
          className={styles.token}
          initial={{ left: "84%", rotate: 0 }}
          animate={{ left: caught ? ["84%", "34%"] : "84%", rotate: caught ? [0, -16, 10, -12, 0] : 0 }}
          transition={{ left: drag, rotate: { duration: 0.85 } }}
        />
      </div>
    </div>
  );
}

/** Corentin the portraitist: two framed portraits trade places on the wall. The square numbers stay put. */
function Swap({ sides, swapped }: { sides: [SwapSide, SwapSide]; swapped: boolean }) {
  useEffect(() => {
    if (swapped) playSwap();
  }, [swapped]);

  const spots = ["27%", "73%"];
  const move = { duration: 0.85, ease: "easeInOut" as const };

  return (
    <div className={styles.swap}>
      {sides.map((side, i) => {
        const character = getCharacter(side.characterId);
        const front = i === 0;
        return (
          <motion.div
            key={i}
            className={styles.painting}
            style={{ zIndex: front ? 2 : 1 }}
            role="img"
            aria-label={character?.name}
            initial={{ left: spots[i], y: 0, scale: 1, rotate: 0 }}
            animate={
              swapped
                ? { left: spots[1 - i], y: front ? [0, 14, 0] : [0, -16, 0], scale: front ? [1, 1.14, 1] : [1, 0.8, 1], rotate: front ? [0, 7, -3, 0] : [0, -6, 3, 0] }
                : { left: spots[i], y: 0, scale: 1, rotate: 0 }
            }
            transition={move}
          >
            <span style={{ backgroundImage: `url(${character?.image})` }} />
          </motion.div>
        );
      })}
      {sides.map((side, i) => (
        <span key={i} className={styles.plaque} style={{ left: spots[i] }}>
          {side.square}
        </span>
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
