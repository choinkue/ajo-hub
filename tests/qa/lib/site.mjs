// 저장소 루트를 서빙하는 최소 정적 서버와 대상 HTML 탐색
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { statSync, readdirSync } from 'node:fs';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.gpx': 'application/gpx+xml',
  '.webmanifest': 'application/manifest+json',
};

const SKIP_DIRS = new Set(['node_modules', 'tests']);

/** URL 경로 → 루트 안의 실제 파일 경로. 루트 밖이거나 없으면 null. 대소문자까지 일치해야 한다. */
export function resolveFile(root, urlPath) {
  let rel;
  try { rel = decodeURIComponent(urlPath); } catch { return null; }
  let file = path.join(root, rel);
  if (file !== root && !file.startsWith(root + path.sep)) return null;
  try {
    if (statSync(file).isDirectory()) file = path.join(file, 'index.html');
    let dir = root;
    for (const part of path.relative(root, file).split(path.sep)) {
      if (!readdirSync(dir).includes(part)) return null;
      dir = path.join(dir, part);
    }
    return statSync(file).isFile() ? file : null;
  } catch { return null; }
}

export async function startServer(root) {
  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    // /favicon.ico 는 브라우저가 자동 요청한다. 없으면 콘솔 오류가 되지 않게 204.
    const file = resolveFile(root, pathname);
    if (!file) {
      res.writeHead(pathname === '/favicon.ico' ? 204 : 404);
      return res.end();
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(500);
      res.end();
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((ok) => server.close(ok)) };
}

/** 저장소 안의 모든 *.html (점 폴더 · node_modules · tests 제외), index.html 우선 */
export async function findHtml(root, dir = '') {
  const out = [];
  for (const e of await readdir(path.join(root, dir), { withFileTypes: true })) {
    if (e.name.startsWith('.') || SKIP_DIRS.has(e.name)) continue;
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await findHtml(root, rel));
    else if (e.name.toLowerCase().endsWith('.html')) out.push(rel);
  }
  return dir ? out : out.sort((a, b) => (b === 'index.html') - (a === 'index.html') || a.localeCompare(b));
}
