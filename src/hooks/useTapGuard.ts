import { useEffect, useRef } from "react";

const ARM_DELAY_MS = 350;

/** Ignores taps for a moment after `shown` appears, so the second tap of someone hurrying
 *  the pawn along can't close the card (or pick a target) before anyone has seen it. */
export function useTapGuard(shown: unknown) {
  const shownAt = useRef(0);
  useEffect(() => {
    if (shown) shownAt.current = performance.now();
  }, [shown]);
  return (action: () => void) => {
    if (performance.now() - shownAt.current >= ARM_DELAY_MS) action();
  };
}
