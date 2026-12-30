/**
 * The itch.io build (VITE_ITCH, `npm run build:itch`). itch.io shows the game in a frame at an
 * address it chooses, .../index.html, so this build keeps its screens to itself instead of
 * reading them from the address, and keeps the keyboard inside the frame.
 */
import { memoryLocation } from 'wouter/memory-location';

export const ITCH = import.meta.env.VITE_ITCH === 'true';

/** Wouter's settings for a game that has no address of its own. */
export const itchRouter = { hook: memoryLocation({ path: '/' }).hook };

/** A click gives the game the keyboard, and the arrow keys and Space never scroll itch.io's page. */
export function keepKeyboard(): void {
  window.addEventListener('pointerdown', () => window.focus(), true);
  const scrolls = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'PageUp', 'PageDown', 'Home', 'End']);
  window.addEventListener('keydown', (e) => {
    // Only when no control has the focus: buttons, sliders and text fields need these keys
    if (scrolls.has(e.key) && (e.target === document.body || e.target === document.documentElement)) e.preventDefault();
  });
}

/**
 * On an iPhone or iPad inside itch.io's page. Safari may clear what a game stores there, so the
 * title screen offers a tab of its own. (iPadOS calls itself a Mac, and no Mac has a touchscreen.)
 */
export function offerOwnTab(): boolean {
  if (!ITCH) return false;
  const apple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return apple && window.self !== window.top;
}
