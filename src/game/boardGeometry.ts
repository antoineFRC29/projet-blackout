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

/** All board sizes are expressed in these units; CSS scales them with the board's width. */
export const defaultBoardConfig: BoardLayoutConfig = {
  count: 67,
  viewBoxWidth: 366,
  viewBoxHeight: 2520,
  cols: 4,
  marginX: 50,
  startY: 82,
  rowGap: 132,
  finish: { x: 183, y: 2374 },
};

/** How far a U-turn at the end of a row bulges out past its two squares. */
const TURN_BULGE = 58;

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

/** The road drawn under the squares: straight rows, round U-turns, a last bend to the finish. */
export function trackPath(points: SquarePoint[]): string {
  if (points.length === 0) return "";
  const n = (v: number) => v.toFixed(1);
  let d = `M${n(points[0].x)} ${n(points[0].y)}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a.y === b.y) {
      d += `H${n(b.x)}`;
    } else if (Math.abs(a.x - b.x) < 1) {
      const out = a.angle === 0 ? TURN_BULGE : -TURN_BULGE;
      d += `C${n(a.x + out)} ${n(a.y)} ${n(b.x + out)} ${n(b.y)} ${n(b.x)} ${n(b.y)}`;
    } else {
      d += `C${n(a.x + TURN_BULGE)} ${n(a.y)} ${n(b.x)} ${n(a.y + TURN_BULGE)} ${n(b.x)} ${n(b.y)}`;
    }
  }
  return d;
}
