'use client';

import {
  type AriaAttributes,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Check, ChevronDown, Plus } from 'lucide-react';

import { cn } from '@/shared/lib';

export type SelectOption = { value: string; label: string; disabled?: boolean };
export type SelectProps = AriaAttributes & {
  options: SelectOption[];
  variant?: 'default' | 'ghost';
  action?: { label: string; onClick: () => void };
  dropdownStatus?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
};

export const Select = forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      options,
      variant = 'default',
      action,
      dropdownStatus,
      value,
      defaultValue,
      onValueChange,
      placeholder,
      name,
      disabled,
      id,
      className,
      ...aria
    },
    ref,
  ) => {
    const trigger = useRef<HTMLButtonElement>(null);
    const wasOpenOnPointerDown = useRef(false);
    const menu = useRef<HTMLDivElement>(null);
    const actionRef = useRef<HTMLButtonElement>(null);
    const generatedId = useId();
    const menuId = `${generatedId}-list`;
    const initial =
      defaultValue ??
      (placeholder
        ? undefined
        : options.find((option) => !option.disabled)?.value);
    const [localValue, setLocalValue] = useState(initial);
    const selected = value !== undefined ? value : localValue;
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const search = useRef({ text: '', time: 0 });
    useImperativeHandle(ref, () => trigger.current!, []);

    function close() {
      menu.current?.hidePopover();
      setOpen(false);
    }
    function position() {
      const button = trigger.current,
        list = menu.current;
      if (!button || !list) return;
      const rect = button.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const up = below < Math.min(240, list.scrollHeight) && above > below;
      const height = Math.max(0, Math.min(240, up ? above : below));
      const width = Math.min(Math.max(rect.width, 240), window.innerWidth - 16);
      list.style.width = `${width}px`;
      list.style.maxHeight = `${height}px`;
      const centeredLeft = rect.left + (rect.width - width) / 2;
      list.style.left = `${Math.max(8, Math.min(centeredLeft, window.innerWidth - width - 8))}px`;
      list.style.top = `${up ? rect.top - Math.min(list.scrollHeight, height) - 4 : rect.bottom + 4}px`;
    }
    function reveal(index?: number) {
      if (trigger.current?.matches(':disabled')) return;
      const current = options.findIndex(
        (option) => option.value === selected && !option.disabled,
      );
      setActive(
        index ??
          (current >= 0
            ? current
            : options.findIndex((option) => !option.disabled)),
      );
      menu.current?.showPopover();
      position();
      setOpen(true);
    }
    function choose(index: number) {
      const option = options[index];
      if (!option || option.disabled || trigger.current?.matches(':disabled'))
        return;
      if (value === undefined) setLocalValue(option.value);
      onValueChange?.(option.value);
      close();
      trigger.current?.focus();
    }

    useEffect(() => {
      const button = trigger.current;
      const form = button?.form;
      const reset = () => {
        setLocalValue(initial);
        menu.current?.hidePopover();
        setOpen(false);
      };
      form?.addEventListener('reset', reset);
      return () => form?.removeEventListener('reset', reset);
    }, [initial]);

    useEffect(() => {
      if (!open) return;
      const button = trigger.current,
        list = menu.current;
      if (!button || !list) return;
      const update = () => {
        if (
          button.matches(':disabled') ||
          (!button.closest('dialog')?.open && button.closest('dialog'))
        ) {
          list.hidePopover();
          setOpen(false);
          return;
        }
        position();
      };
      window.addEventListener('resize', update);
      document.addEventListener('scroll', update, true);
      const observer = new ResizeObserver(update);
      observer.observe(button);
      const mutation = new MutationObserver(update);
      for (
        let node: HTMLElement | null = button;
        node;
        node = node.parentElement
      )
        mutation.observe(node, {
          attributes: true,
          attributeFilter: ['disabled', 'open'],
        });
      return () => {
        window.removeEventListener('resize', update);
        document.removeEventListener('scroll', update, true);
        observer.disconnect();
        mutation.disconnect();
      };
    }, [open]);

    useEffect(() => {
      if (open && active >= 0)
        menu.current
          ?.querySelector(`#${CSS.escape(`${menuId}-${active}`)}`)
          ?.scrollIntoView({ block: 'nearest' });
    }, [active, open, menuId]);

    return (
      <>
        <button
          ref={trigger}
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={menuId}
          aria-activedescendant={
            open && active >= 0 ? `${menuId}-${active}` : undefined
          }
          disabled={disabled}
          {...aria}
          className={cn(
            'flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-[var(--input-border)] bg-[var(--input-background)] px-3 py-2 text-left text-[var(--input-text)] transition-colors outline-none focus:border-[var(--input-border-focus)] disabled:cursor-not-allowed disabled:opacity-60',
            variant === 'ghost' &&
              'border-transparent bg-transparent hover:bg-[var(--button-ghost-background-hover)] focus:border-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--input-border-focus)]',
            className,
          )}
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
            else reveal();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && open) {
              event.preventDefault();
              event.stopPropagation();
              close();
              return;
            }
            if (event.key === 'Tab') {
              if (open) close();
              return;
            }
            if (['Enter', ' '].includes(event.key)) {
              event.preventDefault();
              if (open) choose(active);
              else reveal();
              return;
            }
            const enabled = options
              .map((option, index) => (option.disabled ? -1 : index))
              .filter((index) => index >= 0);
            if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
              event.preventDefault();
              if (
                open &&
                action &&
                event.key === 'ArrowDown' &&
                active === enabled.at(-1)
              ) {
                actionRef.current?.focus();
                return;
              }
              let index: number;
              if (event.key === 'Home') index = enabled[0];
              else if (event.key === 'End') index = enabled.at(-1)!;
              else if (!open)
                index = event.key === 'ArrowUp' ? enabled.at(-1)! : enabled[0];
              else
                index =
                  enabled[
                    Math.max(
                      0,
                      Math.min(
                        enabled.length - 1,
                        enabled.indexOf(active) +
                          (event.key === 'ArrowDown' ? 1 : -1),
                      ),
                    )
                  ];
              if (!open) reveal(index);
              else setActive(index ?? -1);
            } else if (
              event.key.length === 1 &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.altKey
            ) {
              const now = Date.now();
              search.current = {
                text:
                  (now - search.current.time < 700 ? search.current.text : '') +
                  event.key.toLowerCase(),
                time: now,
              };
              const match = enabled.find((index) =>
                options[index].label
                  .toLowerCase()
                  .startsWith(search.current.text),
              );
              if (match !== undefined) {
                event.preventDefault();
                if (!open) reveal(match);
                else setActive(match);
              }
            }
          }}
        >
          <span
            className={cn(
              'min-w-0 truncate',
              selected === undefined && 'text-[var(--input-placeholder)]',
            )}
          >
            {options.find((option) => option.value === selected)?.label ??
              placeholder ??
              'Select an option'}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0 transition-transform motion-reduce:transition-none',
              open && 'rotate-180',
            )}
          />
        </button>
        <input
          type="hidden"
          name={name}
          value={selected ?? ''}
          disabled={disabled}
        />
        <div
          ref={menu}
          id={`${menuId}-popover`}
          popover="auto"
          className="select-dropdown fixed m-0 overflow-y-auto overscroll-contain rounded-lg border border-[var(--input-border)] bg-[var(--input-background)] p-1 text-[var(--input-text)] shadow-lg"
          onToggle={(event) => setOpen(event.newState === 'open')}
        >
          <div
            id={menuId}
            role="listbox"
            aria-label={aria['aria-label'] ?? 'Options'}
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                id={`${menuId}-${index}`}
                role="option"
                aria-selected={selected === option.value}
                aria-disabled={option.disabled || undefined}
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => {
                  if (!option.disabled) setActive(index);
                }}
                onClick={() => choose(index)}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm',
                  active === index && 'bg-[var(--background-secondary)]',
                  option.disabled && 'cursor-not-allowed opacity-40',
                )}
              >
                <span
                  className="max-w-[32ch] min-w-0 flex-1 truncate"
                  title={option.label}
                >
                  {option.label}
                </span>
                {selected === option.value ? (
                  <Check className="size-4 shrink-0" aria-hidden="true" />
                ) : null}
              </div>
            ))}
          </div>
          {dropdownStatus ? (
            <div className="px-3 py-2 text-sm text-[var(--text-muted)]">
              {dropdownStatus}
            </div>
          ) : null}
          {action ? (
            <div className="mt-1 border-t border-[var(--input-border)] pt-1">
              <button
                ref={actionRef}
                type="button"
                className="focus-visible:outline-inset flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-[var(--background-secondary)] focus-visible:outline-2"
                onClick={() => {
                  if (trigger.current?.matches(':disabled')) return;
                  close();
                  trigger.current?.focus();
                  action.onClick();
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    trigger.current?.focus();
                    setActive(
                      options
                        .map((option, index) => (option.disabled ? -1 : index))
                        .filter((index) => index >= 0)
                        .at(-1) ?? -1,
                    );
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation();
                    close();
                    trigger.current?.focus();
                  }
                  if (event.key === 'Tab') close();
                }}
              >
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                {action.label}
              </button>
            </div>
          ) : null}
        </div>
      </>
    );
  },
);
Select.displayName = 'Select';
