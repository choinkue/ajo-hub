// page.evaluate() 로 브라우저 안에서 실행되는 점검 함수들.
// 각 함수는 직렬화되어 전달되므로 바깥 변수를 참조하지 않는다.

export function layoutCheck({ minTarget }) {
  const vw = window.innerWidth;
  const label = (el) => {
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    const text = (el.textContent || el.getAttribute('alt') || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls ? '.' + cls : ''}${text ? ` "${text}"` : ''}`;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    return el.checkVisibility ? el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : true;
  };
  // 가로로 잘라내거나 스크롤하는 조상 안의 요소는 화면을 밀지 않으므로 제외
  const clipped = (el) => {
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      if (getComputedStyle(p).overflowX !== 'visible') {
        const r = p.getBoundingClientRect();
        if (r.left >= -1 && r.right <= vw + 1) return true;
      }
    }
    return false;
  };

  const all = [...document.body.querySelectorAll('*')].filter(visible);
  const overflow = all
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return (r.right > vw + 1 || r.left < -1) && !clipped(el);
    })
    .map((el) => {
      const r = el.getBoundingClientRect();
      return `${label(el)} [left ${Math.round(r.left)}, right ${Math.round(r.right)}]`;
    });

  const small = [];
  document.querySelectorAll('[data-qa-small]').forEach((el) => el.removeAttribute('data-qa-small'));
  const targets = 'a[href], button, summary, input:not([type=hidden]), select, textarea, [role=button], [tabindex]:not([tabindex="-1"])';
  for (const el of document.querySelectorAll(targets)) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width >= minTarget - 0.5 && r.height >= minTarget - 0.5) continue;
    el.setAttribute('data-qa-small', '');
    const inline = getComputedStyle(el).display === 'inline';
    small.push(`${label(el)} ${Math.round(r.width)}×${Math.round(r.height)}${inline ? ' (본문 인라인)' : ''}`);
  }

  return { scrollWidth: document.documentElement.scrollWidth, innerWidth: vw, overflow, small };
}

export function contrastCheck() {
  const parse = (c) => {
    const m = c.match(/^rgba?\(([^)]+)\)$/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r, g, b, a };
  };
  const over = (top, under) => ({
    r: top.r * top.a + under.r * (1 - top.a),
    g: top.g * top.a + under.g * (1 - top.a),
    b: top.b * top.a + under.b * (1 - top.a),
    a: 1,
  });
  const lum = ({ r, g, b }) => {
    const f = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };

  const out = [];
  let skipped = 0;
  for (const el of document.body.querySelectorAll('*')) {
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    if (!text || !el.getClientRects().length) continue;
    if (el.closest('[aria-hidden="true"]')) continue;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;

    const layers = [];
    let opacity = 1;
    for (let p = el; p; p = p.parentElement) {
      const cs = getComputedStyle(p);
      opacity *= Number(cs.opacity);
      const bg = parse(cs.backgroundColor);
      if (bg && bg.a > 0 && !(layers.length && layers[layers.length - 1].a === 1)) layers.push(bg);
    }
    const style = getComputedStyle(el);
    const fg = parse(style.color);
    if (!fg) { skipped++; continue; }
    const bg = layers.reverse().reduce((under, top) => over(top, under), { r: 255, g: 255, b: 255, a: 1 });
    const color = over({ ...fg, a: fg.a * opacity }, bg);
    const [hi, lo] = [lum(color), lum(bg)].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    const size = parseFloat(style.fontSize);
    const need = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
    if (ratio < need) {
      const cls = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : '';
      out.push(`${el.tagName.toLowerCase()}${cls} "${text.slice(0, 30)}" ${ratio.toFixed(2)}:1 (기준 ${need}:1, ${size}px)`);
    }
  }
  return { low: out, skipped };
}

/** 숨겨진 화면까지 포함한 DOM 전체를 대상으로 하는 정적 점검 */
export function documentCheck() {
  const short = (el) => el.outerHTML.replace(/\s+/g, ' ').slice(0, 100);
  const textOf = (node) => {
    if (node.nodeType === 3) return node.textContent;
    if (node.nodeType !== 1 || node.getAttribute('aria-hidden') === 'true') return '';
    if (node.tagName === 'IMG') return node.getAttribute('alt') || '';
    return node.getAttribute('aria-label') || [...node.childNodes].map(textOf).join(' ');
  };
  const nameOf = (el) => {
    const by = (el.getAttribute('aria-labelledby') || '').split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent || '').join(' ');
    const value = el.tagName === 'INPUT' ? el.value : '';
    return (by.trim() || el.getAttribute('aria-label') || [...el.childNodes].map(textOf).join(' ').trim()
      || value || el.getAttribute('title') || '').trim();
  };
  const meta = (key) => document.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.getAttribute('content')?.trim();

  const refs = [];
  const add = (selector, attr) => document.querySelectorAll(selector)
    .forEach((el) => refs.push({ tag: el.tagName.toLowerCase(), rel: el.getAttribute('rel') || '', url: el.getAttribute(attr) }));
  add('a[href]', 'href');
  add('img[src]', 'src');
  add('link[href]', 'href');
  add('script[src]', 'src');

  return {
    lang: document.documentElement.getAttribute('lang') || '',
    title: document.title.trim(),
    h1: document.querySelectorAll('h1').length,
    imgNoAlt: [...document.querySelectorAll('img:not([alt])')].map(short),
    unnamed: [...document.querySelectorAll('a[href], button, [role=button], [role=link], input[type=button], input[type=submit]')]
      .filter((el) => !nameOf(el)).map(short),
    landmarks: Object.fromEntries(['main', 'header', 'footer'].map((t) => [t, document.querySelectorAll(t).length])),
    og: Object.fromEntries(['og:title', 'og:description', 'og:image', 'og:url', 'og:type', 'twitter:card'].map((k) => [k, meta(k) || ''])),
    refs,
    anchors: [...document.querySelectorAll('[id]')].map((el) => el.id)
      .concat([...document.querySelectorAll('a[name]')].map((el) => el.name))
      .concat([...document.querySelectorAll('.view[data-view]')].map((el) => el.dataset.view)),
    views: [...document.querySelectorAll('.view[data-view]')].map((el) => el.dataset.view),
  };
}
