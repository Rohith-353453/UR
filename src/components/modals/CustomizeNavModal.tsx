import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Sliders,
  X,
} from 'lucide-react';
import type { NavTabConfig } from '../../types/card';
import { BUILTIN_NAV_DESCRIPTIONS, DEFAULT_NAV_TABS } from '../../utils/navTabs';

interface CustomizeNavModalProps {
  tabs: NavTabConfig[];
  onSave: (nextTabs: NavTabConfig[]) => void;
  onClose: () => void;
}

export function CustomizeNavModal({
  tabs,
  onSave,
  onClose,
}: CustomizeNavModalProps) {
  const [draftTabs, setDraftTabs] = useState<NavTabConfig[]>(() =>
    tabs.map((t) => ({ ...t }))
  );

  const updateLabel = (id: NavTabConfig['id'], label: string) => {
    setDraftTabs((prev) =>
      prev.map((t) => (t.id === id ? { ...t, label: label.slice(0, 20) } : t))
    );
  };

  const toggleVisible = (id: NavTabConfig['id']) => {
    if (id === 'all') return;
    setDraftTabs((prev) =>
      prev.map((t) => (t.id === id ? { ...t, visible: !t.visible } : t))
    );
  };

  const moveTab = (index: number, delta: -1 | 1) => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= draftTabs.length) return;
    setDraftTabs((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
  };

  const handleSave = () => {
    const sanitized = draftTabs.map((t) => {
      const def = DEFAULT_NAV_TABS.find((d) => d.id === t.id)!;
      return {
        ...t,
        label: t.label.trim() || def.label,
        visible: t.id === 'all' ? true : t.visible,
      };
    });
    onSave(sanitized);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-ui-border-strong bg-ui-card shadow-[6px_6px_0px_#000] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ui-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-black bg-[#FFDD3E] text-black">
              <Sliders className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-black tracking-tight text-ui-text">
                Customize Navbar
              </h2>
              <p className="text-[11px] text-ui-muted">
                Rename, reorder, or hide filter pills in your top bar
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navbar customizer"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border bg-ui-inset text-ui-muted hover:text-ui-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Editable List */}
        <div className="thin-scrollbar flex-1 space-y-2.5 overflow-y-auto p-5">
          {draftTabs.map((tab, idx) => {
            const isAll = tab.id === 'all';
            return (
              <div
                key={tab.id}
                className={`flex items-center gap-2 rounded-2xl border p-2.5 transition ${
                  tab.visible
                    ? 'border-ui-border-strong bg-ui-inset'
                    : 'border-ui-border bg-ui-inset opacity-55'
                }`}
              >
                <div className="flex shrink-0 flex-col gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveTab(idx, -1)}
                    aria-label={`Move ${tab.label} earlier`}
                    className="flex h-5 w-6 items-center justify-center rounded-full border border-ui-border bg-ui-card text-ui-muted hover:border-black hover:text-ui-text disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === draftTabs.length - 1}
                    onClick={() => moveTab(idx, 1)}
                    aria-label={`Move ${tab.label} later`}
                    className="flex h-5 w-6 items-center justify-center rounded-full border border-ui-border bg-ui-card text-ui-muted hover:border-black hover:text-ui-text disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ui-muted">
                      {tab.id}
                    </span>
                    <span className="truncate text-[10px] text-ui-subtle">
                      {BUILTIN_NAV_DESCRIPTIONS[tab.id]}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={tab.label}
                    onChange={(e) => updateLabel(tab.id, e.target.value)}
                    placeholder={
                      DEFAULT_NAV_TABS.find((d) => d.id === tab.id)?.label
                    }
                    className="h-9 w-full rounded-full border border-ui-border-strong bg-ui-card px-3.5 text-xs font-bold text-ui-text outline-none focus:border-[#FFDD3E]"
                  />
                </div>

                <button
                  type="button"
                  disabled={isAll}
                  onClick={() => toggleVisible(tab.id)}
                  title={
                    isAll
                      ? 'All tab stays visible'
                      : tab.visible
                      ? 'Hide tab from navbar'
                      : 'Show tab in navbar'
                  }
                  aria-label={
                    isAll
                      ? 'All tab always visible'
                      : tab.visible
                      ? `Hide ${tab.label}`
                      : `Show ${tab.label}`
                  }
                  className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition ${
                    isAll
                      ? 'cursor-not-allowed border-ui-border bg-ui-card text-ui-subtle'
                      : tab.visible
                      ? 'border-black bg-[#FFDD3E] text-black'
                      : 'border-ui-border-strong bg-ui-card text-ui-muted hover:text-ui-text'
                  }`}
                >
                  {tab.visible ? (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Shown</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Hidden</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-ui-border px-5 py-3">
          <button
            type="button"
            onClick={() =>
              setDraftTabs(DEFAULT_NAV_TABS.map((t) => ({ ...t })))
            }
            className="flex h-10 items-center gap-1.5 rounded-full border border-ui-border-strong bg-ui-inset px-4 text-xs font-bold text-ui-muted hover:text-ui-text"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="btn-block-yellow flex h-10 items-center gap-1.5 rounded-full px-5 text-xs"
          >
            <Check className="h-3.5 w-3.5" />
            Save Navbar
          </button>
        </div>
      </motion.div>
    </div>
  );
}
