'use client';

import { useState, useEffect, useCallback, useMemo, useSyncExternalStore } from 'react';
import {
  Note,
  Notebook,
  NoteColor,
  NoteFilter,
  SortOrder,
  ThemeMode,
  PersonalizationPrefs,
  DEFAULT_PERSONALIZATION,
  createNoteId,
  createStarterNotebooks,
  createStarterNotes,
  createTodoRowHtml,
  extractPlainText,
  sanitizeHtml,
} from './notes-types';
import {
  importFromFiles,
  exportQuickNookJson,
  exportMarkdownZip,
  ImportResult,
} from './notesnook-io';

const STORAGE_NOTES_KEY = 'quicknook_notes_v1';
const STORAGE_NOTEBOOKS_KEY = 'quicknook_notebooks_v1';
const STORAGE_PREFS_KEY = 'quicknook_prefs_v1';

interface StoredPrefs {
  theme: ThemeMode;
  activeNoteId: string | null;
  openTabIds: string[];
  sortBy: SortOrder;
  sidebarCollapsed: boolean;
  personalization: PersonalizationPrefs;
}

const DEFAULT_PREFS: StoredPrefs = {
  theme: 'dark',
  activeNoteId: 'starter-watchlist',
  openTabIds: ['starter-watchlist', 'starter-quick-errands'],
  sortBy: 'updated',
  sidebarCollapsed: false,
  personalization: DEFAULT_PERSONALIZATION,
};

export interface UndoDeletePayload {
  noteId: string;
  title: string;
}

const emptySubscribe = () => () => {};

function normalizeNote(raw: Partial<Note>): Note {
  return {
    id: raw.id || createNoteId(),
    title: String(raw.title || ''),
    contentHtml: String(raw.contentHtml || ''),
    plainText: String(raw.plainText ?? extractPlainText(String(raw.contentHtml || ''))),
    pinned: Boolean(raw.pinned),
    trashed: Boolean(raw.trashed),
    trashedAt: raw.trashedAt ?? null,
    notebookId: raw.notebookId ?? null,
    color: (raw.color as NoteColor) || 'none',
    label: String(raw.label || ''),
    createdAt: Number(raw.createdAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Date.now(),
  };
}

function readInitialSnapshot(): {
  notes: Note[];
  notebooks: Notebook[];
  prefs: StoredPrefs;
} {
  if (typeof window === 'undefined') {
    return { notes: [], notebooks: [], prefs: DEFAULT_PREFS };
  }

  let loadedNotes: Note[] = [];
  let loadedNotebooks: Notebook[] = [];
  let loadedPrefs: StoredPrefs = DEFAULT_PREFS;

  try {
    const rawNotebooks = localStorage.getItem(STORAGE_NOTEBOOKS_KEY);
    if (rawNotebooks) {
      const parsedNb = JSON.parse(rawNotebooks);
      if (Array.isArray(parsedNb)) {
        loadedNotebooks = parsedNb;
      }
    } else {
      loadedNotebooks = createStarterNotebooks();
      localStorage.setItem(STORAGE_NOTEBOOKS_KEY, JSON.stringify(loadedNotebooks));
    }

    const rawNotes = localStorage.getItem(STORAGE_NOTES_KEY);
    if (rawNotes) {
      const parsed = JSON.parse(rawNotes);
      if (Array.isArray(parsed)) {
        loadedNotes = parsed.map(normalizeNote);
      }
    } else {
      loadedNotes = createStarterNotes();
      localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(loadedNotes));
    }

    const rawPrefs = localStorage.getItem(STORAGE_PREFS_KEY);
    if (rawPrefs) {
      const parsedPrefs = JSON.parse(rawPrefs);
      loadedPrefs = {
        ...DEFAULT_PREFS,
        ...parsedPrefs,
        personalization: {
          ...DEFAULT_PERSONALIZATION,
          ...(parsedPrefs.personalization || {}),
        },
      };
    }
  } catch {
    loadedNotes = createStarterNotes();
    loadedNotebooks = createStarterNotebooks();
  }

  const validIds = new Set(loadedNotes.filter((n) => !n.trashed).map((n) => n.id));
  const filteredTabs = (loadedPrefs.openTabIds || []).filter((id) => validIds.has(id));
  const firstValid = loadedNotes.find((n) => !n.trashed)?.id ?? null;
  const resolvedActive =
    loadedPrefs.activeNoteId && loadedNotes.some((n) => n.id === loadedPrefs.activeNoteId)
      ? loadedPrefs.activeNoteId
      : filteredTabs[0] || firstValid;

  if (resolvedActive && !filteredTabs.includes(resolvedActive) && validIds.has(resolvedActive)) {
    filteredTabs.unshift(resolvedActive);
  }

  return {
    notes: loadedNotes,
    notebooks: loadedNotebooks,
    prefs: {
      ...loadedPrefs,
      activeNoteId: resolvedActive,
      openTabIds: filteredTabs,
    },
  };
}

export function useNotesStore() {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [initialSnapshot] = useState(readInitialSnapshot);
  const [notes, setNotes] = useState<Note[]>(initialSnapshot.notes);
  const [notebooks, setNotebooks] = useState<Notebook[]>(initialSnapshot.notebooks);
  const [filter, setFilter] = useState<NoteFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOrder>(initialSnapshot.prefs.sortBy || 'updated');
  const [theme, setTheme] = useState<ThemeMode>(
    initialSnapshot.prefs.theme === 'light' ? 'light' : 'dark'
  );
  const [activeNoteId, setActiveNoteId] = useState<string | null>(
    initialSnapshot.prefs.activeNoteId
  );
  const [openTabIds, setOpenTabIds] = useState<string[]>(initialSnapshot.prefs.openTabIds);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    Boolean(initialSnapshot.prefs.sidebarCollapsed)
  );
  const [personalization, setPersonalization] = useState<PersonalizationPrefs>(
    initialSnapshot.prefs.personalization || DEFAULT_PERSONALIZATION
  );
  const [zenMode, setZenMode] = useState(false);
  const [undoDelete, setUndoDelete] = useState<UndoDeletePayload | null>(null);

  // Sync theme, accent, and surface attributes on <html>
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', personalization.accent);
    root.setAttribute('data-dark-surface', personalization.darkSurface);
    root.setAttribute('data-light-surface', personalization.lightSurface);
  }, [theme, personalization.accent, personalization.darkSurface, personalization.lightSurface, hydrated]);

  // Persist notes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notes));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [notes, hydrated]);

  // Persist notebooks to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_NOTEBOOKS_KEY, JSON.stringify(notebooks));
    } catch {
      // Ignore quota errors
    }
  }, [notebooks, hydrated]);

  // Persist prefs to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      const prefs: StoredPrefs = {
        theme,
        activeNoteId,
        openTabIds,
        sortBy,
        sidebarCollapsed,
        personalization,
      };
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [theme, activeNoteId, openTabIds, sortBy, sidebarCollapsed, personalization, hydrated]);

  const updatePersonalization = useCallback((patch: Partial<PersonalizationPrefs>) => {
    setPersonalization((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetPersonalization = useCallback(() => {
    setPersonalization(DEFAULT_PERSONALIZATION);
  }, []);

  const selectNote = useCallback((id: string) => {
    setActiveNoteId(id);
    setOpenTabIds((prev) => (prev.includes(id) ? prev : [...prev, id].slice(-8)));
  }, []);

  const closeTab = useCallback(
    (id: string) => {
      const nextTabs = openTabIds.filter((tabId) => tabId !== id);
      setOpenTabIds(nextTabs);
      if (activeNoteId === id) {
        const closedIdx = openTabIds.indexOf(id);
        const fallback = nextTabs[closedIdx] || nextTabs[closedIdx - 1] || null;
        setActiveNoteId(fallback);
      }
    },
    [activeNoteId, openTabIds]
  );

  const createNote = useCallback(
    (options?: {
      checklist?: boolean;
      title?: string;
      contentHtml?: string;
      pinned?: boolean;
      notebookId?: string | null;
    }) => {
      const now = Date.now();
      const initialHtml =
        options?.contentHtml ?? (options?.checklist ? createTodoRowHtml('', false) : '');
      const contextNotebookId =
        options?.notebookId !== undefined
          ? options.notebookId
          : filter.startsWith('nb:')
          ? filter.slice(3)
          : null;

      const newNote: Note = {
        id: createNoteId(),
        title: options?.title ?? '',
        contentHtml: initialHtml,
        plainText: extractPlainText(initialHtml),
        pinned: Boolean(options?.pinned || filter === 'pinned'),
        trashed: false,
        trashedAt: null,
        notebookId: contextNotebookId,
        color: 'none',
        label: '',
        createdAt: now,
        updatedAt: now,
      };

      setNotes((prev) => [newNote, ...prev]);
      if (filter === 'trash') {
        setFilter('all');
      }
      setActiveNoteId(newNote.id);
      setOpenTabIds((prev) => [...prev.filter((t) => t !== newNote.id), newNote.id].slice(-8));
      return newNote;
    },
    [filter]
  );

  const updateNote = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<Note, 'title' | 'contentHtml' | 'plainText' | 'notebookId' | 'color' | 'label'>
      >
    ) => {
      setNotes((prev) =>
        prev.map((note) => {
          if (note.id !== id) return note;
          const nextHtml =
            patch.contentHtml !== undefined ? sanitizeHtml(patch.contentHtml) : note.contentHtml;
          const nextPlain =
            patch.plainText !== undefined
              ? patch.plainText
              : patch.contentHtml !== undefined
              ? extractPlainText(nextHtml)
              : note.plainText;

          return {
            ...note,
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.notebookId !== undefined ? { notebookId: patch.notebookId } : {}),
            ...(patch.color !== undefined ? { color: patch.color } : {}),
            ...(patch.label !== undefined ? { label: patch.label } : {}),
            contentHtml: nextHtml,
            plainText: nextPlain,
            updatedAt: Date.now(),
          };
        })
      );
    },
    []
  );

  const togglePin = useCallback((id: string) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id ? { ...note, pinned: !note.pinned, updatedAt: Date.now() } : note
      )
    );
  }, []);

  const duplicateNote = useCallback(
    (id: string) => {
      const source = notes.find((n) => n.id === id);
      if (!source) return;
      const now = Date.now();
      const duplicated: Note = {
        ...source,
        id: createNoteId(),
        title: source.title ? `${source.title} (copy)` : 'Untitled copy',
        pinned: false,
        trashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      setNotes((prev) => [duplicated, ...prev]);
      setActiveNoteId(duplicated.id);
      setOpenTabIds((prev) => [...prev, duplicated.id].slice(-8));
    },
    [notes]
  );

  const trashNote = useCallback(
    (id: string) => {
      const target = notes.find((n) => n.id === id);
      const trashedTitle = target?.title.trim() || 'Untitled note';

      setNotes((prev) =>
        prev.map((note) =>
          note.id === id
            ? { ...note, trashed: true, trashedAt: Date.now(), pinned: false }
            : note
        )
      );
      setOpenTabIds((prev) => prev.filter((tabId) => tabId !== id));

      if (activeNoteId === id) {
        const nextActive = notes.find((n) => !n.trashed && n.id !== id)?.id ?? null;
        setActiveNoteId(nextActive);
      }

      setUndoDelete({ noteId: id, title: trashedTitle });
    },
    [notes, activeNoteId]
  );

  const restoreNote = useCallback((id: string) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id ? { ...note, trashed: false, trashedAt: null } : note
      )
    );
    setUndoDelete((curr) => (curr?.noteId === id ? null : curr));
  }, []);

  const deleteForever = useCallback(
    (id: string) => {
      const remaining = notes.filter((n) => n.id !== id);
      setNotes(remaining);
      setOpenTabIds((prev) => prev.filter((tabId) => tabId !== id));
      if (activeNoteId === id) {
        const nextInView = remaining.find((n) => (filter === 'trash' ? n.trashed : !n.trashed));
        setActiveNoteId(nextInView?.id ?? null);
      }
    },
    [notes, activeNoteId, filter]
  );

  const emptyTrash = useCallback(() => {
    setNotes((prev) => prev.filter((n) => !n.trashed));
    if (filter === 'trash') {
      setActiveNoteId(null);
    }
  }, [filter]);

  const createNotebook = useCallback((name: string, selectFilter = true) => {
    const clean = name.trim();
    if (!clean) return null;
    const nb: Notebook = {
      id: createNoteId(),
      name: clean,
      createdAt: Date.now(),
    };
    setNotebooks((prev) => [...prev, nb]);
    if (selectFilter) {
      setFilter(`nb:${nb.id}`);
    }
    return nb;
  }, []);

  const renameNotebook = useCallback((id: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setNotebooks((prev) =>
      prev.map((nb) => (nb.id === id ? { ...nb, name: clean } : nb))
    );
  }, []);

  const deleteNotebook = useCallback(
    (id: string) => {
      setNotebooks((prev) => prev.filter((nb) => nb.id !== id));
      setNotes((prev) =>
        prev.map((note) =>
          note.notebookId === id ? { ...note, notebookId: null } : note
        )
      );
      if (filter === `nb:${id}`) {
        setFilter('all');
      }
    },
    [filter]
  );

  const handleImportFiles = useCallback(
    async (files: FileList | File[]): Promise<ImportResult> => {
      const result = await importFromFiles(files, notebooks);
      if (result.newNotebooks.length > 0) {
        setNotebooks((prev) => [...prev, ...result.newNotebooks]);
      }
      if (result.notes.length > 0) {
        setNotes((prev) => [...result.notes, ...prev]);
        const firstImported = result.notes[0];
        setActiveNoteId(firstImported.id);
        setOpenTabIds((prev) => [...prev, firstImported.id].slice(-8));
        setFilter('all');
      }
      return result;
    },
    [notebooks]
  );

  const handleExportJson = useCallback(() => {
    exportQuickNookJson(notes, notebooks);
  }, [notes, notebooks]);

  const handleExportMarkdownZip = useCallback(async () => {
    await exportMarkdownZip(notes, notebooks);
  }, [notes, notebooks]);

  const counts = useMemo(() => {
    let all = 0;
    let pinned = 0;
    let trash = 0;
    const byNotebook: Record<string, number> = {};

    for (const n of notes) {
      if (n.trashed) {
        trash++;
      } else {
        all++;
        if (n.pinned) pinned++;
        if (n.notebookId) {
          byNotebook[n.notebookId] = (byNotebook[n.notebookId] || 0) + 1;
        }
      }
    }
    return { all, pinned, trash, byNotebook };
  }, [notes]);

  const storageBytes = useMemo(() => {
    if (!hydrated) return 0;
    try {
      const raw = JSON.stringify(notes) + JSON.stringify(notebooks);
      return new Blob([raw]).size;
    } catch {
      return 0;
    }
  }, [notes, notebooks, hydrated]);

  const visibleNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = notes.filter((n) => {
      if (filter === 'trash') {
        if (!n.trashed) return false;
      } else {
        if (n.trashed) return false;
        if (filter === 'pinned' && !n.pinned) return false;
        if (filter.startsWith('nb:')) {
          const targetNb = filter.slice(3);
          if (n.notebookId !== targetNb) return false;
        }
      }

      if (!query) return true;
      return (
        n.title.toLowerCase().includes(query) ||
        n.plainText.toLowerCase().includes(query) ||
        n.label.toLowerCase().includes(query)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'title') {
        return (a.title || 'Untitled').localeCompare(b.title || 'Untitled');
      }
      if (sortBy === 'created') {
        return b.createdAt - a.createdAt;
      }
      return b.updatedAt - a.updatedAt;
    });

    return sorted;
  }, [notes, filter, searchQuery, sortBy]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
    [notes, activeNoteId]
  );

  const openTabs = useMemo(() => {
    return openTabIds
      .map((id) => notes.find((n) => n.id === id && !n.trashed))
      .filter((n): n is Note => Boolean(n));
  }, [openTabIds, notes]);

  return {
    hydrated,
    notes,
    notebooks,
    visibleNotes,
    activeNote,
    activeNoteId,
    openTabs,
    counts,
    storageBytes,
    filter,
    setFilter,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    theme,
    setTheme,
    toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    sidebarCollapsed,
    setSidebarCollapsed,
    personalization,
    updatePersonalization,
    resetPersonalization,
    zenMode,
    setZenMode,
    undoDelete,
    clearUndoDelete: () => setUndoDelete(null),
    selectNote,
    closeTab,
    createNote,
    updateNote,
    togglePin,
    duplicateNote,
    trashNote,
    restoreNote,
    deleteForever,
    emptyTrash,
    createNotebook,
    renameNotebook,
    deleteNotebook,
    handleImportFiles,
    handleExportJson,
    handleExportMarkdownZip,
  };
}
