// UI 컨트롤러: 렌더, 이벤트, 테마 저장 연결.
import { APPS, CATEGORIES } from './data.js';
import { countByCategory, filterApps, resultLabel } from './filter.js';
import { storage } from './storage.js';
import { applyTheme, loadTheme, resolveInitialTheme, saveTheme } from './theme.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const themeToggle = $('themeToggle');
const searchInput = $('searchInput');
const searchClear = $('searchClear');
const categoryFilter = $('categoryFilter');
const appGrid = $('appGrid');

let category = 'all';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function externalLink(className, text, href, label) {
  const link = element('a', className, text);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `${label} (새 창)`);
  return link;
}

function createCard(app) {
  const card = element('article', 'app-card');
  card.dataset.appId = app.id;
  card.dataset.category = app.category;

  const badge = element('span', 'badge', app.badge);
  badge.dataset.badgeKind = app.badgeKind;

  const tags = element('ul', 'app-tags');
  tags.setAttribute('aria-label', '태그');
  tags.append(...app.tags.map((tag) => element('li', '', tag)));

  const links = element('div', 'app-links');
  links.append(externalLink('app-link', '열기 →', app.url, `${app.name} 열기`));
  if (app.extraUrl) {
    links.append(externalLink('app-extra', app.extraLabel, app.extraUrl, `${app.name} ${app.extraLabel}`));
  }

  card.append(
    element('h3', 'app-name', app.name),
    badge,
    element('p', 'app-desc', app.desc),
    tags,
    links,
  );
  return card;
}

function renderCategories() {
  const counts = countByCategory(APPS);
  categoryFilter.append(...[{ id: 'all', label: '전체' }, ...CATEGORIES].map(({ id, label }) => {
    const button = element('button', '', `${label} ${counts[id]}`);
    button.type = 'button';
    button.dataset.category = id;
    return button;
  }));
}

function render() {
  const query = searchInput.value;
  const apps = filterApps(APPS, { category, query });
  appGrid.replaceChildren(...apps.map(createCard));
  $('resultCount').textContent = resultLabel({ category, query, count: apps.length });
  $('emptyState').hidden = apps.length > 0;
  searchClear.hidden = query === '';
  for (const button of categoryFilter.children) {
    button.setAttribute('aria-pressed', String(button.dataset.category === category));
  }
}

function setupTheme() {
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  let chosen = loadTheme(storage);
  const update = () => applyTheme(root, themeToggle, resolveInitialTheme(chosen, systemDark.matches));

  themeToggle.addEventListener('click', () => {
    chosen = root.dataset.theme === 'dark' ? 'light' : 'dark';
    saveTheme(storage, chosen);
    update();
  });
  systemDark.addEventListener('change', update);
  update();
}

setupTheme();
$('heroStats').textContent = `앱 ${APPS.length}개 · 분류 ${CATEGORIES.length}개`;
renderCategories();
render();

searchInput.addEventListener('input', render);
searchClear.addEventListener('click', () => {
  searchInput.value = '';
  render();
  searchInput.focus();
});
categoryFilter.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-category]');
  if (!button) return;
  category = button.dataset.category;
  render();
});
$('resetFilters').addEventListener('click', () => {
  category = 'all';
  searchInput.value = '';
  render();
  categoryFilter.firstElementChild.focus();
});
