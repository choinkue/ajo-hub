# ajo-hub — @a.jo_c 링크 허브

가민 데이터 × AI 활용법 2트랙 랜딩과 R-GLOBE GPX 생성기. 빌드 과정 없는 정적 사이트입니다.

## 실행

`index.html` 을 브라우저로 바로 열거나, 로컬 서버를 띄웁니다.

```bash
python3 -m http.server 8000
```

- 홈: `http://localhost:8000/`
- R-GLOBE: `http://localhost:8000/run-globe/`

## 검증

```bash
node scripts/verify.mjs
```

의존성 없이 border-radius 0, 메타 태그, 상대 링크, run-globe 외부 URL 0, 390px 미디어쿼리, 이미지 속성, 계산 로직을 검사합니다.

## 생성물 다시 만들기

```bash
node scripts/make-demo.mjs
```

```bash
node scripts/make-og.mjs
```

`make-demo.mjs` 는 의존성이 없습니다. `make-og.mjs` 는 Playwright·Chromium·한글 글꼴(Noto Sans CJK 등)이 필요합니다.

## v4 변경점

- CSS 디자인 토큰(색·간격·글자 크기), 전 요소 직각, 본문 대비 WCAG AA, 최소 글자 11px
- CDN 글꼴 제거 → 시스템 글꼴 스택
- 스티키 섹션 내비(홈 · 가민 AI · 생체마스터 · 도구), 본문 바로가기, 터치 타깃 44px 이상
- 이미지 라이트박스(Esc 닫기, ←/→ 이동)
- OG/Twitter 카드, `assets/og-card.png`, favicon, apple-touch-icon
- R-GLOBE 도구 카드

## R-GLOBE

- GPX를 브라우저 안에서만 읽습니다. 업로드·외부 요청이 없고 CSP로 연결을 차단합니다.
- 여러 파일을 고르면 연도별·월별로 모읍니다. 월은 기기의 시간대 기준입니다.
- 통계: 거리(Haversine), 시간(구간 사이 일시정지 제외), 평균 페이스, 고도 상승(3m 미만 흔들림 무시), 최고 속도(10초 이상 구간 평균)
- 기본으로 처음·끝 500m를 그림에서 숨깁니다. 통계는 전체 기록 기준입니다. 코스가 중간에 출발지를 다시 지나면 그 부분은 남습니다.
- 지구본의 트랙은 보이도록 확대해 그립니다(실제 축척 아님). 좌표 숫자는 표시하지 않습니다.
- 데모는 남태평양 위의 가상 좌표입니다.
