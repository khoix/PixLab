import React, { useEffect, useState } from 'react';
import { SEPARATOR } from '@shared/licenses';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';

type License = { names: string; license: string; text: string };

/** licenses.txt is made by the build (script/licenses.ts), so `npm run dev:client` has none. */
async function loadLicenses(): Promise<License[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}licenses.txt`);
  const text = await res.text();
  if (!res.ok || !text.includes(SEPARATOR)) throw new Error('No licenses');
  return text.split(SEPARATOR).map((part) => {
    const [names, license, ...rest] = part.split('\n\n');
    return { names, license, text: rest.join('\n\n') };
  });
}

/** The game, who made it, and the licenses of the fonts and libraries in it. */
export function AboutPage({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [licenses, setLicenses] = useState<License[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || licenses) return;
    setFailed(false);
    loadLicenses().then(setLicenses, () => setFailed(true));
  }, [open, licenses]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="z-[250] max-w-2xl max-h-[85dvh] overflow-y-auto border-primary/40 bg-black/95 font-mono text-lg"
        data-testid="about-page"
      >
        <DialogHeader>
          <DialogTitle className="font-pixel text-primary text-lg leading-relaxed">PIXEL LABYRINTH</DialogTitle>
          <DialogDescription className="font-mono text-base">
            © 2026 khoix. All rights reserved.
          </DialogDescription>
        </DialogHeader>
        <p>Made with AI tools for art, music, writing and code.</p>
        <h3 className="font-pixel text-sm text-secondary">LICENSES</h3>
        <p className="text-muted-foreground">
          The game is made with these fonts and code libraries, which keep their own licenses.
        </p>
        {licenses ? (
          <div className="space-y-1">
            {licenses.map((l) => (
              <details key={l.names} className="border border-white/15">
                <summary className="cursor-pointer break-words px-3 py-2 text-base">
                  {l.names} <span className="text-muted-foreground">({l.license})</span>
                </summary>
                <pre className="whitespace-pre-wrap break-words border-t border-white/15 p-3 text-sm">{l.text}</pre>
              </details>
            ))}
          </div>
        ) : (
          <p role="status" className="text-muted-foreground">
            {failed ? 'The licenses could not be loaded.' : 'Loading…'}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
