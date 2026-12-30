# ajo-hub 자동 QA

저장소 루트를 테스트 안에서 직접 서빙하고(외부 서버 불필요), `index.html` 과 저장소의 모든 `*.html` 을
Playwright(Chromium)로 점검합니다. `tests/`, `node_modules/`, 점(.) 폴더는 제외합니다.

## 실행

```bash
cd tests/qa
npm i                               # devDependency: playwright
npx playwright install chromium     # 최초 1회
npm run test:qa
```

- 결과: 터미널 요약 표 + `tests/qa/report.md`
- 터치 타깃 표시 스크린샷(390px): `tests/qa/artifacts/` (git 제외)
- 종료 코드: `0` FAIL 없음 · `1` FAIL 있음 · `2` 실행 자체 실패
- 프록시 환경(Node 22.21+ / 24+): `NODE_USE_ENV_PROXY=1 npm run test:qa`
- 옵션: `npm run test:qa -- --skip-external`, `--root <폴더>`, `--out <파일>`

## 점검 항목

| 구분 | FAIL (exit 1) | WARN (리포트만) |
|---|---|---|
| (a) 모바일 390×844 · 768 · 1280 | 가로 스크롤, 화면 밖 요소 | 44px 미만 터치 타깃 |
| (b) 접근성 | lang, title, h1 1개, img alt, 버튼·링크 이름, main/header/footer | 색 대비, 화면별 h1 |
| (c) OG | og:title · description · image · url · type, twitter:card 누락 | |
| (d) 링크 | 없는 상대 경로 파일·앵커 (대소문자 구분) | 루트 절대경로, 외부 링크 4xx/5xx |
| (e) 콘솔 | 콘솔 오류, JS 예외 | 외부 리소스 로드 오류 |

외부 링크는 5초 타임아웃 GET 으로 상태 코드를 기록합니다. 연결 자체가 안 되면 실패가 아니라 `SKIP` 과 사유를 남깁니다.

해시 라우터 화면(`.view[data-view]`)은 화면마다 전환해서 점검하고, `<details>` 는 모두 펼친 상태로 측정합니다.

## 한계

- Chromium 만 확인합니다. iOS Safari, 인앱 브라우저(인스타그램 등)는 실기기 확인이 필요합니다.
- 외부 웹폰트를 못 받으면 대체 글꼴로 측정하므로 폭·줄바꿈이 실제와 다를 수 있습니다.
- 색 대비는 간이 계산입니다. 배경 이미지·그라데이션·가상 요소·hover 상태는 반영하지 않습니다.
- 버튼·링크 이름 계산은 접근성 트리의 근사치이며 axe 같은 전체 감사 도구를 대신하지 않습니다.
- 링크 점검은 DOM의 `a/img/link/script` 와 `og:image` 만 봅니다. CSS `url()`, `srcset`, JS 가 만드는 요청 경로는
  보지 않습니다(로드에 실패하면 콘솔 오류로는 잡힐 수 있습니다).
- 프롬프트 복사 등 동작(클릭) 테스트는 없습니다.
- 인스타그램·네이버 등은 자동 요청을 거절할 수 있어 외부 링크 결과는 참고용입니다.

## CI 미구성 사유

이번 작업 범위를 `tests/` 폴더 추가로 한정해 `.github/workflows/` 를 만들지 않았습니다. 또한 현재 main 은
OG 메타 누락으로 FAIL 이 있어, 바로 CI 에 걸면 모든 PR 이 빨간불이 됩니다. 해당 항목을 고친 뒤 워크플로를
추가하는 것을 권장합니다.

참고: 저장소 루트를 그대로 배포하는 설정이라면 `tests/` 의 파일도 함께 공개됩니다.
