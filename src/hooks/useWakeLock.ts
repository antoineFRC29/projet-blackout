import { useEffect } from "react";

/** Keeps the phone's screen on while `active` — the device sits on the table between turns.
 *  Silently does nothing where the browser lacks the API or refuses (e.g. low battery). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;

    let sentinel: WakeLockSentinel | null = null;
    let pending = false;
    let cancelled = false;

    async function request() {
      if (pending || document.visibilityState !== "visible" || (sentinel && !sentinel.released)) return;
      pending = true;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) void lock.release();
        else sentinel = lock;
      } catch {
        // Refused: retried on the next tap or when the app comes back to the foreground.
      } finally {
        pending = false;
      }
    }

    void request();
    // The system drops the lock whenever the app is hidden, so ask again on return.
    document.addEventListener("visibilitychange", request);
    document.addEventListener("pointerdown", request);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      document.removeEventListener("pointerdown", request);
      void sentinel?.release();
    };
  }, [active]);
}
