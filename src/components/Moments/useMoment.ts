import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import type { Moment, Reveal } from "../../game/types";

/** When each step of a scene starts, in ms. The text waits for the last one. */
const STEPS: Record<Moment["kind"], number[]> = {
  // The first throws, the second throws, the result.
  duel: [650, 1500, 2350],
  // The card tears, the verdict.
  death: [700, 1500],
  // The chain flies, the token is dragged back, the verdict.
  pull: [650, 1050, 2000],
  // The portraits trade places, the verdict.
  swap: [700, 1750],
  home: [],
};

/** Runs the scene of a card: how far it has got, and a way to jump to its end. */
export function useMoment(reveal: Reveal | null) {
  const reduced = useReducedMotion();
  const [progress, setProgress] = useState<{ reveal: Reveal | null; step: number }>({ reveal: null, step: 0 });
  const steps = reveal?.moment ? STEPS[reveal.moment.kind] : [];
  const last = steps.length;
  const step = reduced ? last : progress.reveal === reveal ? progress.step : 0;

  useEffect(() => {
    if (!reveal?.moment) return;
    const timers = STEPS[reveal.moment.kind].map((ms, i) =>
      window.setTimeout(() => setProgress((p) => ({ reveal, step: Math.max(i + 1, p.reveal === reveal ? p.step : 0) })), ms)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [reveal]);

  return { step, done: step >= last, finish: () => setProgress({ reveal, step: last }) };
}
