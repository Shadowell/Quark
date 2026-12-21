import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getSkinSpec, SKINS, type SkinId } from '../lib/skins';
import { cn } from '../lib/utils';

interface SkinPickerProps {
  skin: SkinId;
  onChange: (skin: SkinId) => void;
  compact?: boolean;
}

export function SkinPicker({ skin, onChange, compact = false }: SkinPickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = getSkinSpec(skin);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        title="切换全局页面皮肤"
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border skin-border skin-surface px-2.5 text-xs font-medium text-slate-700 transition hover:opacity-90 dark:text-slate-200"
      >
        <span className="flex items-center -space-x-1">
          {current.swatches.map((hex, i) => (
            <span
              key={i}
              className="h-3 w-3 rounded-full border border-black/15 dark:border-white/25"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
        {!compact && <span className="hidden sm:inline">{current.name}</span>}
        <ChevronDown className="h-3 w-3 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-52 rounded-xl border skin-border skin-surface p-1.5 shadow-xl z-50"
        >
          <p className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            界面皮肤
          </p>
          {SKINS.map((item) => {
            const active = item.id === skin;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onChange(item.id);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition',
                  active
                    ? 'skin-accent-soft font-medium'
                    : 'text-slate-700 hover:bg-black/5 dark:text-slate-200 dark:hover:bg-white/5'
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="flex items-center -space-x-1 shrink-0">
                    {item.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="h-3 w-3 rounded-full border border-black/15 dark:border-white/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  <span className="truncate">{item.name}</span>
                  <span className="text-[10px] opacity-60 shrink-0">
                    {item.isDark ? '暗' : '浅'}
                  </span>
                </span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
