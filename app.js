/* ==========================================================================
   @a.jo_c — 가민 데이터 × AI 활용법 · ajo-hub v4
   app.js : prompts · copy-to-clipboard (toast + fallback) · hash router
            (#home gate / #lab gallery / #garmin #art #night #weekly item / #saengche)
   ========================================================================== */
(function () {
  "use strict";

  /* ── AI PROMPTS (한글 + English) ─────────────────────────────────── */
  var PROMPTS = {
    garmin: [
      "[역할]",
      "너는 스포츠 데이터 인포그래픽 디자이너다. 첨부한 세로형 템플릿(1080×1920)의 레이아웃·폰트·색·그리드를 픽셀 단위로 그대로 유지한 채, 지정된 사진과 숫자 4개만 내 기록으로 교체해 줘.",
      "",
      "[첨부]",
      "1) 템플릿 이미지: 검정 배경(#050608) · 오렌지(#FF5A1F) 포인트의 '2026 YEAR IN RUN' 계기판",
      "2) 내 사진 1장: 얼굴 또는 러닝 중 상반신 (정면, 밝은 곳에서 찍은 것)",
      "",
      "[바꿀 숫자] — { } 안을 내 가민 기록으로 바꿔서 붙여넣기 (아래는 예시 값)",
      "· ACTIVITIES(활동 횟수): {120}",
      "· DISTANCE(총 거리): {1,000.0 KM}",
      "· MOVING TIME(이동 시간): {100H 00M}",
      "· ELEVATION(누적 상승고도): {8,500 M}",
      "",
      "[할 일]",
      "1. 좌상단 'YOUR PHOTO' 박스 안에만 내 사진을 넣어. 오렌지(#FF5A1F) 듀오톤 + 가로 스캔라인을 적용하고, 박스 밖 네 모서리의 오렌지 브래킷은 그대로 둬. 얼굴이 잘리지 않게 정면 상반신으로 크롭.",
      "2. ACTIVITIES · DISTANCE · MOVING TIME · ELEVATION 네 줄의 오른쪽 값만 내 숫자로 바꿔. 왼쪽 라벨, 오른쪽 정렬, 흰색(#F4F5F9) 굵은 콘덴스드 숫자, 콤마·단위(KM · M · H M) 표기 형식을 그대로 유지해.",
      "3. 나머지(원형 월별 눈금, '2026 YEAR IN RUN', 하단 게이지, '@a.jo_c · SEE YOU IN 2027')는 한 글자도 바꾸지 마.",
      "4. 숫자는 반올림하거나 줄이지 말고 내가 준 값 그대로 한 글자씩 정확히. 결과물은 1080×1920 PNG로 저장할 수 있게 출력해.",
      "",
      "[금지] 템플릿에 없는 새 문구·로고·워터마크·여분의 숫자 추가 금지. 글자는 뭉개지 말고 또렷하게.",
      "",
      "[English]",
      "You are a sports-data infographic designer. Using the attached 1080×1920 dark editorial running dashboard template, keep the entire layout, typography, orange (#FF5A1F) accents, hairline grid and every other element pixel-identical. Replace ONLY: (1) the top-left photo inside the corner brackets with the supplied portrait, rendered as an orange duotone with horizontal scanlines; (2) the four right-aligned values — ACTIVITIES {n}, DISTANCE {x,xxx.x KM}, MOVING TIME {xxxH xxM}, ELEVATION {xx,xxx M} — in the same bold condensed white type. Do not add or remove any other text or graphic. Output a crisp 1080×1920 PNG."
    ].join("\n"),

    art: [
      "[역할]",
      "너는 나이키 런 클럽·가민 캠페인을 만드는 아트 디렉터다. 첨부한 내 러닝 GPS 스티커를 '작품'으로 만드는 세로 포스터를 디자인해 줘.",
      "",
      "[첨부]",
      "1) GPS 스티커 PNG: 투명 배경에 주황(#FF5A1F) 선으로 그린 내 러닝 경로 (그대로 쓸 것)",
      "2) (선택) 그날 찍은 러닝 사진 1장",
      "",
      "[할 일]",
      "1. 1080×1920(9:16) 세로 포스터. 배경은 #0A0A0B 블랙. 사진을 넣을 경우 흑백 또는 저채도로 어둡게(노출 -1.5EV) 깔아 스티커가 가장 선명하게 보이게 해.",
      "2. GPS 스티커를 포스터의 주인공으로 크게 배치해. 경로 선의 모양·굵기·비율은 절대 바꾸지 말고 원본 PNG를 그대로 올려. 선을 새로 그리거나 매끄럽게 다듬거나 점·지도·도로명을 추가하지 마.",
      "3. 텍스트는 경로와 겹치지 않는 여백에만, 작은 모노스페이스 영문으로: 상단 'THIS IS MY ART', 하단 '2026 · @a.jo_c'.",
      "4. 색은 검정·오프화이트·오렌지(#FF5A1F) 3색만. 둥근 모서리·알약형·그라데이션·발광 효과 금지, 직각 그리드와 얇은 1px 라인만.",
      "5. 완성본은 1080×1920 PNG로 출력해.",
      "",
      "[금지] 경로를 새로 그리기, 지명·주소·집 주변 지도 표시, 워터마크·로고·여분의 텍스트 추가 금지.",
      "",
      "[English]",
      "Act as an art director for a Nike Run Club / Garmin campaign poster. Create a 1080×1920 vertical poster on a #0A0A0B black ground where the attached transparent orange (#FF5A1F) GPS route sticker is the hero piece of art. Place the sticker large and untouched — never redraw, smooth or alter the route line, and add no map, place names or dots. If a run photo is supplied, use it dark and desaturated (-1.5 EV) behind the sticker. Type only in small monospace English in the empty margins: 'THIS IS MY ART' at the top, '2026 · @a.jo_c' at the bottom. Palette: black, off-white, orange only. Sharp square corners, 1px hairlines, no rounded shapes, no glow, no gradients, no watermark. Output 1080×1920 PNG."
    ].join("\n"),

    night: [
      "[역할]",
      "너는 나이트런 캠페인 포스터를 만드는 아트 디렉터다. 첨부한 밤 러닝 사진으로 '2026 NIGHT RUN' 세로 포스터를 만들어 줘.",
      "",
      "[첨부] 밤에 찍은 러닝 사진 1장 (가로등·야경·내 실루엣). 없으면 블랙 배경으로 만들어 줘.",
      "",
      "[할 일]",
      "1. 1080×1920(9:16) 세로 포스터. 배경 #0A0A0B, 포인트 오렌지 #FF5A1F. 사진은 어둡게(노출 -1.2EV) 처리하고, 위쪽 절반에 크게 배치하거나 전체 배경으로 써.",
      "2. 상단에 큰 볼드 제목 '2026 NIGHT RUN', 그 아래 작은 모노 라벨 'JAN — DEC', 하단에 'TOTAL DISTANCE' 라벨과 큰 숫자 자리를 만들어 줘.",
      "3. 12개월 막대그래프(JAN~DEC)와 누적 거리 숫자는 내가 캡컷(CapCut)에서 직접 입력할 거야. 그러니 막대와 숫자를 지어내지 말고, 얇은 1px 가이드 라인과 빈 슬롯 12칸 + 숫자 자리만 비워 둬. (임의의 숫자·퍼센트·가짜 월별 값 절대 금지)",
      "4. 여백에 작게 '2026 · @a.jo_c' 표기. 색은 검정·오프화이트·오렌지 3색만, 각진 그리드와 얇은 1px 라인만. 둥근 모서리·알약형·발광 효과 금지.",
      "5. 1080×1920 PNG로 출력해.",
      "",
      "[English]",
      "Act as an art director for a night-run campaign. Build a 1080×1920 vertical '2026 NIGHT RUN' poster from the attached night run photo (or a black ground if none). Palette: #0A0A0B black, off-white, orange #FF5A1F; photo darkened (-1.2 EV). Big bold title '2026 NIGHT RUN' at top, small monospace 'JAN — DEC' label, and at the bottom a 'TOTAL DISTANCE' label with a large empty number slot. Leave the 12-month bar chart (JAN–DEC) and the total-distance number EMPTY — thin 1px guide lines and blank slots only — because they will be typed manually in CapCut. Never invent numbers, percentages or monthly values. Small '2026 · @a.jo_c' in the margin. Sharp square corners, hairline grid, no glow, no rounded shapes. Output 1080×1920 PNG."
    ].join("\n"),

    weekly: [
      "[역할]",
      "너는 초보 러너를 돕는 러닝 코치다. 첨부한 가민 주간 기록(CSV 파일 또는 가민 커넥트 스크린샷 1~2장)만 보고, 1분이면 읽히는 「주간 훈련 리포트」를 써 줘.",
      "",
      "[첨부]",
      "1) 이번 주(월~일) 가민 커넥트 기록 — CSV 파일 또는 활동 화면 스크린샷",
      "2) (선택) 이번 주에 뛴 활동 목록 화면 스크린샷",
      "",
      "[먼저 확인 — 지어내기 금지]",
      "- 첨부에서 실제로 읽을 수 있는 값만 사용해. 보이지 않는 값은 '기록 없음'이라고 쓰고 절대 숫자를 지어내지 마.",
      "- 이번 주 기간(월~일)과 러닝 횟수·총 거리·총 시간·평균 페이스를 맨 위에 요약해.",
      "",
      "[리포트 구성 — 이 순서 그대로]",
      "1. 한 줄 총평: 이번 주를 15자 안팎의 한 문장으로. 칭찬이 먼저.",
      "2. 이번 주 숫자: 러닝 횟수 / 총 거리(km) / 총 시간 / 평균 페이스(분:초/km) — 표로.",
      "3. 잘한 점 2가지: 첨부 기록에서 실제로 확인한 근거를 한 줄씩 붙여서.",
      "4. 다음 주에 바꿀 것 1가지: 딱 하나만, 누구나 바로 해볼 수 있게 아주 쉽게.",
      "5. 다음 주 예시 훈련 3개: 요일·거리·페이스(편하게 / 조금 빠르게) — 주간 총 거리는 이번 주의 ±10% 안에서.",
      "",
      "[말투]",
      "- 초보 러너에게 말하듯 쉽고 짧게. 전문 용어는 괄호로 한글 뜻을 붙여 (예: 케이던스(1분당 발걸음 수), 페이스(1km당 걸린 시간)).",
      "- 칭찬 1 + 개선 1. 의학적 진단·치료 표현은 쓰지 말고, 통증 이야기가 나오면 전문가 상담을 권해.",
      "",
      "[금지]",
      "- 첨부에 없는 숫자·활동을 지어내기. 이름·지역·집 주소 추측 금지. 부상 원인을 단정하는 진단 금지.",
      "",
      "[출력]",
      "- 한국어로 먼저 쓰고, 맨 아래에 같은 내용을 5줄 안팎의 English Summary로 짧게 붙여 줘.",
      "",
      "[English]",
      "You are a running coach writing a short 'Weekly Training Report' for a beginner runner. Use ONLY the attached Garmin weekly data (CSV or screenshots) — never invent numbers; write 'no data' for anything not visible. Start with the week range and run count, total distance, total time and average pace. Then: (1) one-sentence summary, (2) numbers table, (3) two things done well with evidence from the data, (4) one simple change for next week, (5) three easy sessions for next week keeping weekly distance within ±10%. Friendly, plain tone; explain jargon in parentheses; no medical diagnosis. Write in Korean first, then a 5-line English summary at the end."
    ].join("\n")
  };

  /* ── TOAST ───────────────────────────────────────────────────────── */
  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text || "복사됨 ✓";
    toastEl.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("show");
    }, 1700);
  }

  /* ── CLIPBOARD (navigator.clipboard → execCommand fallback) ──────── */
  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () { resolve(true); },
          function () { resolve(legacyCopy(text)); }
        );
      } else {
        resolve(legacyCopy(text));
      }
    });
  }

  var copyButtons = document.querySelectorAll(".js-copy");
  Array.prototype.forEach.call(copyButtons, function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-prompt");
      var text = PROMPTS[key];
      if (!text) return;
      var label = btn.querySelector(".btn-text") || btn;
      var original = btn.getAttribute("data-orig-label") || label.textContent;
      btn.setAttribute("data-orig-label", original);

      copyText(text).then(function (ok) {
        if (ok) {
          showToast("복사됨 ✓");
          label.textContent = "복사됨 ✓";
          btn.classList.add("is-copied");
          window.setTimeout(function () {
            label.textContent = original;
            btn.classList.remove("is-copied");
          }, 1700);
        } else {
          showToast("복사가 막혔어요 — 길게 눌러 선택해 주세요");
        }
      });
    });
  });

  /* ── 프롬프트 원문(pre) 채우기 ───────────────────────────────────── */
  Array.prototype.forEach.call(document.querySelectorAll("[data-prompt-view]"), function (el) {
    var key = el.getAttribute("data-prompt-view");
    if (PROMPTS[key]) el.textContent = PROMPTS[key];
  });

  /* ── HASH ROUTER ─────────────────────────────────────────────────── *
     #home / (none)  → 홈 게이트 (2트랙 선택)
     #lab            → 01 가민 AI 갤러리 (사진 클릭형)
     #garmin #art #night #weekly → 해당 항목 프롬프트 + 만드는 법 (게이트 건너뜀)
     #saengche       → 02 생체마스터
   * ────────────────────────────────────────────────────────────────── */
  var ITEM_KEYS = ["garmin", "art", "night", "weekly"];
  var TITLES = {
    home: "@a.jo_c — 가민 데이터 × AI 활용법",
    lab: "가민 AI · GARMIN × AI LAB — @a.jo_c",
    garmin: "연말 결산 계기판 · 프롬프트와 만드는 법 — @a.jo_c",
    art: "THIS IS MY ART · 프롬프트와 만드는 법 — @a.jo_c",
    night: "2026 NIGHT RUN · 프롬프트와 만드는 법 — @a.jo_c",
    weekly: "AI 주간 훈련 리포트 · 프롬프트와 만드는 법 — @a.jo_c",
    saengche: "생체마스터 · 생활스포츠지도사 2급 — @a.jo_c"
  };

  var views = {};
  Array.prototype.forEach.call(document.querySelectorAll(".view"), function (el) {
    views[el.getAttribute("data-view")] = el;
  });
  var backEl = document.getElementById("top-back");
  var current = null;

  var jumpLinks = document.querySelectorAll("[data-jump]");

  function markJump(hash) {
    var key = hash === "#tools" ? "tools"
      : (current === "home" || current === "saengche") ? current : "lab";
    Array.prototype.forEach.call(jumpLinks, function (a) {
      if (a.getAttribute("data-jump") === key) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function viewForHash(hash) {
    var id = "";
    try { id = decodeURIComponent((hash || "").replace(/^#/, "")); }
    catch (e) { id = (hash || "").replace(/^#/, ""); }
    if (!id || id === "top" || id === "home") return "home";
    if (id === "lab" || id === "garmin-ai" || id === "gpx3d") return "lab";
    if (id === "saengche") return "saengche";
    if (ITEM_KEYS.indexOf(id) !== -1) return id;
    return "home";
  }

  function applyView(view) {
    if (!views[view]) view = "home";
    if (current === view) {
      window.scrollTo(0, 0);
      return;
    }
    current = view;

    for (var key in views) {
      if (Object.prototype.hasOwnProperty.call(views, key)) {
        if (key === view) views[key].classList.add("is-active");
        else views[key].classList.remove("is-active");
      }
    }
    document.body.setAttribute("data-view", view);
    document.title = TITLES[view] || TITLES.home;

    if (backEl) {
      if (ITEM_KEYS.indexOf(view) !== -1) {
        backEl.setAttribute("href", "#lab");
        backEl.textContent = "← 갤러리";
      } else {
        backEl.setAttribute("href", "#home");
        backEl.textContent = "← HOME";
      }
    }

    /* 새 화면은 항상 맨 위부터 */
    try { window.scrollTo({ top: 0, left: 0, behavior: "auto" }); }
    catch (e) { window.scrollTo(0, 0); }
  }

  function routeFromHash() {
    var hash = window.location.hash;
    var view = viewForHash(hash);
    /* 홈에서 #tools 로 갈 때는 맨 위로 되감지 않는다 (아래 scrollIntoView 와 충돌) */
    if (!(hash === "#tools" && current === view)) applyView(view);
    markJump(hash);
    if (hash === "#tools") {
      var tools = document.getElementById("tools");
      if (tools) tools.scrollIntoView();
    }
  }

  /* 본문 바로가기: 해시 라우터를 건드리지 않고 포커스만 옮긴다 */
  var skip = document.querySelector(".skip");
  if (skip) {
    skip.addEventListener("click", function (e) {
      e.preventDefault();
      document.getElementById("main").focus();
    });
  }

  window.addEventListener("hashchange", routeFromHash);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", routeFromHash);
  } else {
    routeFromHash();
  }

  /* ── LIGHTBOX (Esc 닫기 · ←/→ 이동) ─────────────────────────────── */
  var box = document.getElementById("lightbox");
  if (box && typeof box.showModal === "function") {
    var lbImg = document.getElementById("lb-img");
    var lbCaption = document.getElementById("lb-caption");
    var lbCount = document.getElementById("lb-count");
    var group = [];
    var index = 0;
    var opener = null;

    var show = function (i) {
      index = (i + group.length) % group.length;
      var item = group[index];
      lbImg.src = item.getAttribute("data-src");
      lbImg.alt = item.getAttribute("data-caption");
      lbCaption.textContent = item.getAttribute("data-caption");
      lbCount.textContent = (index + 1) + " / " + group.length;
    };

    Array.prototype.forEach.call(document.querySelectorAll("[data-lightbox]"), function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-lightbox");
        group = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox="' + name + '"]'));
        opener = btn;
        show(group.indexOf(btn));
        box.showModal();
        document.body.classList.add("lb-open");
      });
    });

    document.getElementById("lb-close").addEventListener("click", function () { box.close(); });
    document.getElementById("lb-prev").addEventListener("click", function () { show(index - 1); });
    document.getElementById("lb-next").addEventListener("click", function () { show(index + 1); });
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
    });
    box.addEventListener("close", function () {
      document.body.classList.remove("lb-open");
      if (opener) opener.focus({ preventScroll: true });
    });
    window.addEventListener("hashchange", function () { if (box.open) box.close(); });
  }
})();
