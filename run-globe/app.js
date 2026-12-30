(function () {
  "use strict";
  var TRIM_M = 500;
  var MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  var SANS = 'system-ui, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
  var MONO = "ui-monospace, Menlo, Consolas, monospace";

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $("poster"), ctx = canvas.getContext("2d");
  var runs = [];                 // {segments, stats}
  var shown = [];                // 선택 연도의 러닝
  var scene = RGlobe.layout([]);
  var view = { lat: 25, lon: 0 };

  /* ── 형식 ── */
  function km(m) { return (m / 1000).toFixed(m < 100000 ? 2 : 1) + " km"; }
  function clock(s) {
    s = Math.round(s);
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    var two = function (n) { return (n < 10 ? "0" : "") + n; };
    return (h ? h + ":" + two(m) : m) + ":" + two(x);
  }
  function summary(list) {
    var t = { distance: 0, time: 0, paceTime: 0, paceKm: 0, gain: null, maxSpeed: null };
    list.forEach(function (r) {
      var s = r.stats;
      t.distance += s.distance;
      if (s.time) t.time += s.time;
      if (s.pace) { t.paceTime += s.time; t.paceKm += s.time / s.pace; }
      if (s.gain !== null) t.gain = (t.gain || 0) + s.gain;
      if (s.maxSpeed !== null) t.maxSpeed = Math.max(t.maxSpeed || 0, s.maxSpeed);
    });
    var none = !list.length;
    return {
      dist: none ? "—" : km(t.distance),
      time: t.time ? clock(t.time) : "—",
      pace: t.paceKm ? clock(t.paceTime / t.paceKm) + " /km" : "—",
      gain: t.gain === null ? "—" : Math.round(t.gain) + " m",
      max: t.maxSpeed === null ? "—" : t.maxSpeed.toFixed(1) + " km/h",
      runs: none ? "—" : String(list.length)
    };
  }

  function drawable(run) {
    return $("trim").checked ? RGpx.trim(run.segments, TRIM_M) : run.segments;
  }
  function monthOf(run) { return run.stats.start === null ? null : new Date(run.stats.start * 1000).getMonth(); }
  function yearOf(run) { return run.stats.start === null ? null : new Date(run.stats.start * 1000).getFullYear(); }
  function months() {
    return MONTHS.map(function (_, m) {
      return shown.filter(function (r) { return monthOf(r) === m; });
    });
  }

  /* ── 포스터(1080×1920) ── */
  function text(str, x, y, size, color, family, align) {
    ctx.font = "700 " + size + "px " + (family || SANS);
    ctx.fillStyle = color;
    ctx.textAlign = align || "left";
    ctx.fillText(str, x, y);
  }

  function thumb(tracks, x, y, w, h) {
    tracks.forEach(function (segments) {
      var pts = [].concat.apply([], segments);
      if (!pts.length) return;
      var lat0 = pts[0].lat, lon0 = pts[0].lon, k = Math.cos(lat0 * Math.PI / 180);
      var xy = function (p) { return [(((p.lon - lon0 + 540) % 360) - 180) * k, p.lat - lat0]; };
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      pts.forEach(function (p) {
        var q = xy(p);
        minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]);
        minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]);
      });
      var s = Math.min(w / (maxX - minX || 1e-9), h / (maxY - minY || 1e-9));
      ctx.beginPath();
      segments.forEach(function (seg) {
        seg.forEach(function (p, i) {
          var q = xy(p);
          var px = x + w / 2 + (q[0] - (minX + maxX) / 2) * s;
          var py = y + h / 2 - (q[1] - (minY + maxY) / 2) * s;
          if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        });
      });
      ctx.stroke();
    });
  }

  function render() {
    ctx.clearRect(0, 0, 1080, 1920);
    if (!$("transparent").checked) {
      ctx.fillStyle = "#0A0A0B";
      ctx.fillRect(0, 0, 1080, 1920);
    }
    var year = shown.length ? yearOf(shown[0]) : null;
    text("R-GLOBE", 72, 140, 88, "#F4F5F7");
    text(year === null ? "RUNNING LOG" : year + " RUNNING LOG", 72, 192, 30, "#FF5A1F", MONO);

    RGlobe.draw(ctx, scene, view, 540, 640, 400);

    var s = summary(shown);
    [["DISTANCE", s.dist], ["TIME", s.time], ["AVG PACE", s.pace], ["ELEV GAIN", s.gain], ["MAX SPEED", s.max], ["RUNS", s.runs]]
      .forEach(function (item, i) {
        var x = 72 + (i % 3) * 320, y = 1112 + Math.floor(i / 3) * 104;
        text(item[0], x, y, 24, "#9C9CA5", MONO);
        text(item[1], x, y + 50, 42, "#F4F5F7", MONO);
      });

    months().forEach(function (list, m) {
      var x = 72 + (m % 4) * 236, y = 1324 + Math.floor(m / 4) * 176;
      ctx.lineWidth = 2;
      ctx.strokeStyle = list.length ? "#FF5A1F" : "rgba(255,255,255,0.22)";
      ctx.strokeRect(x, y, 228, 168);
      text(MONTHS[m], x + 14, y + 34, 24, "#F4F5F7", MONO);
      if (!list.length) return;
      var dist = list.reduce(function (a, r) { return a + r.stats.distance; }, 0);
      text((dist / 1000).toFixed(1) + "K", x + 214, y + 34, 22, "#9C9CA5", MONO, "right");
      ctx.strokeStyle = "#FF5A1F";
      ctx.lineWidth = 3;
      thumb(list.map(drawable), x + 24, y + 52, 180, 98);
    });
    text("@a.jo_c", 1008, 1884, 26, "#9C9CA5", MONO, "right");
  }

  function renderSummary() {
    var s = summary(shown);
    ["dist", "time", "pace", "gain", "max", "runs"].forEach(function (k) { $("s-" + k).textContent = s[k]; });
    var grid = $("month-grid");
    grid.textContent = "";
    months().forEach(function (list, m) {
      var li = document.createElement("li"), b = document.createElement("b");
      var dist = list.reduce(function (a, r) { return a + r.stats.distance; }, 0);
      li.textContent = MONTHS[m];
      b.textContent = list.length ? km(dist) : "—";
      li.appendChild(b);
      if (list.length) li.className = "has";
      grid.appendChild(li);
    });
  }

  function resetView() {
    // 중심에서 살짝 비껴 봐야 구면이 입체로 보인다
    view = { lat: Math.max(-75, Math.min(75, scene.center.lat - 12)), lon: scene.center.lon - 14 };
  }

  function update() {
    var year = Number($("year").value) || null;
    shown = runs.filter(function (r) { return yearOf(r) === year; });
    scene = RGlobe.layout(shown.map(drawable));
    resetView();
    $("save").disabled = !shown.length;
    renderSummary();
    render();
  }

  function load(files) {            // [{text}]
    var ok = [], failed = 0;
    files.forEach(function (f) {
      try {
        var segments = RGpx.parse(f.text);
        ok.push({ segments: segments, stats: RGpx.stats(segments) });
      } catch (e) { failed++; }
    });
    runs = ok;
    var years = ok.map(yearOf).filter(function (y, i, a) { return a.indexOf(y) === i; })
      .sort(function (a, b) { return (b || 0) - (a || 0); });
    var sel = $("year");
    sel.textContent = "";
    years.forEach(function (y) {
      var o = document.createElement("option");
      o.value = y === null ? "" : String(y);
      o.textContent = y === null ? "날짜 없음" : String(y);
      sel.appendChild(o);
    });
    $("year-row").hidden = years.length < 2;
    update();
    status(failed);
  }

  function status(failed) {
    var msg = runs.length ? runs.length + "개 기록을 읽었어요." : "읽을 수 있는 기록이 없어요.";
    if (failed) msg += " " + failed + "개 파일은 읽지 못했어요.";
    if ($("trim").checked && runs.some(function (r) { return !drawable(r).length; })) {
      msg += " 1km 이하 기록은 숨김 옵션 때문에 경로가 그려지지 않아요.";
    }
    if (runs.some(function (r) { return r.stats.start === null; })) {
      msg += " 시간 정보가 없는 기록은 월별 격자에 들어가지 않아요.";
    }
    $("status").textContent = msg;
  }

  /* ── 입력 ── */
  $("file").addEventListener("change", function () {
    var list = Array.prototype.slice.call(this.files);
    if (!list.length) return;
    var input = this;
    Promise.all(list.map(function (f) {
      return f.text().then(function (t) { return { text: t }; }, function () { return { text: "" }; });
    })).then(function (files) { load(files); input.value = ""; });
  });
  $("demo").addEventListener("click", function () {
    load(window.DEMO_GPX.map(function (t) { return { text: t }; }));
  });
  $("trim").addEventListener("change", function () { update(); if (runs.length) status(0); });
  $("year").addEventListener("change", update);
  $("transparent").addEventListener("change", render);
  $("save").addEventListener("click", function () {
    render();
    canvas.toBlob(function (blob) {
      if (!blob) { $("status").textContent = "PNG를 만들지 못했어요."; return; }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "r-globe.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }, "image/png");
  });

  /* ── 회전 ── */
  function rotate(dir, step) {
    if (dir === "reset") resetView();
    else if (dir === "left") view.lon += step;
    else if (dir === "right") view.lon -= step;
    else if (dir === "up") view.lat = Math.max(-85, view.lat - step);
    else if (dir === "down") view.lat = Math.min(85, view.lat + step);
    render();
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-rot]"), function (b) {
    b.addEventListener("click", function () { rotate(b.getAttribute("data-rot"), 10); });
  });
  canvas.addEventListener("keydown", function (e) {
    var dir = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[e.key];
    if (dir) { e.preventDefault(); rotate(dir, 8); }
  });
  var drag = null;
  canvas.addEventListener("pointerdown", function (e) { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag) return;
    view.lon -= (e.clientX - drag[0]) * 0.4;
    view.lat = Math.max(-85, Math.min(85, view.lat + (e.clientY - drag[1]) * 0.4));
    drag = [e.clientX, e.clientY];
    render();
  });
  ["pointerup", "pointercancel"].forEach(function (n) { canvas.addEventListener(n, function () { drag = null; }); });

  update();
})();
