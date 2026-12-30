#!/usr/bin/env node
// ajo-hub 자동 QA. 사용법: node run.mjs [--root <사이트 폴더>] [--out <보고서 경로>] [--skip-external]
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { startServer, findHtml, resolveFile } from './lib/site.mjs';
import { layoutCheck, contrastCheck, documentCheck } from './lib/browser-checks.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const { values: args } = parseArgs({
  options: { root: { type: 'string' }, out: { type: 'string' }, 'skip-external': { type: 'boolean' } },
});
const root = path.resolve(args.root || path.join(here, '../..'));
const out = path.resolve(args.out || path.join(here, 'report.md'));
const shots = path.join(here, 'artifacts');

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
];
const MIN_TARGET = 44;

const results = []; // { page, check, status: PASS|FAIL|WARN|SKIP, items }
const record = (page, check, items, level = 'FAIL') => {
  const list = [...new Set(items)];
  results.push({ page, check, status: list.length ? level : 'PASS', items: list });
};
/** 같은 항목이 여러 화면·뷰포트에 나오면 한 줄로 합친다 */
const collect = (map, item, where) => {
  if (!map.has(item)) map.set(item, new Set());
  map.get(item).add(where);
};
const flat = (map) => [...map].map(([item, where]) => `${item} — @ ${[...where].join(', ')}`);

async function main() {
  const server = await startServer(root);
  const browser = await chromium.launch();
  const externalLinks = new Map(); // url → Set(page)
  const externalRequests = new Map(); // url → 결과
  try {
    const queue = await findHtml(root);
    if (!queue.length) throw new Error(`HTML 파일이 없습니다: ${root}`);
    await mkdir(shots, { recursive: true });

    for (let i = 0; i < queue.length; i++) {
      const name = queue[i];
      const url = `${server.origin}/${name.split('/').map(encodeURIComponent).join('/')}`;
      const consoleErrors = new Map();
      const externalErrors = new Map();
      const hScroll = new Map();
      const overflow = new Map();
      const small = new Map();
      const contrast = new Map();
      const hiddenH1 = [];
      let doc;

      for (const viewport of VIEWPORTS) {
        const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
        const page = await context.newPage();
        const isExternal = (u) => /^https?:/.test(u) && !u.startsWith(server.origin);
        page.on('console', (m) => {
          if (m.type() !== 'error') return;
          const src = m.location().url || '';
          collect(isExternal(src) ? externalErrors : consoleErrors, `${m.text()}${src ? ` (${src.replace(server.origin, '')})` : ''}`, `${viewport.width}px`);
        });
        page.on('pageerror', (e) => collect(consoleErrors, `pageerror: ${e.message}`, `${viewport.width}px`));
        page.on('request', (r) => { if (isExternal(r.url()) && !externalRequests.has(r.url())) externalRequests.set(r.url(), '응답 없음'); });
        page.on('response', (r) => { if (isExternal(r.url())) externalRequests.set(r.url(), `HTTP ${r.status()}`); });
        page.on('requestfailed', (r) => { if (isExternal(r.url())) externalRequests.set(r.url(), `실패: ${r.failure()?.errorText}`); });

        await page.goto(url, { waitUntil: 'load', timeout: 45000 });
        const info = await page.evaluate(documentCheck);
        if (viewport.width === VIEWPORTS[0].width) doc = info;

        // 해시 라우터 화면(.view[data-view])이 있으면 화면마다 점검
        for (const view of info.views.length ? info.views : [null]) {
          if (view) {
            await page.evaluate((v) => { location.hash = v; }, view);
            await page.waitForFunction((v) => document.querySelector(`.view[data-view="${v}"]`)?.classList.contains('is-active'), view, { timeout: 5000 })
              .catch(() => collect(consoleErrors, `화면 전환 실패: #${view}`, `${viewport.width}px`));
          }
          // 접힌 영역을 펼치고 지연 로딩 이미지를 불러온 상태로 측정
          await page.evaluate(async () => {
            document.querySelectorAll('details').forEach((d) => { d.open = true; });
            const imgs = [...document.images].filter((img) => img.getClientRects().length);
            imgs.forEach((img) => { img.loading = 'eager'; });
            await Promise.all(imgs.map((img) => img.decode().catch(() => {})));
          });
          const where = `${view ? '#' + view + ' ' : ''}${viewport.width}px`;
          const layout = await page.evaluate(layoutCheck, { minTarget: MIN_TARGET });
          if (layout.scrollWidth > layout.innerWidth) collect(hScroll, `scrollWidth ${layout.scrollWidth} > innerWidth ${layout.innerWidth}`, where);
          layout.overflow.forEach((x) => collect(overflow, x, where));
          layout.small.forEach((x) => collect(small, x, where));

          if (viewport.width === VIEWPORTS[0].width) {
            const c = await page.evaluate(contrastCheck);
            c.low.forEach((x) => collect(contrast, x, view ? '#' + view : name));
            if (view && !(await page.locator('h1:visible').count())) hiddenH1.push(`#${view} 화면에는 보이는 h1 이 없음`);
            if (layout.small.length) {
              const style = await page.addStyleTag({ content: '[data-qa-small]{outline:2px dashed #00e5ff!important;outline-offset:-1px}' });
              await page.screenshot({ path: path.join(shots, `${name.replace(/[\/.]/g, '_')}${view ? '-' + view : ''}-390.png`), fullPage: true });
              await style.evaluate((el) => el.remove());
            }
          }
        }
        await context.close();
      }

      record(name, '(a) 가로 스크롤 없음', flat(hScroll));
      record(name, '(a) 화면 밖 요소 없음', flat(overflow));
      record(name, `(a) 터치 타깃 ${MIN_TARGET}px 이상`, flat(small), 'WARN');
      record(name, '(b) html lang', doc.lang ? [] : ['lang 속성 없음']);
      record(name, '(b) title', doc.title ? [] : ['title 비어 있음']);
      record(name, '(b) h1 1개', doc.h1 === 1 ? [] : [`h1 ${doc.h1}개`]);
      record(name, '(b) 화면별 h1', hiddenH1, 'WARN');
      record(name, '(b) img alt', doc.imgNoAlt);
      record(name, '(b) 버튼/링크 이름', doc.unnamed);
      record(name, '(b) 랜드마크', Object.entries(doc.landmarks).filter(([, n]) => !n).map(([t]) => `<${t}> 없음`));
      record(name, '(b) 색 대비(간이)', flat(contrast), 'WARN');
      record(name, '(c) OG · Twitter 메타', Object.entries(doc.og).filter(([, v]) => !v).map(([k]) => `${k} 누락`));

      // (d) 링크 대상 확인
      const broken = [];
      const rootRelative = [];
      const refs = doc.refs.concat(doc.og['og:image'] ? [{ tag: 'meta', rel: '', url: doc.og['og:image'] }] : []);
      for (const ref of refs) {
        const raw = (ref.url || '').trim();
        if (!raw) { broken.push(`<${ref.tag}> 빈 URL`); continue; }
        if (/^(data|mailto|tel|javascript|blob|sms):/i.test(raw)) continue;
        if (/^(https?:)?\/\//i.test(raw)) {
          if (/preconnect|dns-prefetch/i.test(ref.rel)) continue; // 문서가 아닌 연결 힌트
          const abs = new URL(raw, 'https://x.invalid').href;
          if (!externalLinks.has(abs)) externalLinks.set(abs, new Set());
          externalLinks.get(abs).add(name);
          continue;
        }
        if (raw.startsWith('#')) {
          const id = decodeURIComponent(raw.slice(1));
          if (id && id !== 'top' && !doc.anchors.includes(id)) broken.push(`<${ref.tag}> ${raw} — 대상 앵커 없음`);
          continue;
        }
        const target = new URL(raw, url);
        const file = resolveFile(root, target.pathname);
        if (!file) { broken.push(`<${ref.tag}> ${raw} — 파일 없음`); continue; }
        if (raw.startsWith('/')) rootRelative.push(`${raw} — 루트 절대경로는 하위 경로 배포(GitHub Pages)에서 깨질 수 있음`);
        const rel = path.relative(root, file).split(path.sep).join('/');
        if (ref.tag === 'a' && rel.endsWith('.html') && !rel.startsWith('tests/') && !queue.includes(rel)) queue.push(rel);
      }
      record(name, '(d) 내부 링크·자산 존재', broken);
      record(name, '(d) 루트 절대경로', rootRelative, 'WARN');
      record(name, '(e) 콘솔 오류 0', flat(consoleErrors));
      record(name, '(e) 외부 리소스 콘솔 오류', flat(externalErrors), 'WARN');
    }

    await checkExternal(externalLinks);
    await writeReport(queue, externalRequests, browser.version());
  } finally {
    await browser.close();
    await server.close();
  }
}

const external = []; // { url, pages, state: OK|FAIL|SKIP, detail }

async function checkExternal(links) {
  await Promise.all([...links].map(async ([url, pages]) => {
    const row = { url, pages: [...pages], state: 'SKIP', detail: '--skip-external 지정' };
    external.push(row);
    if (args['skip-external']) return;
    try {
      const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(5000), headers: { 'user-agent': 'static-site-link-check' } });
      await res.body?.cancel();
      row.state = res.ok ? 'OK' : 'FAIL';
      row.detail = `HTTP ${res.status}`;
    } catch (e) {
      row.detail = e.name === 'TimeoutError' ? '5초 타임아웃' : `네트워크 불가(연결 거부·DNS 등): ${e.cause?.message || e.cause?.code || e.message}`;
    }
  }));
  external.sort((a, b) => a.url.localeCompare(b.url));
  record('(전체)', '(d) 외부 링크 응답', external.filter((x) => x.state === 'FAIL').map((x) => `${x.url} — ${x.detail}`), 'WARN');
  const skipped = external.filter((x) => x.state === 'SKIP');
  if (skipped.length) record('(전체)', '(d) 외부 링크 확인 못 함', skipped.map((x) => `${x.url} — ${x.detail}`), 'SKIP');
}

function git(...a) {
  try { return execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
}

async function writeReport(pages, externalRequests, browserVersion) {
  const count = (s) => results.filter((r) => r.status === s).length;
  const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/</g, '&lt;').replace(/\n/g, ' ');
  // 사이트 파일을 마지막으로 바꾼 커밋 (tests/ 만 바꾼 커밋은 제외)
  const commit = git('log', '-1', '--format=%h', '--', '.', ':(exclude)tests') || '알 수 없음';
  const dirty = git('status', '--porcelain', '--', '.', ':(exclude)tests') ? ' (사이트에 커밋 안 된 변경 있음)' : '';

  const md = [
    '# QA 리포트', '',
    `- 생성: ${new Date().toISOString()} · Chromium ${browserVersion} · Node ${process.version}`,
    `- 사이트 기준 커밋: ${commit}${dirty}`,
    `- 대상: ${pages.join(', ')}`,
    `- **결과: PASS ${count('PASS')} · FAIL ${count('FAIL')} · WARN ${count('WARN')} · SKIP ${count('SKIP')}**`, '',
    '## 요약', '',
    '| 페이지 | 점검 | 결과 | 건수 |', '|---|---|---|---:|',
    ...results.map((r) => `| ${esc(r.page)} | ${r.check} | ${r.status} | ${r.items.length} |`), '',
    '## 현재 미흡 항목', '',
  ];
  for (const level of ['FAIL', 'WARN', 'SKIP']) {
    for (const r of results.filter((x) => x.status === level)) {
      md.push(`### [${level}] ${esc(r.page)} · ${r.check} (${r.items.length})`, '', ...r.items.map((x) => `- ${esc(x)}`), '');
    }
  }
  md.push('## 외부 링크 상태', '', '| URL | 결과 | 상세 |', '|---|---|---|',
    ...external.map((x) => `| ${esc(x.url)} | ${x.state} | ${esc(x.detail)} |`), '',
    '## 페이지가 보낸 외부 요청', '', '| URL | 결과 |', '|---|---|',
    ...[...externalRequests].sort(([a], [b]) => a.localeCompare(b)).map(([u, s]) => `| ${esc(u)} | ${esc(s)} |`), '');

  await writeFile(out, md.join('\n'));
  console.table(results.map((r) => ({ page: r.page, check: r.check, status: r.status, count: r.items.length })));
  console.log(`PASS ${count('PASS')} · FAIL ${count('FAIL')} · WARN ${count('WARN')} · SKIP ${count('SKIP')}`);
  console.log(`보고서: ${out}`);
  process.exitCode = count('FAIL') ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 2;
});
