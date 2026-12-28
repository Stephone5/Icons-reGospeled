(function () {
  const DATA = "/concordance-data";
  const CACHE = "v6-20261228f";
  const STOP = {
    the: 1, a: 1, an: 1, of: 1, to: 1, and: 1, in: 1, for: 1, with: 1, on: 1,
    at: 1, by: 1, from: 1, he: 1, she: 1, it: 1, his: 1, her: 1, him: 1, them: 1,
    they: 1, i: 1, you: 1, we: 1, is: 1, was: 1, be: 1, my: 1, me: 1, or: 1,
  };
  const SYN = {
    yahweh: "lord", yhwh: "lord", jehovah: "lord", lack: "want", heaven: "heavens",
    created: "created", create: "created",
  };
  const PICTO = {
    Aleph: "first", Alef: "first", Bet: "house", Gimel: "camel", Dalet: "door",
    He: "breath", Vav: "nail", Zayin: "weapon", Het: "fence", Tet: "basket",
    Yod: "hand", Kaf: "palm", Lamed: "staff", Mem: "water", Nun: "seed",
    Samekh: "support", Ayin: "eye", Pe: "mouth", Tsadi: "hook", Qof: "circle",
    Resh: "head", Shin: "fire", Tav: "sign",
  };
  const LETTER_NAME = { Aleph: "Alef" };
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
    contextOn: false,
    versePack: null,
    xlitIndex: {},
    xlitKeys: [],
    englishKeys: [],
    applyingHash: false,
    pendingSearch: "",
    navSeq: 0,
    scholarOpen: false,
    occMore: false,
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
      return "v=" + encodeURIComponent(route.ref) + (route.strong ? "&w=" + encodeURIComponent(route.strong) : "");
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
      const raw = hash.slice(2);
      const [ref, extra] = raw.split("&w=");
      return { view: "verse", ref: decodeURIComponent(ref), strong: extra ? decodeURIComponent(extra) : "" };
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

  function hapticTick() {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(10);
      }
    } catch (err) {}
  }

  async function loadJSON(path) {
    if (state.cache[path]) return state.cache[path];
    const res = await fetch(DATA + path + (path.indexOf("?") === -1 ? "?v=" + CACHE : ""));
    if (!res.ok) throw new Error("Could not load " + path);
    const data = await res.json();
    state.cache[path] = data;
    return data;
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
    const [b, c, v] = String(ref).split(".");
    return (bookDisplayName(b) + " " + c + ":" + v).toUpperCase();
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
        picto: PICTO[info.n] || PICTO[name] || String(info.t || info.o || "").split(",")[0].trim().split(" ")[0],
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
      rows.push({ l: ch, n: names[ch], picto: "" });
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

  function firstContentIndex(pack) {
    const words = pack.align.words;
    for (let i = 0; i < words.length; i++) {
      if (!STOP[words[i].key] && words[i].key.length > 2) return i;
    }
    return 0;
  }

  function showHome() {
    state.view = "home";
    state.fromRef = "";
    state.sheetOpen = false;
    state.versePack = null;
    document.body.classList.remove("cc-verse-mode", "cc-sub-mode");
    $("cc-home").hidden = false;
    $("cc-sub").hidden = true;
    $("cc-verse").hidden = true;
    $("cc-hdr-land").hidden = false;
    $("cc-hdr-verse").hidden = true;
    $("cc-wheel").hidden = true;
    $("cc-foot").hidden = false;
    renderIndex();
    commitRoute({ view: "home" });
  }

  function showSub(title, html) {
    state.view = "sub";
    document.body.classList.add("cc-sub-mode");
    document.body.classList.remove("cc-verse-mode");
    $("cc-home").hidden = true;
    $("cc-sub").hidden = false;
    $("cc-verse").hidden = true;
    $("cc-hdr-land").hidden = false;
    $("cc-hdr-verse").hidden = true;
    $("cc-wheel").hidden = true;
    $("cc-foot").hidden = false;
    $("cc-sub-title").textContent = title;
    $("cc-sub-body").innerHTML = html;
  }

  function renderIndex() {
    const root = $("cc-index");
    if (!root) return;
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
  }

  function openBook(book) {
    if (!bookMeta(book)) return;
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
    const verses = state.verseNums[book + "." + chapter] || [];
    const title = bookDisplayName(book) + (chaptersLen(book) === 1 ? "" : " " + chapter);
    showSub(title, '<div class="cc-verse-grid">' + verses.map((n) =>
      '<button type="button" class="cc-pick" data-verse="' + n + '">' + n + "</button>"
    ).join("") + "</div>");
    $("cc-sub-body").querySelectorAll("[data-verse]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openVerse(book + "." + chapter + "." + Number(btn.getAttribute("data-verse")));
      });
    });
    commitRoute({ view: "chapter", book: book, chapter: chapter });
  }

  function chaptersLen(book) {
    return (state.chapters[book] || []).length;
  }

  async function bookShard(book) {
    return loadJSON("/verses/" + book + ".json");
  }

  async function occFor(strong) {
    const shard = strong.charAt(0) + strong.charAt(1);
    const data = await loadJSON("/occ/" + shard + ".json");
    return (data.entries || {})[strong] || { n: 0, vc: 0, v: [] };
  }

  function fillTicks() {
    const ticks = $("cc-ticks");
    if (!ticks || ticks.childNodes.length) return;
    let html = "";
    for (let i = 0; i < 29; i++) {
      const center = i === 14;
      const mid = i % 4 === 3;
      html += '<span class="cc-t' + (center ? " is-center" : mid ? " is-m" : "") + '"></span>';
    }
    ticks.innerHTML = html;
  }

  function renderWheel() {
    const pack = state.versePack;
    const track = $("cc-wheel-track");
    if (!pack || !track) return;
    fillTicks();
    const words = pack.align.words;
    const idx = Math.max(0, state.wordIndex);
    const prev = [];
    const next = [];
    let active = "";
    for (let i = Math.max(0, idx - 3); i <= Math.min(words.length - 1, idx + 3); i++) {
      const near = Math.abs(i - idx) === 1;
      const btn = '<button type="button" class="cc-ww' + (i === idx ? " is-active" : near ? " is-near" : "") +
        '" data-wi="' + i + '">' + esc(words[i].raw) + "</button>";
      if (i < idx) prev.push(btn);
      else if (i > idx) next.push(btn);
      else active = btn;
    }
    track.innerHTML =
      '<div class="cc-wheel-side is-prev">' + prev.join("") + "</div>" +
      '<div class="cc-wheel-mid">' + active + "</div>" +
      '<div class="cc-wheel-side is-next">' + next.join("") + "</div>";
    track.querySelectorAll("[data-wi]").forEach((btn) => {
      btn.addEventListener("click", () => selectWord(Number(btn.getAttribute("data-wi")), true, true));
    });
  }

  function renderAnchor() {
    const pack = state.versePack;
    const root = $("cc-anchor");
    if (!pack || !root) return;
    const selected = state.sheetOpen ? state.wordIndex : -1;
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
      const on = wi === selected;
      const inner = '<button type="button" class="cc-vw' + (on ? " cc-glow" : "") + '" data-wi="' + wi + '">' + esc(tok.raw) + "</button>";
      html += '<span class="cc-wgrp">' + inner + trail + "</span>";
    }
    root.innerHTML = '<p class="cc-verse-text' + (state.sheetOpen ? " is-spot" : "") + '">' + html + "</p>";
    root.querySelectorAll("[data-wi]").forEach((btn) => {
      btn.addEventListener("click", () => selectWord(Number(btn.getAttribute("data-wi")), true));
    });
  }

  async function renderContext() {
    const box = $("cc-context");
    if (!box) return;
    if (!state.contextOn || !state.fromRef) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const prev = neighborVerse(state.fromRef, -1);
    const next = neighborVerse(state.fromRef, 1);
    const bits = [];
    if (prev) {
      const shard = await bookShard(prev.split(".")[0]);
      const v = shard.verses[prev];
      if (v) bits.push("<p>" + esc(prettyRef(prev)) + ". " + esc(cleanEnglish(v.bsb || "")) + "</p>");
    }
    if (next) {
      const shard = await bookShard(next.split(".")[0]);
      const v = shard.verses[next];
      if (v) bits.push("<p>" + esc(prettyRef(next)) + ". " + esc(cleanEnglish(v.bsb || "")) + "</p>");
    }
    box.innerHTML = bits.join("");
    box.hidden = !bits.length;
  }

  function letterTiles(rows, rtl) {
    if (!rows.length) return "";
    return '<div class="cc-letters"' + (rtl ? ' dir="rtl"' : "") + ">" + rows.map((r) =>
      '<div class="cc-ltile"><span class="cc-lt-char">' + esc(r.l) + '</span><span class="cc-lt-name">' +
      esc(r.n) + "</span>" + (r.picto ? '<span class="cc-lt-def">' + esc(r.picto) + "</span>" : "") + "</div>"
    ).join("") + "</div>";
  }

  async function renderSheet() {
    const sheet = $("cc-sheet");
    const body = $("cc-sheet-body");
    const pack = state.versePack;
    if (!sheet || !body || !pack || !state.sheetOpen || state.wordIndex < 0) {
      if (sheet) sheet.hidden = true;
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
    sheet.hidden = false;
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
        ? '<div class="cc-eyebrow-row"><span class="cc-eyebrow">LETTERS</span>' +
          (lang === "heb" ? '<span class="cc-rtl-cue">&larr; reads right to left</span>' : '<span class="cc-rtl-cue">reads left to right</span>') +
          "</div>" + letterTiles(rows, lang === "heb")
        : "") +
      (theme
        ? '<button type="button" class="cc-numline" id="cc-numline"><span class="cc-num-left"><span class="cc-num-badge">' +
          wordCount + '</span><span class="cc-num-txt">' + wordCount + " " + langWord + " words in " +
          esc(prettyRef(state.fromRef)) + '</span></span><span class="cc-num-right">' + esc(theme) + " &rsaquo;</span></button>"
        : "") +
      '<div class="cc-eyebrow-row"><span class="cc-eyebrow">WHERE ELSE IT SHOWS UP</span></div>' +
      '<div id="cc-occ-list"><p class="cc-meaning-note">Loading other verses.</p></div>' +
      '<button type="button" class="cc-scholar" id="cc-scholar" aria-expanded="' + (state.scholarOpen ? "true" : "false") + '">' +
        "<span><strong>Scholar details</strong> · " + esc(strong) + " · " + esc(posLabel(lex, lang)) + " · " + count + "×</span>" +
        "<span aria-hidden=\"true\">" + (state.scholarOpen ? "⌃" : "⌄") + "</span></button>" +
      (state.scholarOpen ? scholarBody(strong, lex, sample, lang) : "");

    $("cc-close").addEventListener("click", () => {
      state.sheetOpen = false;
      state.scholarOpen = false;
      state.occMore = false;
      renderAnchor();
      renderSheet();
    });
    $("cc-listen").addEventListener("click", () => speakWord(surface, phone, lang));
    const numBtn = $("cc-numline");
    if (numBtn) numBtn.addEventListener("click", () => openNumbers(wordCount));
    $("cc-scholar").addEventListener("click", () => {
      state.scholarOpen = !state.scholarOpen;
      renderSheet();
    });

    if (!strong) {
      $("cc-occ-list").innerHTML = '<p class="cc-meaning-note">No Strong\'s number is stored for this word.</p>';
      return;
    }
    const occ = await occFor(strong);
    if (!state.versePack || state.fromRef !== pack.ref) return;
    const ids = (occ.v || []).map((id) => state.refs[id]).filter((ref) => ref && ref !== state.fromRef).slice(0, 12);
    if (!ids.length) {
      $("cc-occ-list").innerHTML = '<p class="cc-meaning-note">This wording is unique to this verse in the tagged text.</p>';
      return;
    }
    const shown = state.occMore ? ids : ids.slice(0, 2);
    const items = [];
    for (const ref of shown) {
      const shard = await bookShard(ref.split(".")[0]);
      const verse = shard.verses[ref] || {};
      const preview = cleanEnglish(verse.bsb || "");
      const clipped = preview.length > 52 ? preview.slice(0, 50).replace(/\s+\S*$/, "") + "..." : preview;
      items.push('<button type="button" class="cc-xref" data-verse="' + esc(ref) + '" data-strong="' + esc(strong) + '">' +
        '<span class="cc-xref-left"><span class="cc-xref-ref">' + esc(shortRef(ref)) + '</span>' +
        '<span class="cc-xref-q">"' + esc(clipped) + '"</span></span>' +
        '<span class="cc-chev" aria-hidden="true">&rsaquo;</span></button>');
    }
    if (ids.length > 2) {
      items.push('<button type="button" class="cc-more" id="cc-occ-more">' + (state.occMore ? "Show less" : "Show more") + "</button>");
    }
    const list = $("cc-occ-list");
    if (!list) return;
    list.innerHTML = items.join("");
    list.querySelectorAll("[data-verse]").forEach((btn) => {
      btn.addEventListener("click", () => openVerse(btn.getAttribute("data-verse"), btn.getAttribute("data-strong")));
    });
    const more = $("cc-occ-more");
    if (more) {
      more.addEventListener("click", () => {
        state.occMore = !state.occMore;
        renderSheet();
      });
    }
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

  function selectWord(index, openSheet, haptic) {
    const pack = state.versePack;
    if (!pack) return;
    const max = pack.align.words.length - 1;
    const nextIndex = Math.max(0, Math.min(max, index));
    const changed = nextIndex !== state.wordIndex;
    if (changed) state.occMore = false;
    state.wordIndex = nextIndex;
    if (openSheet) state.sheetOpen = true;
    renderAnchor();
    renderWheel();
    renderSheet();
    if (changed && haptic) hapticTick();
  }

  async function openVerse(ref, preferStrong) {
    if (!ref) return;
    const seq = ++state.navSeq;
    setStatus("Loading verse.", true);
    const book = ref.split(".")[0];
    const shard = await bookShard(book);
    if (seq !== state.navSeq) return;
    const verse = shard.verses[ref];
    if (!verse) {
      setStatus("No verse found for " + prettyRef(ref) + ".");
      return;
    }
    const english = cleanEnglish(verse.bsb || verse.web || verse.kjv || "");
    const align = alignVerse(english, verse.w || []);
    state.versePack = { ref: ref, verse: verse, align: align };
    state.fromRef = ref;
    state.view = "verse";
    state.sheetOpen = true;
    state.scholarOpen = false;
    state.occMore = false;
    let start = firstContentIndex(state.versePack);
    if (preferStrong) {
      const hit = align.assigned.findIndex((oi) => verse.w[oi] && verse.w[oi][2] === preferStrong);
      if (hit !== -1) start = hit;
    }
    state.wordIndex = start;
    document.body.classList.add("cc-verse-mode");
    document.body.classList.remove("cc-sub-mode");
    $("cc-home").hidden = true;
    $("cc-sub").hidden = true;
    $("cc-verse").hidden = false;
    $("cc-hdr-land").hidden = true;
    $("cc-hdr-verse").hidden = false;
    $("cc-wheel").hidden = false;
    $("cc-foot").hidden = true;
    $("cc-verse-ref").textContent = headerRef(ref);
    $("cc-prev").disabled = !neighborVerse(ref, -1);
    $("cc-next").disabled = !neighborVerse(ref, 1);
    $("cc-ctx").setAttribute("aria-pressed", state.contextOn ? "true" : "false");
    commitRoute({ view: "verse", ref: ref, strong: preferStrong || "" });
    renderAnchor();
    renderWheel();
    await renderContext();
    if (seq !== state.navSeq) return;
    await renderSheet();
    if (seq !== state.navSeq) return;
    setStatus("");
    window.scrollTo(0, 0);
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
      const shard = await bookShard(ref.split(".")[0]);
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

  async function restoreRoute(route) {
    route = route || { view: "home" };
    state.navSeq += 1;
    return withHistoryWrite("none", async () => {
      if (route.view === "book" && route.book) {
        openBook(route.book);
        return;
      }
      if (route.view === "chapter" && route.book) {
        openChapter(route.book, Number(route.chapter));
        return;
      }
      if (route.view === "verse" && route.ref) {
        await openVerse(route.ref, route.strong || "");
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
    try {
      setStatus("Loading the concordance.", true);
      const books = await loadJSON("/books.json");
      state.books = books.books || [];
      state.refs = books.refs || [];
      buildVerseIndex();
      state.booksReady = true;
      renderIndex();
      setStatus("");

      const [letters, numbers, themes] = await Promise.all([
        loadJSON("/letters.json"),
        loadJSON("/numbers.json"),
        loadJSON("/number_themes.json"),
      ]);
      state.letters = letters.letters || [];
      state.letterMap = {};
      state.letters.forEach((r) => { state.letterMap[r.l] = r; });
      state.numbers = numbers;
      state.themes = themes.items || {};

      const [lexicon, orig, english, explainers] = await Promise.all([
        loadJSON("/lexicon.json"),
        loadJSON("/orig.json"),
        loadJSON("/english.json"),
        loadJSON("/word_explainers.json"),
      ]);
      state.lexicon = lexicon.entries || {};
      state.orig = orig;
      state.english = english.index || {};
      state.explainers = explainers.entries || {};
      buildSearchIndex();

      const hash = currentHash();
      const params = new URLSearchParams(location.search);
      const startRoute = params.get("q")
        ? { view: "search", q: params.get("q") }
        : hashToRoute(hash);
      history.replaceState({ cc: 1, depth: 0, route: startRoute.view === "search" ? { view: "home" } : startRoute }, "", pageUrl(hash));
      await withHistoryWrite("replace", async () => {
        if (params.get("q")) await runSearch(params.get("q"));
        else if (state.pendingSearch) await runSearch(state.pendingSearch);
        else if (hash) await restoreRoute(hashToRoute(hash));
      });
    } catch (err) {
      console.error(err);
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
    if (!e.target.closest || e.target.closest(".cc-search")) return;
    hideSuggest();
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
  $("cc-back").addEventListener("click", goBack);
  $("cc-sub-back").addEventListener("click", goBack);
  $("cc-prev").addEventListener("click", () => {
    const prev = neighborVerse(state.fromRef, -1);
    if (prev) openVerse(prev);
  });
  $("cc-next").addEventListener("click", () => {
    const next = neighborVerse(state.fromRef, 1);
    if (next) openVerse(next);
  });
  $("cc-ctx").addEventListener("click", () => {
    state.contextOn = !state.contextOn;
    $("cc-ctx").setAttribute("aria-pressed", state.contextOn ? "true" : "false");
    renderContext();
  });
  $("cc-wheel-prev").addEventListener("click", () => selectWord(state.wordIndex - 1, true, true));
  $("cc-wheel-next").addEventListener("click", () => selectWord(state.wordIndex + 1, true, true));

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
      selectWord(state.wordIndex + (steps < 0 ? Math.abs(steps) : -steps), true, true);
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
    if (e.key === "Escape") hideSuggest();
    if (state.view !== "verse") return;
    if (e.key === "ArrowLeft") {
      if (e.shiftKey) {
        const prev = neighborVerse(state.fromRef, -1);
        if (prev) openVerse(prev);
      } else selectWord(state.wordIndex - 1, true);
    }
    if (e.key === "ArrowRight") {
      if (e.shiftKey) {
        const next = neighborVerse(state.fromRef, 1);
        if (next) openVerse(next);
      } else selectWord(state.wordIndex + 1, true);
    }
  });

  renderIndex();
  boot();
})();
