// Whether the inflation view is on: remembered on this device only, like a graph's range.

const KEY = 'bbc:what-will-it-buy';

export function inflationRemembered(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

export function rememberInflation(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, 'on');
    else localStorage.removeItem(KEY);
  } catch {
    // Nothing to remember it with: it still works until the page closes.
  }
}
