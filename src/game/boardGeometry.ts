export interface SquarePoint {
  x: number;
  y: number;
  /** Tangent direction in degrees (0 = row runs left-to-right, 180 = right-to-left). */
  angle: number;
}

export interface BoardLayoutConfig {
  count: number;
  viewBoxWidth: number;
  viewBoxHeight: number;
  /** Squares per row before the track turns back on itself. */
  cols: number;
  marginX: number;
  startY: number;
  rowGap: number;
  /** The finish medallion is far bigger than a square, so it gets its own spot below the
   *  last row instead of the next slot in the snake (which would hide the square before it). */
  finish: { x: number; y: number };
}

/** The painted map (`src/assets/board/map.webp`) follows these numbers: after a change, update and
 *  re-run `tools/build-board-art.py`.
 *  All board sizes are expressed in these units; CSS scales them with the board's width. */
export const defaultBoardConfig: BoardLayoutConfig = {
  count: 67,
  viewBoxWidth: 366,
  viewBoxHeight: 2548,
  cols: 4,
  marginX: 50,
  startY: 110,
  rowGap: 132,
  finish: { x: 183, y: 2402 },
};

/**
 * Classic jeu-de-l'oie "snake" track: squares run in rows that alternate
 * direction (boustrophedon) and turn back on themselves at each row end,
 * matching the creator's reference board rather than a spiral.
 */
export function generateBoardPoints(config: BoardLayoutConfig = defaultBoardConfig): SquarePoint[] {
  const { count, cols, marginX, viewBoxWidth, startY, rowGap, finish } = config;
  const colGap = (viewBoxWidth - marginX * 2) / (cols - 1);
  const points: SquarePoint[] = [];
  for (let i = 0; i < count - 1; i++) {
    const row = Math.floor(i / cols);
    const colInRow = i % cols;
    const leftToRight = row % 2 === 0;
    const col = leftToRight ? colInRow : cols - 1 - colInRow;
    points.push({
      x: marginX + col * colGap,
      y: startY + row * rowGap,
      angle: leftToRight ? 0 : 180,
    });
  }
  points.push({ ...finish, angle: 0 });
  return points;
}
