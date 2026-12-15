import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import type { ChecklistPayload } from '../../types/card';
import { createId } from '../../utils/cardDefaults';

interface ChecklistCardContentProps {
  payload: ChecklistPayload;
  onUpdatePayload: (next: ChecklistPayload) => void;
}

export function ChecklistCardContent({
  payload,
  onUpdatePayload,
}: ChecklistCardContentProps) {
  const [newText, setNewText] = useState('');

  const total = payload.items.length;
  const doneCount = payload.items.filter((item) => item.done).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const toggleItem = (itemId: string) => {
    const nextItems = payload.items.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    onUpdatePayload({ items: nextItems });
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newText.trim();
    if (!clean) return;
    onUpdatePayload({
      items: [...payload.items, { id: createId('chk'), text: clean, done: false }],
    });
    setNewText('');
  };

  return (
    <div
      className="flex h-full flex-col gap-2.5 overflow-hidden"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Graphic progress bar */}
      <div className="flex items-center gap-2">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-black bg-ui-inset">
          <div
            className="h-full bg-[#FFDD3E] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="rounded-full border border-black bg-[#FFDD3E] px-2 py-0.5 font-mono text-[10px] font-black text-black">
          {doneCount}/{total}
        </span>
      </div>

      {/* Items */}
      <div className="thin-scrollbar flex-1 space-y-1.5 overflow-y-auto pr-1">
        {payload.items.length === 0 ? (
          <p className="py-3 text-center text-xs text-ui-subtle">
            No tasks yet. Add one below.
          </p>
        ) : (
          payload.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              className="flex min-h-[38px] w-full items-start gap-2.5 rounded-xl border border-transparent px-2 py-1.5 text-left transition-colors hover:border-ui-border hover:bg-ui-inset"
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                  item.done
                    ? 'border-black bg-[#FFDD3E] text-black shadow-[1.5px_1.5px_0px_#000]'
                    : 'border-ui-border-strong bg-ui-inset'
                }`}
              >
                {item.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
              </span>
              <span
                className={`text-[13px] font-medium leading-snug ${
                  item.done ? 'text-ui-subtle line-through' : 'text-ui-text'
                }`}
              >
                {item.text}
              </span>
            </button>
          ))
        )}
      </div>

      {/* Quick inline add */}
      <form onSubmit={handleAddItem} className="flex items-center gap-1.5 pt-0.5">
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add task..."
          className="h-9 flex-1 rounded-full border border-ui-border-strong bg-ui-inset px-3.5 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
        />
        <button
          type="submit"
          aria-label="Add checklist item"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000] transition hover:bg-[#FDD34D] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
        >
          <Plus className="h-4 w-4 stroke-[2.75]" />
        </button>
      </form>
    </div>
  );
}
