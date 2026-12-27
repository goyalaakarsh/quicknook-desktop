'use client';

import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Sun,
  Moon,
  Check,
  Palette,
  LayoutList,
  Type,
  RotateCcw,
} from 'lucide-react';
import {
  ACCENT_PALETTES,
  DarkSurface,
  EditorFont,
  EditorLineHeight,
  EditorWidth,
  LightSurface,
  ListDensity,
  PersonalizationPrefs,
  ThemeMode,
} from '@/lib/notes-types';
import Tooltip from './ui/Tooltip';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  prefs: PersonalizationPrefs;
  onUpdatePrefs: (patch: Partial<PersonalizationPrefs>) => void;
  onResetPrefs: () => void;
}

type SettingsTab = 'appearance' | 'list' | 'editor';

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function ToggleRow({ label, description, checked, onToggle }: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="w-full flex items-center justify-between gap-4 py-2.5 text-left group"
    >
      <div className="min-w-0">
        <div className="text-[13.5px] font-medium text-zinc-900 dark:text-zinc-100">
          {label}
        </div>
        <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          {description}
        </div>
      </div>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked
            ? 'bg-[var(--qn-accent)]'
            : 'bg-zinc-300 dark:bg-zinc-700'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
}

const DARK_SURFACES: { id: DarkSurface; name: string; preview: string; desc: string }[] = [
  { id: 'obsidian', name: 'Obsidian', preview: '#0b0b0c', desc: 'Deep OLED black' },
  { id: 'graphite', name: 'Graphite', preview: '#121316', desc: 'Cool slate dark' },
  { id: 'charcoal', name: 'Charcoal', preview: '#131211', desc: 'Warm ink dark' },
];

const LIGHT_SURFACES: { id: LightSurface; name: string; preview: string; desc: string }[] = [
  { id: 'white', name: 'Crisp White', preview: '#ffffff', desc: 'Clean neutral paper' },
  { id: 'paper', name: 'Warm Paper', preview: '#faf8f4', desc: 'Soft sepia canvas' },
];

const LIST_DENSITIES: { id: ListDensity; name: string; desc: string }[] = [
  { id: 'compact', name: 'Compact', desc: 'Single-line titles, maximum notes' },
  { id: 'cozy', name: 'Cozy', desc: 'Balanced titles, snippets, metadata' },
  { id: 'roomy', name: 'Roomy', desc: 'Relaxed spacing, extra breathing room' },
];

const EDITOR_FONTS: { id: EditorFont; name: string; sampleClass: string }[] = [
  { id: 'sans', name: 'Sans', sampleClass: 'font-sans' },
  { id: 'serif', name: 'Serif', sampleClass: 'font-[family-name:var(--font-serif)]' },
  { id: 'mono', name: 'Mono', sampleClass: 'font-mono' },
];

const FONT_SIZES: (14 | 15 | 16 | 18)[] = [14, 15, 16, 18];

const LINE_HEIGHTS: { id: EditorLineHeight; name: string }[] = [
  { id: 'tight', name: 'Tight' },
  { id: 'balanced', name: 'Balanced' },
  { id: 'airy', name: 'Airy' },
];

const PAGE_WIDTHS: { id: EditorWidth; name: string }[] = [
  { id: 'focused', name: 'Focused' },
  { id: 'wide', name: 'Wide' },
  { id: 'full', name: 'Full' },
];

export default function SettingsModal({
  open,
  onClose,
  theme,
  onSetTheme,
  prefs,
  onUpdatePrefs,
  onResetPrefs,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');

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
            aria-label="Personalize QuickNook"
            className="w-full max-w-xl rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[var(--qn-bg-elevated)] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Personalize Workspace
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Customize theme surfaces, accent color, note list density, and writing canvas.
                </p>
              </div>
              <Tooltip content="Close" shortcut="Esc">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close personalization settings"
                  className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-[var(--qn-bg-hover)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </Tooltip>
            </div>

            {/* Navigation Tabs */}
            <div className="px-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-1 shrink-0 bg-zinc-50/70 dark:bg-black/15">
              {(
                [
                  { id: 'appearance', label: 'Appearance', icon: Palette },
                  { id: 'list', label: 'Note List', icon: LayoutList },
                  { id: 'editor', label: 'Editor', icon: Type },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium transition-colors ${
                      active
                        ? 'text-zinc-900 dark:text-zinc-100'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 ${
                        active ? 'text-[var(--qn-accent-text)]' : 'text-zinc-400'
                      }`}
                    />
                    <span>{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[var(--qn-accent)] rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-6 flex-1">
              {activeTab === 'appearance' && (
                <>
                  {/* Mode */}
                  <section className="space-y-2.5">
                    <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Theme Mode
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onSetTheme('dark')}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                          theme === 'dark'
                            ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)] text-zinc-900 dark:text-zinc-100'
                            : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)] text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        <Moon className="w-4 h-4 shrink-0 text-[var(--qn-accent-text)]" />
                        <div>
                          <div className="text-xs font-semibold">Dark</div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            Low-glare focus
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSetTheme('light')}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                          theme === 'light'
                            ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)] text-zinc-900 dark:text-zinc-100'
                            : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)] text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        <Sun className="w-4 h-4 shrink-0 text-[var(--qn-accent-text)]" />
                        <div>
                          <div className="text-xs font-semibold">Light</div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            Crisp daylight paper
                          </div>
                        </div>
                      </button>
                    </div>
                  </section>

                  {/* Surface */}
                  <section className="space-y-2.5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                    <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {theme === 'dark' ? 'Dark Surface Tone' : 'Light Surface Tone'}
                    </div>
                    {theme === 'dark' ? (
                      <div className="grid grid-cols-3 gap-2.5">
                        {DARK_SURFACES.map((surface) => {
                          const selected = prefs.darkSurface === surface.id;
                          return (
                            <button
                              key={surface.id}
                              type="button"
                              onClick={() => onUpdatePrefs({ darkSurface: surface.id })}
                              className={`p-2.5 rounded-lg border text-left transition-colors ${
                                selected
                                  ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)]'
                                  : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)]'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1.5">
                                <span
                                  className="w-4 h-4 rounded-full border border-white/15"
                                  style={{ backgroundColor: surface.preview }}
                                />
                                {selected && (
                                  <Check className="w-3.5 h-3.5 text-[var(--qn-accent-text)]" />
                                )}
                              </div>
                              <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                                {surface.name}
                              </div>
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                {surface.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5">
                        {LIGHT_SURFACES.map((surface) => {
                          const selected = prefs.lightSurface === surface.id;
                          return (
                            <button
                              key={surface.id}
                              type="button"
                              onClick={() => onUpdatePrefs({ lightSurface: surface.id })}
                              className={`p-2.5 rounded-lg border text-left transition-colors ${
                                selected
                                  ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)]'
                                  : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)]'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1.5">
                                <span
                                  className="w-4 h-4 rounded-full border border-zinc-300"
                                  style={{ backgroundColor: surface.preview }}
                                />
                                {selected && (
                                  <Check className="w-3.5 h-3.5 text-[var(--qn-accent-text)]" />
                                )}
                              </div>
                              <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                                {surface.name}
                              </div>
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                {surface.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Accent Color */}
                  <section className="space-y-2.5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                    <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Accent Color
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {ACCENT_PALETTES.map((palette) => {
                        const active = prefs.accent === palette.id;
                        return (
                          <button
                            key={palette.id}
                            type="button"
                            onClick={() => onUpdatePrefs({ accent: palette.id })}
                            className={`flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-lg border transition-colors ${
                              active
                                ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)]'
                                : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)]'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full ${palette.swatch} flex items-center justify-center`}
                            >
                              {active && <Check className="w-2.5 h-2.5 text-white" />}
                            </span>
                            <span className="text-[11.5px] font-medium text-zinc-800 dark:text-zinc-200">
                              {palette.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </>
              )}

              {activeTab === 'list' && (
                <>
                  <section className="space-y-2.5">
                    <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      List View Mode
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {LIST_DENSITIES.map((mode) => {
                        const active = prefs.listDensity === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => onUpdatePrefs({ listDensity: mode.id })}
                            className={`p-3 rounded-lg border text-left transition-colors ${
                              active
                                ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)]'
                                : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)]'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                {mode.name}
                              </span>
                              {active && (
                                <Check className="w-3.5 h-3.5 text-[var(--qn-accent-text)]" />
                              )}
                            </div>
                            <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                              {mode.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="pt-4 border-t border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                    <ToggleRow
                      label="Show note snippets"
                      description="Display a preview line under each note title in Cozy and Roomy views"
                      checked={prefs.showSnippets}
                      onToggle={() => onUpdatePrefs({ showSnippets: !prefs.showSnippets })}
                    />
                    <ToggleRow
                      label="Show notebook & label metadata"
                      description="Display checklist progress, notebook name, and label on note rows"
                      checked={prefs.showMetadata}
                      onToggle={() => onUpdatePrefs({ showMetadata: !prefs.showMetadata })}
                    />
                  </section>
                </>
              )}

              {activeTab === 'editor' && (
                <>
                  {/* Font Family & Size */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        Writing Font
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {EDITOR_FONTS.map((f) => {
                          const active = prefs.editorFont === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => onUpdatePrefs({ editorFont: f.id })}
                              className={`py-2 px-2 rounded-lg border text-center transition-colors ${
                                active
                                  ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)] text-zinc-900 dark:text-zinc-100'
                                  : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)] text-zinc-600 dark:text-zinc-300'
                              }`}
                            >
                              <div className={`text-sm font-medium ${f.sampleClass}`}>Aa</div>
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                {f.name}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        Font Size
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {FONT_SIZES.map((sz) => {
                          const active = prefs.editorFontSize === sz;
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => onUpdatePrefs({ editorFontSize: sz })}
                              className={`py-2.5 rounded-lg border text-xs font-mono tabular-nums transition-colors ${
                                active
                                  ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)] text-zinc-900 dark:text-zinc-100 font-semibold'
                                  : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)] text-zinc-600 dark:text-zinc-300'
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Line Height & Page Width */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        Line Spacing
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {LINE_HEIGHTS.map((lh) => {
                          const active = prefs.editorLineHeight === lh.id;
                          return (
                            <button
                              key={lh.id}
                              type="button"
                              onClick={() => onUpdatePrefs({ editorLineHeight: lh.id })}
                              className={`py-2 rounded-lg border text-xs font-medium transition-colors ${
                                active
                                  ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)] text-zinc-900 dark:text-zinc-100'
                                  : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)] text-zinc-600 dark:text-zinc-300'
                              }`}
                            >
                              {lh.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        Page Width
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {PAGE_WIDTHS.map((pw) => {
                          const active = prefs.editorWidth === pw.id;
                          return (
                            <button
                              key={pw.id}
                              type="button"
                              onClick={() => onUpdatePrefs({ editorWidth: pw.id })}
                              className={`py-2 rounded-lg border text-xs font-medium transition-colors ${
                                active
                                  ? 'border-[var(--qn-accent)] bg-[var(--qn-accent-soft)] text-zinc-900 dark:text-zinc-100'
                                  : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-[var(--qn-bg-hover)] text-zinc-600 dark:text-zinc-300'
                              }`}
                            >
                              {pw.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Chrome & Behavior Toggles */}
                  <section className="pt-4 border-t border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                    <ToggleRow
                      label="Start typing in body on new note"
                      description="Focus straight into the note body whenever you create a fresh note"
                      checked={prefs.autoFocusBody}
                      onToggle={() => onUpdatePrefs({ autoFocusBody: !prefs.autoFocusBody })}
                    />
                    <ToggleRow
                      label="Show formatting toolbar"
                      description="Keep text formatting and checklist buttons pinned above the note"
                      checked={prefs.showToolbar}
                      onToggle={() => onUpdatePrefs({ showToolbar: !prefs.showToolbar })}
                    />
                    <ToggleRow
                      label="Show open note tabs"
                      description="Display quick-switch tabs along the top of the editor"
                      checked={prefs.showTabs}
                      onToggle={() => onUpdatePrefs({ showTabs: !prefs.showTabs })}
                    />
                    <ToggleRow
                      label="Show bottom bar"
                      description="Display word count, checklist progress, and save status at the bottom"
                      checked={prefs.showBottomBar}
                      onToggle={() => onUpdatePrefs({ showBottomBar: !prefs.showBottomBar })}
                    />
                  </section>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0 bg-zinc-50/70 dark:bg-black/15">
              <button
                type="button"
                onClick={onResetPrefs}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to defaults</span>
              </button>

              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                QuickNook v1.0.0 · Built by{' '}
                <a
                  href="https://aakarshgoyal.in"
                  onClick={(e) => {
                    e.preventDefault();
                    invoke('open_url', { url: 'https://aakarshgoyal.in' }).catch(() => {});
                  }}
                  className="cursor-pointer text-zinc-700 dark:text-zinc-200 underline decoration-zinc-400/60 underline-offset-2 hover:text-zinc-950 dark:hover:text-white"
                >
                  Aakarsh Goyal
                </a>
              </span>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-md bg-[var(--qn-accent)] hover:bg-[var(--qn-accent-hover)] text-white text-xs font-medium transition-colors"
              >
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
