import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useGameStore, hasUsablePower, isPowerReady } from "../../state/gameStore";
import { squares } from "../../data/squares";
import { generateBoardPoints, defaultBoardConfig } from "../../game/boardGeometry";
import { getCharacter } from "../../game/characters";
import type { Player } from "../../game/types";
import { BoardScene } from "./BoardScene";
import { BoardSquare } from "./BoardSquare";
import { Pawn } from "../Pawn/Pawn";
import { Die } from "../Die/Die";
import { TurnBanner } from "./TurnBanner";
import { CardRevealOverlay } from "../CardReveal/CardRevealOverlay";
import { PlayerChoiceOverlay } from "../PlayerChoice/PlayerChoiceOverlay";
import { CharactersOverlay } from "../Characters/CharactersOverlay";
import { ConfirmDialog } from "../Confirm/ConfirmDialog";
import { Logo } from "../Logo/Logo";
import { SoundToggle } from "../SoundToggle/SoundToggle";
import { VictoryScreen } from "../Victory/VictoryScreen";
import styles from "./BoardScreen.module.css";

const points = generateBoardPoints();
const { viewBoxWidth: W, viewBoxHeight: H } = defaultBoardConfig;

/** In board units, relative to a lone pawn's spot above its square. */
const pawnOffsets = [
  { x: 0, y: 0 },
  { x: -24, y: -8 },
  { x: 24, y: -8 },
  { x: -14, y: 18 },
  { x: 14, y: 18 },
  { x: 0, y: -26 },
  { x: -26, y: 10 },
  { x: 26, y: 10 },
];
const noOffset = { x: 0, y: 0 };

/** Everyone waits together on the start medallion: smaller pawns, in rows above it so its name stays readable. */
const startOffsets = [
  { x: 0, y: -10 },
  { x: -32, y: -4 },
  { x: 32, y: -4 },
  { x: -17, y: -38 },
  { x: 17, y: -38 },
  { x: 48, y: -36 },
  { x: 60, y: -10 },
  { x: 76, y: -38 },
];

interface BoardScreenProps {
  onEndGame: (players: Player[]) => void;
}

export function BoardScreen({ onEndGame }: BoardScreenProps) {
  const players = useGameStore((s) => s.players);
  const currentPlayerIndex = useGameStore((s) => s.currentPlayerIndex);
  const dieValues = useGameStore((s) => s.dieValues);
  const isRolling = useGameStore((s) => s.isRolling);
  const isResolving = useGameStore((s) => s.isResolving);
  const pendingMalus = useGameStore((s) => s.pendingMalus);
  const pendingPowerChoice = useGameStore((s) => s.pendingPowerChoice);
  const reveal = useGameStore((s) => s.reveal);
  const winnerId = useGameStore((s) => s.winnerId);
  const lastMoveTotal = useGameStore((s) => s.lastMoveTotal);
  const powerResult = useGameStore((s) => s.powerResult);
  const flavorReveal = useGameStore((s) => s.flavorReveal);
  const rollDie = useGameStore((s) => s.rollDie);
  const chooseMalusTarget = useGameStore((s) => s.chooseMalusTarget);
  const choosePowerTarget = useGameStore((s) => s.choosePowerTarget);
  const dismissReveal = useGameStore((s) => s.dismissReveal);
  const usePower = useGameStore((s) => s.usePower);
  const skipWalk = useGameStore((s) => s.skipWalk);
  const dismissPowerResult = useGameStore((s) => s.dismissPowerResult);
  const dismissFlavorReveal = useGameStore((s) => s.dismissFlavorReveal);

  const [showCharacters, setShowCharacters] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const currentPlayer = players[currentPlayerIndex];
  const winner = players.find((p) => p.id === winnerId);
  const currentCharacter = getCharacter(currentPlayer.characterId);

  const hasPower = hasUsablePower(currentCharacter, players);
  const powerReady = isPowerReady(currentPlayer, currentCharacter);
  const powerBusy = isRolling || isResolving || !!reveal || !!winnerId || !!pendingMalus || !!pendingPowerChoice || !!powerResult;
  const powerDisabled = !hasPower || !powerReady || powerBusy;
  const basileSquareId = players.find((p) => p.characterId === "basile" && !p.isDead)?.position;
  const turnsToPower = Math.max(1, (currentPlayer.powerAvailableAtTurn ?? 5) - (currentPlayer.turnsPlayed ?? 0));
  const powerLabel = powerReady
    ? "Pouvoir"
    : currentCharacter?.id === "cessou"
      ? `${turnsToPower} tour${turnsToPower > 1 ? "s" : ""}`
      : "Utilisé";

  const bySquare = useMemo(() => {
    const map = new Map<number, typeof players>();
    for (const p of players) {
      const list = map.get(p.position) ?? [];
      list.push(p);
      map.set(p.position, list);
    }
    return map;
  }, [players]);

  // How many squares should stay visible on screen while a pawn is walking — enough
  // to see the movement land, not the whole 67-square track.
  const VISIBLE_SQUARES_WHILE_WALKING = 20;

  // The scale that fits that many squares in the viewport — used to zoom the camera
  // out a bit while a pawn is walking, so the group can see where it's headed.
  const [fitScale, setFitScale] = useState(1);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    const board = boardRef.current;
    if (!el || !board) return;
    const measure = () => {
      const rowsVisible = VISIBLE_SQUARES_WHILE_WALKING / defaultBoardConfig.cols;
      const visibleViewBoxHeight = rowsVisible * defaultBoardConfig.rowGap;
      const visiblePixelHeight = board.offsetWidth * (visibleViewBoxHeight / W);
      setFitScale(Math.min(1, el.clientHeight / visiblePixelHeight));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    const board = boardRef.current;
    if (!el || !board) return;
    // The CSS scale animation shrinks content around the top-center origin without
    // changing the scroll container's own (unscaled) layout size — so the target
    // point's on-screen position has to be scaled down to match before centering.
    const scale = isResolving ? fitScale : 1;
    const point = points[currentPlayer.position];
    const containerHeight = el.clientHeight;
    const boardPixelHeight = board.offsetWidth * (H / W);
    const targetY = (point.y / H) * boardPixelHeight * scale - containerHeight / 2;
    el.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
  }, [currentPlayer.position, currentPlayer.id, isResolving, fitScale]);

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.topRow}>
          <button type="button" className={styles.roundBtn} onClick={() => setShowCharacters(true)} aria-label="Les personnages">
            {/* A knight's helmet. */}
            <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
              <path d="M12 1.5c-5 1.2-7.5 4.6-7.5 9.500V18l5.700 4.500h3.600l5.700-4.500V11C19.500 6.100 17 2.700 12 1.500ZM6.500 10.500l4.600 1.300v1.900L6.500 12.800ZM17.500 10.500l-4.600 1.300v1.900l4.600-.9ZM8.300 15.800h1.300v3.200l-1.300-1ZM14.400 15.800h1.300v2.200l-1.300 1ZM11.350 15.800h1.300v4.400h-1.300Z" />
            </svg>
          </button>
          <Logo height={40} />
          <button type="button" className={styles.roundBtn} onClick={() => setShowQuitConfirm(true)} aria-label="Quitter la partie">
            {/* The tavern door. */}
            <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
              <path d="M12 1.500C7.300 1.500 4 5 4 9.500V22h16V9.500C20 5 16.700 1.500 12 1.500ZM6 20V9.500c0-2.900 1.900-5.300 4.500-5.900V20ZM13.500 20V3.600c2.600.6 4.500 3 4.500 5.900V20ZM14.600 11.500h1.600v3h-1.600Z" />
            </svg>
          </button>
        </div>
        <TurnBanner
          player={currentPlayer}
          hasPower={hasPower}
          powerDisabled={powerDisabled}
          powerLabel={powerLabel}
          onUsePower={usePower}
        />
      </header>

      <div className={styles.mapFrame}>
        {/* A tap while the pawn is walking jumps straight to the result (a scroll doesn't count). */}
        <div className={styles.boardScroll} ref={scrollRef} onClick={skipWalk}>
          <motion.div
            ref={boardRef}
            className={styles.boardInner}
            animate={{ scale: isResolving ? fitScale : 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "top center", aspectRatio: `${W} / ${H}` }}
          >
            <BoardScene />
            {squares.map((square, i) => (
              <BoardSquare key={square.id} square={square} point={points[i]} isHalo={square.id === basileSquareId} />
            ))}
            {players.map((p) => {
              const group = bySquare.get(p.position) ?? [];
              const idx = group.findIndex((gp) => gp.id === p.id);
              return (
                <Pawn
                  key={p.id}
                  player={p}
                  points={points}
                  isActive={p.id === currentPlayer.id}
                  offset={(p.position === 0 ? startOffsets : pawnOffsets)[idx] ?? noOffset}
                  small={p.position === 0}
                />
              );
            })}
          </motion.div>
        </div>
      </div>

      <footer className={styles.footer} onClick={skipWalk}>
        <SoundToggle className={`${styles.roundBtn} ${styles.sound}`} />
        <Die
          values={dieValues}
          isRolling={isRolling}
          showTotal={isResolving || !!pendingMalus || !!reveal}
          total={lastMoveTotal}
          disabled={isRolling || isResolving || !!reveal || !!winnerId || !!pendingMalus || !!pendingPowerChoice || !!powerResult}
          onRoll={rollDie}
        />
      </footer>

      <CardRevealOverlay reveal={reveal} onDismiss={dismissReveal} />
      <CardRevealOverlay reveal={powerResult} onDismiss={dismissPowerResult} />
      <CardRevealOverlay reveal={flavorReveal} onDismiss={dismissFlavorReveal} priority />
      <PlayerChoiceOverlay
        choice={pendingMalus}
        players={players}
        question={(name) => `${name} donne ${pendingMalus?.amount} goulée${pendingMalus?.amount === 1 ? "" : "s"} à qui ?`}
        onChoose={chooseMalusTarget}
      />
      <PlayerChoiceOverlay
        choice={pendingPowerChoice}
        players={players}
        question={(name) => `${name} échange sa place avec qui ?`}
        onBoardOnly
        onChoose={choosePowerTarget}
      />
      {winner && <VictoryScreen winner={winner} lastStanding={players.filter((p) => !p.isDead).length === 1} onNewGame={() => onEndGame(players)} />}
      <CharactersOverlay open={showCharacters} players={players} onClose={() => setShowCharacters(false)} />
      <ConfirmDialog
        open={showQuitConfirm}
        title="Quitter la partie ?"
        body="La partie en cours sera arrêtée pour tout le monde. Vous pourrez relancer avec les mêmes joueurs."
        confirmLabel="Quitter la partie"
        cancelLabel="Annuler"
        onCancel={() => setShowQuitConfirm(false)}
        onConfirm={() => onEndGame(players)}
      />
    </div>
  );
}
