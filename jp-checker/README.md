# jp-checker — 일본 쇼핑 1초 체크

돈키호테·드럭스토어에서 쓰는 정적 웹앱. 빌드·외부 라이브러리 없이 브라우저에서만 동작합니다.

## 기능
- 엔 → 원 환산 (환율 직접 입력, 기본값 950은 예시)
- 소비세 10% / 8% 세전·세후 계산, 면세 5,000엔 기준 안내
- 반입 성분 검색 (한/영/일, 성분표 붙여넣기 가능, 자주 찾는 브랜드명 검색 매칭)
- 제휴 링크 슬롯 (`js/partners.mjs` 의 `PARTNER_SLOTS`, `url` 이 비면 숨김)

## 실행
ES 모듈과 `fetch` 를 쓰므로 `file://` 이 아닌 로컬 서버로 여세요.

```bash
python3 -m http.server 8000 -d jp-checker
```

## 검증
```bash
node jp-checker/verify.mjs
```

## 성분 사전 수정
`data/banned-ingredients.json` 만 고치면 됩니다. `ingredients[].status`: `banned`(금지) / `restricted`(제한) / `caution`(주의).
`brands[]` 는 자주 찾는 일본 약품 브랜드명(이브·파브론 골드A·버퍼린·로토·카베진 등)을 `ingredientIds` 로 성분에 연결합니다. 브랜드 배지는 연결된 성분 중 가장 높은 상태를 따르고, 연결 성분이 없으면 `caution`(확인 필요)으로 표시합니다.

## 공개 전 확인
성분 상태와 설명은 관세청·식약처 원문과 대조하지 않았습니다. 본 앱은 참고용이며 최종 판단은 관세청·식약처 확인이 필요합니다.
