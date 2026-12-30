// 가상 좌표 데모 GPX 생성: node scripts/make-demo.mjs
// 남태평양 한가운데(실제 러닝 코스가 아님)에 만든 루프. 외부 요청·의존성 없음.
import { writeFileSync } from "node:fs";

const RUNS = [
  { month: 3, day: 14, radius: 850, wobble: 0.22, lobes: 3 },
  { month: 6, day: 7, radius: 1250, wobble: 0.15, lobes: 5 },
  { month: 10, day: 24, radius: 1650, wobble: 0.3, lobes: 2 },
];
const LAT = -40, LON = -130, M = 111320;

function gpx({ month, day, radius, wobble, lobes }) {
  const start = Date.UTC(2026, month - 1, day, 11, 0, 0);
  const N = 240, pts = [];
  let prev = null, t = 0;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = radius * (1 + wobble * Math.sin(a * lobes));
    const x = r * Math.cos(a), y = r * Math.sin(a) * 0.7;
    if (prev) t += Math.hypot(x - prev[0], y - prev[1]) / (3 + 0.3 * Math.sin(a * 4));
    prev = [x, y];
    const lat = (LAT + y / M).toFixed(6);
    const lon = (LON + x / (M * Math.cos((LAT * Math.PI) / 180))).toFixed(6);
    const ele = (20 + 12 * Math.sin(a * 2)).toFixed(1);
    pts.push(`<trkpt lat="${lat}" lon="${lon}"><ele>${ele}</ele><time>${new Date(start + Math.round(t) * 1000).toISOString()}</time></trkpt>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="R-GLOBE demo (fictional)">\n<trk><trkseg>\n${pts.join("\n")}\n</trkseg></trk>\n</gpx>\n`;
}

const files = RUNS.map(gpx);
const dir = new URL("../run-globe/sample/", import.meta.url);
writeFileSync(new URL("demo.gpx", dir), files[1]);
// file:// 에서는 fetch 가 막히므로 같은 데이터를 스크립트로도 내장한다.
writeFileSync(new URL("demo.js", dir), `/* 자동 생성: scripts/make-demo.mjs */\nwindow.DEMO_GPX = ${JSON.stringify(files)};\n`);
console.log("wrote run-globe/sample/demo.gpx, demo.js");
