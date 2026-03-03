// Session inactivity timeout manager
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

let timeoutId: ReturnType<typeof setTimeout> | null = null;
let onTimeoutCallback: (() => void) | null = null;

const resetTimer = () => {
  if (timeoutId) clearTimeout(timeoutId);
  if (onTimeoutCallback) {
    timeoutId = setTimeout(() => {
      onTimeoutCallback?.();
    }, INACTIVITY_TIMEOUT_MS);
  }
};

const EVENTS = ["mousedown", "mousemove", "keypress", "scroll", "touchstart", "click"];

export function startSessionMonitor(onTimeout: () => void) {
  onTimeoutCallback = onTimeout;
  EVENTS.forEach(evt => document.addEventListener(evt, resetTimer, { passive: true }));
  resetTimer();
}

export function stopSessionMonitor() {
  if (timeoutId) clearTimeout(timeoutId);
  timeoutId = null;
  onTimeoutCallback = null;
  EVENTS.forEach(evt => document.removeEventListener(evt, resetTimer));
}
