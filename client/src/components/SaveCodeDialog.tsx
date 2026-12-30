import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';

/** The whole save code, for copying by hand when the browser won't let the game do it. */
export function SaveCodeDialog({ code, onClose }: { code: string | null; onClose: () => void }) {
  return (
    <Dialog open={code !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="z-[250] max-w-xl border-primary/40 bg-black/95 font-mono">
        <DialogHeader>
          <DialogTitle className="font-pixel text-primary text-sm">SAVE CODE</DialogTitle>
          <DialogDescription className="font-mono text-base">
            Your browser blocked the copy. Select the code below and copy it yourself.
          </DialogDescription>
        </DialogHeader>
        <textarea
          readOnly
          value={code ?? ''}
          rows={6}
          data-testid="save-code-text"
          onFocus={(e) => e.currentTarget.select()}
          className="w-full resize-none break-all border border-white/20 bg-black p-2 text-base text-primary"
        />
      </DialogContent>
    </Dialog>
  );
}
