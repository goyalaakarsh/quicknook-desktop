'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  Plus,
  X,
  Pin,
  PinOff,
  Trash2,
  Copy,
  Check,
  FileDown,
  Maximize2,
  Minimize2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  CheckSquare,
  Heading1,
  Heading2,
  Quote,
  Code,
  RemoveFormatting,
  RotateCcw,
  ArrowLeft,
  Search,
  ChevronUp,
  ChevronDown,
  BookOpen,
  Tag,
  Palette,
  ChevronDown as CaretDown,
} from 'lucide-react';
import {
  Note,
  Notebook,
  NoteColor,
  NOTE_COLORS,
  PersonalizationPrefs,
  countChecklistStats,
  countWords,
  createTodoRowHtml,
  escapeHtml,
  extractPlainText,
  getColorMeta,
  getDisplayTitle,
  htmlToMarkdown,
} from '@/lib/notes-types';
import Tooltip from './ui/Tooltip';
import CustomDropdown, { DropdownOption } from './ui/CustomDropdown';

interface NoteEditorProps {
  note: Note | null;
  notebooks: Notebook[];
  openTabs: Note[];
  zenMode: boolean;
  personalization: PersonalizationPrefs;
  onToggleZenMode: () => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onCreateNote: () => void;
  onCreateNotebookFromEditor: (name: string, assignToNoteId: string) => void;
  onUpdateNote: (
    id: string,
    patch: Partial<
      Pick<Note, 'title' | 'contentHtml' | 'plainText' | 'notebookId' | 'color' | 'label'>
    >
  ) => void;
  onTogglePin: (id: string) => void;
  onTrashNote: (id: string) => void;
  onRestoreNote: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onMobileBack?: () => void;
}

export default function NoteEditor({
  note,
  notebooks,
  openTabs,
  zenMode,
  personalization,
  onToggleZenMode,
  onSelectTab,
  onCloseTab,
  onCreateNote,
  onCreateNotebookFromEditor,
  onUpdateNote,
  onTogglePin,
  onTrashNote,
  onRestoreNote,
  onDeleteForever,
  onMobileBack,
}: NoteEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const findInputRef = useRef<HTMLInputElement>(null);
  const loadedNoteIdRef = useRef<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findMatchIdx, setFindMatchIdx] = useState(0);
  const [creatingNbInline, setCreatingNbInline] = useState(false);
  const [inlineNbName, setInlineNbName] = useState('');

  // Sync editor DOM only when switching notes
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;

    if (!note) {
      el.innerHTML = '';
      loadedNoteIdRef.current = null;
      return;
    }

    if (loadedNoteIdRef.current !== note.id) {
      el.innerHTML = note.contentHtml || '';
      loadedNoteIdRef.current = note.id;

      if (!note.title && !note.plainText) {
        if (personalization.autoFocusBody && el) {
          requestAnimationFrame(() => el.focus());
        } else if (!personalization.autoFocusBody && titleRef.current) {
          requestAnimationFrame(() => titleRef.current?.focus());
        }
      }
    }
  }, [note, personalization.autoFocusBody]);

  // Ctrl/Cmd + Shift + F => Find in note
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        if (!note) return;
        e.preventDefault();
        setFindOpen(true);
        requestAnimationFrame(() => {
          findInputRef.current?.focus();
          findInputRef.current?.select();
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [note]);

  const syncEditorToStore = useCallback(() => {
    if (!note || !editorRef.current || note.trashed) return;
    const html = editorRef.current.innerHTML;
    const normalizedHtml = html === '<br>' ? '' : html;
    const plainText = extractPlainText(normalizedHtml);
    onUpdateNote(note.id, {
      contentHtml: normalizedHtml,
      plainText,
    });
  }, [note, onUpdateNote]);

  const findMatchesCount = useMemo(() => {
    if (!findQuery.trim() || !note) return 0;
    const q = findQuery.toLowerCase();
    const text = (note.plainText || '').toLowerCase();
    let count = 0;
    let pos = 0;
    while ((pos = text.indexOf(q, pos)) !== -1) {
      count++;
      pos += q.length;
    }
    return count;
  }, [findQuery, note]);

  const jumpToMatch = useCallback(
    (targetIdx: number) => {
      const editor = editorRef.current;
      const q = findQuery.trim().toLowerCase();
      if (!editor || !q) return;

      const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
      const ranges: Range[] = [];
      let currentNode: Node | null;
      while ((currentNode = walker.nextNode())) {
        const val = (currentNode.textContent || '').toLowerCase();
        let pos = 0;
        while ((pos = val.indexOf(q, pos)) !== -1) {
          const r = document.createRange();
          r.setStart(currentNode, pos);
          r.setEnd(currentNode, pos + q.length);
          ranges.push(r);
          pos += q.length;
        }
      }

      if (ranges.length === 0) return;
      const normalized = ((targetIdx % ranges.length) + ranges.length) % ranges.length;
      setFindMatchIdx(normalized);

      const range = ranges[normalized];
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      const parentEl =
        range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as HTMLElement)
          : range.startContainer.parentElement;
      parentEl?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
    [findQuery]
  );

  const placeCaretAtStart = (target: Node) => {
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    range.setStart(target, 0);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  };

  const placeCaretAtEnd = (target: HTMLElement) => {
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    range.selectNodeContents(target);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  };

  const getClosestTodo = (node: Node | null): HTMLElement | null => {
    let curr: Node | null = node;
    while (curr && curr !== editorRef.current) {
      if (curr instanceof HTMLElement && curr.classList.contains('qn-todo')) {
        return curr;
      }
      curr = curr.parentNode;
    }
    return null;
  };

  const getCurrentBlockElement = (node: Node | null): HTMLElement | null => {
    let curr: Node | null = node;
    while (curr && curr.parentNode && curr.parentNode !== editorRef.current) {
      curr = curr.parentNode;
    }
    return curr instanceof HTMLElement ? curr : null;
  };

  const insertTodoElement = (text: string, checked = false): HTMLElement => {
    const wrapper = document.createElement('div');
    wrapper.className = 'qn-todo';
    wrapper.setAttribute('data-checked', checked ? 'true' : 'false');

    const box = document.createElement('span');
    box.className = 'qn-todo-box';
    box.setAttribute('contenteditable', 'false');
    box.setAttribute('role', 'checkbox');
    box.setAttribute('aria-checked', checked ? 'true' : 'false');
    box.setAttribute('tabindex', '-1');

    const textSpan = document.createElement('span');
    textSpan.className = 'qn-todo-text';
    if (text) {
      textSpan.textContent = text;
    } else {
      textSpan.innerHTML = '<br>';
    }

    wrapper.appendChild(box);
    wrapper.appendChild(textSpan);
    return wrapper;
  };

  const toggleChecklistAtCursor = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || !note || note.trashed) return;

    editor.focus();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) {
      const todo = insertTodoElement('');
      editor.appendChild(todo);
      const textSpan = todo.querySelector('.qn-todo-text') as HTMLElement;
      placeCaretAtStart(textSpan);
      syncEditorToStore();
      return;
    }

    const anchor = sel.anchorNode;
    const existingTodo = getClosestTodo(anchor);

    if (existingTodo) {
      const textEl = existingTodo.querySelector('.qn-todo-text');
      const div = document.createElement('div');
      const content = textEl?.textContent || '';
      if (content) {
        div.textContent = content;
      } else {
        div.innerHTML = '<br>';
      }
      existingTodo.replaceWith(div);
      placeCaretAtEnd(div);
      syncEditorToStore();
      return;
    }

    if (anchor === editor || editor.innerHTML === '' || editor.innerHTML === '<br>') {
      const todo = insertTodoElement('');
      editor.innerHTML = '';
      editor.appendChild(todo);
      const textSpan = todo.querySelector('.qn-todo-text') as HTMLElement;
      placeCaretAtStart(textSpan);
      syncEditorToStore();
      return;
    }

    const block = getCurrentBlockElement(anchor);
    if (block) {
      const text = block.textContent || '';
      const todo = insertTodoElement(text);
      block.replaceWith(todo);
      const textSpan = todo.querySelector('.qn-todo-text') as HTMLElement;
      placeCaretAtEnd(textSpan);
    } else if (anchor && anchor.nodeType === Node.TEXT_NODE && anchor.parentNode === editor) {
      const text = anchor.textContent || '';
      const todo = insertTodoElement(text);
      editor.replaceChild(todo, anchor);
      const textSpan = todo.querySelector('.qn-todo-text') as HTMLElement;
      placeCaretAtEnd(textSpan);
    }
    syncEditorToStore();
  }, [note, syncEditorToStore]);

  const execFormat = (command: string, value?: string) => {
    if (!editorRef.current || !note || note.trashed) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    syncEditorToStore();
  };

  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!note || note.trashed) return;
    const target = e.target as HTMLElement;
    const box = target.closest('.qn-todo-box');
    if (box) {
      e.preventDefault();
      const row = box.closest('.qn-todo');
      if (row) {
        const nextChecked = row.getAttribute('data-checked') !== 'true';
        row.setAttribute('data-checked', nextChecked ? 'true' : 'false');
        box.setAttribute('aria-checked', nextChecked ? 'true' : 'false');
        syncEditorToStore();
      }
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!note || note.trashed) return;

    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      toggleChecklistAtCursor();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const sel = window.getSelection();
      const anchor = sel?.anchorNode;
      let inList = false;
      let curr: Node | null = anchor ?? null;
      while (curr && curr !== editorRef.current) {
        if (curr instanceof HTMLElement && curr.tagName === 'LI') {
          inList = true;
          break;
        }
        curr = curr.parentNode;
      }
      if (inList) {
        document.execCommand(e.shiftKey ? 'outdent' : 'indent', false);
      } else if (!e.shiftKey) {
        document.execCommand('insertText', false, '  ');
      }
      syncEditorToStore();
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const todo = getClosestTodo(sel.anchorNode);

    if (todo && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const textEl = todo.querySelector('.qn-todo-text') as HTMLElement | null;
      const currentText = (textEl?.textContent || '').replace(/\u200B/g, '');

      if (!currentText.trim()) {
        const normalDiv = document.createElement('div');
        normalDiv.innerHTML = '<br>';
        todo.replaceWith(normalDiv);
        placeCaretAtStart(normalDiv);
        syncEditorToStore();
        return;
      }

      const range = sel.getRangeAt(0);
      let afterText = '';
      if (textEl) {
        const afterRange = document.createRange();
        afterRange.setStart(range.endContainer, range.endOffset);
        afterRange.setEnd(textEl, textEl.childNodes.length);
        const extracted = afterRange.extractContents();
        afterText = extracted.textContent || '';
        if (!(textEl.textContent || '').length) {
          textEl.innerHTML = '<br>';
        }
      }

      const nextTodo = insertTodoElement(afterText, false);
      todo.after(nextTodo);
      const nextTextSpan = nextTodo.querySelector('.qn-todo-text') as HTMLElement;
      placeCaretAtStart(nextTextSpan);
      syncEditorToStore();
      return;
    }

    if (todo && e.key === 'Backspace') {
      const textEl = todo.querySelector('.qn-todo-text') as HTMLElement | null;
      const range = sel.getRangeAt(0);
      if (range.collapsed && textEl) {
        const preRange = document.createRange();
        preRange.setStart(textEl, 0);
        preRange.setEnd(range.startContainer, range.startOffset);
        if (preRange.toString().length === 0) {
          e.preventDefault();
          const div = document.createElement('div');
          const txt = textEl.textContent || '';
          if (txt) {
            div.textContent = txt;
          } else {
            div.innerHTML = '<br>';
          }
          todo.replaceWith(div);
          placeCaretAtStart(div);
          syncEditorToStore();
        }
      }
    }
  };

  const handleEditorInput = () => {
    const editor = editorRef.current;
    if (!editor || !note || note.trashed) return;

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !getClosestTodo(sel.anchorNode)) {
      const anchor = sel.anchorNode;
      if (anchor && anchor.nodeType === Node.TEXT_NODE) {
        const raw = anchor.textContent || '';
        const normalized = raw.replace(/\u00A0/g, ' ');
        const parentBlock = getCurrentBlockElement(anchor);

        const replaceBlockWith = (el: HTMLElement, focusInside = true) => {
          if (parentBlock && parentBlock !== editor) {
            parentBlock.replaceWith(el);
          } else {
            editor.replaceChild(el, anchor);
          }
          if (focusInside) {
            placeCaretAtStart(el);
          }
        };

        if (normalized === '[] ' || normalized === '[ ] ' || normalized === '- [ ] ') {
          const todo = insertTodoElement('');
          replaceBlockWith(todo, false);
          const span = todo.querySelector('.qn-todo-text') as HTMLElement;
          placeCaretAtStart(span);
        } else if (normalized === '[x] ' || normalized === '- [x] ') {
          const todo = insertTodoElement('', true);
          replaceBlockWith(todo, false);
          const span = todo.querySelector('.qn-todo-text') as HTMLElement;
          placeCaretAtStart(span);
        } else if (normalized === '# ') {
          const h1 = document.createElement('h1');
          h1.innerHTML = '<br>';
          replaceBlockWith(h1);
        } else if (normalized === '## ') {
          const h2 = document.createElement('h2');
          h2.innerHTML = '<br>';
          replaceBlockWith(h2);
        } else if (normalized === '### ') {
          const h3 = document.createElement('h3');
          h3.innerHTML = '<br>';
          replaceBlockWith(h3);
        } else if (normalized === '> ') {
          const quote = document.createElement('blockquote');
          quote.innerHTML = '<br>';
          replaceBlockWith(quote);
        } else if (normalized === '- ' || normalized === '* ') {
          anchor.textContent = '';
          document.execCommand('insertUnorderedList', false);
        } else if (normalized === '1. ') {
          anchor.textContent = '';
          document.execCommand('insertOrderedList', false);
        } else if (normalized === '--- ') {
          const hr = document.createElement('hr');
          const nextLine = document.createElement('div');
          nextLine.innerHTML = '<br>';
          if (parentBlock && parentBlock !== editor) {
            parentBlock.replaceWith(hr);
            hr.after(nextLine);
          } else {
            editor.replaceChild(hr, anchor);
            hr.after(nextLine);
          }
          placeCaretAtStart(nextLine);
        }
      }
    }

    syncEditorToStore();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (!note || note.trashed) return;
    e.preventDefault();
    const plain = e.clipboardData.getData('text/plain');
    if (!plain) return;

    const lines = plain.replace(/\r\n/g, '\n').split('\n');
    const hasChecklistSyntax = lines.some((l) => /^\s*(-\s*)?\[[x ]\]\s+/i.test(l));

    if (hasChecklistSyntax && editorRef.current) {
      const htmlChunk = lines
        .map((line) => {
          const match = line.match(/^\s*(?:-\s*)?\[([x ])\]\s+(.*)$/i);
          if (match) {
            return createTodoRowHtml(match[2], match[1].toLowerCase() === 'x');
          }
          return `<div>${line ? escapeHtml(line) : '<br>'}</div>`;
        })
        .join('');
      document.execCommand('insertHTML', false, htmlChunk);
    } else {
      document.execCommand('insertText', false, plain);
    }
    syncEditorToStore();
  };

  const handleCopyMarkdown = async () => {
    if (!note) return;
    const mdBody = htmlToMarkdown(note.contentHtml);
    const full = note.title.trim() ? `# ${note.title.trim()}\n\n${mdBody}` : mdBody;
    try {
      await navigator.clipboard.writeText(full.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleDownloadMarkdown = () => {
    if (!note) return;
    const mdBody = htmlToMarkdown(note.contentHtml);
    const full = note.title.trim() ? `# ${note.title.trim()}\n\n${mdBody}` : mdBody;
    const safeName = (note.title.trim() || 'quick-note')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([full.trim() + '\n'], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName || 'quick-note'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearChecked = () => {
    if (!editorRef.current || !note || note.trashed) return;
    const checkedItems = editorRef.current.querySelectorAll('.qn-todo[data-checked="true"]');
    checkedItems.forEach((item) => item.remove());
    syncEditorToStore();
  };

  const notebookDropdownOptions: DropdownOption<string>[] = useMemo(
    () => [
      { value: '', label: 'No notebook' },
      ...notebooks.map((nb) => ({
        value: nb.id,
        label: nb.name,
        icon: <BookOpen className="w-3.5 h-3.5 text-zinc-400" />,
      })),
    ],
    [notebooks]
  );

  const colorDropdownOptions: DropdownOption<NoteColor>[] = useMemo(
    () =>
      NOTE_COLORS.map((c) => ({
        value: c.id,
        label: c.name,
        swatchClass: c.swatch,
      })),
    []
  );

  if (!note) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center bg-[var(--qn-bg-editor)] p-6 text-center select-none">
        {onMobileBack && (
          <button
            type="button"
            onClick={onMobileBack}
            className="md:hidden mb-6 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to notes</span>
          </button>
        )}
        <div className="max-w-sm space-y-3">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
            Ready for a quick thought
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Select a note from the list or start a fresh note in one click. Everything saves locally in your browser.
          </p>
          <div className="pt-2 flex items-center justify-center">
            <button
              type="button"
              onClick={onCreateNote}
              className="px-4 py-2 rounded-lg bg-[var(--qn-accent)] hover:bg-[var(--qn-accent-hover)] text-white text-sm font-medium transition-colors"
            >
              New note
            </button>
          </div>
        </div>
      </main>
    );
  }

  const wordCount = countWords(note.plainText);
  const charCount = note.plainText.length;
  const checklistStats = countChecklistStats(note.contentHtml);
  const colorMeta = getColorMeta(note.color);
  const assignedNotebookName =
    notebooks.find((nb) => nb.id === note.notebookId)?.name || 'No notebook';

  const editorMeasureClass =
    personalization.editorWidth === 'full'
      ? 'max-w-none'
      : personalization.editorWidth === 'wide'
      ? 'max-w-5xl'
      : 'max-w-3xl';

  const editorFontFamily =
    personalization.editorFont === 'serif'
      ? 'var(--font-serif)'
      : personalization.editorFont === 'mono'
      ? 'var(--font-mono)'
      : 'var(--font-sans)';

  const editorLineHeightVal =
    personalization.editorLineHeight === 'tight'
      ? 1.5
      : personalization.editorLineHeight === 'airy'
      ? 1.9
      : 1.7;

  return (
    <main
      className={`flex-1 flex flex-col min-w-0 h-full bg-[var(--qn-bg-editor)] ${colorMeta.surfaceTint}`}
    >
      {/* Top Tab Bar + Primary Note Actions */}
      <header className="h-12 px-2.5 flex items-center justify-between gap-2 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-[var(--qn-bg-rail)] shrink-0">
        <div className="flex items-center gap-1 min-w-0 flex-1">
          {onMobileBack && (
            <Tooltip content="Back to notes" side="bottom">
              <button
                type="button"
                onClick={onMobileBack}
                aria-label="Back to notes list"
                className="md:hidden p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            </Tooltip>
          )}

          {personalization.showTabs ? (
            <>
              <div className="flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar">
                {openTabs.map((tab) => {
                  const isActive = tab.id === note.id;
                  return (
                    <div
                      key={tab.id}
                      ref={(el) => {
                        if (isActive && el) {
                          el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                        }
                      }}
                      onClick={() => onSelectTab(tab.id)}
                      className={`group flex items-center gap-1.5 h-8 px-2.5 rounded-md text-[13px] cursor-pointer max-w-[140px] shrink-0 transition-colors select-none ${
                        isActive
                          ? 'bg-[var(--qn-bg-elevated)] text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-[var(--qn-bg-hover)]'
                      }`}
                    >
                      <span className="truncate">{getDisplayTitle(tab)}</span>
                      <Tooltip content="Close tab" side="bottom">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCloseTab(tab.id);
                          }}
                          aria-label={`Close ${getDisplayTitle(tab)}`}
                          className="p-0.5 rounded opacity-60 hover:opacity-100 hover:bg-zinc-200 dark:hover:bg-zinc-700/70 transition-opacity shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Tooltip>
                    </div>
                  );
                })}
              </div>

              <Tooltip content="New note tab" shortcut="Ctrl+N" side="bottom">
                <button
                  type="button"
                  onClick={onCreateNote}
                  aria-label="Open new note tab"
                  className="h-7 w-7 rounded-md flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </Tooltip>
            </>
          ) : (
            <div className="px-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              {getDisplayTitle(note)}
            </div>
          )}
        </div>

        {/* Right Quick Action Strip */}
        <div className="flex items-center gap-1 shrink-0">
          {!note.trashed && (
            <>
              <Tooltip content={note.pinned ? 'Unpin note' : 'Pin note'} side="bottom">
                <button
                  type="button"
                  onClick={() => onTogglePin(note.id)}
                  aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                  className={`h-8 px-2 rounded-md flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    note.pinned
                      ? 'text-[var(--qn-accent-text)] bg-[var(--qn-accent-soft)]'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-[var(--qn-bg-hover)]'
                  }`}
                >
                  {note.pinned ? (
                    <PinOff className="w-3.5 h-3.5" />
                  ) : (
                    <Pin className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{note.pinned ? 'Pinned' : 'Pin'}</span>
                </button>
              </Tooltip>

              <Tooltip content="Find in note" shortcut="Ctrl+Shift+F" side="bottom">
                <button
                  type="button"
                  onClick={() => {
                    setFindOpen((v) => !v);
                    requestAnimationFrame(() => findInputRef.current?.focus());
                  }}
                  aria-label="Find in note"
                  className={`h-8 w-8 rounded-md flex items-center justify-center transition-colors ${
                    findOpen
                      ? 'text-[var(--qn-accent-text)] bg-[var(--qn-accent-soft)]'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-[var(--qn-bg-hover)]'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </Tooltip>

              <Tooltip content="Copy as Markdown" side="bottom">
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="h-8 px-2.5 rounded-md flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-[var(--qn-bg-hover)] transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[var(--qn-accent-hover)]" />
                      <span className="text-[var(--qn-accent-text)]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Copy MD</span>
                    </>
                  )}
                </button>
              </Tooltip>

              <Tooltip content="Download as .md file" side="bottom">
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  aria-label="Download as Markdown"
                  className="h-8 w-8 rounded-md flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-[var(--qn-bg-hover)] transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
            </>
          )}

          <Tooltip
            content={zenMode ? 'Exit focus mode' : 'Focus mode'}
            shortcut={zenMode ? 'Esc' : undefined}
            side="bottom"
          >
            <button
              type="button"
              onClick={onToggleZenMode}
              aria-label={zenMode ? 'Exit focus mode' : 'Focus mode'}
              className="hidden md:flex h-8 w-8 rounded-md items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-[var(--qn-bg-hover)] transition-colors"
            >
              {zenMode ? (
                <Minimize2 className="w-3.5 h-3.5 text-[var(--qn-accent-hover)]" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </Tooltip>

          {note.trashed ? (
            <>
              <button
                type="button"
                onClick={() => onRestoreNote(note.id)}
                className="h-8 px-2.5 rounded-md flex items-center gap-1.5 text-xs font-medium text-[var(--qn-accent-text)] hover:bg-[var(--qn-accent-soft)] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteForever(note.id)}
                className="h-8 px-2.5 rounded-md flex items-center gap-1.5 text-xs font-medium text-red-500 hover:bg-red-500/10 transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete forever</span>
              </button>
            </>
          ) : (
            <Tooltip content="Move to trash" side="bottom">
              <button
                type="button"
                onClick={() => onTrashNote(note.id)}
                aria-label="Move to trash"
                className="h-8 w-8 rounded-md flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          )}
        </div>
      </header>

      {/* Trash notice banner */}
      {note.trashed && (
        <div className="px-4 py-2 bg-red-500/10 border-b border-red-500/20 flex items-center justify-between text-xs text-red-600 dark:text-red-400">
          <span>This note is in Trash and is read-only. Restore it to keep editing.</span>
        </div>
      )}

      {/* Sleek Formatting Toolbar */}
      {!note.trashed && personalization.showToolbar && (
        <div
          role="toolbar"
          aria-label="Formatting tools"
          className="px-3 py-1.5 flex items-center gap-0.5 overflow-x-auto no-scrollbar border-b border-zinc-200/70 dark:border-zinc-800/60 bg-[var(--qn-bg-editor)] shrink-0"
        >
          <Tooltip content="Toggle checklist" shortcut="Ctrl+Shift+L" side="bottom">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                toggleChecklistAtCursor();
              }}
              className="h-7 px-2 rounded flex items-center gap-1.5 text-xs font-medium text-[var(--qn-accent-text)] hover:bg-[var(--qn-accent-soft)] transition-colors whitespace-nowrap shrink-0"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Checklist</span>
            </button>
          </Tooltip>

          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-1.5 shrink-0" />

          <ToolbarBtn
            icon={Bold}
            label="Bold"
            shortcut="Ctrl+B"
            onClick={() => execFormat('bold')}
          />
          <ToolbarBtn
            icon={Italic}
            label="Italic"
            shortcut="Ctrl+I"
            onClick={() => execFormat('italic')}
          />
          <ToolbarBtn
            icon={Underline}
            label="Underline"
            shortcut="Ctrl+U"
            onClick={() => execFormat('underline')}
          />
          <ToolbarBtn
            icon={Strikethrough}
            label="Strikethrough"
            onClick={() => execFormat('strikeThrough')}
          />

          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-1.5 shrink-0" />

          <ToolbarBtn
            icon={Heading1}
            label="Heading 1"
            onClick={() => execFormat('formatBlock', 'H1')}
          />
          <ToolbarBtn
            icon={Heading2}
            label="Heading 2"
            onClick={() => execFormat('formatBlock', 'H2')}
          />
          <ToolbarBtn
            icon={List}
            label="Bullet list"
            onClick={() => execFormat('insertUnorderedList')}
          />
          <ToolbarBtn
            icon={ListOrdered}
            label="Numbered list"
            onClick={() => execFormat('insertOrderedList')}
          />
          <ToolbarBtn
            icon={Quote}
            label="Quote"
            onClick={() => execFormat('formatBlock', 'BLOCKQUOTE')}
          />
          <ToolbarBtn
            icon={Code}
            label="Code block"
            onClick={() => execFormat('formatBlock', 'PRE')}
          />

          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-1.5 shrink-0" />

          <ToolbarBtn
            icon={RemoveFormatting}
            label="Clear formatting"
            onClick={() => {
              execFormat('removeFormat');
              execFormat('formatBlock', 'DIV');
            }}
          />
        </div>
      )}

      {/* Optional In-Note Find Bar */}
      {findOpen && !note.trashed && (
        <div className="px-4 py-1.5 border-b border-zinc-200/70 dark:border-zinc-800/70 bg-[var(--qn-bg-rail)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <input
              ref={findInputRef}
              type="text"
              value={findQuery}
              onChange={(e) => {
                setFindQuery(e.target.value);
                setFindMatchIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  jumpToMatch(e.shiftKey ? findMatchIdx - 1 : findMatchIdx + 1);
                } else if (e.key === 'Escape') {
                  setFindOpen(false);
                }
              }}
              placeholder="Find in note..."
              aria-label="Find text in current note"
              className="flex-1 bg-transparent text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
            />
            {findQuery && (
              <span className="text-[11px] font-mono tabular-nums text-zinc-400 shrink-0">
                {findMatchesCount > 0
                  ? `${(findMatchIdx % findMatchesCount) + 1}/${findMatchesCount}`
                  : '0 matches'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <Tooltip content="Previous match" side="bottom">
              <button
                type="button"
                onClick={() => jumpToMatch(findMatchIdx - 1)}
                disabled={findMatchesCount === 0}
                aria-label="Previous match"
                className="p-1 rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-40"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
            <Tooltip content="Next match" side="bottom">
              <button
                type="button"
                onClick={() => jumpToMatch(findMatchIdx + 1)}
                disabled={findMatchesCount === 0}
                aria-label="Next match"
                className="p-1 rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-40"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
            <Tooltip content="Close find bar" shortcut="Esc" side="bottom">
              <button
                type="button"
                onClick={() => setFindOpen(false)}
                aria-label="Close find bar"
                className="p-1 rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          </div>
        </div>
      )}

      {/* Scrollable Writing Surface */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-10 md:px-14 py-6 sm:py-8">
        <div className={`${editorMeasureClass} mx-auto`}>
          <input
            ref={titleRef}
            type="text"
            value={note.title}
            disabled={note.trashed}
            onChange={(e) => onUpdateNote(note.id, { title: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                editorRef.current?.focus();
              }
            }}
            placeholder="Note title..."
            aria-label="Note title"
            style={{ fontFamily: editorFontFamily }}
            className="w-full bg-transparent text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-300 dark:placeholder:text-zinc-600 focus:outline-none mb-2 disabled:opacity-75"
          />

          {/* Quiet Custom Dropdown Metadata Row: Notebook · Color · Label */}
          {!note.trashed && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-5 text-xs text-zinc-400 dark:text-zinc-500 select-none">
              {creatingNbInline ? (
                <input
                  type="text"
                  autoFocus
                  value={inlineNbName}
                  onChange={(e) => setInlineNbName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (inlineNbName.trim()) {
                        onCreateNotebookFromEditor(inlineNbName.trim(), note.id);
                      }
                      setInlineNbName('');
                      setCreatingNbInline(false);
                    } else if (e.key === 'Escape') {
                      setInlineNbName('');
                      setCreatingNbInline(false);
                    }
                  }}
                  onBlur={() => {
                    if (inlineNbName.trim()) {
                      onCreateNotebookFromEditor(inlineNbName.trim(), note.id);
                    }
                    setInlineNbName('');
                    setCreatingNbInline(false);
                  }}
                  placeholder="Notebook name..."
                  className="h-6 px-2 rounded bg-[var(--qn-bg-elevated)] border border-[var(--qn-accent)] text-xs text-zinc-800 dark:text-zinc-100 focus:outline-none w-36"
                />
              ) : (
                <CustomDropdown
                  value={note.notebookId || ''}
                  options={notebookDropdownOptions}
                  onChange={(val) =>
                    onUpdateNote(note.id, { notebookId: val || null })
                  }
                  ariaLabel="Assign notebook"
                  menuWidthClass="w-[200px]"
                  footerAction={{
                    label: 'New notebook',
                    icon: <Plus className="w-3.5 h-3.5" />,
                    onClick: () => setCreatingNbInline(true),
                  }}
                  trigger={
                    <span className="inline-flex items-center gap-1.5 py-0.5 px-1 -ml-1 rounded hover:bg-[var(--qn-bg-hover)] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>{assignedNotebookName}</span>
                      <CaretDown className="w-3 h-3 opacity-60" />
                    </span>
                  }
                />
              )}

              <span aria-hidden="true">·</span>

              <CustomDropdown
                value={note.color}
                options={colorDropdownOptions}
                onChange={(val) => onUpdateNote(note.id, { color: val })}
                ariaLabel="Set note color"
                menuWidthClass="w-[156px]"
                trigger={
                  <span className="inline-flex items-center gap-1.5 py-0.5 px-1 rounded hover:bg-[var(--qn-bg-hover)] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors">
                    {note.color === 'none' ? (
                      <Palette className="w-3.5 h-3.5" />
                    ) : (
                      <span className={`w-2.5 h-2.5 rounded-xs ${colorMeta.swatch}`} />
                    )}
                    <span>{note.color === 'none' ? 'Color' : colorMeta.name}</span>
                    <CaretDown className="w-3 h-3 opacity-60" />
                  </span>
                }
              />

              <span aria-hidden="true">·</span>

              <div className="inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 shrink-0" />
                <input
                  type="text"
                  value={note.label}
                  onChange={(e) => onUpdateNote(note.id, { label: e.target.value })}
                  placeholder="Add label..."
                  aria-label="Note label"
                  maxLength={24}
                  className="w-24 bg-transparent text-xs text-zinc-600 dark:text-zinc-300 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:w-32 transition-[width]"
                />
              </div>
            </div>
          )}

          <div
            ref={editorRef}
            contentEditable={!note.trashed}
            suppressContentEditableWarning
            onClick={handleEditorClick}
            onKeyDown={handleEditorKeyDown}
            onInput={handleEditorInput}
            onPaste={handlePaste}
            data-placeholder="Start typing..."
            aria-label="Note editor"
            style={{
              fontFamily: editorFontFamily,
              fontSize: `${personalization.editorFontSize}px`,
              lineHeight: editorLineHeightVal,
            }}
            className="qn-editor min-h-[55vh] text-zinc-800 dark:text-zinc-200"
          />
        </div>
      </div>

      {/* Quiet Bottom Metadata Bar */}
      {personalization.showBottomBar && (
        <footer className="h-8 px-4 border-t border-zinc-200/70 dark:border-zinc-800/70 bg-[var(--qn-bg-rail)] flex items-center justify-between text-[11.5px] text-zinc-500 dark:text-zinc-400 shrink-0 select-none">
          <div className="flex items-center gap-2 font-mono tabular-nums truncate">
            <span>Saved locally</span>
            <span aria-hidden="true">·</span>
            <span>
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{charCount} chars</span>
            {checklistStats.total > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--qn-accent-text)]">
                  {checklistStats.checked}/{checklistStats.total} checked
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!note.trashed && checklistStats.checked > 0 && (
              <button
                type="button"
                onClick={handleClearChecked}
                className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
              >
                Clear checked
              </button>
            )}
            <span className="hidden sm:inline text-zinc-400 dark:text-zinc-500 font-mono">
              Ctrl+K jump · Ctrl+N new
            </span>
          </div>
        </footer>
      )}
    </main>
  );
}

function ToolbarBtn({
  icon: Icon,
  label,
  shortcut,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  shortcut?: string;
  onClick: () => void;
}) {
  return (
    <Tooltip content={label} shortcut={shortcut} side="bottom">
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onClick();
        }}
        aria-label={label}
        className="h-7 w-7 rounded flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-[var(--qn-bg-hover)] transition-colors shrink-0"
      >
        <Icon className="w-3.5 h-3.5" />
      </button>
    </Tooltip>
  );
}
