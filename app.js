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
    checks: store.get("checks", {}),
    rate: store.get("rate", 200),
    phraseCat: "기본",
    day: null
  };

  const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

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
  function dayLabel(iso) {
    const d = new Date(iso + "T00:00:00");
    return `${d.getMonth() + 1}/${d.getDate()}(${WEEK[d.getDay()]})`;
  }

  // ---------- 탭 ----------
  document.querySelectorAll(".bottom button").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".bottom button").forEach(b => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.id === "tab-" + btn.dataset.tab));
      window.scrollTo(0, 0);
    });
  });

  // ---------- D-day ----------
  function renderDday() {
    const today = localISO();
    const idx = TRIP_DAYS.indexOf(today);
    const el = $("#dday");
    if (idx >= 0) {
      el.textContent = `여행 ${idx + 1}일차 · ${dayLabel(today)}`;
    } else if (today < TRIP_DAYS[0]) {
      const diff = Math.round((new Date(TRIP_DAYS[0] + "T00:00:00") - new Date(today + "T00:00:00")) / 86400000);
      el.textContent = `D-${diff}`;
    } else {
      el.textContent = "여행 끝 👋";
    }
  }

  // ---------- 지도 ----------
  // 고덕 공식 URI API. callnative=1: 앱이 깔려 있으면 앱으로 열기 시도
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

  function setShowAmap(place) {
    const amap = $("#show-map-amap"), setBtn = $("#show-set-amap");
    amap.href = placeAmapUrl(place);
    amap.textContent = place.amap ? "🗺 고덕지도에서 열기 🔗" : "🗺 고덕지도에서 열기";
    setBtn.textContent = place.amap ? "🔗 고덕 링크 바꾸기 / 지우기" : "🔗 고덕 링크 붙이기";
  }

  // place가 있으면 지도 버튼들을 보여줌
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
    ["#show-map-amap", "#show-map-apple", "#show-copy", "#show-set-amap"].forEach(s => ($(s).hidden = !place));
    show.hidden = false;
    history.pushState({ show: true }, "");
  }
  $("#show-copy").addEventListener("click", () => copyText(copyValue));
  $("#show-map-amap").addEventListener("click", e => {
    const p = state.places.find(x => x.id === showPlaceId);
    if (!p) return;
    e.preventDefault();
    openAmap(p);
  });

  $("#show-set-amap").addEventListener("click", () => {
    const p = state.places.find(x => x.id === showPlaceId);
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

  // ---------- 장소 ----------
  const DAY_OPTIONS = [
    { v: "all", label: "전체" },
    ...TRIP_DAYS.map((d, i) => ({ v: d, label: `${i + 1}일차 ${dayLabel(d)}` })),
    { v: "", label: "날짜 미정" }
  ];

  function renderPlaces() {
    $("#day-chips").innerHTML = DAY_OPTIONS.map(o =>
      `<button class="chip ${o.v === state.day ? "active" : ""}" data-day="${o.v}">${o.label}</button>`
    ).join("");

    $("#place-day").innerHTML = DAY_OPTIONS.filter(o => o.v !== "all").map(o =>
      `<option value="${o.v}" ${o.v === (state.day === "all" ? "" : state.day) ? "selected" : ""}>${o.label}</option>`
    ).join("");

    const list = state.day === "all" ? state.places : state.places.filter(p => (p.day || "") === state.day);
    $("#place-list").innerHTML = list.length ? list.map(p => `
      <li class="card" data-id="${p.id}">
        <div class="card-main" data-act="show">
          <div class="ko">${state.day === "all" && p.day ? `<span class="tag">${dayLabel(p.day)}</span>` : ""}${esc(p.ko)}</div>
          <div class="zh">${esc(p.zh)}</div>
          ${p.addr ? `<div class="py">${esc(p.addr)}</div>` : ""}
          ${p.memo ? `<div class="memo">📝 ${esc(p.memo)}</div>` : ""}
        </div>
        <a class="amap-btn" data-act="amap" href="${esc(placeAmapUrl(p))}" target="_blank" rel="noopener"><span>🗺</span>고덕${p.amap ? "🔗" : ""}</a>
        <button class="icon-btn" data-act="del" aria-label="삭제">🗑</button>
      </li>`).join("")
      : `<li class="empty">아직 장소가 없어요.<br>숙소부터 중국어 이름으로 저장해 두세요.</li>`;

    $("#suggest-list").innerHTML = D.suggestedPlaces.map((s, i) => `
      <li><span>${esc(s.ko)} · ${esc(s.zh)}</span><button data-i="${i}">추가</button></li>`).join("");
  }

  function addPlace(p) {
    state.places = [...state.places, { id: uid(), ...p }];
    store.set("places", state.places);
    renderPlaces();
  }

  $("#day-chips").addEventListener("click", e => {
    const b = e.target.closest("[data-day]");
    if (!b) return;
    state.day = b.dataset.day;
    renderPlaces();
  });

  $("#place-list").addEventListener("click", e => {
    const li = e.target.closest("li[data-id]");
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!li || !act) return;
    const p = state.places.find(x => x.id === li.dataset.id);
    if (act === "amap") {
      e.preventDefault();
      openAmap(p);
    }
    if (act === "show") {
      openShow({ zh: p.zh, sub: p.addr, py: "请带我去这里", ko: `여기로 가 주세요 · ${p.ko}`, place: p });
    }
    if (act === "del" && confirm(`"${p.ko}"을(를) 삭제할까요?`)) {
      state.places = state.places.filter(x => x.id !== p.id);
      store.set("places", state.places);
      renderPlaces();
    }
  });

  $("#place-form").addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const amap = parseAmapLink(f.get("amap"));
    if (amap === null) return toast("고덕 링크(amap.com)를 찾지 못했어요. 칸을 비우거나 다시 붙여넣으세요");
    addPlace({
      ko: f.get("ko").trim(), zh: f.get("zh").trim(), addr: f.get("addr").trim(),
      amap, memo: f.get("memo").trim(), day: f.get("day")
    });
    e.target.reset();
    toast("장소를 저장했어요");
  });

  $("#suggest-list").addEventListener("click", e => {
    const b = e.target.closest("[data-i]");
    if (!b) return;
    const s = D.suggestedPlaces[b.dataset.i];
    const day = state.day === "all" ? "" : state.day;
    addPlace({ ko: s.ko, zh: s.zh, addr: s.addr, memo: "", day });
    toast(`${s.ko} 추가${day ? ` (${dayLabel(day)})` : ""}`);
  });

  // 공유
  const SHARE_PREFIX = "SHANGHAI-POCKET:";
  $("#export-btn").addEventListener("click", async () => {
    const payload = SHARE_PREFIX + JSON.stringify({ v: 1, places: state.places, myPhrases: state.myPhrases });
    try {
      await navigator.clipboard.writeText(payload);
      toast("복사했어요. 카톡으로 친구에게 보내세요");
    } catch {
      $("#import-text").value = payload;
      $("#import-text").select();
      toast("자동 복사가 안 돼요. 칸의 텍스트를 직접 복사하세요");
    }
  });

  $("#import-btn").addEventListener("click", () => {
    const raw = $("#import-text").value.trim();
    try {
      const data = JSON.parse(raw.startsWith(SHARE_PREFIX) ? raw.slice(SHARE_PREFIX.length) : raw);
      const key = p => `${p.zh}|${p.day || ""}`;
      const have = new Set(state.places.map(key));
      const newPlaces = (data.places || []).filter(p => p.zh && !have.has(key(p))).map(p => ({ ...p, amap: parseAmapLink(p.amap) || "", id: uid() }));
      const havePh = new Set(state.myPhrases.map(p => p.zh));
      const newPhrases = (data.myPhrases || []).filter(p => p.zh && !havePh.has(p.zh));
      state.places = [...state.places, ...newPlaces];
      state.myPhrases = [...state.myPhrases, ...newPhrases];
      store.set("places", state.places);
      store.set("myPhrases", state.myPhrases);
      $("#import-text").value = "";
      renderPlaces();
      renderPhrases();
      toast(`장소 ${newPlaces.length}개, 문장 ${newPhrases.length}개를 가져왔어요`);
    } catch {
      toast("텍스트 형식이 올바르지 않아요");
    }
  });

  // ---------- 메뉴 ----------
  function renderMenu(q = "") {
    q = q.trim().toLowerCase();
    const match = (...xs) => !q || xs.some(x => (x || "").toLowerCase().includes(q));
    const dishes = D.dishes.filter(d => match(d.zh, d.ko, d.desc, d.py));
    $("#dish-list").innerHTML = dishes.length ? dishes.map((d, i) => `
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
  const fmt = n => Math.round(n).toLocaleString("ko-KR");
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
  });

  // ---------- 체크리스트 ----------
  function renderChecks() {
    const cats = [...new Set(D.checklist.map(c => c.cat))];
    $("#check-list").innerHTML = cats.map(cat => `
      <div class="check-group">
        <h3>${esc(cat)}</h3>
        ${D.checklist.filter(c => c.cat === cat).map(c => `
          <label><input type="checkbox" data-key="${esc(c.text)}" ${state.checks[c.text] ? "checked" : ""}><span>${esc(c.text)}</span></label>
        `).join("")}
      </div>`).join("");
    const done = D.checklist.filter(c => state.checks[c.text]).length;
    $("#check-progress").textContent = `준비 ${done} / ${D.checklist.length}` + (done === D.checklist.length ? " 🎉 준비 끝!" : "");
  }
  $("#check-list").addEventListener("change", e => {
    const key = e.target.dataset.key;
    if (!key) return;
    state.checks[key] = e.target.checked;
    store.set("checks", state.checks);
    renderChecks();
  });

  // ---------- 시작 ----------
  const today = localISO();
  state.day = TRIP_DAYS.includes(today) ? today : "all";

  renderDday();
  renderPhrases();
  renderPlaces();
  renderMenu();
  renderQuick();
  renderChecks();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
