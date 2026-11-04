'use client';

import {
  forwardRef,
  type TextareaHTMLAttributes,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from 'react';

import { cn } from '@/shared/lib';

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

function resize(element: HTMLTextAreaElement) {
  if (!element.getClientRects().length) return;
  const styles = getComputedStyle(element);
  const padding =
    parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
  const border =
    parseFloat(styles.borderTopWidth) + parseFloat(styles.borderBottomWidth);
  const lineHeight =
    parseFloat(styles.lineHeight) || parseFloat(styles.fontSize) * 1.5;
  const minimum = lineHeight * element.rows + padding + border;
  element.style.height = '0px';
  const height = Math.max(minimum, element.scrollHeight + border);
  element.style.height = `${styles.boxSizing === 'border-box' ? height : height - padding - border}px`;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, rows = 3, onInput, ...props }, ref) => {
    const localRef = useRef<HTMLTextAreaElement>(null);
    useImperativeHandle(ref, () => localRef.current!, []);

    useLayoutEffect(() => {
      if (localRef.current) resize(localRef.current);
    });

    useLayoutEffect(() => {
      const element = localRef.current;
      if (!element) return;
      let frame = 0;
      let lastWidth = -1;
      const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => resize(element));
      };
      const observer = new ResizeObserver(([entry]) => {
        if (entry.contentRect.width !== lastWidth) {
          lastWidth = entry.contentRect.width;
          schedule();
        }
      });
      observer.observe(element);
      const form = element.form;
      form?.addEventListener('reset', schedule);
      return () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        form?.removeEventListener('reset', schedule);
      };
    }, []);

    return (
      <textarea
        ref={localRef}
        rows={rows}
        className={cn(
          'block w-full resize-none overflow-hidden rounded-lg border border-[var(--input-border)]',
          'bg-[var(--input-background)] px-3 py-2 text-[var(--input-text)]',
          'transition-colors outline-none placeholder:text-[var(--input-placeholder)]',
          'focus:border-[var(--input-border-focus)] disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
        {...props}
        onInput={(event) => {
          resize(event.currentTarget);
          onInput?.(event);
        }}
      />
    );
  },
);

Textarea.displayName = 'Textarea';
