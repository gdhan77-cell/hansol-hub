// 검색·분류·결과 문구 순수 함수. DOM을 만지지 않는다.
import { CATEGORIES } from './data.js';

export function normalizeQuery(s) {
  return String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function matchesApp(app, query) {
  const q = normalizeQuery(query);
  if (!q) return true;
  return [app.name, app.desc, app.badge, app.tags.join(' ')]
    .some((field) => normalizeQuery(field).includes(q));
}

export function filterApps(apps, { category = 'all', query = '' } = {}) {
  return apps.filter(
    (app) => (category === 'all' || app.category === category) && matchesApp(app, query),
  );
}

export function countByCategory(apps) {
  const counts = { all: apps.length };
  for (const { id } of CATEGORIES) counts[id] = 0;
  for (const { category } of apps) counts[category] = (counts[category] ?? 0) + 1;
  return counts;
}

export function categoryLabel(categories, id) {
  return categories.find((category) => category.id === id)?.label ?? '전체';
}

export function resultLabel({
  category = 'all', query = '', count = 0, categories = CATEGORIES,
} = {}) {
  const parts = [];
  if (category !== 'all') parts.push(categoryLabel(categories, category));
  if (query.trim()) parts.push(`‘${query.trim()}’`);
  parts.push(`${count}개 앱 표시 중`);
  return parts.join(' · ');
}
