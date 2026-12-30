// OG 카드(1200×630)와 아이콘 PNG 재생성: node scripts/make-og.mjs
// Playwright + Chromium, 한글 글꼴(예: Noto Sans CJK)이 필요하다. 사이트 실행에는 필요 없다.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const assets = (name) => fileURLToPath(new URL(`../assets/${name}`, import.meta.url));
const svg = readFileSync(assets("favicon.svg"), "utf8");

const card = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;padding:64px 72px;background:#0A0A0B;color:#F4F5F7;display:flex;flex-direction:column;justify-content:space-between;
font-family:system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR","Malgun Gothic",sans-serif}
.k{font:700 26px ui-monospace,monospace;letter-spacing:.14em;color:#FF5A1F}
h1{font-size:116px;line-height:1.08;letter-spacing:-.04em;font-weight:800}
h1 span{color:#FF5A1F}
.row{display:flex;gap:12px}
.row b{flex:1;display:flex;align-items:center;height:80px;padding:18px 20px;border:2px solid #FF5A1F;font-size:28px}
.row b:first-child{background:#FF5A1F;color:#0A0A0B}
</style>
<p class="k">AJO_HUB / @a.jo_c / 2026</p>
<h1>가민 데이터 ×<br><span>AI 활용법</span></h1>
<div class="row"><b>01 가민 AI</b><b>02 생체마스터</b><b>R-GLOBE</b></div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(card);
await page.screenshot({ path: assets("og-card.png") });
for (const [name, size] of [["apple-touch-icon.png", 180], ["favicon-32.png", 32]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: assets(name) });
}
await browser.close();
console.log("wrote assets/og-card.png, apple-touch-icon.png, favicon-32.png");
