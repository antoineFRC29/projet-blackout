import { HOP_DURATION_MS, MAX_WALK_MS } from "../game/motion";
import { useGameStore } from "../state/gameStore";
import { playCard, playCoins, playDice, playDrink, playSteps, playVictory, unlockAudio } from "./sound";

/** Listens to the game and plays what is happening. Returns a function that stops listening. */
export function startGameSounds() {
  let hushSteps = () => {};
  document.addEventListener("pointerup", unlockAudio);

  const unsubscribe = useGameStore.subscribe((state, before) => {
    if (state.isRolling && !before.isRolling) playDice();

    if (state.walkSkips !== before.walkSkips) hushSteps();
    else if (state.isResolving && state.players !== before.players) {
      const squares = Math.max(0, ...state.players.map((p, i) => Math.abs(p.position - (before.players[i]?.position ?? p.position))));
      hushSteps = playSteps(squares, Math.min(squares * HOP_DURATION_MS, MAX_WALK_MS) / 1000);
    }

    if (state.winnerId && !before.winnerId) playVictory();

    const shown = state.reveal !== before.reveal ? state.reveal : state.powerResult !== before.powerResult ? state.powerResult : null;
    // A big moment plays its own sounds, in step with its scene.
    if (shown && !shown.moment) {
      if (shown.image || shown.kind === "action" || shown.kind === "event" || shown.kind === "info") playCard();
      else if (shown.kind === "positive") playDrink();
      else playCoins();
    }
  });

  return () => {
    hushSteps();
    unsubscribe();
    document.removeEventListener("pointerup", unlockAudio);
  };
}
