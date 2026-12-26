'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { RotateCcw, X, Menu } from 'lucide-react';
import { useNotesStore } from '@/lib/use-notes-store';
import SidebarRail from './SidebarRail';
import NotesListPane from './NotesListPane';
import NoteEditor from './NoteEditor';
import CommandPalette from './CommandPalette';
import BackupModal from './BackupModal';
import SettingsModal from './SettingsModal';
import { NoteFilter } from '@/lib/notes-types';

export default function NotepadApp() {
  const store = useNotesStore();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'editor'>('list');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const {
    undoDelete,
    clearUndoDelete,
    createNote,
    zenMode,
    setZenMode,
  } = store;

  // Auto-dismiss delete undo toast
  useEffect(() => {
    if (!undoDelete) return;
    const timer = setTimeout(() => {
      clearUndoDelete();
    }, 5000);
    return () => clearTimeout(timer);
  }, [undoDelete, clearUndoDelete]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;

      // Cmd/Ctrl + K -> Command Palette
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      // Cmd/Ctrl + , -> Personalize Workspace
      if (mod && e.key === ',') {
        e.preventDefault();
        setSettingsModalOpen((prev) => !prev);
        return;
      }

      // Alt + N or Ctrl/Cmd + N -> New Note
      if ((e.altKey && e.key.toLowerCase() === 'n') || (mod && e.key.toLowerCase() === 'n')) {
        e.preventDefault();
        createNote();
        setMobileView('editor');
        return;
      }

      // Escape -> exit modals or zen mode
      if (e.key === 'Escape') {
        if (settingsModalOpen) {
          setSettingsModalOpen(false);
        } else if (backupModalOpen) {
          setBackupModalOpen(false);
        } else if (paletteOpen) {
          setPaletteOpen(false);
        } else if (zenMode) {
          setZenMode(false);
        }
        return;
      }

      // '/' when not focused inside an editable field -> focus search
      if (e.key === '/' && !mod && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const isEditing =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
        if (!isEditing) {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, backupModalOpen, settingsModalOpen, createNote, zenMode, setZenMode]);

  const handleSelectNote = (id: string) => {
    store.selectNote(id);
    setMobileView('editor');
  };

  const handleCreateNote = () => {
    store.createNote();
    setMobileView('editor');
  };

  const handleCreateNotebookFromEditor = (name: string, assignToNoteId: string) => {
    const nb = store.createNotebook(name, false);
    if (nb) {
      store.updateNote(assignToNoteId, { notebookId: nb.id });
    }
  };

  const handleFilterChange = (f: NoteFilter) => {
    store.setFilter(f);
    setMobileMenuOpen(false);
    setMobileView('list');
  };

  const activeFilterLabel = useMemo(() => {
    if (store.filter === 'all') return 'Notes';
    if (store.filter === 'pinned') return 'Pinned';
    if (store.filter === 'trash') return 'Trash';
    if (store.filter.startsWith('nb:')) {
      const nb = store.notebooks.find((n) => n.id === store.filter.slice(3));
      return nb?.name || 'Notebook';
    }
    return 'Notes';
  }, [store.filter, store.notebooks]);

  if (!store.hydrated) {
    return (
      <div className="h-screen w-screen bg-[var(--qn-bg-editor)] flex items-center justify-center">
        <div className="w-5 h-5 rounded-full border-2 border-zinc-300 dark:border-zinc-700 border-t-[var(--qn-accent)] animate-spin" />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-screen w-screen flex flex-col md:flex-row overflow-hidden bg-[var(--qn-bg-editor)] text-zinc-900 dark:text-zinc-100">
        {/* Mobile Compact Header */}
        {mobileView === 'list' && (
          <div className="md:hidden h-12 px-3 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-[var(--qn-bg-rail)] shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100"
            >
              <Menu className="w-4 h-4 text-[var(--qn-accent-text)]" />
              <span className="truncate max-w-[210px]">
                QuickNook · {activeFilterLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={store.toggleTheme}
              className="text-xs text-zinc-500 dark:text-zinc-400 px-2 py-1 rounded hover:bg-zinc-200/60 dark:hover:bg-[var(--qn-bg-hover)]"
            >
              {store.theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        )}

        {/* Mobile Filter Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden fixed inset-0 z-40 bg-black/50 flex"
            >
              <div onClick={(e) => e.stopPropagation()} className="h-full">
                <SidebarRail
                  filter={store.filter}
                  onFilterChange={handleFilterChange}
                  notebooks={store.notebooks}
                  counts={store.counts}
                  theme={store.theme}
                  onToggleTheme={store.toggleTheme}
                  collapsed={false}
                  onToggleCollapse={() => setMobileMenuOpen(false)}
                  onCreateNotebook={store.createNotebook}
                  onRenameNotebook={store.renameNotebook}
                  onDeleteNotebook={store.deleteNotebook}
                  onOpenCommandPalette={() => {
                    setMobileMenuOpen(false);
                    setPaletteOpen(true);
                  }}
                  onOpenBackupModal={() => {
                    setMobileMenuOpen(false);
                    setBackupModalOpen(true);
                  }}
                  onOpenSettingsModal={() => {
                    setMobileMenuOpen(false);
                    setSettingsModalOpen(true);
                  }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Desktop Left Sidebar Rail */}
        {!store.zenMode && (
          <div className="hidden md:flex h-full shrink-0">
            <SidebarRail
              filter={store.filter}
              onFilterChange={handleFilterChange}
              notebooks={store.notebooks}
              counts={store.counts}
              theme={store.theme}
              onToggleTheme={store.toggleTheme}
              collapsed={store.sidebarCollapsed}
              onToggleCollapse={() => store.setSidebarCollapsed((c) => !c)}
              onCreateNotebook={store.createNotebook}
              onRenameNotebook={store.renameNotebook}
              onDeleteNotebook={store.deleteNotebook}
              onOpenCommandPalette={() => setPaletteOpen(true)}
              onOpenBackupModal={() => setBackupModalOpen(true)}
              onOpenSettingsModal={() => setSettingsModalOpen(true)}
            />
          </div>
        )}

        {/* Middle Notes List Pane */}
        {!store.zenMode && (
          <div
            className={`${
              mobileView === 'list' ? 'flex' : 'hidden'
            } md:flex flex-1 md:flex-initial h-full min-h-0`}
          >
            <NotesListPane
              notes={store.visibleNotes}
              notebooks={store.notebooks}
              activeNoteId={store.activeNoteId}
              filter={store.filter}
              searchQuery={store.searchQuery}
              onSearchChange={store.setSearchQuery}
              sortBy={store.sortBy}
              onSortChange={store.setSortBy}
              listDensity={store.personalization.listDensity}
              onListDensityChange={(listDensity) => store.updatePersonalization({ listDensity })}
              showSnippets={store.personalization.showSnippets}
              showMetadata={store.personalization.showMetadata}
              onSelectNote={handleSelectNote}
              onCreateNote={handleCreateNote}
              onTogglePin={store.togglePin}
              onDuplicateNote={store.duplicateNote}
              onTrashNote={store.trashNote}
              onRestoreNote={store.restoreNote}
              onDeleteForever={store.deleteForever}
              onEmptyTrash={store.emptyTrash}
              searchInputRef={searchInputRef}
            />
          </div>
        )}

        {/* Right Note Editor Pane */}
        <div
          className={`${
            mobileView === 'editor' || store.zenMode ? 'flex' : 'hidden'
          } md:flex flex-1 h-full min-w-0 min-h-0`}
        >
          <NoteEditor
            note={store.activeNote}
            notebooks={store.notebooks}
            openTabs={store.openTabs}
            zenMode={store.zenMode}
            personalization={store.personalization}
            onToggleZenMode={() => store.setZenMode((z) => !z)}
            onSelectTab={handleSelectNote}
            onCloseTab={store.closeTab}
            onCreateNote={handleCreateNote}
            onCreateNotebookFromEditor={handleCreateNotebookFromEditor}
            onUpdateNote={store.updateNote}
            onTogglePin={store.togglePin}
            onTrashNote={store.trashNote}
            onRestoreNote={store.restoreNote}
            onDeleteForever={store.deleteForever}
            onMobileBack={() => setMobileView('list')}
          />
        </div>

        {/* Command Palette (Ctrl/Cmd + K) */}
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          notes={store.notes}
          notebooks={store.notebooks}
          theme={store.theme}
          onSelectNote={handleSelectNote}
          onSelectFilter={handleFilterChange}
          onCreateNote={handleCreateNote}
          onToggleTheme={store.toggleTheme}
          onToggleZenMode={() => store.setZenMode((z) => !z)}
          onListDensityChange={(listDensity) => store.updatePersonalization({ listDensity })}
          onOpenSettingsModal={() => setSettingsModalOpen(true)}
          onOpenBackupModal={() => setBackupModalOpen(true)}
          onExportJson={store.handleExportJson}
          onExportMarkdownZip={store.handleExportMarkdownZip}
        />

        {/* Personalization Settings Modal (Ctrl/Cmd + ,) */}
        <SettingsModal
          open={settingsModalOpen}
          onClose={() => setSettingsModalOpen(false)}
          theme={store.theme}
          onSetTheme={store.setTheme}
          prefs={store.personalization}
          onUpdatePrefs={store.updatePersonalization}
          onResetPrefs={store.resetPersonalization}
        />

        {/* Backup & Notesnook Import Modal */}
        <BackupModal
          open={backupModalOpen}
          onClose={() => setBackupModalOpen(false)}
          noteCount={store.counts.all}
          notebookCount={store.notebooks.length}
          storageBytes={store.storageBytes}
          onImportFiles={store.handleImportFiles}
          onExportJson={store.handleExportJson}
          onExportMarkdownZip={store.handleExportMarkdownZip}
        />

        {/* Undo Delete Toast */}
        <AnimatePresence>
          {store.undoDelete && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.16 }}
              className="fixed bottom-11 right-4 z-50 flex items-center gap-3 px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[var(--qn-bg-elevated)] shadow-lg text-xs"
            >
              <span className="text-zinc-700 dark:text-zinc-200 max-w-[200px] truncate">
                Moved &ldquo;{store.undoDelete.title}&rdquo; to trash
              </span>
              <button
                type="button"
                onClick={() => store.restoreNote(store.undoDelete!.noteId)}
                className="inline-flex items-center gap-1 font-semibold text-[var(--qn-accent-text)] hover:underline shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={store.clearUndoDelete}
                aria-label="Dismiss notification"
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
