import { Expand, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { ShowcaseGalleryItem } from '../data/showcaseTemplates';
import { cn } from '../lib/utils';

interface DemoPhotoGalleryProps {
  items: ReadonlyArray<ShowcaseGalleryItem>;
  title?: string;
  subtitle?: string;
  dark?: boolean;
  isMobile?: boolean;
}

/**
 * Reusable 4-photo Bento gallery with thumbnail switcher and lightbox expand.
 * Always renders all 4 distinct <img> tags with loading="lazy".
 */
export function DemoPhotoGallery({
  items,
  title = '实拍视觉与场景画廊',
  subtitle = '点击任意图片放大预览，感受真实品牌质感与细节层次',
  dark = false,
  isMobile = false,
}: DemoPhotoGalleryProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  if (!items || items.length === 0) return null;
  const active = items[activeIdx] ?? items[0]!;

  return (
    <div
      className={cn(
        'px-6 sm:px-10 py-10 border-t',
        dark ? 'border-white/10 bg-white/[0.02]' : 'border-slate-200/70 bg-black/[0.015]'
      )}
    >
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p
              className={cn(
                'text-[10px] font-semibold tracking-[0.22em] uppercase',
                dark ? 'text-white/50' : 'text-slate-400'
              )}
            >
              VISUAL GALLERY · {items.length} SHOTS
            </p>
            <h4
              className={cn(
                'text-lg font-semibold mt-1',
                dark ? 'text-white' : 'text-slate-900'
              )}
            >
              {title}
            </h4>
          </div>
          <p className={cn('text-xs', dark ? 'text-white/55' : 'text-slate-500')}>
            {subtitle}
          </p>
        </div>

        {/* Active Spotlight Frame */}
        <div className="relative aspect-[16/8.5] w-full overflow-hidden rounded-2xl border border-black/10 group cursor-zoom-in bg-slate-900/10" onClick={() => setLightboxIdx(activeIdx)}>
          <img
            src={active.src}
            alt={active.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3 text-white">
            <div>
              <span className="inline-block rounded-full bg-white/20 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-medium mb-1">
                {active.tag}
              </span>
              <p className="text-sm font-medium">{active.title}</p>
            </div>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/45 backdrop-blur-sm border border-white/20">
              <Expand className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>

        {/* 4-Photo Bento Thumbnail Row (renders all 4 unique <img> elements) */}
        <div className={cn('grid gap-3', isMobile ? 'grid-cols-2' : 'grid-cols-4')}>
          {items.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={item.src}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={cn(
                  'group relative aspect-[16/10] overflow-hidden rounded-xl border text-left transition-all',
                  isActive
                    ? dark
                      ? 'border-white ring-2 ring-white/25'
                      : 'border-slate-900 ring-2 ring-slate-900/15'
                    : dark
                      ? 'border-white/10 opacity-75 hover:opacity-100'
                      : 'border-slate-200 opacity-85 hover:opacity-100'
                )}
              >
                <img
                  src={item.src}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute bottom-2 left-2 right-2 text-white">
                  <p className="text-[9px] uppercase tracking-wider text-white/75 truncate">
                    {item.tag}
                  </p>
                  <p className="text-[10.5px] font-medium truncate">{item.title}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Full-View Lightbox */}
      {lightboxIdx !== null && items[lightboxIdx] && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/88 backdrop-blur-sm p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div className="relative max-w-5xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="关闭大图"
              className="absolute -top-11 right-0 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            <img
              src={items[lightboxIdx]!.src}
              alt={items[lightboxIdx]!.title}
              className="max-h-[82vh] w-full rounded-2xl object-contain bg-black"
            />
            <div className="mt-3 flex items-center justify-between text-xs text-white/85 px-1">
              <span>
                {items[lightboxIdx]!.tag} · {items[lightboxIdx]!.title}
              </span>
              <span className="font-mono text-white/50">
                {lightboxIdx + 1} / {items.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DemoFooterStrip({
  brand,
  dark = false,
  note = 'Quark Multi-Agent 生成示意 · 支持一键克隆 Prompt 并直连云端数据存储',
}: {
  brand: string;
  dark?: boolean;
  note?: string;
}) {
  return (
    <div
      className={cn(
        'px-6 sm:px-10 py-7 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]',
        dark
          ? 'border-white/10 bg-black/30 text-white/55'
          : 'border-slate-200/80 bg-black/[0.025] text-slate-500'
      )}
    >
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-3.5 w-3.5 opacity-80" />
        <span className={cn('font-semibold', dark ? 'text-white/85' : 'text-slate-700')}>
          {brand}
        </span>
        <span>·</span>
        <span>{note}</span>
      </div>
      <div className="flex items-center gap-4 opacity-80">
        <span>隐私合规</span>
        <span>服务保障</span>
        <span>FAQ</span>
      </div>
    </div>
  );
}
