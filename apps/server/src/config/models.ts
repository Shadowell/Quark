export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high' | 'xhigh';

export type StylePresetId =
  | 'auto'
  | 'luxury'
  | 'flagship'
  | 'ev_future'
  | 'pro_cinema'
  | 'clean';

export interface GeminiModelSpec {
  id: string;
  label: string;
  description: string;
  /** USD per 1M input tokens */
  inputPricePer1M: number;
  /** USD per 1M output + thoughts tokens */
  outputPricePer1M: number;
  isDefault?: boolean;
}

export interface StylePresetSpec {
  id: StylePresetId;
  label: string;
  description: string;
  promptHint: string;
}

export const THINKING_LEVELS: ReadonlyArray<{
  id: ThinkingLevel;
  label: string;
  description: string;
}> = [
  { id: 'minimal', label: 'Minimal', description: '极速低成本，适合简单修改' },
  { id: 'low', label: 'Low', description: '轻度推理，响应更快' },
  { id: 'medium', label: 'Medium', description: '均衡质量与速度（默认）' },
  { id: 'high', label: 'High', description: '深入推理，适合复杂功能' },
  { id: 'xhigh', label: 'XHigh', description: '极致推理深度，适合棘手问题' },
];

export const STYLE_PRESETS: ReadonlyArray<StylePresetSpec> = [
  {
    id: 'auto',
    label: '自动',
    description: '由 AI 根据品牌调性与产品品类自动匹配顶级视觉系统',
    promptHint:
      'Choose the most fitting flagship editorial or product design system for the brand and domain.',
  },
  {
    id: 'luxury',
    label: '高定奢品',
    description: '黑白高对比、衬线标题、宽字距与大幅留白的高定杂志质感',
    promptHint:
      'Parisian quiet-luxury editorial aesthetic (Chanel / haute couture magazine): high-contrast monochrome (#0B0B0B ink on #FAF9F6 ivory or stark #FFFFFF), classic serif display headings ("Playfair Display", "Noto Serif SC", Georgia, serif) with wide uppercase tracking, hairline dividers, vast negative space, zero cheesy gradients or rounded SaaS cards, and ultra-restrained micro-interactions.',
  },
  {
    id: 'flagship',
    label: '硬件旗舰',
    description: '光感白/钛金属影棚布光、巨幅参数叙事与交互式配色切换',
    promptHint:
      'Industrial hardware flagship launch aesthetic (Apple / Xiaomi Ultra keynote): luminous studio white/titanium silver radial lighting (#F5F5F7 / #FFFFFF / #1D1D1F), ultra-clean sans typography ("Inter", "Noto Sans SC", system-ui), oversized numeric spec bands (not dense KPI boxes), sculptural layered SVG/CSS silhouette framing, and smooth interactive finish/color/edition switchers.',
  },
  {
    id: 'ev_future',
    label: '智能出行',
    description: '暗隧流光空气动力美学、锐利参数带与试驾预约闭环',
    promptHint:
      'Futuristic electric vehicle launch aesthetic (XPeng / NIO / Porsche Taycan): wide dark-tunnel atmospheric lighting (#07090D to #11161F) with cool ice-blue/silver rim glow, aerodynamic horizontal linework, razor-sharp spec strip (0–100km/h, CLTC range, 800V charging), interactive exterior paint/wheel switcher, and a persistent test-drive reservation form.',
  },
  {
    id: 'pro_cinema',
    label: '黑金影像',
    description: '黑曜石画布、冷银与克制香槟金精工点缀的宽银幕叙事',
    promptHint:
      'Pro cinema & optical hardware aesthetic (DJI / Leica / Hasselblad): deep obsidian canvas (#09090B / #111113), cool anodized silver typography paired with restrained champagne-gold precision accents (#C9A86A), widescreen 21:9/16:9 storytelling chapters, crisp hairline grid specs, and lens/edition selector.',
  },
  {
    id: 'clean',
    label: '极简清新',
    description: '明亮留白、柔和边界与清爽现代的消费品牌/SaaS 质感',
    promptHint:
      'Clean, bright, modern consumer brand & SaaS aesthetic (Linear / Peiliaojun): crisp white/off-white surfaces, generous breathing whitespace, subtle 1px borders, refined emerald or sky accents, clear typographic hierarchy, and tactile pill/card interactions.',
  },
];

/**
 * Gemini 4 模型注册表（单价为参考估算 USD / 1M tokens，可通过 BILLING_MULTIPLIER 缩放）。
 */
export const GEMINI_MODEL_REGISTRY: Record<string, GeminiModelSpec> = {
  'gemini-helium': {
    id: 'gemini-helium',
    label: 'Gemini 4 Helium',
    description: '均衡高速、适合高频多智能体构建与日常迭代（默认）',
    inputPricePer1M: 0.5,
    outputPricePer1M: 3.0,
    isDefault: true,
  },
  'gemini-4-hydrogen': {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    description: '高性价比主力模型，适合复杂代码生成',
    inputPricePer1M: 1.0,
    outputPricePer1M: 5.0,
  },
  'gemini-4-carbon': {
    id: 'gemini-4-carbon',
    label: 'Gemini 4 Carbon',
    description: '旗舰深度推理模型，适合大型架构与疑难排障',
    inputPricePer1M: 2.0,
    outputPricePer1M: 12.0,
  },
  'gemini-4-neon': {
    id: 'gemini-4-neon',
    label: 'Gemini 4 Neon',
    description: '轻量敏捷模型，适合极速问答与小幅微调',
    inputPricePer1M: 0.25,
    outputPricePer1M: 1.5,
  },
};

export const FALLBACK_MODEL_PRICE = {
  inputPricePer1M: 1.0,
  outputPricePer1M: 5.0,
};

export function parseEnabledModels(csv: string, defaultModel: string): GeminiModelSpec[] {
  const ids = csv
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const uniqueIds = Array.from(new Set(ids.length > 0 ? ids : [defaultModel]));

  return uniqueIds.map((id) => {
    const existing = GEMINI_MODEL_REGISTRY[id];
    if (existing) {
      return { ...existing, isDefault: id === defaultModel };
    }
    return {
      id,
      label: id,
      description: '自定义配置的 Gemini 模型',
      inputPricePer1M: FALLBACK_MODEL_PRICE.inputPricePer1M,
      outputPricePer1M: FALLBACK_MODEL_PRICE.outputPricePer1M,
      isDefault: id === defaultModel,
    };
  });
}

export function getModelPrice(modelId: string): {
  inputPricePer1M: number;
  outputPricePer1M: number;
} {
  const spec = GEMINI_MODEL_REGISTRY[modelId];
  return spec
    ? {
        inputPricePer1M: spec.inputPricePer1M,
        outputPricePer1M: spec.outputPricePer1M,
      }
    : FALLBACK_MODEL_PRICE;
}

export function isValidThinkingLevel(value: string): value is ThinkingLevel {
  return THINKING_LEVELS.some((item) => item.id === value);
}

export function isValidStylePreset(value: string): value is StylePresetId {
  return STYLE_PRESETS.some((item) => item.id === value);
}

export function getStylePreset(id?: string): StylePresetSpec {
  return STYLE_PRESETS.find((p) => p.id === id) ?? STYLE_PRESETS[0]!;
}
