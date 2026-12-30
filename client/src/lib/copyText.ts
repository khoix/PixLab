/**
 * Copies text, also inside another site's frame, where browsers refuse the clipboard API unless
 * the page around the game allows it. The older command goes first because it needs the click that
 * a failed call to the newer one would use up. Call it straight from a click.
 */
export async function copyText(text: string): Promise<boolean> {
  const focused = document.activeElement as HTMLElement | null;
  const box = document.createElement('textarea');
  box.value = text;
  box.readOnly = true;
  box.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(box);
  box.select();
  box.setSelectionRange(0, text.length);
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  box.remove();
  focused?.focus?.();
  if (copied) return true;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
