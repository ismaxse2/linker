'use client';

import { type ReactNode, useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  onAfterClose?: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  closeDisabled?: boolean;
};

export function Modal({
  open,
  onClose,
  onAfterClose,
  title,
  description,
  children,
  footer,
  closeDisabled = false,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPointerDown = useRef(false);
  const restoreRef = useRef<(() => void) | null>(null);
  const afterCloseRef = useRef(onAfterClose);
  useEffect(() => {
    afterCloseRef.current = onAfterClose;
  }, [onAfterClose]);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open) {
      if (!dialog.open) {
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;

        dialog.showModal();
        document.body.style.overflow = 'hidden';
        restoreRef.current = () => {
          dialog.close();
          document.body.style.overflow = previousOverflow;
          if (
            previousFocus instanceof HTMLElement &&
            previousFocus.isConnected
          ) {
            previousFocus.focus();
          }
        };
      }
      dialog.dataset.state = 'opening';
      return;
    }

    if (!dialog.open) {
      return;
    }

    function finishClose() {
      if (!restoreRef.current) return;
      restoreRef.current?.();
      restoreRef.current = null;
      afterCloseRef.current?.();
    }

    dialog.dataset.state = 'closing';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) {
      finishClose();
      return;
    }

    function handleAnimationEnd(event: AnimationEvent) {
      if (
        event.target === dialog &&
        event.animationName === 'modal-exit' &&
        !event.pseudoElement
      ) {
        finishClose();
      }
    }

    const duration = getComputedStyle(dialog)
      .animationDuration.split(',')[0]
      .trim();
    const durationMs =
      parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000);
    const timer = window.setTimeout(finishClose, (durationMs || 160) + 80);
    const handleMotionChange = () => {
      if (reducedMotion.matches) finishClose();
    };
    reducedMotion.addEventListener('change', handleMotionChange);
    dialog.addEventListener('animationend', handleAnimationEnd);

    return () => {
      window.clearTimeout(timer);
      reducedMotion.removeEventListener('change', handleMotionChange);
      dialog.removeEventListener('animationend', handleAnimationEnd);
    };
  }, [open]);

  useEffect(
    () => () => {
      restoreRef.current?.();
      restoreRef.current = null;
    },
    [],
  );

  function requestClose() {
    if (!closeDisabled) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      aria-modal="true"
      className="modal fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-2xl border-0 bg-white p-0 text-[var(--text-primary)] shadow-xl backdrop:bg-black/60"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onPointerDown={(event) => {
        backdropPointerDown.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          backdropPointerDown.current
        ) {
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          ) {
            requestClose();
          }
        }
        backdropPointerDown.current = false;
      }}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <header className="flex shrink-0 items-start justify-between gap-4 p-6">
          <div>
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            {description ? (
              <p
                id={descriptionId}
                className="mt-2 text-sm text-[var(--text-secondary)]"
              >
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close modal"
            disabled={closeDisabled}
            onClick={requestClose}
            className="shrink-0 rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--background-secondary)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto px-6 pb-6">{children}</div>
        {footer ? (
          <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-zinc-200 p-6">
            {footer}
          </footer>
        ) : null}
      </div>
    </dialog>
  );
}
