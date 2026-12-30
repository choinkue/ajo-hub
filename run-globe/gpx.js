/* GPX 파싱과 계산. 모두 브라우저 안에서 실행된다. */
(function (root) {
  "use strict";
  var R = 6371008.8;               // 평균 지구 반지름(m)
  var RAD = Math.PI / 180;
  var SPEED_WINDOW = 10;           // 최고 속도 계산 구간(초)
  var GAIN_STEP = 3;               // 이보다 작은 고도 흔들림은 무시(m)

  function haversine(a, b) {
    var dLat = (b.lat - a.lat) * RAD, dLon = (b.lon - a.lon) * RAD;
    var h = Math.pow(Math.sin(dLat / 2), 2) +
      Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.pow(Math.sin(dLon / 2), 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function childText(el, name) {
    var n = el.getElementsByTagName(name)[0];
    return n ? n.textContent.trim() : "";
  }

  function readPoints(nodes) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var lat = parseFloat(nodes[i].getAttribute("lat"));
      var lon = parseFloat(nodes[i].getAttribute("lon"));
      if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
      var ele = parseFloat(childText(nodes[i], "ele"));
      var time = Date.parse(childText(nodes[i], "time"));
      out.push({ lat: lat, lon: lon, ele: isFinite(ele) ? ele : null, t: isFinite(time) ? time / 1000 : null });
    }
    return out;
  }

  /* 반환: 구간(segment) 배열. 구간 사이(일시정지)는 거리·시간에 넣지 않는다. */
  function parse(text) {
    var doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.getElementsByTagName("parsererror").length) throw new Error("XML 형식이 아니에요");
    var segments = [], i, segs = doc.getElementsByTagName("trkseg");
    for (i = 0; i < segs.length; i++) segments.push(readPoints(segs[i].getElementsByTagName("trkpt")));
    if (!segs.length) segments.push(readPoints(doc.getElementsByTagName("rtept")));
    segments = segments.filter(function (s) { return s.length > 1; });
    if (!segments.length) throw new Error("경로 점이 없어요");
    return segments;
  }

  function stats(segments) {
    var dist = 0, time = 0, timedDist = 0, gain = 0, max = 0, hasEle = false, start = null;
    segments.forEach(function (seg) {
      var cum = [0], ref = null, j = 0;
      for (var i = 0; i < seg.length; i++) {
        var p = seg[i];
        if (start === null && p.t !== null) start = p.t;
        if (p.ele !== null) {
          hasEle = true;
          if (ref === null || p.ele < ref) ref = p.ele;
          else if (p.ele - ref >= GAIN_STEP) { gain += p.ele - ref; ref = p.ele; }
        }
        if (!i) continue;
        var prev = seg[i - 1], d = haversine(prev, p);
        dist += d;
        cum.push(cum[i - 1] + d);
        if (p.t !== null && prev.t !== null && p.t > prev.t) { time += p.t - prev.t; timedDist += d; }
        if (p.t === null) continue;
        while (j + 1 < i && seg[j + 1].t !== null && p.t - seg[j + 1].t >= SPEED_WINDOW) j++;
        if (seg[j].t !== null && p.t - seg[j].t >= SPEED_WINDOW) {
          max = Math.max(max, (cum[i] - cum[j]) / (p.t - seg[j].t));
        }
      }
    });
    return {
      distance: dist,
      time: time || null,
      pace: time && timedDist > 0 ? time / (timedDist / 1000) : null,  // 초/km
      gain: hasEle ? gain : null,
      maxSpeed: max ? max * 3.6 : null,                                // km/h
      start: start
    };
  }

  /* 누적 거리 기준으로 처음·끝 meters 를 잘라낸다. 경계점은 보간한다. */
  function trim(segments, meters) {
    var total = 0;
    segments.forEach(function (s) {
      for (var i = 1; i < s.length; i++) total += haversine(s[i - 1], s[i]);
    });
    var lo = meters, hi = total - meters;
    if (hi <= lo) return [];
    var walked = 0, out = [];
    function mix(a, b, f) { return { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (((b.lon - a.lon + 540) % 360) - 180) * f }; }
    segments.forEach(function (s) {
      var keep = [];
      for (var i = 1; i < s.length; i++) {
        var a = s[i - 1], b = s[i], d = haversine(a, b), from = walked, to = walked + d;
        walked = to;
        if (to <= lo || from >= hi || d === 0) continue;
        if (!keep.length) keep.push(mix(a, b, Math.max(0, (lo - from) / d)));
        keep.push(mix(a, b, Math.min(1, (hi - from) / d)));
      }
      if (keep.length > 1) out.push(keep);
    });
    return out;
  }

  root.RGpx = { haversine: haversine, parse: parse, stats: stats, trim: trim };
})(typeof window !== "undefined" ? window : globalThis);
