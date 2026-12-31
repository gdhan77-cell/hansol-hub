// 테마 함수. 저장소와 루트 요소는 모두 인자로 받는다.

export const THEME_KEY = 'hansol-hub.theme';

const isTheme = (value) => value === 'light' || value === 'dark';

export function loadTheme(storage) {
  const saved = storage.get(THEME_KEY);
  return isTheme(saved) ? saved : null;
}

export function saveTheme(storage, theme) {
  return isTheme(theme) && storage.set(THEME_KEY, theme);
}

export function resolveInitialTheme(saved, prefersDark) {
  if (isTheme(saved)) return saved;
  return prefersDark ? 'dark' : 'light';
}

export function applyTheme(root, toggle, theme) {
  root.dataset.theme = theme;
  toggle.textContent = theme === 'dark' ? '☀ 밝게' : '🌙 어둡게';
}
