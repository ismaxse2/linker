'use client';

import { type ReactNode, useEffect, useId, useRef } from 'react';

export type DropdownMenuItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  onSelect: () => void;
};
export type DropdownMenuProps = {
  label: string;
  trigger: ReactNode;
  items: DropdownMenuItem[];
  disabled?: boolean;
};

export function DropdownMenu({
  label,
  trigger,
  items,
  disabled,
}: DropdownMenuProps) {
  const id = useId();
  const wasOpenOnPointerDown = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const enabled = () =>
    Array.from(
      menu.current?.querySelectorAll<HTMLButtonElement>(
        '[role=menuitem]:not(:disabled)',
      ) ?? [],
    );
  const close = () => {
    menu.current?.hidePopover();
    button.current?.setAttribute('aria-expanded', 'false');
  };
  function position() {
    const list = menu.current,
      source = button.current;
    if (!list || !source) return;
    const rect = source.getBoundingClientRect();
    const width = Math.min(200, window.innerWidth - 16);
    list.style.width = `${width}px`;
    list.style.left = `${Math.max(8, Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - 8))}px`;
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const up = below < list.scrollHeight && above > below;
    const height = Math.max(0, up ? above : below);
    list.style.maxHeight = `${height}px`;
    list.style.top = `${up ? rect.top - Math.min(height, list.scrollHeight) - 4 : rect.bottom + 4}px`;
  }
  function show(last = false) {
    if (button.current?.matches(':disabled')) return;
    menu.current?.showPopover();
    position();
    button.current?.setAttribute('aria-expanded', 'true');
    (last ? enabled().at(-1) : enabled()[0])?.focus();
  }
  useEffect(() => {
    const source = button.current,
      list = menu.current;
    if (!source || !list) return;
    const update = () => {
      if (!list.matches(':popover-open')) return;
      if (source.matches(':disabled')) {
        list.hidePopover();
        return;
      }
      position();
    };
    const resize = new ResizeObserver(update);
    resize.observe(source);
    const mutation = new MutationObserver(update);
    for (let node: HTMLElement | null = source; node; node = node.parentElement)
      mutation.observe(node, {
        attributes: true,
        attributeFilter: ['disabled'],
      });
    window.addEventListener('resize', update);
    document.addEventListener('scroll', update, true);
    return () => {
      resize.disconnect();
      mutation.disconnect();
      window.removeEventListener('resize', update);
      document.removeEventListener('scroll', update, true);
    };
  }, []);

  return (
    <>
      <button
        ref={button}
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="menu"
        aria-controls={id}
        aria-expanded="false"
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-[var(--text-primary)] hover:bg-[var(--button-ghost-background-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        onPointerDown={() => {
          wasOpenOnPointerDown.current = Boolean(
            menu.current?.matches(':popover-open'),
          );
        }}
        onPointerCancel={() => {
          wasOpenOnPointerDown.current = false;
        }}
        onClick={(event) => {
          const alreadyOpen =
            event.detail > 0
              ? wasOpenOnPointerDown.current
              : menu.current?.matches(':popover-open');
          wasOpenOnPointerDown.current = false;
          if (alreadyOpen) close();
          else show();
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            show(event.key === 'ArrowUp');
          }
        }}
      >
        {trigger}
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        className="select-dropdown fixed m-0 overflow-y-auto rounded-lg border border-[var(--input-border)] bg-[var(--input-background)] p-1 text-[var(--input-text)] shadow-lg"
        onToggle={(event) =>
          button.current?.setAttribute(
            'aria-expanded',
            String(event.newState === 'open'),
          )
        }
        onKeyDown={(event) => {
          const targets = enabled();
          const index = targets.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? targets.length - 1
                  : (index +
                      (event.key === 'ArrowDown' ? 1 : -1) +
                      targets.length) %
                    targets.length;
            targets[next]?.focus();
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
            button.current?.focus();
          }
          if (event.key === 'Tab') {
            close();
            button.current?.focus();
          }
        }}
      >
        {items.map((item) => (
          <button
            key={item.id}
            role="menuitem"
            type="button"
            disabled={item.disabled}
            className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-[var(--background-secondary)] focus:outline-none focus-visible:bg-[var(--background-secondary)] disabled:opacity-40 ${item.destructive ? 'text-[var(--text-error)]' : ''}`}
            onClick={() => {
              close();
              button.current?.focus();
              item.onSelect();
            }}
          >
            <span className="shrink-0" aria-hidden="true">
              {item.icon}
            </span>
            <span className="min-w-0 truncate" title={item.label}>
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
