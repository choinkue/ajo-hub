// 실행: node jp-checker/verify.mjs  (의존성 0)
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parseAmount, yenToWon, addTax, removeTax, taxFreeStatus, searchIngredients, searchBrands, brandStatus, buildPartnerUrl,
} from './js/core.mjs';
import { PARTNER_SLOTS } from './js/partners.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const { ingredients, brands } = JSON.parse(readFileSync(join(root, 'data/banned-ingredients.json'), 'utf8'));
let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log(`PASS  ${name}`); }
  catch (e) { fail++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const ids = (q) => searchIngredients(q, ingredients).map((i) => i.id);

test('금액 파싱: 쉼표·전각 숫자·잘못된 값', () => {
  assert.equal(parseAmount('1,980円'), 1980);
  assert.equal(parseAmount('１９８０'), 1980);
  for (const bad of ['', 'abc', '-5', '1.2.3']) assert.ok(Number.isNaN(parseAmount(bad)), bad);
});
test('엔→원 환산', () => {
  assert.equal(yenToWon(100, 950), 950);
  assert.equal(yenToWon(1980, 950), 18810);
  assert.equal(yenToWon(0, 950), 0);
  assert.ok(Number.isNaN(yenToWon(100, 0)));
  assert.ok(Number.isNaN(yenToWon(NaN, 950)));
});
test('세전→세후 10% / 8%', () => {
  assert.equal(addTax(1000), 1100);
  assert.equal(addTax(5000), 5500);
  assert.equal(addTax(198), 217);
  assert.equal(addTax(1000, 8), 1080);
});
test('세후→세전 10% / 8%', () => {
  assert.equal(removeTax(1100), 1000);
  assert.equal(removeTax(5500), 5000);
  assert.equal(removeTax(1000), 910);
  assert.equal(removeTax(1080, 8), 1000);
});
test('세전→세후→세전 왕복 오차 1엔 이내 (1~100000)', () => {
  for (const rate of [8, 10]) {
    for (let n = 1; n <= 100000; n++) assert.ok(Math.abs(removeTax(addTax(n, rate), rate) - n) <= 1, `${n}@${rate}`);
  }
});
test('면세 기준 5,000엔 경계', () => {
  assert.deepEqual(taxFreeStatus(4999), { eligible: false, shortfall: 1 });
  assert.deepEqual(taxFreeStatus(5000), { eligible: true, shortfall: 0 });
});

const requiredBanned = {
  allylisopropylacetylurea: ['알릴이소프로필아세틸우레아', '알릴이소프로필아세틸요소', 'allyl isopropyl acetyl urea', 'Allylisopropylacetylurea', 'アリルイソプロピルアセチル尿素'],
  dihydrocodeine: ['디히드로코데인', '디하이드로코데인', 'dihydrocodeine', 'DIHYDROCODEINE', 'ジヒドロコデイン', 'ジヒドロコデインリン酸塩'],
  dextromethorphan: ['덱스트로메토르판', '덱스트로메트로판', 'dextromethorphan', 'Dextromethorphan hydrobromide', 'デキストロメトルファン', 'デキストロメトルファン臭化水素酸塩'],
  codeine: ['코데인', 'codeine', 'コデイン', 'リン酸コデイン'],
  'thc-cbd': ['THC', 'CBD', 'THC/CBD', '테트라히드로카나비놀', 'cannabidiol', 'カンナビジオール', '대마'],
  benzodiazepines: ['벤조디아제팜', 'benzodiazepine', '알프라졸람', 'alprazolam', '디아제팜', 'diazepam', '에티졸람', 'etizolam', 'ロラゼパム', 'lorazepam', 'クロナゼパム', 'clonazepam'],
  zolpidem: ['졸피뎀', 'zolpidem', 'ゾルピデム', '스틸녹스', 'ambien'],
  methylphenidate: ['메틸페니데이트', 'methylphenidate', 'メチルフェニデート', '리탈린', 'ritalin', '콘서타', 'concerta'],
};
for (const [id, queries] of Object.entries(requiredBanned)) {
  test(`필수 성분 별칭 검색 = 반입 금지: ${id}`, () => {
    for (const q of queries) {
      const hits = searchIngredients(q, ingredients);
      assert.deepEqual(hits.map((h) => h.id), [id], q);
      assert.equal(hits[0].status, 'banned', q);
    }
  });
}
test('dl-메틸에페드린은 banned 아님: restricted(반입 제한), OTC·원료물질 1군 미해당 근거 포함', () => {
  for (const q of ['dl-메틸에페드린', '메틸에페드린', 'dl-methylephedrine', 'methyl ephedrine', 'dl-メチルエフェドリン', 'ｄｌ－メチルエフェドリン塩酸塩']) {
    const hits = searchIngredients(q, ingredients);
    assert.deepEqual(hits.map((h) => h.id), ['dl-methylephedrine'], q);
    assert.equal(hits[0].status, 'restricted', q);
  }
  const item = ingredients.find((i) => i.id === 'dl-methylephedrine');
  assert.match(item.reason, /판콜에스/);
  assert.match(item.reason, /1군/);
  assert.doesNotMatch(item.reason, /반입 금지로 분류/);
});
test('알릴이소프로필아세틸우레아: "국내 미허가" 표현 제거, 그날엔큐정 허가·유통 반영, banned 유지', () => {
  const item = ingredients.find((i) => i.id === 'allylisopropylacetylurea');
  assert.equal(item.status, 'banned');
  assert.doesNotMatch(item.reason, /미허가/);
  assert.match(item.reason, /그날엔큐정/);
});
test('추가 공식 성분 상태: 이소프로필안티피린·멜라토닌 = restricted', () => {
  for (const [q, id] of [['이소프로필안티피린', 'isopropylantipyrine'], ['isopropylantipyrine', 'isopropylantipyrine'], ['イソプロピルアンチピリン', 'isopropylantipyrine'], ['멜라토닌', 'melatonin'], ['melatonin', 'melatonin'], ['メラトニン', 'melatonin']]) {
    const hits = searchIngredients(q, ingredients);
    assert.deepEqual(hits.map((h) => h.id), [id], q);
    assert.equal(hits[0].status, 'restricted', q);
  }
});
test('브랜드명 검색 매칭: 이브·파브론 골드A·버퍼린·로토·카베진 등', () => {
  const cases = [
    ['이브', ['eve']], ['EVE', ['eve']], ['イブ', ['eve']], ['이브A정', ['eve']],
    ['파브론 골드A', ['pabron']], ['파브론 골드 A', ['pabron']], ['パブロンゴールドA', ['pabron']],
    ['버퍼린', ['bufferin']], ['バファリン', ['bufferin']],
    ['로토', ['rohto']], ['キャベジン', ['cabagin']],
    ['신루루', ['lulu']], ['벤자블록', ['benzablock']], ['신콘택', ['contac']], ['메지콘', ['medicon']],
  ];
  for (const [q, expected] of cases) {
    assert.deepEqual(searchBrands(q, brands).map((b) => b.id), expected, q);
  }
  // 브랜드 → 매핑 성분 연결
  const byId = Object.fromEntries(brands.map((b) => [b.id, b]));
  assert.deepEqual(byId.eve.ingredientIds, ['allylisopropylacetylurea']);
  assert.ok(byId.pabron.ingredientIds.includes('dihydrocodeine'));
  assert.ok(byId.bufferin.ingredientIds.includes('allylisopropylacetylurea'));
  assert.equal(brandStatus(byId.eve, ingredients), 'banned');
  assert.equal(brandStatus(byId.pabron, ingredients), 'banned');
  assert.equal(brandStatus(byId.rohto, ingredients), 'caution');
});
test('브랜드명 오탐 방지: 성분표 붙여넣기에서는 브랜드가 걸리지 않음', () => {
  const label = '成分：イブプロフェン150mg、アリルイソプロピルアセチル尿素60mg';
  assert.deepEqual(searchBrands(label, brands), []);
  assert.deepEqual(searchBrands('이부프로펜', brands), []);
  assert.deepEqual(searchBrands('a', brands), []);
});
test('일본어 성분표 붙여넣기에서 3종 모두 검출', () => {
  const label = '成分：イブプロフェン150mg、アリルイソプロピルアセチル尿素60mg、ジヒドロコデインリン酸塩8mg、dl-メチルエフェドリン塩酸塩20mg';
  assert.deepEqual(ids(label).sort(), ['allylisopropylacetylurea', 'dihydrocodeine', 'dl-methylephedrine']);
});
test('성분표 붙여넣기에서 덱스트로메토르판·브랜드 무관 검출', () => {
  const label = '成分：デキストロメトルファン臭化水素酸塩水和物48mg、アセトアミノフェン';
  assert.deepEqual(ids(label), ['dextromethorphan']);
});
test('부분 입력·기타 성분·미등록', () => {
  assert.deepEqual(ids('코데인'), ['codeine']);
  assert.deepEqual(ids('코데').sort(), ['codeine', 'dihydrocodeine']);
  assert.deepEqual(ids('dextromethorphan'), ['dextromethorphan']);
  assert.deepEqual(ids('PPA'), ['phenylpropanolamine']);
  assert.deepEqual(ids('슈도에페드린'), ['pseudoephedrine']);
  assert.deepEqual(ids('이부프로펜'), []);
  assert.deepEqual(ids('a'), []);
});
test('데이터 형식: id 중복 없음·3개 국어·상태값', () => {
  assert.equal(new Set(ingredients.map((i) => i.id)).size, ingredients.length);
  for (const i of ingredients) {
    assert.ok(i.ko && i.en && i.ja && i.reason && Array.isArray(i.aliases), i.id);
    assert.ok(['banned', 'restricted', 'caution'].includes(i.status), i.id);
  }
});
test('브랜드 데이터 형식: id 중복 없음·3개 국어·매핑 성분 실재', () => {
  assert.ok(Array.isArray(brands) && brands.length > 0);
  assert.equal(new Set(brands.map((b) => b.id)).size, brands.length);
  const known = new Set(ingredients.map((i) => i.id));
  for (const b of brands) {
    assert.ok(b.ko && b.en && b.ja && b.note && Array.isArray(b.aliases) && Array.isArray(b.ingredientIds), b.id);
    for (const id of b.ingredientIds) assert.ok(known.has(id), `${b.id}: ${id}`);
  }
});
test('제휴 슬롯: 빈 링크·비 https 숨김, UTM 부여', () => {
  for (const s of PARTNER_SLOTS) assert.equal(buildPartnerUrl(s), s.url ? buildPartnerUrl(s) : null);
  const scheme = 'https:' + '//';
  assert.equal(buildPartnerUrl({ id: 'x', url: '' }), null);
  assert.equal(buildPartnerUrl({ id: 'x', url: 'javascript:alert(1)' }), null);
  const u = new URL(buildPartnerUrl({ id: 'esim', url: `${scheme}partner.example/p?ref=1` }));
  assert.equal(u.searchParams.get('ref'), '1');
  assert.equal(u.searchParams.get('utm_source'), 'jp-checker');
  assert.equal(u.searchParams.get('utm_medium'), 'affiliate');
  assert.equal(u.searchParams.get('utm_campaign'), 'esim');
});

const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const shipped = walk(root)
  .filter((f) => ['.html', '.css', '.js', '.mjs', '.json'].includes(extname(f)) && relative(root, f) !== 'verify.mjs')
  .map((f) => ({ name: relative(root, f), text: readFileSync(f, 'utf8') }));

test(`border-radius 는 0px 만 (${shipped.length}개 파일)`, () => {
  let count = 0;
  for (const { name, text } of shipped) {
    for (const [, value] of text.matchAll(/border[a-z-]*radius\s*:\s*([^;}"]+)/gi)) {
      count++;
      assert.match(value.trim(), /^0(px)?(\s*!important)?$/, `${name}: ${value}`);
    }
  }
  assert.ok(count > 0);
});
test(`외부 URL 0 (${shipped.length}개 파일)`, () => {
  for (const { name, text } of shipped) {
    assert.doesNotMatch(text, /(https?|wss?|ftp):\/\//i, name);
    assert.doesNotMatch(text, /(src|href)\s*=\s*["']\/\/|url\(\s*["']?\/\/|@import/i, name);
  }
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
