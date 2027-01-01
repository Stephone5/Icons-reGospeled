(function () {
  const DATA = "/concordance-data";
  const CACHE = "v7-20261228a";
  const BUILD = "v7-20261231h";
  const OCC_INLINE = 2;
  const OCC_CHUNK = 48;
  const STOP = {
    the: 1, a: 1, an: 1, of: 1, to: 1, and: 1, in: 1, for: 1, with: 1, on: 1,
    at: 1, by: 1, from: 1, he: 1, she: 1, it: 1, his: 1, her: 1, him: 1, them: 1,
    they: 1, i: 1, you: 1, we: 1, is: 1, was: 1, be: 1, my: 1, me: 1, or: 1,
  };
  const SYN = {
    yahweh: "lord", yhwh: "lord", jehovah: "lord", lack: "want", heaven: "heavens",
    created: "created", create: "created",
  };
  const LETTER_NAME = { Aleph: "Alef" };
  const TRANSLATION_ORDER = ["bsb", "web", "kjv", "asv", "ylt"];
  const TRANSLATION_META = {
    bsb: { label: "BSB", name: "Berean Standard Bible" },
    web: { label: "WEB", name: "World English Bible" },
    kjv: { label: "KJV", name: "King James Version" },
    asv: { label: "ASV", name: "American Standard Version" },
    ylt: { label: "YLT", name: "Young's Literal Translation" },
  };
  const LETTERS_TIP = "Ancient Hebrew letters began as simple pictures. 'Drawn as' is what the letter looked like; 'Meaning' is the idea behind it.";
  const FEATURED = {
    H7225: {
      headline: "The beginning, the firstfruit",
      note: "Built from the root rosh (head or first), bereshit marks the starting point of creation and the first place of honor.",
    },
  };
  const SECTIONS = {
    OT: [
      { id: "law", title: "Law", range: "Genesis to Deuteronomy", books: ["Gen", "Exo", "Lev", "Num", "Deu"] },
      { id: "history", title: "History", range: "Joshua to Esther", books: ["Jos", "Jdg", "Rut", "1Sa", "2Sa", "1Ki", "2Ki", "1Ch", "2Ch", "Ezr", "Neh", "Est"] },
      { id: "poetry", title: "Poetry & Wisdom", range: "Job to Song of Songs", books: ["Job", "Psa", "Pro", "Ecc", "Sng"] },
      { id: "prophets", title: "Prophets", range: "Isaiah to Malachi", books: ["Isa", "Jer", "Lam", "Ezk", "Dan", "Hos", "Jol", "Amo", "Oba", "Jon", "Mic", "Nam", "Hab", "Zep", "Hag", "Zec", "Mal"] },
    ],
    NT: [
      { id: "gospels", title: "Gospels", range: "Matthew to John", books: ["Mat", "Mrk", "Luk", "Jhn"] },
      { id: "nt-history", title: "History", range: "Acts", books: ["Act"] },
      { id: "letters", title: "Epistles/Letters", range: "Romans to Jude", books: ["Rom", "1Co", "2Co", "Gal", "Eph", "Php", "Col", "1Th", "2Th", "1Ti", "2Ti", "Tit", "Phm", "Heb", "Jas", "1Pe", "2Pe", "1Jn", "2Jn", "3Jn", "Jud"] },
      { id: "prophecy", title: "Prophecy", range: "Revelation", books: ["Rev"] },
    ],
  };
  const BOOK_ABBR = {
    Gen: "Gen", Exo: "Exod", Lev: "Lev", Num: "Num", Deu: "Deut",
    Jos: "Josh", Jdg: "Judg", Rut: "Ruth", "1Sa": "1 Sam", "2Sa": "2 Sam",
    "1Ki": "1 Kgs", "2Ki": "2 Kgs", "1Ch": "1 Chr", "2Ch": "2 Chr",
    Ezr: "Ezra", Neh: "Neh", Est: "Esth", Job: "Job", Psa: "Ps",
    Pro: "Prov", Ecc: "Eccl", Sng: "Song", Isa: "Isa", Jer: "Jer",
    Lam: "Lam", Ezk: "Ezek", Dan: "Dan", Hos: "Hos", Jol: "Joel",
    Amo: "Amos", Oba: "Obad", Jon: "Jonah", Mic: "Mic", Nam: "Nah",
    Hab: "Hab", Zep: "Zeph", Hag: "Hag", Zec: "Zech", Mal: "Mal",
    Mat: "Matt", Mrk: "Mark", Luk: "Luke", Jhn: "John", Act: "Acts",
    Rom: "Rom", "1Co": "1 Cor", "2Co": "2 Cor", Gal: "Gal", Eph: "Eph",
    Php: "Phil", Col: "Col", "1Th": "1 Thess", "2Th": "2 Thess",
    "1Ti": "1 Tim", "2Ti": "2 Tim", Tit: "Titus", Phm: "Phlm",
    Heb: "Heb", Jas: "Jas", "1Pe": "1 Pet", "2Pe": "2 Pet",
    "1Jn": "1 John", "2Jn": "2 John", "3Jn": "3 John", Jud: "Jude",
    Rev: "Rev",
  };
  const THEME_WORD = {
    1: "Unity", 2: "Witness", 3: "Divine fullness", 4: "Earth", 5: "Grace",
    6: "Humanity", 7: "Completeness", 8: "New beginning", 10: "Order",
    12: "God's people", 40: "Testing", 70: "Nations",
  };

  const state = {
    books: [],
    refs: [],
    lexicon: {},
    letters: [],
    letterMap: {},
    numbers: { items: {} },
    orig: { forms: {}, lemmas: {} },
    english: {},
    explainers: {},
    themes: {},
    cache: {},
    booksReady: false,
    searchReady: false,
    chapters: {},
    verseNums: {},
    testament: "OT",
    openSection: "",
    view: "home",
    fromRef: "",
    wordIndex: -1,
    sheetOpen: false,
    trail: [],
    versePack: null,
    chapterKey: "",
    chapterPacks: {},
    shardVerses: null,
    readingAnchor: null,
    sheetDetent: "half",
    sheetPushed: false,
    washTimer: 0,
    pickerOpen: false,
    pickerStep: "sections",
    pickerTestament: "OT",
    pickerSection: "",
    pickerBook: "",
    lastScrollY: 0,
    headerAway: false,
    ignoreScrollHide: 0,
    xlitIndex: {},
    xlitKeys: [],
    englishKeys: [],
    applyingHash: false,
    pendingSearch: "",
    navSeq: 0,
    scholarOpen: false,
    translation: "bsb",
    lettersOpen: false,
    lettersTipOpen: false,
    occModalOpen: false,
    occModalScroll: 0,
    occModalStrong: "",
    occModalAllRefs: [],
    occModalRefs: [],
    occModalBook: "",
    occModalShown: 0,
    occModalBusy: false,
    occModalSeq: 0,
    lastViewportW: 0,
    audioMenuOpen: false,
    audioTimes: [],
    audioVerses: [],
    audioVerseIndex: 0,
    audioBook: "",
    audioChapter: 0,
    audioReader: "hays",
    audioHasTimings: false,
    audioHasFile: false,
    audioNote: "",
    audioSeq: 0,
    audioWantPlay: false,
    audioLoading: false,
    lastManualScroll: 0,
    audioProgrammaticUntil: 0,
    audioSuppressClick: false,
    audioCache: {},
  };

  const $ = (id) => document.getElementById(id);

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function fold(text) {
    return String(text || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ς/g, "σ")
      .toLowerCase();
  }

  function cleanEnglish(text) {
    let s = String(text || "");
    s = s.replace(/\\\+?w\s+([^|\\]+)\|[^\\]*\\\+?w*/g, "$1");
    s = s.replace(/\\[a-z+]+\*?/gi, " ");
    s = s.replace(/\u2014|\u2013/g, ", ");
    s = s.replace(/\s+/g, " ").trim();
    return s;
  }

  function cleanScholar(text) {
    let s = String(text || "");
    s = s.replace(/<br\s*\/?>/gi, " ");
    s = s.replace(/<\/?(?:b|i|em|strong|ref|re|a|span)(?:\s[^>]*)?>/gi, " ");
    s = s.replace(/<[^>]+>/g, " ");
    s = s.replace(/\u2014|\u2013/g, ", ");
    s = s.replace(/\s+/g, " ").trim();
    return s;
  }

  function searchKey(text) {
    return fold(text).replace(/[^0-9a-z\u0370-\u03ff\u0590-\u05ff]/g, "");
  }

  function formatCount(n) {
    return String(Math.max(0, Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function pageScrollY() {
    return window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
  }

  function holdHeader() {
    state.ignoreScrollHide = Date.now() + 500;
  }

  function restorePageScroll(y) {
    const top = Math.max(0, Number(y) || 0);
    if (Math.abs(pageScrollY() - top) > 0.5) {
      holdHeader();
      window.scrollTo(0, top);
    }
  }

  function keepScrollAfterPaint(y) {
    restorePageScroll(y);
    requestAnimationFrame(() => {
      restorePageScroll(y);
      requestAnimationFrame(() => restorePageScroll(y));
    });
  }

  function withPreservedScroll(fn) {
    const y = pageScrollY();
    const done = () => keepScrollAfterPaint(y);
    try {
      const ret = fn();
      if (ret && typeof ret.then === "function") return ret.finally(done);
      done();
      return ret;
    } catch (err) {
      done();
      throw err;
    }
  }

  function setStatus(msg, busy) {
    const el = $("cc-status");
    if (!el) return;
    const text = String(msg || "").trim();
    el.textContent = text;
    el.hidden = !text;
    el.classList.toggle("is-busy", !!busy && !!text);
  }

  let historyWrite = "push";

  function withHistoryWrite(mode, fn) {
    const prev = historyWrite;
    historyWrite = mode;
    const done = () => { historyWrite = prev; };
    try {
      const ret = fn();
      if (ret && typeof ret.then === "function") return ret.finally(done);
      done();
      return ret;
    } catch (err) {
      done();
      throw err;
    }
  }

  function routeKey(route) {
    if (!route || !route.view || route.view === "home") return "home";
    if (route.view === "book") return "book:" + route.book;
    if (route.view === "chapter") return "chapter:" + route.book + "." + route.chapter;
    if (route.view === "verse") return "verse:" + route.ref;
    if (route.view === "letters") return "letters";
    if (route.view === "numbers") return "numbers";
    if (route.view === "number") return "number:" + route.num;
    if (route.view === "search") return "search:" + route.q;
    return String(route.view);
  }

  function routeToHash(route) {
    if (!route || !route.view || route.view === "home") return "";
    if (route.view === "book") return "book=" + encodeURIComponent(route.book);
    if (route.view === "chapter") return "ch=" + encodeURIComponent(route.book + "." + route.chapter);
    if (route.view === "verse") {
      let out = "v=" + encodeURIComponent(route.ref);
      if (route.s !== 0 && typeof route.i === "number" && route.i >= 0) out += "&i=" + route.i;
      else if (route.strong) out += "&w=" + encodeURIComponent(route.strong);
      if (route.t && route.t !== "bsb") out += "&t=" + encodeURIComponent(route.t);
      if (route.trail && route.trail.length) out += "&b=" + encodeTrail(route.trail);
      return out;
    }
    if (route.view === "letters") return "letters";
    if (route.view === "numbers") return "numbers";
    if (route.view === "number") return "num=" + encodeURIComponent(route.num);
    if (route.view === "search") return "q=" + encodeURIComponent(route.q);
    return "";
  }

  function hashToRoute(hash) {
    hash = String(hash || "").replace(/^#/, "");
    if (!hash) return { view: "home" };
    if (hash.indexOf("v=") === 0) {
      const parts = hash.slice(2).split("&");
      const opts = {};
      parts.slice(1).forEach((part) => {
        const eq = part.indexOf("=");
        if (eq > 0) opts[part.slice(0, eq)] = part.slice(eq + 1);
      });
      const idx = /^\d+$/.test(opts.i || "") ? Number(opts.i) : undefined;
      return {
        view: "verse",
        ref: decodeURIComponent(parts[0]),
        strong: opts.w ? decodeURIComponent(opts.w) : "",
        i: idx,
        t: opts.t ? decodeURIComponent(opts.t) : "",
        s: opts.s === "0" ? 0 : (opts.w || opts.i ? 1 : 0),
        trail: parseTrail(opts.b || ""),
      };
    }
    if (hash.indexOf("q=") === 0) return { view: "search", q: decodeURIComponent(hash.slice(2)) };
    if (hash.indexOf("book=") === 0) return { view: "book", book: decodeURIComponent(hash.slice(5)) };
    if (hash.indexOf("ch=") === 0) {
      const parts = decodeURIComponent(hash.slice(3)).split(".");
      return { view: "chapter", book: parts[0], chapter: Number(parts[1]) };
    }
    if (hash === "letters") return { view: "letters" };
    if (hash === "numbers") return { view: "numbers" };
    if (hash.indexOf("num=") === 0) return { view: "number", num: decodeURIComponent(hash.slice(4)) };
    return { view: "home" };
  }

  function currentHash() {
    return decodeURIComponent((location.hash || "").replace(/^#/, ""));
  }

  function pageUrl(hash) {
    return location.pathname + location.search + (hash ? "#" + hash : "");
  }

  function commitRoute(route) {
    if (historyWrite === "none") return;
    const hash = routeToHash(route);
    const url = pageUrl(hash);
    const cur = history.state && history.state.cc ? history.state : null;
    const depthNow = cur ? (cur.depth || 0) : 0;
    const same = cur && routeKey(cur.route) === routeKey(route);
    state.applyingHash = true;
    if (historyWrite === "replace" || same) {
      history.replaceState({ cc: 1, depth: depthNow, route: route }, "", url);
    } else {
      history.pushState({ cc: 1, depth: depthNow + 1, route: route }, "", url);
    }
    setTimeout(() => { state.applyingHash = false; }, 0);
  }

  function verseRoute(preferStrong) {
    return {
      view: "verse",
      ref: state.fromRef,
      strong: preferStrong || "",
      i: state.wordIndex,
      t: state.translation,
      s: state.sheetOpen ? 1 : 0,
      trail: copyTrail(state.trail),
    };
  }

  function copyTrail(trail) {
    return (trail || []).map((crumb) => {
      const item = {
        ref: crumb.ref,
        i: typeof crumb.i === "number" && crumb.i >= 0 ? crumb.i : 0,
        t: crumb.t || "",
        strong: crumb.strong || "",
      };
      if (typeof crumb.depth === "number") item.depth = crumb.depth;
      return item;
    });
  }

  function encodeTrail(trail) {
    return copyTrail(trail).map((crumb) =>
      [crumb.ref, String(crumb.i), crumb.t || "bsb", crumb.strong || ""].join("~")
    ).join(",");
  }

  function parseTrail(raw) {
    if (!raw) return [];
    let text = String(raw);
    try { text = decodeURIComponent(text); } catch (err) {}
    const out = [];
    text.split(",").forEach((part) => {
      const bits = String(part || "").split("~");
      const ref = bits[0] || "";
      if (!/^[0-9A-Za-z]+\.\d+\.\d+$/.test(ref)) return;
      out.push({
        ref: ref,
        i: /^\d+$/.test(bits[1] || "") ? Number(bits[1]) : 0,
        t: bits[2] || "",
        strong: bits[3] || "",
      });
    });
    return out.slice(0, 8);
  }

  function syncVerseRoute() {
    if (state.view !== "verse" || !state.fromRef || !state.versePack) return;
    const cur = history.state && history.state.cc ? history.state : null;
    const route = verseRoute();
    state.applyingHash = true;
    history.replaceState({ cc: 1, depth: cur ? (cur.depth || 0) : 0, route: route }, "", pageUrl(routeToHash(route)));
    setTimeout(() => { state.applyingHash = false; }, 0);
  }

  function hapticTick() {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(10);
      }
    } catch (err) {}
  }

  const inflight = {};

  function bookKey(book) {
    return "cc-book:" + BUILD + ":" + book;
  }

  function snapKey(hash) {
    return "cc-snap:" + BUILD + ":" + (hash || "");
  }

  function readBookCache(book) {
    try {
      const raw = sessionStorage.getItem(bookKey(book));
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.verses) return null;
      return data;
    } catch (err) {
      return null;
    }
  }

  function rememberVerse(book, ref, verse) {
    if (!book || !ref || !verse) return;
    try {
      const key = bookKey(book);
      const prev = sessionStorage.getItem(key);
      if (prev) {
        const parsed = JSON.parse(prev);
        if (parsed && parsed.full) return;
      }
      const pack = prev ? JSON.parse(prev) : null;
      const data = pack && pack.verses ? pack : { verses: {} };
      data.verses[ref] = verse;
      const ids = Object.keys(data.verses);
      while (ids.length > 24) delete data.verses[ids.shift()];
      sessionStorage.setItem(key, JSON.stringify(data));
    } catch (err) {
      try { sessionStorage.removeItem(bookKey(book)); } catch (e2) {}
    }
  }

  function persistLoadedBook(path, data) {
    const match = /^\/verses\/([0-9A-Za-z]+)\.json$/.exec(path);
    if (!match || !data || !data.verses) return;
    const ids = Object.keys(data.verses);
    if (!ids.length || ids.length > 80) return;
    try {
      const raw = JSON.stringify({ full: 1, verses: data.verses });
      if (raw.length > 700000) return;
      sessionStorage.setItem(bookKey(match[1]), raw);
    } catch (err) {
      try { sessionStorage.removeItem(bookKey(match[1])); } catch (e2) {}
    }
  }

  function purgeStaleStore() {
    try {
      const drop = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (!key) continue;
        const owned = key.indexOf("cc-snap:") === 0 || key.indexOf("cc-book:") === 0;
        if (owned && key.indexOf(BUILD) === -1) drop.push(key);
      }
      drop.forEach((key) => sessionStorage.removeItem(key));
    } catch (err) {}
  }

  function clearBoot() {
    document.documentElement.classList.remove("cc-boot-verse", "cc-boot-sub");
    const wheel = $("cc-wheel");
    if (wheel) wheel.classList.remove("cc-boot-show");
  }

  function abortBootToHome() {
    const booting = document.documentElement.classList.contains("cc-boot-verse")
      || document.documentElement.classList.contains("cc-boot-sub");
    showHome();
    if (booting && historyWrite === "none") {
      state.applyingHash = true;
      history.replaceState({ cc: 1, depth: 0, route: { view: "home" } }, "", pageUrl(""));
      setTimeout(() => { state.applyingHash = false; }, 0);
    }
  }

  function saveVerseSnapshot() {
    if (state.view !== "verse" || !state.fromRef || !location.hash) return;
    try {
      const sheet = $("cc-sheet");
      const crumbs = $("cc-crumbs");
      const snap = {
        refText: headerRef(state.fromRef),
        crumbsHtml: crumbs ? crumbs.innerHTML : "",
        showCrumbs: !!(crumbs && !crumbs.hidden && state.trail && state.trail.length),
        chapterHtml: ($("cc-chapter") && $("cc-chapter").innerHTML) || "",
        sheetHtml: ($("cc-sheet-body") && $("cc-sheet-body").innerHTML) || "",
        showSheet: !!(sheet && !sheet.hidden && state.sheetOpen),
        wheelHtml: ($("cc-wheel-track") && $("cc-wheel-track").innerHTML) || "",
      };
      const raw = JSON.stringify(snap);
      if (raw.length > 450000) return;
      const key = snapKey(location.hash);
      try {
        sessionStorage.setItem(key, raw);
      } catch (err) {
        const drop = [];
        for (let i = 0; i < sessionStorage.length; i++) {
          const k = sessionStorage.key(i);
          if (k && k.indexOf("cc-snap:" + BUILD + ":") === 0 && k !== key) drop.push(k);
        }
        drop.forEach((k) => sessionStorage.removeItem(k));
        sessionStorage.setItem(key, raw);
      }
    } catch (err) {}
  }

  async function fetchJSON(path) {
    const pre = window.__ccVersePrefetch;
    if (pre && pre.path === path) {
      window.__ccVersePrefetch = null;
      try {
        const warmed = await pre.promise;
        if (warmed && typeof warmed === "object") {
          state.cache[path] = warmed;
          persistLoadedBook(path, warmed);
          return warmed;
        }
      } catch (err) {}
    }
    const res = await fetch(DATA + path + (path.indexOf("?") === -1 ? "?v=" + CACHE : ""));
    if (!res.ok) throw new Error("Could not load " + path);
    const data = await res.json();
    state.cache[path] = data;
    persistLoadedBook(path, data);
    return data;
  }

  async function loadJSON(path) {
    if (state.cache[path]) return state.cache[path];
    if (inflight[path]) return inflight[path];
    inflight[path] = fetchJSON(path);
    try {
      return await inflight[path];
    } finally {
      delete inflight[path];
    }
  }

  function ensureBook(path) {
    if (state.cache[path] || inflight[path]) return;
    loadJSON(path).catch(() => {});
  }

  function bookMeta(id) {
    return (state.books || []).find((b) => b.id === id);
  }

  function bookDisplayName(id) {
    if (id === "Psa") return "Psalms";
    if (id === "Sng") return "Song of Songs";
    const meta = bookMeta(id);
    return meta ? meta.name : id;
  }

  function bookAbbr(id) {
    return BOOK_ABBR[id] || bookDisplayName(id);
  }

  function findBook(raw) {
    const key = String(raw || "").replace(/\./g, "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!key) return null;
    const compact = key.replace(/\s+/g, "");
    return (state.books || []).find((b) => {
      const abbr = String(BOOK_ABBR[b.id] || "").toLowerCase();
      const aliases = b.aliases || [];
      const display = bookDisplayName(b.id).toLowerCase();
      return b.id.toLowerCase() === key ||
        b.id.toLowerCase() === compact ||
        String(b.name || "").toLowerCase() === key ||
        display === key ||
        aliases.includes(key) ||
        aliases.includes(compact) ||
        abbr === key ||
        abbr.replace(/\s+/g, "") === compact;
    }) || null;
  }

  function prettyRef(ref) {
    const [b, c, v] = String(ref).split(".");
    return bookDisplayName(b) + " " + c + ":" + v;
  }

  function headerRef(ref) {
    const [b, c] = String(ref).split(".");
    return (bookDisplayName(b) + " " + c).toUpperCase();
  }

  function chapterId(ref) {
    const parts = String(ref || "").split(".");
    return parts[0] && parts[1] ? parts[0] + "." + parts[1] : "";
  }

  function firstVerseOf(book, chapter) {
    const verses = state.verseNums[book + "." + chapter] || [];
    return verses.length ? book + "." + chapter + "." + verses[0] : "";
  }

  function neighborChapter(ref, dir) {
    const parts = String(ref || "").split(".");
    const book = parts[0];
    const chapter = Number(parts[1]);
    const books = state.books || [];
    const bookIndex = books.findIndex((b) => b.id === book);
    if (bookIndex === -1) return null;
    const chs = state.chapters[book] || [];
    const ci = chs.indexOf(chapter);
    if (dir > 0) {
      if (ci !== -1 && ci < chs.length - 1) return { book: book, chapter: chs[ci + 1] };
      if (bookIndex < books.length - 1) {
        const nextBook = books[bookIndex + 1].id;
        const nextChapters = state.chapters[nextBook] || [];
        if (nextChapters.length) return { book: nextBook, chapter: nextChapters[0] };
      }
      return null;
    }
    if (ci > 0) return { book: book, chapter: chs[ci - 1] };
    if (bookIndex > 0) {
      const prevBook = books[bookIndex - 1].id;
      const prevChapters = state.chapters[prevBook] || [];
      if (prevChapters.length) return { book: prevBook, chapter: prevChapters[prevChapters.length - 1] };
    }
    return null;
  }

  function chapterLabel(book, chapter) {
    return bookDisplayName(book) + " " + chapter;
  }

  function isDesktop() {
    return window.innerWidth >= 1024;
  }

  function shortRef(ref) {
    const [b, c, v] = String(ref).split(".");
    return bookAbbr(b) + " " + c + ":" + v;
  }

  function parseQueryRef(q) {
    const m = String(q).trim().match(/^((?:[1-3]\s*)?[A-Za-z]+(?:\s+[A-Za-z]+)*)\s+(\d+)[:.](\d+)$/);
    if (!m) return null;
    const book = findBook(m[1]);
    if (!book) return null;
    return book.id + "." + Number(m[2]) + "." + Number(m[3]);
  }

  function parseQueryChapter(q) {
    const m = String(q).trim().match(/^((?:[1-3]\s*)?[A-Za-z]+(?:\s+[A-Za-z]+)*)\s+(\d+)$/);
    if (!m) return null;
    const book = findBook(m[1]);
    if (!book) return null;
    const chapter = Number(m[2]);
    const chapters = state.chapters[book.id] || [];
    if (chapters.indexOf(chapter) === -1) return null;
    return { book: book.id, chapter: chapter };
  }

  function parseStrong(q) {
    const m = String(q).trim().match(/^([GHgh])\s*0*(\d+)[A-Za-z]*$/);
    if (!m) return null;
    return m[1].toUpperCase() + String(Number(m[2]));
  }

  function lexOf(strong) {
    return state.lexicon[strong] || {};
  }

  function xlitOf(lex, sample) {
    return String((sample && sample[1]) || lex.x || lex.xp || "").replace(/'/g, "");
  }

  function phoneticSyllable(raw, stressed) {
    let t = String(raw || "").toLowerCase().replace(/[^a-z]/g, "");
    if (!t) return "";
    const endsE = /e$/.test(t);
    const shortE = t.length <= 2 && /e$/.test(t) && !/^re$/.test(t) && !/^she$/.test(t);
    t = t.replace(/a/g, "ah").replace(/i/g, "\u0001").replace(/o/g, "oh").replace(/u/g, "oo");
    if (endsE) t = t.replace(/e/g, shortE ? "eh" : "ay");
    else t = t.replace(/e/g, "eh");
    t = t.replace(/\u0001/g, "ee");
    return stressed ? t.toUpperCase() : t;
  }

  function plainHebrew(text) {
    return String(text || "").replace(/[\u0591-\u05AF\u05BD\u05BF]/g, "");
  }

  function speakable(raw) {
    const cleaned = fold(raw).replace(/[.'’ʾʿ]/g, " ").replace(/ch/g, "kh").trim();
    if (!cleaned) return "";
    let parts = cleaned.split(/[\s.\-]+/).filter(Boolean);
    if (!parts.length) return cleaned;
    if (parts.length === 1) {
      const word = parts[0];
      parts = word.match(/[^aeiou]*[aeiou]+(?:[^aeiou](?![aeiou]))?/g) || [word];
    }
    return parts.map((p, i) => phoneticSyllable(p, i === parts.length - 1)).join("-");
  }

  function sensesOf(lex) {
    if (lex.senses && lex.senses.length) return lex.senses.slice(0, 3);
    const g = cleanScholar(lex.g || "");
    return g ? [g] : ["Meaning not listed"];
  }

  function headlineOf(strong, lex) {
    if (FEATURED[strong]) return FEATURED[strong].headline;
    const senses = sensesOf(lex).slice(0, 2).map((s) => s.charAt(0).toUpperCase() + s.slice(1));
    return senses.join(", ");
  }

  function noteOf(strong, lex) {
    if (FEATURED[strong]) return FEATURED[strong].note;
    const text = cleanScholar(state.explainers[strong] || "");
    if (text) {
      const parts = text.split(/(?<=[.!?])\s+/).filter(Boolean);
      return parts.slice(0, 2).join(" ");
    }
    return sensesOf(lex).join(", ");
  }

  function posLabel(lex, lang) {
    const pos = String(lex.pos || "").toLowerCase();
    if (pos.indexOf("noun") !== -1) return (lang === "heb" ? "Hebrew" : "Greek") + " noun";
    if (pos.indexOf("verb") !== -1) return (lang === "heb" ? "Hebrew" : "Greek") + " verb";
    if (pos.indexOf("adj") !== -1) return (lang === "heb" ? "Hebrew" : "Greek") + " adjective";
    if (lex.pos) return (lang === "heb" ? "Hebrew " : "Greek ") + lex.pos.toLowerCase();
    return lang === "heb" ? "Hebrew word" : "Greek word";
  }

  function formatLexiconDef(raw) {
    let s = cleanScholar(raw);
    if (!s) return "";
    s = s.replace(/\sAlso means:\s*.+$/i, "").trim();
    const chunks = s.split(/\s*(?=\d+[a-z]?\))/i);
    const seen = {};
    const bits = [];
    chunks.forEach((chunk) => {
      const cleaned = chunk.replace(/^\d+[a-z]?\)\s*/i, "").trim();
      cleaned.split(/,\s*/).forEach((part) => {
        const bit = part.replace(/\s+/g, " ").trim();
        const key = bit.toLowerCase();
        if (!bit || seen[key]) return;
        seen[key] = true;
        bits.push(bit);
      });
    });
    return bits.join(", ");
  }

  function formatMorphology(raw) {
    const s = cleanScholar(raw);
    if (!s) return "";
    return s.split(/\s*\/\s*/).map((chunk) => {
      return chunk.split(/\s*;\s*/).map((part) => {
        const match = part.match(/^([^=]+)=(.*)$/);
        const value = match ? match[2] : part;
        return value.replace(/\(hence[^)]*\)/gi, "").replace(/\s+/g, " ").trim();
      }).filter(Boolean).join(", ");
    }).filter(Boolean).join("; ");
  }

  function scholarLine(label, value) {
    if (!value) return "";
    return "<div><dt>" + esc(label) + "</dt><dd>" + value + "</dd></div>";
  }

  function scholarBody(strong, lex, sample, lang) {
    const lemma = cleanScholar(lex.l || "");
    const xlit = cleanScholar(lex.xp || lex.x || "");
    const lemmaRoot = [lemma, xlit].filter(Boolean).join(", ");
    const morph = formatMorphology(sample[7] || "") || formatMorphology(sample[3] || "");
    const occ = [];
    if (lex.n) occ.push(lex.n + (lex.n === 1 ? " time" : " times"));
    if (lex.vc) occ.push(lex.vc + (lex.vc === 1 ? " verse" : " verses"));
    const def = formatLexiconDef(lex.def || lex.g || "");
    const lsj = formatLexiconDef(lex.lsj || "");
    const lexicon = [def, lsj].filter(Boolean).join(" ");
    const rows = [
      scholarLine("Strong's number", esc(strong)),
      scholarLine("Lemma/Root", esc(lemmaRoot)),
      scholarLine("Part of speech", esc(posLabel(lex, lang))),
      scholarLine("Morphology/Grammar", esc(morph)),
      scholarLine("Occurrences", esc(occ.join(", "))),
      scholarLine("Lexicon/Definition", esc(lexicon)),
    ].filter(Boolean).join("");
    return '<div class="cc-scholar-body"><dl class="cc-scholar-dl">' + rows + "</dl></div>";
  }

  function hebrewBreakdown(word) {
    const rows = [];
    for (const ch of Array.from(word || "")) {
      const info = state.letterMap[ch];
      if (!info) continue;
      const name = LETTER_NAME[info.n] || String(info.n || "").replace(" sofit", "");
      rows.push({
        l: info.l,
        n: name,
        v: info.v,
        o: info.o || "",
        t: info.t || "",
      });
    }
    return rows;
  }

  function greekLetters(word) {
    const names = {
      α: "Alpha", β: "Beta", γ: "Gamma", δ: "Delta", ε: "Epsilon", ζ: "Zeta",
      η: "Eta", θ: "Theta", ι: "Iota", κ: "Kappa", λ: "Lambda", μ: "Mu",
      ν: "Nu", ξ: "Xi", ο: "Omicron", π: "Pi", ρ: "Rho", σ: "Sigma", ς: "Sigma",
      τ: "Tau", υ: "Upsilon", φ: "Phi", χ: "Chi", ψ: "Psi", ω: "Omega",
    };
    const rows = [];
    for (const ch of fold(word)) {
      if (!names[ch]) continue;
      rows.push({ l: ch, n: names[ch], v: "", o: "", t: "" });
    }
    return rows;
  }

  function buildVerseIndex() {
    const chapters = {};
    const verseNums = {};
    (state.refs || []).forEach((ref) => {
      const parts = String(ref).split(".");
      const book = parts[0];
      const chapter = Number(parts[1]);
      const verse = Number(parts[2]);
      if (!book || !chapter || !verse) return;
      if (!chapters[book]) chapters[book] = [];
      if (chapters[book].indexOf(chapter) === -1) chapters[book].push(chapter);
      const key = book + "." + chapter;
      if (!verseNums[key]) verseNums[key] = [];
      if (verseNums[key].indexOf(verse) === -1) verseNums[key].push(verse);
    });
    Object.keys(chapters).forEach((book) => chapters[book].sort((a, b) => a - b));
    Object.keys(verseNums).forEach((key) => verseNums[key].sort((a, b) => a - b));
    state.chapters = chapters;
    state.verseNums = verseNums;
  }

  function neighborVerse(ref, dir) {
    const parts = String(ref || "").split(".");
    const book = parts[0];
    const chapter = Number(parts[1]);
    const verse = Number(parts[2]);
    const books = state.books || [];
    const bookIndex = books.findIndex((b) => b.id === book);
    if (bookIndex === -1) return "";
    const verses = state.verseNums[book + "." + chapter] || [];
    const verseIndex = verses.indexOf(verse);
    if (dir > 0) {
      if (verseIndex !== -1 && verseIndex < verses.length - 1) {
        return book + "." + chapter + "." + verses[verseIndex + 1];
      }
      const chs = state.chapters[book] || [];
      const ci = chs.indexOf(chapter);
      if (ci !== -1 && ci < chs.length - 1) {
        const nextVerses = state.verseNums[book + "." + chs[ci + 1]] || [];
        if (nextVerses.length) return book + "." + chs[ci + 1] + "." + nextVerses[0];
      }
      if (bookIndex < books.length - 1) {
        const nextBook = books[bookIndex + 1].id;
        const nextChapters = state.chapters[nextBook] || [];
        if (!nextChapters.length) return "";
        const nextVerses = state.verseNums[nextBook + "." + nextChapters[0]] || [];
        if (nextVerses.length) return nextBook + "." + nextChapters[0] + "." + nextVerses[0];
      }
      return "";
    }
    if (verseIndex > 0) return book + "." + chapter + "." + verses[verseIndex - 1];
    const chs = state.chapters[book] || [];
    const ci = chs.indexOf(chapter);
    if (ci > 0) {
      const prevVerses = state.verseNums[book + "." + chs[ci - 1]] || [];
      if (prevVerses.length) return book + "." + chs[ci - 1] + "." + prevVerses[prevVerses.length - 1];
    }
    if (bookIndex > 0) {
      const prevBook = books[bookIndex - 1].id;
      const prevChapters = state.chapters[prevBook] || [];
      if (!prevChapters.length) return "";
      const lastChapter = prevChapters[prevChapters.length - 1];
      const prevVerses = state.verseNums[prevBook + "." + lastChapter] || [];
      if (prevVerses.length) return prevBook + "." + lastChapter + "." + prevVerses[prevVerses.length - 1];
    }
    return "";
  }

  function englishTokens(text) {
    const tokens = [];
    const re = /[A-Za-z0-9']+|[^A-Za-z0-9'\s]+|\s+/g;
    let m;
    while ((m = re.exec(String(text || "")))) {
      const raw = m[0];
      const word = /[A-Za-z0-9']/.test(raw);
      tokens.push({
        raw: raw,
        word: word,
        space: /^\s+$/.test(raw),
        key: word ? raw.toLowerCase().replace(/[^a-z0-9']/g, "") : "",
      });
    }
    return tokens;
  }

  function glossKeys(gloss) {
    return String(gloss || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/[\[\]]/g, " ")
      .toLowerCase()
      .split(/[^a-z0-9']+/)
      .filter(Boolean)
      .map((k) => SYN[k] || k);
  }

  function keysMatch(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    if (SYN[a] === b || SYN[b] === a) return true;
    if (a.replace(/s$/, "") === b.replace(/s$/, "") && a.length > 3) return true;
    return false;
  }

  function alignVerse(english, origWords) {
    const tokens = englishTokens(english);
    const words = [];
    tokens.forEach((tok, i) => {
      if (tok.word) words.push({ i: i, key: tok.key, raw: tok.raw });
    });
    const assigned = words.map(() => -1);
    const used = {};
    (origWords || []).forEach((w, oi) => {
      const keys = glossKeys(w[4]).filter((k) => k && k !== "obj");
      const content = keys.filter((k) => !STOP[k]);
      const look = content.length ? content : keys;
      look.forEach((key) => {
        for (let i = 0; i < words.length; i++) {
          if (used[i]) continue;
          if (keysMatch(words[i].key, key)) {
            assigned[i] = oi;
            used[i] = true;
            break;
          }
        }
      });
    });
    for (let i = 0; i < assigned.length; i++) {
      if (assigned[i] !== -1) continue;
      let next = -1;
      let prev = -1;
      for (let j = i + 1; j < assigned.length; j++) {
        if (assigned[j] !== -1) { next = assigned[j]; break; }
      }
      for (let j = i - 1; j >= 0; j--) {
        if (assigned[j] !== -1) { prev = assigned[j]; break; }
      }
      assigned[i] = next !== -1 ? next : (prev !== -1 ? prev : 0);
    }
    const tokenOrig = tokens.map(() => -1);
    words.forEach((w, wi) => { tokenOrig[w.i] = assigned[wi]; });
    return { tokens: tokens, words: words, assigned: assigned, tokenOrig: tokenOrig };
  }

  function clippedPreview(text) {
    const preview = String(text || "");
    if (preview.length > 52) {
      return { visible: preview.slice(0, 50).replace(/\s+\S*$/, ""), ellipsis: true };
    }
    return { visible: preview, ellipsis: false };
  }

  function strongHitTokens(tokens, origWords, strong) {
    const words = [];
    (tokens || []).forEach((tok, i) => {
      if (tok.word) words.push({ i: i, key: tok.key });
    });
    const used = {};
    const hits = {};
    (origWords || []).forEach((w) => {
      const keys = glossKeys(w[4]).filter((k) => k && k !== "obj");
      if (!keys.length) return;
      const content = keys.filter((k) => !STOP[k]);
      const look = content.length ? content : keys;
      const preferred = look[look.length - 1];
      const mine = w[2] === strong;
      look.forEach((key) => {
        for (let i = 0; i < words.length; i++) {
          if (used[i]) continue;
          if (!keysMatch(words[i].key, key)) continue;
          used[i] = true;
          if (mine && key === preferred) hits[words[i].i] = true;
          break;
        }
      });
    });
    return hits;
  }

  function xrefPreviewHtml(text, origWords, strong) {
    const clip = clippedPreview(text);
    const tokens = englishTokens(text);
    const hits = strong ? strongHitTokens(tokens, origWords, strong) : {};
    let html = "";
    let acc = 0;
    for (let ti = 0; ti < tokens.length; ti++) {
      const raw = tokens[ti].raw;
      if (acc >= clip.visible.length) break;
      if (acc + raw.length > clip.visible.length) {
        html += esc(raw.slice(0, clip.visible.length - acc));
        acc = clip.visible.length;
        break;
      }
      if (hits[ti]) html += '<span class="cc-xref-hit">' + esc(raw) + "</span>";
      else html += esc(raw);
      acc += raw.length;
    }
    if (clip.ellipsis) html += "...";
    return html;
  }

  function verseEnglish(verse) {
    if (!verse) return "";
    return cleanEnglish(
      verse[state.translation] || verse.bsb || verse.web || verse.kjv || verse.asv || verse.ylt || ""
    );
  }

  function availableTranslations(verse) {
    const src = verse || {};
    const found = TRANSLATION_ORDER.filter((id) => src[id]);
    return found.length ? found : ["bsb"];
  }

  function translationIndex() {
    const ids = availableTranslations(state.versePack && state.versePack.verse);
    const idx = ids.indexOf(state.translation);
    return idx === -1 ? 0 : idx;
  }

  function realignVerse() {
    const pack = state.versePack;
    if (!pack) return;
    pack.align = alignVerse(verseEnglish(pack.verse), pack.verse.w || []);
    const max = pack.align.words.length - 1;
    if (state.wordIndex > max) state.wordIndex = Math.max(0, max);
  }

  function stickyBottom() {
    const sticky = $("cc-sticky");
    if (!sticky) return 0;
    if (sticky.classList.contains("is-away")) return 0;
    return sticky.getBoundingClientRect().bottom;
  }

  function visibleBottom() {
    let bot = window.innerHeight - 12;
    const sheet = $("cc-sheet");
    const wheel = $("cc-wheel");
    if (sheet && !sheet.hidden && !isDesktop()) bot = Math.min(bot, sheet.getBoundingClientRect().top - 8);
    if (wheel && !wheel.hidden && getComputedStyle(wheel).display !== "none") {
      bot = Math.min(bot, wheel.getBoundingClientRect().top - 8);
    }
    return bot;
  }

  function verseEl(ref) {
    return document.querySelector('.cc-v[data-verse="' + String(ref || "").replace(/"/g, "") + '"]');
  }

  function captureAnchor(ref) {
    const id = ref || state.fromRef;
    const el = verseEl(id);
    if (!el) return { ref: id, offset: stickyBottom() + 16 };
    return { ref: id, offset: el.getBoundingClientRect().top };
  }

  function restoreAnchor(anchor) {
    if (!anchor || !anchor.ref) return;
    const el = verseEl(anchor.ref);
    if (!el) return;
    const delta = el.getBoundingClientRect().top - (Number(anchor.offset) || 0);
    if (Math.abs(delta) < 1) return;
    holdHeader();
    window.scrollBy(0, delta);
  }

  function keepAnchorAfterPaint(anchor) {
    restoreAnchor(anchor);
    requestAnimationFrame(() => {
      restoreAnchor(anchor);
      requestAnimationFrame(() => restoreAnchor(anchor));
    });
  }

  function scrollVerseToPlace(ref, mode) {
    const el = verseEl(ref);
    if (!el) return;
    const topPad = stickyBottom() + 24;
    let target = Math.max(topPad, window.innerHeight * 0.3);
    if (mode === "sheet") {
      const bot = visibleBottom();
      const verseH = el.getBoundingClientRect().height;
      if (target + Math.min(verseH, 48) > bot) {
        target = Math.max(topPad, bot - Math.min(verseH, 72) - 8);
      }
    }
    const delta = el.getBoundingClientRect().top - target;
    if (Math.abs(delta) < 1) return;
    holdHeader();
    window.scrollBy(0, delta);
  }

  function revealSelectedWord() {
    if (!state.sheetOpen || isDesktop() || state.occModalOpen) return;
    const glow = document.querySelector("#cc-chapter .cc-glow");
    const sheet = $("cc-sheet");
    if (!glow || !sheet || sheet.hidden) return;
    const box = glow.getBoundingClientRect();
    const topPad = stickyBottom() + 8;
    const limit = sheet.getBoundingClientRect().top;
    if (box.bottom <= limit && box.top >= topPad) return;
    let delta = 0;
    if (box.bottom > limit) delta = box.bottom - limit + 6;
    if (box.top - delta < topPad) delta = box.top - topPad;
    if (Math.abs(delta) < 1) return;
    holdHeader();
    window.scrollBy(0, delta);
  }

  function scheduleSelectedWordReveal() {
    const run = () => {
      if (!state.sheetOpen) return;
      revealSelectedWord();
      state.readingAnchor = captureAnchor(state.fromRef);
    };
    requestAnimationFrame(() => {
      run();
      requestAnimationFrame(run);
    });
    setTimeout(run, 80);
    setTimeout(run, 280);
  }

  function keepWordVisible() {
    if (state.view !== "verse" || !state.sheetOpen || state.occModalOpen) return;
    const glow = document.querySelector("#cc-chapter .cc-glow");
    if (!glow) return;
    const run = () => {
      if (state.occModalOpen) return;
      const verseText = glow.closest(".cc-v");
      const topPad = stickyBottom() + 16;
      const bot = visibleBottom();
      const box = glow.getBoundingClientRect();
      const lo = box.bottom - bot;
      const hiGlow = box.top - topPad;
      const hiVerse = verseText ? verseText.getBoundingClientRect().top - topPad : hiGlow;
      const hi = Math.min(hiGlow, hiVerse);
      if (lo <= 0 && hi >= 0) return;
      let delta;
      if (lo <= hi) {
        const mid = (topPad + Math.max(topPad + 24, bot)) / 2;
        delta = Math.max(lo, Math.min(hi, (box.top + box.bottom) / 2 - mid));
      } else {
        delta = lo <= hiGlow ? lo : hiGlow;
      }
      if (Math.abs(delta) < 1) return;
      holdHeader();
      window.scrollBy(0, delta);
    };
    requestAnimationFrame(() => requestAnimationFrame(run));
  }

  function firstContentIndex(pack) {
    const words = pack.align.words;
    for (let i = 0; i < words.length; i++) {
      if (!STOP[words[i].key] && words[i].key.length > 2) return i;
    }
    return 0;
  }

  function syncStackHeight() {
    const sticky = $("cc-sticky");
    if (!sticky) return;
    document.documentElement.style.setProperty("--cc-stack-h", sticky.offsetHeight + "px");
  }

  function hideTrail() {
    const nav = $("cc-crumbs");
    if (!nav) return;
    nav.hidden = true;
    nav.innerHTML = "";
    syncStackHeight();
  }

  function renderTrail() {
    const nav = $("cc-crumbs");
    if (!nav) return;
    const trail = state.view === "verse" ? (state.trail || []) : [];
    if (!trail.length || !state.fromRef) {
      hideTrail();
      return;
    }
    const parts = [];
    trail.forEach((crumb, index) => {
      if (index) parts.push('<span class="cc-crumb-sep" aria-hidden="true">&rsaquo;</span>');
      parts.push('<button type="button" class="cc-crumb" data-crumb="' + index + '">' + esc(prettyRef(crumb.ref)) + "</button>");
    });
    parts.push('<span class="cc-crumb-sep" aria-hidden="true">&rsaquo;</span>');
    parts.push('<span class="cc-crumb-now" aria-current="page">' + esc(prettyRef(state.fromRef)) + "</span>");
    nav.innerHTML = '<div class="cc-crumbs-in">' + parts.join("") + "</div>";
    nav.hidden = false;
    syncStackHeight();
    requestAnimationFrame(() => {
      nav.scrollLeft = nav.scrollWidth;
      syncStackHeight();
    });
  }

  function showHome() {
    state.view = "home";
    state.fromRef = "";
    state.sheetOpen = false;
    state.versePack = null;
    state.trail = [];
    document.body.classList.remove("cc-verse-mode", "cc-sub-mode");
    $("cc-home").hidden = false;
    $("cc-sub").hidden = true;
    $("cc-verse").hidden = true;
    $("cc-hdr-land").hidden = false;
    $("cc-hdr-verse").hidden = true;
    hideTrail();
    $("cc-wheel").hidden = true;
    $("cc-foot").hidden = false;
    closePicker();
    closeAudioMenu();
    stopChapterAudio(true);
    setHeaderAway(false);
    renderIndex();
    commitRoute({ view: "home" });
    clearBoot();
  }

  function showSub(title, html) {
    state.view = "sub";
    state.trail = [];
    document.body.classList.add("cc-sub-mode");
    document.body.classList.remove("cc-verse-mode");
    $("cc-home").hidden = true;
    $("cc-sub").hidden = false;
    $("cc-verse").hidden = true;
    $("cc-hdr-land").hidden = false;
    $("cc-hdr-verse").hidden = true;
    hideTrail();
    $("cc-wheel").hidden = true;
    $("cc-foot").hidden = false;
    closePicker();
    closeAudioMenu();
    stopChapterAudio(true);
    setHeaderAway(false);
    $("cc-sub-title").textContent = title;
    $("cc-sub-body").innerHTML = html;
    clearBoot();
  }

  function renderIndex() {
    const root = $("cc-index");
    if (!root) return;
    const y = pageScrollY();
    const sections = SECTIONS[state.testament] || [];
    root.innerHTML = sections.map((sec) => {
      const open = state.openSection === sec.id;
      const books = open
        ? '<div class="cc-book-list">' + sec.books.map((id) =>
            '<button type="button" class="cc-book-row" data-book="' + esc(id) + '">' +
              '<span class="cc-book-name">' + esc(bookDisplayName(id)) + "</span>" +
              '<span class="cc-chev" aria-hidden="true">&rsaquo;</span>' +
            "</button>"
          ).join("") + "</div>"
        : "";
      return '<button type="button" class="cc-index-row" data-section="' + esc(sec.id) + '" aria-expanded="' + (open ? "true" : "false") + '">' +
          '<span class="cc-ir-copy"><span class="cc-ir-title">' + esc(sec.title) + '</span><span class="cc-ir-range">' + esc(sec.range) + "</span></span>" +
          '<span class="cc-ir-right"><span class="cc-ir-count">' + sec.books.length + " books</span><span class=\"cc-chev\" aria-hidden=\"true\">&rsaquo;</span></span>" +
        "</button>" + books;
    }).join("");
    root.querySelectorAll("[data-section]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-section");
        state.openSection = state.openSection === id ? "" : id;
        renderIndex();
      });
    });
    root.querySelectorAll("[data-book]").forEach((btn) => {
      btn.addEventListener("click", () => openBook(btn.getAttribute("data-book")));
    });
    keepScrollAfterPaint(y);
  }

  function openBook(book) {
    if (!bookMeta(book)) {
      if (document.documentElement.classList.contains("cc-boot-sub") || document.documentElement.classList.contains("cc-boot-verse")) {
        abortBootToHome();
      }
      return;
    }
    const chapters = state.chapters[book] || [];
    if (chapters.length === 1) {
      openChapter(book, chapters[0]);
      return;
    }
    showSub(bookDisplayName(book), '<div class="cc-num-grid">' + chapters.map((n) =>
      '<button type="button" class="cc-pick" data-chapter="' + n + '">' + n + "</button>"
    ).join("") + "</div>");
    $("cc-sub-body").querySelectorAll("[data-chapter]").forEach((btn) => {
      btn.addEventListener("click", () => openChapter(book, Number(btn.getAttribute("data-chapter"))));
    });
    commitRoute({ view: "book", book: book });
  }

  function openChapter(book, chapter) {
    const ref = firstVerseOf(book, chapter);
    if (!ref) return;
    openVerse(ref, "", { s: 0, place: "start" });
  }

  function chaptersLen(book) {
    return (state.chapters[book] || []).length;
  }

  async function bookShard(book, ref) {
    const path = "/verses/" + book + ".json";
    if (state.cache[path]) {
      rememberVerse(book, ref, state.cache[path].verses ? state.cache[path].verses[ref] : null);
      return state.cache[path];
    }
    const cached = readBookCache(book);
    if (cached && cached.full && cached.verses) {
      const data = { verses: cached.verses };
      state.cache[path] = data;
      return data;
    }
    if (ref && cached && cached.verses && cached.verses[ref]) {
      ensureBook(path);
      return { verses: cached.verses };
    }
    const data = await loadJSON(path);
    rememberVerse(book, ref, data && data.verses ? data.verses[ref] : null);
    return data;
  }

  async function fullBookShard(book) {
    const path = "/verses/" + book + ".json";
    if (state.cache[path] && state.cache[path].verses) return state.cache[path];
    const cached = readBookCache(book);
    if (cached && cached.full && cached.verses) {
      const data = { verses: cached.verses };
      state.cache[path] = data;
      return data;
    }
    return loadJSON(path);
  }

  function readyBookShard(book) {
    const path = "/verses/" + book + ".json";
    if (state.cache[path] && state.cache[path].verses) return state.cache[path];
    return null;
  }

  function occModalSnippet(shard, ref, strong) {
    if (!shard || !shard.verses || !shard.verses[ref]) return "";
    const verse = shard.verses[ref];
    const preview = cleanEnglish(verse.bsb || "");
    return xrefPreviewHtml(preview, verse.w || [], strong);
  }

  async function occFor(strong) {
    const shard = strong.charAt(0) + strong.charAt(1);
    const data = await loadJSON("/occ/" + shard + ".json");
    return (data.entries || {})[strong] || { n: 0, vc: 0, v: [] };
  }

  function fillTicks() {
    const ticks = $("cc-ticks");
    if (!ticks) return;
    const pack = state.versePack;
    const atBound = !!(state.sheetOpen && pack && pack.align && pack.align.words.length &&
      (state.wordIndex <= 0 || state.wordIndex >= pack.align.words.length - 1));
    let html = "";
    for (let i = 0; i < 29; i++) {
      const center = i === 14;
      const mid = i % 4 === 3;
      const bound = atBound && (i === 10 || i === 18);
      html += '<span class="cc-t' + (center ? " is-center" : bound ? " is-bound" : mid ? " is-m" : "") + '"></span>';
    }
    ticks.innerHTML = html;
  }

  function renderWheel() {
    const pack = state.versePack;
    const track = $("cc-wheel-track");
    const prevBtn = $("cc-wheel-prev");
    const nextBtn = $("cc-wheel-next");
    if (!pack || !track) return;
    fillTicks();
    const translationMode = !state.sheetOpen;
    if (prevBtn) prevBtn.setAttribute("aria-label", translationMode ? "Previous translation" : "Previous word");
    if (nextBtn) nextBtn.setAttribute("aria-label", translationMode ? "Next translation" : "Next word");
    const prev = [];
    const next = [];
    let active = "";
    if (translationMode) {
      const ids = availableTranslations(pack.verse);
      const idx = translationIndex();
      for (let i = Math.max(0, idx - 3); i <= Math.min(ids.length - 1, idx + 3); i++) {
        const near = Math.abs(i - idx) === 1;
        const meta = TRANSLATION_META[ids[i]] || { label: ids[i].toUpperCase(), name: ids[i] };
        const btn = '<button type="button" class="cc-ww' + (i === idx ? " is-active" : near ? " is-near" : "") +
          '" data-tr="' + esc(ids[i]) + '" aria-label="' + esc(meta.name) + '">' + esc(meta.label) + "</button>";
        if (i < idx) prev.push(btn);
        else if (i > idx) next.push(btn);
        else active = btn;
      }
      if (prevBtn) prevBtn.disabled = idx <= 0;
      if (nextBtn) nextBtn.disabled = idx >= ids.length - 1;
    } else {
      const words = pack.align.words;
      const idx = Math.max(0, state.wordIndex);
      for (let i = Math.max(0, idx - 3); i <= Math.min(words.length - 1, idx + 3); i++) {
        const near = Math.abs(i - idx) === 1;
        const btn = '<button type="button" class="cc-ww' + (i === idx ? " is-active" : near ? " is-near" : "") +
          '" data-wi="' + i + '">' + esc(words[i].raw) + "</button>";
        if (i < idx) prev.push(btn);
        else if (i > idx) next.push(btn);
        else active = btn;
      }
      const prevVerse = neighborVerse(state.fromRef, -1);
      const nextVerse = neighborVerse(state.fromRef, 1);
      const canPrevVerse = !!(prevVerse && chapterId(prevVerse) === chapterId(state.fromRef));
      const canNextVerse = !!(nextVerse && chapterId(nextVerse) === chapterId(state.fromRef));
      if (prevBtn) prevBtn.disabled = idx <= 0 && !canPrevVerse;
      if (nextBtn) nextBtn.disabled = idx >= words.length - 1 && !canNextVerse;
    }
    track.innerHTML =
      '<div class="cc-wheel-side is-prev">' + prev.join("") + "</div>" +
      '<div class="cc-wheel-mid">' + active + "</div>" +
      '<div class="cc-wheel-side is-next">' + next.join("") + "</div>";
    track.querySelectorAll("[data-wi]").forEach((btn) => {
      btn.addEventListener("click", () => selectWord(Number(btn.getAttribute("data-wi")), true, true));
    });
    track.querySelectorAll("[data-tr]").forEach((btn) => {
      btn.addEventListener("click", () => selectTranslation(btn.getAttribute("data-tr"), true));
    });
  }

  function verseWordsHtml(ref, pack, selected) {
    const tokens = pack.align.tokens;
    let html = "";
    for (let ti = 0; ti < tokens.length; ti++) {
      const tok = tokens[ti];
      if (tok.space) {
        html += tok.raw;
        continue;
      }
      if (!tok.word) {
        html += esc(tok.raw);
        continue;
      }
      const wordTi = ti;
      let trail = "";
      while (ti + 1 < tokens.length && !tokens[ti + 1].space && !tokens[ti + 1].word) {
        ti += 1;
        trail += esc(tokens[ti].raw);
      }
      const wi = pack.align.words.findIndex((w) => w.i === wordTi);
      const on = selected && wi === state.wordIndex && ref === state.fromRef;
      const inner = '<button type="button" class="cc-vw' + (on ? " cc-glow" : "") +
        '" data-verse="' + esc(ref) + '" data-wi="' + wi + '">' + esc(tok.raw) + "</button>";
      html += '<span class="cc-wgrp">' + inner + trail + "</span>";
    }
    return html;
  }

  function packForVerse(ref, verse) {
    const key = ref + ":" + state.translation;
    if (state.chapterPacks[key] && state.chapterPacks[key].verse === verse) return state.chapterPacks[key];
    const english = verseEnglish(verse);
    const pack = { ref: ref, verse: verse, align: alignVerse(english, verse.w || []) };
    state.chapterPacks[key] = pack;
    return pack;
  }

  function renderHdrTrans() {
    const box = $("cc-hdr-trans");
    if (!box) return;
    const pack = state.versePack;
    const ids = availableTranslations(pack && pack.verse);
    box.innerHTML = ids.map((id) => {
      const meta = TRANSLATION_META[id] || { label: id.toUpperCase(), name: id };
      return '<button type="button" class="cc-tr' + (id === state.translation ? " is-on" : "") +
        '" data-tr="' + esc(id) + '" aria-label="' + esc(meta.name) + '">' + esc(meta.label) + "</button>";
    }).join("");
    box.hidden = !isDesktop();
  }

  function setVerseWash(ref, persist) {
    document.querySelectorAll("#cc-chapter .cc-v").forEach((el) => {
      el.classList.remove("is-wash", "is-mark");
    });
    const el = verseEl(ref);
    if (!el) return;
    el.classList.add("is-wash");
    clearTimeout(state.washTimer);
    if (persist) {
      state.washTimer = setTimeout(() => {
        const live = verseEl(ref);
        if (!live) return;
        live.classList.remove("is-wash");
        live.classList.add("is-mark");
      }, 2500);
    }
  }

  function paintChapterState() {
    const chapter = $("cc-chapter");
    if (!chapter) return;
    chapter.classList.toggle("is-dim", !!state.sheetOpen);
    chapter.querySelectorAll(".cc-v").forEach((el) => {
      const on = el.getAttribute("data-verse") === state.fromRef;
      el.classList.toggle("is-on", on);
    });
    chapter.querySelectorAll(".cc-vw").forEach((btn) => {
      const on = state.sheetOpen &&
        btn.getAttribute("data-verse") === state.fromRef &&
        Number(btn.getAttribute("data-wi")) === state.wordIndex;
      btn.classList.toggle("cc-glow", on);
    });
  }

  function renderChapter() {
    const root = $("cc-chapter");
    const shard = state.shardVerses;
    if (!root || !state.fromRef || !shard) return;
    const parts = state.fromRef.split(".");
    const book = parts[0];
    const chapter = parts[1];
    const nums = state.verseNums[book + "." + chapter] || [];
    const paras = [];
    let current = [];
    nums.forEach((n, idx) => {
      current.push(n);
      if (current.length >= 5 || idx === nums.length - 1) {
        paras.push(current);
        current = [];
      }
    });
    let html = '<span class="cc-drop" aria-hidden="true">' + esc(chapter) + "</span>";
    paras.forEach((group) => {
      html += '<p class="cc-prose">';
      group.forEach((n) => {
        const ref = book + "." + chapter + "." + n;
        const verse = shard[ref];
        if (!verse) return;
        const pack = packForVerse(ref, verse);
        const on = ref === state.fromRef;
        html += '<span class="cc-v' + (on ? " is-on" : "") + '" data-verse="' + esc(ref) + '" id="v-' + esc(ref) + '">';
        if (n !== 1) {
          html += '<button type="button" class="cc-vn" data-vn="' + esc(ref) + '" aria-label="' +
            esc(prettyRef(ref)) + '">' + n + "</button> ";
        }
        html += verseWordsHtml(ref, pack, state.sheetOpen);
        html += " </span>";
      });
      html += "</p>";
    });
    root.innerHTML = html;
    root.classList.toggle("is-dim", !!state.sheetOpen);
    renderHdrTrans();
    if (chapterAudioActive()) paintAudioVerse(false);
  }

  function syncChromeAway() {
    const headerAway = !!state.headerAway;
    const wheelAway = headerAway && !state.sheetOpen;
    const root = document.documentElement;
    root.style.setProperty("--cc-header-away", headerAway ? "1" : "0");
    root.style.setProperty("--cc-wheel-away", wheelAway ? "1" : "0");
    document.body.classList.toggle("cc-chrome-away", headerAway);
    document.body.classList.toggle("cc-sheet-open", !!state.sheetOpen);
    const sticky = $("cc-sticky");
    if (sticky) sticky.classList.toggle("is-away", headerAway);
  }

  function setHeaderAway(away) {
    state.headerAway = !!away && !isDesktop() && state.view === "verse" && !state.pickerOpen && !state.occModalOpen;
    syncChromeAway();
  }

  function closePicker() {
    const picker = $("cc-picker");
    state.pickerOpen = false;
    if (picker) picker.hidden = true;
  }

  function pickerSectionList() {
    return SECTIONS[state.pickerTestament] || [];
  }

  function renderPicker() {
    const body = $("cc-picker-body");
    const title = $("cc-picker-title");
    const back = $("cc-picker-back");
    if (!body || !title) return;
    if (back) back.hidden = state.pickerStep === "sections";
    if (state.pickerStep === "sections") {
      title.textContent = "BOOKS";
      body.innerHTML =
        '<div class="cc-tabs" role="tablist" aria-label="Testament">' +
          '<button type="button" class="cc-tab' + (state.pickerTestament === "OT" ? " is-active" : "") +
            '" data-picker-testament="OT">OLD TESTAMENT <span>(39)</span></button>' +
          '<button type="button" class="cc-tab' + (state.pickerTestament === "NT" ? " is-active" : "") +
            '" data-picker-testament="NT">NEW TESTAMENT <span>(27)</span></button>' +
        "</div>" +
        pickerSectionList().map((sec) =>
          '<button type="button" class="cc-index-row" data-picker-section="' + esc(sec.id) + '">' +
            '<span class="cc-ir-copy"><span class="cc-ir-title">' + esc(sec.title) +
            '</span><span class="cc-ir-range">' + esc(sec.range) + "</span></span>" +
            '<span class="cc-ir-right"><span class="cc-ir-count">' + sec.books.length +
            ' books</span><span class="cc-chev" aria-hidden="true">&rsaquo;</span></span>' +
          "</button>"
        ).join("");
      return;
    }
    if (state.pickerStep === "books") {
      const sec = pickerSectionList().find((item) => item.id === state.pickerSection) || pickerSectionList()[0];
      title.textContent = sec ? sec.title.toUpperCase() : "BOOKS";
      body.innerHTML = ((sec && sec.books) || []).map((id) =>
        '<button type="button" class="cc-book-row" data-picker-book="' + esc(id) + '">' +
          '<span class="cc-book-name">' + esc(bookDisplayName(id)) + "</span>" +
          '<span class="cc-chev" aria-hidden="true">&rsaquo;</span>' +
        "</button>"
      ).join("");
      return;
    }
    const book = state.pickerBook;
    const chapters = state.chapters[book] || [];
    title.textContent = bookDisplayName(book).toUpperCase();
    body.innerHTML = '<div class="cc-num-grid">' + chapters.map((n) =>
      '<button type="button" class="cc-pick" data-picker-chapter="' + n + '">' + n + "</button>"
    ).join("") + "</div>";
  }

  function openPicker() {
    const picker = $("cc-picker");
    if (!picker) return;
    state.pickerOpen = true;
    state.pickerStep = "sections";
    const meta = bookMeta((state.fromRef || "").split(".")[0]);
    state.pickerTestament = meta && meta.t === "NT" ? "NT" : "OT";
    setHeaderAway(false);
    renderPicker();
    picker.hidden = false;
  }

  function lettersHead(lang) {
    if (lang !== "heb") {
      return '<div class="cc-eyebrow-row"><span class="cc-eyebrow">LETTERS</span>' +
        '<span class="cc-rtl-cue">reads left to right</span></div>';
    }
    return '<div class="cc-letters-bar">' +
      '<div class="cc-letters-bar-left">' +
        '<div class="cc-letters-title">' +
          '<span class="cc-eyebrow">LETTERS</span>' +
          '<button type="button" class="cc-info" id="cc-letters-info" aria-label="About letter pictures" aria-expanded="false" aria-controls="cc-letters-tip"><span aria-hidden="true">i</span></button>' +
        "</div>" +
        '<span class="cc-rtl-cue">&larr; reads right to left</span>' +
      "</div>" +
      '<div class="cc-letters-tip" id="cc-letters-tip" role="tooltip" hidden>' + esc(LETTERS_TIP) + "</div>" +
    "</div>";
  }

  function letterTiles(rows, rtl, hebrew) {
    if (!rows.length) return "";
    const open = !!(hebrew && state.lettersOpen);
    const slider = rows.length >= 6;
    const tiles = rows.map((r) => {
      const num = hebrew && r.v != null && r.v !== ""
        ? '<span class="cc-lt-num" aria-hidden="' + (open ? "false" : "true") + '">' + esc(String(r.v)) + "</span>"
        : "";
      const extra = hebrew
        ? '<span class="cc-lt-extra" aria-hidden="' + (open ? "false" : "true") + '">' +
            '<span class="cc-lt-rule" aria-hidden="true"></span>' +
            '<span class="cc-lt-k">DRAWN AS</span>' +
            '<span class="cc-lt-o">' + esc(r.o) + "</span>" +
            '<span class="cc-lt-k">MEANING</span>' +
            '<span class="cc-lt-t">' + esc(r.t) + "</span>" +
          "</span>"
        : "";
      return '<button type="button" class="cc-ltile"' + (hebrew ? ' data-ltile="1" aria-expanded="' + (open ? "true" : "false") + '"' : "") + ">" +
        num +
        '<span class="cc-lt-char">' + esc(r.l) + "</span>" +
        '<span class="cc-lt-name">' + esc(r.n) + "</span>" +
        extra +
        "</button>";
    }).join("");
    return '<div class="cc-letters-wrap' + (slider ? " is-slider" : "") + (open ? " is-open" : "") + '">' +
      '<div class="cc-letters' + (open ? " is-open" : "") + '"' + (rtl ? ' dir="rtl"' : "") + ">" + tiles + "</div>" +
      LETTER_HINT_HTML +
      "</div>";
  }

  function placeLettersTip() {
    const btn = $("cc-letters-info");
    const tip = $("cc-letters-tip");
    if (!btn || !tip || tip.hidden) return;
    const pad = 12;
    const br = btn.getBoundingClientRect();
    tip.style.position = "fixed";
    tip.style.top = Math.round(br.bottom + 8) + "px";
    tip.style.left = "0px";
    tip.style.right = "auto";
    const tw = tip.offsetWidth;
    let left = br.left + br.width / 2 - tw / 2;
    left = Math.max(pad, Math.min(left, window.innerWidth - tw - pad));
    tip.style.left = Math.round(left) + "px";
  }

  function setLettersTip(open) {
    const btn = $("cc-letters-info");
    const tip = $("cc-letters-tip");
    state.lettersTipOpen = !!open;
    if (!btn || !tip) return;
    tip.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) placeLettersTip();
  }

  function setLettersOpen(open) {
    const y = pageScrollY();
    const wrap = document.querySelector(".cc-letters-wrap");
    const before = wrap ? wrap.offsetHeight : 0;
    const above = wrap ? wrap.getBoundingClientRect().bottom < 0 : false;
    state.lettersOpen = !!open;
    const letters = wrap && wrap.querySelector(".cc-letters");
    if (wrap) wrap.classList.toggle("is-open", state.lettersOpen);
    if (letters) letters.classList.toggle("is-open", state.lettersOpen);
    document.querySelectorAll("[data-ltile]").forEach((el) => {
      el.setAttribute("aria-expanded", state.lettersOpen ? "true" : "false");
    });
    document.querySelectorAll(".cc-lt-num, .cc-lt-extra").forEach((el) => {
      el.setAttribute("aria-hidden", state.lettersOpen ? "false" : "true");
    });
    if (letters) updateLetterHint(letters);
    const after = wrap ? wrap.offsetHeight : 0;
    keepScrollAfterPaint(above ? Math.max(0, y + (after - before)) : y);
  }

  function letterBox(scroller) {
    return scroller.getBoundingClientRect();
  }

  function anchorLettersRight(scroller) {
    if (!scroller) return;
    const first = scroller.querySelector(".cc-ltile");
    if (!first) return;
    const tryVals = [0, scroller.scrollWidth, -(scroller.scrollWidth - scroller.clientWidth)];
    let best = 0;
    let bestGap = Infinity;
    tryVals.forEach((val) => {
      scroller.scrollLeft = val;
      const box = letterBox(scroller);
      const fr = first.getBoundingClientRect();
      const gap = Math.abs(box.right - fr.right);
      if (gap < bestGap) {
        bestGap = gap;
        best = scroller.scrollLeft;
      }
    });
    scroller.scrollLeft = best;
  }

  const LETTER_HINT_HTML = '<span class="cc-lt-hint" aria-hidden="true"><span class="cc-lt-chev">&lsaquo;</span></span>';

  function lettersOverflowLeft(scroller) {
    const tiles = scroller.querySelectorAll(".cc-ltile");
    if (!tiles.length || scroller.scrollWidth <= scroller.clientWidth + 2) return false;
    const box = letterBox(scroller);
    let leftmost = Infinity;
    tiles.forEach((tile) => {
      leftmost = Math.min(leftmost, tile.getBoundingClientRect().left);
    });
    return leftmost < box.left - 2;
  }

  function updateLetterHint(scroller) {
    const wrap = scroller && scroller.parentNode;
    if (!wrap || !wrap.classList) return;
    if (!scroller._ccHintDone && scroller._ccBase !== undefined &&
        Math.abs(scroller.scrollLeft - scroller._ccBase) >= 4) {
      scroller._ccHintDone = true;
    }
    wrap.classList.toggle("has-more", !scroller._ccHintDone && lettersOverflowLeft(scroller));
  }

  function bindLetterSlider() {
    const wrap = document.querySelector(".cc-letters-wrap");
    const scroller = wrap && wrap.querySelector(".cc-letters");
    if (!wrap || !scroller) return;
    const tiles = Array.from(scroller.querySelectorAll(".cc-ltile"));
    const cramped = tiles.some((tile) => tile.getBoundingClientRect().width < 90);
    if (tiles.length >= 6 || cramped) wrap.classList.add("is-slider");
    if (!wrap.querySelector(".cc-lt-hint")) wrap.insertAdjacentHTML("beforeend", LETTER_HINT_HTML);
    if (!wrap.classList.contains("is-slider")) return;
    if (scroller.getAttribute("data-bound") !== "1") {
      scroller.setAttribute("data-bound", "1");
      scroller.addEventListener("scroll", () => updateLetterHint(scroller), { passive: true });
    }
    anchorLettersRight(scroller);
    scroller._ccBase = scroller.scrollLeft;
    updateLetterHint(scroller);
  }

  function bindLettersUi() {
    document.querySelectorAll("[data-ltile]").forEach((tile) => {
      let down = null;
      tile.addEventListener("pointerdown", (e) => {
        down = { x: e.clientX, y: e.clientY, sl: tile.parentNode.scrollLeft };
      });
      tile.addEventListener("pointercancel", () => { down = null; });
      tile.addEventListener("click", () => {
        if (down) {
          const moved = Math.abs((tile.parentNode.scrollLeft) - down.sl) > 4;
          down = null;
          if (moved) return;
        }
        setLettersOpen(!state.lettersOpen);
      });
    });
    const info = $("cc-letters-info");
    if (info) {
      info.addEventListener("mouseenter", () => {
        if (window.innerWidth >= 1024) setLettersTip(true);
      });
      info.addEventListener("mouseleave", () => {
        if (window.innerWidth >= 1024 && document.activeElement !== info) setLettersTip(false);
      });
      info.addEventListener("focus", () => {
        if (info.matches(":focus-visible")) setLettersTip(true);
      });
      info.addEventListener("blur", () => setLettersTip(false));
      info.addEventListener("click", (e) => {
        if (window.innerWidth >= 1024) return;
        e.preventDefault();
        e.stopPropagation();
        setLettersTip(!state.lettersTipOpen);
      });
    }
    bindLetterSlider();
    requestAnimationFrame(() => bindLetterSlider());
  }

  async function occurrenceRefs(strong) {
    const occ = await occFor(strong);
    return (occ.v || []).map((id) => state.refs[id]).filter(Boolean);
  }

  function xrefButtonHtml(ref, strong, snippet) {
    return '<button type="button" class="cc-xref" data-verse="' + esc(ref) + '" data-strong="' + esc(strong) + '">' +
      '<span class="cc-xref-left"><span class="cc-xref-ref">' + esc(shortRef(ref)) + '</span>' +
      '<span class="cc-xref-q">"' + snippet + '"</span></span>' +
      '<span class="cc-chev" aria-hidden="true">&rsaquo;</span></button>';
  }

  async function occurrenceMarkup(strong, pack) {
    if (!strong) {
      return '<p class="cc-meaning-note">No Strong\'s number is stored for this word.</p>';
    }
    const all = await occurrenceRefs(strong);
    if (!state.versePack || state.fromRef !== pack.ref) return null;
    const ids = all.filter((ref) => ref !== state.fromRef);
    if (!ids.length) {
      return '<p class="cc-meaning-note">This wording is unique to this verse in the tagged text.</p>';
    }
    const shown = ids.slice(0, OCC_INLINE);
    const items = [];
    for (const ref of shown) {
      const shard = await bookShard(ref.split(".")[0], ref);
      if (!state.versePack || state.fromRef !== pack.ref) return null;
      const verse = shard.verses[ref] || {};
      const preview = cleanEnglish(verse.bsb || "");
      const snippet = xrefPreviewHtml(preview, verse.w || [], strong);
      items.push(xrefButtonHtml(ref, strong, snippet));
    }
    const remaining = ids.length - shown.length;
    if (remaining > 0) {
      items.push('<button type="button" class="cc-more" id="cc-occ-more" data-strong="' + esc(strong) + '">See ' +
        formatCount(remaining) + " more</button>");
    }
    return items.join("");
  }

  function lockPageForModal() {
    state.occModalScroll = pageScrollY();
    document.documentElement.classList.add("cc-occ-lock");
    document.body.classList.add("cc-occ-lock");
    document.body.style.top = "-" + state.occModalScroll + "px";
  }

  function unlockPageForModal() {
    const y = state.occModalScroll || 0;
    document.documentElement.classList.remove("cc-occ-lock");
    document.body.classList.remove("cc-occ-lock");
    document.body.style.top = "";
    window.scrollTo(0, y);
    restorePageScroll(y);
  }

  function closeOccModal() {
    if (!state.occModalOpen) return;
    const modal = $("cc-occ-modal");
    state.occModalOpen = false;
    state.occModalBusy = false;
    state.occModalSeq += 1;
    if (modal) modal.hidden = true;
    unlockPageForModal();
  }

  function ensureOccModal() {
    let modal = $("cc-occ-modal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "cc-occ-modal";
    modal.className = "cc-occ-modal";
    modal.hidden = true;
    modal.innerHTML =
      '<div class="cc-occ-backdrop" data-occ-close="1"></div>' +
      '<div class="cc-occ-dialog" role="dialog" aria-modal="true" aria-labelledby="cc-occ-title">' +
        '<div class="cc-occ-head">' +
          '<div class="cc-occ-head-copy">' +
            '<p class="cc-occ-kicker" id="cc-occ-kicker"></p>' +
            '<h2 class="cc-occ-title" id="cc-occ-title"></h2>' +
            '<p class="cc-occ-count" id="cc-occ-count"></p>' +
          "</div>" +
          '<button type="button" class="cc-occ-close" id="cc-occ-close" aria-label="Close">Close</button>' +
        "</div>" +
        '<div class="cc-occ-jump-wrap">' +
          '<label class="cc-occ-jump-label" for="cc-occ-jump">Filter by book</label>' +
          '<select class="cc-occ-jump" id="cc-occ-jump"></select>' +
        "</div>" +
        '<div class="cc-occ-scroll" id="cc-occ-scroll" tabindex="0"></div>' +
      "</div>";
    document.body.appendChild(modal);
    modal.addEventListener("click", (e) => {
      const closer = e.target.closest && e.target.closest("[data-occ-close], #cc-occ-close");
      if (closer) closeOccModal();
    });
    const scroller = modal.querySelector("#cc-occ-scroll");
    if (scroller) {
      scroller.addEventListener("scroll", () => {
        if (!state.occModalOpen) return;
        if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 240) {
          fillOccModalChunk();
        }
      }, { passive: true });
    }
    const jump = modal.querySelector("#cc-occ-jump");
    if (jump) {
      jump.addEventListener("change", () => filterOccModalBook(jump.value));
    }
    return modal;
  }

  function occModalBookCounts(refs) {
    const books = [];
    const counts = {};
    (refs || []).forEach((ref) => {
      const id = String(ref).split(".")[0];
      if (!id) return;
      if (!counts[id]) {
        counts[id] = 0;
        books.push(id);
      }
      counts[id] += 1;
    });
    return { books: books, counts: counts };
  }

  function occModalCountLabel(refs, book) {
    const n = (refs || []).length;
    const noun = n === 1 ? " verse" : " verses";
    if (book) return formatCount(n) + noun + " in " + bookDisplayName(book);
    return formatCount(n) + noun + " across the Bible";
  }

  function occModalOptionHtml(refs) {
    const info = occModalBookCounts(refs);
    return '<option value="">All books (' + formatCount((refs || []).length) + ")</option>" +
      info.books.map((id) =>
        '<option value="' + esc(id) + '">' + esc(bookDisplayName(id)) + " (" + formatCount(info.counts[id]) + ")</option>"
      ).join("");
  }

  function bindOccModalRows(rows) {
    (rows || []).forEach((btn) => {
      btn.addEventListener("click", () => {
        const ref = btn.getAttribute("data-verse");
        const hitStrong = btn.getAttribute("data-strong");
        closeOccModal();
        openFromXref(ref, hitStrong);
      });
    });
  }

  async function fillOccModalChunk() {
    if (!state.occModalOpen || state.occModalBusy) return;
    const refs = state.occModalRefs || [];
    if (state.occModalShown >= refs.length) return;
    const scroller = $("cc-occ-scroll");
    if (!scroller) return;
    const seq = state.occModalSeq;
    const strong = state.occModalStrong;
    const filteredBook = state.occModalBook || "";
    state.occModalBusy = true;
    const start = state.occModalShown;
    const end = Math.min(refs.length, start + OCC_CHUNK);
    const slice = refs.slice(start, end);
    const booksNeeded = [];
    slice.forEach((ref) => {
      const book = String(ref).split(".")[0];
      if (book && booksNeeded.indexOf(book) === -1) booksNeeded.push(book);
    });
    const shards = {};
    const missing = [];
    booksNeeded.forEach((book) => {
      const ready = readyBookShard(book);
      if (ready) shards[book] = ready;
      else missing.push(book);
    });
    try {
      let lastBook = start > 0 ? String(refs[start - 1]).split(".")[0] : "";
      const frag = document.createDocumentFragment();
      const newRows = [];
      slice.forEach((ref) => {
        const book = String(ref).split(".")[0];
        if (!filteredBook && book !== lastBook) {
          const heading = document.createElement("p");
          heading.className = "cc-occ-book";
          heading.id = "cc-occ-book-" + book;
          heading.textContent = bookDisplayName(book);
          frag.appendChild(heading);
          lastBook = book;
        }
        const snippet = occModalSnippet(shards[book], ref, strong);
        const row = document.createElement("button");
        row.type = "button";
        row.className = "cc-xref";
        row.setAttribute("data-verse", ref);
        row.setAttribute("data-strong", strong);
        row.innerHTML =
          '<span class="cc-xref-left"><span class="cc-xref-ref">' + esc(shortRef(ref)) + "</span>" +
          '<span class="cc-xref-q">' + (snippet ? '"' + snippet + '"' : "Loading verse.") + "</span></span>" +
          '<span class="cc-chev" aria-hidden="true">&rsaquo;</span>';
        frag.appendChild(row);
        newRows.push(row);
      });
      scroller.appendChild(frag);
      state.occModalShown = end;
      bindOccModalRows(newRows);
      if (missing.length) {
        await Promise.all(missing.map(async (book) => {
          shards[book] = await fullBookShard(book);
        }));
        if (seq !== state.occModalSeq || !state.occModalOpen) return;
        newRows.forEach((row) => {
          const ref = row.getAttribute("data-verse");
          const book = String(ref).split(".")[0];
          const snippet = occModalSnippet(shards[book], ref, strong);
          const q = row.querySelector(".cc-xref-q");
          if (q) q.innerHTML = snippet ? '"' + snippet + '"' : '""';
        });
      }
    } finally {
      if (seq === state.occModalSeq) state.occModalBusy = false;
    }
    if (seq === state.occModalSeq && state.occModalOpen &&
        scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 240) {
      fillOccModalChunk();
    }
  }

  async function filterOccModalBook(book) {
    if (!state.occModalOpen) return;
    const selected = book || "";
    const all = state.occModalAllRefs || [];
    const refs = selected ? all.filter((ref) => String(ref).split(".")[0] === selected) : all.slice();
    const scroller = $("cc-occ-scroll");
    const count = $("cc-occ-count");
    state.occModalSeq += 1;
    state.occModalBusy = false;
    state.occModalBook = selected;
    state.occModalRefs = refs;
    state.occModalShown = 0;
    if (count) count.textContent = occModalCountLabel(refs, selected);
    if (scroller) {
      scroller.innerHTML = "";
      scroller.scrollTop = 0;
    }
    if (selected) fullBookShard(selected).catch(() => {});
    await fillOccModalChunk();
  }

  async function openOccModal(strong) {
    if (!strong) return;
    const pack = state.versePack;
    const refs = await occurrenceRefs(strong);
    if (!state.versePack || (pack && state.fromRef !== pack.ref)) return;
    const modal = ensureOccModal();
    const lex = lexOf(strong);
    const lang = lex.lang || (strong.charAt(0) === "H" ? "heb" : "grc");
    const surface = plainHebrew(lex.l || strong);
    const title = $("cc-occ-title");
    const kicker = $("cc-occ-kicker");
    const count = $("cc-occ-count");
    const jump = $("cc-occ-jump");
    const scroller = $("cc-occ-scroll");
    if (kicker) kicker.textContent = (lang === "heb" ? "Hebrew" : "Greek") + " · " + strong;
    if (title) {
      title.textContent = surface;
      title.setAttribute("dir", lang === "heb" ? "rtl" : "ltr");
      title.classList.toggle("is-greek", lang !== "heb");
    }
    if (count) count.textContent = occModalCountLabel(refs, "");
    if (jump) {
      jump.innerHTML = occModalOptionHtml(refs);
      jump.value = "";
    }
    if (scroller) {
      scroller.innerHTML = "";
      scroller.scrollTop = 0;
    }
    state.occModalStrong = strong;
    state.occModalAllRefs = refs;
    state.occModalRefs = refs;
    state.occModalBook = "";
    state.occModalShown = 0;
    state.occModalBusy = false;
    state.occModalSeq += 1;
    lockPageForModal();
    state.occModalOpen = true;
    modal.hidden = false;
    const closeBtn = $("cc-occ-close");
    if (closeBtn && typeof closeBtn.focus === "function") closeBtn.focus({ preventScroll: true });
    await fillOccModalChunk();
  }

  function bindOccurrenceList() {
    const list = $("cc-occ-list");
    if (!list) return;
    list.querySelectorAll("[data-verse]").forEach((btn) => {
      btn.addEventListener("click", () => openFromXref(btn.getAttribute("data-verse"), btn.getAttribute("data-strong")));
    });
    const more = $("cc-occ-more");
    if (more) {
      more.addEventListener("click", (e) => {
        e.preventDefault();
        openOccModal(more.getAttribute("data-strong"));
      });
    }
  }

  async function renderSheet(opts) {
    const followWord = !!(opts && opts.followWord);
    const heldScroll = followWord ? 0 : pageScrollY();
    const sheet = $("cc-sheet");
    const body = $("cc-sheet-body");
    const pack = state.versePack;
    if (!sheet || !body || !pack || !state.sheetOpen || state.wordIndex < 0) {
      if (sheet) sheet.hidden = true;
      saveVerseSnapshot();
      return;
    }
    const oi = pack.align.assigned[state.wordIndex];
    const sample = (pack.verse.w || [])[oi] || [];
    const strong = sample[2] || "";
    const lex = lexOf(strong);
    const lang = lex.lang || (strong.charAt(0) === "H" ? "heb" : "grc");
    const surface = plainHebrew(sample[0] || lex.l || "");
    const phone = speakable(sample[1] || lex.x || lex.xp || "");
    const rows = lang === "heb" ? hebrewBreakdown(surface || lex.l) : greekLetters(sample[0] || lex.l);
    const wordCount = (pack.verse.w || []).length;
    const theme = THEME_WORD[wordCount] || "";
    const langWord = lang === "heb" ? "Hebrew" : "Greek";
    const count = lex.n || 0;
    const hold = document.documentElement.classList.contains("cc-boot-verse");
    let occInner = strong
      ? '<p class="cc-meaning-note">Loading other verses.</p>'
      : '<p class="cc-meaning-note">No Strong\'s number is stored for this word.</p>';
    if (hold && strong) {
      const built = await occurrenceMarkup(strong, pack);
      if (built == null || !state.versePack || state.fromRef !== pack.ref || !state.sheetOpen) return;
      occInner = built;
    }
    sheet.hidden = false;
    if (!isDesktop()) sheet.classList.toggle("is-full", state.sheetDetent === "full");
    else sheet.classList.remove("is-full");
    body.innerHTML =
      '<div class="cc-word-head"><div>' +
        '<div class="cc-orig-word' + (lang === "heb" ? "" : " is-greek") + '"' + (lang === "heb" ? ' dir="rtl"' : "") + ">" + esc(surface) + "</div>" +
        '<div class="cc-pron-row"><span class="cc-phonetic">' + esc(phone) + "</span>" +
        '<button type="button" class="cc-listen" id="cc-listen" aria-label="Listen">' +
          '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>' +
          "Listen</button></div></div>" +
        '<button type="button" class="cc-close" id="cc-close" aria-label="Close">×</button></div>' +
      '<p class="cc-meaning-hl">' + esc(headlineOf(strong, lex)) + "</p>" +
      '<p class="cc-meaning-note">' + esc(noteOf(strong, lex)) + "</p>" +
      '<div class="cc-rule"></div>' +
      (rows.length
        ? lettersHead(lang) + letterTiles(rows, lang === "heb", lang === "heb")
        : "") +
      (theme
        ? '<button type="button" class="cc-numline" id="cc-numline"><span class="cc-num-left"><span class="cc-num-badge">' +
          wordCount + '</span><span class="cc-num-txt">' + wordCount + " " + langWord + " words in " +
          esc(prettyRef(state.fromRef)) + '</span></span><span class="cc-num-right">' + esc(theme) + " &rsaquo;</span></button>"
        : "") +
      '<div class="cc-eyebrow-row"><span class="cc-eyebrow">WHERE ELSE IT SHOWS UP</span></div>' +
      '<div id="cc-occ-list">' + occInner + '</div>' +
      '<button type="button" class="cc-scholar" id="cc-scholar" aria-expanded="' + (state.scholarOpen ? "true" : "false") + '">' +
        "<span><strong>Scholar details</strong> · " + esc(strong) + " · " + esc(posLabel(lex, lang)) + " · " + count + "×</span>" +
        "<span aria-hidden=\"true\">" + (state.scholarOpen ? "⌃" : "⌄") + "</span></button>" +
      (state.scholarOpen ? scholarBody(strong, lex, sample, lang) : "");

    $("cc-close").addEventListener("click", () => {
      closeWordSheet();
    });
    $("cc-listen").addEventListener("click", () => speakWord(surface, phone, lang));
    const numBtn = $("cc-numline");
    if (numBtn) numBtn.addEventListener("click", () => openNumbers(wordCount));
    $("cc-scholar").addEventListener("click", () => {
      state.scholarOpen = !state.scholarOpen;
      renderSheet();
    });
    bindLettersUi();
    if (followWord) keepWordVisible();
    else keepScrollAfterPaint(heldScroll);
    requestAnimationFrame(() => revealSelectedWord());
    bindOccurrenceList();

    if (strong && !(hold && strong)) {
      const built = await occurrenceMarkup(strong, pack);
      if (built == null || !state.versePack || state.fromRef !== pack.ref) return;
      const list = $("cc-occ-list");
      if (!list) return;
      list.innerHTML = built;
      if (followWord) keepWordVisible();
      else keepScrollAfterPaint(heldScroll);
      requestAnimationFrame(() => revealSelectedWord());
      bindOccurrenceList();
    }
    saveVerseSnapshot();
  }

  function speakWord(surface, phone, lang) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phone || surface);
    utter.lang = lang === "heb" ? "he-IL" : "el-GR";
    const voices = window.speechSynthesis.getVoices() || [];
    const match = voices.find((v) => (v.lang || "").toLowerCase().indexOf(lang === "heb" ? "he" : "el") === 0);
    if (match) utter.voice = match;
    else {
      utter.lang = "en-US";
      utter.text = phone || surface;
    }
    window.speechSynthesis.speak(utter);
  }

  function closeWordSheet(fromHistory) {
    if (!state.sheetOpen && !fromHistory) return;
    const anchor = state.readingAnchor;
    state.sheetOpen = false;
    state.scholarOpen = false;
    state.lettersOpen = false;
    state.lettersTipOpen = false;
    state.sheetDetent = "half";
    closeOccModal();
    const sheet = $("cc-sheet");
    if (sheet) {
      sheet.hidden = true;
      sheet.classList.remove("is-full");
    }
    paintChapterState();
    renderWheel();
    syncChromeAway();
    if (anchor) keepAnchorAfterPaint(anchor);
    if (!fromHistory && state.sheetPushed) {
      state.sheetPushed = false;
      history.back();
      return;
    }
    state.sheetPushed = false;
    syncVerseRoute();
  }

  function closedVerseRoute() {
    const route = verseRoute();
    route.s = 0;
    route.strong = "";
    return route;
  }

  function seedClosedHistory() {
    const route = closedVerseRoute();
    const cur = history.state && history.state.cc ? history.state : null;
    const depthNow = cur ? (cur.depth || 0) : 0;
    state.applyingHash = true;
    history.replaceState({ cc: 1, depth: depthNow, route: route }, "", pageUrl(routeToHash(route)));
    setTimeout(() => { state.applyingHash = false; }, 0);
  }

  function pushSheetHistory() {
    if (state.sheetPushed) {
      syncVerseRoute();
      return;
    }
    const cur = history.state && history.state.cc ? history.state : null;
    const depthNow = cur ? (cur.depth || 0) : 0;
    const route = verseRoute();
    state.applyingHash = true;
    history.pushState({ cc: 1, depth: depthNow + 1, route: route, sheet: 1 }, "", pageUrl(routeToHash(route)));
    state.sheetPushed = true;
    setTimeout(() => { state.applyingHash = false; }, 0);
  }

  async function activateVerse(ref, opts) {
    opts = opts || {};
    if (!ref || !state.shardVerses || !state.shardVerses[ref]) return;
    const same = ref === state.fromRef && state.versePack && state.versePack.ref === ref;
    const verse = state.shardVerses[ref];
    const pack = packForVerse(ref, verse);
    state.fromRef = ref;
    state.versePack = pack;
    if (typeof opts.i === "number" && opts.i >= 0 && pack.align.words.length) {
      state.wordIndex = Math.min(opts.i, pack.align.words.length - 1);
    } else if (opts.strong) {
      const hits = strongHitTokens(pack.align.tokens, verse.w || [], opts.strong);
      let hit = pack.align.words.findIndex((word) => hits[word.i]);
      if (hit === -1) {
        hit = pack.align.assigned.findIndex((oi) => verse.w[oi] && verse.w[oi][2] === opts.strong);
      }
      state.wordIndex = hit !== -1 ? hit : firstContentIndex(pack);
    } else if (!same || opts.resetWord) {
      state.wordIndex = firstContentIndex(pack);
    }
    if (opts.sheet) {
      if (!state.sheetOpen) state.readingAnchor = captureAnchor(ref);
      state.sheetOpen = true;
    }
    syncChromeAway();
    paintChapterState();
    if (opts.wash) setVerseWash(ref, true);
    renderWheel();
    if (state.sheetOpen) {
      await renderSheet({ followWord: !!opts.followWord });
      if (opts.followWord) keepWordVisible();
      else scrollVerseToPlace(ref, "sheet");
      if (opts.pushSheet) pushSheetHistory();
      else syncVerseRoute();
    } else {
      syncVerseRoute();
    }
    saveVerseSnapshot();
  }

  function selectWord(index, openSheet, haptic) {
    const pack = state.versePack;
    if (!pack) return;
    const max = pack.align.words.length - 1;
    const nextIndex = Math.max(0, Math.min(max, index));
    const changed = nextIndex !== state.wordIndex;
    if (changed) {
      state.lettersOpen = false;
      state.lettersTipOpen = false;
      closeOccModal();
    }
    const opening = openSheet && !state.sheetOpen;
    if (opening) {
      state.readingAnchor = captureAnchor();
      state.sheetDetent = "half";
    }
    state.wordIndex = nextIndex;
    if (openSheet) state.sheetOpen = true;
    paintChapterState();
    setVerseWash(state.fromRef, false);
    renderWheel();
    syncChromeAway();
    renderSheet({ followWord: true });
    keepWordVisible();
    if (opening) pushSheetHistory();
    else syncVerseRoute();
    if (changed && haptic) hapticTick();
  }

  function selectTranslation(id, haptic) {
    const pack = state.versePack;
    if (!pack || !id) return;
    const ids = availableTranslations(pack.verse);
    if (ids.indexOf(id) === -1) return;
    const changed = id !== state.translation;
    if (!changed) return;
    if (id !== "bsb") pauseChapterAudio();
    const anchor = captureAnchor();
    state.translation = id;
    state.chapterPacks = {};
    renderChapter();
    const verse = state.shardVerses && state.shardVerses[state.fromRef];
    if (verse) state.versePack = packForVerse(state.fromRef, verse);
    realignVerse();
    paintChapterState();
    setVerseWash(state.fromRef, false);
    renderWheel();
    renderHdrTrans();
    if (state.sheetOpen) renderSheet();
    keepAnchorAfterPaint(anchor);
    syncVerseRoute();
    if (haptic) hapticTick();
  }

  function wheelStep(dir, haptic) {
    if (!state.versePack) return;
    if (!state.sheetOpen) {
      const ids = availableTranslations(state.versePack.verse);
      const idx = translationIndex();
      const next = ids[Math.max(0, Math.min(ids.length - 1, idx + dir))];
      selectTranslation(next, haptic);
      return;
    }
    const nextIndex = state.wordIndex + dir;
    const max = state.versePack.align.words.length - 1;
    if (nextIndex >= 0 && nextIndex <= max) {
      selectWord(nextIndex, true, haptic);
      return;
    }
    const neighbor = neighborVerse(state.fromRef, dir);
    if (!neighbor || chapterId(neighbor) !== chapterId(state.fromRef)) return;
    const verse = state.shardVerses && state.shardVerses[neighbor];
    if (!verse) return;
    const pack = packForVerse(neighbor, verse);
    const word = dir > 0 ? 0 : Math.max(0, pack.align.words.length - 1);
    activateVerse(neighbor, { sheet: true, i: word, followWord: true, wash: true });
    if (haptic) hapticTick();
  }

  function setChapterHeader(ref) {
    const btn = $("cc-verse-ref");
    if (!btn) return;
    btn.innerHTML = esc(headerRef(ref)) + ' <span class="cc-ref-caret" aria-hidden="true">&#8964;</span>';
  }

  async function openVerse(ref, preferStrong, opts) {
    if (!ref) return;
    opts = opts || {};
    const seq = ++state.navSeq;
    const book = ref.split(".")[0];
    const nextChapter = chapterId(ref);
    const sameChapter = state.view === "verse" && state.chapterKey === nextChapter && state.shardVerses;
    if (!sameChapter && !document.documentElement.classList.contains("cc-boot-verse")) {
      setStatus("Loading chapter.", true);
    }
    const shard = sameChapter ? { verses: state.shardVerses } : await fullBookShard(book);
    if (seq !== state.navSeq) return;
    const verse = shard && shard.verses ? shard.verses[ref] : null;
    if (!verse) {
      setStatus("No verse found for " + prettyRef(ref) + ".");
      if (document.documentElement.classList.contains("cc-boot-verse") || document.documentElement.classList.contains("cc-boot-sub")) {
        abortBootToHome();
      }
      return;
    }
    if (opts.t) state.translation = opts.t;
    if (state.translation !== "bsb") pauseChapterAudio();
    const ids = availableTranslations(verse);
    if (ids.indexOf(state.translation) === -1) state.translation = ids[0];
    if (!sameChapter) state.chapterPacks = {};
    state.shardVerses = shard.verses;
    state.chapterKey = nextChapter;
    const pack = packForVerse(ref, verse);
    state.versePack = pack;
    state.fromRef = ref;
    state.view = "verse";
    const wantSheet = opts.s === 0 ? false : !!(preferStrong || opts.strong || (typeof opts.i === "number" && opts.i >= 0) || opts.s === 1);
    const openingSheet = wantSheet && !state.sheetOpen;
    state.sheetOpen = wantSheet;
    state.scholarOpen = false;
    state.lettersOpen = false;
    state.lettersTipOpen = false;
    closeOccModal();
    closePicker();
    let start = firstContentIndex(pack);
    const strong = preferStrong || opts.strong || "";
    if (strong) {
      const hits = strongHitTokens(pack.align.tokens, verse.w || [], strong);
      let hit = pack.align.words.findIndex((word) => hits[word.i]);
      if (hit === -1) {
        hit = pack.align.assigned.findIndex((oi) => verse.w[oi] && verse.w[oi][2] === strong);
      }
      if (hit !== -1) start = hit;
    }
    if (typeof opts.i === "number" && opts.i >= 0 && pack.align.words.length) {
      start = Math.min(opts.i, pack.align.words.length - 1);
    }
    state.wordIndex = start;
    state.trail = Array.isArray(opts.trail) ? copyTrail(opts.trail).slice(0, 8) : [];
    document.body.classList.add("cc-verse-mode");
    document.body.classList.remove("cc-sub-mode");
    $("cc-home").hidden = true;
    $("cc-sub").hidden = true;
    $("cc-verse").hidden = false;
    $("cc-hdr-land").hidden = false;
    $("cc-hdr-verse").hidden = false;
    renderTrail();
    $("cc-wheel").hidden = false;
    $("cc-foot").hidden = false;
    setChapterHeader(ref);
    setHeaderAway(false);
    syncChromeAway();
    if (!sameChapter) {
      const resume = state.audioWantPlay;
      prepareChapterAudio(book, Number(nextChapter.split(".")[1])).then((ready) => {
        if (resume && ready) playChapterAudio();
      });
    }
    if (!sameChapter) {
      if (wantSheet) seedClosedHistory();
      else commitRoute(verseRoute(strong));
      renderChapter();
    } else {
      paintChapterState();
    }
    renderWheel();
    renderHdrTrans();
    if (seq !== state.navSeq) return;
    if (state.sheetOpen) {
      await renderSheet();
    } else {
      const sheet = $("cc-sheet");
      if (sheet) {
        sheet.hidden = true;
        sheet.classList.remove("is-full");
      }
    }
    if (seq !== state.navSeq) return;
    setStatus("");
    syncStackHeight();
    if (opts.place === "start") {
      holdHeader();
      window.scrollTo(0, 0);
      requestAnimationFrame(() => {
        holdHeader();
        window.scrollTo(0, 0);
      });
    } else {
      scrollVerseToPlace(ref, "read");
    }
    setVerseWash(ref, true);
    if (state.sheetOpen) {
      if (openingSheet) pushSheetHistory();
      else syncVerseRoute();
    } else {
      state.sheetPushed = false;
      syncVerseRoute();
    }
    const settlePlace = () => {
      if (opts.place === "start") return;
      scrollVerseToPlace(ref, "read");
      if (state.sheetOpen && openingSheet) {
        revealSelectedWord();
        state.readingAnchor = captureAnchor(ref);
      }
    };
    requestAnimationFrame(() => {
      settlePlace();
      requestAnimationFrame(settlePlace);
    });
    if (state.sheetOpen && openingSheet) scheduleSelectedWordReveal();
    saveVerseSnapshot();
    clearBoot();
  }

  function currentCrumb() {
    if (state.view !== "verse" || !state.fromRef) return null;
    const hist = history.state && history.state.cc ? history.state : null;
    const pack = state.versePack;
    let strong = "";
    if (pack && state.wordIndex >= 0) {
      const oi = pack.align.assigned[state.wordIndex];
      const sample = (pack.verse.w || [])[oi] || [];
      strong = sample[2] || "";
    }
    const crumb = {
      ref: state.fromRef,
      i: state.wordIndex >= 0 ? state.wordIndex : 0,
      t: state.translation,
      strong: strong,
    };
    if (hist && typeof hist.depth === "number") crumb.depth = hist.depth;
    return crumb;
  }

  function jumpCrumb(index) {
    const crumb = (state.trail || [])[index];
    if (!crumb || !crumb.ref) return;
    const hist = history.state && history.state.cc ? history.state : null;
    const depthNow = hist && typeof hist.depth === "number" ? hist.depth : 0;
    if (typeof crumb.depth === "number" && crumb.depth >= 0 && crumb.depth < depthNow) {
      const steps = depthNow - crumb.depth;
      if (steps >= 1 && steps <= 20) {
        history.go(-steps);
        return;
      }
    }
    openVerse(crumb.ref, crumb.strong || "", {
      i: crumb.i,
      t: crumb.t || state.translation,
      s: 1,
      trail: copyTrail(state.trail).slice(0, index),
    });
  }

  function openFromXref(ref, strong) {
    if (!ref || ref === state.fromRef) return;
    const existing = (state.trail || []).findIndex((crumb) => crumb.ref === ref);
    if (existing !== -1) {
      jumpCrumb(existing);
      return;
    }
    const trail = copyTrail(state.trail);
    const crumb = currentCrumb();
    if (crumb) trail.push(crumb);
    openVerse(ref, strong || "", { trail: trail.slice(0, 8) });
  }

  function fillLetters() {
    const base = state.letters.filter((r) => String(r.n).indexOf("sofit") === -1);
    return base.map((r) => {
      const name = LETTER_NAME[r.n] || r.n;
      const meaning = [r.o, r.t].filter(Boolean).join(", ");
      return '<div class="cc-letter-row"><span class="cc-letter-glyph" dir="rtl">' + esc(r.l) + "</span>" +
        '<span><p class="cc-letter-name">' + esc(name) + '</p><p class="cc-letter-note">' + esc(meaning) + "</p></span>" +
        '<span class="cc-letter-val">' + r.v + "</span></div>";
    }).join("");
  }

  function numberThemeHeadline(n) {
    if (THEME_WORD[n]) return THEME_WORD[n];
    const raw = String((state.themes || {})[String(n)] || "").trim();
    const match = raw.match(/points to\s+(.+?)\.?$/i);
    const text = match ? match[1].trim() : raw.replace(/\.$/, "");
    if (!text) return "Number " + n;
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function fillNumbers() {
    const items = state.numbers.items || {};
    return Object.keys(items).sort((a, b) => Number(a) - Number(b)).map((k) => {
      const it = items[k];
      const note = ((it.patterns || [])[0] || {}).note || "";
      return '<button type="button" class="cc-num-row" data-num="' + esc(k) + '">' +
        '<span class="cc-num-n">' + k + "</span><span><p class=\"cc-num-theme\">" + esc(numberThemeHeadline(k)) +
        "</p>" + (note ? '<p class="cc-num-note">' + esc(note) + "</p>" : "") + "</span></button>";
    }).join("");
  }

  function openLetters() {
    showSub("Hebrew Alphabet", fillLetters() || "<p>Loading letters.</p>");
    commitRoute({ view: "letters" });
  }

  async function openNumbers(focus) {
    showSub("Biblical Numbers", fillNumbers() || "<p>Loading numbers.</p>");
    $("cc-sub-body").querySelectorAll("[data-num]").forEach((btn) => {
      btn.addEventListener("click", () => openNumberDetail(btn.getAttribute("data-num")));
    });
    commitRoute({ view: "numbers" });
    if (focus) openNumberDetail(String(focus));
  }

  async function openNumberDetail(n) {
    const item = (state.numbers.items || {})[String(n)];
    if (!item) {
      await runSearch(String(n));
      return;
    }
    const patterns = (item.patterns || []).map((p) =>
      '<button type="button" class="cc-hit-row" data-verse="' + esc(p.ref) + '"><span class="cc-hit-copy">' +
      '<span class="cc-hit-ref">' + esc(prettyRef(p.ref)) + '</span><span class="cc-hit-preview">' + esc(p.note) +
      "</span></span><span class=\"cc-chev\">&rsaquo;</span></button>"
    ).join("");
    showSub("Number " + n, '<p class="cc-meaning-note">' + esc(numberThemeHeadline(n)) + "</p>" + patterns);
    $("cc-sub-body").querySelectorAll("[data-verse]").forEach((btn) => {
      btn.addEventListener("click", () => openVerse(btn.getAttribute("data-verse")));
    });
    commitRoute({ view: "number", num: String(n) });
  }

  function addXlit(raw, strong) {
    const key = searchKey(raw);
    if (!key || !strong) return;
    if (!state.xlitIndex[key]) state.xlitIndex[key] = [];
    if (state.xlitIndex[key].indexOf(strong) === -1) state.xlitIndex[key].push(strong);
  }

  function buildSearchIndex() {
    state.xlitIndex = {};
    const forms = state.orig.forms || {};
    const lemmas = state.orig.lemmas || {};
    Object.keys(forms).forEach((form) => {
      (forms[form] || []).forEach((s) => addXlit(form, s));
    });
    Object.keys(lemmas).forEach((lemma) => {
      (lemmas[lemma] || []).forEach((s) => addXlit(lemma, s));
    });
    Object.keys(state.lexicon || {}).forEach((strong) => {
      const lex = state.lexicon[strong] || {};
      addXlit(lex.x, strong);
      addXlit(lex.xp, strong);
      addXlit(strong, strong);
    });
    state.xlitKeys = Object.keys(state.xlitIndex).sort();
    state.englishKeys = Object.keys(state.english || {}).sort();
    state.searchReady = true;
  }

  function prefixKeys(keys, prefix, limit) {
    if (!prefix) return [];
    let lo = 0;
    let hi = keys.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (keys[mid] < prefix) lo = mid + 1;
      else hi = mid;
    }
    const out = [];
    for (let i = lo; i < keys.length && out.length < limit; i++) {
      if (keys[i].indexOf(prefix) !== 0) break;
      out.push(keys[i]);
    }
    return out;
  }

  function suggestFor(q) {
    const raw = String(q || "").trim();
    const key = searchKey(raw);
    const lower = raw.toLowerCase();
    const items = [];
    const seen = {};
    const push = (query, label) => {
      if (!query || seen[query] || items.length >= 8) return;
      seen[query] = true;
      items.push({ q: query, label: label });
    };
    if (!raw) return items;
    const chapterGuess = parseQueryChapter(raw);
    if (chapterGuess) push(raw, bookDisplayName(chapterGuess.book) + " " + chapterGuess.chapter);
    const verseGuess = parseQueryRef(raw);
    if (verseGuess) push(raw, prettyRef(verseGuess));
    (state.books || []).forEach((b) => {
      const name = bookDisplayName(b.id);
      const hay = [name, bookAbbr(b.id), b.id].concat(b.aliases || []).join(" ").toLowerCase();
      if (hay.indexOf(lower) !== -1) push(name, name);
    });
    if (state.searchReady && key) {
      prefixKeys(state.englishKeys, lower, 6).forEach((word) => push(word, word));
      const strongish = /^[gh]\d/i.test(raw) || /[\u0370-\u03ff\u0590-\u05ff]/.test(raw) || key.length >= 4;
      if (strongish) {
        (state.xlitIndex[key] || []).forEach((s) => {
          const lex = lexOf(s);
          push(s, (speakable(xlitOf(lex)) || s) + " · " + s);
        });
        prefixKeys(state.xlitKeys, key, 16).forEach((k) => {
          (state.xlitIndex[k] || []).forEach((s) => push(s, s));
        });
      }
    }
    if (/^\d+$/.test(raw) && state.numbers.items && state.numbers.items[raw]) push(raw, "Number " + raw);
    return items.slice(0, 8);
  }

  let suggestTimer = 0;
  function hideSuggest() {
    clearTimeout(suggestTimer);
    const box = $("cc-suggest");
    document.body.classList.remove("cc-suggest-open");
    if (!box) return;
    box.hidden = true;
    box.innerHTML = "";
  }

  function renderSuggest(q) {
    const box = $("cc-suggest");
    if (!box) return;
    const items = suggestFor(q);
    if (!String(q || "").trim() || !items.length) {
      hideSuggest();
      return;
    }
    box.hidden = false;
    document.body.classList.add("cc-suggest-open");
    box.innerHTML = items.map((item, i) =>
      '<button type="button" class="cc-suggest-item" role="option" id="cc-sug-' + i +
      '" data-suggest="' + esc(item.q) + '">' + esc(item.label) + "</button>"
    ).join("");
    box.querySelectorAll("[data-suggest]").forEach((btn) => {
      btn.addEventListener("mousedown", (e) => e.preventDefault());
      btn.addEventListener("click", () => {
        hideSuggest();
        runSearch(btn.getAttribute("data-suggest"));
      });
    });
  }

  async function settleStatus(started) {
    const wait = Math.max(0, 180 - (Date.now() - started));
    if (wait) await new Promise((r) => setTimeout(r, wait));
    setStatus("");
  }

  async function waitUntil(check) {
    if (check()) return;
    setStatus("Searching.", true);
    const start = Date.now();
    while (!check() && Date.now() - start < 20000) {
      await new Promise((r) => setTimeout(r, 40));
    }
  }

  async function waitForBooks() {
    await waitUntil(() => state.booksReady);
  }

  async function waitForSearch() {
    await waitUntil(() => state.searchReady && state.booksReady);
  }

  async function showEnglishHits(word) {
    const ids = state.english[word] || [];
    if (!ids.length) return false;
    const refs = ids.slice(0, 40).map((id) => state.refs[id]).filter(Boolean);
    const rows = [];
    for (const ref of refs) {
      const shard = await bookShard(ref.split(".")[0], ref);
      const verse = shard.verses[ref] || {};
      rows.push('<button type="button" class="cc-hit-row" data-verse="' + esc(ref) + '"><span class="cc-hit-copy">' +
        '<span class="cc-hit-ref">' + esc(prettyRef(ref)) + '</span><span class="cc-hit-preview">' +
        esc(cleanEnglish(verse.bsb || "")) + "</span></span><span class=\"cc-chev\">&rsaquo;</span></button>");
    }
    showSub(word, rows.join("") + (ids.length > 40 ? '<p class="cc-meaning-note">Showing the first 40 verses.</p>' : ""));
    $("cc-sub-body").querySelectorAll("[data-verse]").forEach((btn) => {
      btn.addEventListener("click", () => openVerse(btn.getAttribute("data-verse")));
    });
    commitRoute({ view: "search", q: word });
    return true;
  }

  async function openStrong(strong) {
    const occ = await occFor(strong);
    const first = (occ.v || []).map((id) => state.refs[id]).filter(Boolean)[0];
    if (first) {
      await openVerse(first, strong);
      return;
    }
    showSub(strong, "<p>No tagged verses are stored for this word.</p>");
    commitRoute({ view: "search", q: strong });
  }

  async function runSearch(q) {
    q = String(q || "").trim();
    if (!q) return;
    hideSuggest();
    $("cc-q").value = q;
    setStatus("Searching.", true);
    const started = Date.now();
    try {
      if (!state.booksReady) await waitForBooks();
      const ref = parseQueryRef(q);
      if (ref) { await openVerse(ref); await settleStatus(started); return; }
      const chapter = parseQueryChapter(q);
      if (chapter) { openChapter(chapter.book, chapter.chapter); await settleStatus(started); return; }
      const bookOnly = findBook(q);
      if (bookOnly) { openBook(bookOnly.id); await settleStatus(started); return; }
      await waitForSearch();
      const strong = parseStrong(q);
      if (strong && state.lexicon[strong]) { await openStrong(strong); await settleStatus(started); return; }
      if (/^\d+$/.test(q)) { await openNumbers(q); await settleStatus(started); return; }
      const key = searchKey(q);
      const origHits = state.xlitIndex[key] || [];
      if (origHits.length === 1) { await openStrong(origHits[0]); await settleStatus(started); return; }
      if (origHits.length > 1) {
        showSub("Original-language matches", origHits.slice(0, 20).map((s) => {
          const lex = lexOf(s);
          return '<button type="button" class="cc-hit-row" data-strong="' + esc(s) + '"><span class="cc-hit-copy">' +
            '<span class="cc-hit-ref">' + esc(s) + '</span><span class="cc-hit-preview">' + esc(lex.l || "") +
            " · " + esc(speakable(xlitOf(lex))) + "</span></span><span class=\"cc-chev\">&rsaquo;</span></button>";
        }).join(""));
        $("cc-sub-body").querySelectorAll("[data-strong]").forEach((btn) => {
          btn.addEventListener("click", () => openStrong(btn.getAttribute("data-strong")));
        });
        commitRoute({ view: "search", q: q });
        await settleStatus(started);
        return;
      }
      if (await showEnglishHits(q.toLowerCase())) { await settleStatus(started); return; }
      showSub("No match", "<p>Nothing matched \"" + esc(q) + "\". Try a verse, a book and chapter, a Strong's number, or a Hebrew or Greek word.</p>");
      commitRoute({ view: "search", q: q });
      await settleStatus(started);
    } catch (err) {
      console.error(err);
      setStatus("The search could not finish. Reload the page and try again.");
    }
  }

  function goBack() {
    const st = history.state;
    if (st && st.cc && st.depth > 0) {
      history.back();
      return;
    }
    withHistoryWrite("replace", () => showHome());
  }

  function leaveReader() {
    closeOccModal();
    closePicker();
    closeAudioMenu();
    stopChapterAudio(true);
    state.sheetOpen = false;
    state.sheetPushed = false;
    withHistoryWrite("replace", () => showHome());
    keepScrollAfterPaint(0);
  }

  async function applyVerseRouteInPlace(route) {
    closeOccModal();
    const closing = state.sheetOpen && route.s === 0;
    const anchor = closing ? state.readingAnchor : captureAnchor(route.ref || state.fromRef);
    if (route.t && route.t !== state.translation) {
      if (route.t !== "bsb") pauseChapterAudio();
      state.translation = route.t;
      state.chapterPacks = {};
      renderChapter();
    }
    const ref = route.ref || state.fromRef;
    const verse = state.shardVerses && state.shardVerses[ref];
    if (verse) {
      state.fromRef = ref;
      state.versePack = packForVerse(ref, verse);
    }
    const ids = availableTranslations(state.versePack && state.versePack.verse);
    if (ids.indexOf(state.translation) === -1) state.translation = ids[0];
    realignVerse();
    if (typeof route.i === "number" && route.i >= 0 && state.versePack.align.words.length) {
      state.wordIndex = Math.min(route.i, state.versePack.align.words.length - 1);
    } else if (route.strong) {
      const hits = strongHitTokens(state.versePack.align.tokens, state.versePack.verse.w || [], route.strong);
      let hit = state.versePack.align.words.findIndex((word) => hits[word.i]);
      if (hit === -1) {
        hit = state.versePack.align.assigned.findIndex((oi) => state.versePack.verse.w[oi] && state.versePack.verse.w[oi][2] === route.strong);
      }
      if (hit !== -1) state.wordIndex = hit;
    }
    if (Array.isArray(route.trail)) state.trail = copyTrail(route.trail).slice(0, 8);
    setChapterHeader(state.fromRef);
    renderTrail();
    if (route.s === 0) {
      closeWordSheet(true);
      keepAnchorAfterPaint(anchor);
      return;
    }
    state.sheetOpen = true;
    syncChromeAway();
    paintChapterState();
    setVerseWash(state.fromRef, false);
    renderWheel();
    await renderSheet();
    keepAnchorAfterPaint(anchor);
  }

  async function restoreRoute(route) {
    route = route || { view: "home" };
    state.navSeq += 1;
    return withHistoryWrite("none", async () => {
      if (route.view === "book" && route.book) {
        openBook(route.book);
        return;
      }
      if (route.view === "chapter" && route.book) {
        const first = firstVerseOf(route.book, Number(route.chapter));
        if (first) await openVerse(first, "", { s: 0, place: "start" });
        return;
      }
      if (route.view === "verse" && route.ref) {
        if (state.view === "verse" && chapterId(state.fromRef) === chapterId(route.ref) && state.shardVerses) {
          if (state.fromRef === route.ref && state.versePack && state.versePack.ref === route.ref) {
            await applyVerseRouteInPlace(route);
            return;
          }
          await openVerse(route.ref, route.strong || "", route);
          return;
        }
        await openVerse(route.ref, route.strong || "", route);
        return;
      }
      if (route.view === "letters") {
        openLetters();
        return;
      }
      if (route.view === "numbers") {
        await openNumbers();
        return;
      }
      if (route.view === "number" && route.num) {
        await openNumbers();
        openNumberDetail(route.num);
        return;
      }
      if (route.view === "search" && route.q) {
        await runSearch(route.q);
        return;
      }
      showHome();
    });
  }

  async function boot() {
    const away = document.documentElement.classList.contains("cc-boot-verse")
      || document.documentElement.classList.contains("cc-boot-sub");
    try {
      purgeStaleStore();
      if (!away) setStatus("Loading the concordance.", true);
      const booksP = loadJSON("/books.json");
      const lettersP = loadJSON("/letters.json");
      const numbersP = loadJSON("/numbers.json");
      const themesP = loadJSON("/number_themes.json");
      const lexiconP = loadJSON("/lexicon.json");
      const origP = loadJSON("/orig.json");
      const englishP = loadJSON("/english.json");
      const explainersP = loadJSON("/word_explainers.json");

      const books = await booksP;
      state.books = books.books || [];
      state.refs = books.refs || [];
      buildVerseIndex();
      state.booksReady = true;
      renderIndex();
      setStatus("");

      const hash = currentHash();
      const params = new URLSearchParams(location.search);
      const startRoute = params.get("q")
        ? { view: "search", q: params.get("q") }
        : hashToRoute(hash);
      const verseBoot = document.documentElement.classList.contains("cc-boot-verse") && !params.get("q");
      history.replaceState({ cc: 1, depth: 0, route: startRoute.view === "search" ? { view: "home" } : startRoute }, "", pageUrl(hash));
      if (verseBoot && hash) {
        await withHistoryWrite("replace", async () => {
          await restoreRoute(hashToRoute(hash));
        });
      }

      const [letters, numbers, themes, lexicon, orig, english, explainers] = await Promise.all([
        lettersP, numbersP, themesP, lexiconP, origP, englishP, explainersP,
      ]);
      state.letters = letters.letters || [];
      state.letterMap = {};
      state.letters.forEach((r) => { state.letterMap[r.l] = r; });
      state.numbers = numbers;
      state.themes = themes.items || {};
      state.lexicon = lexicon.entries || {};
      state.orig = orig;
      state.english = english.index || {};
      state.explainers = explainers.entries || {};
      buildSearchIndex();

      if (verseBoot && state.sheetOpen) {
        await renderSheet();
        scheduleSelectedWordReveal();
      }
      else if (!verseBoot) {
        await withHistoryWrite("replace", async () => {
          if (params.get("q")) await runSearch(params.get("q"));
          else if (state.pendingSearch) await runSearch(state.pendingSearch);
          else if (hash) await restoreRoute(hashToRoute(hash));
        });
      }
      clearBoot();
    } catch (err) {
      console.error(err);
      document.body.classList.remove("cc-verse-mode", "cc-sub-mode");
      const home = $("cc-home");
      if (home) home.hidden = false;
      const verse = $("cc-verse");
      if (verse) verse.hidden = true;
      const hdr = $("cc-hdr-verse");
      if (hdr) hdr.hidden = true;
      const sub = $("cc-sub");
      if (sub) sub.hidden = true;
      const wheel = $("cc-wheel");
      if (wheel) wheel.hidden = true;
      clearBoot();
      setStatus("The concordance tables could not load.");
    }
  }

  $("cc-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = String($("cc-q").value || "").trim();
    hideSuggest();
    if (!q) {
      showHome();
      return;
    }
    setStatus("Searching.", true);
    runSearch(q);
  });

  (function bindTypeahead() {
    const input = $("cc-q");
    if (!input) return;
    let active = -1;
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", "cc-suggest");
    input.addEventListener("input", () => {
      clearTimeout(suggestTimer);
      suggestTimer = setTimeout(() => {
        active = -1;
        renderSuggest(input.value);
      }, 40);
    });
    input.addEventListener("keydown", (e) => {
      const box = $("cc-suggest");
      const opts = box && !box.hidden ? Array.from(box.querySelectorAll("[data-suggest]")) : [];
      if (e.key === "Escape") {
        hideSuggest();
        return;
      }
      if (!opts.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        active = e.key === "ArrowDown"
          ? (active + 1) % opts.length
          : (active - 1 + opts.length) % opts.length;
        opts.forEach((el, i) => el.classList.toggle("is-active", i === active));
      } else if (e.key === "Enter" && active >= 0 && opts[active]) {
        e.preventDefault();
        hideSuggest();
        runSearch(opts[active].getAttribute("data-suggest"));
      }
    });
    input.addEventListener("blur", () => { setTimeout(hideSuggest, 120); });
  })();

  document.addEventListener("click", (e) => {
    if (!(e.target.closest && e.target.closest(".cc-search"))) hideSuggest();
    if (state.lettersTipOpen && !(e.target.closest && (e.target.closest("#cc-letters-info") || e.target.closest("#cc-letters-tip")))) {
      setLettersTip(false);
    }
  });

  $("cc-testament").querySelectorAll("[data-testament]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.testament = btn.getAttribute("data-testament") || "OT";
      state.openSection = "";
      $("cc-testament").querySelectorAll("[data-testament]").forEach((b) => {
        const on = b.getAttribute("data-testament") === state.testament;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      renderIndex();
    });
  });

  $("cc-open-letters").addEventListener("click", openLetters);
  $("cc-open-numbers").addEventListener("click", () => openNumbers());
  const crumbNav = $("cc-crumbs");
  if (crumbNav) {
    crumbNav.addEventListener("click", (e) => {
      const btn = e.target.closest && e.target.closest("[data-crumb]");
      if (!btn) return;
      jumpCrumb(Number(btn.getAttribute("data-crumb")));
    });
  }

  $("cc-back").addEventListener("click", leaveReader);
  $("cc-sub-back").addEventListener("click", goBack);
  $("cc-verse-ref").addEventListener("click", () => {
    if (state.view === "verse") openPicker();
  });
  $("cc-wheel-prev").addEventListener("click", () => wheelStep(-1, true));
  $("cc-wheel-next").addEventListener("click", () => wheelStep(1, true));

  const chapterRoot = $("cc-chapter");
  if (chapterRoot) {
    chapterRoot.addEventListener("click", (e) => {
      const vn = e.target.closest && e.target.closest("[data-vn]");
      if (vn) {
        const ref = vn.getAttribute("data-vn");
        if (state.sheetOpen) closeWordSheet();
        activateVerse(ref, { sheet: false, wash: true });
        return;
      }
      const word = e.target.closest && e.target.closest("[data-wi]");
      if (word) {
        const ref = word.getAttribute("data-verse");
        const wi = Number(word.getAttribute("data-wi"));
        if (ref !== state.fromRef) {
          activateVerse(ref, { sheet: true, i: wi, followWord: true, wash: true, pushSheet: !state.sheetOpen });
        } else {
          selectWord(wi, true);
        }
        return;
      }
      if (state.sheetOpen) closeWordSheet();
    });
  }
  const hdrTrans = $("cc-hdr-trans");
  if (hdrTrans) {
    hdrTrans.addEventListener("click", (e) => {
      const btn = e.target.closest && e.target.closest("[data-tr]");
      if (btn) selectTranslation(btn.getAttribute("data-tr"), true);
    });
  }
  const picker = $("cc-picker");
  if (picker) {
    picker.addEventListener("click", (e) => {
      if (e.target.closest && e.target.closest("[data-picker-close], #cc-picker-close")) {
        closePicker();
        return;
      }
      const testament = e.target.closest && e.target.closest("[data-picker-testament]");
      if (testament) {
        state.pickerTestament = testament.getAttribute("data-picker-testament") || "OT";
        state.pickerStep = "sections";
        renderPicker();
        return;
      }
      const section = e.target.closest && e.target.closest("[data-picker-section]");
      if (section) {
        state.pickerSection = section.getAttribute("data-picker-section") || "";
        state.pickerStep = "books";
        renderPicker();
        return;
      }
      const bookBtn = e.target.closest && e.target.closest("[data-picker-book]");
      if (bookBtn) {
        state.pickerBook = bookBtn.getAttribute("data-picker-book") || "";
        const chapters = state.chapters[state.pickerBook] || [];
        if (chapters.length === 1) {
          closePicker();
          openChapter(state.pickerBook, chapters[0]);
          return;
        }
        state.pickerStep = "chapters";
        renderPicker();
        return;
      }
      const chapterBtn = e.target.closest && e.target.closest("[data-picker-chapter]");
      if (chapterBtn) {
        closePicker();
        openChapter(state.pickerBook, Number(chapterBtn.getAttribute("data-picker-chapter")));
      }
    });
  }
  const pickerBack = $("cc-picker-back");
  if (pickerBack) {
    pickerBack.addEventListener("click", () => {
      if (state.pickerStep === "chapters") state.pickerStep = "books";
      else state.pickerStep = "sections";
      renderPicker();
    });
  }
  const pickerClose = $("cc-picker-close");
  if (pickerClose) pickerClose.addEventListener("click", closePicker);

  (function bindSheetDrag() {
    const sheet = $("cc-sheet");
    const grab = $("cc-grab");
    if (!sheet || !grab) return;
    let startY = 0;
    let dragging = false;
    const onStart = (y) => {
      if (isDesktop() || sheet.hidden) return;
      startY = y;
      dragging = true;
    };
    const onEnd = (y) => {
      if (!dragging) return;
      dragging = false;
      const dy = y - startY;
      if (dy < -36) {
        state.sheetDetent = "full";
        sheet.classList.add("is-full");
        keepWordVisible();
        return;
      }
      if (dy > 36) {
        if (state.sheetDetent === "full") {
          state.sheetDetent = "half";
          sheet.classList.remove("is-full");
          keepWordVisible();
        } else {
          closeWordSheet();
        }
      }
    };
    grab.addEventListener("pointerdown", (e) => {
      onStart(e.clientY);
      if (grab.setPointerCapture && e.pointerId != null) {
        try { grab.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });
    grab.addEventListener("pointerup", (e) => onEnd(e.clientY));
    grab.addEventListener("pointercancel", () => { dragging = false; });
  })();

  (function bindWheelDrag() {
    const wheel = $("cc-wheel");
    if (!wheel) return;
    const THRESHOLD = 9;
    const STEP = 40;
    let startX = 0;
    let lastX = 0;
    let dragging = false;
    let moved = false;
    let suppressClick = false;
    const onStart = (x) => {
      startX = x;
      lastX = x;
      dragging = true;
      moved = false;
    };
    const onMove = (e) => {
      if (!dragging) return;
      const x = e.clientX;
      if (!moved) {
        if (Math.abs(x - startX) < THRESHOLD) return;
        moved = true;
        suppressClick = true;
        if (wheel.setPointerCapture && e.pointerId != null) {
          try { wheel.setPointerCapture(e.pointerId); } catch (err) {}
        }
      }
      if (e.cancelable) e.preventDefault();
      const dx = x - lastX;
      if (Math.abs(dx) < STEP) return;
      const steps = Math.trunc(dx / STEP);
      if (!steps) return;
      wheelStep(steps < 0 ? Math.abs(steps) : -steps, true);
      lastX += steps * STEP;
    };
    const onEnd = () => {
      dragging = false;
      moved = false;
    };
    wheel.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      suppressClick = false;
      onStart(e.clientX);
    });
    wheel.addEventListener("pointermove", onMove);
    wheel.addEventListener("pointerup", onEnd);
    wheel.addEventListener("pointercancel", onEnd);
    wheel.addEventListener("click", (e) => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
      suppressClick = false;
    }, true);
  })();

  (function bindChapterSwipe() {
    const chapter = $("cc-chapter");
    if (!chapter) return;
    const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let tracking = false;
    let horizontal = false;
    let suppressClick = false;
    let turning = false;

    const resetTurn = () => {
      chapter.style.transform = "";
      chapter.style.opacity = "";
      chapter.classList.remove("is-turning");
      turning = false;
    };

    const goChapter = (dir) => {
      const next = neighborChapter(state.fromRef, dir);
      if (!next) {
        resetTurn();
        return;
      }
      if (reduceMotion()) {
        resetTurn();
        openChapter(next.book, next.chapter);
        return;
      }
      turning = true;
      chapter.classList.add("is-turning");
      chapter.style.transform = "translateX(" + (dir < 0 ? "18%" : "-18%") + ")";
      chapter.style.opacity = "0.35";
      setTimeout(() => {
        openChapter(next.book, next.chapter);
        chapter.style.transition = "none";
        chapter.style.transform = "translateX(" + (dir < 0 ? "-12%" : "12%") + ")";
        chapter.style.opacity = "0.35";
        requestAnimationFrame(() => {
          chapter.style.transition = "";
          chapter.classList.add("is-turning");
          chapter.style.transform = "";
          chapter.style.opacity = "";
          setTimeout(resetTurn, 240);
        });
      }, 180);
    };

    chapter.addEventListener("pointerdown", (e) => {
      if (turning || state.view !== "verse") return;
      if (e.pointerType === "mouse") return;
      if (state.sheetOpen || state.pickerOpen || state.occModalOpen) return;
      if (e.target.closest && e.target.closest("a, input, select, textarea, .cc-sheet, .cc-wheel, .cc-picker")) return;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      tracking = true;
      horizontal = false;
      suppressClick = false;
    });
    chapter.addEventListener("pointermove", (e) => {
      if (!tracking) return;
      const mx = e.clientX - startX;
      const my = e.clientY - startY;
      if (!horizontal) {
        if (Math.abs(my) > 12 && Math.abs(my) >= Math.abs(mx)) {
          tracking = false;
          chapter.style.transform = "";
          return;
        }
        if (Math.abs(mx) < 16 || Math.abs(mx) < Math.abs(my) * 1.35) return;
        horizontal = true;
        suppressClick = true;
        if (chapter.setPointerCapture && e.pointerId != null) {
          try { chapter.setPointerCapture(e.pointerId); } catch (err) {}
        }
      }
      dx = mx;
      if (e.cancelable) e.preventDefault();
      if (!reduceMotion()) {
        const follow = Math.max(-36, Math.min(36, dx * 0.28));
        chapter.style.transform = "translateX(" + follow + "px)";
      }
    });
    const endSwipe = () => {
      if (!tracking && !horizontal) return;
      const committed = horizontal && Math.abs(dx) >= 56;
      tracking = false;
      horizontal = false;
      if (!committed) {
        chapter.style.transform = "";
        return;
      }
      goChapter(dx > 0 ? -1 : 1);
    };
    chapter.addEventListener("pointerup", endSwipe);
    chapter.addEventListener("pointercancel", () => {
      tracking = false;
      horizontal = false;
      if (!turning) chapter.style.transform = "";
    });
    chapter.addEventListener("click", (e) => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
      suppressClick = false;
    }, true);
  })();

  window.addEventListener("popstate", (e) => {
    const route = (e.state && e.state.cc && e.state.route) ? e.state.route : hashToRoute(currentHash());
    restoreRoute(route);
  });
  window.addEventListener("hashchange", () => {
    if (state.applyingHash) return;
    const route = hashToRoute(currentHash());
    const cur = history.state && history.state.cc ? history.state : null;
    if (!cur || routeKey(cur.route) !== routeKey(route)) {
      const depth = cur ? Math.max(cur.depth || 0, route.view === "home" ? 0 : 1) : (route.view === "home" ? 0 : 1);
      state.applyingHash = true;
      history.replaceState({ cc: 1, depth: depth, route: route }, "", pageUrl(routeToHash(route)));
      setTimeout(() => { state.applyingHash = false; }, 0);
    }
    restoreRoute(route);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      hideSuggest();
      if (state.audioMenuOpen) closeAudioMenu();
      if (state.lettersTipOpen) setLettersTip(false);
      if (state.occModalOpen) {
        closeOccModal();
        return;
      }
      if (state.pickerOpen) {
        closePicker();
        return;
      }
      if (state.sheetOpen) {
        closeWordSheet();
        return;
      }
    }
    if (state.occModalOpen || state.pickerOpen) return;
    if (state.view !== "verse") return;
    if (e.key === "ArrowLeft") {
      if (state.sheetOpen) wheelStep(-1, true);
      else {
        const prev = neighborChapter(state.fromRef, -1);
        if (prev) openChapter(prev.book, prev.chapter);
      }
    }
    if (e.key === "ArrowRight") {
      if (state.sheetOpen) wheelStep(1, true);
      else {
        const next = neighborChapter(state.fromRef, 1);
        if (next) openChapter(next.book, next.chapter);
      }
    }
  });
  window.addEventListener("scroll", () => {
    if (state.view !== "verse" || isDesktop() || state.pickerOpen || state.occModalOpen || Date.now() < state.ignoreScrollHide) {
      state.lastScrollY = pageScrollY();
      return;
    }
    const y = pageScrollY();
    const dy = y - (state.lastScrollY || 0);
    state.lastScrollY = y;
    if (y < 24) {
      setHeaderAway(false);
      return;
    }
    if (dy > 8) setHeaderAway(true);
    else if (dy < -8) setHeaderAway(false);
  }, { passive: true });
  window.addEventListener("resize", () => {
    const width = window.innerWidth;
    const widthChanged = !state.lastViewportW || width !== state.lastViewportW;
    state.lastViewportW = width;
    if (state.lettersTipOpen) placeLettersTip();
    if (widthChanged) {
      syncStackHeight();
      if (state.view === "verse") {
        bindLetterSlider();
        renderHdrTrans();
        if (isDesktop()) setHeaderAway(false);
      }
    }
  });

  const AUDIO_API = "https://bible.helloao.org/api";
  const AUDIO_READERS = ["hays", "david", "souer"];

  function chapterAudioActive() {
    const audio = $("cc-audio");
    return !!(audio && state.audioHasFile && (!audio.paused || state.audioWantPlay));
  }

  function usfmBook(book) {
    return String(book || "").toUpperCase();
  }

  function currentChapterParts() {
    const parts = String(state.fromRef || state.chapterKey || "").split(".");
    return { book: parts[0] || "", chapter: Number(parts[1]) || 0 };
  }

  async function fetchRemoteJSON(url) {
    if (state.audioCache[url]) return state.audioCache[url];
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      state.audioCache[url] = data;
      return data;
    } catch (err) {
      return null;
    }
  }

  function verseNumbersFromChapter(data) {
    const content = data && data.chapter && data.chapter.content;
    if (!Array.isArray(content)) return [];
    const nums = [];
    content.forEach((item) => {
      if (item && item.type === "verse" && item.number) nums.push(Number(item.number));
    });
    return nums;
  }

  function pickAudioReader(links, timings) {
    const linkMap = links || {};
    const timeMap = timings || {};
    for (let i = 0; i < AUDIO_READERS.length; i++) {
      const reader = AUDIO_READERS[i];
      if (linkMap[reader] && timeMap[reader]) return reader;
    }
    for (let i = 0; i < AUDIO_READERS.length; i++) {
      const reader = AUDIO_READERS[i];
      if (linkMap[reader]) return reader;
    }
    return "";
  }

  function audioVerseRef(index) {
    const n = state.audioVerses[index];
    if (!state.audioBook || !state.audioChapter || !n) return "";
    return state.audioBook + "." + state.audioChapter + "." + n;
  }

  function audioIndexForRef(ref) {
    const parts = String(ref || "").split(".");
    const n = Number(parts[2]);
    const idx = state.audioVerses.indexOf(n);
    return idx;
  }

  function setAudioNote(text) {
    state.audioNote = String(text || "");
    const note = $("cc-audio-note");
    if (!note) return;
    note.textContent = state.audioNote;
    note.hidden = !state.audioNote;
  }

  function renderAudioMenu() {
    const playBtn = $("cc-audio-play");
    const prevBtn = $("cc-audio-prev");
    const nextBtn = $("cc-audio-next");
    const verseEl = $("cc-audio-verse");
    const audio = $("cc-audio");
    const playing = !!(audio && !audio.paused && !audio.ended);
    if (playBtn) {
      playBtn.classList.toggle("is-playing", playing);
      playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
      playBtn.disabled = !state.audioHasFile || state.audioLoading;
    }
    const canSkip = state.audioHasTimings && state.audioTimes.length > 0;
    if (prevBtn) prevBtn.disabled = !canSkip;
    if (nextBtn) nextBtn.disabled = !canSkip;
    if (verseEl) {
      const n = state.audioVerses[state.audioVerseIndex];
      verseEl.textContent = n ? "Verse " + n : "Verse 1";
    }
    setAudioNote(state.audioNote);
  }

  function openAudioMenu() {
    const menu = $("cc-audio-menu");
    const btn = $("cc-audio-btn");
    state.audioMenuOpen = true;
    if (menu) menu.hidden = false;
    if (btn) btn.setAttribute("aria-expanded", "true");
    const parts = currentChapterParts();
    if (parts.book && parts.chapter) prepareChapterAudio(parts.book, parts.chapter);
    renderAudioMenu();
  }

  function closeAudioMenu() {
    const menu = $("cc-audio-menu");
    const btn = $("cc-audio-btn");
    state.audioMenuOpen = false;
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function toggleAudioMenu() {
    if (state.audioMenuOpen) closeAudioMenu();
    else openAudioMenu();
  }

  function markAudioScroll() {
    state.audioProgrammaticUntil = Date.now() + 700;
  }

  function paintAudioVerse(follow) {
    const ref = audioVerseRef(state.audioVerseIndex);
    if (!ref || !verseEl(ref)) return;
    setVerseWash(ref, false);
    if (!follow) return;
    if (Date.now() - (state.lastManualScroll || 0) < 3000) return;
    const el = verseEl(ref);
    const topPad = stickyBottom() + 16;
    const bot = visibleBottom();
    const box = el.getBoundingClientRect();
    if (box.top >= topPad && box.bottom <= bot) return;
    markAudioScroll();
    holdHeader();
    scrollVerseToPlace(ref, "read");
  }

  function verseIndexAtTime(t) {
    const times = state.audioTimes;
    if (!times.length) return 0;
    let idx = 0;
    for (let i = 0; i < times.length; i++) {
      if (t + 0.04 >= times[i]) idx = i;
      else break;
    }
    return idx;
  }

  function updateMediaSession() {
    if (!navigator.mediaSession) return;
    const parts = currentChapterParts();
    const title = parts.book && parts.chapter ? chapterLabel(parts.book, parts.chapter) : "Bible audio";
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title,
        artist: "Berean Standard Bible",
        album: "Icons reGospeled",
        artwork: [{ src: location.origin + "/assets/icon-512.png", sizes: "512x512", type: "image/png" }],
      });
    } catch (err) {}
    const audio = $("cc-audio");
    navigator.mediaSession.playbackState = audio && !audio.paused ? "playing" : "paused";
  }

  function bindMediaSession() {
    if (!navigator.mediaSession || bindMediaSession.done) return;
    bindMediaSession.done = true;
    const set = (name, fn) => {
      try { navigator.mediaSession.setActionHandler(name, fn); } catch (err) {}
    };
    set("play", () => { playChapterAudio(); });
    set("pause", () => { pauseChapterAudio(); });
    set("previoustrack", () => { jumpAudioVerse(-1); });
    set("nexttrack", () => { jumpAudioVerse(1); });
    set("stop", () => { pauseChapterAudio(); });
  }

  async function prepareChapterAudio(book, chapter) {
    const seq = ++state.audioSeq;
    state.audioLoading = true;
    state.audioBook = book;
    state.audioChapter = chapter;
    renderAudioMenu();
    const usfm = usfmBook(book);
    const chapterData = await fetchRemoteJSON(AUDIO_API + "/BSB/" + usfm + "/" + chapter + ".json");
    if (seq !== state.audioSeq) return false;
    const links = (chapterData && chapterData.thisChapterAudioLinks) || {};
    let timingsMap = (chapterData && chapterData.thisChapterAudioTimings) || {};
    if (!Object.keys(timingsMap).length) {
      const aab = await fetchRemoteJSON(AUDIO_API + "/AAB/" + usfm + "/" + chapter + ".json");
      if (seq !== state.audioSeq) return false;
      timingsMap = (aab && aab.thisChapterAudioTimings) || {};
    }
    const reader = pickAudioReader(links, timingsMap);
    state.audioReader = reader || "hays";
    state.audioHasFile = !!(reader && links[reader]);
    state.audioHasTimings = false;
    state.audioTimes = [];
    state.audioVerses = verseNumbersFromChapter(chapterData);
    if (!state.audioHasFile) {
      state.audioLoading = false;
      state.audioNote = "No audio for this chapter.";
      renderAudioMenu();
      return false;
    }
    const audio = $("cc-audio");
    const src = links[reader];
    if (audio && audio.getAttribute("data-src") !== src) {
      audio.setAttribute("data-src", src);
      audio.src = src;
    }
    if (timingsMap[reader]) {
      const path = String(timingsMap[reader] || "");
      const timingUrl = path.indexOf("http") === 0 ? path : "https://bible.helloao.org" + path;
      const timings = await fetchRemoteJSON(timingUrl);
      if (seq !== state.audioSeq) return false;
      const times = timings && Array.isArray(timings.verses) ? timings.verses.map(Number) : [];
      if (times.length) {
        state.audioTimes = times;
        if (!state.audioVerses.length) {
          state.audioVerses = times.map((_, i) => i + 1);
        } else if (state.audioVerses.length > times.length) {
          state.audioVerses = state.audioVerses.slice(0, times.length);
        }
        state.audioHasTimings = true;
        state.audioNote = "";
      }
    }
    if (!state.audioHasTimings) {
      state.audioNote = "Verse timing is not available for this chapter.";
    }
    const startIdx = audioIndexForRef(state.fromRef);
    state.audioVerseIndex = startIdx >= 0 ? startIdx : 0;
    state.audioLoading = false;
    renderAudioMenu();
    updateMediaSession();
    return true;
  }

  function pauseChapterAudio() {
    const audio = $("cc-audio");
    state.audioWantPlay = false;
    if (audio && !audio.paused) audio.pause();
    renderAudioMenu();
    updateMediaSession();
  }

  function stopChapterAudio(reset) {
    pauseChapterAudio();
    const audio = $("cc-audio");
    if (reset && audio) {
      audio.removeAttribute("src");
      audio.removeAttribute("data-src");
      try { audio.load(); } catch (err) {}
    }
  }

  async function playChapterAudio() {
    const parts = currentChapterParts();
    if (!parts.book || !parts.chapter) return;
    if (state.translation !== "bsb") selectTranslation("bsb", false);
    const ready = await prepareChapterAudio(parts.book, parts.chapter);
    if (!ready) {
      renderAudioMenu();
      return;
    }
    const audio = $("cc-audio");
    if (!audio) return;
    bindMediaSession();
    state.audioWantPlay = true;
    if (state.audioHasTimings) {
      const idx = audioIndexForRef(state.fromRef);
      const useIdx = idx >= 0 ? idx : state.audioVerseIndex;
      const start = state.audioTimes[useIdx] || 0;
      if (audio.currentTime < start - 0.2 || audio.paused) {
        try { audio.currentTime = start; } catch (err) {}
      }
      state.audioVerseIndex = useIdx;
    }
    try {
      await audio.play();
    } catch (err) {
      state.audioWantPlay = false;
    }
    paintAudioVerse(true);
    renderAudioMenu();
    updateMediaSession();
  }

  async function jumpAudioVerse(dir) {
    if (!state.audioHasTimings || !state.audioTimes.length) return;
    const audio = $("cc-audio");
    if (!audio) return;
    if (dir < 0) {
      if (state.audioVerseIndex <= 0) {
        state.audioVerseIndex = 0;
        try { audio.currentTime = state.audioTimes[0] || 0; } catch (err) {}
      } else {
        state.audioVerseIndex -= 1;
        try { audio.currentTime = state.audioTimes[state.audioVerseIndex] || 0; } catch (err) {}
      }
    } else if (state.audioVerseIndex >= state.audioTimes.length - 1) {
      await continueNextChapterAudio();
      return;
    } else {
      state.audioVerseIndex += 1;
      try { audio.currentTime = state.audioTimes[state.audioVerseIndex] || 0; } catch (err) {}
    }
    paintAudioVerse(true);
    renderAudioMenu();
    updateMediaSession();
  }

  async function continueNextChapterAudio() {
    const next = neighborChapter(state.fromRef, 1);
    if (!next) {
      pauseChapterAudio();
      const audio = $("cc-audio");
      if (audio) {
        try { audio.currentTime = audio.duration || audio.currentTime; } catch (err) {}
      }
      return;
    }
    const keepPlaying = state.audioWantPlay || ( $("cc-audio") && !$("cc-audio").paused );
    await openVerse(firstVerseOf(next.book, next.chapter), "", { s: 0, place: "start" });
    const ready = await prepareChapterAudio(next.book, next.chapter);
    if (!ready) {
      pauseChapterAudio();
      return;
    }
    state.audioVerseIndex = 0;
    const audio = $("cc-audio");
    if (audio && state.audioHasTimings) {
      try { audio.currentTime = state.audioTimes[0] || 0; } catch (err) {}
    }
    if (keepPlaying) await playChapterAudio();
    else renderAudioMenu();
  }

  function onAudioTime() {
    const audio = $("cc-audio");
    if (!audio || !state.audioHasTimings) return;
    const idx = verseIndexAtTime(audio.currentTime || 0);
    if (idx !== state.audioVerseIndex) {
      state.audioVerseIndex = idx;
      paintAudioVerse(true);
      renderAudioMenu();
    }
  }

  (function bindChapterAudio() {
    const btn = $("cc-audio-btn");
    const menu = $("cc-audio-menu");
    const playBtn = $("cc-audio-play");
    const prevBtn = $("cc-audio-prev");
    const nextBtn = $("cc-audio-next");
    const audio = $("cc-audio");
    if (btn) btn.addEventListener("click", (e) => {
      e.preventDefault();
      toggleAudioMenu();
    });
    if (playBtn) playBtn.addEventListener("click", () => {
      const el = $("cc-audio");
      if (el && !el.paused) pauseChapterAudio();
      else playChapterAudio();
    });
    if (prevBtn) prevBtn.addEventListener("click", () => jumpAudioVerse(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => jumpAudioVerse(1));
    if (audio) {
      audio.addEventListener("timeupdate", onAudioTime);
      audio.addEventListener("play", () => { renderAudioMenu(); updateMediaSession(); });
      audio.addEventListener("pause", () => { renderAudioMenu(); updateMediaSession(); });
      audio.addEventListener("ended", () => { continueNextChapterAudio(); });
    }
    document.addEventListener("pointerdown", (e) => {
      if (!state.audioMenuOpen) return;
      if (e.target.closest && e.target.closest("#cc-audio-menu, #cc-audio-btn")) return;
      closeAudioMenu();
      state.audioSuppressClick = true;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    }, true);
    document.addEventListener("click", (e) => {
      if (!state.audioSuppressClick) return;
      state.audioSuppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    const markManual = () => {
      if (Date.now() < state.audioProgrammaticUntil) return;
      state.lastManualScroll = Date.now();
    };
    window.addEventListener("wheel", markManual, { passive: true });
    window.addEventListener("touchmove", markManual, { passive: true });
    window.addEventListener("keydown", (e) => {
      if (e.key === "PageDown" || e.key === "PageUp" || e.key === "Home" || e.key === "End" || e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown") {
        markManual();
      }
    });
  })();

  bindMediaSession();
  state.lastViewportW = window.innerWidth;
  renderIndex();
  boot();
})();
