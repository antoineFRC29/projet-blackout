const PIPS: Record<number, [number, number][]> = {
  1: [[38, 38]],
  2: [[22, 22], [54, 54]],
  3: [[22, 22], [38, 38], [54, 54]],
  4: [[22, 22], [54, 22], [22, 54], [54, 54]],
  5: [[22, 22], [54, 22], [38, 38], [22, 54], [54, 54]],
  6: [[22, 20], [54, 20], [22, 38], [54, 38], [22, 56], [54, 56]],
};

/** A carved bone die showing `value` pips. */
export function DieFace({ value }: { value: number }) {
  return (
    <svg viewBox="0 0 76 76" width="100%" height="100%" aria-hidden="true">
      <rect x="3" y="3" width="70" height="70" rx="15" fill="#f3e6c4" stroke="#b8975f" strokeWidth="4" />
      <g fill="#2a1a10">
        {(PIPS[value] ?? PIPS[1]).map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="6.5" />
        ))}
      </g>
    </svg>
  );
}
