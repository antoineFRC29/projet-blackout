import { setSoundEnabled, useSoundEnabled } from "../../audio/sound";

/** Turns sounds and vibrations on or off; the caller styles it for its screen. */
export function SoundToggle({ className, label }: { className: string; label?: boolean }) {
  const on = useSoundEnabled();
  return (
    <button
      type="button"
      className={className}
      onClick={(e) => {
        e.stopPropagation();
        setSoundEnabled(!on);
      }}
      aria-label={on ? "Couper le son" : "Activer le son"}
    >
      {label ? (
        on ? "Couper le son" : "Activer le son"
      ) : (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          {/* A tavern bell, struck out when silent. */}
          <path d="M12 2a2 2 0 0 0-2 2v.500C7.200 5.400 5.600 7.800 5.600 11v4.200L3.500 18v1.200h17V18l-2.100-2.800V11c0-3.200-1.600-5.600-4.400-6.500V4a2 2 0 0 0-2-2ZM9.500 20.400a2.500 2.500 0 0 0 5 0Z" />
          {!on && <path d="M3.500 2.500L21.500 20.500" fill="none" stroke="#1d120b" strokeWidth="5" />}
          {!on && <path d="M3 3L21 21" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" />}
        </svg>
      )}
    </button>
  );
}
