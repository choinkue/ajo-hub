// DOM에 의존하지 않는 순수 함수. app.js 와 verify.mjs 가 함께 씁니다.
export const TAX_STANDARD = 10;
export const TAX_REDUCED = 8; // 음식료품(주류·외식 제외)
export const TAXFREE_MIN_YEN = 5000; // 세전, 같은 매장·같은 날 합계

const valid = (n) => Number.isFinite(n) && n >= 0;

export function parseAmount(text) {
  const s = String(text ?? '').normalize('NFKC').replace(/[,\s¥円엔원]/g, '');
  if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}

export function yenToWon(yen, ratePer100) {
  if (!valid(yen) || !valid(ratePer100) || ratePer100 === 0) return NaN;
  return Math.round((yen * ratePer100) / 100);
}

// 세전 → 세후 (1엔 미만 버림)
export function addTax(net, rate = TAX_STANDARD) {
  if (!valid(net)) return NaN;
  return Math.floor((net * (100 + rate)) / 100);
}

// 세후 → 세전 (세액의 1엔 미만을 버림)
export function removeTax(gross, rate = TAX_STANDARD) {
  if (!valid(gross)) return NaN;
  return gross - Math.floor((gross * rate) / (100 + rate));
}

export function taxFreeStatus(net) {
  if (!valid(net)) return null;
  return { eligible: net >= TAXFREE_MIN_YEN, shortfall: Math.max(0, TAXFREE_MIN_YEN - net) };
}

export function normalize(text) {
  return String(text ?? '').normalize('NFKC').toLowerCase().replace(/[\s\-‐-―・·.]/g, '');
}

// 1) 입력(성분표 붙여넣기 포함) 안에 들어 있는 성분을 긴 이름부터 찾고,
// 2) 하나도 없으면 입력이 이름의 일부인 성분을 찾습니다.
export function searchIngredients(query, ingredients) {
  let rest = normalize(query);
  if (rest.length < 2) return [];
  const names = ingredients
    .flatMap((item) => [item.ko, item.en, item.ja, ...item.aliases].map((n) => ({ item, key: normalize(n) })))
    .sort((a, b) => b.key.length - a.key.length);

  const found = new Set();
  const whole = rest;
  for (const { item, key } of names) {
    const shortLatin = /^[a-z]{1,3}$/.test(key);
    if (shortLatin ? whole !== key : !rest.includes(key)) continue;
    found.add(item);
    rest = rest.split(key).join('|');
  }
  if (!found.size) {
    for (const { item, key } of names) if (key.includes(whole)) found.add(item);
  }
  const order = { banned: 0, restricted: 1, caution: 2 };
  return [...found].sort((a, b) => order[a.status] - order[b.status]);
}

// 링크가 비었거나 https 가 아니면 null → 슬롯 숨김
export function buildPartnerUrl(slot) {
  if (!slot?.url) return null;
  let url;
  try { url = new URL(slot.url); } catch { return null; }
  if (url.protocol !== 'https:') return null;
  const utm = { utm_source: 'jp-checker', utm_medium: 'affiliate', utm_campaign: slot.campaign || slot.id };
  for (const [k, v] of Object.entries(utm)) url.searchParams.set(k, v);
  return url.toString();
}
