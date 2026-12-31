import { test } from 'node:test';
import assert from 'node:assert/strict';
import { APPS, BADGE_KINDS, CATEGORIES } from '../js/data.js';
import { countByCategory } from '../js/filter.js';

const GH = 'https://gdhan77-cell.github.io/';
const HT = 'https://hansoltalk.kr/';
// [id, 분류, 이름, 주소, 배지, badgeKind, 태그]
const EXPECTED = [
  ['saju', 'myeongni', '한솔 명리 AI 사주', `${GH}hansol-saju/`, '운영 중 · 베타 2/28', 'live-beta', '명리, 사주, 타로, 무료 맛보기'],
  ['myeongni-jeonghae', 'myeongni', '『명리정해 — 기초부터 간명까지』', `${GH}hansol-myeongni-jeonghae/`, '출시 준비 중(시안)', 'prep', '도서, 명리, 안내서, 시안'],
  ['myeongni-academy', 'myeongni', '한솔 명리 아카데미', `${GH}hansol-myeongni-academy/`, '비공개 베타 준비', 'closed-beta', '명리, 강의, 학습, 준비 중'],
  ['bookshop', 'books', '한솔 통합 서점', `${GH}hansol-bookshop/`, '운영 중', 'live', '서점, 도서, 책'],
  ['philosophy', 'books', '『바람의 정원, 철학을 걷다』', `${HT}philosophy/`, '운영 중', 'live', '도서, 철학, 에세이, 맛보기'],
  ['wind', 'books', '『바람이 분다, 생각해야겠다』', `${HT}wind/`, '운영 중', 'live', '도서, 철학, 에세이'],
  ['ilju60', 'books', '『일주별 낭송시 추천 — 60일주와 시의 만남』', `${GH}hansol-60ilju-poems/`, '출시 준비 중(시안)', 'prep', '도서, 시낭송, 60일주, 시안'],
  ['practice', 'recite', '한솔 시낭송·표준발음 연습실', `${HT}practice/`, '무료 도구', 'free', '시낭송, 표준발음, 연습'],
  ['recite-studio', 'recite', '한솔 시낭송 스튜디오', `${GH}hansol-recite-studio/`, '무료 도구', 'free', '시낭송, 영상, 디카시, 무료'],
  ['recite-academy', 'recite', '한솔 시낭송 아카데미', `${GH}hansol-recite-academy/`, '비공개 베타 준비', 'closed-beta', '시낭송, 강의, 준비 중'],
  ['writer-studio', 'writing', '한솔 작가 아카이브 & 퇴고 스튜디오', `${GH}hansol-writer-studio/`, '무료 도구', 'free', '작가, 퇴고, 원고, 아카이브'],
  ['content-converter', 'writing', '한솔 콘텐츠 3종 변환기', `${GH}hansol-content-converter/`, '무료 도구', 'free', '글쓰기, 변환, 블로그, 쇼츠'],
  ['free-ai-hub', 'ai', '무료 AI 자동 전환 허브', `${GH}free-ai-hub/`, '무료 도구', 'free', 'AI, 무료, 키, 자동 전환'],
  ['hansoltalk', 'ai', '한솔 토크 살롱', HT, '운영 중', 'live', '홈, 브랜드, 살롱'],
];
const EXTRAS = {
  saju: [`${GH}hansol-saju/v2/`, '새 버전(v2) 열기'],
  'writer-studio': [`${GH}hansol-writer-studio/studio.html`, '퇴고 스튜디오 바로 열기'],
};

test('분류 5개의 id·라벨·순서', () => {
  assert.deepEqual(CATEGORIES, [
    { id: 'myeongni', label: '명리 상담·공부' },
    { id: 'books', label: '한솔 서점·도서' },
    { id: 'recite', label: '시낭송·연습·영상' },
    { id: 'writing', label: '창작·작가 도구' },
    { id: 'ai', label: 'AI·기타 허브' },
  ]);
});
test('배지 종류 5개', () => {
  assert.deepEqual(BADGE_KINDS, ['live-beta', 'live', 'prep', 'closed-beta', 'free']);
});
test('앱은 14개이고 id가 모두 다르다', () => {
  assert.equal(APPS.length, 14);
  assert.equal(new Set(APPS.map((a) => a.id)).size, 14);
});
test('앱 순서', () => {
  assert.deepEqual(APPS.map((a) => a.id), EXPECTED.map(([id]) => id));
});

for (const [i, [id, category, name, url, badge, badgeKind, tags]] of EXPECTED.entries()) {
  test(`앱 계약: ${id}`, () => {
    const app = APPS[i];
    const keys = ['id', 'name', 'category', 'url', 'badge', 'badgeKind', 'desc', 'tags'];
    if (EXTRAS[id]) keys.push('extraUrl', 'extraLabel');
    assert.deepEqual(Object.keys(app).sort(), keys.sort());
    assert.deepEqual(
      [app.category, app.name, app.url, app.badge, app.badgeKind, app.tags],
      [category, name, url, badge, badgeKind, tags.split(', ')],
    );
    assert.ok(app.tags.length >= 2 && app.tags.length <= 4);
    assert.ok(BADGE_KINDS.includes(app.badgeKind));
    assert.ok(CATEGORIES.some((c) => c.id === app.category));
    assert.match(app.desc, /[다원]\.$/);
  });
}

test('분류별 앱 수 3/4/3/2/2', () => {
  assert.deepEqual(countByCategory(APPS), { all: 14, myeongni: 3, books: 4, recite: 3, writing: 2, ai: 2 });
});
test('보조 주소는 두 앱에만 있다', () => {
  const found = APPS.filter((a) => a.extraUrl).map((a) => [a.id, [a.extraUrl, a.extraLabel]]);
  assert.deepEqual(Object.fromEntries(found), EXTRAS);
});
test('전체 주소는 허용한 16개와 정확히 같다 (앱 14 + 보조 2)', () => {
  const allowed = [...EXPECTED.map((row) => row[3]), ...Object.values(EXTRAS).map(([url]) => url)];
  const actual = APPS.flatMap((a) => (a.extraUrl ? [a.url, a.extraUrl] : [a.url]));
  assert.deepEqual(actual.sort(), allowed.sort());
  assert.equal(new Set(actual).size, 16);
});
test('시안 앱은 가격이 확정 전 예시라고 밝힌다', () => {
  const prep = APPS.filter((a) => a.badgeKind === 'prep');
  assert.equal(prep.length, 2);
  for (const app of prep) assert.ok(app.desc.includes('가격과 출간일은 확정 전 예시입니다.'));
});
test('베타 날짜와 책 가격 문구', () => {
  const desc = (id) => APPS.find((a) => a.id === id).desc;
  assert.ok(desc('saju').endsWith('베타 특가는 2027년 2월 28일까지입니다.'));
  assert.ok(desc('philosophy').endsWith('12,000원.'));
  assert.ok(desc('wind').endsWith('15,000원.'));
});
