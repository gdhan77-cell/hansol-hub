import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const html = read('index.html');
const css = read('css/style.css');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (['tests', '.git', 'node_modules'].includes(entry.name)) return [];
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
const files = walk(ROOT).map((path) => [relative(ROOT, path), readFileSync(path, 'utf8')]);
const count = (text, pattern) => [...text.matchAll(pattern)].length;
const j = (...parts) => parts.join('');

function assertAbsent(words) {
  for (const [name, text] of files) {
    for (const word of words) assert.ok(!text.toLowerCase().includes(word.toLowerCase()), `${name}: ${word}`);
  }
}

test('noindex, nofollow', () => {
  assert.ok(html.includes('<meta name="robots" content="noindex, nofollow">'));
});
test('CSP가 정확히 일치한다', () => {
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.equal(csp, "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'");
});
test('인라인 스타일과 이벤트 속성이 없다', () => {
  assert.doesNotMatch(html, /\sstyle\s*=/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(html, /<style/i);
});
test('스크립트와 스타일시트는 하나씩이다', () => {
  assert.equal(count(html, /<script/gi), 1);
  assert.ok(html.includes('<script type="module" src="./js/app.js"></script>'));
  assert.equal(count(html, /rel="stylesheet"/g), 1);
  assert.equal(count(html, /href="\.\/css\/style\.css"/g), 1);
});
for (const id of ['themeToggle', 'searchInput', 'searchClear', 'categoryFilter', 'appGrid', 'resultCount', 'emptyState', 'resetFilters', 'policyNote', 'homeLink', 'footerHomeLink']) {
  test(`필수 id: ${id}`, () => assert.equal(count(html, new RegExp(`\\sid="${id}"`, 'g')), 1));
}
test('언어와 viewport', () => {
  assert.match(html, /<html lang="ko">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
});
test('검색 라벨·결과 알림·본문 바로가기', () => {
  assert.match(html, /<label for="searchInput">앱 검색<\/label>/);
  assert.match(html, /<[^>]*id="resultCount"[^>]*aria-live="polite"/);
  assert.match(html, /<a class="skip-link" href="#main">/);
  assert.match(html, /<main id="main"/);
});
test('카드 목록은 HTML에 박지 않는다', () => {
  assert.match(html, /<div id="appGrid" class="app-grid"><\/div>/);
  assert.doesNotMatch(html, /app-card/);
});
test('정책 문구 세 줄이 글자 그대로다', () => {
  const block = html.match(/<div id="policyNote"[^>]*>([\s\S]*?)<\/div>/)[1];
  assert.deepEqual([...block.matchAll(/<p>(.*?)<\/p>/g)].map((m) => m[1]), [
    '베타 특가: 2027년 2월 28일까지 — 한솔 명리 AI 사주 베타 30명 50% 특가 24,500원.',
    '환불 규정: 환불은 요청일부터 3영업일 이내 처리하는 것을 기준으로 합니다. 자세한 내용은 각 앱의 안내를 따라 주세요.',
    '민감정보 미노출: 이 허브에는 집 주소·연락처·비밀번호·API 키를 싣지 않습니다.',
  ]);
});
test('HTML의 외부 링크는 복귀 링크 둘뿐이고 안전하게 연다', () => {
  const links = html.match(/<a [^>]*href="https?:[^>]*>/g);
  assert.equal(links.length, 2);
  assert.equal(count(html, /https?:\/\//g), 2);
  for (const link of links) {
    assert.ok(link.includes('href="https://hansoltalk.kr/"'));
    assert.ok(link.includes('target="_blank" rel="noopener noreferrer"'));
  }
});
test('js/data.js와 index.html 밖에는 외부 주소가 없다', () => {
  for (const [name, text] of files) {
    if (name !== 'index.html' && name !== join('js', 'data.js')) assert.doesNotMatch(text, /https?:\/\//, name);
  }
});
test('네트워크 호출 코드가 없다', () => {
  for (const [name, text] of files.filter(([name]) => name.endsWith('.js'))) {
    assert.doesNotMatch(text, /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|import\(/, name);
  }
});
test('robots.txt가 정확히 일치한다', () => {
  assert.equal(read('robots.txt'), 'User-agent: *\nDisallow: /');
});
test('package.json에 의존성이 없다', () => {
  assert.deepEqual(JSON.parse(read('package.json')), {
    name: 'hansol-hub', version: '1.0.0', private: true, type: 'module', scripts: { test: 'node --test tests/' },
  });
});

test('내부 도구 흔적 0건', () => {
  assertAbsent([j('ad', 'min'), j('han-ai', '-office'), j('sr-hq', '-test'), j('운영 ', '보드'), j('관리', '자')]);
});
test('금지어 0건', () => {
  assertAbsent([
    j('자격', '증'), j('심리', '상담'), j('심리 ', '상담'), j('치', '료'), j('진', '단'), j('임', '상'), j('정신', '건강'),
    j('수강', '료'), j('수강 ', '신청'), j('모', '집'), j('수', '납'), j('입', '금'), j('계', '좌'), j('결', '제'),
  ]);
});
test('옛 날짜와 옛 환불 문구 0건', () => {
  assertAbsent([
    j('2월 ', '4일'), j('2', '/4'), j('02', '-04'), j('5영', '업일'), j('7영', '업일'), j('7일 ', '이내'), j('5일 ', '이내'),
  ]);
});
test('개인정보 0건', () => {
  assertAbsent([
    j('87', '10'), j('99', '35'), j('@g', 'mail'), j('@na', 'ver'), j('@han', 'mail'), j('시흥', '대로'), j('렉스', '빌'),
    j('086', '52'), j('시흥', '동'), j('3333061', '674908'), j('3333', ' 0616'), j('3333', '-0616'),
  ]);
  // 지정된 앱 주소의 호스트 이름만 예외로 둔다.
  const account = new RegExp(j('gdh', 'an7', '(?!7-cell\\.github\\.io/)'), 'i');
  for (const [name, text] of files) assert.doesNotMatch(text, account, name);
});
test('키 패턴 0건', () => {
  assertAbsent([j('s', 'k-'), j('AI', 'za'), j('gh', 'p_'), j('xo', 'xb-'), j('gs', 'k_'), j('pp', 'lx-'), j('Bea', 'rer ')]);
});

test('CSS: 반응형·모션·포커스·어두운 테마', () => {
  for (const width of ['max-width: 359px', 'min-width: 760px', 'min-width: 1080px']) assert.ok(css.includes(`@media (${width})`));
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /html\[data-theme="dark"\]/);
  assert.match(css, /:focus-visible/);
  assert.doesNotMatch(css, /@import|@font-face|url\(/);
});

const block = (selector) => css.slice(css.indexOf(selector)).match(/\{([^}]*)\}/)[1];
const vars = (text) => Object.fromEntries([...text.matchAll(/--([\w-]+):\s*(#[0-9A-F]{6})/gi)].map((m) => [m[1], m[2]]));
const luminance = (hex) => [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
for (const [name, selector] of [['밝게', ':root {'], ['어둡게', 'html[data-theme="dark"] {']]) {
  test(`글자 대비 4.5:1 이상: ${name}`, () => {
    const v = vars(block(selector));
    for (const [fg, bg] of [
      ['ink', 'bg'], ['ink', 'card'], ['muted', 'bg'], ['muted', 'card'], ['gold-text', 'bg'], ['gold-text', 'card'],
      ['on-gold', 'gold'], ['beta-ink', 'gold-soft'], ['beta-ink', 'beta-bg'], ['live-ink', 'live-bg'],
      ['prep-ink', 'card'], ['closed-ink', 'closed-bg'], ['free-ink', 'free-bg'],
    ]) assert.ok(contrast(v[fg], v[bg]) >= 4.5, `${fg}/${bg} ${contrast(v[fg], v[bg]).toFixed(2)}`);
  });
}
test('시스템 어두운 테마의 첫 화면 색은 토글 색과 같다', () => {
  assert.deepEqual(vars(block('html:not([data-theme]) {')), vars(block('html[data-theme="dark"] {')));
});
