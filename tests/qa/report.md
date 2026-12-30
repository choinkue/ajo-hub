# QA 리포트

- 생성: 2026-12-30T15:23:45.715Z · Chromium 159.0.8154.112 · Node v22.24.0
- 사이트 기준 커밋: efaaaaf
- 대상: index.html
- **결과: PASS 12 · FAIL 1 · WARN 4 · SKIP 1**

## 요약

| 페이지 | 점검 | 결과 | 건수 |
|---|---|---|---:|
| index.html | (a) 가로 스크롤 없음 | PASS | 0 |
| index.html | (a) 화면 밖 요소 없음 | PASS | 0 |
| index.html | (a) 터치 타깃 44px 이상 | WARN | 12 |
| index.html | (b) html lang | PASS | 0 |
| index.html | (b) title | PASS | 0 |
| index.html | (b) h1 1개 | PASS | 0 |
| index.html | (b) 화면별 h1 | WARN | 6 |
| index.html | (b) img alt | PASS | 0 |
| index.html | (b) 버튼/링크 이름 | PASS | 0 |
| index.html | (b) 랜드마크 | PASS | 0 |
| index.html | (b) 색 대비(간이) | WARN | 33 |
| index.html | (c) OG · Twitter 메타 | FAIL | 3 |
| index.html | (d) 내부 링크·자산 존재 | PASS | 0 |
| index.html | (d) 루트 절대경로 | PASS | 0 |
| index.html | (e) 콘솔 오류 0 | PASS | 0 |
| index.html | (e) 외부 리소스 콘솔 오류 | WARN | 1 |
| (전체) | (d) 외부 링크 응답 | PASS | 0 |
| (전체) | (d) 외부 링크 확인 못 함 | SKIP | 4 |

## 현재 미흡 항목

### [FAIL] index.html · (c) OG · Twitter 메타 (3)

- og:image 누락
- og:url 누락
- twitter:card 누락

### [WARN] index.html · (a) 터치 타깃 44px 이상 (12)

- a.brand "@a.jo_c 가민 데이터 × AI 활용법" 114×34 — @ #home 390px, #lab 390px, #garmin 390px, #art 390px, #night 390px, #weekly 390px, #saengche 390px
- a#top-back.top-back "← HOME" 59×30 — @ #lab 390px, #saengche 390px, #lab 768px, #saengche 768px, #lab 1280px, #saengche 1280px
- a "@jorun.pick 마라톤 대회" 125×19 — @ #lab 390px, #garmin 390px, #art 390px, #night 390px, #weekly 390px, #saengche 390px, #lab 768px, #garmin 768px, #art 768px, #night 768px, #weekly 768px, #saengche 768px, #lab 1280px, #garmin 1280px, #art 1280px, #night 1280px, #weekly 1280px, #saengche 1280px
- a "조조라이프 블로그" 92×19 — @ #lab 390px, #garmin 390px, #art 390px, #night 390px, #weekly 390px, #saengche 390px, #lab 768px, #garmin 768px, #art 768px, #night 768px, #weekly 768px, #saengche 768px, #lab 1280px, #garmin 1280px, #art 1280px, #night 1280px, #weekly 1280px, #saengche 1280px
- a "@spo.master 생체마스터" 129×19 — @ #lab 390px, #garmin 390px, #art 390px, #night 390px, #weekly 390px, #saengche 390px, #lab 768px, #garmin 768px, #art 768px, #night 768px, #weekly 768px, #saengche 768px, #lab 1280px, #garmin 1280px, #art 1280px, #night 1280px, #weekly 1280px, #saengche 1280px
- a#top-back.top-back "← 갤러리" 64×30 — @ #garmin 390px, #art 390px, #night 390px, #weekly 390px, #garmin 768px, #art 768px, #night 768px, #weekly 768px, #garmin 1280px, #art 1280px, #night 1280px, #weekly 1280px
- a "← 가민 AI 갤러리" 86×22 — @ #garmin 390px, #art 390px, #night 390px, #weekly 390px, #garmin 768px, #art 768px, #night 768px, #weekly 768px, #garmin 1280px, #art 1280px, #night 1280px, #weekly 1280px
- a "홈" 10×22 — @ #garmin 390px, #art 390px, #night 390px, #weekly 390px, #garmin 768px, #art 768px, #night 768px, #weekly 768px, #garmin 1280px, #art 1280px, #night 1280px, #weekly 1280px
- a "← 홈" 22×22 — @ #saengche 390px, #saengche 768px, #saengche 1280px
- a "@spo.master" 75×14 (본문 인라인) — @ #saengche 390px, #saengche 768px, #saengche 1280px
- a "@spo.master" 74×15 (본문 인라인) — @ #saengche 390px, #saengche 768px, #saengche 1280px
- a.brand "@a.jo_c 가민 데이터 × AI 활용법" 125×37 — @ #home 768px, #lab 768px, #garmin 768px, #art 768px, #night 768px, #weekly 768px, #saengche 768px, #home 1280px, #lab 1280px, #garmin 1280px, #art 1280px, #night 1280px, #weekly 1280px, #saengche 1280px

### [WARN] index.html · (b) 화면별 h1 (6)

- #lab 화면에는 보이는 h1 이 없음
- #garmin 화면에는 보이는 h1 이 없음
- #art 화면에는 보이는 h1 이 없음
- #night 화면에는 보이는 h1 이 없음
- #weekly 화면에는 보이는 h1 이 없음
- #saengche 화면에는 보이는 h1 이 없음

### [WARN] index.html · (b) 색 대비(간이) (33)

- span.track-no "01" 3.55:1 (기준 4.5:1, 11px) — @ #home
- p.gate-links-tag "LINKS · 바로가기" 3.70:1 (기준 4.5:1, 8.5px) — @ #home
- span "© 2026 @a.jo_c" 3.92:1 (기준 4.5:1, 8.5px) — @ #home
- span "가민 데이터 × AI 활용법" 3.92:1 (기준 4.5:1, 8.5px) — @ #home
- span.lab-head-en "GARMIN × AI LAB" 3.92:1 (기준 4.5:1, 8.5px) — @ #lab
- p.card-kicker "GPX 3D FLIGHT" 3.84:1 (기준 4.5:1, 8.5px) — @ #lab
- p.sub "내가 달린 코스를 3D 지도 위로 날아가듯 보여주는 영" 3.84:1 (기준 4.5:1, 11px) — @ #lab
- span "SIZE" 3.92:1 (기준 4.5:1, 8.5px) — @ #lab
- span "LEVEL" 3.92:1 (기준 4.5:1, 8.5px) — @ #lab
- span "STATUS" 3.92:1 (기준 4.5:1, 8.5px) — @ #lab
- span.fd "마라톤 대회" 3.92:1 (기준 4.5:1, 10.5px) — @ #lab, #garmin, #art, #night, #weekly, #saengche
- span.fd "블로그" 3.92:1 (기준 4.5:1, 10.5px) — @ #lab, #garmin, #art, #night, #weekly, #saengche
- span.fd "생체마스터" 3.92:1 (기준 4.5:1, 10.5px) — @ #lab, #garmin, #art, #night, #weekly, #saengche
- span "© 2026 @a.jo_c — 가민 데이터 × AI 활" 3.92:1 (기준 4.5:1, 8.5px) — @ #lab, #garmin, #art, #night, #weekly, #saengche
- span.step-label "이미지 저장 · SAVE" 3.70:1 (기준 4.5:1, 8.5px) — @ #garmin, #art, #night
- span.step-label "프롬프트 복사 · COPY" 3.70:1 (기준 4.5:1, 8.5px) — @ #garmin, #art, #night, #weekly
- span.step-label "AI에 붙여넣기 · PASTE" 3.70:1 (기준 4.5:1, 8.5px) — @ #garmin, #art, #night, #weekly
- span.sum-en "PROMPT TEXT · 한글 + ENGLISH" 3.84:1 (기준 4.5:1, 8px) — @ #garmin, #art, #night, #weekly
- span.sum-en "GARMIN DATA · GLOSSARY · CHECK" 3.84:1 (기준 4.5:1, 8px) — @ #garmin
- span.item-nav-label "NEXT · 다른 템플릿" 3.92:1 (기준 4.5:1, 8.5px) — @ #garmin, #art, #night, #weekly
- span.sum-en "STRAVA LINK · STICKER · PRIVAC" 3.84:1 (기준 4.5:1, 8px) — @ #art
- span.sum-en "PHOTO SEARCH · CAPCUT · MONTHL" 3.84:1 (기준 4.5:1, 8px) — @ #night
- span.step-label "가민 주간 기록 준비 · PREP" 3.70:1 (기준 4.5:1, 8.5px) — @ #weekly
- span.sum-en "WEEKLY CSV · GLOSSARY · CHECK" 3.84:1 (기준 4.5:1, 8px) — @ #weekly
- p.section-kicker "생활스포츠지도사 2급 · @spo.master" 3.92:1 (기준 4.5:1, 9px) — @ #saengche
- span.tl-ref "2026 실제 3.26–3.30" 3.84:1 (기준 4.5:1, 8.5px) — @ #saengche
- span.tl-ref "2026 실제 4.18" 3.84:1 (기준 4.5:1, 8.5px) — @ #saengche
- span.tl-ref "2026 실제 5.8" 3.84:1 (기준 4.5:1, 8.5px) — @ #saengche
- span.tl-ref "2026 실제 5.18–5.21" 3.84:1 (기준 4.5:1, 8.5px) — @ #saengche
- span.tl-ref "2026 실제 5.26–7.10" 3.84:1 (기준 4.5:1, 8.5px) — @ #saengche
- span.tl-ref "2026 실제 7.15" 3.84:1 (기준 4.5:1, 8.5px) — @ #saengche
- span.tl-ref "2026 실제 12.4" 3.84:1 (기준 4.5:1, 8.5px) — @ #saengche
- p.sc-note "2026 공단 기준 · 2027 시행계획 미공고" 3.70:1 (기준 4.5:1, 9.5px) — @ #saengche

### [WARN] index.html · (e) 외부 리소스 콘솔 오류 (1)

- Failed to load resource: net::ERR_TUNNEL_CONNECTION_FAILED (https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css) — @ 390px, 768px, 1280px

### [SKIP] (전체) · (d) 외부 링크 확인 못 함 (4)

- https://blog.naver.com/jojo__o — 네트워크 불가(연결 거부·DNS 등): Request was cancelled.
- https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css — 네트워크 불가(연결 거부·DNS 등): Request was cancelled.
- https://www.instagram.com/jorun.pick/ — 네트워크 불가(연결 거부·DNS 등): Request was cancelled.
- https://www.instagram.com/spo.master/ — 네트워크 불가(연결 거부·DNS 등): Request was cancelled.

## 외부 링크 상태

| URL | 결과 | 상세 |
|---|---|---|
| https://blog.naver.com/jojo__o | SKIP | 네트워크 불가(연결 거부·DNS 등): Request was cancelled. |
| https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css | SKIP | 네트워크 불가(연결 거부·DNS 등): Request was cancelled. |
| https://choinkue.github.io/saengche-master/ | OK | HTTP 200 |
| https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap | OK | HTTP 200 |
| https://www.instagram.com/jorun.pick/ | SKIP | 네트워크 불가(연결 거부·DNS 등): Request was cancelled. |
| https://www.instagram.com/spo.master/ | SKIP | 네트워크 불가(연결 거부·DNS 등): Request was cancelled. |

## 페이지가 보낸 외부 요청

| URL | 결과 |
|---|---|
| https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css | 실패: net::ERR_TUNNEL_CONNECTION_FAILED |
| https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap | HTTP 200 |
| https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwg.woff2 | HTTP 200 |
