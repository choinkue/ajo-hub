/* UI: 파일 읽기 → 로컬 파싱 → 미리보기/다운로드. 네트워크 호출 없음. */
(function () {
  'use strict';

  var C = window.GPXCore, D = window.GPXRender;
  var LICENSE_KEY = 'gpxOverlay.license';
  var MAX_BYTES = 30 * 1024 * 1024;

  var state = { activities: [], preset: 'basic', selected: 0, year: null };
  var $ = function (id) { return document.getElementById(id); };

  function storedLicense() {
    try { return localStorage.getItem(LICENSE_KEY); } catch (e) { return null; }
  }
  var memoryUnlocked = false; // localStorage 를 못 쓰는 환경용
  function unlocked() { return memoryUnlocked || C.isLicenseFormat(storedLicense()); }

  function num(v) {
    if (v === null || v.trim() === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  function childText(el, name) {
    var c = el.getElementsByTagNameNS('*', name)[0];
    return c ? c.textContent : null;
  }

  function points(parent, tag) {
    var out = [], list = parent.getElementsByTagNameNS('*', tag);
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      var lat = num(el.getAttribute('lat')), lon = num(el.getAttribute('lon'));
      if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
      var t = Date.parse(childText(el, 'time') || '');
      out.push({ lat: lat, lon: lon, ele: num(childText(el, 'ele')), time: isNaN(t) ? null : t });
    }
    return out;
  }

  function parseGpx(xml) {
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('XML 형식이 올바르지 않습니다');
    var segments = [];
    var collect = function (containerTag, pointTag) {
      var list = doc.getElementsByTagNameNS('*', containerTag);
      for (var i = 0; i < list.length; i++) {
        var p = points(list[i], pointTag);
        if (p.length > 1) segments.push(p);
      }
    };
    collect('trkseg', 'trkpt');
    if (!segments.length) collect('rte', 'rtept');
    if (!segments.length) throw new Error('경로 지점이 없는 GPX 입니다');
    return segments;
  }

  function makeActivity(name, segments, demo) {
    return { name: name, segments: segments, stats: C.computeStats(segments), demo: !!demo };
  }

  function readFile(file) {
    return new Promise(function (resolve) {
      if (file.size > MAX_BYTES) return resolve({ error: file.name + ': 30MB 초과' });
      var fr = new FileReader();
      fr.onload = function () {
        try { resolve({ activity: makeActivity(file.name, parseGpx(fr.result), false) }); }
        catch (e) { resolve({ error: file.name + ': ' + e.message }); }
      };
      fr.onerror = function () { resolve({ error: file.name + ': 읽기 실패' }); };
      fr.readAsText(file);
    });
  }

  function sameActivity(a, b) {
    return a.stats.start === b.stats.start && Math.abs(a.stats.distance - b.stats.distance) < 1 &&
      (a.stats.start !== null || a.name === b.name);
  }

  function addFiles(files) {
    if (!files.length) return;
    Promise.all(Array.prototype.map.call(files, readFile)).then(function (results) {
      var errors = [], added = 0, dup = 0;
      results.forEach(function (r) {
        if (r.error) { errors.push(r.error); return; }
        // 실제 파일이 들어오면 데모 데이터는 섞이지 않게 제거
        state.activities = state.activities.filter(function (a) { return !a.demo; });
        if (state.activities.some(function (a) { return sameActivity(a, r.activity); })) { dup++; return; }
        state.activities.push(r.activity);
        state.selected = state.activities.length - 1;
        added++;
      });
      var msg = added + '개 불러옴';
      if (dup) msg += ' · 중복 ' + dup + '개 제외';
      if (errors.length) msg += ' · 실패: ' + errors.join(', ');
      if (added) state.year = null;
      status(msg);
      refresh();
    });
  }

  /* 데모: demo.gpx(가상) 1건 + 연말결산 막대 확인용으로 날짜만 옮긴 가상 활동 */
  function loadDemo() {
    var segs = parseGpx(window.GPX_DEMO);
    var base = makeActivity('demo.gpx', segs, true);
    var year = new Date(base.stats.start).getFullYear();
    var perMonth = [3, 4, 5, 6, 7, 5, 4, 3, 6, 8, 7, 5];
    var list = [];
    perMonth.forEach(function (n, month) {
      for (var i = 0; i < n; i++) {
        var copy = makeActivity('demo-' + (month + 1) + '-' + (i + 1), segs, true);
        var shift = new Date(year, month, 1 + i * 3, 7).getTime() - base.stats.start;
        copy.stats.start = base.stats.start + shift;
        list.push(copy);
      }
    });
    list.push(base);
    state.activities = list;
    state.selected = list.length - 1;
    state.year = year;
    status('데모(가상 데이터)를 불러왔습니다. 연말결산에는 날짜만 옮긴 가상 활동이 포함됩니다.');
    refresh();
  }

  function status(msg) { $('status').textContent = msg; }

  function fillSelect(select, items, value) {
    select.textContent = '';
    items.forEach(function (it) {
      var o = document.createElement('option');
      o.value = String(it.value);
      o.textContent = it.label;
      select.appendChild(o);
    });
    select.value = String(value);
  }

  function years() {
    var set = {};
    state.activities.forEach(function (a) {
      if (a.stats.start !== null) set[new Date(a.stats.start).getFullYear()] = true;
    });
    return Object.keys(set).map(Number).sort(function (a, b) { return b - a; });
  }

  function overlayOptions() {
    var a = state.activities[state.selected];
    return {
      preset: C.PRESETS[state.preset],
      transparent: $('opt-transparent').checked,
      routeSegments: $('opt-trim').checked ? C.trimSegments(a.segments) : a.segments
    };
  }

  function drawOverlay(canvas, scale) {
    D.overlay(canvas, state.activities[state.selected], overlayOptions(), scale);
  }

  function drawRecap(canvas, scale) {
    D.recap(canvas, C.yearRecap(state.activities, state.year), { preset: C.PRESETS[state.preset] }, scale);
  }

  function refresh() {
    var has = state.activities.length > 0;
    $('results').hidden = !has;
    if (!has) return;

    fillSelect($('activity'), state.activities.map(function (a, i) { return { value: i, label: a.name }; }), state.selected);
    var ys = years();
    if (ys.indexOf(state.year) < 0) state.year = ys.length ? ys[0] : null;
    fillSelect($('year'), ys.map(function (y) { return { value: y, label: y + '년' }; }), state.year);

    var opts = overlayOptions();
    drawOverlay($('cv-overlay'), 1);
    $('trim-warning').hidden = !($('opt-trim').checked && !opts.routeSegments.length);

    $('recap-block').hidden = state.year === null;
    $('no-time').hidden = state.year !== null;
    if (state.year !== null) drawRecap($('cv-recap'), 1);

    var size = C.PRESETS[state.preset].exportScale;
    $('export-size').textContent = (D.W * size) + '×' + (D.H * size) + ' PNG';
  }

  function download(draw, filename) {
    var canvas = document.createElement('canvas');
    draw(canvas, C.PRESETS[state.preset].exportScale);
    canvas.toBlob(function (blob) {
      if (!blob) { status('이미지를 만들지 못했습니다. 기본 프리셋으로 다시 시도해 주세요.'); return; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }, 'image/png');
  }

  function setPreset(name) {
    var locked = name === 'pro' && !unlocked();
    $('license-box').hidden = !locked;
    state.preset = locked ? 'basic' : name;
    ['basic', 'pro'].forEach(function (p) {
      $('tab-' + p).setAttribute('aria-pressed', String(state.preset === p));
    });
    $('license-reset').hidden = !unlocked();
    refresh();
    if (locked) $('license').focus();
  }

  $('file').addEventListener('change', function (e) { addFiles(e.target.files); e.target.value = ''; });
  $('demo').addEventListener('click', loadDemo);
  $('clear').addEventListener('click', function () {
    state.activities = []; state.selected = 0; state.year = null;
    status('불러온 기록을 지웠습니다.');
    refresh();
  });
  $('activity').addEventListener('change', function (e) { state.selected = Number(e.target.value); refresh(); });
  $('year').addEventListener('change', function (e) { state.year = Number(e.target.value); refresh(); });
  $('opt-transparent').addEventListener('change', refresh);
  $('opt-trim').addEventListener('change', refresh);
  $('tab-basic').addEventListener('click', function () { setPreset('basic'); });
  $('tab-pro').addEventListener('click', function () { setPreset('pro'); });
  $('license-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var code = $('license').value.trim().toUpperCase();
    if (!C.isLicenseFormat(code)) { $('license-msg').textContent = '형식이 다릅니다. 예: AJO-PRO-XXXX-XXXX'; return; }
    memoryUnlocked = true;
    try { localStorage.setItem(LICENSE_KEY, code); } catch (err) { /* 이번 화면에서만 유지 */ }
    $('license-msg').textContent = '';
    $('license').value = '';
    setPreset('pro');
  });
  $('license-reset').addEventListener('click', function () {
    memoryUnlocked = false;
    try { localStorage.removeItem(LICENSE_KEY); } catch (err) { /* 무시 */ }
    setPreset('basic');
  });
  $('dl-overlay').addEventListener('click', function () { download(drawOverlay, 'gpx-overlay.png'); });
  $('dl-recap').addEventListener('click', function () { download(drawRecap, 'recap-' + state.year + '.png'); });

  setPreset('basic');
})();
