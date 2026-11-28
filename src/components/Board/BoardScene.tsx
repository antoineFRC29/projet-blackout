import { defaultBoardConfig, trackPath, type SquarePoint } from "../../game/boardGeometry";
import styles from "./BoardScene.module.css";

interface BoardSceneProps {
  points: SquarePoint[];
}

const { viewBoxWidth: W, viewBoxHeight: H, cols, startY, rowGap } = defaultBoardConfig;

/** Small ink drawings sprinkled between the rows, each drawn around its own origin. */
const MOTIFS = [
  {
    x: 154,
    draw: (
      <>
        <path transform="translate(-12 0) rotate(20)" d="M-5-20H5C5-6 3 0 0 0S-5-6-5-20ZM-4.6-12H4.6M0 0V15M-6 17C-3 15 3 15 6 17" />
        <path transform="translate(12 0) rotate(-20)" d="M-5-20H5C5-6 3 0 0 0S-5-6-5-20ZM-4.6-9H4.6M0 0V15M-6 17C-3 15 3 15 6 17" />
        <path d="M0-23V-29M-7-21L-11-25M7-21L11-25" />
      </>
    ),
  },
  {
    x: 266,
    draw: (
      <>
        <path d="M-12-16H12C12-4 7 3 0 3S-12-4-12-16ZM-11.5-11H11.5M-2 3V8M2 3V8M-2 13V15M2 13V15M-10 19C-8 14 8 14 10 19Z" />
        <ellipse cx="0" cy="10.5" rx="4.5" ry="2.5" />
        <circle cx="-5.5" cy="-5.5" r="1.4" />
        <circle cx="0" cy="-4" r="1.8" />
        <circle cx="5.5" cy="-5.5" r="1.4" />
      </>
    ),
  },
  {
    x: 100,
    draw: (
      <>
        <path d="M-15 18V-2C-15-7-10-8-10-13V-22H-4V-13C-4-8 1-7 1-2V18ZM-9.5-22V-26H-4.5V-22M-15 2H1M-15 11H1" />
        <path d="M-7 4.5L-5 6.5L-7 8.5L-9 6.5Z" />
        <path d="M6 3H18C18 10 15 12.5 12 12.5S6 10 6 3ZM6.5 7H17.5M12 12.5V17.5M7 19C10 17 14 17 17 19" />
      </>
    ),
  },
  {
    x: 248,
    draw: (
      <>
        <path transform="rotate(-104)" d="M-9-17H9C9-4 6 2 0 2S-9-4-9-17ZM0 2V15M-7 17C-4 14.5 4 14.5 7 17" />
        <path d="M-17 10C-24 4-40 6-42 12C-44 18-32 19-27 16C-21 19-12 15-17 10Z" />
        <path d="M-50 16h.1M-46 5h.1" />
      </>
    ),
  },
];

export function BoardScene({ points }: BoardSceneProps) {
  const trail = trackPath(points);
  // One drawing in the gap under each row, except under the last one (the finish sits there).
  const gaps = Math.ceil((points.length - 1) / cols) - 1;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.scene} role="img" aria-label="Plateau en serpent">
      <g fill="none" strokeLinecap="round">
        <path d={trail} stroke="#8a6634" strokeWidth={30} opacity={0.55} />
        <path d={trail} stroke="#c7a46a" strokeWidth={22} />
        <path d={trail} stroke="#6e4d23" strokeWidth={3} strokeDasharray="2 12" />
      </g>
      <g fill="none" stroke="#7d5a28" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" opacity={0.85}>
        {Array.from({ length: gaps }, (_, row) => {
          const motif = MOTIFS[row % MOTIFS.length];
          return (
            <g key={row} transform={`translate(${motif.x} ${startY + row * rowGap + 76})`}>
              {motif.draw}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
