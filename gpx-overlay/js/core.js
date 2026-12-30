/* GPX Overlay — 순수 계산 모듈 (DOM·네트워크 접근 없음, 브라우저와 node 공용) */
(function (root) {
  'use strict';

  var R = 6371000;                 // 지구 평균 반지름(m)
  var ELE_THRESHOLD_M = 3;         // 고도 노이즈 무시 폭
  var SPEED_WINDOW_S = 10;         // 최고 속도 계산 최소 구간
  var TRIM_M = 500;                // 개인정보 트림 길이

  var PRESETS = {
    basic: {
      label: '기본', template: 'stack', exportScale: 1,
      watermark: true, elevationProfile: false,
      metrics: ['distance', 'time', 'pace'],
      fonts: { hero: 150, value: 60, label: 26 }, lineWidth: 10
    },
    pro: {
      label: 'Pro', template: 'editorial', exportScale: 2,
      watermark: false, elevationProfile: true,
      metrics: ['distance', 'time', 'pace', 'gain', 'maxSpeed'],
      fonts: { hero: 190, value: 58, label: 24 }, lineWidth: 12
    }
  };

  function rad(d) { return d * Math.PI / 180; }

  function haversine(a, b) {
    var dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    var h = Math.pow(Math.sin(dLat / 2), 2) +
            Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.pow(Math.sin(dLon / 2), 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function segmentDistance(seg) {
    var d = 0;
    for (var i = 1; i < seg.length; i++) d += haversine(seg[i - 1], seg[i]);
    return d;
  }

  function isNum(v) { return typeof v === 'number' && isFinite(v); }

  /* 누적 상승: 기준점보다 threshold 이상 올랐을 때만 더하고, 내려가면 기준점을 낮춘다. */
  function elevationGain(segments, threshold) {
    var th = threshold === undefined ? ELE_THRESHOLD_M : threshold;
    var gain = 0, seen = false;
    segments.forEach(function (seg) {
      var ref = null;
      seg.forEach(function (p) {
        if (!isNum(p.ele)) return;
        seen = true;
        if (ref === null || p.ele < ref) ref = p.ele;
        else if (p.ele - ref >= th) { gain += p.ele - ref; ref = p.ele; }
      });
    });
    return seen ? gain : null;
  }

  /* 최고 속도(m/s): windowS 초 이상 구간의 평균 중 최댓값. 1점짜리 GPS 튐을 완화한다. */
  function maxSpeed(segments, windowS) {
    var w = windowS === undefined ? SPEED_WINDOW_S : windowS;
    var best = null;
    segments.forEach(function (seg) {
      var pts = seg.filter(function (p) { return isNum(p.time); });
      var cum = [0];
      for (var k = 1; k < pts.length; k++) cum[k] = cum[k - 1] + haversine(pts[k - 1], pts[k]);
      var i = 0;
      for (var j = 1; j < pts.length; j++) {
        while (i + 1 < j && (pts[j].time - pts[i + 1].time) / 1000 >= w) i++;
        var dt = (pts[j].time - pts[i].time) / 1000;
        if (dt >= w) {
          var v = (cum[j] - cum[i]) / dt;
          if (best === null || v > best) best = v;
        }
      }
    });
    return best;
  }

  /* 평균 페이스(초/km) */
  function pace(distanceM, seconds) {
    if (!(distanceM > 0) || !(seconds > 0)) return null;
    return seconds / (distanceM / 1000);
  }

  function computeStats(segments) {
    var distance = 0, first = null, last = null;
    segments.forEach(function (seg) {
      distance += segmentDistance(seg);
      seg.forEach(function (p) {
        if (!isNum(p.time)) return;
        if (first === null || p.time < first) first = p.time;
        if (last === null || p.time > last) last = p.time;
      });
    });
    var elapsed = first !== null && last > first ? (last - first) / 1000 : null;
    return {
      distance: distance,
      elapsed: elapsed,
      pace: pace(distance, elapsed),
      gain: elevationGain(segments),
      maxSpeed: maxSpeed(segments),
      start: first
    };
  }

  function lerpPoint(a, b, f) {
    return {
      lat: a.lat + (b.lat - a.lat) * f,
      lon: a.lon + (b.lon - a.lon) * f,
      ele: isNum(a.ele) && isNum(b.ele) ? a.ele + (b.ele - a.ele) * f : null,
      time: isNum(a.time) && isNum(b.time) ? a.time + (b.time - a.time) * f : null
    };
  }

  /* 경로를 따라 앞·뒤 meters 만큼 잘라낸다. 남는 길이가 없으면 빈 배열. */
  function trimSegments(segments, meters) {
    var m = meters === undefined ? TRIM_M : meters;
    var total = segments.reduce(function (s, seg) { return s + segmentDistance(seg); }, 0);
    var lo = m, hi = total - m, out = [], acc = 0;
    if (!(hi - lo > 1)) return out;    // 1m 이하는 부동소수점 잔여
    segments.forEach(function (seg) {
      var cur = [];
      for (var i = 1; i < seg.length; i++) {
        var a = seg[i - 1], b = seg[i], d = haversine(a, b);
        var s = acc, e = acc + d;
        acc = e;
        if (d === 0 || e <= lo || s >= hi) continue;
        if (!cur.length) cur.push(s < lo ? lerpPoint(a, b, (lo - s) / d) : a);
        cur.push(e > hi ? lerpPoint(a, b, (hi - s) / d) : b);
      }
      if (cur.length > 1) out.push(cur);
    });
    return out;
  }

  /* 고도 프로파일: [{d: 누적거리(m), ele}] */
  function profile(segments) {
    var out = [], acc = 0;
    segments.forEach(function (seg) {
      for (var i = 0; i < seg.length; i++) {
        if (i > 0) acc += haversine(seg[i - 1], seg[i]);
        if (isNum(seg[i].ele)) out.push({ d: acc, ele: seg[i].ele });
      }
    });
    return out;
  }

  /* 연말결산: 활동 시작 시각의 기기 현지 연·월 기준 */
  function yearRecap(activities, year) {
    var r = { year: year, count: 0, distance: 0, elapsed: 0, gain: 0, demo: false, months: [] };
    for (var i = 0; i < 12; i++) r.months.push(0);
    activities.forEach(function (a) {
      var s = a.stats;
      if (s.start === null) return;
      var d = new Date(s.start);
      if (d.getFullYear() !== year) return;
      r.count++;
      r.distance += s.distance;
      r.elapsed += s.elapsed || 0;
      r.gain += s.gain || 0;
      r.months[d.getMonth()] += s.distance;
      if (a.demo) r.demo = true;
    });
    return r;
  }

  function formatKm(m) { return (m / 1000).toFixed(m >= 100000 ? 1 : 2); }

  function formatDuration(sec) {
    if (!isNum(sec)) return '--';
    var t = Math.round(sec), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    var mm = (h && m < 10 ? '0' : '') + m, ss = (s < 10 ? '0' : '') + s;
    return (h ? h + ':' : '') + mm + ':' + ss;
  }

  function formatPace(secPerKm) {
    if (!isNum(secPerKm)) return '--';
    var t = Math.round(secPerKm), s = t % 60;
    return Math.floor(t / 60) + '\'' + (s < 10 ? '0' : '') + s + '"';
  }

  /* 자리표시자: 형식만 확인한다. 진위 검증이 아니다. */
  function isLicenseFormat(code) {
    return /^AJO-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(String(code || '').trim().toUpperCase());
  }

  root.GPXCore = {
    PRESETS: PRESETS, TRIM_M: TRIM_M,
    haversine: haversine, segmentDistance: segmentDistance, elevationGain: elevationGain,
    maxSpeed: maxSpeed, pace: pace, computeStats: computeStats, trimSegments: trimSegments,
    profile: profile, yearRecap: yearRecap, formatKm: formatKm,
    formatDuration: formatDuration, formatPace: formatPace, isLicenseFormat: isLicenseFormat
  };
})(typeof window !== 'undefined' ? window : globalThis);
