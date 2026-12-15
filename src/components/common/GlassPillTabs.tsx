import type { ReactNode } from 'react';
import { GlassLens } from '../liquid-glass';

export interface PillTabOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
}

interface GlassPillTabsProps<T extends string> {
  options: readonly PillTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

export function GlassPillTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  fullWidth = false,
  className = '',
}: GlassPillTabsProps<T>) {
  const itemHeight = size === 'sm' ? 'h-8 px-3.5 text-[11px]' : 'h-9 px-4 text-xs';

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      data-glass-host=""
      className={`relative isolate ${
        fullWidth ? 'flex w-full' : 'inline-flex'
      } items-center gap-1 rounded-full border border-ui-border-strong bg-ui-inset p-1 ${className}`}
    >
      <GlassLens value={value} />
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            data-glass-tab-selected={selected ? 'true' : undefined}
            onClick={() => onChange(opt.value)}
            className={`relative ${
              fullWidth ? 'flex-1' : 'shrink-0'
            } inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full font-bold whitespace-nowrap outline-none select-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#FFDD3E] ${itemHeight} ${
              selected ? 'text-black' : 'text-ui-muted hover:text-ui-text'
            }`}
          >
            {selected && (
              <span
                aria-hidden
                data-glass-highlight=""
                className="absolute inset-0 rounded-full border border-black bg-[#FFDD3E] shadow-[1.5px_1.5px_0px_#000]"
              />
            )}
            {opt.icon && (
              <span className="relative z-20 flex shrink-0">{opt.icon}</span>
            )}
            <span className="relative z-20">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
