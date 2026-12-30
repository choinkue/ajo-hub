/* 1080×1920 캔버스 그리기. 좌표 숫자·파일명은 절대 글자로 그리지 않는다. */
(function (root) {
  'use strict';

  var C = root.GPXCore;
  var W = 1080, H = 1920;
  var INK = '#F4F5F7', MUTED = '#9C9CA5', ACCENT = '#FF5A1F', BG = '#0A0A0B',
      PANEL = 'rgba(10,10,11,0.82)', LINE = 'rgba(255,255,255,0.22)';
  var SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
  var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  function setup(canvas, scale) {
    canvas.width = W * scale;
    canvas.height = H * scale;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    return ctx;
  }

  function text(ctx, str, x, y, size, opt) {
    var o = opt || {};
    ctx.font = (o.weight || 700) + ' ' + size + 'px ' + (o.mono ? MONO : SANS);
    ctx.fillStyle = o.color || INK;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = 'alphabetic';
    if (o.max) ctx.fillText(str, x, y, o.max);
    else ctx.fillText(str, x, y);
  }

  function rule(ctx, x, y, w, color, h) {
    ctx.fillStyle = color || LINE;
    ctx.fillRect(x, y, w, h || 2);
  }

  function dateLabel(ms) {
    if (ms === null) return '';
    var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate());
  }

  /* 정거리 원통 투영(위도 보정) 후 box 안에 비율 유지로 맞춘다. */
  function drawRoute(ctx, segments, box, width) {
    var pts = [].concat.apply([], segments);
    if (pts.length < 2) return;
    var lat0 = pts[0].lat, lon0 = pts[0].lon, k = Math.cos(lat0 * Math.PI / 180);
    var proj = function (p) {
      var dl = p.lon - lon0;
      if (dl > 180) dl -= 360;
      if (dl < -180) dl += 360;
      return [dl * k, -(p.lat - lat0)];
    };
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    pts.forEach(function (p) {
      var q = proj(p);
      minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]);
      minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]);
    });
    var s = Math.min(box.w / (maxX - minX || 1e-9), box.h / (maxY - minY || 1e-9));
    var ox = box.x + (box.w - (maxX - minX) * s) / 2, oy = box.y + (box.h - (maxY - minY) * s) / 2;
    var at = function (p) { var q = proj(p); return [ox + (q[0] - minX) * s, oy + (q[1] - minY) * s]; };

    ctx.lineJoin = 'bevel';
    ctx.lineCap = 'butt';
    [[width + 10, 'rgba(0,0,0,0.55)'], [width, ACCENT]].forEach(function (style) {
      ctx.lineWidth = style[0];
      ctx.strokeStyle = style[1];
      segments.forEach(function (seg) {
        ctx.beginPath();
        seg.forEach(function (p, i) {
          var q = at(p);
          if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
        });
        ctx.stroke();
      });
    });
    var mark = function (p, color) {
      var q = at(p), r = width * 1.4;
      ctx.fillStyle = color;
      ctx.fillRect(q[0] - r, q[1] - r, r * 2, r * 2);
    };
    mark(pts[0], INK);
    mark(pts[pts.length - 1], ACCENT);
  }

  function drawProfile(ctx, data, box) {
    if (data.length < 2) return;
    var min = Infinity, max = -Infinity, end = data[data.length - 1].d - data[0].d || 1;
    data.forEach(function (p) { min = Math.min(min, p.ele); max = Math.max(max, p.ele); });
    var span = Math.max(max - min, 10);
    ctx.beginPath();
    ctx.moveTo(box.x, box.y + box.h);
    data.forEach(function (p) {
      ctx.lineTo(box.x + (p.d - data[0].d) / end * box.w, box.y + box.h - (p.ele - min) / span * box.h);
    });
    ctx.lineTo(box.x + box.w, box.y + box.h);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,90,31,0.35)';
    ctx.fill();
    rule(ctx, box.x, box.y + box.h, box.w, ACCENT, 3);
  }

  function metric(key, s) {
    switch (key) {
      case 'distance': return { label: 'DISTANCE · KM', value: C.formatKm(s.distance) };
      case 'time': return { label: 'TIME', value: C.formatDuration(s.elapsed) };
      case 'pace': return { label: 'PACE · /KM', value: C.formatPace(s.pace) };
      case 'gain': return { label: 'ELEV GAIN · M', value: s.gain === null ? '--' : String(Math.round(s.gain)) };
      default: return { label: 'MAX · KM/H', value: s.maxSpeed === null ? '--' : (s.maxSpeed * 3.6).toFixed(1) };
    }
  }

  function watermark(ctx, y) {
    text(ctx, '@a.jo_c · GPX OVERLAY', W / 2, y, 28, { mono: true, color: 'rgba(255,255,255,0.75)', align: 'center' });
  }

  /* opt: {preset, transparent, routeSegments} — routeSegments 는 트림이 끝난 경로 */
  function overlay(canvas, activity, opt, scale) {
    var P = opt.preset, s = activity.stats, f = P.fonts;
    var ctx = setup(canvas, scale);
    if (!opt.transparent) { ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); }

    var editorial = P.template === 'editorial';
    drawRoute(ctx, opt.routeSegments, editorial ? { x: 110, y: 170, w: 860, h: 760 } : { x: 110, y: 220, w: 860, h: 900 }, P.lineWidth);

    var x = 60, w = W - 120, y = editorial ? 1050 : 1340, h = editorial ? 770 : 450;
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y, w, h);
    rule(ctx, x, y, w, ACCENT, 8);

    var pad = x + 50, inner = w - 100;
    var head = (activity.demo ? 'DEMO · 가상 데이터' : 'ACTIVITY') + (s.start === null ? '' : '  ' + dateLabel(s.start));
    text(ctx, head, pad, y + 70, f.label, { mono: true, color: MUTED });

    var m = P.metrics.map(function (k) { return metric(k, s); });
    text(ctx, m[0].value, pad, y + 80 + f.hero * 0.95, f.hero, { max: inner });
    var labelY = y + 80 + f.hero * 0.95 + 50;
    text(ctx, m[0].label, pad, labelY, f.label, { mono: true, color: ACCENT });
    rule(ctx, pad, labelY + 30, inner);

    var cell = function (item, cx, cy, cw) {
      text(ctx, item.label, cx, cy, f.label, { mono: true, color: MUTED, max: cw });
      text(ctx, item.value, cx, cy + f.value + 12, f.value, { max: cw });
    };
    var rowY = labelY + 80;
    cell(m[1], pad, rowY, inner / 2 - 20);
    cell(m[2], pad + inner / 2, rowY, inner / 2);
    if (m.length > 3) {
      cell(m[3], pad, rowY + 130, inner / 2 - 20);
      cell(m[4], pad + inner / 2, rowY + 130, inner / 2);
    }
    if (P.elevationProfile) drawProfile(ctx, C.profile(opt.routeSegments), { x: pad, y: y + h - 140, w: inner, h: 100 });
    if (P.watermark) watermark(ctx, 1865);
  }

  function recap(canvas, r, opt, scale) {
    var P = opt.preset, f = P.fonts;
    var ctx = setup(canvas, scale);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);
    rule(ctx, 80, 110, 160, ACCENT, 10);
    text(ctx, (r.demo ? 'DEMO · 가상 데이터' : 'YEAR IN REVIEW'), 80, 190, 30, { mono: true, color: MUTED });
    text(ctx, r.year + ' 연말결산', 80, 300, 96, { max: 920 });
    rule(ctx, 80, 360, 920);

    text(ctx, C.formatKm(r.distance), 80, 420 + f.hero, f.hero, { max: 920 });
    text(ctx, 'TOTAL DISTANCE · KM', 80, 480 + f.hero, f.label, { mono: true, color: ACCENT });

    var cols = [['활동 수', String(r.count)], ['총 시간', C.formatDuration(r.elapsed)], ['고도 상승 · M', String(Math.round(r.gain))]];
    cols.forEach(function (c, i) {
      var x = 80 + i * 320;
      rule(ctx, x, 760, 280);
      text(ctx, c[0], x, 815, 28, { weight: 500, color: MUTED });
      text(ctx, c[1], x, 895, f.value, { max: 280 });
    });

    text(ctx, '월별 거리 · KM', 80, 1040, 28, { weight: 500, color: MUTED });
    var max = Math.max.apply(null, r.months), base = 1700, top = 1120, bw = 920 / 12;
    r.months.forEach(function (d, i) {
      var h = max > 0 ? d / max * (base - top) : 0;
      var x = 80 + i * bw + 8;
      ctx.fillStyle = d === max && max > 0 ? ACCENT : 'rgba(244,245,247,0.78)';
      ctx.fillRect(x, base - h, bw - 16, h);
      if (d > 0 && (P.template === 'editorial' || d === max)) {
        text(ctx, String(Math.round(d / 1000)), x + (bw - 16) / 2, base - h - 16, 24, { mono: true, align: 'center', max: bw });
      }
      text(ctx, String(i + 1), x + (bw - 16) / 2, base + 46, 26, { mono: true, color: MUTED, align: 'center' });
    });
    rule(ctx, 80, base, 920);
    if (P.watermark) watermark(ctx, 1850);
  }

  root.GPXRender = { W: W, H: H, overlay: overlay, recap: recap };
})(window);
