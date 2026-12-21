import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SKIN, getSkinSpec, isValidSkinId, type SkinId } from './skins';

export type ThemeMode = 'light' | 'dark';

const SKIN_STORAGE_KEY = 'quark-skin';
const LEGACY_THEME_KEY = 'quark-theme';

function getInitialSkin(): SkinId {
  if (typeof window === 'undefined') return DEFAULT_SKIN;
  try {
    const savedSkin = window.localStorage.getItem(SKIN_STORAGE_KEY);
    if (isValidSkinId(savedSkin)) return savedSkin;

    const legacy = window.localStorage.getItem(LEGACY_THEME_KEY);
    if (legacy === 'dark') return 'obsidian';
    if (legacy === 'light') return 'ivory';
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SKIN;
}

export function applySkinToDocument(skinId: SkinId) {
  const spec = getSkinSpec(skinId);
  const root = document.documentElement;
  root.dataset.skin = spec.id;
  if (spec.isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function useSkin() {
  const [skin, setSkin] = useState<SkinId>(getInitialSkin);

  useEffect(() => {
    applySkinToDocument(skin);
    try {
      window.localStorage.setItem(SKIN_STORAGE_KEY, skin);
      window.localStorage.setItem(LEGACY_THEME_KEY, getSkinSpec(skin).isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [skin]);

  const skinSpec = getSkinSpec(skin);
  const theme: ThemeMode = skinSpec.isDark ? 'dark' : 'light';

  const toggleTheme = useCallback(() => {
    setSkin((prev) => (getSkinSpec(prev).isDark ? 'ivory' : 'obsidian'));
  }, []);

  return { skin, skinSpec, setSkin, theme, toggleTheme };
}

export const useTheme = useSkin;
