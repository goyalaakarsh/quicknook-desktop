'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Pin,
  Trash2,
  Sun,
  Moon,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  NotebookPen,
  BookOpen,
  Plus,
  Pencil,
  X,
  HardDriveDownload,
  SlidersHorizontal,
} from 'lucide-react';
import { Notebook, NoteFilter, ThemeMode } from '@/lib/notes-types';
import Tooltip from './ui/Tooltip';

interface SidebarRailProps {
  filter: NoteFilter;
  onFilterChange: (filter: NoteFilter) => void;
  notebooks: Notebook[];
  counts: {
    all: number;
    pinned: number;
    trash: number;
    byNotebook: Record<string, number>;
  };
  theme: ThemeMode;
  onToggleTheme: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onCreateNotebook: (name: string) => void;
  onRenameNotebook: (id: string, name: string) => void;
  onDeleteNotebook: (id: string) => void;
  onOpenCommandPalette: () => void;
  onOpenBackupModal: () => void;
  onOpenSettingsModal: () => void;
}

export default function SidebarRail({
  filter,
  onFilterChange,
  notebooks,
  counts,
  theme,
  onToggleTheme,
  collapsed,
  onToggleCollapse,
  onCreateNotebook,
  onRenameNotebook,
  onDeleteNotebook,
  onOpenCommandPalette,
  onOpenBackupModal,
  onOpenSettingsModal,
}: SidebarRailProps) {
  const [addingNotebook, setAddingNotebook] = useState(false);
  const [newNotebookName, setNewNotebookName] = useState('');
  const [editingNotebookId, setEditingNotebookId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const addInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (addingNotebook) {
      requestAnimationFrame(() => addInputRef.current?.focus());
    }
  }, [addingNotebook]);

  useEffect(() => {
    if (editingNotebookId) {
      requestAnimationFrame(() => {
        editInputRef.current?.focus();
        editInputRef.current?.select();
      });
    }
  }, [editingNotebookId]);

  const navItems: {
    id: NoteFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count: number;
  }[] = [
    { id: 'all', label: 'Notes', icon: FileText, count: counts.all },
    { id: 'pinned', label: 'Pinned', icon: Pin, count: counts.pinned },
    { id: 'trash', label: 'Trash', icon: Trash2, count: counts.trash },
  ];

  const submitNewNotebook = () => {
    if (newNotebookName.trim()) {
      onCreateNotebook(newNotebookName.trim());
    }
    setNewNotebookName('');
    setAddingNotebook(false);
  };

  const submitRenameNotebook = (id: string) => {
    if (editingName.trim()) {
      onRenameNotebook(id, editingName.trim());
    }
    setEditingNotebookId(null);
    setEditingName('');
  };

  return (
    <aside
      aria-label="Workspace navigation"
      className={`flex flex-col shrink-0 h-full border-r border-zinc-200 dark:border-zinc-800/80 bg-[var(--qn-bg-rail)] transition-[width] duration-150 select-none ${
        collapsed ? 'w-[58px]' : 'w-[216px]'
      }`}
    >
      {/* Brand header */}
      <div className="h-12 px-3 flex items-center justify-between border-b border-zinc-200/80 dark:border-zinc-800/70">
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <NotebookPen className="w-4 h-4 text-[var(--qn-accent-hover)] shrink-0" />
            <span className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
              QuickNook
            </span>
          </div>
        )}
        <Tooltip content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} side="right">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)] transition-colors ${
              collapsed ? 'mx-auto' : ''
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </Tooltip>
      </div>

      {/* Scrollable Navigation + Notebooks */}
      <nav className="flex-1 p-2 space-y-4 overflow-y-auto">
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = filter === item.id;
            const btn = (
              <button
                key={item.id}
                type="button"
                onClick={() => onFilterChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13.5px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)] ${
                  isActive
                    ? 'bg-[var(--qn-bg-selected)] text-zinc-900 dark:text-zinc-100'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-[var(--qn-bg-hover)] hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[var(--qn-accent-hover)]' : 'text-zinc-500'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && (
                  <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500 ml-2">
                    {item.count}
                  </span>
                )}
              </button>
            );

            return collapsed ? (
              <Tooltip key={item.id} content={`${item.label} (${item.count})`} side="right">
                {btn}
              </Tooltip>
            ) : (
              btn
            );
          })}
        </div>

        {/* Notebooks Section */}
        <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70">
          {!collapsed ? (
            <div className="px-2.5 pb-1.5 flex items-center justify-between">
              <span className="text-[11.5px] font-semibold tracking-wide text-zinc-400 dark:text-zinc-500">
                Notebooks
              </span>
              <Tooltip content="New notebook" side="right">
                <button
                  type="button"
                  onClick={() => setAddingNotebook(true)}
                  aria-label="Create new notebook"
                  className="p-0.5 rounded text-zinc-400 hover:text-[var(--qn-accent-hover)] hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
            </div>
          ) : (
            <Tooltip content="New notebook" side="right">
              <button
                type="button"
                onClick={() => {
                  onToggleCollapse();
                  setAddingNotebook(true);
                }}
                aria-label="Create new notebook"
                className="w-full flex items-center justify-center py-1.5 text-zinc-400 hover:text-[var(--qn-accent-hover)] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          )}

          {!collapsed && addingNotebook && (
            <div className="px-1.5 pb-1.5">
              <input
                ref={addInputRef}
                type="text"
                value={newNotebookName}
                onChange={(e) => setNewNotebookName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submitNewNotebook();
                  } else if (e.key === 'Escape') {
                    setAddingNotebook(false);
                    setNewNotebookName('');
                  }
                }}
                onBlur={submitNewNotebook}
                placeholder="Notebook name..."
                aria-label="New notebook name"
                className="w-full h-7 px-2 rounded-md bg-[var(--qn-bg-elevated)] border border-[var(--qn-accent)] text-[12.5px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-0.5">
            {notebooks.map((nb) => {
              const nbFilter: NoteFilter = `nb:${nb.id}`;
              const isActive = filter === nbFilter;
              const count = counts.byNotebook[nb.id] || 0;
              const isEditing = editingNotebookId === nb.id;

              if (isEditing && !collapsed) {
                return (
                  <div key={nb.id} className="px-1.5 py-0.5">
                    <input
                      ref={editInputRef}
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          submitRenameNotebook(nb.id);
                        } else if (e.key === 'Escape') {
                          setEditingNotebookId(null);
                        }
                      }}
                      onBlur={() => submitRenameNotebook(nb.id)}
                      aria-label="Rename notebook"
                      className="w-full h-7 px-2 rounded-md bg-[var(--qn-bg-elevated)] border border-[var(--qn-accent)] text-[12.5px] text-zinc-900 dark:text-zinc-100 focus:outline-none"
                    />
                  </div>
                );
              }

              const nbRow = (
                <div
                  key={nb.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onFilterChange(nbFilter)}
                  onDoubleClick={() => {
                    if (!collapsed) {
                      setEditingNotebookId(nb.id);
                      setEditingName(nb.name);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onFilterChange(nbFilter);
                    }
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)] ${
                    isActive
                      ? 'bg-[var(--qn-bg-selected)] text-zinc-900 dark:text-zinc-100 font-medium'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-[var(--qn-bg-hover)] hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <BookOpen
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[var(--qn-accent-hover)]' : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{nb.name}</span>}
                  </span>

                  {!collapsed && (
                    <div className="relative h-5 flex items-center shrink-0">
                      <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500 transition-opacity duration-100 group-hover:opacity-0">
                        {count}
                      </span>
                      <div
                        className={`absolute right-0 top-0 h-5 pl-2 flex items-center gap-0.5 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-100 rounded-r-md ${
                          isActive ? 'bg-[var(--qn-bg-selected)]' : 'bg-[var(--qn-bg-hover)]'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Tooltip content="Rename" side="top">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNotebookId(nb.id);
                              setEditingName(nb.name);
                            }}
                            aria-label={`Rename ${nb.name}`}
                            className="h-5 w-5 flex items-center justify-center rounded text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        </Tooltip>
                        <Tooltip content="Delete notebook (keeps notes)" side="top">
                          <button
                            type="button"
                            onClick={() => onDeleteNotebook(nb.id)}
                            aria-label={`Delete ${nb.name}`}
                            className="h-5 w-5 flex items-center justify-center rounded text-zinc-400 hover:text-red-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                  )}
                </div>
              );

              return collapsed ? (
                <Tooltip key={nb.id} content={`${nb.name} (${count})`} side="right">
                  {nbRow}
                </Tooltip>
              ) : (
                nbRow
              );
            })}

            {!collapsed && notebooks.length === 0 && !addingNotebook && (
              <button
                type="button"
                onClick={() => setAddingNotebook(true)}
                className="w-full px-2.5 py-1.5 text-left text-xs text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
              >
                + Add a notebook
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Bottom utility actions */}
      <div className="p-2 border-t border-zinc-200/80 dark:border-zinc-800/70 space-y-0.5">
        <Tooltip content="Quick jump" shortcut="⌘K" side="right">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] text-zinc-600 dark:text-zinc-400 hover:bg-[var(--qn-bg-hover)] hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)]"
          >
            <span className="flex items-center gap-2.5">
              <Search className="w-4 h-4 shrink-0 text-zinc-500" />
              {!collapsed && <span>Quick jump</span>}
            </span>
            {!collapsed && (
              <kbd className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                ⌘K
              </kbd>
            )}
          </button>
        </Tooltip>

        <Tooltip content="Personalize workspace" shortcut="⌘," side="right">
          <button
            type="button"
            onClick={onOpenSettingsModal}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-zinc-600 dark:text-zinc-400 hover:bg-[var(--qn-bg-hover)] hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)]"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0 text-zinc-500" />
            {!collapsed && <span>Customize</span>}
          </button>
        </Tooltip>

        <Tooltip content="Import from Notesnook & Export" side="right">
          <button
            type="button"
            onClick={onOpenBackupModal}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-zinc-600 dark:text-zinc-400 hover:bg-[var(--qn-bg-hover)] hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)]"
          >
            <HardDriveDownload className="w-4 h-4 shrink-0 text-zinc-500" />
            {!collapsed && <span>Backup &amp; Import</span>}
          </button>
        </Tooltip>

        <Tooltip
          content={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          side="right"
        >
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-zinc-600 dark:text-zinc-400 hover:bg-[var(--qn-bg-hover)] hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)]"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 shrink-0 text-zinc-500" />
            ) : (
              <Moon className="w-4 h-4 shrink-0 text-zinc-500" />
            )}
            {!collapsed && (
              <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            )}
          </button>
        </Tooltip>
      </div>
    </aside>
  );
}
