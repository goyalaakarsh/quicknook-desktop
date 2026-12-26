export type NoteFilter = 'all' | 'pinned' | 'trash' | `nb:${string}`;
export type SortOrder = 'updated' | 'created' | 'title';
export type ThemeMode = 'dark' | 'light';
export type NoteColor = 'none' | 'emerald' | 'amber' | 'sky' | 'rose' | 'violet';

export type ListDensity = 'compact' | 'cozy' | 'roomy';
export type AccentColor = 'emerald' | 'blue' | 'violet' | 'amber' | 'rose' | 'teal';
export type DarkSurface = 'obsidian' | 'graphite' | 'charcoal';
export type LightSurface = 'white' | 'paper';
export type EditorFont = 'sans' | 'serif' | 'mono';
export type EditorWidth = 'focused' | 'wide' | 'full';
export type EditorLineHeight = 'tight' | 'balanced' | 'airy';

export interface PersonalizationPrefs {
  accent: AccentColor;
  darkSurface: DarkSurface;
  lightSurface: LightSurface;
  listDensity: ListDensity;
  showSnippets: boolean;
  showMetadata: boolean;
  editorFont: EditorFont;
  editorFontSize: 14 | 15 | 16 | 18;
  editorLineHeight: EditorLineHeight;
  editorWidth: EditorWidth;
  showToolbar: boolean;
  showBottomBar: boolean;
  showTabs: boolean;
  autoFocusBody: boolean;
}

export const DEFAULT_PERSONALIZATION: PersonalizationPrefs = {
  accent: 'emerald',
  darkSurface: 'obsidian',
  lightSurface: 'white',
  listDensity: 'cozy',
  showSnippets: true,
  showMetadata: true,
  editorFont: 'sans',
  editorFontSize: 15,
  editorLineHeight: 'balanced',
  editorWidth: 'focused',
  showToolbar: true,
  showBottomBar: true,
  showTabs: true,
  autoFocusBody: true,
};

export const ACCENT_PALETTES: { id: AccentColor; name: string; swatch: string }[] = [
  { id: 'emerald', name: 'Emerald', swatch: 'bg-emerald-500' },
  { id: 'teal', name: 'Teal', swatch: 'bg-teal-500' },
  { id: 'blue', name: 'Cobalt', swatch: 'bg-blue-500' },
  { id: 'violet', name: 'Violet', swatch: 'bg-violet-500' },
  { id: 'amber', name: 'Amber', swatch: 'bg-amber-500' },
  { id: 'rose', name: 'Rose', swatch: 'bg-rose-500' },
];

export interface Notebook {
  id: string;
  name: string;
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  contentHtml: string;
  plainText: string;
  pinned: boolean;
  trashed: boolean;
  trashedAt: number | null;
  notebookId: string | null;
  color: NoteColor;
  label: string;
  createdAt: number;
  updatedAt: number;
}

export interface ChecklistStats {
  total: number;
  checked: number;
}

export const NOTE_COLORS: {
  id: NoteColor;
  name: string;
  swatch: string;
  surfaceTint: string;
  rowTint: string;
  selectedRowTint: string;
  textAccent: string;
}[] = [
  {
    id: 'none',
    name: 'Default',
    swatch: 'bg-zinc-400 dark:bg-zinc-600',
    surfaceTint: '',
    rowTint: '',
    selectedRowTint: '',
    textAccent: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    swatch: 'bg-emerald-500',
    surfaceTint: 'bg-emerald-500/[0.035] dark:bg-emerald-500/[0.04]',
    rowTint: 'bg-emerald-500/[0.05] hover:bg-emerald-500/[0.09]',
    selectedRowTint: 'bg-emerald-500/[0.12] dark:bg-emerald-500/[0.14]',
    textAccent: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'amber',
    name: 'Amber',
    swatch: 'bg-amber-500',
    surfaceTint: 'bg-amber-500/[0.035] dark:bg-amber-500/[0.04]',
    rowTint: 'bg-amber-500/[0.05] hover:bg-amber-500/[0.09]',
    selectedRowTint: 'bg-amber-500/[0.12] dark:bg-amber-500/[0.14]',
    textAccent: 'text-amber-700 dark:text-amber-400',
  },
  {
    id: 'sky',
    name: 'Sky',
    swatch: 'bg-sky-500',
    surfaceTint: 'bg-sky-500/[0.035] dark:bg-sky-500/[0.04]',
    rowTint: 'bg-sky-500/[0.05] hover:bg-sky-500/[0.09]',
    selectedRowTint: 'bg-sky-500/[0.12] dark:bg-sky-500/[0.14]',
    textAccent: 'text-sky-700 dark:text-sky-400',
  },
  {
    id: 'rose',
    name: 'Rose',
    swatch: 'bg-rose-500',
    surfaceTint: 'bg-rose-500/[0.035] dark:bg-rose-500/[0.04]',
    rowTint: 'bg-rose-500/[0.05] hover:bg-rose-500/[0.09]',
    selectedRowTint: 'bg-rose-500/[0.12] dark:bg-rose-500/[0.14]',
    textAccent: 'text-rose-700 dark:text-rose-400',
  },
  {
    id: 'violet',
    name: 'Violet',
    swatch: 'bg-violet-500',
    surfaceTint: 'bg-violet-500/[0.035] dark:bg-violet-500/[0.04]',
    rowTint: 'bg-violet-500/[0.05] hover:bg-violet-500/[0.09]',
    selectedRowTint: 'bg-violet-500/[0.12] dark:bg-violet-500/[0.14]',
    textAccent: 'text-violet-700 dark:text-violet-400',
  },
];

export function getColorMeta(color: NoteColor | undefined) {
  return NOTE_COLORS.find((c) => c.id === color) || NOTE_COLORS[0];
}

export function createNoteId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `qn_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function createTodoRowHtml(text: string, checked = false): string {
  const escaped = escapeHtml(text);
  return `<div class="qn-todo" data-checked="${checked ? 'true' : 'false'}"><span class="qn-todo-box" contenteditable="false" role="checkbox" aria-checked="${checked ? 'true' : 'false'}" tabindex="-1"></span><span class="qn-todo-text">${escaped || '<br>'}</span></div>`;
}

export function sanitizeHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

export function extractPlainText(html: string): string {
  if (!html) return '';
  if (typeof document !== 'undefined') {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const todos = tmp.querySelectorAll('.qn-todo');
    todos.forEach((todo) => {
      const isChecked = todo.getAttribute('data-checked') === 'true';
      const textEl = todo.querySelector('.qn-todo-text');
      const txt = textEl ? textEl.textContent || '' : '';
      todo.textContent = `${isChecked ? '[x]' : '[ ]'} ${txt}\n`;
    });
    return (tmp.innerText || tmp.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  }
  return html
    .replace(
      /<div[^>]*class="qn-todo"[^>]*data-checked="(true|false)"[^>]*>[\s\S]*?<span[^>]*class="qn-todo-text"[^>]*>([\s\S]*?)<\/span><\/div>/gi,
      (_, checked, text) => `${checked === 'true' ? '[x]' : '[ ]'} ${text.replace(/<[^>]+>/g, '')}\n`
    )
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(div|p|li|h1|h2|h3|blockquote|pre)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

export function countChecklistStats(html: string): ChecklistStats {
  if (!html) return { total: 0, checked: 0 };
  const matches = html.match(/data-checked="(true|false)"/g);
  if (!matches) return { total: 0, checked: 0 };
  let checked = 0;
  for (const m of matches) {
    if (m.includes('"true"')) checked++;
  }
  return { total: matches.length, checked };
}

export function htmlToMarkdown(html: string): string {
  if (!html) return '';
  if (typeof document === 'undefined') return extractPlainText(html);

  const root = document.createElement('div');
  root.innerHTML = html;
  const lines: string[] = [];

  const walkInline = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || '';
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'br') return '\n';
    const inner = Array.from(el.childNodes).map(walkInline).join('');
    if (tag === 'b' || tag === 'strong') return `**${inner}**`;
    if (tag === 'i' || tag === 'em') return `*${inner}*`;
    if (tag === 's' || tag === 'strike' || tag === 'del') return `~~${inner}~~`;
    if (tag === 'code') return `\`${inner}\``;
    return inner;
  };

  Array.from(root.childNodes).forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const txt = (child.textContent || '').trim();
      if (txt) lines.push(txt);
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;
    const el = child as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (el.classList.contains('qn-todo')) {
      const isChecked = el.getAttribute('data-checked') === 'true';
      const textNode = el.querySelector('.qn-todo-text');
      const content = textNode ? walkInline(textNode).replace(/\n+$/, '') : '';
      lines.push(`- [${isChecked ? 'x' : ' '}] ${content}`);
      return;
    }

    if (tag === 'h1') {
      lines.push(`# ${walkInline(el).trim()}`);
    } else if (tag === 'h2') {
      lines.push(`## ${walkInline(el).trim()}`);
    } else if (tag === 'h3') {
      lines.push(`### ${walkInline(el).trim()}`);
    } else if (tag === 'blockquote') {
      lines.push(`> ${walkInline(el).trim()}`);
    } else if (tag === 'pre') {
      lines.push(`\`\`\`\n${el.textContent || ''}\n\`\`\``);
    } else if (tag === 'hr') {
      lines.push('---');
    } else if (tag === 'ul') {
      Array.from(el.children).forEach((li) => {
        lines.push(`- ${walkInline(li).trim()}`);
      });
    } else if (tag === 'ol') {
      Array.from(el.children).forEach((li, idx) => {
        lines.push(`${idx + 1}. ${walkInline(li).trim()}`);
      });
    } else {
      const text = walkInline(el).replace(/\n+$/, '');
      lines.push(text);
    }
  });

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function markdownToHtml(md: string): string {
  if (!md) return '';
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let listItems: string[] = [];

  const flushList = () => {
    if (!listType || listItems.length === 0) return;
    out.push(`<${listType}>${listItems.join('')}</${listType}>`);
    listType = null;
    listItems = [];
  };

  const formatInline = (text: string): string => {
    let html = escapeHtml(text);
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    html = html.replace(/__([^_]+)__/g, '<b>$1</b>');
    html = html.replace(/\*([^*]+)\*/g, '<i>$1</i>');
    html = html.replace(/~~([^~]+)~~/g, '<s>$1</s>');
    return html;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      flushList();
      if (inCodeBlock) {
        out.push(`<pre>${escapeHtml(codeLines.join('\n'))}</pre>`);
        codeLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(rawLine);
      continue;
    }

    const todoMatch = rawLine.match(/^\s*(?:-\s*)?\[([xX ])\]\s+(.*)$/);
    if (todoMatch) {
      flushList();
      out.push(createTodoRowHtml(todoMatch[2], todoMatch[1].toLowerCase() === 'x'));
      continue;
    }

    const ulMatch = rawLine.match(/^\s*[-*]\s+(.*)$/);
    if (ulMatch) {
      if (listType === 'ol') flushList();
      listType = 'ul';
      listItems.push(`<li>${formatInline(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = rawLine.match(/^\s*\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType === 'ul') flushList();
      listType = 'ol';
      listItems.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    flushList();

    if (trimmed === '---' || trimmed === '***') {
      out.push('<hr>');
    } else if (/^###\s+/.test(rawLine)) {
      out.push(`<h3>${formatInline(rawLine.replace(/^###\s+/, ''))}</h3>`);
    } else if (/^##\s+/.test(rawLine)) {
      out.push(`<h2>${formatInline(rawLine.replace(/^##\s+/, ''))}</h2>`);
    } else if (/^#\s+/.test(rawLine)) {
      out.push(`<h1>${formatInline(rawLine.replace(/^#\s+/, ''))}</h1>`);
    } else if (/^>\s+/.test(rawLine)) {
      out.push(`<blockquote>${formatInline(rawLine.replace(/^>\s+/, ''))}</blockquote>`);
    } else if (trimmed === '') {
      out.push('<div><br></div>');
    } else {
      out.push(`<div>${formatInline(rawLine)}</div>`);
    }
  }

  flushList();
  if (inCodeBlock && codeLines.length > 0) {
    out.push(`<pre>${escapeHtml(codeLines.join('\n'))}</pre>`);
  }

  return out.join('');
}

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Math.max(0, Date.now() - timestamp);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;
  const years = Math.floor(days / 365);
  return `${years}y`;
}

export function countWords(text: string): number {
  const cleaned = text.replace(/\[[x ]\]/gi, '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function getDisplayTitle(note: Note): string {
  const trimmed = note.title.trim();
  if (trimmed) return trimmed;
  const firstLine = note.plainText
    .split('\n')
    .map((l) => l.replace(/^\[[x ]\]\s*/i, '').trim())
    .find(Boolean);
  return firstLine ? firstLine.slice(0, 60) : 'Untitled note';
}

export function getSnippet(note: Note): string {
  const lines = note.plainText
    .split('\n')
    .map((l) => l.replace(/^\[[x ]\]\s*/i, '').trim())
    .filter(Boolean);

  if (!note.title.trim() && lines.length > 1) {
    return lines.slice(1).join(' · ').slice(0, 90);
  }
  if (note.title.trim() && lines.length > 0) {
    return lines.join(' · ').slice(0, 90);
  }
  return '';
}

export function createStarterNotebooks(): Notebook[] {
  const now = Date.now();
  return [
    { id: 'nb-quick', name: 'Quick Ideas', createdAt: now - 7 * 86400000 },
    { id: 'nb-songs', name: 'Songwriting', createdAt: now - 5 * 86400000 },
  ];
}

export function createStarterNotes(): Note[] {
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;

  const watchlistHtml = [
    createTodoRowHtml('Adolescence', true),
    createTodoRowHtml('All of Us Are Dead', true),
    createTodoRowHtml('Gyeongseong Creature', false),
    createTodoRowHtml('Breaking Bad', true),
    createTodoRowHtml('The Last of Us', true),
    createTodoRowHtml('Dune 1', true),
    createTodoRowHtml('Dune 2', true),
    createTodoRowHtml('Dune 3', false),
    createTodoRowHtml('Hereditary', false),
  ].join('');

  const quickThoughtHtml =
    '<div>Need to grab milk, coffee beans, and new guitar strings before 7 PM.</div>' +
    '<div><br></div>' +
    '<div>Also check plugin latency in Reaper for the chorus vocal chain.</div>';

  const verseScratchpadHtml =
    '<div><i>Rough hook idea (112 BPM, F#m)</i></div>' +
    '<div><br></div>' +
    '<div>Raat ke chaar baje bhi neend aaye na,</div>' +
    '<div>Khuli khidki pe hawa kuch keh ke jaaye na...</div>' +
    '<div><br></div>' +
    '<div>Woh nazrein, woh kajra, woh zulfien, woh gajra.</div>';

  const shortcutsHtml = [
    '<div><b>Built for speed — everything saves locally in your browser.</b></div>',
    '<div><br></div>',
    createTodoRowHtml('Press Ctrl/Cmd + N for an instant new note', true),
    createTodoRowHtml('Press Ctrl/Cmd + Shift + L or type [] + space for a checkbox', false),
    createTodoRowHtml('Press Ctrl/Cmd + F inside any note to find text', false),
    createTodoRowHtml('Press Ctrl/Cmd + K to jump anywhere or run actions', false),
    createTodoRowHtml('Import Notesnook Markdown/HTML exports directly from Backup & Import', false),
  ].join('');

  return [
    {
      id: 'starter-watchlist',
      title: 'watchlist',
      contentHtml: watchlistHtml,
      plainText: extractPlainText(watchlistHtml),
      pinned: true,
      trashed: false,
      trashedAt: null,
      notebookId: 'nb-quick',
      color: 'emerald',
      label: 'Shows',
      createdAt: now - 3 * day,
      updatedAt: now - 1 * hour,
    },
    {
      id: 'starter-quick-errands',
      title: 'today scratchpad',
      contentHtml: quickThoughtHtml,
      plainText: extractPlainText(quickThoughtHtml),
      pinned: true,
      trashed: false,
      trashedAt: null,
      notebookId: 'nb-quick',
      color: 'none',
      label: '',
      createdAt: now - 2 * day,
      updatedAt: now - 4 * hour,
    },
    {
      id: 'starter-hook-idea',
      title: 'late night hook idea',
      contentHtml: verseScratchpadHtml,
      plainText: extractPlainText(verseScratchpadHtml),
      pinned: false,
      trashed: false,
      trashedAt: null,
      notebookId: 'nb-songs',
      color: 'violet',
      label: 'Chorus',
      createdAt: now - 5 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'starter-shortcuts',
      title: 'quicknook guide',
      contentHtml: shortcutsHtml,
      plainText: extractPlainText(shortcutsHtml),
      pinned: false,
      trashed: false,
      trashedAt: null,
      notebookId: null,
      color: 'none',
      label: '',
      createdAt: now - 7 * day,
      updatedAt: now - 2 * day,
    },
  ];
}
