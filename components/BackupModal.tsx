'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Upload, Download, FileArchive, CheckCircle2, AlertCircle } from 'lucide-react';
import { ImportResult } from '@/lib/notesnook-io';

import Tooltip from './ui/Tooltip';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  noteCount: number;
  notebookCount: number;
  storageBytes: number;
  onImportFiles: (files: FileList | File[]) => Promise<ImportResult>;
  onExportJson: () => void;
  onExportMarkdownZip: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function BackupModal({
  open,
  onClose,
  noteCount,
  notebookCount,
  storageBytes,
  onImportFiles,
  onExportJson,
  onExportMarkdownZip,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const processFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await onImportFiles(files);
      setFeedback({
        ok: res.notes.length > 0,
        text: res.message,
      });
    } catch {
      setFeedback({
        ok: false,
        text: 'Could not read the selected file(s). Please check the file format.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Backup and Notesnook Import"
            className="w-full max-w-lg rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[var(--qn-bg-elevated)] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Backup &amp; Notesnook Import
                </h2>
                <p className="mt-0.5 text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {noteCount} notes · {notebookCount} notebooks · {formatBytes(storageBytes)} local storage
                </p>
              </div>
              <Tooltip content="Close" shortcut="Esc">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close backup dialog"
                  className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-[var(--qn-bg-hover)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </Tooltip>
            </div>

            <div className="p-5 space-y-6">
              {/* Import Section */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Import from Notesnook or Files
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  In Notesnook, choose <span className="text-zinc-700 dark:text-zinc-200 font-medium">Settings → Backup &amp; export → Export all notes</span> as{' '}
                  <span className="text-zinc-700 dark:text-zinc-200 font-medium">Markdown + Frontmatter (.zip)</span> or{' '}
                  <span className="text-zinc-700 dark:text-zinc-200 font-medium">HTML (.zip)</span>. Folders become Notebooks automatically. Also accepts QuickNook <code className="font-mono">.json</code> backups and <code className="font-mono">.md</code> / <code className="font-mono">.txt</code> files.
                </p>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    processFiles(e.dataTransfer.files);
                  }}
                  className={`rounded-lg border border-dashed p-5 text-center transition-colors ${
                    dragging
                      ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)]'
                      : 'border-zinc-300 dark:border-zinc-700 hover:border-[var(--qn-accent-hover)]'
                  }`}
                >
                  <Upload className="w-5 h-5 mx-auto text-zinc-400 dark:text-zinc-500 mb-2" />
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 mb-2.5">
                    {busy ? 'Importing notes...' : 'Drop .zip, .json, .nnbackup, .md, or .html files here'}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-md bg-[var(--qn-accent)] hover:bg-[var(--qn-accent-hover)] disabled:opacity-50 text-white text-xs font-medium transition-colors"
                  >
                    Select files
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".zip,.json,.nnbackup,.nnbackupz,.md,.txt,.html,.htm"
                    onChange={(e) => {
                      processFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </div>

                {feedback && (
                  <div
                    className={`flex items-start gap-2 text-xs leading-relaxed pt-1 ${
                      feedback.ok
                        ? 'text-[var(--qn-accent-text)]'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {feedback.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}
              </section>

              {/* Export Section */}
              <section className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Export Your Data
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Zero lock-in. Export an open Markdown folder archive or a full JSON backup anytime.
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onExportMarkdownZip}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-[var(--qn-accent-hover)] bg-zinc-50 dark:bg-[var(--qn-bg-hover)] text-xs font-medium text-zinc-800 dark:text-zinc-100 transition-colors"
                  >
                    <FileArchive className="w-3.5 h-3.5 text-[var(--qn-accent-text)]" />
                    <span>Markdown Archive (.zip)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExportJson}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-[var(--qn-accent-hover)] bg-zinc-50 dark:bg-[var(--qn-bg-hover)] text-xs font-medium text-zinc-800 dark:text-zinc-100 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                    <span>Full Backup (.json)</span>
                  </button>
                </div>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
