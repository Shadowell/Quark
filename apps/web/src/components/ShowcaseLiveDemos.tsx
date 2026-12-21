import {
  CheckCircle2,
  Database,
  Plus,
  QrCode,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type { ShowcasePreviewId } from '../data/showcaseTemplates';
import { cn } from '../lib/utils';
import {
  FlowCrmDemo,
  KineticDeskStoreDemo,
  NordicBrewStoreDemo,
  OmniErpDemo,
  OpsDeskDemo,
  VeloStoreDemo,
} from './ShowcaseExtraDemos';

/* ───────────────────── 1. MAISON NOIR ───────────────────── */
const NOIR_EDITIONS = [
  {
    id: '50ml',
    label: '50ml Extrait',
    concentration: '32% 香精浓度',
    price: 1680,
    desc: '经典方瓶旅行尺寸，手工黑曜木瓶盖与独立棉纸封套。适合日常随身与初遇 N°09。',
  },
  {
    id: '100ml',
    label: '100ml Extrait',
    concentration: '32% 香精浓度',
    price: 2580,
    desc: '巴黎工坊标准典藏容量，厚底水晶折射午后光影，瓶身支持免费两位字母手工烫印。',
  },
  {
    id: 'coffret',
    label: '巴黎沙龙典藏礼盒',
    concentration: '38% 限量原精',
    price: 4980,
    desc: '含 100ml 原精正装、15ml 雾化随行管及大师签名编号卡，仅在巴黎/上海沙龙限量发售。',
  },
];

function MaisonNoirDemo({ isMobile }: { isMobile: boolean }) {
  const [editionId, setEditionId] = useState('100ml');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('上海 · 静安私邸');
  const [receipt, setReceipt] = useState<string | null>(null);

  const edition = NOIR_EDITIONS.find((e) => e.id === editionId) ?? NOIR_EDITIONS[1]!;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setReceipt(`MN-${Math.random().toString(36).slice(2, 7).toUpperCase()}`);
  };

  return (
    <div className="bg-[#FAF9F6] text-[#111110] font-sans">
      {/* Sticky Minimal Nav */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-3.5 bg-[#FAF9F6]/85 backdrop-blur-md border-b border-stone-200/70">
        <span className="font-editorial text-sm tracking-[0.2em]">MAISON NOIR</span>
        {!isMobile && (
          <div className="flex items-center gap-6 text-[11px] tracking-[0.2em] uppercase text-stone-500">
            <span>香调叙事</span>
            <span>典藏规格</span>
            <span>私人沙龙</span>
          </div>
        )}
        <span className="text-[10px] tracking-[0.22em] uppercase border border-stone-900 px-3 py-1">
          N°09
        </span>
      </div>

      {/* Full-Bleed B&W Hero */}
      <div className="relative min-h-[420px] flex items-center overflow-hidden bg-stone-900">
        <img
          src="/showcase/luxury.jpg"
          alt="MAISON NOIR"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
        <div className="relative px-8 sm:px-14 py-16 text-white max-w-xl">
          <p className="text-[10px] tracking-[0.34em] uppercase text-white/75 mb-4">
            N°09 · PARIS · EXTRAIT DE PARFUM
          </p>
          <h2 className="font-editorial text-4xl sm:text-5xl tracking-[0.06em] leading-[1.08] font-medium">
            MAISON NOIR
          </h2>
          <p className="mt-5 text-sm text-white/80 leading-relaxed max-w-md font-light">
            当冷杉与白麝香在石膏墙面折射出第一缕光线，时间停止于巴黎左岸的安静午后。
          </p>
          <div className="mt-8 flex items-center gap-4">
            <span className="border border-white/75 px-6 py-2.5 text-[10.5px] tracking-[0.24em] uppercase backdrop-blur-xs">
              EXPLORE N°09
            </span>
          </div>
        </div>
      </div>

      {/* Olfactory Pyramid */}
      <div className="px-6 sm:px-12 py-14 border-b border-stone-200/80">
        <p className="text-center text-[10px] tracking-[0.3em] uppercase text-stone-400">
          OLFACTORY ARCHITECTURE
        </p>
        <h3 className="font-editorial text-2xl sm:text-3xl text-center mt-2 tracking-wide">
          三幕香调金字塔
        </h3>
        <div className={cn('mt-10 grid gap-8', isMobile ? 'grid-cols-1' : 'grid-cols-3')}>
          {[
            { stage: 'TOP NOTE · 前调', title: '佛手柑与冷杉叶', desc: '清冽微苦的矿物质气息，宛如清晨石材表面凝结的露水。' },
            { stage: 'HEART NOTE · 中调', title: '晚香玉与白鸢尾', desc: '丝绒质感的花瓣包裹干燥雪松，克制却具备穿透力。' },
            { stage: 'BASE NOTE · 尾调', title: '琥珀与白麝香', desc: '长达 14 小时的温润贴肤余韵，沉淀出静奢底色。' },
          ].map((note) => (
            <div key={note.stage} className="border-t border-stone-300 pt-5">
              <p className="text-[10px] tracking-[0.22em] text-stone-400">{note.stage}</p>
              <p className="font-editorial text-lg mt-2 text-stone-900">{note.title}</p>
              <p className="mt-2 text-xs text-stone-500 leading-relaxed">{note.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Edition Switcher */}
      <div className="px-6 sm:px-12 py-14 border-b border-stone-200/80 bg-white">
        <div className={cn('grid gap-10 items-center', isMobile ? 'grid-cols-1' : 'grid-cols-2')}>
          <div className="space-y-4">
            <p className="text-[10px] tracking-[0.3em] uppercase text-stone-400">
              SELECT EDITION
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl tracking-wide">典藏规格切换</h3>
            <div className="flex flex-wrap gap-2 pt-2">
              {NOIR_EDITIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEditionId(item.id)}
                  className={cn(
                    'border px-3.5 py-2 text-xs tracking-wide transition',
                    item.id === editionId
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-300 text-stone-600 hover:border-stone-700'
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pt-3 border-t border-stone-200 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs tracking-[0.16em] uppercase text-stone-500">
                  {edition.concentration}
                </span>
                <span className="font-editorial text-2xl text-stone-900 tabular-nums">
                  ¥{edition.price.toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">{edition.desc}</p>
            </div>
          </div>

          <div className="aspect-[4/3] overflow-hidden border border-stone-200 bg-stone-100">
            <img
              src="/showcase/luxury.jpg"
              alt={edition.label}
              className="h-full w-full object-cover object-right"
            />
          </div>
        </div>
      </div>

      {/* Private Salon Reservation */}
      <div className="px-6 sm:px-12 py-14 max-w-2xl mx-auto">
        <p className="text-center text-[10px] tracking-[0.3em] uppercase text-stone-400">
          PRIVATE SALON
        </p>
        <h3 className="font-editorial text-2xl text-center mt-2">私人品香沙龙预约</h3>
        <p className="text-center text-xs text-stone-500 mt-1.5 mb-7">
          演示表单：提交后即时生成回执（真实发布应用将直存 Cloud PG <code className="font-mono">salon_bookings</code>）
        </p>

        {receipt ? (
          <div className="border border-stone-900 bg-white p-6 text-center space-y-2">
            <CheckCircle2 className="h-6 w-6 mx-auto text-stone-900" />
            <p className="font-editorial text-lg">预约已确认 · {receipt}</p>
            <p className="text-xs text-stone-500">
              已为 {name} 预留「{city}」品香席位（{edition.label}）
            </p>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="mt-2 text-[11px] tracking-[0.2em] uppercase underline text-stone-600"
            >
              重新预约
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3 bg-white border border-stone-200 p-6">
            <div className={cn('grid gap-3', isMobile ? 'grid-cols-1' : 'grid-cols-2')}>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="您的姓名"
                className="h-10 border border-stone-300 px-3 text-xs focus:border-stone-900 focus:outline-none"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="联系邮箱"
                className="h-10 border border-stone-300 px-3 text-xs focus:border-stone-900 focus:outline-none"
              />
            </div>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-10 w-full border border-stone-300 bg-white px-3 text-xs focus:border-stone-900 focus:outline-none"
            >
              <option>上海 · 静安私邸</option>
              <option>巴黎 · 玛黑区工坊</option>
              <option>东京 · 南青山空间</option>
            </select>
            <button
              type="submit"
              className="h-10 w-full bg-stone-900 text-white text-[11px] tracking-[0.24em] uppercase hover:bg-stone-800 transition"
            >
              提交预约 · {edition.label}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* ───────────────────── 2. AURA 15 Ultra ───────────────────── */
const AURA_FINISHES = [
  { id: 'titanium', label: '原色钛', swatch: '#A79986', glow: 'from-[#3A2F24]' },
  { id: 'ceramic', label: '釉白陶瓷', swatch: '#EFECE6', glow: 'from-[#2F2A26]' },
  { id: 'obsidian', label: '曜石黑', swatch: '#1C1C1E', glow: 'from-[#101012]' },
];
const AURA_STORAGES = [
  { id: '512GB', label: '512GB', delta: 0 },
  { id: '1TB', label: '1TB', delta: 1000 },
];

function AuraFlagshipDemo({ isMobile }: { isMobile: boolean }) {
  const [finishId, setFinishId] = useState('titanium');
  const [storageId, setStorageId] = useState('512GB');
  const [phone, setPhone] = useState('');
  const [done, setDone] = useState(false);

  const finish = AURA_FINISHES.find((f) => f.id === finishId) ?? AURA_FINISHES[0]!;
  const storage = AURA_STORAGES.find((s) => s.id === storageId) ?? AURA_STORAGES[0]!;
  const price = 6999 + storage.delta;

  return (
    <div className="bg-[#0E0A07] text-[#F8F5F0]">
      <div className="relative min-h-[390px] flex items-center overflow-hidden bg-[#18120C]">
        <img
          src="/showcase/flagship.jpg"
          alt="AURA 15 Ultra"
          className="absolute inset-0 h-full w-full object-cover object-[72%_28%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0E0A07]/92 via-[#0E0A07]/50 to-transparent" />
        <div className="relative px-8 sm:px-14 py-16 max-w-xl">
          <p className="text-[10.5px] font-semibold tracking-[0.26em] uppercase text-amber-200/85">
            2026 OPTICAL FLAGSHIP
          </p>
          <h2 className="mt-2 text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.06]">
            AURA 15 <span className="font-light text-amber-100/80">Ultra</span>
          </h2>
          <p className="mt-4 text-sm text-stone-300 leading-relaxed max-w-md">
            一体锻造钛金属机身与 1 英寸可变光圈主摄，将暗光雕塑感装进口袋。
          </p>
        </div>
      </div>

      {/* Oversized Spec Band */}
      <div className={cn('grid border-y border-white/10 divide-white/10', isMobile ? 'grid-cols-1 divide-y' : 'grid-cols-3 divide-x')}>
        {[
          { value: '1"', label: '可变光圈光学主摄' },
          { value: '5800mAh', label: '硅碳负极超薄电池' },
          { value: '120W', label: '极速有线闪充' },
        ].map((s) => (
          <div key={s.label} className="py-10 px-6 text-center">
            <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-amber-100 tabular-nums">
              {s.value}
            </p>
            <p className="mt-1.5 text-xs text-stone-400">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Interactive Finish & Storage Configurator */}
      <div className="px-6 sm:px-12 py-12 max-w-4xl mx-auto">
        <div className={cn('grid gap-8 items-center', isMobile ? 'grid-cols-1' : 'grid-cols-2')}>
          <div className={cn('relative aspect-[16/11] rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-br to-[#0E0A07]', finish.glow)}>
            <img
              src="/showcase/flagship.jpg"
              alt={finish.label}
              className={cn(
                'h-full w-full object-cover object-[70%_25%] transition-all duration-500',
                finish.id === 'obsidian' && 'brightness-75 contrast-125 saturate-50',
                finish.id === 'ceramic' && 'brightness-110 saturate-50'
              )}
            />
            <span className="absolute bottom-3 left-3 rounded-full bg-black/55 backdrop-blur-sm px-3 py-1 text-[11px] text-amber-100 border border-white/15">
              {finish.label} · {storage.label}
            </span>
          </div>

          <div className="space-y-5">
            <div>
              <p className="text-xs text-stone-400 mb-2.5">选择机身材质配色</p>
              <div className="flex flex-wrap gap-2">
                {AURA_FINISHES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFinishId(f.id)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition',
                      f.id === finishId
                        ? 'border-amber-300/80 bg-white/10 text-white'
                        : 'border-white/15 text-stone-300 hover:border-white/35'
                    )}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/30"
                      style={{ backgroundColor: f.swatch }}
                    />
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs text-stone-400 mb-2.5">选择存储容量</p>
              <div className="flex gap-2">
                {AURA_STORAGES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStorageId(s.id)}
                    className={cn(
                      'flex-1 rounded-xl border py-2.5 text-xs font-medium transition tabular-nums',
                      s.id === storageId
                        ? 'border-amber-300/80 bg-amber-200/15 text-amber-100'
                        : 'border-white/15 text-stone-300 hover:border-white/35'
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-white/10 pt-4">
              <div className="flex items-baseline justify-between mb-3">
                <span className="text-xs text-stone-400">首销预估售价</span>
                <span className="text-2xl font-semibold text-white tabular-nums">
                  ¥{price.toLocaleString()}
                </span>
              </div>

              {done ? (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-xs text-emerald-200 flex items-center justify-between">
                  <span>已登记 {finish.label} {storage.label} 首销预约</span>
                  <button
                    type="button"
                    onClick={() => setDone(false)}
                    className="underline text-emerald-300"
                  >
                    修改
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (phone.trim()) setDone(true);
                  }}
                  className="flex gap-2"
                >
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="输入手机号登记首销"
                    className="h-10 min-w-0 flex-1 rounded-xl border border-white/20 bg-white/5 px-3 text-xs text-white placeholder:text-stone-500 focus:border-amber-300 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 shrink-0 rounded-xl bg-amber-200 px-5 text-xs font-semibold text-stone-950 hover:bg-amber-100 transition"
                  >
                    立即预约
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────── 3. AERO P9 ───────────────────── */
const AERO_TRIMS = [
  { id: 'rwd', label: '后驱长续航', range: '850km', accel: '5.1s', price: 239900, desc: '单电机高效电驱，全域 800V 碳化硅平台，长途无忧。' },
  { id: 'awd', label: '四驱性能版', range: '760km', accel: '2.8s', price: 279900, desc: '双电机智能扭矩矢量控制，配备可变空气悬架与赛道模式。' },
  { id: 'max', label: '激光雷达 Max', range: '810km', accel: '3.2s', price: 299900, desc: '双颗激光雷达与高算力芯片，全场景城区领航辅助驾驶。' },
];

function AeroEvDemo({ isMobile }: { isMobile: boolean }) {
  const [trimId, setTrimId] = useState('max');
  const [city, setCity] = useState('上海 · 陆家嘴中心');
  const [name, setName] = useState('');
  const [booked, setBooked] = useState(false);

  const trim = AERO_TRIMS.find((t) => t.id === trimId) ?? AERO_TRIMS[2]!;

  return (
    <div className="bg-[#080C12] text-slate-100">
      <div className="relative min-h-[390px] flex items-center overflow-hidden">
        <img
          src="/showcase/ev.jpg"
          alt="AERO P9"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080C12]/90 via-[#080C12]/50 to-transparent" />
        <div className="relative px-8 sm:px-14 py-16 max-w-xl">
          <p className="text-[10.5px] font-medium tracking-[0.26em] uppercase text-sky-300">
            0.192 Cd · 全域智能驾驶
          </p>
          <h2 className="mt-2 text-4xl sm:text-5xl font-semibold tracking-[0.04em]">AERO P9</h2>
          <p className="mt-3 text-sm text-slate-300 max-w-md leading-relaxed">
            以风洞雕塑流体比例，定义下一代长续航纯电轿跑。
          </p>
        </div>
      </div>

      {/* Sharp Spec Strip */}
      <div className={cn('grid border-y border-white/10 divide-white/10 bg-[#0B1018]', isMobile ? 'grid-cols-1 divide-y' : 'grid-cols-3 divide-x')}>
        {[
          { val: '0.192 Cd', label: '量产极低风阻系数' },
          { val: trim.accel, label: '0–100km/h 加速时间' },
          { val: trim.range, label: 'CLTC 综合续航里程' },
        ].map((item) => (
          <div key={item.label} className="py-8 px-6 text-center">
            <p className="text-3xl font-semibold text-white tracking-tight tabular-nums">
              {item.val}
            </p>
            <p className="text-xs text-slate-400 mt-1">{item.label}</p>
          </div>
        ))}
      </div>

      {/* Interactive Trim Configurator */}
      <div className="px-6 sm:px-12 py-12 max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-white">选择车型版本</h3>
          <div className="flex flex-wrap gap-2">
            {AERO_TRIMS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTrimId(t.id)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-medium transition',
                  t.id === trimId
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-white/15 text-slate-300 hover:border-white/35'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111824] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-base font-semibold text-white">{trim.label}</p>
            <p className="text-xs text-slate-400 max-w-md">{trim.desc}</p>
          </div>
          <div className="sm:text-right shrink-0">
            <p className="text-2xl font-semibold text-white tabular-nums">
              ¥{trim.price.toLocaleString()}
            </p>
            <p className="text-[11px] text-sky-300 tabular-nums mt-0.5">
              {trim.range} · {trim.accel} 破百
            </p>
          </div>
        </div>

        {/* Test Drive Form */}
        <div className="rounded-2xl border border-white/10 bg-[#0D131E] p-5">
          <p className="text-sm font-semibold text-white mb-3">预约全国体验中心试驾</p>
          {booked ? (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
              <span>已为 {name} 安排「{city}」试驾 {trim.label}</span>
              <button type="button" onClick={() => setBooked(false)} className="underline">
                重新预约
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) setBooked(true);
              }}
              className={cn('grid gap-2.5', isMobile ? 'grid-cols-1' : 'grid-cols-3')}
            >
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="您的姓名"
                className="h-10 rounded-lg border border-white/15 bg-white/5 px-3 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-10 rounded-lg border border-white/15 bg-[#111824] px-3 text-xs text-white focus:border-sky-400 focus:outline-none"
              >
                <option>上海 · 陆家嘴中心</option>
                <option>北京 · 三里屯空间</option>
                <option>深圳 · 南山旗舰中心</option>
              </select>
              <button
                type="submit"
                className="h-10 rounded-lg bg-sky-500 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition"
              >
                立即预约试驾
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────── 4. APEX 8K PRO ───────────────────── */
const APEX_COMBOS = [
  {
    id: 'std',
    label: '标准单机',
    price: 36999,
    items: ['APEX 8K 主机 × 1', '三轴电影云台相机 × 1', '智能电池 × 1', '专业手提防护箱 × 1'],
  },
  {
    id: 'fly',
    label: '畅飞套装',
    price: 45999,
    items: ['标准单机全部内容', '高能飞行电池 × 3', '双路快充管家 × 1', '高速 ND 滤镜组 × 4'],
  },
  {
    id: 'cinema',
    label: '电影大师版',
    price: 62999,
    items: ['畅飞套装全部内容', '8K RAW 2TB 固态模块 × 2', '双控导演高亮监视器 × 1', '跟焦手轮套件 × 1'],
  },
];

function ApexDroneDemo({ isMobile }: { isMobile: boolean }) {
  const [comboId, setComboId] = useState('cinema');
  const [studio, setStudio] = useState('');
  const [sent, setSent] = useState(false);

  const combo = APEX_COMBOS.find((c) => c.id === comboId) ?? APEX_COMBOS[2]!;

  return (
    <div className="bg-[#070A10] text-slate-100">
      <div className="relative min-h-[390px] flex items-center overflow-hidden">
        <img
          src="/showcase/drone.jpg"
          alt="APEX 8K PRO"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070A10]/90 via-[#070A10]/45 to-transparent" />
        <div className="relative px-8 sm:px-14 py-16 max-w-xl">
          <p className="text-[10.5px] tracking-[0.24em] uppercase text-[#D6B882]">
            PRO CINEMA · MASTER AERIAL
          </p>
          <h2 className="mt-2 text-4xl sm:text-5xl font-semibold tracking-[0.04em]">
            APEX 8K <span className="font-light text-[#D6B882] tracking-[0.14em]">PRO</span>
          </h2>
          <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-md">
            全画幅航拍传感器配合碳纤维三轴云台，把院线级镜头带上云端。
          </p>
        </div>
      </div>

      {/* Spec Band */}
      <div className={cn('grid border-y border-[#D6B882]/20 divide-[#D6B882]/15 bg-[#0C101A]', isMobile ? 'grid-cols-1 divide-y' : 'grid-cols-3 divide-x')}>
        {[
          { val: '8K 120fps', label: 'ProRes RAW 内录' },
          { val: '46 min', label: '单块电池最长续航' },
          { val: '20 km', label: '低延迟远距图传' },
        ].map((s) => (
          <div key={s.label} className="py-8 px-6 text-center">
            <p className="text-2xl sm:text-3xl font-semibold text-[#D6B882] tabular-nums">{s.val}</p>
            <p className="text-xs text-slate-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Interactive Combo Switcher */}
      <div className="px-6 sm:px-12 py-12 max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap gap-2">
          {APEX_COMBOS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setComboId(c.id)}
              className={cn(
                'rounded-lg border px-4 py-2 text-xs font-medium transition',
                c.id === comboId
                  ? 'border-[#D6B882] bg-[#D6B882]/15 text-[#E8CFA1]'
                  : 'border-white/15 text-slate-300 hover:border-white/35'
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-[#D6B882]/25 bg-[#101522] p-6">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-white/10">
            <span className="text-base font-semibold text-white">{combo.label} 包装清单</span>
            <span className="text-2xl font-semibold text-[#D6B882] tabular-nums">
              ¥{combo.price.toLocaleString()}
            </span>
          </div>
          <div className={cn('mt-4 grid gap-2.5', isMobile ? 'grid-cols-1' : 'grid-cols-2')}>
            {combo.items.map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs text-slate-200">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#D6B882] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {sent ? (
          <div className="rounded-xl border border-[#D6B882]/40 bg-[#D6B882]/10 px-4 py-3 text-xs text-[#E8CFA1] flex items-center justify-between">
            <span>已收到「{studio}」对 {combo.label} 的飞行体验 RSVP</span>
            <button type="button" onClick={() => setSent(false)} className="underline">
              修改
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (studio.trim()) setSent(true);
            }}
            className="flex gap-2"
          >
            <input
              required
              value={studio}
              onChange={(e) => setStudio(e.target.value)}
              placeholder="影视团队 / 工作室名称"
              className="h-10 min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-3 text-xs text-white focus:border-[#D6B882] focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 shrink-0 rounded-xl bg-[#D6B882] px-5 text-xs font-semibold text-[#070A10] hover:bg-[#E5CA99] transition"
            >
              预约飞行体验
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* ───────────────────── 5. 配料君 ───────────────────── */
const FOODS = [
  {
    id: 'milk',
    label: '纯牛奶',
    score: 97,
    grade: 'A+',
    tone: '#059669',
    summary: '配料极其纯粹，仅生牛乳单一来源，无任何添加剂。',
    tags: [
      { label: '生牛乳', level: '1 级 · 优选', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
      { label: '0 蔗糖', level: '健康友好', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
      { label: '0 防腐剂', level: '安心', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
    ],
    warning: '无营养风险提醒，适合日常全年龄段饮用。',
  },
  {
    id: 'soda',
    label: '碳酸饮料',
    score: 83,
    grade: 'B',
    tone: '#D97706',
    summary: '无糖配方控制了热量，但含人工甜味剂与酸度调节剂。',
    tags: [
      { label: '水', level: '1 级 · 基础', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
      { label: '磷酸', level: '3 级 · 注意', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
      { label: '阿斯巴甜', level: '4 级 · 适量', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
      { label: '焦糖色', level: '2 级 · 常规', cls: 'bg-slate-50 text-slate-600 border-slate-200' },
    ],
    warning: '建议控制饮用频率，避免空腹或替代日常饮水。',
  },
  {
    id: 'chips',
    label: '膨化薯片',
    score: 71,
    grade: 'C',
    tone: '#E11D48',
    summary: '油炸高钠配方，含多种增味剂与饱和脂肪，需留意摄入量。',
    tags: [
      { label: '马铃薯', level: '1 级 · 原料', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
      { label: '棕榈油', level: '4 级 · 高脂', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
      { label: '谷氨酸钠', level: '3 级 · 增味', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
      { label: '高钠 620mg', level: '5 级 · 警惕', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    ],
    warning: '每 100g 钠含量占每日推荐值 31%，建议分享食用。',
  },
];

function PeiliaojunDemo({ isMobile }: { isMobile: boolean }) {
  const [foodId, setFoodId] = useState('milk');
  const food = FOODS.find((f) => f.id === foodId) ?? FOODS[0]!;
  const radius = 46;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - food.score / 100);

  return (
    <div className="bg-[#F7FEFA] text-slate-900">
      <div className="px-6 sm:px-12 py-12 bg-gradient-to-br from-[#ECFDF5] via-[#F7FEFA] to-[#D1FAE5]/60 border-b border-emerald-100">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-emerald-200 px-3 py-1 text-[11px] font-medium text-emerald-700">
            <Sparkles className="h-3 w-3" />
            AI 食品配料解析 · 5 级风险分级
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl mt-4 text-slate-900">
            配料君 · 看懂每一口成分
          </h2>
          <p className="mt-2.5 text-sm text-emerald-900/70 max-w-lg mx-auto">
            点击下方 3 款示例食品，实时体验动态评分环、风险分级标签与透明评分算法。
          </p>
        </div>
      </div>

      <div className="px-6 sm:px-12 py-12 max-w-4xl mx-auto space-y-6">
        {/* Interactive Food Switcher */}
        <div className="flex flex-wrap justify-center gap-2">
          {FOODS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFoodId(f.id)}
              className={cn(
                'rounded-full border px-4 py-2 text-xs font-semibold transition tabular-nums',
                f.id === foodId
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-emerald-200 bg-white text-slate-700 hover:border-emerald-400'
              )}
            >
              {f.label} · {f.score}分
            </button>
          ))}
        </div>

        {/* Report Card */}
        <div className={cn('rounded-2xl border border-emerald-200/80 bg-white p-6 sm:p-8 shadow-sm grid gap-6 items-center', isMobile ? 'grid-cols-1' : 'grid-cols-[150px_1fr]')}>
          <div className="relative h-32 w-32 mx-auto">
            <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
              <circle cx="56" cy="56" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="8" />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={food.tone}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold tabular-nums" style={{ color: food.tone }}>
                {food.score}
              </span>
              <span className="text-[11px] font-medium text-slate-500">评级 {food.grade}</span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-slate-900">{food.label} · 配料解析报告</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{food.summary}</p>
            <div className="flex flex-wrap gap-2">
              {food.tags.map((tag) => (
                <span
                  key={tag.label}
                  className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium', tag.cls)}
                >
                  {tag.label}
                  <span className="opacity-70">· {tag.level}</span>
                </span>
              ))}
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs text-slate-600">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
              <span>{food.warning}</span>
            </div>
          </div>
        </div>

        {/* Formula & WeChat CTA */}
        <div className={cn('grid gap-4', isMobile ? 'grid-cols-1' : 'grid-cols-2')}>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-800 mb-2">透明评分公式</p>
            <p className="font-mono text-[11px] text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">
              Score = 100 - 添加剂风险扣分 - 高糖/高钠/高脂修正
            </p>
            <p className="mt-2 text-[11px] text-slate-500 leading-relaxed">
              依据国家食品添加剂使用标准公开映射，无商业赞助加权。
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-600 p-5 text-white flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">微信扫码体验小程序</p>
              <p className="text-[11px] text-emerald-100 mt-1">打开超市货架拍一拍即刻出分</p>
            </div>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700">
              <QrCode className="h-7 w-7" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────── 6. Ledger ───────────────────── */
interface TxRow {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
}

const INITIAL_TXS: TxRow[] = [
  { id: '1', title: '12 月薪资入账', amount: 14800, type: 'income', category: '薪资' },
  { id: '2', title: '云端服务器月付', amount: 280, type: 'expense', category: '订阅' },
  { id: '3', title: '精品手冲与简餐', amount: 120, type: 'expense', category: '餐饮' },
  { id: '4', title: '公寓房租', amount: 5200, type: 'expense', category: '居住' },
  { id: '5', title: '地铁与打车出行', amount: 780, type: 'expense', category: '出行' },
];

function LedgerDemo({ isMobile }: { isMobile: boolean }) {
  const [txs, setTxs] = useState<TxRow[]>(INITIAL_TXS);
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');

  const totals = useMemo(() => {
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, balance: income - expense };
  }, [txs]);

  const visible = filter === 'all' ? txs : txs.filter((t) => t.type === filter);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !Number.isFinite(num) || num <= 0) return;
    setTxs((prev) => [
      { id: String(Date.now()), title: title.trim(), amount: num, type, category: type === 'income' ? '收入' : '日常' },
      ...prev,
    ]);
    setTitle('');
    setAmount('');
  };

  return (
    <div className="bg-[#F8FAFC] text-slate-900 p-6 sm:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Ledger 云端收支看板</h2>
            <p className="text-xs text-slate-500 mt-0.5">交互演示：试试在下方「模拟记一笔」，结余实时重算</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-1 text-[11px] font-medium text-blue-700">
            <Database className="h-3 w-3" />
            Cloud PG · transactions
          </span>
        </div>

        {/* KPI Cards */}
        <div className={cn('grid gap-3', isMobile ? 'grid-cols-1' : 'grid-cols-3')}>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-400">本月结余</p>
            <p className="text-2xl font-semibold tabular-nums mt-1 text-slate-900">
              ¥{totals.balance.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-400">总收入</p>
            <p className="text-2xl font-semibold tabular-nums mt-1 text-emerald-600">
              +¥{totals.income.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-400">总支出</p>
            <p className="text-2xl font-semibold tabular-nums mt-1 text-rose-500">
              -¥{totals.expense.toLocaleString()}
            </p>
          </div>
        </div>

        {/* 6-month Bar Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-700 mb-4">近 6 个月收支趋势</p>
          <div className="flex items-end justify-between gap-3 h-28">
            {[
              { m: '7月', inc: 74, exp: 42 },
              { m: '8月', inc: 82, exp: 48 },
              { m: '9月', inc: 68, exp: 38 },
              { m: '10月', inc: 90, exp: 52 },
              { m: '11月', inc: 76, exp: 44 },
              { m: '12月', inc: Math.min(100, Math.round((totals.income / 16000) * 100)), exp: Math.min(100, Math.round((totals.expense / 16000) * 100)) },
            ].map((bar) => (
              <div key={bar.m} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="flex items-end gap-1 h-20 w-full justify-center">
                  <div className="w-2.5 rounded-t bg-blue-600 transition-all" style={{ height: `${bar.inc}%` }} />
                  <div className="w-2.5 rounded-t bg-slate-300 transition-all" style={{ height: `${bar.exp}%` }} />
                </div>
                <span className="text-[10.5px] text-slate-400 tabular-nums">{bar.m}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Entry Form */}
        <form onSubmit={handleAdd} className={cn('rounded-2xl border border-slate-200 bg-white p-4 grid gap-2.5', isMobile ? 'grid-cols-1' : 'grid-cols-[1fr_110px_92px_auto]')}>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="模拟记一笔，如：晚餐 / 外快"
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs focus:border-blue-500 focus:outline-none"
          />
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="金额"
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs tabular-nums focus:border-blue-500 focus:outline-none"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'expense' | 'income')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs focus:border-blue-500 focus:outline-none"
          >
            <option value="expense">支出</option>
            <option value="income">收入</option>
          </select>
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            记一笔
          </button>
        </form>

        {/* Filter + List */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <span className="text-xs font-semibold text-slate-700">账目明细 ({visible.length})</span>
            <div className="flex gap-1">
              {[
                { id: 'all' as const, label: '全部' },
                { id: 'income' as const, label: '收入' },
                { id: 'expense' as const, label: '支出' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-[11px] font-medium transition',
                    filter === f.id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {visible.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 shrink-0">
                    {tx.category}
                  </span>
                  <span className="font-medium text-slate-800 truncate">{tx.title}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={cn(
                      'font-mono font-semibold tabular-nums',
                      tx.type === 'income' ? 'text-emerald-600' : 'text-slate-800'
                    )}
                  >
                    {tx.type === 'income' ? '+' : '-'}¥{tx.amount.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTxs((prev) => prev.filter((item) => item.id !== tx.id))}
                    className="text-slate-300 hover:text-rose-500 transition"
                    aria-label="删除"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ShowcaseLiveDemo({
  id,
  viewport,
}: {
  id: ShowcasePreviewId;
  viewport: 'desktop' | 'mobile';
}) {
  const isMobile = viewport === 'mobile';
  switch (id) {
    case 'maison_noir':
      return <MaisonNoirDemo isMobile={isMobile} />;
    case 'aura_15':
      return <AuraFlagshipDemo isMobile={isMobile} />;
    case 'aero_p9':
      return <AeroEvDemo isMobile={isMobile} />;
    case 'apex_8k':
      return <ApexDroneDemo isMobile={isMobile} />;
    case 'velo':
      return <VeloStoreDemo isMobile={isMobile} />;
    case 'nordic_brew':
      return <NordicBrewStoreDemo isMobile={isMobile} />;
    case 'kinetic':
      return <KineticDeskStoreDemo isMobile={isMobile} />;
    case 'omni_erp':
      return <OmniErpDemo isMobile={isMobile} />;
    case 'flow_crm':
      return <FlowCrmDemo isMobile={isMobile} />;
    case 'ops_desk':
      return <OpsDeskDemo isMobile={isMobile} />;
    case 'peiliaojun':
      return <PeiliaojunDemo isMobile={isMobile} />;
    case 'ledger':
      return <LedgerDemo isMobile={isMobile} />;
  }
}
