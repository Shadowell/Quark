export type SkinId = 'ivory' | 'sand' | 'glacier' | 'obsidian' | 'emerald';

export interface SkinSpec {
  id: SkinId;
  name: string;
  tagline: string;
  isDark: boolean;
  bg: string;
  surface: string;
  muted: string;
  border: string;
  accent: string;
  swatches: [string, string, string];
}

export const SKINS: ReadonlyArray<SkinSpec> = [
  {
    id: 'ivory',
    name: '晨曦极简',
    tagline: '默认浅色',
    isDark: false,
    bg: '#F7F8FA',
    surface: '#FFFFFF',
    muted: '#F1F4F8',
    border: '#E2E8F0',
    accent: '#2563EB',
    swatches: ['#F7F8FA', '#FFFFFF', '#2563EB'],
  },
  {
    id: 'sand',
    name: '暖沙杂志',
    tagline: '温暖纸感',
    isDark: false,
    bg: '#F6F1E9',
    surface: '#FCF9F4',
    muted: '#EFE7DA',
    border: '#E5D9C7',
    accent: '#9A5B25',
    swatches: ['#F6F1E9', '#EFE7DA', '#9A5B25'],
  },
  {
    id: 'glacier',
    name: '海盐雾蓝',
    tagline: '清透冷调',
    isDark: false,
    bg: '#EEF4FA',
    surface: '#F9FCFF',
    muted: '#E3EEF8',
    border: '#CFE0F0',
    accent: '#0284C7',
    swatches: ['#EEF4FA', '#E3EEF8', '#0284C7'],
  },
  {
    id: 'obsidian',
    name: '曜石暗夜',
    tagline: '深邃暗色',
    isDark: true,
    bg: '#090B10',
    surface: '#111520',
    muted: '#171D2B',
    border: '#232B3E',
    accent: '#3B82F6',
    swatches: ['#090B10', '#171D2B', '#3B82F6'],
  },
  {
    id: 'emerald',
    name: '矿石暗绿',
    tagline: '森林暗色',
    isDark: true,
    bg: '#07120F',
    surface: '#0D1D18',
    muted: '#132A23',
    border: '#1E3E34',
    accent: '#10B981',
    swatches: ['#07120F', '#132A23', '#10B981'],
  },
];

export const DEFAULT_SKIN: SkinId = 'ivory';

export function isValidSkinId(value: string | null | undefined): value is SkinId {
  return SKINS.some((s) => s.id === value);
}

export function getSkinSpec(id: SkinId): SkinSpec {
  return SKINS.find((s) => s.id === id) ?? SKINS[0]!;
}
