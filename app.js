(() => {
  const D = window.DATA;
  const $ = (s, el = document) => el.querySelector(s);

  // 여행 날짜
  const TRIP_DAYS = ["2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05"];
  const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

  // ---------- 저장소 ----------
  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem("shp:" + key);
        return v === null ? fallback : JSON.parse(v);
      } catch { return fallback; }
    },
    set(key, value) { localStorage.setItem("shp:" + key, JSON.stringify(value)); }
  };

  const state = {
    favs: store.get("favs", []),
    myPhrases: store.get("myPhrases", []),
    places: store.get("places", []),
    expenses: store.get("expenses", []),
    shopping: store.get("shopping", []),
    todos: store.get("todos", []),
    listTab: store.get("listTab", "todo"),
    names: store.get("names", { a: "나", b: "친구" }),
    rate: store.get("rate", 200),
    phraseCat: "기본",
    day: null,
    editingPlaceId: null,
    editingExpId: null
  };

  const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fmt = n => Math.round(n).toLocaleString("ko-KR");
  const fmtCny = n => (Math.round(n * 10) / 10).toLocaleString("ko-KR");

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.hidden = true), 1800);
  }

  function localISO(d = new Date()) {
    const z = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  }
  function nowHHMM(d = new Date()) {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  function dayLabel(iso) {
    const d = new Date(iso + "T00:00:00");
    return `${d.getMonth() + 1}/${d.getDate()}(${WEEK[d.getDay()]})`;
  }
  const dayNo = iso => TRIP_DAYS.indexOf(iso) + 1;
  const todayInTrip = () => TRIP_DAYS.includes(localISO());

  // ---------- 탭 ----------
  function goTab(name) {
    document.querySelectorAll(".bottom button").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.id === "tab-" + name));
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".bottom button").forEach(btn => {
    btn.addEventListener("click", () => goTab(btn.dataset.tab));
  });

  // ---------- D-day ----------
  function renderDday() {
    const today = localISO();
    const el = $("#dday");
    if (todayInTrip()) {
      el.textContent = `여행 ${dayNo(today)}일차 · ${dayLabel(today)}`;
    } else if (today < TRIP_DAYS[0]) {
      const diff = Math.round((new Date(TRIP_DAYS[0] + "T00:00:00") - new Date(today + "T00:00:00")) / 86400000);
      el.textContent = `D-${diff}`;
    } else {
      el.textContent = "여행 끝 👋";
    }
  }

  // ---------- 지도 ----------
  // 고덕 공식 URI API (웹). callnative=1: 앱이 깔려 있으면 앱으로 열기 시도
  const amapUrl = q =>
    `https://uri.amap.com/search?keyword=${encodeURIComponent(q)}&city=${encodeURIComponent("上海")}&callnative=1&src=shanghai-pocket`;
  const appleUrl = q => `https://maps.apple.com/?q=${encodeURIComponent(q)}`;

  // 고덕 공유 문구("【高德地图】... https://surl.amap.com/xxx")에서 고덕 링크만 뽑기
  // 반환: 링크 문자열 / "" (입력 없음) / null (고덕 링크가 아님)
  function parseAmapLink(text) {
    text = (text || "").trim();
    if (!text) return "";
    const m = text.match(/https?:\/\/[^\s"'<>，。]+/i);
    if (!m) return null;
    try {
      const u = new URL(m[0]);
      const ok = /(^|\.)(amap\.com|gaode\.com)$/i.test(u.hostname);
      return ok ? u.href.replace(/^http:/i, "https:") : null;
    } catch { return null; }
  }
  // 장소에 고덕 링크가 있으면 그걸, 없으면 이름 검색
  const placeAmapUrl = p => p.amap || amapUrl(p.zh);

  // 고덕 앱 직접 호출 (웹페이지를 거치면 폰 브라우저가 앱 실행을 막는 경우가 많음)
  const UA = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/i.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(UA);

  function amapAppUrl(q) {
    const name = encodeURIComponent(q);
    if (isIOS) return `iosamap://poi?sourceApplication=shanghaipocket&name=${name}&dev=0`;
    if (isAndroid) return `androidamap://poi?sourceApplication=shanghaipocket&keywords=${name}&dev=0`;
    return null;
  }

  function openAmap(place) {
    const web = placeAmapUrl(place);
    // 저장한 공유 링크는 그대로 열기 (설치돼 있으면 OS가 앱으로 넘겨줌)
    const app = place.amap ? null : amapAppUrl(place.zh);
    if (!app) return void window.open(web, "_blank", "noopener");

    // 앱이 열리면 페이지가 숨겨짐 → 웹으로 넘어가지 않음
    let opened = false;
    const onHide = () => { if (document.hidden) opened = true; };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    setTimeout(() => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      if (!opened && !document.hidden) {
        toast("고덕 앱이 없어서 웹으로 열어요");
        location.href = web;
      }
    }, 1500);
    location.href = app;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast(`"${text}" 복사했어요. 고덕 검색창에 붙여넣으세요`);
  }

  // ---------- 크게 보여주기 ----------
  const show = $("#show");
  let speakText = "";
  let copyValue = "";
  let showPlaceId = null;
  const PLACE_BTNS = ["#show-map-amap", "#show-map-apple", "#show-copy", "#show-set-amap", "#show-edit"];

  function setShowAmap(place) {
    $("#show-map-amap").href = placeAmapUrl(place);
    $("#show-map-amap").textContent = place.amap ? "🗺 고덕지도에서 열기 🔗" : "🗺 고덕지도에서 열기";
    $("#show-set-amap").textContent = place.amap ? "🔗 고덕 링크 바꾸기" : "🔗 고덕 링크 붙이기";
  }

  // place가 있으면 지도·수정 버튼들을 보여줌
  function openShow({ zh, sub = "", py = "", ko = "", place = null }) {
    $("#show-zh").textContent = zh;
    $("#show-sub").textContent = sub;
    $("#show-py").textContent = py;
    $("#show-ko").textContent = ko;
    speakText = sub ? `${zh}。${sub}` : zh;
    showPlaceId = place?.id || null;
    if (place) {
      setShowAmap(place);
      $("#show-map-apple").href = appleUrl(place.zh);
      copyValue = place.zh;
    }
    PLACE_BTNS.forEach(s => ($(s).hidden = !place));
    show.hidden = false;
    history.pushState({ show: true }, "");
  }
  const showPlace = () => state.places.find(x => x.id === showPlaceId);

  $("#show-copy").addEventListener("click", () => copyText(copyValue));
  $("#show-map-amap").addEventListener("click", e => {
    const p = showPlace();
    if (!p) return;
    e.preventDefault();
    openAmap(p);
  });

  $("#show-set-amap").addEventListener("click", () => {
    const p = showPlace();
    if (!p) return;
    const input = prompt(
      "고덕 앱에서 장소 → 공유(分享) → 복사한 내용을 붙여넣으세요.\n비워 두고 확인을 누르면 저장한 링크를 지우고 이름 검색으로 돌아가요.",
      p.amap || ""
    );
    if (input === null) return;
    const link = parseAmapLink(input);
    if (link === null) return toast("고덕 링크(amap.com)를 찾지 못했어요");
    p.amap = link;
    store.set("places", state.places);
    setShowAmap(p);
    renderPlaces();
    toast(link ? "고덕 링크를 저장했어요" : "링크를 지웠어요. 이름으로 검색해요");
  });

  $("#show-edit").addEventListener("click", () => {
    const p = showPlace();
    if (!p) return;
    history.back();
    startEditPlace(p);
  });

  function closeShow() {
    if (show.hidden) return;
    show.hidden = true;
    speechSynthesis?.cancel?.();
  }
  $(".show-close").addEventListener("click", () => history.back());
  window.addEventListener("popstate", closeShow);

  const speakBtn = $("#show-speak");
  if (!("speechSynthesis" in window)) speakBtn.hidden = true;
  speakBtn.addEventListener("click", () => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(speakText);
    u.lang = "zh-CN";
    u.rate = 0.85;
    const voice = speechSynthesis.getVoices().find(v => /zh[-_]CN/i.test(v.lang));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  });

  // ---------- 문장 ----------
  function allPhraseCats() {
    return ["⭐ 즐겨찾기", ...D.phrases.map(c => c.cat), "내 문장"];
  }
  function phrasesFor(cat) {
    const all = [...D.phrases.flatMap(c => c.items), ...state.myPhrases];
    if (cat === "⭐ 즐겨찾기") return all.filter(p => state.favs.includes(p.zh));
    if (cat === "내 문장") return state.myPhrases;
    return D.phrases.find(c => c.cat === cat)?.items || [];
  }

  function renderPhrases() {
    $("#phrase-cats").innerHTML = allPhraseCats().map(c =>
      `<button class="chip ${c === state.phraseCat ? "active" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`
    ).join("");

    const list = phrasesFor(state.phraseCat);
    const isMine = state.phraseCat === "내 문장";
    $("#phrase-list").innerHTML = list.length ? list.map(p => `
      <li class="card" data-zh="${esc(p.zh)}">
        <div class="card-main" data-act="show">
          <div class="ko">${esc(p.ko)}</div>
          <div class="zh">${esc(p.zh)}</div>
          ${p.py ? `<div class="py">${esc(p.py)}</div>` : ""}
        </div>
        ${isMine ? `<button class="icon-btn" data-act="del" aria-label="삭제">🗑</button>` : ""}
        <button class="icon-btn ${state.favs.includes(p.zh) ? "on" : ""}" data-act="fav" aria-label="즐겨찾기">★</button>
      </li>`).join("")
      : `<li class="empty">${state.phraseCat === "⭐ 즐겨찾기" ? "자주 쓰는 문장에 ★를 눌러 두세요" : "아래에서 문장을 추가해 보세요"}</li>`;
  }

  $("#phrase-cats").addEventListener("click", e => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    state.phraseCat = b.dataset.cat;
    renderPhrases();
  });

  $("#phrase-list").addEventListener("click", e => {
    const li = e.target.closest("li[data-zh]");
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!li || !act) return;
    const zh = li.dataset.zh;
    const p = phrasesFor(state.phraseCat).find(x => x.zh === zh);
    if (act === "show") openShow({ zh: p.zh, py: p.py, ko: p.ko });
    if (act === "fav") {
      state.favs = state.favs.includes(zh) ? state.favs.filter(f => f !== zh) : [...state.favs, zh];
      store.set("favs", state.favs);
      renderPhrases();
    }
    if (act === "del" && confirm(`"${p.ko}" 문장을 삭제할까요?`)) {
      state.myPhrases = state.myPhrases.filter(x => x.zh !== zh);
      store.set("myPhrases", state.myPhrases);
      renderPhrases();
    }
  });

  $("#phrase-form").addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const item = { ko: f.get("ko").trim(), zh: f.get("zh").trim(), py: f.get("py").trim() };
    if (!item.ko || !item.zh) return;
    state.myPhrases = [...state.myPhrases.filter(x => x.zh !== item.zh), item];
    store.set("myPhrases", state.myPhrases);
    e.target.reset();
    state.phraseCat = "내 문장";
    renderPhrases();
    toast("문장을 추가했어요");
  });

  // ---------- 일정 (장소 + 시간) ----------
  const DAY_OPTIONS = [
    { v: "all", label: "전체" },
    ...TRIP_DAYS.map((d, i) => ({ v: d, label: `${i + 1}일차 ${dayLabel(d)}` })),
    { v: "", label: "날짜 미정" }
  ];

  // 보기 순서: 날짜 순 → 저장된 순서 (사용자가 끌어서 정한 순서). 시간은 순서와 무관.
  const dayIdx = p => (p.day ? TRIP_DAYS.indexOf(p.day) : 99);
  function sortPlaces(list) {
    return list
      .map((p, i) => ({ p, i }))
      .sort((x, y) => dayIdx(x.p) - dayIdx(y.p) || x.i - y.i)
      .map(x => x.p);
  }
  // 시간 순 (지금/다음 계산용)
  const byTime = list => [...list].sort((x, y) => x.time.localeCompare(y.time));

  // 예전엔 시간순으로 보였으니, 처음 한 번은 그 순서를 저장 순서로 옮겨 둠
  if (!store.get("placeOrderV2", false)) {
    state.places = state.places
      .map((p, i) => ({ p, i }))
      .sort((x, y) =>
        dayIdx(x.p) - dayIdx(y.p) ||
        (x.p.time || "99:99").localeCompare(y.p.time || "99:99") ||
        x.i - y.i)
      .map(x => x.p);
    store.set("places", state.places);
    store.set("placeOrderV2", true);
  }

  // 여행 중이면 오늘 일정에서 지금/다음 찾기
  function nowNext() {
    const today = localISO();
    if (!todayInTrip()) return {};
    const timed = byTime(state.places.filter(p => p.day === today && p.time));
    const now = nowHHMM();
    const past = timed.filter(p => p.time <= now);
    return { cur: past[past.length - 1], next: timed.find(p => p.time > now) };
  }

  function placeCard(p, { showDay, badge }) {
    return `
      <li class="card ${badge ? "is-" + badge.cls : ""}" data-id="${p.id}" data-day="${p.day || ""}">
        <span class="drag-handle" aria-label="길게 끌어서 순서 바꾸기">⠿</span>
        <div class="card-main" data-act="show">
          <div class="ko">
            ${badge ? `<span class="badge ${badge.cls}">${badge.text}</span>` : ""}
            ${showDay && p.day ? `<span class="tag">${dayLabel(p.day)}</span>` : ""}
            ${p.hotel ? `<span class="tag">🏨 숙소</span>` : ""}
            ${p.time ? `<span class="time">${esc(p.time)}</span>` : ""}${esc(p.ko)}
          </div>
          <div class="zh">${esc(p.zh)}</div>
          ${p.addr ? `<div class="py">${esc(p.addr)}</div>` : ""}
          ${p.memo ? `<div class="memo">📝 ${esc(p.memo)}</div>` : ""}
        </div>
        <a class="amap-btn" data-act="amap" href="${esc(placeAmapUrl(p))}" target="_blank" rel="noopener"><span>🗺</span>고덕${p.amap ? "🔗" : ""}</a>
        <button class="icon-btn" data-act="del" aria-label="삭제">🗑</button>
      </li>`;
  }

  function renderPlaces() {
    $("#day-chips").innerHTML = DAY_OPTIONS.map(o =>
      `<button class="chip ${o.v === state.day ? "active" : ""}" data-day="${o.v}">${o.label}</button>`
    ).join("");

    if (!state.editingPlaceId) {
      $("#place-day").innerHTML = DAY_OPTIONS.filter(o => o.v !== "all").map(o =>
        `<option value="${o.v}" ${o.v === (state.day === "all" ? "" : state.day) ? "selected" : ""}>${o.label}</option>`
      ).join("");
    }

    // 지금 / 다음 배너
    const { cur, next } = nowNext();
    const banner = $("#now-next");
    banner.hidden = !(cur || next);
    banner.innerHTML = [
      cur ? `<button data-id="${cur.id}"><small>지금</small><b>${esc(cur.time)} ${esc(cur.ko)}</b></button>` : "",
      next ? `<button data-id="${next.id}" class="next"><small>다음</small><b>${esc(next.time)} ${esc(next.ko)}</b></button>` : ""
    ].join("");

    const badgeFor = p =>
      p === cur ? { cls: "now", text: "지금" } : p === next ? { cls: "next", text: "다음" } : null;

    let html = "";
    if (state.day === "all") {
      // 날짜별 묶어서 보여주기
      let lastDay = null;
      for (const p of sortPlaces(state.places)) {
        const d = p.day || "";
        if (d !== lastDay) {
          html += `<li class="day-head">${d ? `${dayNo(d)}일차 · ${dayLabel(d)}` : "날짜 미정"}</li>`;
          lastDay = d;
        }
        html += placeCard(p, { showDay: false, badge: badgeFor(p) });
      }
    } else {
      const list = sortPlaces(state.places.filter(p => (p.day || "") === state.day));
      html = list.map(p => placeCard(p, { showDay: false, badge: badgeFor(p) })).join("");
    }
    $("#place-list").innerHTML = html ||
      `<li class="empty">아직 일정이 없어요.<br>숙소부터 중국어 이름으로 저장해 두세요.</li>`;

    $("#suggest-list").innerHTML = D.suggestedPlaces.map((s, i) => `
      <li><span>${esc(s.ko)} · ${esc(s.zh)}</span><button data-i="${i}">추가</button></li>`).join("");

    renderHotel();
  }

  // ---------- 호텔로 돌아가기 ----------
  const hotelPlace = () => state.places.find(p => p.hotel);

  function renderHotel() {
    const h = hotelPlace();
    $("#hotel-sub").textContent = h ? `${h.ko} · ${h.zh}` : "숙소를 등록해 주세요";
    $("#hotel-btn").classList.toggle("empty-hotel", !h);
  }

  $("#hotel-btn").addEventListener("click", () => {
    const h = hotelPlace();
    if (h) {
      return openShow({ zh: h.zh, sub: h.addr, py: "请带我去这个酒店", ko: `이 호텔로 가 주세요 · ${h.ko}`, place: h });
    }
    // 숙소가 없으면 일정 추가 화면으로 안내
    goTab("places");
    resetPlaceForm();
    placeForm.elements.hotel.checked = true;
    $("#place-form-wrap").open = true;
    setTimeout(() => {
      $("#place-form-wrap").scrollIntoView({ behavior: "smooth", block: "start" });
      placeForm.elements.ko.focus();
    }, 50);
    toast("숙소 이름과 중국어 이름을 저장해 주세요");
  });

  function savePlaces() {
    store.set("places", state.places);
    renderPlaces();
  }

  $("#day-chips").addEventListener("click", e => {
    const b = e.target.closest("[data-day]");
    if (!b) return;
    state.day = b.dataset.day;
    renderPlaces();
  });

  $("#now-next").addEventListener("click", e => {
    const b = e.target.closest("[data-id]");
    const p = b && state.places.find(x => x.id === b.dataset.id);
    if (p) openPlace(p);
  });

  function openPlace(p) {
    openShow({ zh: p.zh, sub: p.addr, py: "请带我去这里", ko: `여기로 가 주세요 · ${p.ko}`, place: p });
  }

  $("#place-list").addEventListener("click", e => {
    const li = e.target.closest("li[data-id]");
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!li || !act) return;
    const p = state.places.find(x => x.id === li.dataset.id);
    if (act === "amap") {
      e.preventDefault();
      openAmap(p);
    }
    if (act === "show") openPlace(p);
    if (act === "del" && confirm(`"${p.ko}"을(를) 삭제할까요?`)) {
      state.places = state.places.filter(x => x.id !== p.id);
      if (state.editingPlaceId === p.id) resetPlaceForm();
      savePlaces();
    }
  });

  // 같은 날 일정을 ids 순서로 바꾸기 (보기 순서만, 시간은 그대로)
  function reorderDay(ids) {
    const items = ids.map(id => state.places.find(x => x.id === id));
    const slots = items.map(p => state.places.indexOf(p)).sort((a, b) => a - b);
    slots.forEach((at, k) => { state.places[at] = items[k]; });
    savePlaces();
  }

  // ⠿ 손잡이를 끌어서 같은 날 안에서 순서 바꾸기 (터치/마우스 공통)
  const placeList = $("#place-list");
  let drag = null;

  placeList.addEventListener("pointerdown", e => {
    const handle = e.target.closest(".drag-handle");
    if (!handle) return;
    const li = handle.closest("li[data-id]");
    const sibs = [...placeList.querySelectorAll("li[data-id]")].filter(x => x.dataset.day === li.dataset.day);
    if (sibs.length < 2) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    const rects = sibs.map(x => x.getBoundingClientRect());
    const from = sibs.indexOf(li);
    drag = {
      li, sibs, from, to: from,
      mids: rects.map(r => r.top + scrollY + r.height / 2),
      slot: rects[from].height + 8,
      startY: e.clientY + scrollY, y: e.clientY, raf: 0
    };
    li.classList.add("dragging");
    placeList.classList.add("is-dragging");
    navigator.vibrate?.(10);
    const tick = () => {
      if (!drag) return;
      const edge = 90;
      if (drag.y < edge) scrollBy(0, -8);
      else if (drag.y > innerHeight - edge - 70) scrollBy(0, 8);
      layoutDrag();
      drag.raf = requestAnimationFrame(tick);
    };
    drag.raf = requestAnimationFrame(tick);
  });

  function layoutDrag() {
    const { li, sibs, from, mids, slot, startY } = drag;
    const dy = drag.y + scrollY - startY;
    li.style.transform = `translateY(${dy}px)`;
    const center = mids[from] + dy;
    let to = from;
    for (let i = from + 1; i < sibs.length; i++) if (center > mids[i]) to = i;
    for (let i = from - 1; i >= 0; i--) if (center < mids[i]) to = i;
    drag.to = to;
    sibs.forEach((x, i) => {
      if (x === li) return;
      const shift = from < to && i > from && i <= to ? -slot : to < from && i >= to && i < from ? slot : 0;
      x.style.transform = shift ? `translateY(${shift}px)` : "";
    });
  }

  placeList.addEventListener("pointermove", e => {
    if (!drag) return;
    drag.y = e.clientY;
    layoutDrag();
  });

  function endDrag() {
    if (!drag) return;
    const { sibs, from, to, raf } = drag;
    cancelAnimationFrame(raf);
    drag = null;
    placeList.classList.remove("is-dragging");
    sibs.forEach(x => { x.style.transform = ""; x.classList.remove("dragging"); });
    if (to === from) return;
    const ids = sibs.map(x => x.dataset.id);
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    reorderDay(ids);
  }
  placeList.addEventListener("pointerup", endDrag);
  placeList.addEventListener("pointercancel", endDrag);

  // 장소 추가 / 수정 폼
  const placeForm = $("#place-form");

  function resetPlaceForm() {
    state.editingPlaceId = null;
    placeForm.reset();
    $("#place-form-wrap summary").textContent = "＋ 일정 추가";
    $("#place-submit").textContent = "저장";
    $("#place-cancel").hidden = true;
    renderPlaces();
  }

  function startEditPlace(p) {
    state.editingPlaceId = p.id;
    goTab("places");
    renderPlaces();
    const f = placeForm.elements;
    f.ko.value = p.ko; f.zh.value = p.zh; f.addr.value = p.addr || "";
    f.amap.value = p.amap || ""; f.memo.value = p.memo || ""; f.time.value = p.time || "";
    f.hotel.checked = !!p.hotel;
    $("#place-day").innerHTML = DAY_OPTIONS.filter(o => o.v !== "all").map(o =>
      `<option value="${o.v}" ${o.v === (p.day || "") ? "selected" : ""}>${o.label}</option>`).join("");
    $("#place-form-wrap").open = true;
    $("#place-form-wrap summary").textContent = `✏️ "${p.ko}" 수정 중`;
    $("#place-submit").textContent = "수정 저장";
    $("#place-cancel").hidden = false;
    setTimeout(() => $("#place-form-wrap").scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  $("#place-cancel").addEventListener("click", resetPlaceForm);

  placeForm.addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(placeForm);
    const amap = parseAmapLink(f.get("amap"));
    if (amap === null) return toast("고덕 링크(amap.com)를 찾지 못했어요. 칸을 비우거나 다시 붙여넣으세요");
    const data = {
      ko: f.get("ko").trim(), zh: f.get("zh").trim(), addr: f.get("addr").trim(),
      amap, memo: f.get("memo").trim(), day: f.get("day"), time: f.get("time") || "",
      hotel: f.get("hotel") === "on"
    };
    // 숙소는 하나만 (새로 체크하면 기존 숙소 표시는 해제)
    if (data.hotel) state.places = state.places.map(p => ({ ...p, hotel: false }));
    if (state.editingPlaceId) {
      state.places = state.places.map(p => (p.id === state.editingPlaceId ? { ...p, ...data } : p));
      toast("수정했어요");
    } else {
      state.places = [...state.places, { id: uid(), ...data }];
      toast("일정을 저장했어요");
    }
    store.set("places", state.places);
    $("#place-form-wrap").open = false;
    resetPlaceForm();
  });

  $("#suggest-list").addEventListener("click", e => {
    const b = e.target.closest("[data-i]");
    if (!b) return;
    const s = D.suggestedPlaces[b.dataset.i];
    const day = state.day === "all" ? "" : state.day;
    state.places = [...state.places, { id: uid(), ko: s.ko, zh: s.zh, addr: s.addr, memo: "", day, time: "", amap: "" }];
    savePlaces();
    toast(`${s.ko} 추가${day ? ` (${dayLabel(day)})` : ""}`);
  });

  // 지금/다음 표시를 1분마다 갱신
  setInterval(() => { if (todayInTrip()) renderPlaces(); }, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { renderDday(); renderPlaces(); }
  });

  // ---------- 공유 (일정·문장·지출·쇼핑) ----------
  const SHARE_PREFIX = "SHANGHAI-POCKET:";
  $("#export-btn").addEventListener("click", async () => {
    const payload = SHARE_PREFIX + JSON.stringify({
      v: 4, places: state.places, myPhrases: state.myPhrases, expenses: state.expenses,
      shopping: state.shopping, names: state.names
    });
    try {
      await navigator.clipboard.writeText(payload);
      toast("복사했어요. 카톡으로 친구에게 보내세요");
    } catch {
      $("#import-text").value = payload;
      $("#import-text").select();
      toast("자동 복사가 안 돼요. 칸의 텍스트를 직접 복사하세요");
    }
  });

  const normDay = d => (TRIP_DAYS.includes(d) ? d : "");
  const dayText = d => (d ? `${dayNo(d)}일차 ${dayLabel(d)}` : "날짜 미정");
  const placeKey = p => `${p.zh}|${normDay(p.day)}`;

  // 친구 일정 중, 내 폰에 같은 장소가 다른 날짜로만 있는 것들
  function findDayConflicts(data) {
    const have = new Set(state.places.map(placeKey));
    return (data.places || [])
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p && p.zh && !have.has(placeKey(p)))
      .map(({ p, i }) => ({ i, p, mine: state.places.find(m => m.zh === p.zh) }))
      .filter(c => c.mine);
  }

  let pendingImport = null;

  $("#import-btn").addEventListener("click", () => {
    const raw = $("#import-text").value.trim();
    let data;
    try {
      data = JSON.parse(raw.startsWith(SHARE_PREFIX) ? raw.slice(SHARE_PREFIX.length) : raw);
    } catch {
      return toast("텍스트 형식이 올바르지 않아요");
    }
    const conflicts = findDayConflicts(data);
    if (!conflicts.length) return doImport(data, {});
    pendingImport = { data, conflicts };
    $("#merge-list").innerHTML = conflicts.map((c, k) => `
      <li data-k="${k}">
        <div class="merge-name">${esc(c.mine.ko || c.p.ko || c.p.zh)} <small>${esc(c.p.zh)}</small></div>
        <div class="merge-opts">
          <button class="active" data-pick="mine">내 날짜<small>${dayText(normDay(c.mine.day))}</small></button>
          <button data-pick="friend">친구 날짜<small>${dayText(normDay(c.p.day))}</small></button>
          <button data-pick="both">둘 다<small>두 날짜 모두</small></button>
        </div>
      </li>`).join("");
    $("#merge").hidden = false;
  });

  $("#merge-list").addEventListener("click", e => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    b.parentElement.querySelectorAll("button").forEach(x => x.classList.toggle("active", x === b));
  });
  $("#merge-cancel").addEventListener("click", () => {
    pendingImport = null;
    $("#merge").hidden = true;
  });
  $("#merge-ok").addEventListener("click", () => {
    if (!pendingImport) return;
    const picks = {};
    $("#merge-list").querySelectorAll("li[data-k]").forEach(li => {
      const c = pendingImport.conflicts[li.dataset.k];
      picks[c.i] = { pick: li.querySelector(".active").dataset.pick, mine: c.mine };
    });
    const { data } = pendingImport;
    pendingImport = null;
    $("#merge").hidden = true;
    doImport(data, picks);
  });

  // picks: 친구 일정 번호 → { pick: "mine" | "friend" | "both", mine: 내 일정 }
  function doImport(data, picks) {
    // 날짜 충돌: "친구 날짜"면 내 일정을 그 날로 옮기고(그날 맨 뒤로), 친구 것은 따로 추가하지 않음
    let moved = 0;
    for (const [i, { pick, mine }] of Object.entries(picks)) {
      if (pick !== "friend") continue;
      const p = data.places[i];
      state.places = state.places.filter(x => x !== mine);
      state.places.push({
        ...mine, day: normDay(p.day),
        time: mine.time || (/^\d{2}:\d{2}$/.test(p.time || "") ? p.time : ""),
        memo: mine.memo || String(p.memo || ""), addr: mine.addr || String(p.addr || ""),
        amap: mine.amap || parseAmapLink(p.amap) || ""
      });
      moved++;
    }
    // 일정: 같은 날 같은 장소는 건너뜀. 날짜 충돌은 "둘 다"일 때만 추가
    const have = new Set(state.places.map(placeKey));
    let hasHotel = !!hotelPlace(); // 숙소는 하나만: 내 폰에 없을 때만 친구 숙소 표시를 가져옴
    const newPlaces = (data.places || [])
      .filter((p, i) => p && p.zh && !have.has(placeKey(p)) && (!picks[i] || picks[i].pick === "both"))
      .map(p => {
        const hotel = !!p.hotel && !hasHotel;
        if (hotel) hasHotel = true;
        return {
          id: uid(), ko: String(p.ko || p.zh), zh: String(p.zh), addr: String(p.addr || ""),
          memo: String(p.memo || ""), day: TRIP_DAYS.includes(p.day) ? p.day : "",
          time: /^\d{2}:\d{2}$/.test(p.time || "") ? p.time : "", amap: parseAmapLink(p.amap) || "", hotel
        };
      });
    // 문장
    const havePh = new Set(state.myPhrases.map(p => p.zh));
    const newPhrases = (data.myPhrases || [])
      .filter(p => p && p.zh && !havePh.has(p.zh))
      .map(p => ({ ko: String(p.ko || ""), zh: String(p.zh), py: String(p.py || "") }));
    // 지출: id로 중복 제거. 친구 폰에서 이름이 반대로 돼 있으면(나↔친구) 낸 사람도 바꿈
    const swap = data.names && data.names.a === state.names.b && data.names.b === state.names.a && data.names.a !== data.names.b;
    const haveExp = new Set(state.expenses.map(x => x.id));
    const newExp = (data.expenses || [])
      .filter(x => x && x.id && !haveExp.has(x.id) && Number(x.cny) > 0)
      .map(x => ({
        id: String(x.id), day: TRIP_DAYS.includes(x.day) ? x.day : TRIP_DAYS[0], cny: Number(x.cny),
        item: String(x.item || ""), split: ["half", "self", "other"].includes(x.split) ? x.split : "half",
        payer: swap ? (x.payer === "a" ? "b" : "a") : (x.payer === "b" ? "b" : "a")
      }));

    state.places = [...state.places, ...newPlaces];
    state.myPhrases = [...state.myPhrases, ...newPhrases];
    state.expenses = [...state.expenses, ...newExp];

    // 쇼핑: id로 중복 제거. 연결된 지출이 없으면 연결만 끊음
    const haveShop = new Set(state.shopping.map(s => s.id));
    const expIds = new Set(state.expenses.map(x => x.id));
    const newShop = (data.shopping || [])
      .filter(s => s && s.id && s.what && !haveShop.has(s.id))
      .map(s => ({
        id: String(s.id), what: String(s.what), who: String(s.who || ""), zh: String(s.zh || ""),
        bought: !!s.bought, price: Number(s.price) > 0 ? Number(s.price) : 0,
        expId: expIds.has(s.expId) ? String(s.expId) : ""
      }));
    state.shopping = [...state.shopping, ...newShop];

    store.set("places", state.places);
    store.set("myPhrases", state.myPhrases);
    store.set("expenses", state.expenses);
    store.set("shopping", state.shopping);
    $("#import-text").value = "";
    renderPlaces();
    renderPhrases();
    renderExpenses();
    renderShop();
    toast(`일정 ${newPlaces.length}${moved ? `(날짜 옮김 ${moved})` : ""}, 문장 ${newPhrases.length}, 지출 ${newExp.length}, 쇼핑 ${newShop.length}개를 가져왔어요`);
  }

  // ---------- 메뉴 ----------
  function renderMenu(q = "") {
    q = q.trim().toLowerCase();
    const match = (...xs) => !q || xs.some(x => (x || "").toLowerCase().includes(q));
    const dishes = D.dishes.filter(d => match(d.zh, d.ko, d.desc, d.py));
    $("#dish-list").innerHTML = dishes.length ? dishes.map(d => `
      <li class="card" data-i="${D.dishes.indexOf(d)}">
        <div class="card-main">
          <div class="ko">${esc(d.ko)}</div>
          <div class="zh">${esc(d.zh)}</div>
          <div class="py">${esc(d.py)} · ${esc(d.desc)}</div>
        </div>
      </li>`).join("") : `<li class="empty">검색 결과가 없어요</li>`;
    const kws = D.keywords.filter(k => match(k.zh, k.ko));
    $("#kw-grid").innerHTML = kws.map(k => `<div class="kw"><b>${esc(k.zh)}</b><span>${esc(k.ko)}</span></div>`).join("");
  }
  $("#menu-search").addEventListener("input", e => renderMenu(e.target.value));
  $("#dish-list").addEventListener("click", e => {
    const li = e.target.closest("li[data-i]");
    if (!li) return;
    const d = D.dishes[li.dataset.i];
    openShow({ zh: d.zh, sub: "我要这个", py: d.py, ko: `${d.ko} — 이거 주세요` });
  });

  // ---------- 환율 ----------
  const cny = $("#cny"), krw = $("#krw"), rate = $("#rate");
  rate.value = state.rate;

  function renderQuick() {
    $("#quick-cny").innerHTML = [10, 30, 50, 100, 300, 500].map(v =>
      `<div><b>¥${v}</b>${fmt(v * state.rate)}원</div>`).join("");
  }
  cny.addEventListener("input", () => {
    krw.value = cny.value === "" ? "" : Math.round(cny.value * state.rate);
  });
  krw.addEventListener("input", () => {
    cny.value = krw.value === "" ? "" : (krw.value / state.rate).toFixed(1);
  });
  rate.addEventListener("input", () => {
    const r = parseFloat(rate.value);
    if (!(r > 0)) return;
    state.rate = r;
    store.set("rate", r);
    if (cny.value !== "") krw.value = Math.round(cny.value * r);
    renderQuick();
    renderExpenses();
    renderShop();
  });

  // ---------- 지출 + 정산 ----------
  // split: half = 둘이 반반 / self = 낸 사람 혼자 쓴 것 / other = 상대 것을 대신 냄
  const SPLIT_LABEL = { half: "반반", self: "개인", other: "대신 냄" };
  const otherOf = who => (who === "a" ? "b" : "a");
  const nameOf = who => state.names[who] || (who === "a" ? "나" : "친구");

  // 각자 쓴 몫
  function shareOf(x, who) {
    if (x.split === "half") return x.cny / 2;
    if (x.split === "self") return x.payer === who ? x.cny : 0;
    return x.payer === who ? 0 : x.cny; // other
  }

  function settlement() {
    const paid = { a: 0, b: 0 }, used = { a: 0, b: 0 };
    for (const x of state.expenses) {
      paid[x.payer] += x.cny;
      used.a += shareOf(x, "a");
      used.b += shareOf(x, "b");
    }
    const bal = paid.a - used.a; // +면 a가 더 냄 → b가 a에게 줘야 함
    return { paid, used, total: paid.a + paid.b, bal };
  }

  const expForm = $("#exp-form");

  function fillExpOptions(sel = {}) {
    const today = localISO();
    const defDay = sel.day || (todayInTrip() ? today : TRIP_DAYS[0]);
    expForm.elements.day.innerHTML = TRIP_DAYS.map((d, i) =>
      `<option value="${d}" ${d === defDay ? "selected" : ""}>${i + 1}일차 ${dayLabel(d)}</option>`).join("");
    expForm.elements.payer.innerHTML = ["a", "b"].map(w =>
      `<option value="${w}" ${w === (sel.payer || "a") ? "selected" : ""}>${esc(nameOf(w))}</option>`).join("");
    expForm.elements.split.innerHTML = Object.entries({
      half: "둘이 반반", self: "낸 사람 개인 지출", other: "상대 것을 대신 냄"
    }).map(([v, l]) => `<option value="${v}" ${v === (sel.split || "half") ? "selected" : ""}>${l}</option>`).join("");
  }

  function openExpForm(x = null) {
    state.editingExpId = x?.id || null;
    fillExpOptions(x || {});
    expForm.elements.cny.value = x ? x.cny : (cny.value || "");
    expForm.elements.what.value = x ? x.item : "";
    $("#exp-submit").textContent = x ? "수정 저장" : "추가";
    expForm.hidden = false;
    $("#exp-add-btn").hidden = true;
    updateExpPreview();
    setTimeout(() => {
      expForm.scrollIntoView({ behavior: "smooth", block: "center" });
      if (!expForm.elements.cny.value) expForm.elements.cny.focus();
    }, 50);
  }
  function closeExpForm() {
    state.editingExpId = null;
    expForm.reset();
    expForm.hidden = true;
    $("#exp-add-btn").hidden = false;
  }
  function updateExpPreview() {
    const v = parseFloat(expForm.elements.cny.value);
    $("#exp-krw").textContent = v > 0 ? `≈ ${fmt(v * state.rate)}원` : "";
  }

  $("#exp-add-btn").addEventListener("click", () => openExpForm());
  $("#exp-cancel").addEventListener("click", closeExpForm);
  expForm.elements.cny.addEventListener("input", updateExpPreview);

  expForm.addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(expForm);
    const amount = parseFloat(f.get("cny"));
    if (!(amount > 0)) return toast("금액을 입력해 주세요");
    const data = {
      day: f.get("day"), cny: Math.round(amount * 100) / 100, item: f.get("what").trim() || "지출",
      payer: f.get("payer"), split: f.get("split")
    };
    if (state.editingExpId) {
      state.expenses = state.expenses.map(x => (x.id === state.editingExpId ? { ...x, ...data } : x));
      toast("수정했어요");
    } else {
      state.expenses = [...state.expenses, { id: uid(), ...data }];
      toast(`¥${fmtCny(data.cny)} 추가했어요`);
    }
    store.set("expenses", state.expenses);
    closeExpForm();
    renderExpenses();
  });

  function renderExpenses() {
    const { paid, used, total, bal } = settlement();
    const A = esc(nameOf("a")), B = esc(nameOf("b"));
    let settle;
    if (Math.abs(bal) < 0.05) settle = "정산할 금액이 없어요 👍";
    else {
      const [from, to] = bal > 0 ? [B, A] : [A, B];
      const amt = Math.abs(bal);
      settle = `<b>${from}</b> → <b>${to}</b> <b class="amt">¥${fmtCny(amt)}</b> <span>(${fmt(amt * state.rate)}원)</span>`;
    }
    $("#exp-summary").innerHTML = state.expenses.length ? `
      <div class="sum-total"><small>총 지출</small><b>¥${fmtCny(total)}</b><span>${fmt(total * state.rate)}원</span></div>
      <div class="sum-grid">
        <div><small>${A} 낸 돈</small><b>¥${fmtCny(paid.a)}</b><span>쓴 몫 ¥${fmtCny(used.a)}</span></div>
        <div><small>${B} 낸 돈</small><b>¥${fmtCny(paid.b)}</b><span>쓴 몫 ¥${fmtCny(used.b)}</span></div>
      </div>
      <div class="sum-settle"><small>정산</small>${settle}</div>` : "";
    $("#exp-summary").hidden = !state.expenses.length;

    // 날짜별 목록 (최신 날짜 먼저)
    const days = [...TRIP_DAYS].reverse().filter(d => state.expenses.some(x => x.day === d));
    $("#exp-list").innerHTML = days.length ? days.map(d => {
      const items = state.expenses.filter(x => x.day === d);
      const sum = items.reduce((s, x) => s + x.cny, 0);
      return `
        <div class="exp-day">
          <div class="exp-day-head"><b>${dayNo(d)}일차 · ${dayLabel(d)}</b><span>¥${fmtCny(sum)} · ${fmt(sum * state.rate)}원</span></div>
          ${items.map(x => `
            <div class="exp-row" data-id="${x.id}">
              <div class="exp-main" data-act="edit">
                <div class="exp-item">${esc(x.item)}</div>
                <div class="exp-meta">${esc(nameOf(x.payer))} 냄 · ${SPLIT_LABEL[x.split]}</div>
              </div>
              <div class="exp-amt" data-act="edit"><b>¥${fmtCny(x.cny)}</b><span>${fmt(x.cny * state.rate)}원</span></div>
              <button class="icon-btn" data-act="del" aria-label="삭제">🗑</button>
            </div>`).join("")}
        </div>`;
    }).join("") : `<p class="empty">아직 지출이 없어요.<br>위 계산기에 금액을 넣고 [＋ 지출 추가]를 누르면 바로 기록돼요.</p>`;

    $("#name-a").value = state.names.a;
    $("#name-b").value = state.names.b;
  }

  $("#exp-list").addEventListener("click", e => {
    const row = e.target.closest("[data-id]");
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!row || !act) return;
    const x = state.expenses.find(y => y.id === row.dataset.id);
    if (act === "edit") openExpForm(x);
    if (act === "del" && confirm(`"${x.item}" ¥${fmtCny(x.cny)}을(를) 삭제할까요?`)) {
      state.expenses = state.expenses.filter(y => y.id !== x.id);
      store.set("expenses", state.expenses);
      // 쇼핑 항목과 연결돼 있으면 연결만 끊음 (가격은 남김)
      state.shopping = state.shopping.map(s => (s.expId === x.id ? { ...s, expId: "", price: x.cny } : s));
      store.set("shopping", state.shopping);
      renderShop();
      if (state.editingExpId === x.id) closeExpForm();
      renderExpenses();
    }
  });

  ["a", "b"].forEach(w => {
    $("#name-" + w).addEventListener("change", e => {
      state.names[w] = e.target.value.trim() || (w === "a" ? "나" : "친구");
      store.set("names", state.names);
      renderExpenses();
      if (!expForm.hidden) fillExpOptions({
        day: expForm.elements.day.value, payer: expForm.elements.payer.value, split: expForm.elements.split.value
      });
    });
  });

  // ---------- 쇼핑·선물 리스트 ----------
  const shopForm = $("#shop-form");
  const expOf = s => s.expId && state.expenses.find(x => x.id === s.expId);
  // 연결된 지출이 있으면 그 금액(지출에서 수정했을 수 있음), 없으면 적어 둔 가격
  const priceOf = s => (expOf(s) ? expOf(s).cny : s.price || 0);

  function saveShop() {
    store.set("shopping", state.shopping);
    renderShop();
  }

  function shopRow(s) {
    const price = priceOf(s);
    return `
      <div class="shop-row ${s.bought ? "bought" : ""}" data-id="${s.id}">
        <button class="shop-check" data-act="toggle" aria-label="${s.bought ? "안 샀어요로 바꾸기" : "샀어요"}">${s.bought ? "✓" : ""}</button>
        <div class="shop-main" data-act="show">
          <div class="shop-what">${s.who ? `<span class="tag">${esc(s.who)}</span>` : ""}${esc(s.what)}</div>
          ${s.zh ? `<div class="shop-zh">${esc(s.zh)}</div>` : ""}
        </div>
        ${price ? `<div class="shop-price"><b>¥${fmtCny(price)}</b><span>${expOf(s) ? "지출 기록됨" : fmt(price * state.rate) + "원"}</span></div>` : ""}
        <button class="icon-btn" data-act="del" aria-label="삭제">🗑</button>
      </div>`;
  }

  function renderShop() {
    const todo = state.shopping.filter(s => !s.bought);
    const done = state.shopping.filter(s => s.bought);
    const spent = done.reduce((sum, s) => sum + priceOf(s), 0);
    $("#shop-summary").textContent = state.shopping.length
      ? `살 것 ${todo.length} · 산 것 ${done.length}${spent ? ` · ¥${fmtCny(spent)} (${fmt(spent * state.rate)}원)` : ""}`
      : "";
    $("#shop-list").innerHTML = state.shopping.length ? `
      ${todo.length ? `<div class="shop-group"><h3>살 것</h3>${todo.map(shopRow).join("")}</div>` : ""}
      ${done.length ? `<div class="shop-group"><h3>산 것</h3>${done.map(shopRow).join("")}</div>` : ""}`
      : `<p class="empty">사고 싶은 것, 부탁받은 선물을 적어 두세요.<br>사고 나서 ○를 누르면 가격을 지출에 바로 기록할 수 있어요.</p>`;
  }

  shopForm.addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(shopForm);
    const what = f.get("what").trim();
    if (!what) return;
    state.shopping = [...state.shopping, {
      id: uid(), what, who: f.get("who").trim(), zh: f.get("zh").trim(), bought: false, price: 0, expId: ""
    }];
    // 누구 거인지는 이어서 같은 사람 걸 적는 경우가 많아서 남겨 둠
    const who = shopForm.elements.who.value;
    shopForm.reset();
    shopForm.elements.who.value = who;
    shopForm.elements.what.focus();
    saveShop();
  });

  $("#shop-list").addEventListener("click", e => {
    const row = e.target.closest("[data-id]");
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!row || !act) return;
    const s = state.shopping.find(x => x.id === row.dataset.id);

    if (act === "toggle" && !s.bought) {
      const input = prompt(`"${s.what}" 얼마에 샀어요? (위안)\n적으면 지출(${nameOf("a")} 개인 지출)에 기록돼요. 비워 두면 체크만 해요.`, s.price || "");
      if (input === null) return;
      const price = parseFloat(input);
      s.bought = true;
      if (price > 0) {
        const exp = {
          id: uid(), day: todayInTrip() ? localISO() : TRIP_DAYS[0], cny: Math.round(price * 100) / 100,
          item: `🛍 ${s.what}${s.who ? ` (${s.who})` : ""}`, payer: "a", split: "self"
        };
        state.expenses = [...state.expenses, exp];
        store.set("expenses", state.expenses);
        s.price = exp.cny;
        s.expId = exp.id;
        renderExpenses();
        toast(`¥${fmtCny(exp.cny)} 지출에 기록했어요`);
      }
      saveShop();
    } else if (act === "toggle") {
      s.bought = false;
      if (expOf(s) && confirm("지출 기록도 같이 지울까요?")) {
        state.expenses = state.expenses.filter(x => x.id !== s.expId);
        store.set("expenses", state.expenses);
        s.expId = "";
        renderExpenses();
      }
      saveShop();
    }
    if (act === "show") {
      if (s.zh) openShow({ zh: s.zh, sub: "有这个吗？", ko: `이거 있어요? · ${s.what}` });
      else toast("중국어 이름을 적어 두면 매장에서 크게 보여줄 수 있어요");
    }
    if (act === "del" && confirm(`"${s.what}"을(를) 리스트에서 지울까요?${expOf(s) ? "\n(지출 기록은 그대로 남아요)" : ""}`)) {
      state.shopping = state.shopping.filter(x => x.id !== s.id);
      saveShop();
    }
  });

  // ---------- 리스트: 할 일 / 쇼핑 ----------
  function renderListTab() {
    $("#list-chips").querySelectorAll("[data-list]").forEach(b =>
      b.classList.toggle("active", b.dataset.list === state.listTab));
    $("#list-todo").hidden = state.listTab !== "todo";
    $("#list-shop").hidden = state.listTab !== "shop";
  }
  $("#list-chips").addEventListener("click", e => {
    const b = e.target.closest("[data-list]");
    if (!b) return;
    state.listTab = b.dataset.list;
    store.set("listTab", state.listTab);
    renderListTab();
  });

  function saveTodos() {
    store.set("todos", state.todos);
    renderTodos();
  }

  const todoRow = t => `
    <div class="shop-row ${t.done ? "bought" : ""}" data-id="${t.id}">
      <button class="shop-check" data-act="toggle" aria-label="${t.done ? "안 했어요로 바꾸기" : "했어요"}">${t.done ? "✓" : ""}</button>
      <div class="shop-main" data-act="toggle"><div class="shop-what">${esc(t.text)}</div></div>
      <button class="icon-btn" data-act="del" aria-label="삭제">🗑</button>
    </div>`;

  function renderTodos() {
    const todo = state.todos.filter(t => !t.done);
    const done = state.todos.filter(t => t.done);
    $("#todo-summary").textContent = state.todos.length
      ? `남은 것 ${todo.length} · 끝난 것 ${done.length}${!todo.length ? " 🎉" : ""}`
      : "";
    $("#todo-list").innerHTML = state.todos.length ? `
      ${todo.length ? `<div class="shop-group"><h3>할 것</h3>${todo.map(todoRow).join("")}</div>` : ""}
      ${done.length ? `<div class="shop-group"><h3>끝난 것</h3>${done.map(todoRow).join("")}</div>` : ""}`
      : `<p class="empty">할 일이나 챙길 것을 적어 두세요.<br>예: 여권, 보조배터리, 디즈니 앱 깔기</p>`;
  }

  $("#todo-form").addEventListener("submit", e => {
    e.preventDefault();
    const input = e.target.elements.text;
    const text = input.value.trim();
    if (!text) return;
    if (state.todos.some(t => t.text === text)) return toast("이미 있는 항목이에요");
    state.todos = [...state.todos, { id: uid(), text, done: false }];
    input.value = "";
    input.focus();
    saveTodos();
  });

  $("#todo-list").addEventListener("click", e => {
    const row = e.target.closest("[data-id]");
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!row || !act) return;
    const t = state.todos.find(x => x.id === row.dataset.id);
    if (act === "toggle") {
      t.done = !t.done;
      saveTodos();
    }
    if (act === "del" && confirm(`"${t.text}"을(를) 지울까요?`)) {
      state.todos = state.todos.filter(x => x.id !== t.id);
      saveTodos();
    }
  });

  // 할 일 공유 (할 일만 따로 주고받기)
  const TODO_PREFIX = "SHANGHAI-TODO:";
  $("#todo-export-btn").addEventListener("click", async () => {
    if (!state.todos.length) return toast("보낼 할 일이 없어요");
    const payload = TODO_PREFIX + JSON.stringify({ v: 1, todos: state.todos.map(t => ({ text: t.text, done: t.done })) });
    try {
      await navigator.clipboard.writeText(payload);
      toast("할 일을 복사했어요. 카톡으로 친구에게 보내세요");
    } catch {
      $("#todo-import-text").value = payload;
      $("#todo-import-text").select();
      toast("자동 복사가 안 돼요. 칸의 텍스트를 직접 복사하세요");
    }
  });

  $("#todo-import-btn").addEventListener("click", () => {
    const raw = $("#todo-import-text").value.trim();
    let data;
    try {
      const body = raw.startsWith(TODO_PREFIX) ? raw.slice(TODO_PREFIX.length)
        : raw.startsWith(SHARE_PREFIX) ? raw.slice(SHARE_PREFIX.length) : raw;
      data = JSON.parse(body);
    } catch {
      return toast("텍스트 형식이 올바르지 않아요");
    }
    if (!Array.isArray(data.todos)) return toast("할 일이 들어 있지 않은 텍스트예요");
    // 같은 내용은 건너뜀. 친구가 끝낸 건 끝낸 상태로 가져옴
    const have = new Set(state.todos.map(t => t.text));
    const added = [];
    for (const t of data.todos) {
      const text = String(t?.text || "").trim();
      if (!text || have.has(text)) continue;
      have.add(text);
      added.push({ id: uid(), text, done: !!t.done });
    }
    state.todos = [...state.todos, ...added];
    $("#todo-import-text").value = "";
    saveTodos();
    toast(added.length ? `할 일 ${added.length}개를 가져왔어요` : "새로 가져올 할 일이 없어요");
  });

  // ---------- 시작 ----------
  state.day = todayInTrip() ? localISO() : "all";

  renderDday();
  renderPhrases();
  renderPlaces();
  renderMenu();
  renderQuick();
  renderExpenses();
  renderShop();
  renderTodos();
  renderListTab();

  if ("serviceWorker" in navigator) {
    // 새 버전이 배포되면 바로 받아서 화면을 새로 고침
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(reg => {
        // 앱으로 다시 돌아올 때마다 새 버전 확인
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") reg.update().catch(() => {});
        });
      }).catch(() => {});
    });
  }
})();
