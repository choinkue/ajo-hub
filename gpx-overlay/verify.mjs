// 실행: node gpx-overlay/verify.mjs  (의존성 0)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const dir = fileURLToPath(new URL('.', import.meta.url));
const read = (p) => readFileSync(join(dir, p), 'utf8');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(read('js/core.js'), sandbox);
const C = sandbox.GPXCore;

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + ' — ' + e.message); }
}
function ok(v, msg) { if (!v) throw new Error(msg || 'assertion failed'); }
function eq(a, b) { ok(a === b, `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); }
function near(a, b, tol) { ok(Math.abs(a - b) <= tol, `expected ${b}±${tol}, got ${a}`); }

// 적도 기준 남북 일직선 (i번째 점은 i*stepM 미터, i*stepS 초)
const DEG_M = 6371000 * Math.PI / 180;
const line = (n, stepM, stepS) => Array.from({ length: n }, (_, i) =>
  ({ lat: i * stepM / DEG_M, lon: 0, ele: 0, time: i * stepS * 1000 }));

console.log('계산');
test('Haversine: 위도 1° = 111,194.9 m', () => near(C.haversine({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }), 111194.9, 0.5));
test('Haversine: 서울–부산 직선 약 325 km', () => near(C.haversine({ lat: 37.5665, lon: 126.978 }, { lat: 35.1796, lon: 129.0756 }) / 1000, 325, 3));
test('Haversine: 같은 점 0, 날짜변경선 횡단', () => {
  eq(C.haversine({ lat: 5, lon: 5 }, { lat: 5, lon: 5 }), 0);
  near(C.haversine({ lat: 0, lon: 179.999 }, { lat: 0, lon: -179.999 }), 222.39, 0.1);
});
test('페이스: 5km 25분 = 5\'00"', () => eq(C.formatPace(C.pace(5000, 1500)), '5\'00"'));
test('페이스: 초 반올림 올림 처리(359.6 → 6\'00")', () => eq(C.formatPace(359.6), '6\'00"'));
test('페이스: 거리·시간 없으면 null', () => { eq(C.pace(0, 10), null); eq(C.pace(10, null), null); eq(C.formatPace(null), '--'); });
test('시간 표기', () => { eq(C.formatDuration(65), '1:05'); eq(C.formatDuration(3605), '1:00:05'); eq(C.formatDuration(null), '--'); });
test('고도: 10→30→20→50 = 50 m', () => eq(C.elevationGain([[10, 30, 20, 50].map((ele) => ({ ele }))]), 50));
test('고도: ±2 m 노이즈는 0', () => eq(C.elevationGain([[10, 12, 10, 12, 11, 12].map((ele) => ({ ele }))]), 0));
test('고도: 1 m씩 완만한 오르막 누적', () => eq(C.elevationGain([Array.from({ length: 31 }, (_, i) => ({ ele: i }))]), 30));
test('고도: 데이터 없으면 null, 구간 경계는 제외', () => {
  eq(C.elevationGain([[{ ele: null }, { ele: null }]]), null);
  eq(C.elevationGain([[{ ele: 0 }, { ele: 0 }], [{ ele: 100 }, { ele: 100 }]]), 0);
});
test('통계: 1 km / 300 s', () => {
  const s = C.computeStats([line(101, 10, 3)]);
  near(s.distance, 1000, 0.01); eq(s.elapsed, 300); near(s.pace, 300, 0.01); near(s.maxSpeed, 10 / 3, 0.01);
});
test('통계: 구간 사이 간격은 거리에서 제외', () => {
  const a = line(11, 10, 3);
  const b = a.map((p) => ({ ...p, lat: p.lat + 1, time: p.time + 600000 }));
  near(C.computeStats([a, b]).distance, 200, 0.01);
});
test('통계: 시간 없으면 시간·페이스·최고속도 null', () => {
  const s = C.computeStats([line(3, 100, 1).map((p) => ({ ...p, time: null }))]);
  eq(s.elapsed, null); eq(s.pace, null); eq(s.maxSpeed, null);
});
test('최고 속도: 빠른 구간 반영', () => {
  const pts = line(61, 3, 1);
  for (let i = 31; i < pts.length; i++) pts[i].lat = pts[i - 1].lat + (i <= 40 ? 6 : 3) / DEG_M;
  near(C.maxSpeed([pts]), 6, 0.05);
});
test('트림: 2 km → 가운데 1 km, 끝점 보간', () => {
  const t = C.trimSegments([line(9, 250, 60)], 500);
  near(C.segmentDistance(t[0]), 1000, 0.01);
  near(t[0][0].lat * DEG_M, 500, 0.01); near(t[0].at(-1).lat * DEG_M, 1500, 0.01);
});
test('트림: 1 km 이하는 빈 경로', () => eq(C.trimSegments([line(11, 100, 30)], 500).length, 0));
test('트림: 여러 구간(400 m × 3 → 200 m)', () => {
  const a = line(5, 100, 30);
  const segs = [0, 1, 2].map((k) => a.map((p) => ({ ...p, lat: p.lat + k })));
  near(C.trimSegments(segs, 500).reduce((s, x) => s + C.segmentDistance(x), 0), 200, 0.01);
});
test('연말결산: 연도 필터·월별 합계', () => {
  const act = (y, m, distance) => ({ stats: { start: new Date(y, m, 15).getTime(), distance, elapsed: 600, gain: 10 } });
  const r = C.yearRecap([act(2026, 0, 1000), act(2026, 0, 2000), act(2026, 11, 500), act(2025, 0, 9999)], 2026);
  eq(r.count, 3); eq(r.distance, 3500); eq(r.elapsed, 1800); eq(r.gain, 30);
  eq(r.months[0], 3000); eq(r.months[11], 500); eq(r.months.length, 12);
});

console.log('프리셋·라이선스');
test('PRESETS: 기본/Pro 차이', () => {
  const { basic, pro } = C.PRESETS;
  ok(basic.watermark && !pro.watermark); ok(!basic.elevationProfile && pro.elevationProfile);
  ok(basic.template !== pro.template && basic.fonts.hero !== pro.fonts.hero);
  eq(basic.exportScale, 1); eq(pro.exportScale, 2);
});
test('라이선스 형식 검증', () => {
  ok(C.isLicenseFormat('AJO-PRO-AB12-CD34')); ok(C.isLicenseFormat(' ajo-pro-ab12-cd34 '));
  for (const bad of ['', null, 'AJO-PRO-AB12', 'XXX-PRO-AB12-CD34', 'AJO-PRO-AB1!-CD34']) ok(!C.isLicenseFormat(bad), String(bad));
});

console.log('데모 데이터');
test('demo.gpx 와 demo-data.js 동일', () => {
  const s = {}; s.window = s; vm.createContext(s); vm.runInContext(read('js/demo-data.js'), s);
  eq(s.GPX_DEMO, read('sample/demo.gpx'));
});
test('demo.gpx: 1 km 초과, 가상 좌표(태평양)', () => {
  const pts = [...read('sample/demo.gpx').matchAll(/lat="([-\d.]+)" lon="([-\d.]+)"/g)].map((m) => ({ lat: +m[1], lon: +m[2] }));
  ok(pts.length > 100); ok(C.segmentDistance(pts) > 1000);
  ok(pts.every((p) => Math.abs(p.lat - 10) < 0.1 && Math.abs(p.lon + 150) < 0.1));
});

console.log('정적 점검');
const walk = (d) => readdirSync(d).flatMap((n) => statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]);
const all = walk(dir).map((p) => relative(dir, p));
const app = all.filter((p) => /\.(html|css|js|gpx)$/.test(p));
const code = all.filter((p) => /\.(html|js)$/.test(p));
const hits = (files, re, strip = (s) => s) => files.filter((f) => re.test(strip(read(f))));

test('border-radius 는 모두 0', () => {
  let count = 0;
  for (const f of app) for (const m of read(f).matchAll(/border(?:-[a-z]+)*-radius\s*:\s*([^;}"']+)/gi)) {
    count++; ok(/^0(px)?(\s*!important)?$/.test(m[1].trim()), `${f}: ${m[1]}`);
  }
  ok(count > 0, '전역 규칙 없음');
  eq(hits(code, /roundRect|borderRadius/).join(), '');
});
test('외부 URL 0 (XML 네임스페이스 식별자 제외)', () => {
  const strip = (s) => s.replace(/xmlns=\\?"http:\/\/www\.topografix\.com\/GPX\/1\/1\\?"/g, '');
  eq(hits(app, /(https?:|wss?:)\/\/|(?:src|href)\s*=\s*["']\/\/|url\(\s*["']?\/\/|@import/i, strip).join(), '');
});
test('네트워크 API 미사용', () => eq(hits(code, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\bimport\s*\(/).join(), ''));
test('HTML 주입 API 미사용', () => eq(hits(code, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function|createContextualFragment|srcdoc/).join(), ''));
test('CSP: connect-src none', () => ok(read('index.html').includes("connect-src 'none'")));
test('file:// 호환: ES 모듈 스크립트 없음', () => ok(!/type\s*=\s*["']module/.test(read('index.html'))));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
