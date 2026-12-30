/**
 * Tells "the player pressed Start" from "the browser refreshed on /play". A refresh reloads this
 * module, so the answer is back to false. Kept out of sessionStorage, which throws inside a frame
 * when the browser blocks third-party storage.
 */
let entered = false;

export function markPlayEntry(): void {
  entered = true;
}

export function consumePlayEntry(): boolean {
  const was = entered;
  entered = false;
  return was;
}
