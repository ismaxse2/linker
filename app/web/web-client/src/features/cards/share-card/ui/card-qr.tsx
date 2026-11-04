'use client';
import { useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

import { Button } from '@/shared/ui';

export function CardQr({ name, url }: { name: string; url: string }) {
  const [status, setStatus] = useState('');
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const instructionsId = useId();
  const qrRef = useRef<HTMLCanvasElement>(null);
  return (
    <section className="w-full text-center">
      <h1 className="sr-only">Card QR code</h1>
      <QRCodeCanvas
        ref={qrRef}
        value={url}
        size={1024}
        marginSize={4}
        bgColor="#ffffff"
        fgColor="#000000"
        title={`QR code for ${name}`}
        className="mx-auto my-6"
        style={{ width: 256, height: 'auto', maxWidth: '100%' }}
      />
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setStatus('Link copied.');
            } catch {
              setStatus('Could not copy the link. Please try again.');
            }
          }}
        >
          Copy link
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            if (!qrRef.current) return;
            try {
              qrRef.current.toBlob((blob) => {
                if (!blob) {
                  setStatus(
                    'Could not download the QR code. Please try again.',
                  );
                  return;
                }
                const objectUrl = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = objectUrl;
                link.download = 'card-qr.png';
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
              }, 'image/png');
            } catch {
              setStatus('Could not download the QR code. Please try again.');
            }
          }}
        >
          Download QR
        </Button>
      </div>
      {status ? (
        <p role="status" className="mt-3 text-sm">
          {status}
        </p>
      ) : null}
      <div className="mt-6">
        <Button
          variant="link"
          className="max-w-full text-sm"
          aria-expanded={instructionsOpen}
          aria-controls={instructionsId}
          onClick={() => setInstructionsOpen((open) => !open)}
        >
          <span className="flex items-center justify-center gap-2">
            How to add this QR to your home screen
            <ChevronDown
              aria-hidden="true"
              className={`size-4 shrink-0 transition-transform motion-reduce:transition-none ${instructionsOpen ? 'rotate-180' : ''}`}
            />
          </span>
        </Button>
        <div
          id={instructionsId}
          hidden={!instructionsOpen}
          className="mt-4 space-y-4 text-left text-sm text-[var(--text-secondary)]"
        >
          <p>
            Add a shortcut to this QR page to your phone’s home screen for quick
            access.
          </p>
          <div>
            <h2 className="font-semibold text-[var(--text-primary)]">
              iPhone / Safari
            </h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Open this page in Safari.</li>
              <li>Tap Share. You may need to open the page menu first.</li>
              <li>Choose Add to Home Screen, then tap Add.</li>
            </ol>
          </div>
          <div>
            <h2 className="font-semibold text-[var(--text-primary)]">
              Android / Chrome
            </h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Open this page in Chrome.</li>
              <li>Open the ⋮ menu and choose Add to home screen.</li>
              <li>Choose Create shortcut, then tap Add.</li>
            </ol>
          </div>
          <p className="text-[var(--text-muted)]">
            You may need to sign in again to view your QR code.
          </p>
        </div>
      </div>
    </section>
  );
}
