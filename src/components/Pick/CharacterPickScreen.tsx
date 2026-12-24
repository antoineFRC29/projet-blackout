import { useState } from "react";
import type { Player } from "../../game/types";
import { characters } from "../../data/characters";
import { CharacterGallery } from "../Characters/CharacterGallery";
import { CharacterSheet } from "../Characters/CharacterSheet";
import styles from "./CharacterPickScreen.module.css";

interface CharacterPickScreenProps {
  players: Player[];
  onComplete: (players: Player[]) => void;
}

export function CharacterPickScreen({ players, onComplete }: CharacterPickScreenProps) {
  const [assigned, setAssigned] = useState<Player[]>(players);
  const [turnIndex, setTurnIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const currentPlayer = assigned[turnIndex];
  const items = characters.map((character) => ({
    character,
    player: assigned.find((p) => p.characterId === character.id)?.name,
  }));

  function pick(characterId: string) {
    if (assigned.some((p) => p.characterId === characterId)) return;
    const next = assigned.map((p, i) => (i === turnIndex ? { ...p, characterId } : p));
    setAssigned(next);
    setSelected(null);
    if (turnIndex + 1 < next.length) {
      setTurnIndex(turnIndex + 1);
    } else {
      onComplete(next);
    }
  }

  function undo() {
    setAssigned((all) => all.map((p, i) => (i === turnIndex - 1 ? { ...p, characterId: null } : p)));
    setTurnIndex(turnIndex - 1);
  }

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.title}>{currentPlayer.name}, choisis ta carte</h1>
        <p className={styles.progress}>
          Joueur {turnIndex + 1} sur {assigned.length}
          {turnIndex > 0 && (
            <button type="button" className={styles.undo} onClick={undo}>
              Corriger le choix de {assigned[turnIndex - 1].name}
            </button>
          )}
        </p>
      </header>

      <div className={styles.body}>
        <CharacterGallery items={items} dimTaken onSelect={setSelected} />
      </div>

      <CharacterSheet
        items={items}
        index={selected}
        onIndex={setSelected}
        onClose={() => setSelected(null)}
        action={({ character, player }) => (
          <button type="button" className={styles.choose} disabled={!!player} onClick={() => pick(character.id)}>
            {player ? "Déjà pris" : "Choisir"}
          </button>
        )}
      />
    </div>
  );
}
