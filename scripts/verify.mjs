// 정적 검증: node scripts/verify.mjs  (의존성 0)
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
function walk(dir) {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    if (e.name === ".git" || e.name === "node_modules") return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}
const files = walk(".");
let failed = 0;
function check(name, problems, note = "") {
  if (problems.length) {
    failed++;
    console.log(`FAIL ${name} (${problems.length})`);
    for (const p of problems) console.log(`     - ${p}`);
  } else console.log(`PASS ${name}${note ? ` — ${note}` : ""}`);
}

// 1. border-radius 는 0 만
const styled = files.filter((f) => /\.(css|html|js|svg)$/.test(f));
const radius = [];
for (const f of styled) {
  const src = read(f);
  for (const m of src.matchAll(/(?:border(?:-[a-z]+)*-radius|borderRadius)\s*[:=]\s*["']?([^;"'}\n]+)/g)) {
    if (!/^0(px|%)?(\s*!important)?$/.test(m[1].trim())) radius.push(`${f}: ${m[0]}`);
  }
  if (/\.roundRect\s*\(|<rect[^>]*\srx=/.test(src)) radius.push(`${f}: rounded rect`);
}
check("border-radius 0 위반 없음", radius, `${styled.length}개 파일`);

// 2. 필수 메타 태그
const html = read("index.html");
const meta = {};
for (const m of html.matchAll(/<meta\s+(?:property|name)="([^"]+)"\s+content="([^"]*)"/g)) meta[m[1]] = m[2];
const need = ["description", "viewport", "og:title", "og:description", "og:image", "og:url", "og:image:width", "og:image:height", "twitter:card"];
const metaBad = need.filter((k) => !meta[k]).map((k) => `${k} 없음`);
for (const k of ["og:image", "og:url"]) if (meta[k] && !meta[k].startsWith("https://")) metaBad.push(`${k} 절대 URL 아님`);
if (meta["twitter:card"] !== "summary_large_image") metaBad.push("twitter:card 값");
for (const rel of ["icon", "apple-touch-icon"]) if (!html.includes(`rel="${rel}"`)) metaBad.push(`${rel} 없음`);
const png = readFileSync(join(ROOT, "assets/og-card.png"));
const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
if (w !== 1200 || h !== 630 || meta["og:image:width"] !== "1200" || meta["og:image:height"] !== "630") metaBad.push(`og 크기 ${w}×${h}`);
check("필수 메타 태그 · OG 카드", metaBad, `og-card ${w}×${h}`);

// 3. 상대 링크
const links = [];
let count = 0;
for (const f of files.filter((f) => /\.(html|css)$/.test(f))) {
  const src = read(f);
  const refs = f.endsWith(".css")
    ? [...src.matchAll(/url\(\s*["']?([^"')]+)/g)]
    : [...src.matchAll(/\s(?:href|src|data-src)="([^"]*)"/g)];
  const ids = new Set([...src.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  // 해시 라우터가 처리하는 가상 주소
  if (f === "index.html") for (const v of src.matchAll(/data-view="([^"]+)"/g)) ids.add(v[1]);
  for (const [, ref] of refs) {
    if (/^(https?:|mailto:|data:|blob:)/.test(ref)) continue;
    count++;
    if (ref.startsWith("#")) { if (!ids.has(ref.slice(1))) links.push(`${f}: ${ref}`); continue; }
    let target = join(ROOT, dirname(f), ref.split(/[?#]/)[0]);
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, "index.html");
    if (!existsSync(target)) links.push(`${f}: ${ref}`);
  }
}
const og = meta["og:image"]?.replace(meta["og:url"], "");
if (!og || !existsSync(join(ROOT, og))) links.push("og:image 파일 없음");
check("상대 링크 깨짐 없음", links, `${count}개 확인`);

// 4. run-globe 파일 존재 · 외부 URL 0
const required = ["index.html", "run-globe.css", "gpx.js", "globe.js", "app.js", "sample/demo.gpx", "sample/demo.js"].map((f) => `run-globe/${f}`);
check("run-globe 파일 존재", required.filter((f) => !existsSync(join(ROOT, f))), `${required.length}개`);
const ext = [];
for (const f of files.filter((f) => relative("run-globe", f).startsWith("..") === false)) {
  const src = read(f);
  for (const m of src.matchAll(/(?:https?|wss?):\/\/[^\s"'<>)]*|["'(]\/\/[a-z0-9.-]+\.[a-z]{2,}/gi)) ext.push(`${f}: ${m[0]}`);
  if (/\b(fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts)/.test(src)) ext.push(`${f}: 네트워크 API`);
}
check("run-globe 외부 URL · 네트워크 API 없음", ext);

// 5. CDN 글꼴/스크립트 제거
check("외부 CDN 리소스 없음",
  [...html.matchAll(/<(?:link[^>]*rel="(?:stylesheet|preconnect)"[^>]*|script[^>]*)(?:href|src)="(https?:[^"]+)"/g)].map((m) => m[1]));

// 6. 390px 미디어쿼리
check("390px 미디어쿼리 존재",
  ["styles.css", "run-globe/run-globe.css"].filter((f) => !/@media[^{]*390px/.test(read(f))));

// 7. 이미지 속성
check("img alt · width · height · loading=lazy",
  [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0])
    .filter((t) => !/\salt=/.test(t) || !/\swidth=/.test(t) || !/\sheight=/.test(t) || !/loading="lazy"/.test(t)));

// 8. 계산 로직 (DOM 없이 가능한 부분)
const box = {};
vm.runInNewContext(read("run-globe/gpx.js"), box);
const { haversine, stats, trim } = box.RGpx;
const line = [Array.from({ length: 201 }, (_, i) => ({ lat: 0, lon: i * 0.0001, ele: i % 2, t: i * 4 }))];
const s = stats(line), cut = trim(line, 500);
const len = (segs) => segs.reduce((a, g) => a + g.slice(1).reduce((x, p, i) => x + haversine(g[i], p), 0), 0);
const calc = [];
if (Math.abs(haversine({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }) - 111195) > 1) calc.push("haversine 1°");
if (Math.abs(len(cut) - (s.distance - 1000)) > 0.5) calc.push(`trim ${len(cut)}`);
if (trim([line[0].slice(0, 50)], 500).length) calc.push("1km 이하 트림");
if (s.time !== 800 || Math.abs(s.pace - 800 / (s.distance / 1000)) > 0.01) calc.push("시간/페이스");
if (s.gain !== 0) calc.push("고도 노이즈 무시");
check("거리 · 페이스 · 트림 계산", calc);

console.log(failed ? `\n${failed}개 검사 실패` : "\n모든 검사 통과");
process.exit(failed ? 1 : 0);
