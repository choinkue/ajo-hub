/* 위경도 → 구면 → 정사영. 캔버스 2D 만 사용한다. */
(function (root) {
  "use strict";
  var RAD = Math.PI / 180;
  var SPREAD = 50 * RAD;   // 트랙이 지구본에서 차지하도록 확대하는 목표 각도

  function vec(lat, lon) {
    var a = lat * RAD, o = lon * RAD;
    return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)];
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  /* 모든 트랙의 중심을 기준으로 같은 배율로 벌려, 서로의 상대 위치를 유지한다. */
  function layout(tracks) {
    var sum = [0, 0, 0], all = [];
    var vecs = tracks.map(function (t) {
      return t.map(function (seg) {
        return seg.map(function (p) {
          var v = vec(p.lat, p.lon);
          sum[0] += v[0]; sum[1] += v[1]; sum[2] += v[2];
          all.push(v);
          return v;
        });
      });
    });
    if (!all.length) return { center: { lat: 25, lon: 0 }, tracks: [] };
    var c = norm(sum), far = 0;
    all.forEach(function (v) { far = Math.max(far, Math.acos(Math.min(1, dot(v, c)))); });
    var k = far > 0 ? Math.max(1, SPREAD / 2 / far) : 1;
    function spread(v) {
      var cos = Math.min(1, dot(v, c)), ang = Math.acos(cos);
      if (ang < 1e-12) return c;
      var dir = norm([v[0] - c[0] * cos, v[1] - c[1] * cos, v[2] - c[2] * cos]);
      var na = Math.min(Math.PI, ang * k);
      return [0, 1, 2].map(function (i) { return c[i] * Math.cos(na) + dir[i] * Math.sin(na); });
    }
    return {
      center: { lat: Math.asin(c[1]) / RAD, lon: Math.atan2(c[0], c[2]) / RAD },
      tracks: vecs.map(function (t) { return t.map(function (s) { return s.map(spread); }); })
    };
  }

  /* view: 화면 중앙에 오는 {lat, lon} */
  function rotator(view) {
    var o = view.lon * RAD, a = view.lat * RAD;
    var co = Math.cos(o), so = Math.sin(o), ca = Math.cos(a), sa = Math.sin(a);
    return function (v) {
      var x = v[0] * co - v[2] * so;
      var z = v[0] * so + v[2] * co;
      return [x, v[1] * ca - z * sa, v[1] * sa + z * ca];
    };
  }

  function path(ctx, points, rot, cx, cy, r) {
    var pen = false;
    ctx.beginPath();
    points.forEach(function (v) {
      var p = rot(v);
      if (p[2] <= 0) { pen = false; return; }   // 뒷면은 그리지 않는다
      var x = cx + p[0] * r, y = cy - p[1] * r;
      if (pen) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      pen = true;
    });
    ctx.stroke();
  }

  function draw(ctx, data, view, cx, cy, r) {
    var rot = rotator(view), lat, lon, line;
    var g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, "#26262e");
    g.addColorStop(1, "#08080a");
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.5;
    for (lat = -75; lat <= 75; lat += 15) {
      line = [];
      for (lon = -180; lon <= 180; lon += 3) line.push(vec(lat, lon));
      path(ctx, line, rot, cx, cy, r);
    }
    for (lon = -180; lon < 180; lon += 15) {
      line = [];
      for (lat = -90; lat <= 90; lat += 3) line.push(vec(lat, lon));
      path(ctx, line, rot, cx, cy, r);
    }

    ctx.strokeStyle = "#FF5A1F";
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    data.tracks.forEach(function (t) {
      t.forEach(function (seg) { path(ctx, seg, rot, cx, cy, r * 1.004); });
    });
    ctx.restore();
  }

  root.RGlobe = { layout: layout, draw: draw };
})(typeof window !== "undefined" ? window : globalThis);
