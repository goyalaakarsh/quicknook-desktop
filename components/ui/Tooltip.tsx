'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  content: string;
  shortcut?: string;
  side?: 'top' | 'bottom' | 'right' | 'left';
  delayMs?: number;
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
}

export default function Tooltip({
  content,
  shortcut,
  side = 'top',
  delayMs = 180,
  children,
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; actualSide: string }>({
    top: 0,
    left: 0,
    actualSide: side,
  });
  const triggerRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const computePosition = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const gap = 8;
    let actualSide = side;
    if (side === 'top' && rect.top < 42) actualSide = 'bottom';
    if (side === 'bottom' && window.innerHeight - rect.bottom < 42) actualSide = 'top';

    let top = 0;
    let left = rect.left + rect.width / 2;

    if (actualSide === 'top') {
      top = rect.top - gap;
    } else if (actualSide === 'bottom') {
      top = rect.bottom + gap;
    } else if (actualSide === 'right') {
      top = rect.top + rect.height / 2;
      left = rect.right + gap;
    } else {
      top = rect.top + rect.height / 2;
      left = rect.left - gap;
    }

    // Clamp horizontally within viewport
    if (actualSide === 'top' || actualSide === 'bottom') {
      left = Math.max(64, Math.min(window.innerWidth - 64, left));
    }

    setCoords({ top, left, actualSide });
  };

  const show = (e: React.SyntheticEvent<HTMLElement>) => {
    const target = e.currentTarget;
    triggerRef.current = target;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (triggerRef.current) {
        computePosition(triggerRef.current);
        setVisible(true);
      }
    }, delayMs);
  };

  const hide = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setVisible(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const childProps = children.props;

  const cloned = React.cloneElement(children, {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      show(e);
      childProps.onMouseEnter?.(e);
    },
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
      hide();
      childProps.onMouseLeave?.(e);
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      show(e);
      childProps.onFocus?.(e);
    },
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      hide();
      childProps.onBlur?.(e);
    },
    onMouseDown: (e: React.MouseEvent<HTMLElement>) => {
      hide();
      childProps.onMouseDown?.(e);
    },
  });

  const transformClass =
    coords.actualSide === 'top'
      ? '-translate-x-1/2 -translate-y-full'
      : coords.actualSide === 'bottom'
      ? '-translate-x-1/2'
      : coords.actualSide === 'right'
      ? '-translate-y-1/2'
      : '-translate-x-full -translate-y-1/2';

  return (
    <>
      {cloned}
      {visible &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            style={{ top: coords.top, left: coords.left }}
            className={`fixed z-[100] pointer-events-none select-none px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700/80 bg-zinc-900 dark:bg-[#1E1E24] text-zinc-100 text-[11.5px] font-medium shadow-lg whitespace-nowrap flex items-center gap-2 ${transformClass}`}
          >
            <span>{content}</span>
            {shortcut && (
              <kbd className="font-mono text-[10.5px] text-zinc-400">{shortcut}</kbd>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
