import {
  ArrowRight,
  CheckCircle2,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { cn } from '../lib/utils';

/* ──────────────── 7. VELO E-Bike D2C Store ──────────────── */
const VELO_SIZES = [
  { id: 'S', label: 'S (158–170cm)' },
  { id: 'M', label: 'M (170–182cm)' },
  { id: 'L', label: 'L (182–195cm)' },
];
const VELO_BATTERIES = [
  { id: 'std', label: '标准 90km', delta: 0, weight: '12.4 kg' },
  { id: 'ext', label: '增程 140km', delta: 400, weight: '13.2 kg' },
];

export function VeloStoreDemo({ isMobile }: { isMobile: boolean }) {
  const [size, setSize] = useState('M');
  const [batteryId, setBatteryId] = useState('ext');
  const [cart, setCart] = useState<Array<{ id: string; label: string; qty: number; unit: number }>>([]);
  const [email, setEmail] = useState('');
  const [orderNo, setOrderNo] = useState<string | null>(null);

  const battery = VELO_BATTERIES.find((b) => b.id === batteryId) ?? VELO_BATTERIES[0]!;
  const unitPrice = 2290 + battery.delta;
  const total = cart.reduce((s, i) => s + i.qty * i.unit, 0);

  const addToCart = () => {
    const key = `${size}-${battery.id}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === key);
      if (existing) {
        return prev.map((i) => (i.id === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { id: key, label: `VELO C1 · ${size} · ${battery.label}`, qty: 1, unit: unitPrice }];
    });
    setOrderNo(null);
  };

  return (
    <div className="bg-[#111113] text-zinc-100">
      <div className="relative min-h-[360px] flex items-center overflow-hidden bg-black">
        <img
          src="/showcase/velo.jpg"
          alt="VELO"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#111113]/92 via-[#111113]/52 to-transparent" />
        <div className="relative px-8 sm:px-14 py-14 max-w-lg">
          <p className="text-[10px] tracking-[0.26em] uppercase text-zinc-400">
            CARBON URBAN E-BIKE
          </p>
          <h2 className="mt-2 text-4xl sm:text-5xl font-semibold tracking-tight text-white">
            VELO C1
          </h2>
          <p className="mt-3 text-sm text-zinc-300 leading-relaxed">
            全碳纤维车架，隐形中置助力电机，仅 {battery.weight}。
          </p>
        </div>
      </div>

      <div className="px-6 sm:px-10 py-10 max-w-5xl mx-auto">
        <div className={cn('grid gap-8', isMobile ? 'grid-cols-1' : 'grid-cols-[1.2fr_0.9fr]')}>
          {/* Configurator */}
          <div className="space-y-5">
            <div>
              <p className="text-xs text-zinc-400 mb-2">车架尺码</p>
              <div className="flex flex-wrap gap-2">
                {VELO_SIZES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSize(s.id)}
                    className={cn(
                      'rounded-lg border px-3 py-2 text-xs transition',
                      size === s.id
                        ? 'border-white bg-white text-zinc-950 font-semibold'
                        : 'border-white/15 text-zinc-300 hover:border-white/35'
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs text-zinc-400 mb-2">续航电池包</p>
              <div className="grid grid-cols-2 gap-2.5">
                {VELO_BATTERIES.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBatteryId(b.id)}
                    className={cn(
                      'rounded-xl border p-3 text-left transition',
                      batteryId === b.id
                        ? 'border-white bg-white/10 text-white'
                        : 'border-white/15 text-zinc-400 hover:border-white/35'
                    )}
                  >
                    <p className="text-xs font-semibold text-white">{b.label}</p>
                    <p className="text-[11px] mt-1 tabular-nums">
                      {b.delta > 0 ? `+$${b.delta}` : '含标配'} · {b.weight}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <div>
                <p className="text-[11px] text-zinc-400">单车配置价（免国际运费）</p>
                <p className="text-2xl font-semibold text-white tabular-nums mt-0.5">
                  ${unitPrice.toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={addToCart}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                加入购物车
              </button>
            </div>
          </div>

          {/* Live Cart & Checkout */}
          <div className="rounded-2xl border border-white/12 bg-[#1A1A1E] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <ShoppingBag className="h-3.5 w-3.5" />
                购物车 ({cart.reduce((s, i) => s + i.qty, 0)})
              </span>
              <span className="font-mono text-sm font-semibold text-white tabular-nums">
                ${total.toLocaleString()}
              </span>
            </div>

            {orderNo ? (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-center space-y-1.5">
                <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-400" />
                <p className="text-xs font-semibold text-emerald-200">下单成功 · {orderNo}</p>
                <p className="text-[11px] text-emerald-300/80">确认邮件已模拟发送至 {email}</p>
              </div>
            ) : cart.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">
                点击左侧「加入购物车」体验结账流程
              </p>
            ) : (
              <>
                <div className="space-y-2">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-xs rounded-lg bg-white/5 px-3 py-2">
                      <span className="truncate text-zinc-200">{item.label}</span>
                      <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                        <button
                          type="button"
                          onClick={() =>
                            setCart((prev) =>
                              prev
                                .map((c) => (c.id === item.id ? { ...c, qty: c.qty - 1 } : c))
                                .filter((c) => c.qty > 0)
                            )
                          }
                          className="h-5 w-5 rounded bg-white/10 flex items-center justify-center"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCart((prev) =>
                              prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c))
                            )
                          }
                          className="h-5 w-5 rounded bg-white/10 flex items-center justify-center"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (email.trim()) {
                      setOrderNo(`VL-${Math.floor(10000 + Math.random() * 90000)}`);
                      setCart([]);
                    }
                  }}
                  className="space-y-2 pt-2 border-t border-white/10"
                >
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="收件确认邮箱"
                    className="h-9 w-full rounded-lg border border-white/15 bg-black/30 px-3 text-xs text-white focus:border-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 w-full rounded-lg bg-white text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition"
                  >
                    模拟结账 · ${total.toLocaleString()}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 8. NORDIC BREW Subscription Store ──────────────── */
const ROASTS = [
  { id: 'light', label: '浅烘 · 耶加雪菲', note: '茉莉花香 / 柑橘 / 清甜余韵', base: 20 },
  { id: 'med', label: '中烘 · 哥伦比亚', note: '焦糖 / 坚果 / 平衡醇厚', base: 18 },
  { id: 'dark', label: '深烘 · 苏门答腊', note: '黑巧 / 雪松 / 低酸浓郁', base: 19 },
];
const CADENCES = [
  { id: 'biweekly', label: '双周订阅', discount: 0.15, tag: '省 15%' },
  { id: 'monthly', label: '月度订阅', discount: 0.1, tag: '省 10%' },
  { id: 'once', label: '单次购买', discount: 0, tag: '原价' },
];

export function NordicBrewStoreDemo({ isMobile }: { isMobile: boolean }) {
  const [roastId, setRoastId] = useState('light');
  const [grind, setGrind] = useState('全豆');
  const [cadenceId, setCadenceId] = useState('biweekly');
  const [bags, setBags] = useState(2);
  const [subscribed, setSubscribed] = useState(false);

  const roast = ROASTS.find((r) => r.id === roastId) ?? ROASTS[0]!;
  const cadence = CADENCES.find((c) => c.id === cadenceId) ?? CADENCES[0]!;
  const rawTotal = roast.base * bags;
  const finalTotal = +(rawTotal * (1 - cadence.discount)).toFixed(2);
  const saved = +(rawTotal - finalTotal).toFixed(2);

  return (
    <div className="bg-[#F7F5F2] text-[#1F1D1A]">
      <div className="relative min-h-[340px] flex items-center overflow-hidden bg-[#EAE6E0]">
        <img
          src="/showcase/coffee.jpg"
          alt="NORDIC BREW"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#F7F5F2]/94 via-[#F7F5F2]/68 to-transparent" />
        <div className="relative px-8 sm:px-14 py-14 max-w-lg">
          <p className="text-[10px] tracking-[0.24em] uppercase text-[#8B5A2B]">
            SMALL-BATCH ROASTERY
          </p>
          <h2 className="font-editorial text-4xl sm:text-5xl mt-2 leading-[1.08]">
            NORDIC BREW
          </h2>
          <p className="mt-3 text-sm text-stone-600 leading-relaxed">
            每两周现烘现发，直邮到你的清晨手冲角。
          </p>
        </div>
      </div>

      <div className="px-6 sm:px-10 py-10 max-w-4xl mx-auto space-y-6">
        <div className={cn('grid gap-6', isMobile ? 'grid-cols-1' : 'grid-cols-[1.2fr_0.9fr]')}>
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-stone-700 mb-2">1. 选择烘焙度</p>
              <div className="space-y-2">
                {ROASTS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoastId(r.id)}
                    className={cn(
                      'w-full rounded-xl border p-3 text-left transition flex items-center justify-between',
                      r.id === roastId
                        ? 'border-[#8B5A2B] bg-white shadow-xs'
                        : 'border-stone-200 bg-white/60 hover:border-stone-400'
                    )}
                  >
                    <div>
                      <p className="text-xs font-semibold">{r.label}</p>
                      <p className="text-[11px] text-stone-500 mt-0.5">{r.note}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#8B5A2B]">${r.base}/袋</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-stone-700 mb-2">2. 研磨度</p>
                <div className="flex flex-wrap gap-1.5">
                  {['全豆', '手冲', '意式'].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGrind(g)}
                      className={cn(
                        'rounded-lg border px-3 py-1.5 text-xs transition',
                        grind === g
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-300 bg-white text-stone-600'
                      )}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-700 mb-2">袋数 ({bags} 袋)</p>
                <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setBags((n) => Math.max(1, n - 1))}
                    className="h-8 w-8 flex items-center justify-center"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-8 text-center text-xs font-semibold tabular-nums">{bags}</span>
                  <button
                    type="button"
                    onClick={() => setBags((n) => Math.min(6, n + 1))}
                    className="h-8 w-8 flex items-center justify-center"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-stone-700 mb-2">3. 配送周期（订阅享折扣）</p>
              <div className="grid grid-cols-3 gap-2">
                {CADENCES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCadenceId(c.id)}
                    className={cn(
                      'rounded-xl border p-2.5 text-center transition',
                      c.id === cadenceId
                        ? 'border-[#8B5A2B] bg-[#8B5A2B]/10 text-[#6F451E]'
                        : 'border-stone-200 bg-white text-stone-600'
                    )}
                  >
                    <p className="text-xs font-semibold">{c.label}</p>
                    <p className="text-[10.5px] mt-0.5">{c.tag}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5 text-xs">
              <p className="font-semibold text-sm">订阅摘要</p>
              <div className="flex justify-between text-stone-600">
                <span>豆款</span>
                <span>{roast.label}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>研磨 · 数量</span>
                <span>{grind} · {bags} 袋</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>频率</span>
                <span>{cadence.label}</span>
              </div>
              {saved > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>订阅立省</span>
                  <span className="tabular-nums">-${saved.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-semibold">
                <span>应付总额</span>
                <span className="tabular-nums">${finalTotal.toFixed(2)}</span>
              </div>
            </div>

            {subscribed ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-center text-xs text-emerald-800">
                订阅计划已开启，可随时暂停或切换风味
                <button
                  type="button"
                  onClick={() => setSubscribed(false)}
                  className="block mx-auto mt-1 underline text-[11px]"
                >
                  修改配置
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSubscribed(true)}
                className="h-10 w-full rounded-xl bg-[#8B5A2B] text-xs font-semibold text-white hover:bg-[#74481F] transition"
              >
                加入订阅袋 · ${finalTotal.toFixed(2)}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 9. KINETIC Desk Setup Store ──────────────── */
const MATERIALS = [
  { id: 'walnut', label: '北美胡桃木', swatch: '#6B4423', delta: 120 },
  { id: 'oak', label: '自然白橡木', swatch: '#C8A97E', delta: 0 },
  { id: 'obsidian', label: '曜石哑黑', swatch: '#222428', delta: 60 },
];
const DESK_SIZES = [
  { id: '140', label: '140×70cm', base: 699 },
  { id: '160', label: '160×80cm', base: 799 },
  { id: '180', label: '180×80cm', base: 899 },
];
const DESK_ADDONS = [
  { id: 'arm', label: '铝制显示器支架', price: 169 },
  { id: 'tray', label: '磁吸理线托盘', price: 79 },
];

export function KineticDeskStoreDemo({ isMobile }: { isMobile: boolean }) {
  const [matId, setMatId] = useState('oak');
  const [sizeId, setSizeId] = useState('160');
  const [addons, setAddons] = useState<string[]>(['arm']);
  const [checkedOut, setCheckedOut] = useState(false);

  const mat = MATERIALS.find((m) => m.id === matId) ?? MATERIALS[1]!;
  const sz = DESK_SIZES.find((s) => s.id === sizeId) ?? DESK_SIZES[1]!;
  const addonsSum = DESK_ADDONS.filter((a) => addons.includes(a.id)).reduce((s, a) => s + a.price, 0);
  const raw = sz.base + mat.delta + addonsSum;
  const discount = addons.length > 0 ? Math.round(raw * 0.12) : 0;
  const finalPrice = raw - discount;

  const toggleAddon = (id: string) =>
    setAddons((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div className="bg-white text-zinc-900">
      <div className="relative min-h-[340px] flex items-center overflow-hidden bg-slate-100">
        <img
          src="/showcase/desk.jpg"
          alt="KINETIC"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/92 via-white/62 to-transparent" />
        <div className="relative px-8 sm:px-14 py-14 max-w-lg">
          <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-slate-500">
            ERGONOMIC WORKSPACE
          </p>
          <h2 className="mt-2 text-4xl sm:text-5xl font-semibold tracking-tight text-slate-900">
            KINETIC Desk
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            FSC 实木桌板与静音双电机升降架，搭配配件享 12% 套装立减。
          </p>
        </div>
      </div>

      <div className="px-6 sm:px-10 py-10 max-w-4xl mx-auto">
        <div className={cn('grid gap-8', isMobile ? 'grid-cols-1' : 'grid-cols-[1.2fr_0.9fr]')}>
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">桌板材质</p>
              <div className="flex flex-wrap gap-2">
                {MATERIALS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMatId(m.id)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition',
                      matId === m.id ? 'border-blue-600 bg-blue-50/70 font-semibold text-blue-900' : 'border-slate-200 hover:border-slate-400'
                    )}
                  >
                    <span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ backgroundColor: m.swatch }} />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">桌面尺寸</p>
              <div className="grid grid-cols-3 gap-2">
                {DESK_SIZES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSizeId(s.id)}
                    className={cn(
                      'rounded-xl border py-2 text-xs font-medium transition tabular-nums',
                      sizeId === s.id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-700 hover:border-slate-400'
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                加购桌面配件 <span className="text-emerald-600 font-medium">（立省 12%）</span>
              </p>
              <div className="space-y-2">
                {DESK_ADDONS.map((a) => {
                  const active = addons.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleAddon(a.id)}
                      className={cn(
                        'w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition',
                        active ? 'border-emerald-500 bg-emerald-50/60 text-emerald-900 font-medium' : 'border-slate-200 text-slate-700'
                      )}
                    >
                      <span>{a.label}</span>
                      <span className="tabular-nums">+${a.price}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2 text-xs">
              <p className="text-sm font-semibold">购物袋明细</p>
              <div className="flex justify-between text-slate-600">
                <span>{mat.label} · {sz.label}</span>
                <span className="tabular-nums">${sz.base + mat.delta}</span>
              </div>
              {addonsSum > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>已选配件 ({addons.length})</span>
                  <span className="tabular-nums">+${addonsSum}</span>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>套装立减 12%</span>
                  <span className="tabular-nums">-${discount}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-semibold text-slate-900">
                <span>应付总额</span>
                <span className="tabular-nums">${finalPrice}</span>
              </div>
            </div>

            {checkedOut ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-center text-xs text-emerald-800">
                模拟订单已生成，预计 48 小时内发出
                <button type="button" onClick={() => setCheckedOut(false)} className="block mx-auto mt-1 underline text-[11px]">
                  继续浏览
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setCheckedOut(true)}
                className="h-10 w-full rounded-xl bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700 transition"
              >
                加入购物车并结算 · ${finalPrice}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 10. OmniERP Inventory Workbench ──────────────── */
interface SkuItem {
  sku: string;
  name: string;
  warehouse: string;
  supplier: string;
  stock: number;
  safety: number;
  cost: number;
}

const INITIAL_SKUS: SkuItem[] = [
  { sku: 'VL-C1-M', name: '碳纤维单车 M 码', warehouse: '上海青浦仓', supplier: '华东碳纤厂', stock: 28, safety: 15, cost: 1120 },
  { sku: 'NB-YIR-250', name: '耶加雪菲熟豆 250g', warehouse: '杭州冷链仓', supplier: '北欧烘焙坊', stock: 12, safety: 20, cost: 68 },
  { sku: 'KN-OAK-160', name: '白橡木桌板 160cm', warehouse: '苏州中心仓', supplier: '林木工艺社', stock: 45, safety: 18, cost: 420 },
  { sku: 'AX-BAT-PRO', name: '无人机高能电池', warehouse: '深圳保税仓', supplier: '智控电芯', stock: 9, safety: 15, cost: 580 },
];

export function OmniErpDemo({ isMobile }: { isMobile: boolean }) {
  const [skus, setSkus] = useState<SkuItem[]>(INITIAL_SKUS);
  const [supplierFilter, setSupplierFilter] = useState('全部');
  const [logs, setLogs] = useState<Array<{ id: string; text: string; delta: number }>>([
    { id: 'l1', text: 'VL-C1-M 上海青浦仓采购入库', delta: 10 },
    { id: 'l2', text: 'NB-YIR-250 杭州冷链仓销售出库', delta: -5 },
  ]);

  const suppliers = useMemo(() => ['全部', ...Array.from(new Set(skus.map((s) => s.supplier)))], [skus]);
  const visible = supplierFilter === '全部' ? skus : skus.filter((s) => s.supplier === supplierFilter);
  const totalValue = skus.reduce((s, i) => s + i.stock * i.cost, 0);
  const lowCount = skus.filter((i) => i.stock < i.safety).length;

  const adjustStock = (sku: string, delta: number) => {
    setSkus((prev) =>
      prev.map((item) => {
        if (item.sku !== sku) return item;
        const nextStock = Math.max(0, item.stock + delta);
        const applied = nextStock - item.stock;
        if (applied !== 0) {
          setLogs((l) => [
            {
              id: `${Date.now()}`,
              text: `${item.sku} ${item.warehouse}${applied > 0 ? '快速入库' : '销售出库'}`,
              delta: applied,
            },
            ...l.slice(0, 4),
          ]);
        }
        return { ...item, stock: nextStock };
      })
    );
  };

  return (
    <div className="bg-[#F8FAFC] text-slate-900 p-6 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Package className="h-4.5 w-4.5 text-blue-600" />
              OmniERP · 多仓进销存工作台
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">点击任意行「入库 +10」或「出库 -5」，实时变更库存货值与流水</p>
          </div>
          <select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs focus:border-blue-500 focus:outline-none"
          >
            {suppliers.map((sup) => (
              <option key={sup} value={sup}>
                供应商：{sup}
              </option>
            ))}
          </select>
        </div>

        <div className={cn('grid gap-3', isMobile ? 'grid-cols-1' : 'grid-cols-3')}>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-400">库存总货值</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">¥{totalValue.toLocaleString()}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-400">在库 SKU 数</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">{skus.length}</p>
          </div>
          <div className={cn('rounded-xl border p-4', lowCount > 0 ? 'border-amber-200 bg-amber-50/70' : 'border-slate-200 bg-white')}>
            <p className="text-[11px] text-slate-500">低库存预警</p>
            <p className={cn('text-2xl font-semibold tabular-nums mt-1', lowCount > 0 ? 'text-amber-700' : 'text-emerald-600')}>
              {lowCount} 项
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-xs min-w-[600px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-2.5 text-left font-medium">SKU / 品名</th>
                <th className="px-3 py-2.5 text-left font-medium">仓库</th>
                <th className="px-3 py-2.5 text-right font-medium">当前库存</th>
                <th className="px-3 py-2.5 text-right font-medium">阈值</th>
                <th className="px-3.5 py-2.5 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((item) => {
                const isLow = item.stock < item.safety;
                return (
                  <tr key={item.sku} className={isLow ? 'bg-amber-50/40' : ''}>
                    <td className="px-3.5 py-3">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="font-mono text-[10.5px] text-slate-400">{item.sku} · {item.supplier}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{item.warehouse}</td>
                    <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums">
                      <span className={isLow ? 'text-amber-700' : 'text-slate-900'}>{item.stock}</span>
                      {isLow && (
                        <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] font-medium text-amber-800">
                          低库存
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-400 tabular-nums">{item.safety}</td>
                    <td className="px-3.5 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustStock(item.sku, 10)}
                          className="rounded-md bg-blue-600 px-2 py-1 text-[10.5px] font-medium text-white hover:bg-blue-700"
                        >
                          入库 +10
                        </button>
                        <button
                          type="button"
                          disabled={item.stock === 0}
                          onClick={() => adjustStock(item.sku, -5)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                        >
                          出库 -5
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-700 mb-2">最近出入库流水</p>
          <div className="space-y-1.5">
            {logs.map((log) => (
              <div key={log.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                <span className="text-slate-600">{log.text}</span>
                <span className={cn('font-mono font-semibold tabular-nums', log.delta > 0 ? 'text-emerald-600' : 'text-rose-600')}>
                  {log.delta > 0 ? `+${log.delta}` : log.delta}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 11. FlowCRM Pipeline Demo ──────────────── */
type DealStage = 'lead' | 'qualify' | 'proposal' | 'won';
const STAGE_ORDER: DealStage[] = ['lead', 'qualify', 'proposal', 'won'];
const STAGE_LABEL: Record<DealStage, string> = {
  lead: '线索',
  qualify: '需求沟通',
  proposal: '方案报价',
  won: '已赢单',
};

interface DealItem {
  id: string;
  company: string;
  amount: number;
  stage: DealStage;
  owner: string;
}

const INITIAL_DEALS: DealItem[] = [
  { id: 'd1', company: '星辰精密制造', amount: 185000, stage: 'proposal', owner: '林致远' },
  { id: 'd2', company: '海岚跨境贸易', amount: 96000, stage: 'qualify', owner: '陈思琪' },
  { id: 'd3', company: '青藤零售集团', amount: 320000, stage: 'won', owner: '林致远' },
  { id: 'd4', company: '北极光医疗器械', amount: 140000, stage: 'lead', owner: '王明' },
];

export function FlowCrmDemo({ isMobile }: { isMobile: boolean }) {
  const [deals, setDeals] = useState<DealItem[]>(INITIAL_DEALS);
  const [stageFilter, setStageFilter] = useState<'all' | DealStage>('all');
  const [company, setCompany] = useState('');
  const [amount, setAmount] = useState('');

  const pipelineTotal = deals.reduce((s, d) => s + d.amount, 0);
  const wonCount = deals.filter((d) => d.stage === 'won').length;
  const convRate = deals.length > 0 ? Math.round((wonCount / deals.length) * 100) : 0;
  const visible = stageFilter === 'all' ? deals : deals.filter((d) => d.stage === stageFilter);

  const advance = (id: string) => {
    setDeals((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const idx = STAGE_ORDER.indexOf(d.stage);
        return idx < STAGE_ORDER.length - 1 ? { ...d, stage: STAGE_ORDER[idx + 1]! } : d;
      })
    );
  };

  const addLead = (e: FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!company.trim() || !Number.isFinite(num) || num <= 0) return;
    setDeals((prev) => [
      { id: `${Date.now()}`, company: company.trim(), amount: num, stage: 'lead', owner: '当前账号' },
      ...prev,
    ]);
    setCompany('');
    setAmount('');
  };

  return (
    <div className="bg-[#F7F8FA] text-slate-900 p-6 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-5">
        <div>
          <h2 className="text-lg font-semibold">FlowCRM · B2B 销售漏斗工作台</h2>
          <p className="text-xs text-slate-500 mt-0.5">点击「推进下一阶段」即时重算漏斗总额与赢单转化率</p>
        </div>

        <div className={cn('grid gap-3', isMobile ? 'grid-cols-1' : 'grid-cols-3')}>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-400">Pipeline 总额</p>
            <p className="text-2xl font-semibold tabular-nums mt-1">¥{pipelineTotal.toLocaleString()}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-400">赢单商机</p>
            <p className="text-2xl font-semibold text-emerald-600 tabular-nums mt-1">{wonCount} 单</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-400">整体转化率</p>
            <p className="text-2xl font-semibold text-indigo-600 tabular-nums mt-1">{convRate}%</p>
          </div>
        </div>

        {/* Stage filter + Quick Add */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            {(['all', ...STAGE_ORDER] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition',
                  stageFilter === st ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                )}
              >
                {st === 'all' ? '全部' : STAGE_LABEL[st]}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={addLead} className={cn('grid gap-2', isMobile ? 'grid-cols-1' : 'grid-cols-[1fr_140px_auto]')}>
          <input
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="新增客户企业名称"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs focus:border-indigo-500 focus:outline-none"
          />
          <input
            required
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="预计金额 (¥)"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs tabular-nums focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            添加线索
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visible.map((deal) => (
            <div key={deal.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{deal.company}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">负责人：{deal.owner}</p>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10px] font-medium',
                    deal.stage === 'won'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  )}
                >
                  {STAGE_LABEL[deal.stage]}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="font-mono text-sm font-semibold tabular-nums">
                  ¥{deal.amount.toLocaleString()}
                </span>
                <div className="flex items-center gap-1.5">
                  {deal.stage !== 'won' && (
                    <button
                      type="button"
                      onClick={() => advance(deal.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[10.5px] font-medium text-white hover:bg-indigo-600 transition"
                    >
                      推进下一阶段
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeals((prev) => prev.filter((x) => x.id !== deal.id))}
                    className="text-slate-300 hover:text-rose-500 p-1"
                    aria-label="删除"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 12. OpsDesk Order Fulfillment Demo ──────────────── */
type OrderStatus = 'pending' | 'shipped' | 'return';
interface OpsOrder {
  orderNo: string;
  channel: 'Shopify' | 'Amazon' | 'TikTok';
  buyer: string;
  region: string;
  totalUsd: number;
  status: OrderStatus;
  trackingNo?: string;
}

const INITIAL_OPS_ORDERS: OpsOrder[] = [
  { orderNo: 'SH-90418', channel: 'Shopify', buyer: 'Liam Brooks', region: 'US · CA', totalUsd: 2690, status: 'pending' },
  { orderNo: 'AM-31209', channel: 'Amazon', buyer: 'Elena Meyer', region: 'DE · Berlin', totalUsd: 169, status: 'pending' },
  { orderNo: 'TK-77452', channel: 'TikTok', buyer: 'Kenji Sato', region: 'JP · Tokyo', totalUsd: 78, status: 'shipped', trackingNo: 'DHL-884210394' },
  { orderNo: 'SH-90392', channel: 'Shopify', buyer: 'Chloe Tan', region: 'SG · Central', totalUsd: 799, status: 'return' },
];

export function OpsDeskDemo({ isMobile }: { isMobile: boolean }) {
  const [orders, setOrders] = useState<OpsOrder[]>(INITIAL_OPS_ORDERS);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');

  const shippedCount = orders.filter((o) => o.status === 'shipped').length;
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const rate = orders.length > 0 ? Math.round((shippedCount / orders.length) * 100) : 0;
  const visible = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  const shipOrder = (orderNo: string) => {
    const tracking = `DHL-${Math.floor(100000000 + Math.random() * 899999999)}`;
    setOrders((prev) =>
      prev.map((o) => (o.orderNo === orderNo ? { ...o, status: 'shipped', trackingNo: tracking } : o))
    );
  };

  return (
    <div className="bg-[#F6F7F8] text-slate-900 p-6 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-5">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Truck className="h-4.5 w-4.5 text-emerald-600" />
            OpsDesk · 跨境订单履约与售后台
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">点击「一键发货」自动生成国际追踪单号并实时刷新履约率</p>
        </div>

        <div className={cn('grid gap-3', isMobile ? 'grid-cols-1' : 'grid-cols-3')}>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-400">待发货订单</p>
            <p className="text-2xl font-semibold text-amber-600 tabular-nums mt-1">{pendingCount} 单</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-400">运输中 / 已发</p>
            <p className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">{shippedCount} 单</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] text-slate-400">当前履约率</p>
            <p className="text-2xl font-semibold text-emerald-600 tabular-nums mt-1">{rate}%</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: '全部' },
            { id: 'pending' as const, label: '待发货' },
            { id: 'shipped' as const, label: '运输中' },
            { id: 'return' as const, label: '售后' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[11px] font-medium transition',
                filter === f.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-xs min-w-[600px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-3.5 py-2.5 text-left font-medium">订单号 / 渠道</th>
                <th className="px-3 py-2.5 text-left font-medium">买家 / 地区</th>
                <th className="px-3 py-2.5 text-right font-medium">金额</th>
                <th className="px-3 py-2.5 text-left font-medium">状态 / 运单</th>
                <th className="px-3.5 py-2.5 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((o) => (
                <tr key={o.orderNo}>
                  <td className="px-3.5 py-3">
                    <p className="font-mono font-semibold text-slate-900">{o.orderNo}</p>
                    <span className="inline-block mt-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                      {o.channel}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-slate-600">
                    <p className="font-medium text-slate-800">{o.buyer}</p>
                    <p className="text-[10.5px] text-slate-400">{o.region}</p>
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums">
                    ${o.totalUsd.toLocaleString()}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-medium',
                        o.status === 'shipped'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : o.status === 'pending'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                      )}
                    >
                      {o.status === 'shipped' ? '运输中' : o.status === 'pending' ? '待发货' : '售后'}
                    </span>
                    {o.trackingNo && (
                      <p className="font-mono text-[10px] text-slate-400 mt-1">{o.trackingNo}</p>
                    )}
                  </td>
                  <td className="px-3.5 py-3 text-right">
                    {o.status === 'pending' ? (
                      <button
                        type="button"
                        onClick={() => shipOrder(o.orderNo)}
                        className="rounded-md bg-emerald-600 px-2.5 py-1 text-[10.5px] font-medium text-white hover:bg-emerald-700 transition"
                      >
                        一键发货
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
