import type { Square } from "../../game/types";
import { defaultBoardConfig, type SquarePoint } from "../../game/boardGeometry";
import squareStart from "../../assets/board/square-start.webp";
import squareFinish from "../../assets/board/square-finish.webp";
import squareAction from "../../assets/board/square-action.webp";
import squareEvent from "../../assets/board/square-event.webp";
import styles from "./BoardSquare.module.css";

interface BoardSquareProps {
  square: Square;
  point: SquarePoint;
  /** True when Basile currently stands here — his power glows the square he's on. */
  isHalo?: boolean;
}

const { viewBoxWidth: W, viewBoxHeight: H } = defaultBoardConfig;

const MugIcon = (
  <svg className={styles.mug} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 8h10v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM15 11h2.5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H15" />
    <path d="M5 8a3 3 0 0 1 3-4 3 3 0 0 1 5 0 2.5 2.5 0 0 1 2 4" />
  </svg>
);

const BackIcon = (
  <svg className={styles.back} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 5L4 10l5 5M4 10h10a5.5 5.5 0 0 1 0 11h-3" />
  </svg>
);

function face(square: Square) {
  switch (square.type) {
    case "start":
      return <img src={squareStart} alt="Départ" className={styles.art} />;
    case "finish":
      return <img src={squareFinish} alt="Arrivée" className={styles.art} />;
    case "action":
      return <img src={squareAction} alt="Case action" className={styles.art} />;
    case "event":
      return <img src={squareEvent} alt="Case événement" className={styles.art} />;
    case "positive":
      return (
        <>
          {MugIcon}
          <span className={styles.amount}>{square.goulees ?? 1}</span>
        </>
      );
    case "negative":
      return (
        <>
          <span className={styles.give}>Donne</span>
          <span className={styles.amount}>{square.goulees ?? 1}</span>
        </>
      );
    case "returnToStart":
      return BackIcon;
  }
}

export function BoardSquare({ square, point, isHalo }: BoardSquareProps) {
  const position = { left: `${(point.x / W) * 100}%`, top: `${(point.y / H) * 100}%` };
  const caption =
    square.type === "action" ? `${square.id} · Action` : square.type === "event" ? `${square.id} · Événement` : square.id;

  return (
    <div className={`${styles.square} ${styles[square.type]}`} style={position}>
      <div className={`${styles.disc} ${isHalo ? styles.halo : ""}`}>{face(square)}</div>
      {/* The start medallion names itself; every other square carries its number. */}
      {square.type !== "start" && <span className={styles.caption}>{caption}</span>}
    </div>
  );
}
