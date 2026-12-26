'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  swatchClass?: string;
}

interface CustomDropdownProps<T extends string> {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  trigger: React.ReactNode;
  align?: 'left' | 'right';
  ariaLabel: string;
  menuWidthClass?: string;
  footerAction?: {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
  };
}

export default function CustomDropdown<T extends string>({
  value,
  options,
  onChange,
  trigger,
  align = 'left',
  ariaLabel,
  menuWidthClass = 'min-w-[180px]',
  footerAction,
}: CustomDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; right?: number }>({
    top: 0,
    left: 0,
  });
  const triggerWrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const openMenu = () => {
    const el = triggerWrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = options.length * 34 + (footerAction ? 40 : 12);
    const fitsBelow = window.innerHeight - rect.bottom > estimatedHeight + 12;

    const top = fitsBelow ? rect.bottom + 6 : Math.max(8, rect.top - estimatedHeight - 6);
    if (align === 'right') {
      setPos({
        top,
        left: Math.max(8, rect.right - 200),
        right: Math.max(8, window.innerWidth - rect.right),
      });
    } else {
      setPos({
        top,
        left: Math.min(window.innerWidth - 208, Math.max(8, rect.left)),
      });
    }
    setOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!open) return;

    const handleDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        triggerWrapRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <>
      <div
        ref={triggerWrapRef}
        onClick={(e) => {
          e.stopPropagation();
          openMenu();
        }}
        role="button"
        tabIndex={0}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openMenu();
          }
        }}
        className="inline-flex items-center cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)]"
      >
        {trigger}
      </div>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel}
            style={
              align === 'right' && pos.right !== undefined
                ? { top: pos.top, right: pos.right }
                : { top: pos.top, left: pos.left }
            }
            className={`fixed z-[95] ${menuWidthClass} p-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[var(--qn-bg-elevated)] shadow-xl text-zinc-900 dark:text-zinc-100 select-none`}
          >
            <div className="space-y-0.5 max-h-[260px] overflow-y-auto">
              {options.map((opt) => {
                const selected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-left text-[12.5px] transition-colors ${
                      selected
                        ? 'bg-[var(--qn-accent-soft)] text-[var(--qn-accent-text)] font-medium'
                        : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {opt.swatchClass && (
                        <span
                          className={`w-3 h-3 rounded-xs shrink-0 ${opt.swatchClass}`}
                        />
                      )}
                      {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {footerAction && (
              <div className="mt-1 pt-1 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    footerAction.onClick();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-[12.5px] text-[var(--qn-accent-text)] hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
                >
                  {footerAction.icon}
                  <span>{footerAction.label}</span>
                </button>
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
