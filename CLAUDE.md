# CLAUDE.md — ajo-hub

> `@a.jo_c` 가민 × AI 랜딩과 도구(R-GLOBE GPX · 일본 반입금지 성분 검색)를 모은 **정적 링크 허브**. 빌드 과정 없는 HTML·CSS·JS · GitHub Pages 배포.

## 주요 디렉터리

| 경로 | 내용 |
|---|---|
| `index.html` · `app.js` · `styles.css` | 홈 랜딩(가민 AI 2트랙 · 도구 카드 · 라이트박스) |
| `run-globe/` | R-GLOBE — GPX를 브라우저 안에서만 읽어 지구본에 그리는 도구 |
| `gpx-overlay/` | GPX 경로 오버레이 도구 (`verify.mjs` 포함) |
| `jp-checker/` | 일본 반입금지 성분 검색 (`data/banned-ingredients.json` · `verify.mjs`) |
| `assets/` | favicon · OG 카드 · 미리보기 이미지 |
| `scripts/` | `verify.mjs`(정적 검사) · `make-demo.mjs` · `make-og.mjs` |
| `tests/qa/` | Playwright QA (`npm ci` → `npx playwright install chromium` → `node run.mjs`) |
| `.github/` | PR 템플릿(`pull_request_template.md`) · CI 가드 |

## 실행 · 검증

```bash
python3 -m http.server 8000          # 로컬: http://localhost:8000/
node scripts/verify.mjs              # 정적 검사(직각 · 메타 · 링크 · 외부 URL 0 · 390px · 계산 로직)
node gpx-overlay/verify.mjs
node jp-checker/verify.mjs
node scripts/make-demo.mjs           # 데모 GPX 재생성(의존성 0)
```

## 작업 규칙

1. **`main` 직접 push 금지** — 새 브랜치에서 작업해 **Draft PR**로 올린다. 머지는 사람이 한다.
2. **개인정보·시크릿 0** — 실명·이메일·전화번호·계정 ID·토큰·위치 좌표를 코드·문서·이미지에 넣지 않는다. 비밀값은 저장소에 커밋하지 않는다.
3. **GPX·활동 기록은 브라우저 밖으로 내보내지 않는다** — 업로드·외부 요청 0, 좌표 숫자 미표시, 처음·끝 500m 숨김 기본값 유지(`run-globe/`).
4. **외부 CDN·외부 폰트·외부 라이브러리 0** — 시스템 폰트 스택만 쓴다. `run-globe`는 외부 URL·네트워크 API 금지(CSP).
5. **디자인 가드레일** — 전 요소 **`border-radius: 0`** 직각, 본문 WCAG AA 대비, 최소 글자 11px, 터치 타깃 44px 이상, 390px 미디어쿼리 유지.
6. **실측만 표기** — 링크·수치는 실제 확인한 값만. 추측 URL·없는 파일을 넣지 않는다.
7. **이미지** — `<img>`에 `alt` · `width` · `height` · `loading="lazy"`를 넣는다.
8. **검증 통과 후 PR** — `scripts/verify.mjs` 등 검증 결과를 PR 본문에 적는다.
9. PR 본문은 `.github/pull_request_template.md` 체크리스트를 채운다.

## 커밋 · PR

- 커밋: `feat:` · `fix:` · `docs:` · `chore:` · `data:` 접두사 + 한 줄 요약.
- PR은 **Draft**로 열고, 본문에 실행한 검증 명령과 결과를 붙인다.
- 머지·배포·라이브 확인은 사람이 한다.

## 하지 말 것

- 확인하지 않은 URL · 수치 · 이미지 넣기
- `main` 으로 직접 push · 자동 머지 · 외부 게시 · 결제
- 비밀값 · 개인정보를 코드 · 문서 · 커밋 메시지에 남기기
