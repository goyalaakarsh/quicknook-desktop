'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  Plus,
  Sun,
  Moon,
  Maximize2,
  Download,
  FileArchive,
  HardDriveDownload,
  FileText,
  Pin,
  BookOpen,
  SlidersHorizontal,
  AlignJustify,
  Rows3,
  LayoutList,
} from 'lucide-react';
import {
  Note,
  Notebook,
  NoteFilter,
  ThemeMode,
  ListDensity,
  formatRelativeTime,
  getDisplayTitle,
} from '@/lib/notes-types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  notes: Note[];
  notebooks: Notebook[];
  theme: ThemeMode;
  onSelectNote: (id: string) => void;
  onSelectFilter: (filter: NoteFilter) => void;
  onCreateNote: () => void;
  onToggleTheme: () => void;
  onToggleZenMode: () => void;
  onListDensityChange: (density: ListDensity) => void;
  onOpenSettingsModal: () => void;
  onOpenBackupModal: () => void;
  onExportJson: () => void;
  onExportMarkdownZip: () => void;
}

interface PaletteItem {
  id: string;
  label: string;
  sublabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: boolean;
  action: () => void;
}

function CommandPaletteContent({
  onClose,
  notes,
  notebooks,
  theme,
  onSelectNote,
  onSelectFilter,
  onCreateNote,
  onToggleTheme,
  onToggleZenMode,
  onListDensityChange,
  onOpenSettingsModal,
  onOpenBackupModal,
  onExportJson,
  onExportMarkdownZip,
}: Omit<CommandPaletteProps, 'open'>) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, []);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();

    const quickActions: PaletteItem[] = [
      {
        id: 'act-new-note',
        label: 'New quick note',
        sublabel: 'Ctrl+N',
        icon: Plus,
        action: () => {
          onCreateNote();
          onClose();
        },
      },
      {
        id: 'act-settings',
        label: 'Customize & Personalize',
        sublabel: 'Ctrl+,',
        icon: SlidersHorizontal,
        action: () => {
          onClose();
          onOpenSettingsModal();
        },
      },
      {
        id: 'act-view-compact',
        label: 'List view: Compact',
        sublabel: 'Density',
        icon: AlignJustify,
        action: () => {
          onListDensityChange('compact');
          onClose();
        },
      },
      {
        id: 'act-view-cozy',
        label: 'List view: Cozy',
        sublabel: 'Density',
        icon: Rows3,
        action: () => {
          onListDensityChange('cozy');
          onClose();
        },
      },
      {
        id: 'act-view-roomy',
        label: 'List view: Roomy',
        sublabel: 'Density',
        icon: LayoutList,
        action: () => {
          onListDensityChange('roomy');
          onClose();
        },
      },
      {
        id: 'act-backup',
        label: 'Import from Notesnook / Backup',
        sublabel: 'ZIP, JSON, MD',
        icon: HardDriveDownload,
        action: () => {
          onClose();
          onOpenBackupModal();
        },
      },
      {
        id: 'act-export-zip',
        label: 'Export Markdown Archive (.zip)',
        sublabel: 'Portable folders',
        icon: FileArchive,
        action: () => {
          onExportMarkdownZip();
          onClose();
        },
      },
      {
        id: 'act-export-json',
        label: 'Export Full Backup (.json)',
        sublabel: 'Local snapshot',
        icon: Download,
        action: () => {
          onExportJson();
          onClose();
        },
      },
      {
        id: 'act-theme',
        label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
        sublabel: 'Appearance',
        icon: theme === 'dark' ? Sun : Moon,
        action: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-zen',
        label: 'Toggle focus mode',
        sublabel: 'Hide sidebars',
        icon: Maximize2,
        action: () => {
          onToggleZenMode();
          onClose();
        },
      },
    ];

    const matchingNotebooks: PaletteItem[] = notebooks
      .filter((nb) => !q || nb.name.toLowerCase().includes(q))
      .map((nb) => ({
        id: `nb-${nb.id}`,
        label: nb.name,
        sublabel: 'Notebook',
        icon: BookOpen,
        action: () => {
          onSelectFilter(`nb:${nb.id}`);
          onClose();
        },
      }));

    const activeNotes = notes
      .filter((n) => !n.trashed)
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);

    const matchingNotes: PaletteItem[] = activeNotes
      .filter((n) => {
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.plainText.toLowerCase().includes(q) ||
          n.label.toLowerCase().includes(q)
        );
      })
      .slice(0, 12)
      .map((n) => ({
        id: `note-${n.id}`,
        label: getDisplayTitle(n),
        sublabel: formatRelativeTime(n.updatedAt),
        icon: n.pinned ? Pin : FileText,
        accent: n.pinned,
        action: () => {
          onSelectNote(n.id);
          onClose();
        },
      }));

    const matchingActions = q
      ? quickActions.filter(
          (a) =>
            a.label.toLowerCase().includes(q) ||
            (a.sublabel || '').toLowerCase().includes(q)
        )
      : quickActions;

    return [...matchingNotes, ...matchingNotebooks, ...matchingActions];
  }, [
    query,
    notes,
    notebooks,
    theme,
    onCreateNote,
    onClose,
    onOpenSettingsModal,
    onListDensityChange,
    onOpenBackupModal,
    onExportMarkdownZip,
    onExportJson,
    onToggleTheme,
    onToggleZenMode,
    onSelectFilter,
    onSelectNote,
  ]);

  const safeActiveIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) =>
        items.length ? (i - 1 + items.length) % items.length : 0
      );
      return;
    }
    if (e.key === 'Enter' && items[safeActiveIndex]) {
      e.preventDefault();
      items[safeActiveIndex].action();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-start justify-center pt-[14vh] px-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: -6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: -4 }}
        transition={{ duration: 0.14 }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        role="dialog"
        aria-modal="true"
        aria-label="Quick jump command palette"
        className="w-full max-w-lg rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[var(--qn-bg-elevated)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-3.5 h-12 border-b border-zinc-200 dark:border-zinc-800">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to note, notebook, or command..."
            className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
          />
          <kbd className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-1.5 space-y-0.5">
          {items.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-500">
              No matching notes or commands.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === safeActiveIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.action}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left text-[13.5px] transition-colors ${
                    active
                      ? 'bg-zinc-100 dark:bg-[var(--qn-bg-hover)] text-zinc-900 dark:text-zinc-100'
                      : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.accent || active
                          ? 'text-[var(--qn-accent-text)]'
                          : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.sublabel && (
                    <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                      {item.sublabel}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function CommandPalette({ open, ...rest }: CommandPaletteProps) {
  return (
    <AnimatePresence>
      {open && <CommandPaletteContent {...rest} />}
    </AnimatePresence>
  );
}
