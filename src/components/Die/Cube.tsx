import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { useLayoutEffect } from "react";
import { ROLL_DURATION_MS } from "../../game/motion";
import styles from "./Cube.module.css";

/** Pips on a 3×3 grid, numbered left to right, top to bottom. */
const PIPS: Record<number, number[]> = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

/** Where each face sits on the cube (opposite faces add up to 7) … */
const SIDES: Record<number, string> = {
  1: "rotateY(0deg)",
  2: "rotateX(90deg)",
  3: "rotateY(90deg)",
  4: "rotateY(-90deg)",
  5: "rotateX(-90deg)",
  6: "rotateY(180deg)",
};

/** … and how the cube must turn to bring that face to the front. */
const TURNS: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: -90, y: 0 },
  3: { x: 0, y: -90 },
  4: { x: 0, y: 90 },
  5: { x: 90, y: 0 },
  6: { x: 0, y: 180 },
};

interface CubeProps {
  value: number;
  isRolling: boolean;
  /** Which way it tumbles, so the two dice don't move as one. */
  direction: 1 | -1;
}

/** The next angle showing `target`, at least `turns` full turns further on from `from`. */
function spinTo(from: number, target: number, turns: number, direction: 1 | -1) {
  const least = from + direction * turns * 360;
  const rest = direction === 1 ? Math.ceil((least - target) / 360) : Math.floor((least - target) / 360);
  return target + rest * 360;
}

/** A bone die: a real cube that tumbles and lands on `value`. */
export function Cube({ value, isRolling, direction }: CubeProps) {
  const reduced = useReducedMotion();
  const rotateX = useMotionValue(TURNS[value].x);
  const rotateY = useMotionValue(TURNS[value].y);
  const y = useMotionValue(0);

  useLayoutEffect(() => {
    const target = TURNS[value];
    if (!isRolling || reduced) {
      rotateX.jump(target.x);
      rotateY.jump(target.y);
      y.jump(0);
      return;
    }
    const seconds = ROLL_DURATION_MS / 1000;
    const spin = { duration: seconds, ease: [0.2, 0.7, 0.3, 1] as const };
    const running = [
      animate(rotateX, spinTo(rotateX.get(), target.x, 1, direction), spin),
      animate(rotateY, spinTo(rotateY.get(), target.y, 1, 1), spin),
      animate(y, [0, -34, 0, -9, 0], { duration: seconds, times: [0, 0.3, 0.62, 0.8, 1], ease: "easeInOut" }),
    ];
    return () => running.forEach((a) => a.stop());
  }, [value, isRolling, reduced, direction, rotateX, rotateY, y]);

  return (
    <motion.span className={styles.scene} style={{ y }}>
      <span className={styles.tilt}>
        <motion.span className={styles.cube} style={{ rotateX, rotateY }}>
          {Object.entries(SIDES).map(([side, transform]) => (
            <span key={side} className={styles.side} style={{ transform }}>
              <span className={styles.core} />
              <span className={styles.face}>
                {PIPS[Number(side)].map((cell) => (
                  <i key={cell} style={{ gridArea: `${Math.ceil(cell / 3)} / ${((cell - 1) % 3) + 1}` }} />
                ))}
              </span>
            </span>
          ))}
        </motion.span>
      </span>
    </motion.span>
  );
}
