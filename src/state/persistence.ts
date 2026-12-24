import { actionCards, eventCards } from "../data/cards";
import { characters } from "../data/characters";
import { squares } from "../data/squares";
import type { Player, Reveal } from "../game/types";
import { useGameStore } from "./gameStore";

/** Saves the evening's game on the device, so a reload or a tab killed by the phone doesn't lose it. */

export type Phase = "lobby" | "pick" | "draw" | "summary" | "board";

const KEY = "blackout:session";
/** Bump when the saved shape (or the board) changes incompatibly: older saves are then ignored. */
const VERSION = 1;

type Store = ReturnType<typeof useGameStore.getState>;

const GAME_KEYS = [
  "players",
  "currentPlayerIndex",
  "dieValues",
  "pendingMalus",
  "pendingPowerChoice",
  "reveal",
  "playersAfterReveal",
  "winnerId",
  "pendingDiceBonus",
  "lastMoveTotal",
  "powerResult",
  "flavorReveal",
  "actionDeck",
  "eventDeck",
] as const;

type SavedGame = Pick<Store, (typeof GAME_KEYS)[number]>;

interface Session {
  phase: Phase;
  roster: Player[];
}

const phases: Phase[] = ["lobby", "pick", "draw", "summary", "board"];

/** The lobby and the character pick happen before the game store is started. */
function hasGame(phase: Phase) {
  return phase !== "lobby" && phase !== "pick";
}

export function saveSession(phase: Phase, roster: Player[]) {
  const state = useGameStore.getState();
  // A roll or a walk in progress is driven by timers that die with the page, so keep the last
  // settled snapshot instead: reloading mid-move simply replays that roll.
  if (hasGame(phase) && (state.isRolling || state.isResolving)) return;

  const game = hasGame(phase) ? Object.fromEntries(GAME_KEYS.map((k) => [k, state[k]])) : null;
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, phase, roster, game }));
  } catch {
    // Storage full or blocked (private browsing): the game still works, it just isn't saved.
  }
}

function isPlayer(value: unknown, needsCharacter: boolean): value is Player {
  const p = value as Player | null;
  if (!p || typeof p.id !== "string" || typeof p.name !== "string") return false;
  if (!needsCharacter) return true;
  return (
    characters.some((c) => c.id === p.characterId) &&
    Number.isInteger(p.position) &&
    p.position >= 0 &&
    p.position < squares.length
  );
}

/** A new deployment can rename the image files, which would leave a saved card with a broken picture. */
function withValidImage(reveal: Reveal | null): Reveal | null {
  if (!reveal?.image || characters.some((c) => c.image === reveal.image)) return reveal;
  return { ...reveal, image: undefined };
}

function readSession(): (Session & { game: SavedGame | null }) | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!data || data.version !== VERSION || !phases.includes(data.phase)) return null;
    const phase = data.phase as Phase;
    const roster: Player[] = data.roster;
    if (!Array.isArray(roster) || !roster.every((p) => isPlayer(p, hasGame(phase)))) return null;
    if (phase !== "lobby" && roster.length < 2) return null;
    if (!hasGame(phase)) return { phase, roster, game: null };

    const game: SavedGame = data.game;
    if (!game || !Array.isArray(game.players) || game.players.length < 2) return null;
    if (!game.players.every((p) => isPlayer(p, true)) || !game.players[game.currentPlayerIndex]) return null;
    return {
      phase,
      roster,
      game: {
        ...game,
        // Absent from games saved before this field existed.
        playersAfterReveal: game.playersAfterReveal ?? null,
        reveal: withValidImage(game.reveal),
        powerResult: withValidImage(game.powerResult),
        flavorReveal: withValidImage(game.flavorReveal),
        actionDeck: game.actionDeck.filter((id) => actionCards.some((c) => c.id === id)),
        eventDeck: game.eventDeck.filter((id) => eventCards.some((c) => c.id === id)),
      },
    };
  } catch {
    return null;
  }
}

/** Reloads the saved session into the game store; null when there is nothing usable to resume. */
export function restoreSession(): Session | null {
  const saved = readSession();
  if (!saved) return null;
  if (saved.game) useGameStore.setState({ ...saved.game, isRolling: false, isResolving: false });
  return { phase: saved.phase, roster: saved.roster };
}
