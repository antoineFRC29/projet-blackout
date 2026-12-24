import { MotionConfig } from "framer-motion";
import { useEffect, useState } from "react";
import { startGameSounds } from "./audio/gameSounds";
import { LobbyScreen } from "./components/Lobby/LobbyScreen";
import { CharacterPickScreen } from "./components/Pick/CharacterPickScreen";
import { CardDrawScreen } from "./components/Draw/CardDrawScreen";
import { RevealScreen } from "./components/Reveal/RevealScreen";
import { BoardScreen } from "./components/Board/BoardScreen";
import { useGameStore } from "./state/gameStore";
import { restoreSession, saveSession, type Phase } from "./state/persistence";
import { useWakeLock } from "./hooks/useWakeLock";
import type { Player } from "./game/types";

/** The phone's status bar matches what is under it: the tavern at home, the tapestry in a game. */
const BAR_COLORS = { lobby: "#24160d", game: "#161c2c" };

function resetRoster(players: Player[]): Player[] {
  return players.map((p) => ({
    ...p,
    characterId: null,
    position: 0,
    goulees: 0,
    powerUsed: false,
    turnsPlayed: 0,
    powerAvailableAtTurn: undefined,
    skipNextTurn: false,
    isDead: false,
  }));
}

/** Honours the phone's "reduce motion" setting: fades stay, slides and tumbles go. */
function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Game />
    </MotionConfig>
  );
}

function Game() {
  // Read once, before the first render, so a resumed game never flashes the lobby.
  const [saved] = useState(restoreSession);
  const [phase, setPhase] = useState<Phase>(saved?.phase ?? "lobby");
  const [roster, setRoster] = useState<Player[]>(saved?.roster ?? []);

  useEffect(() => {
    const save = () => saveSession(phase, roster);
    save();
    return useGameStore.subscribe(save);
  }, [phase, roster]);

  useEffect(() => {
    const color = phase === "lobby" ? BAR_COLORS.lobby : BAR_COLORS.game;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
    // Also seen past the page's edges, when the phone lets it bounce.
    document.documentElement.style.backgroundColor = color;
  }, [phase]);

  useWakeLock(phase !== "lobby");
  useEffect(startGameSounds, []);

  function endGame(players: Player[]) {
    setRoster(resetRoster(players));
    setPhase("lobby");
  }

  if (phase === "lobby") {
    return (
      <LobbyScreen
        initialPlayers={roster}
        onStart={(players, mode) => {
          setRoster(players);
          if (mode === "manual") {
            setPhase("pick");
            return;
          }
          useGameStore.getState().startGame(players);
          setPhase("draw");
        }}
      />
    );
  }

  if (phase === "pick") {
    return (
      <CharacterPickScreen
        players={roster}
        onComplete={(players) => {
          setRoster(players);
          useGameStore.getState().startGame(players);
          setPhase("summary");
        }}
      />
    );
  }

  if (phase === "draw") {
    return <CardDrawScreen players={roster} onComplete={() => setPhase("summary")} />;
  }

  if (phase === "summary") {
    return <RevealScreen players={roster} onContinue={() => setPhase("board")} />;
  }

  return <BoardScreen onEndGame={endGame} />;
}

export default App;
