'use client';

import React, { useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  X,
  Pin,
  PinOff,
  Trash2,
  Copy,
  RotateCcw,
  ArrowUpDown,
  AlignJustify,
  Rows3,
  LayoutList,
} from 'lucide-react';
import {
  Note,
  Notebook,
  NoteFilter,
  SortOrder,
  ListDensity,
  countChecklistStats,
  formatRelativeTime,
  getColorMeta,
  getDisplayTitle,
  getSnippet,
} from '@/lib/notes-types';
import Tooltip from './ui/Tooltip';
import CustomDropdown, { DropdownOption } from './ui/CustomDropdown';

interface NotesListPaneProps {
  notes: Note[];
  notebooks: Notebook[];
  activeNoteId: string | null;
  filter: NoteFilter;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: SortOrder;
  onSortChange: (sort: SortOrder) => void;
  listDensity: ListDensity;
  onListDensityChange: (density: ListDensity) => void;
  showSnippets: boolean;
  showMetadata: boolean;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onTogglePin: (id: string) => void;
  onDuplicateNote: (id: string) => void;
  onTrashNote: (id: string) => void;
  onRestoreNote: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onEmptyTrash: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

const SORT_OPTIONS: DropdownOption<SortOrder>[] = [
  { value: 'updated', label: 'Last modified' },
  { value: 'created', label: 'Date created' },
  { value: 'title', label: 'Title (A–Z)' },
];

const DENSITY_OPTIONS: DropdownOption<ListDensity>[] = [
  {
    value: 'compact',
    label: 'Compact',
    icon: <AlignJustify className="w-3.5 h-3.5" />,
  },
  {
    value: 'cozy',
    label: 'Cozy',
    icon: <LayoutList className="w-3.5 h-3.5" />,
  },
  {
    value: 'roomy',
    label: 'Roomy',
    icon: <Rows3 className="w-3.5 h-3.5" />,
  },
];

export default function NotesListPane({
  notes,
  notebooks,
  activeNoteId,
  filter,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  listDensity,
  onListDensityChange,
  showSnippets,
  showMetadata,
  onSelectNote,
  onCreateNote,
  onTogglePin,
  onDuplicateNote,
  onTrashNote,
  onRestoreNote,
  onDeleteForever,
  onEmptyTrash,
  searchInputRef,
}: NotesListPaneProps) {
  const localSearchRef = useRef<HTMLInputElement>(null);
  const inputRef = searchInputRef || localSearchRef;

  const notebookMap = useMemo(
    () => new Map(notebooks.map((nb) => [nb.id, nb.name])),
    [notebooks]
  );

  const pinnedNotes =
    filter === 'trash' ? [] : notes.filter((n) => n.pinned);
  const regularNotes =
    filter === 'trash' ? notes : notes.filter((n) => !n.pinned);

  const sortLabel =
    sortBy === 'updated' ? 'Modified' : sortBy === 'created' ? 'Created' : 'Title';

  const DensityIcon =
    listDensity === 'compact'
      ? AlignJustify
      : listDensity === 'roomy'
      ? Rows3
      : LayoutList;

  const viewTitle = useMemo(() => {
    if (filter === 'all') return 'All notes';
    if (filter === 'pinned') return 'Pinned';
    if (filter === 'trash') return 'Trash';
    if (filter.startsWith('nb:')) {
      return notebookMap.get(filter.slice(3)) || 'Notebook';
    }
    return 'Notes';
  }, [filter, notebookMap]);

  const rowPaddingClass =
    listDensity === 'compact'
      ? 'px-2.5 py-1.5'
      : listDensity === 'roomy'
      ? 'px-3.5 py-3.5'
      : 'px-3 py-2.5';

  const renderNoteRow = (note: Note) => {
    const isSelected = note.id === activeNoteId;
    const title = getDisplayTitle(note);
    const snippet = getSnippet(note);
    const checklist = countChecklistStats(note.contentHtml);
    const relTime = formatRelativeTime(note.updatedAt);
    const colorMeta = getColorMeta(note.color);
    const showNotebookMeta =
      showMetadata &&
      !filter.startsWith('nb:') &&
      note.notebookId &&
      notebookMap.has(note.notebookId);
    const showLabelMeta = showMetadata && Boolean(note.label);
    const showChecklistMeta = showMetadata && checklist.total > 0;
    const showSnippetText =
      listDensity !== 'compact' && showSnippets && Boolean(snippet);

    const hasSubline =
      listDensity !== 'compact' &&
      (showNotebookMeta || showLabelMeta || showChecklistMeta || showSnippetText);

    const rowBgClass = isSelected
      ? note.color !== 'none'
        ? colorMeta.selectedRowTint
        : 'bg-[var(--qn-bg-selected)]'
      : note.color !== 'none'
      ? colorMeta.rowTint
      : 'hover:bg-[var(--qn-bg-hover)] focus-within:bg-[var(--qn-bg-hover)]';

    const overlayBgClass = isSelected
      ? note.color !== 'none'
        ? 'bg-zinc-200 dark:bg-[#1A1C1E]'
        : 'bg-[var(--qn-bg-selected)]'
      : 'bg-[var(--qn-bg-hover)]';

    return (
      <div
        key={note.id}
        role="option"
        aria-selected={isSelected}
        tabIndex={0}
        onClick={() => onSelectNote(note.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectNote(note.id);
          }
        }}
        className={`group relative ${rowPaddingClass} rounded-lg cursor-pointer transition-colors duration-100 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)] ${rowBgClass}`}
      >
        <div className="relative flex items-center justify-between gap-2 h-5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            {note.color !== 'none' && (
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-xs shrink-0 ${colorMeta.swatch}`}
              />
            )}
            <span
              className={`leading-5 font-medium truncate ${
                listDensity === 'roomy' ? 'text-[14px]' : 'text-[13.5px]'
              } ${
                isSelected
                  ? note.color !== 'none'
                    ? colorMeta.textAccent
                    : 'text-[var(--qn-accent-text)]'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {title}
            </span>
          </div>

          <span className="text-[11.5px] leading-5 font-mono tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0 transition-opacity duration-100 group-hover:opacity-0 group-focus-within:opacity-0">
            {relTime}
          </span>

          <div
            className={`absolute right-0 top-0 h-5 pl-3 flex items-center gap-0.5 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-opacity duration-100 rounded-r-md ${overlayBgClass}`}
            onClick={(e) => e.stopPropagation()}
          >
            {filter === 'trash' ? (
              <>
                <Tooltip content="Restore note" side="top">
                  <button
                    type="button"
                    onClick={() => onRestoreNote(note.id)}
                    aria-label="Restore note"
                    className="h-5 w-5 flex items-center justify-center rounded text-zinc-500 hover:text-emerald-500 hover:bg-zinc-200/80 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </Tooltip>
                <Tooltip content="Delete forever" side="top">
                  <button
                    type="button"
                    onClick={() => onDeleteForever(note.id)}
                    aria-label="Delete forever"
                    className="h-5 w-5 flex items-center justify-center rounded text-zinc-500 hover:text-red-500 hover:bg-zinc-200/80 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </Tooltip>
              </>
            ) : (
              <>
                <Tooltip content={note.pinned ? 'Unpin' : 'Pin to top'} side="top">
                  <button
                    type="button"
                    onClick={() => onTogglePin(note.id)}
                    aria-label={note.pinned ? 'Unpin' : 'Pin to top'}
                    className={`h-5 w-5 flex items-center justify-center rounded hover:bg-zinc-200/80 dark:hover:bg-zinc-800 transition-colors ${
                      note.pinned
                        ? 'text-[var(--qn-accent-hover)]'
                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {note.pinned ? (
                      <PinOff className="w-3.5 h-3.5" />
                    ) : (
                      <Pin className="w-3.5 h-3.5" />
                    )}
                  </button>
                </Tooltip>
                <Tooltip content="Duplicate" side="top">
                  <button
                    type="button"
                    onClick={() => onDuplicateNote(note.id)}
                    aria-label="Duplicate note"
                    className="h-5 w-5 flex items-center justify-center rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/80 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </Tooltip>
                <Tooltip content="Move to trash" side="top">
                  <button
                    type="button"
                    onClick={() => onTrashNote(note.id)}
                    aria-label="Move to trash"
                    className="h-5 w-5 flex items-center justify-center rounded text-zinc-500 hover:text-red-500 hover:bg-zinc-200/80 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </Tooltip>
              </>
            )}
          </div>
        </div>

        {/* Cozy (1-line) vs Roomy (2-line snippet + metadata) */}
        {hasSubline && listDensity === 'cozy' && (
          <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-zinc-500 dark:text-zinc-400/80 truncate">
            {showNotebookMeta && (
              <span className="text-[11.5px] text-zinc-500 dark:text-zinc-400 shrink-0">
                {notebookMap.get(note.notebookId!)}
              </span>
            )}
            {showNotebookMeta && (showLabelMeta || showChecklistMeta || showSnippetText) && (
              <span aria-hidden="true" className="text-zinc-400 dark:text-zinc-600">
                ·
              </span>
            )}
            {showLabelMeta && (
              <span className="text-[11.5px] text-zinc-500 dark:text-zinc-400 shrink-0">
                {note.label}
              </span>
            )}
            {showLabelMeta && (showChecklistMeta || showSnippetText) && (
              <span aria-hidden="true" className="text-zinc-400 dark:text-zinc-600">
                ·
              </span>
            )}
            {showChecklistMeta && (
              <span className="font-mono tabular-nums text-[11px] text-[var(--qn-accent-text)] shrink-0">
                {checklist.checked}/{checklist.total}
              </span>
            )}
            {showChecklistMeta && showSnippetText && (
              <span aria-hidden="true" className="text-zinc-400 dark:text-zinc-600">
                ·
              </span>
            )}
            {showSnippetText && <span className="truncate">{snippet}</span>}
          </div>
        )}

        {hasSubline && listDensity === 'roomy' && (
          <div className="mt-1 space-y-1">
            {showSnippetText && (
              <p className="text-[12.5px] leading-relaxed text-zinc-500 dark:text-zinc-400/90 line-clamp-2">
                {snippet}
              </p>
            )}
            {(showNotebookMeta || showLabelMeta || showChecklistMeta) && (
              <div className="flex items-center gap-1.5 text-[11.5px] text-zinc-400 dark:text-zinc-500 truncate">
                {showNotebookMeta && <span>{notebookMap.get(note.notebookId!)}</span>}
                {showNotebookMeta && (showLabelMeta || showChecklistMeta) && (
                  <span aria-hidden="true">·</span>
                )}
                {showLabelMeta && <span>{note.label}</span>}
                {showLabelMeta && showChecklistMeta && <span aria-hidden="true">·</span>}
                {showChecklistMeta && (
                  <span className="font-mono tabular-nums text-[var(--qn-accent-text)]">
                    {checklist.checked}/{checklist.total} done
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      aria-label="Notes list"
      className="flex flex-col w-full md:w-[292px] lg:w-[310px] shrink-0 h-full border-r border-zinc-200 dark:border-zinc-800/80 bg-[var(--qn-bg-list)]"
    >
      {/* Top Search + Instant Create Header */}
      <div className="h-12 px-2.5 flex items-center gap-1.5 border-b border-zinc-200/80 dark:border-zinc-800/70">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes..."
            aria-label="Search notes"
            className="w-full h-8 pl-8 pr-7 rounded-md bg-[var(--qn-bg-elevated)] border border-zinc-200 dark:border-zinc-800 text-[13px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[var(--qn-accent)] transition-colors"
          />
          {searchQuery && (
            <Tooltip content="Clear search" side="bottom">
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          )}
        </div>

        <Tooltip content="New note" shortcut="Ctrl+N" side="bottom">
          <button
            type="button"
            onClick={onCreateNote}
            aria-label="Create new note"
            className="h-8 w-8 rounded-md bg-[var(--qn-accent)] hover:bg-[var(--qn-accent-hover)] active:scale-95 text-white flex items-center justify-center shrink-0 transition-all shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qn-accent)]"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        </Tooltip>
      </div>

      {/* Subheader: Active View + Custom Sort & View Density Dropdowns */}
      <div className="px-3 py-1.5 flex items-center justify-between border-b border-zinc-200/50 dark:border-zinc-800/40 text-[11.5px] text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-medium text-zinc-700 dark:text-zinc-300 truncate">
            {viewTitle}
          </span>
          <span aria-hidden="true" className="text-zinc-400 dark:text-zinc-600">
            ·
          </span>
          <span className="font-mono tabular-nums shrink-0">{notes.length}</span>
        </div>

        {filter === 'trash' ? (
          notes.length > 0 && (
            <button
              type="button"
              onClick={onEmptyTrash}
              className="text-red-500 hover:text-red-400 font-medium transition-colors shrink-0"
            >
              Empty trash
            </button>
          )
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <CustomDropdown
              value={sortBy}
              options={SORT_OPTIONS}
              onChange={onSortChange}
              align="right"
              ariaLabel="Sort notes"
              menuWidthClass="w-[156px]"
              trigger={
                <Tooltip content="Sort order" side="bottom">
                  <span className="inline-flex items-center gap-1 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors">
                    <ArrowUpDown className="w-3 h-3" />
                    <span>{sortLabel}</span>
                  </span>
                </Tooltip>
              }
            />

            <CustomDropdown
              value={listDensity}
              options={DENSITY_OPTIONS}
              onChange={onListDensityChange}
              align="right"
              ariaLabel="List view density"
              menuWidthClass="w-[144px]"
              trigger={
                <Tooltip content={`View: ${listDensity}`} side="bottom">
                  <span className="p-1 rounded hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors inline-flex">
                    <DensityIcon className="w-3.5 h-3.5" />
                  </span>
                </Tooltip>
              }
            />
          </div>
        )}
      </div>

      {/* Scrollable Notes List */}
      <div
        role="listbox"
        aria-label="Notes"
        className={`flex-1 overflow-y-auto p-1.5 ${
          listDensity === 'compact' ? 'space-y-2' : 'space-y-3'
        }`}
      >
        {notes.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {searchQuery
                ? 'No matching notes found.'
                : filter === 'trash'
                ? 'Trash is empty.'
                : filter === 'pinned'
                ? 'No pinned notes yet.'
                : filter.startsWith('nb:')
                ? 'This notebook has no notes yet.'
                : 'No notes yet.'}
            </p>
            {filter !== 'trash' && !searchQuery && (
              <button
                type="button"
                onClick={onCreateNote}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--qn-accent)] hover:bg-[var(--qn-accent-hover)] text-white text-xs font-medium transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create note</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {pinnedNotes.length > 0 && (
              <div>
                <div className="px-2.5 pb-1 text-[11.5px] font-semibold tracking-wide text-[var(--qn-accent-text)]">
                  Pinned
                </div>
                <div className="space-y-0.5">{pinnedNotes.map(renderNoteRow)}</div>
              </div>
            )}

            {regularNotes.length > 0 && (
              <div>
                {pinnedNotes.length > 0 && (
                  <div className="px-2.5 pb-1 text-[11.5px] font-semibold tracking-wide text-zinc-400 dark:text-zinc-500">
                    Recent
                  </div>
                )}
                <div className="space-y-0.5">{regularNotes.map(renderNoteRow)}</div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
