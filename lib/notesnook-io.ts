'use client';

import JSZip from 'jszip';
import {
  Note,
  Notebook,
  NoteColor,
  NOTE_COLORS,
  createNoteId,
  extractPlainText,
  htmlToMarkdown,
  markdownToHtml,
  sanitizeHtml,
} from './notes-types';

export interface ImportResult {
  notes: Note[];
  newNotebooks: Notebook[];
  encryptedSkipped: boolean;
  message: string;
}

interface ParsedFrontmatter {
  meta: Record<string, string | string[] | boolean>;
  body: string;
}

function parseYamlFrontmatter(raw: string): ParsedFrontmatter {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { meta: {}, body: normalized };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return { meta: {}, body: normalized };
  }

  const block = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5);
  const meta: Record<string, string | string[] | boolean> = {};

  let currentArrayKey: string | null = null;
  for (const line of block.split('\n')) {
    const arrItem = line.match(/^\s*-\s+(.*)$/);
    if (arrItem && currentArrayKey) {
      const val = arrItem[1].trim().replace(/^["']|["']$/g, '');
      const existing = meta[currentArrayKey];
      if (Array.isArray(existing)) {
        existing.push(val);
      } else {
        meta[currentArrayKey] = [val];
      }
      continue;
    }

    currentArrayKey = null;
    const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1].toLowerCase();
    let val = kv[2].trim();

    if (!val) {
      currentArrayKey = key;
      meta[key] = [];
      continue;
    }

    if (val === 'true') {
      meta[key] = true;
    } else if (val === 'false') {
      meta[key] = false;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      meta[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    } else {
      meta[key] = val.replace(/^["']|["']$/g, '');
    }
  }

  return { meta, body };
}

function mapNoteColor(rawColor: unknown): NoteColor {
  if (typeof rawColor !== 'string') return 'none';
  const c = rawColor.toLowerCase().trim();
  if (NOTE_COLORS.some((item) => item.id === c)) return c as NoteColor;
  if (c.includes('green')) return 'emerald';
  if (c.includes('yellow') || c.includes('orange')) return 'amber';
  if (c.includes('blue')) return 'sky';
  if (c.includes('red') || c.includes('pink')) return 'rose';
  if (c.includes('purple')) return 'violet';
  return 'none';
}

function parseTimestamp(val: unknown, fallback: number): number {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const parsed = Date.parse(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function convertNotesnookHtmlToQuickNook(rawHtml: string): string {
  if (!rawHtml) return '';
  const cleaned = sanitizeHtml(rawHtml);
  if (typeof document === 'undefined') return cleaned;

  const doc = new DOMParser().parseFromString(cleaned, 'text/html');
  const body = doc.body;

  // Convert Notesnook/Tiptap task lists (<ul data-type="taskList"> or <li data-checked="...">)
  const taskItems = body.querySelectorAll('li[data-checked], li[data-type="taskItem"]');
  taskItems.forEach((li) => {
    const isChecked = li.getAttribute('data-checked') === 'true';
    const text = (li.textContent || '').trim();
    const todoDiv = doc.createElement('div');
    todoDiv.className = 'qn-todo';
    todoDiv.setAttribute('data-checked', isChecked ? 'true' : 'false');
    todoDiv.innerHTML = `<span class="qn-todo-box" contenteditable="false" role="checkbox" aria-checked="${
      isChecked ? 'true' : 'false'
    }" tabindex="-1"></span><span class="qn-todo-text">${text || '<br>'}</span>`;
    li.replaceWith(todoDiv);
  });

  // Unwrap empty taskList containers that now hold .qn-todo divs
  body.querySelectorAll('ul[data-type="taskList"]').forEach((ul) => {
    const frag = doc.createDocumentFragment();
    while (ul.firstChild) {
      frag.appendChild(ul.firstChild);
    }
    ul.replaceWith(frag);
  });

  // Convert standard <input type="checkbox"> list items
  body.querySelectorAll('li').forEach((li) => {
    const cb = li.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
    if (!cb) return;
    const isChecked = cb.checked || cb.hasAttribute('checked');
    cb.remove();
    const text = (li.textContent || '').trim();
    const todoDiv = doc.createElement('div');
    todoDiv.className = 'qn-todo';
    todoDiv.setAttribute('data-checked', isChecked ? 'true' : 'false');
    todoDiv.innerHTML = `<span class="qn-todo-box" contenteditable="false" role="checkbox" aria-checked="${
      isChecked ? 'true' : 'false'
    }" tabindex="-1"></span><span class="qn-todo-text">${text || '<br>'}</span>`;
    li.replaceWith(todoDiv);
  });

  // Remove first H1 if it duplicates file title when HTML export includes title
  return body.innerHTML;
}

export async function importFromFiles(
  files: FileList | File[],
  existingNotebooks: Notebook[]
): Promise<ImportResult> {
  const importedNotes: Note[] = [];
  const createdNotebooks: Notebook[] = [];
  const notebookByName = new Map<string, Notebook>();
  for (const nb of existingNotebooks) {
    notebookByName.set(nb.name.toLowerCase(), nb);
  }

  let encryptedSkipped = false;

  const ensureNotebook = (name: string | undefined | null): string | null => {
    if (!name) return null;
    const clean = name.trim();
    if (!clean) return null;
    const key = clean.toLowerCase();
    const existing = notebookByName.get(key);
    if (existing) return existing.id;
    const nb: Notebook = {
      id: createNoteId(),
      name: clean,
      createdAt: Date.now(),
    };
    notebookByName.set(key, nb);
    createdNotebooks.push(nb);
    return nb.id;
  };

  const ingestJsonPayload = (rawJson: string) => {
    const parsed = JSON.parse(rawJson);

    // 1. QuickNook backup format
    if (parsed && Array.isArray(parsed.notes)) {
      const incomingNbMap = new Map<string, string>();
      if (Array.isArray(parsed.notebooks)) {
        for (const nb of parsed.notebooks) {
          if (nb && typeof nb.name === 'string') {
            const mappedId = ensureNotebook(nb.name);
            if (mappedId && nb.id) incomingNbMap.set(nb.id, mappedId);
          }
        }
      }
      for (const item of parsed.notes) {
        if (!item || typeof item.contentHtml !== 'string') continue;
        const html = sanitizeHtml(item.contentHtml);
        importedNotes.push({
          id: createNoteId(),
          title: String(item.title || ''),
          contentHtml: html,
          plainText: String(item.plainText || extractPlainText(html)),
          pinned: Boolean(item.pinned),
          trashed: Boolean(item.trashed),
          trashedAt: item.trashedAt ?? null,
          notebookId:
            (item.notebookId && incomingNbMap.get(item.notebookId)) || null,
          color: mapNoteColor(item.color),
          label: String(item.label || ''),
          createdAt: Number(item.createdAt) || Date.now(),
          updatedAt: Number(item.updatedAt) || Date.now(),
        });
      }
      return;
    }

    // 2. Unencrypted Notesnook entity array / .nnbackup JSON
    const entities: Record<string, unknown>[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.data)
      ? parsed.data
      : [];

    if (entities.length > 0 && entities.some((e) => e && typeof e.type === 'string')) {
      const contentByNoteId = new Map<string, string>();
      const nnNotebooks = new Map<string, string>();
      const noteNotebookMap = new Map<string, string>();

      for (const entity of entities) {
        if (entity.type === 'tiptap' || entity.type === 'tiny') {
          const noteId = String(entity.noteId || '');
          const data = typeof entity.data === 'string' ? entity.data : '';
          if (noteId) contentByNoteId.set(noteId, data);
        } else if (entity.type === 'notebook' && typeof entity.title === 'string') {
          const id = ensureNotebook(entity.title);
          if (id && entity.id) nnNotebooks.set(String(entity.id), id);
        } else if (entity.type === 'relation' && entity.fromType === 'notebook' && entity.toType === 'note') {
          const nbId = nnNotebooks.get(String(entity.fromId || ''));
          if (nbId && entity.toId) noteNotebookMap.set(String(entity.toId), nbId);
        }
      }

      for (const entity of entities) {
        if (entity.type !== 'note') continue;
        if (entity.deleted === true) continue;
        const rawData = contentByNoteId.get(String(entity.id || '')) || '';
        const html = convertNotesnookHtmlToQuickNook(rawData);
        const tags = Array.isArray(entity.tags) ? entity.tags : [];
        importedNotes.push({
          id: createNoteId(),
          title: String(entity.title || ''),
          contentHtml: html,
          plainText: extractPlainText(html),
          pinned: Boolean(entity.pinned || entity.favorite),
          trashed: false,
          trashedAt: null,
          notebookId: noteNotebookMap.get(String(entity.id || '')) || null,
          color: mapNoteColor(entity.color),
          label: tags[0] ? String(tags[0]) : '',
          createdAt: parseTimestamp(entity.dateCreated, Date.now()),
          updatedAt: parseTimestamp(entity.dateModified || entity.dateEdited, Date.now()),
        });
      }
      return;
    }

    // 3. Check if encrypted Notesnook backup
    if (parsed && (parsed.encrypted || parsed.cipher || parsed.salt)) {
      encryptedSkipped = true;
    }
  };

  for (const file of Array.from(files)) {
    const lower = file.name.toLowerCase();

    if (lower.endsWith('.nnbackupz')) {
      encryptedSkipped = true;
      continue;
    }

    if (lower.endsWith('.zip')) {
      const zip = await JSZip.loadAsync(file);
      const entries = Object.values(zip.files);

      // Detect encrypted Notesnook .nnbackupz renamed to .zip
      const hasPlainChunk = entries.some((e) => e.name.includes('-plain-'));
      if (hasPlainChunk) {
        for (const entry of entries) {
          if (entry.dir) continue;
          try {
            const text = await entry.async('string');
            const obj = JSON.parse(text);
            if (obj?.encrypted) {
              encryptedSkipped = true;
            }
          } catch {
            // Ignore non-JSON chunks
          }
        }
        continue;
      }

      for (const entry of entries) {
        if (entry.dir) continue;
        const path = entry.name;
        const lowerPath = path.toLowerCase();
        // Skip attachment folders in Notesnook ZIPs
        if (lowerPath.includes('/attachments/') || lowerPath.startsWith('attachments/')) {
          continue;
        }

        if (lowerPath.endsWith('.md') || lowerPath.endsWith('.txt')) {
          const raw = await entry.async('string');
          const { meta, body } = parseYamlFrontmatter(raw);
          const segments = path.split('/').filter(Boolean);
          const folderNotebook =
            segments.length > 1 ? segments.slice(0, -1).join(' / ') : undefined;
          const fileTitle = segments[segments.length - 1].replace(/\.(md|txt)$/i, '');

          // Strip redundant leading H1 matching title if present
          const cleanedBody = body.replace(/^#\s+([^\n]+)\n+/, (match, h1) =>
            h1.trim().toLowerCase() === String(meta.title || fileTitle).trim().toLowerCase()
              ? ''
              : match
          );

          const html = markdownToHtml(cleanedBody);
          const tags = Array.isArray(meta.tags) ? meta.tags : [];
          const nbName =
            typeof meta.notebook === 'string' && meta.notebook.trim()
              ? meta.notebook.trim()
              : folderNotebook;

          importedNotes.push({
            id: createNoteId(),
            title: typeof meta.title === 'string' ? meta.title : fileTitle,
            contentHtml: html,
            plainText: extractPlainText(html),
            pinned: Boolean(meta.pinned || meta.favorite),
            trashed: false,
            trashedAt: null,
            notebookId: ensureNotebook(nbName),
            color: mapNoteColor(meta.color),
            label:
              typeof meta.label === 'string'
                ? meta.label
                : tags[0]
                ? String(tags[0])
                : '',
            createdAt: parseTimestamp(meta.created_at, Date.now()),
            updatedAt: parseTimestamp(meta.updated_at, Date.now()),
          });
        } else if (lowerPath.endsWith('.html') || lowerPath.endsWith('.htm')) {
          const raw = await entry.async('string');
          const segments = path.split('/').filter(Boolean);
          const folderNotebook =
            segments.length > 1 ? segments.slice(0, -1).join(' / ') : undefined;
          const fileTitle = segments[segments.length - 1].replace(/\.html?$/i, '');
          const doc =
            typeof DOMParser !== 'undefined'
              ? new DOMParser().parseFromString(raw, 'text/html')
              : null;
          const docTitle = doc?.querySelector('title')?.textContent?.trim() || fileTitle;
          const html = convertNotesnookHtmlToQuickNook(raw);

          importedNotes.push({
            id: createNoteId(),
            title: docTitle,
            contentHtml: html,
            plainText: extractPlainText(html),
            pinned: false,
            trashed: false,
            trashedAt: null,
            notebookId: ensureNotebook(folderNotebook),
            color: 'none',
            label: '',
            createdAt: Date.now(),
            updatedAt: Date.now(),
          });
        }
      }
      continue;
    }

    if (lower.endsWith('.json') || lower.endsWith('.nnbackup')) {
      const text = await file.text();
      try {
        ingestJsonPayload(text);
      } catch {
        // Ignore invalid JSON
      }
      continue;
    }

    if (lower.endsWith('.md') || lower.endsWith('.txt')) {
      const raw = await file.text();
      const { meta, body } = parseYamlFrontmatter(raw);
      const fileTitle = file.name.replace(/\.(md|txt)$/i, '');
      const html = markdownToHtml(body);
      const tags = Array.isArray(meta.tags) ? meta.tags : [];

      importedNotes.push({
        id: createNoteId(),
        title: typeof meta.title === 'string' ? meta.title : fileTitle,
        contentHtml: html,
        plainText: extractPlainText(html),
        pinned: Boolean(meta.pinned || meta.favorite),
        trashed: false,
        trashedAt: null,
        notebookId: ensureNotebook(
          typeof meta.notebook === 'string' ? meta.notebook : undefined
        ),
        color: mapNoteColor(meta.color),
        label:
          typeof meta.label === 'string'
            ? meta.label
            : tags[0]
            ? String(tags[0])
            : '',
        createdAt: parseTimestamp(meta.created_at, Date.now()),
        updatedAt: parseTimestamp(meta.updated_at, Date.now()),
      });
      continue;
    }

    if (lower.endsWith('.html') || lower.endsWith('.htm')) {
      const raw = await file.text();
      const fileTitle = file.name.replace(/\.html?$/i, '');
      const html = convertNotesnookHtmlToQuickNook(raw);
      importedNotes.push({
        id: createNoteId(),
        title: fileTitle,
        contentHtml: html,
        plainText: extractPlainText(html),
        pinned: false,
        trashed: false,
        trashedAt: null,
        notebookId: null,
        color: 'none',
        label: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  }

  let message = '';
  if (importedNotes.length > 0) {
    message = `Imported ${importedNotes.length} ${
      importedNotes.length === 1 ? 'note' : 'notes'
    }${
      createdNotebooks.length > 0
        ? ` and ${createdNotebooks.length} ${
            createdNotebooks.length === 1 ? 'notebook' : 'notebooks'
          }`
        : ''
    }.`;
  } else if (encryptedSkipped) {
    message =
      'Encrypted .nnbackupz files require your Notesnook password. In Notesnook, go to Settings > Backup & export > Export all notes as Markdown + Frontmatter (.zip) or HTML (.zip) and drop that ZIP here.';
  } else {
    message = 'No supported notes found in the selected file(s).';
  }

  return {
    notes: importedNotes,
    newNotebooks: createdNotebooks,
    encryptedSkipped,
    message,
  };
}

export function exportQuickNookJson(notes: Note[], notebooks: Notebook[]) {
  const payload = {
    app: 'QuickNook',
    version: 2,
    exportedAt: new Date().toISOString(),
    notebooks,
    notes,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `quicknook-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportMarkdownZip(notes: Note[], notebooks: Notebook[]) {
  const zip = new JSZip();
  const nbMap = new Map(notebooks.map((nb) => [nb.id, nb.name]));
  const usedNames = new Set<string>();

  for (const note of notes) {
    if (note.trashed) continue;
    const nbName = note.notebookId ? nbMap.get(note.notebookId) : null;
    const folderPrefix = nbName
      ? `${nbName.replace(/[<>:"/\\|?*]+/g, '-').trim()}/`
      : '';
    const baseTitle = (note.title.trim() || 'Untitled note')
      .replace(/[<>:"/\\|?*]+/g, '-')
      .slice(0, 60);

    let filePath = `${folderPrefix}${baseTitle}.md`;
    let counter = 2;
    while (usedNames.has(filePath.toLowerCase())) {
      filePath = `${folderPrefix}${baseTitle} (${counter}).md`;
      counter++;
    }
    usedNames.add(filePath.toLowerCase());

    const frontmatterLines = [
      '---',
      `title: "${(note.title.trim() || 'Untitled note').replace(/"/g, '\\"')}"`,
      `created_at: "${new Date(note.createdAt).toISOString()}"`,
      `updated_at: "${new Date(note.updatedAt).toISOString()}"`,
      ...(nbName ? [`notebook: "${nbName.replace(/"/g, '\\"')}"`] : []),
      ...(note.label ? [`label: "${note.label.replace(/"/g, '\\"')}"`] : []),
      ...(note.color !== 'none' ? [`color: "${note.color}"`] : []),
      `pinned: ${note.pinned ? 'true' : 'false'}`,
      '---',
      '',
    ];

    const mdBody = htmlToMarkdown(note.contentHtml);
    zip.file(filePath, `${frontmatterLines.join('\n')}${mdBody}\n`);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `quicknook-notes-${new Date().toISOString().slice(0, 10)}.zip`;
  a.click();
  URL.revokeObjectURL(url);
}
