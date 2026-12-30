import {
  parseAmount, yenToWon, addTax, removeTax, taxFreeStatus,
  searchIngredients, searchBrands, brandStatus, buildPartnerUrl,
} from './core.mjs';
import { PARTNER_SLOTS } from './partners.mjs';

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString('ko-KR');
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};

// ── 환산
const RATE_KEY = 'jpchecker.rate';
try {
  const saved = localStorage.getItem(RATE_KEY);
  if (saved) $('rate').value = saved;
} catch { /* 저장소를 못 쓰면 기본값 사용 */ }

function renderFx() {
  const rate = parseAmount($('rate').value);
  const yen = parseAmount($('yen').value);
  const won = yenToWon(yen, rate);
  $('won').textContent = Number.isNaN(won) ? '— 원' : `${fmt(won)}원`;
  $('per100').textContent = rate > 0 ? `100엔 = ${fmt(rate)}원 기준` : '환율을 입력하세요';
}
$('yen').addEventListener('input', renderFx);
$('rate').addEventListener('input', () => {
  try { localStorage.setItem(RATE_KEY, $('rate').value); } catch { /* 무시 */ }
  renderFx();
  renderTax(lastTaxSource);
});

// ── 세전/세후
let lastTaxSource = 'net';
function renderTax(source) {
  lastTaxSource = source;
  const rate = Number(document.querySelector('input[name="taxrate"]:checked').value);
  const value = parseAmount($(source).value);
  const other = source === 'net' ? 'gross' : 'net';
  const result = source === 'net' ? addTax(value, rate) : removeTax(value, rate);
  $(other).value = Number.isNaN(result) ? '' : String(result);
  if (Number.isNaN(result)) {
    $('taxinfo').textContent = '';
    $('taxfree').textContent = '';
    return;
  }
  const net = source === 'net' ? value : result;
  const gross = source === 'net' ? result : value;
  const won = yenToWon(gross, parseAmount($('rate').value));
  $('taxinfo').textContent = `소비세 ${fmt(gross - net)}엔` + (Number.isNaN(won) ? '' : ` · 세후 약 ${fmt(won)}원`);
  const status = taxFreeStatus(net);
  $('taxfree').textContent = status.eligible
    ? '면세(免税) 기준 5,000엔 이상 충족'
    : `면세(免税) 기준까지 세전 ${fmt(status.shortfall)}엔 부족`;
  $('taxfree').dataset.ok = String(status.eligible);
}
$('net').addEventListener('input', () => renderTax('net'));
$('gross').addEventListener('input', () => renderTax('gross'));
document.querySelectorAll('input[name="taxrate"]').forEach((r) => r.addEventListener('change', () => renderTax(lastTaxSource)));

// ── 성분·브랜드 검색
const LABEL = { banned: '반입 금지', restricted: '반입 제한', caution: '주의' };
const ORDER = { banned: 0, restricted: 1, caution: 2 };
let ingredients = null;
let brands = [];
let loadFailed = false;

function card(item) {
  const box = el('article', '', `hit ${item.status}`);
  box.append(el('span', LABEL[item.status], 'badge'), el('h3', item.ko));
  const sub = el('p', `${item.en} · `, 'sub');
  const ja = el('span', item.ja);
  ja.lang = 'ja';
  sub.append(ja);
  box.append(sub, el('p', item.reason));
  return box;
}

function brandCard(brand) {
  const status = brandStatus(brand, ingredients);
  const box = el('article', '', `hit brand ${status}`);
  box.append(el('span', `${LABEL[status]} · 브랜드`, 'badge'), el('h3', brand.ko));
  const sub = el('p', `${brand.en} · `, 'sub');
  const ja = el('span', brand.ja);
  ja.lang = 'ja';
  sub.append(ja);
  box.append(sub, el('p', brand.note));
  return box;
}

function renderSearch() {
  const q = $('q').value.trim();
  const out = $('results');
  out.replaceChildren();
  if (loadFailed) return out.append(el('p', '성분 사전을 불러오지 못했습니다. 판정할 수 없습니다.', 'warn'));
  if (!ingredients || q.length < 2) return;

  const brandHits = searchBrands(q, brands);
  const hits = searchIngredients(q, ingredients);
  // 브랜드에 매핑된 성분도 함께 보여 주고, 이미 직접 검출된 성분은 중복해서 넣지 않습니다.
  const merged = [...hits];
  for (const brand of brandHits) {
    for (const id of brand.ingredientIds || []) {
      const item = ingredients.find((i) => i.id === id);
      if (item && !merged.includes(item)) merged.push(item);
    }
  }
  merged.sort((a, b) => ORDER[a.status] - ORDER[b.status]);

  if (!brandHits.length && !merged.length) {
    return out.append(el('p', '사전에 없는 성분·브랜드입니다. 반입해도 된다는 뜻이 아닙니다. 관세청·식약처에 확인하세요.', 'warn'));
  }
  out.append(...brandHits.map(brandCard), ...merged.map(card));
}

function renderList() {
  $('all').replaceChildren(...ingredients.map((i) => {
    const li = el('li');
    const button = el('button', `${LABEL[i.status]} · ${i.ko}`, i.status);
    button.type = 'button';
    button.addEventListener('click', () => { $('q').value = i.ko; renderSearch(); $('q').focus(); });
    li.append(button);
    return li;
  }));
}

function renderBrandList() {
  const list = $('brand-all');
  if (!list) return;
  list.replaceChildren(...brands.map((b) => {
    const li = el('li');
    const status = brandStatus(b, ingredients);
    const button = el('button', `${LABEL[status]} · ${b.ko}`, status);
    button.type = 'button';
    button.addEventListener('click', () => { $('q').value = b.ko; renderSearch(); $('q').focus(); });
    li.append(button);
    return li;
  }));
}

$('q').addEventListener('input', renderSearch);
fetch(new URL('../data/banned-ingredients.json', import.meta.url))
  .then((res) => { if (!res.ok) throw new Error(res.status); return res.json(); })
  .then((data) => {
    ingredients = data.ingredients;
    brands = data.brands || [];
    $('updated').textContent = data.updated;
    renderList();
    renderBrandList();
    renderSearch();
  })
  .catch(() => { loadFailed = true; renderSearch(); });

// ── 제휴 슬롯
const links = PARTNER_SLOTS.map((slot) => ({ slot, href: buildPartnerUrl(slot) })).filter((s) => s.href);
if (links.length) {
  $('partners').hidden = false;
  $('partner-list').replaceChildren(...links.map(({ slot, href }) => {
    const a = el('a', slot.label);
    Object.assign(a, { href, target: '_blank', rel: 'sponsored noopener noreferrer' });
    return a;
  }));
}

renderFx();
