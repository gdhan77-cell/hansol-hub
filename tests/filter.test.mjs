import { test } from 'node:test';
import assert from 'node:assert/strict';
import { APPS, CATEGORIES } from '../js/data.js';
import {
  categoryLabel, countByCategory, filterApps, matchesApp, normalizeQuery, resultLabel,
} from '../js/filter.js';
import { createStorage } from '../js/storage.js';
import { THEME_KEY, applyTheme, loadTheme, resolveInitialTheme, saveTheme } from '../js/theme.js';

const saju = APPS[0];
const ids = (options) => filterApps(APPS, options).map((a) => a.id);

test('normalizeQuery: 앞뒤 공백·대문자·연속 공백', () => {
  assert.equal(normalizeQuery('  AI \t\n  사주  '), 'ai 사주');
});
test('normalizeQuery: 빈 값', () => {
  for (const value of ['', '   ', null, undefined]) assert.equal(normalizeQuery(value), '');
});
test('matchesApp: 이름', () => assert.equal(matchesApp(saju, 'ai 사주'), true));
test('matchesApp: 설명', () => assert.equal(matchesApp(saju, '리포트'), true));
test('matchesApp: 태그', () => assert.equal(matchesApp(saju, '무료 맛보기'), true));
test('matchesApp: 배지', () => assert.equal(matchesApp(saju, '베타 2/28'), true));
test('matchesApp: 빈 검색어는 모두 일치', () => assert.equal(matchesApp(saju, '  '), true));
test('matchesApp: 없는 말', () => assert.equal(matchesApp(saju, '우주선'), false));
test('matchesApp: 공백을 무시하지 않는다', () => assert.equal(matchesApp(saju, 'ai사주'), false));

for (const [id, count] of Object.entries(countByCategory(APPS))) {
  test(`filterApps: 분류 ${id} → ${count}개`, () => assert.equal(ids({ category: id }).length, count));
}
test('filterApps: 옵션 없이 전체', () => assert.deepEqual(filterApps(APPS), APPS));
test('filterApps: 사주', () => assert.deepEqual(ids({ query: '사주' }), ['saju', 'myeongni-jeonghae', 'myeongni-academy']));
test('filterApps: 타로', () => assert.deepEqual(ids({ query: '타로' }), ['saju']));
test('filterApps: 철학', () => assert.deepEqual(ids({ query: '철학' }), ['philosophy', 'wind']));
test('filterApps: 무료 (배지 포함, 원본 순서)', () => {
  assert.deepEqual(ids({ query: '무료' }), ['saju', 'practice', 'recite-studio', 'writer-studio', 'content-converter', 'free-ai-hub']);
});
test('filterApps: 분류와 검색은 AND', () => {
  assert.deepEqual(ids({ category: 'recite', query: '무료' }), ['practice', 'recite-studio']);
  assert.deepEqual(ids({ category: 'books', query: '타로' }), []);
});
test('filterApps: 원본 불변', () => {
  const before = structuredClone(APPS);
  const result = filterApps(APPS, { query: '무료' });
  result.reverse();
  assert.deepEqual(APPS, before);
  assert.notEqual(filterApps(APPS), APPS);
});
test('countByCategory: 빈 목록', () => {
  assert.deepEqual(countByCategory([]), { all: 0, myeongni: 0, books: 0, recite: 0, writing: 0, ai: 0 });
});
test('categoryLabel: 아는 id와 모르는 id', () => {
  assert.equal(categoryLabel(CATEGORIES, 'books'), '한솔 서점·도서');
  assert.equal(categoryLabel(CATEGORIES, 'unknown'), '전체');
});
test('resultLabel: 전체', () => {
  assert.equal(resultLabel({ count: 14 }), '14개 앱 표시 중');
  assert.equal(resultLabel(), '0개 앱 표시 중');
});
test('resultLabel: 분류만', () => {
  assert.equal(resultLabel({ category: 'myeongni', query: '  ', count: 3 }), '명리 상담·공부 · 3개 앱 표시 중');
});
test('resultLabel: 검색만', () => {
  assert.equal(resultLabel({ query: ' 사주 ', count: 2 }), '‘사주’ · 2개 앱 표시 중');
});
test('resultLabel: 분류와 검색', () => {
  assert.equal(resultLabel({ category: 'myeongni', query: '사주', count: 1 }), '명리 상담·공부 · ‘사주’ · 1개 앱 표시 중');
});

test('테마: 저장하고 다시 읽는다', () => {
  const map = new Map();
  const store = createStorage(() => ({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }));
  assert.equal(loadTheme(store), null);
  assert.equal(saveTheme(store, 'dark'), true);
  assert.equal(map.get('hansol-hub.theme'), 'dark');
  assert.equal(loadTheme(store), 'dark');
  map.set(THEME_KEY, 'purple');
  assert.equal(loadTheme(store), null);
});
test('테마: 저장값이 시스템 설정보다 먼저다', () => {
  assert.equal(resolveInitialTheme('light', true), 'light');
  assert.equal(resolveInitialTheme(null, true), 'dark');
  assert.equal(resolveInitialTheme(null, false), 'light');
});
test('테마: 적용하면 속성과 버튼 문구가 바뀐다', () => {
  const root = { dataset: {} };
  const toggle = {};
  applyTheme(root, toggle, 'dark');
  assert.deepEqual([root.dataset.theme, toggle.textContent], ['dark', '☀ 밝게']);
  applyTheme(root, toggle, 'light');
  assert.deepEqual([root.dataset.theme, toggle.textContent], ['light', '🌙 어둡게']);
});
test('저장소: 막혀 있어도 예외를 내지 않는다', () => {
  const blocked = createStorage(() => { throw new Error('blocked'); });
  assert.equal(blocked.get('x'), null);
  assert.equal(blocked.set('x', '1'), false);
});
