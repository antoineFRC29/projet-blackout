import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Player } from "../../game/types";
import { createPlayer } from "../../data/players";
import { characters } from "../../data/characters";
import { assignCharacters } from "../../game/characters";
import { CharactersOverlay } from "../Characters/CharactersOverlay";
import { HelmetIcon } from "../Icons/HelmetIcon";
import { Logo } from "../Logo/Logo";
import { SoundToggle } from "../SoundToggle/SoundToggle";
import styles from "./LobbyScreen.module.css";

export type CharacterAssignMode = "random" | "manual";

interface LobbyScreenProps {
  onStart: (players: Player[], mode: CharacterAssignMode) => void;
  initialPlayers?: Player[];
}

const MAX_PLAYERS = characters.length;
const MIN_PLAYERS = 2;

export function LobbyScreen({ onStart, initialPlayers = [] }: LobbyScreenProps) {
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [name, setName] = useState("");
  const [showCharacters, setShowCharacters] = useState(false);
  const [mode, setMode] = useState<CharacterAssignMode>("random");

  const missing = Math.max(0, MIN_PLAYERS - players.length);
  const atCap = players.length >= MAX_PLAYERS;

  // With a long list, keep the name just added in view.
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [players.length]);

  function addPlayer(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || atCap) return;
    setPlayers((prev) => [...prev, createPlayer(trimmed)]);
    setName("");
  }

  function removePlayer(id: string) {
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  }

  function handleStart() {
    if (missing > 0) return;
    onStart(mode === "random" ? assignCharacters(players) : players, mode);
  }

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <Logo variant="sign" />
      </header>

      {/* The register grows from the bottom up; above it, the tavern scene shows. */}
      <div className={styles.body}>
        <div className={styles.register}>
          {players.length > 0 && (
            <ul className={styles.list} ref={listRef}>
              {players.map((p) => (
                <li key={p.id} className={styles.row}>
                  <span className={styles.name}>{p.name}</span>
                  <button type="button" className={styles.removeBtn} onClick={() => removePlayer(p.id)} aria-label={`Retirer ${p.name}`}>
                    <svg viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2 2l8 8M10 2l-8 8" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form className={styles.form} onSubmit={addPlayer}>
            <input
              type="text"
              className={styles.input}
              placeholder={atCap ? "Effectif complet" : "Prénom du joueur"}
              aria-label="Prénom du joueur"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={atCap}
              maxLength={20}
              enterKeyHint="done"
              autoComplete="off"
            />
            <button type="submit" className={styles.addBtn} disabled={atCap || !name.trim()} aria-label="Ajouter le joueur">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4v16M4 12h16" />
              </svg>
            </button>
          </form>
        </div>
      </div>

      <footer className={styles.footer}>
        <div className={styles.modeToggle} data-mode={mode} role="group" aria-label="Attribution des personnages">
          <button
            type="button"
            className={`${styles.modeBtn} ${mode === "random" ? styles.modeBtnActive : ""}`}
            aria-pressed={mode === "random"}
            onClick={() => setMode("random")}
          >
            Persos au hasard
          </button>
          <button
            type="button"
            className={`${styles.modeBtn} ${mode === "manual" ? styles.modeBtnActive : ""}`}
            aria-pressed={mode === "manual"}
            onClick={() => setMode("manual")}
          >
            Persos au choix
          </button>
        </div>

        <button type="button" className={styles.startBtn} disabled={missing > 0} onClick={handleStart}>
          {missing > 0 ? `Encore ${missing} joueur${missing > 1 ? "s" : ""}` : "Commencer la partie"}
        </button>

        <div className={styles.links}>
          <button type="button" className={styles.link} onClick={() => setShowCharacters(true)}>
            <HelmetIcon />
            <span>Les {characters.length} personnages</span>
          </button>
          <SoundToggle className={styles.link} label />
        </div>
      </footer>

      <CharactersOverlay open={showCharacters} onClose={() => setShowCharacters(false)} />
    </div>
  );
}
