(function () {
  const DATA = "/concordance-data";
  const PAGE = 40;
  const NUMBERS = [3, 4, 7, 8, 12, 40, 70];
  const TRANS = [
    ["BSB", "bsb"],
    ["WEB", "web"],
    ["KJV", "kjv"],
    ["ASV", "asv"],
    ["YLT", "ylt"],
  ];
  const state = {
    books: null,
    refs: [],
    lexicon: {},
    letters: [],
    letterMap: {},
    numbers: null,
    orig: { forms: {}, lemmas: {} },
    english: {},
    explainers: {},
    themes: {},
    cache: {},
    ready: false,
    trail: [],
    tab: "meaning",
    fromRef: "",
    peek: null,
    skipScroll: false,
    chapters: {},
    verseNums: {},
    browse: { view: "books", testament: "OT", book: "", chapter: 0, verse: 0 },
    xlitIndex: {},
    xlitKeys: [],
    englishKeys: [],
    renderSeq: 0,
    applyingHash: false,
  };

  const $ = (id) => document.getElementById(id);
  const statusEl = $("cc-status");
  const out = $("cc-out");
  const results = $("cc-results");
  const trailEl = $("cc-trail");
  const browseSec = $("cc-browse-sec");
  const browseBody = $("cc-browse-body");
  const browseHead = $("cc-browse-head");
  const testamentEl = $("cc-testament");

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
    s = s.replace(/\\\+?w\s+([^|\\]+)\|[^\\]*\\\+?w\*/g, "$1");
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
    s = s.replace(/_{2,}(\d+)\.?/g, " $1. ");
    s = s.replace(/_{2,}/g, " ");
    s = s.replace(/\s+/g, " ").trim();
    return s;
  }

  function cleanXlit(text) {
    return String(text || "").replace(/[.'/]/g, "").replace(/\s+/g, "").toLowerCase();
  }

  function searchKey(text) {
    return fold(text).replace(/[^0-9a-z\u0370-\u03ff\u0590-\u05ff]/g, "");
  }

  function countLabel(n, one, many) {
    const num = Number(n) || 0;
    return num + " " + (num === 1 ? one : many);
  }

  function isPhone() {
    return window.matchMedia("(max-width:39.99rem)").matches;
  }

  function setDeepView(on) {
    document.body.classList.toggle("cc-deep", !!on);
  }

  function closeNav() {
    const btn = document.querySelector(".cc-toggle");
    document.body.classList.remove("cc-nav-open");
    if (btn) {
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "Menu");
    }
  }

  function setHash(value) {
    const next = String(value || "").replace(/^#/, "");
    const cur = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    if (cur === next) return;
    state.applyingHash = true;
    location.hash = next;
    setTimeout(() => { state.applyingHash = false; }, 0);
  }

  function isTouchUi() {
    return window.matchMedia("(hover: none), (pointer: coarse)").matches || window.innerWidth < 768;
  }

  function lexOf(strong) {
    return state.lexicon[strong] || {};
  }

  function sensesOf(lex) {
    if (lex.senses && lex.senses.length) return lex.senses.slice(0, 3);
    const g = cleanScholar(lex.g || "");
    return g ? [g] : ["Meaning not listed"];
  }

  function oneLineMeaning(lex) {
    return sensesOf(lex).join(", ");
  }

  function explainOf(strong, lex) {
    const text = state.explainers[strong];
    if (text) return text;
    return oneLineMeaning(lex || lexOf(strong));
  }

  function firstSentence(text) {
    const parts = String(text || "").split(/(?<=[.!?])\s+/);
    return parts[0] || text || "";
  }

  function symbolicThemeNote(total) {
    const n = Number(total);
    const themes = state.themes || {};
    if (n === 373) {
      return "373 carries the mirrored digits 3, 7, and 3. In biblical number symbolism, 3 points to divine fullness (the Trinity) and 7 points to completion, framing wholeness on both sides.";
    }
    if (themes[String(n)]) return themes[String(n)];
    const core = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 40, 70];
    const clean = [];
    core.forEach((c) => {
      if (n > c && n % c === 0) {
        const k = n / c;
        if ((k >= 2 && k <= 12) || core.indexOf(k) !== -1 || k === 111) clean.push([c, k]);
      }
    });
    if (clean.length) {
      clean.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      const coreN = clean[0][0];
      const k = clean[0][1];
      const theme = themes[String(coreN)] || "";
      const tail = theme.split("points to ").pop().replace(/\.$/, "");
      return n + " is " + k + " times " + coreN + ". " + coreN + " points to " + tail + ".";
    }
    const digits = String(n);
    const coreDigits = "12345678";
    const mirrored = n >= 10 && digits === digits.split("").reverse().join("") &&
      digits.split("").every((ch) => coreDigits.indexOf(ch) !== -1);
    if (mirrored) {
      const uniq = [];
      digits.split("").forEach((ch) => { if (uniq.indexOf(ch) === -1) uniq.push(ch); });
      const bits = uniq.map((ch) => {
        const theme = themes[ch] || "";
        return theme ? theme.charAt(0).toLowerCase() + theme.slice(1).replace(/\.$/, "") : "";
      }).filter(Boolean);
      if (bits.length) {
        return n + " carries the mirrored digits " + digits.split("").join(", ") +
          ". In biblical number symbolism, " + bits.join("; ") + ".";
      }
    }
    if (n >= 100 && digits.split("").every((ch) => ch === digits.charAt(0)) && coreDigits.indexOf(digits.charAt(0)) !== -1) {
      const theme = themes[digits.charAt(0)];
      if (theme) return n + " repeats the digit " + digits.charAt(0) + ". " + theme;
    }
    return "No traditional biblical number theme is tied to " + n + ".";
  }

  function xlitOf(lex, sample) {
    return cleanXlit(lex.xp || lex.x || (sample && sample[1]) || "");
  }

  function usageLine(lex, occ) {
    const n = (occ && occ.n) || lex.n || 0;
    const vc = (occ && occ.vc) || lex.vc || 0;
    return "Used " + countLabel(n, "time", "times") + " in " + countLabel(vc, "verse", "verses");
  }

  function parseMorphMap(chunk) {
    const map = {};
    String(chunk || "").split(";").forEach((part) => {
      const i = part.indexOf("=");
      if (i === -1) return;
      map[part.slice(0, i).trim()] = part.slice(i + 1).trim();
    });
    return map;
  }

  function plainMorphChunk(chunk, gloss) {
    const raw = String(chunk || "").trim();
    if (!raw) return "";
    if (raw.indexOf("=") === -1) return raw;
    const m = parseMorphMap(raw);
    const fn = m.Function || "";
    const num = (m.Number || "").toLowerCase();
    const gen = (m.Gender || "").toLowerCase();
    const cse = m.Case || "";
    const tense = m.Tense || "";
    const mood = m.Mood || "";
    const stem = m.Stem || "";
    const form = m.Form || "";
    const bits = [];
    if (fn === "Noun") {
      if (num) bits.push(num);
      if (gen) bits.push(gen);
      bits.push("noun");
      let line = bits.join(" ").replace(/^\w/, (c) => c.toUpperCase());
      if (cse === "Genitive") line += ", possessive" + (gloss ? " ('of " + gloss.replace(/[.,]$/, "") + "')" : "");
      else if (cse === "Dative") line += ", used as the indirect object";
      else if (cse === "Accusative") line += ", used as the object";
      else if (cse === "Nominative") line += ", used as the subject";
      else if (cse === "Vocative") line += ", used in direct address";
      if (m.State === "Construct") line += ", joined to the next word";
      return line;
    }
    if (fn === "Verb") {
      if (tense === "Present" || (form && form.indexOf("Imperfect") !== -1 && tense !== "Imperfect")) {
        return "Verb, ongoing action happening now";
      }
      if (tense === "Imperfect") return "Verb, ongoing action in the past";
      if (tense === "Aorist" || (form && form.indexOf("Perfect") !== -1 && !tense)) {
        return "Verb, a completed action";
      }
      if (tense === "Future") return "Verb, action still to come";
      if (tense === "Perfect" || tense === "Pluperfect") return "Verb, completed action with a lasting result";
      if (mood === "Imperative") return "Verb, a command";
      if (mood === "Infinitive") return "Verb, infinitive form";
      if (mood === "Participle") return "Verb, describing action";
      if (mood === "Subjunctive") return "Verb, possible or intended action";
      if (stem) return "Verb, " + stem.replace(/ \(.*$/, "").toLowerCase() + " stem";
      return "Verb";
    }
    if (fn === "Preposition") return "Preposition";
    if (fn === "Conjunction") return "Connecting word";
    if (fn === "Definite article" || (m.Form && m.Form.indexOf("Definite article") !== -1)) return "The word for 'the'";
    if (fn === "Adjective") {
      return ((num ? num + " " : "") + (gen ? gen + " " : "") + "adjective").replace(/^\w/, (c) => c.toUpperCase());
    }
    if (fn === "Personal pronoun" || fn === "Pronoun") return "Pronoun";
    if (fn) return fn;
    return raw.replace(/Function=/g, "").replace(/; /g, ", ");
  }

  function plainMorph(raw, gloss) {
    return String(raw || "")
      .split(" / ")
      .map((part) => plainMorphChunk(part, gloss))
      .filter(Boolean)
      .join(". ");
  }

  function sameForm(a, b) {
    return fold(a).replace(/[^0-9a-z\u0370-\u03ff\u0590-\u05ff]/g, "") ===
      fold(b).replace(/[^0-9a-z\u0370-\u03ff\u0590-\u05ff]/g, "");
  }

  async function loadJSON(path) {
    if (state.cache[path]) return state.cache[path];
    const res = await fetch(DATA + path);
    if (!res.ok) throw new Error("Could not load " + path);
    const data = await res.json();
    state.cache[path] = data;
    return data;
  }

  function bookMeta(id) {
    return (state.books || []).find((b) => b.id === id);
  }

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

  function bookDisplayName(id) {
    if (id === "Psa") return "Psalms";
    const meta = bookMeta(id);
    return meta ? meta.name : id;
  }

  function bookAbbr(id) {
    return BOOK_ABBR[id] || bookDisplayName(id);
  }

  function bookCrumbLabel(id) {
    return isPhone() ? bookAbbr(id) : bookDisplayName(id);
  }

  function findBook(raw) {
    const key = String(raw || "").replace(/\./g, "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!key) return null;
    const compact = key.replace(/\s+/g, "");
    return (state.books || []).find((b) => {
      const abbr = String(BOOK_ABBR[b.id] || "").toLowerCase();
      const aliases = b.aliases || [];
      return b.id.toLowerCase() === key ||
        b.id.toLowerCase() === compact ||
        String(b.name || "").toLowerCase() === key ||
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

  function isSingleChapter(book) {
    return ((state.chapters[book] || []).length === 1);
  }

  function setBrowseFromRef(ref) {
    const parts = String(ref || "").split(".");
    const book = parts[0];
    const chapter = Number(parts[1]) || 0;
    const verse = Number(parts[2]) || 0;
    if (!bookMeta(book)) return;
    state.browse.book = book;
    state.browse.chapter = chapter;
    state.browse.verse = verse;
    const meta = bookMeta(book);
    if (meta && meta.t) state.browse.testament = meta.t;
  }

  function verseArrow(dir, targetRef) {
    const prev = dir < 0;
    const label = prev ? "Previous verse" : "Next verse";
    const title = targetRef ? prettyRef(targetRef) : label;
    const path = prev ? "M7.6 2.2 L3.4 6 L7.6 9.8" : "M4.4 2.2 L8.6 6 L4.4 9.8";
    return '<button type="button" class="cc-verse-arrow" aria-label="' + label + '" title="' + esc(title) + '"' +
      (targetRef ? ' data-verse="' + esc(targetRef) + '" data-verse-step="' + dir + '"' : " disabled") + ">" +
      '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="' + path +
      '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      "</button>";
  }

  function stepOpenVerse(dir) {
    if (!state.fromRef || results.hidden) return false;
    if (!out.querySelector(".cc-verse-head")) return false;
    const next = neighborVerse(state.fromRef, dir);
    if (!next) return false;
    setHash("v=" + encodeURIComponent(next));
    state.tab = "translations";
    renderVerse(next);
    return true;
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
      const chapters = state.chapters[book] || [];
      const chapterIndex = chapters.indexOf(chapter);
      if (chapterIndex !== -1 && chapterIndex < chapters.length - 1) {
        const nextChapter = chapters[chapterIndex + 1];
        const nextVerses = state.verseNums[book + "." + nextChapter] || [];
        if (nextVerses.length) return book + "." + nextChapter + "." + nextVerses[0];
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
    const chapters = state.chapters[book] || [];
    const chapterIndex = chapters.indexOf(chapter);
    if (chapterIndex > 0) {
      const prevChapter = chapters[chapterIndex - 1];
      const prevVerses = state.verseNums[book + "." + prevChapter] || [];
      if (prevVerses.length) return book + "." + prevChapter + "." + prevVerses[prevVerses.length - 1];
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

  function parseQueryRef(q) {
    const m = String(q).trim().match(/^([1-3]?\s*[A-Za-z]+)\.?\s+(\d+)(?::|\.)(\d+)$/);
    if (!m) return null;
    const book = findBook(m[1]);
    if (!book) return null;
    return book.id + "." + Number(m[2]) + "." + Number(m[3]);
  }

  function parseQueryChapter(q) {
    const m = String(q).trim().match(/^([1-3]?\s*[A-Za-z]+)\.?\s+(\d+)$/);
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

  function hebrewBreakdown(word) {
    const rows = [];
    let total = 0;
    for (const ch of Array.from(word || "")) {
      const info = state.letterMap[ch];
      if (!info) continue;
      rows.push(info);
      total += info.v;
    }
    return { rows, total };
  }

  function greekLetters(word) {
    const names = {
      α: "Alpha", β: "Beta", γ: "Gamma", δ: "Delta", ε: "Epsilon", ζ: "Zeta",
      η: "Eta", θ: "Theta", ι: "Iota", κ: "Kappa", λ: "Lambda", μ: "Mu",
      ν: "Nu", ξ: "Xi", ο: "Omicron", π: "Pi", ρ: "Rho", σ: "Sigma", ς: "Sigma",
      τ: "Tau", υ: "Upsilon", φ: "Phi", χ: "Chi", ψ: "Psi", ω: "Omega",
    };
    const map = {
      α: 1, β: 2, γ: 3, δ: 4, ε: 5, ϛ: 6, ζ: 7, η: 8, θ: 9, ι: 10,
      κ: 20, λ: 30, μ: 40, ν: 50, ξ: 60, ο: 70, π: 80, ϟ: 90, ρ: 100,
      σ: 200, ς: 200, τ: 300, υ: 400, φ: 500, χ: 600, ψ: 700, ω: 800, ϡ: 900,
    };
    const rows = [];
    let total = 0;
    for (const ch of fold(word)) {
      if (!map[ch]) continue;
      rows.push({ l: ch, n: names[ch] || ch, o: "Greek letter", v: map[ch] });
      total += map[ch];
    }
    return { rows, total };
  }

  async function bookShard(book) {
    return loadJSON("/verses/" + book + ".json");
  }

  async function lxxShard(book) {
    try { return await loadJSON("/lxx/" + book + ".json"); }
    catch (err) { return null; }
  }

  async function xrefShard(book) {
    return loadJSON("/xref/" + book + ".json");
  }

  async function occFor(strong) {
    const shard = strong.charAt(0) + strong.charAt(1);
    const data = await loadJSON("/occ/" + shard + ".json");
    return (data.entries || {})[strong] || { n: 0, vc: 0, v: [] };
  }

  function setStatus(msg) {
    const text = String(msg || "").trim();
    statusEl.textContent = text;
    statusEl.hidden = !text;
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

  function crumbHtml(items) {
    return '<div class="cc-crumb">' + items.map((item, i) => {
      const current = i === items.length - 1 ? ' aria-current="true"' : "";
      const sep = i ? '<span class="cc-trail-sep" aria-hidden="true">&gt;</span>' : "";
      return sep + '<button type="button" data-crumb="' + esc(item.kind) + '"' +
        (item.id ? ' data-id="' + esc(item.id) + '"' : "") + current + ">" + esc(item.label) + "</button>";
    }).join("") + "</div>";
  }

  function browseCrumbs() {
    const items = [{ kind: "books", label: "Books" }];
    const book = state.browse.book;
    if (!book) return items;
    items.push({ kind: "book", id: book, label: bookCrumbLabel(book) });
    if (state.browse.view === "verses" || state.browse.verse) {
      if (!isSingleChapter(book) && state.browse.chapter) {
        items.push({ kind: "chapter", id: String(state.browse.chapter), label: "Ch. " + state.browse.chapter });
      }
    }
    return items;
  }

  function resultCrumbs(wordLabel) {
    const items = [{ kind: "books", label: "Books" }];
    const ref = state.fromRef;
    if (ref) {
      const parts = String(ref).split(".");
      const book = parts[0];
      const chapter = parts[1];
      const verse = parts[2];
      items.push({ kind: "book", id: book, label: bookCrumbLabel(book) });
      if (wordLabel) {
        items.push({ kind: "verse", id: ref, label: chapter + ":" + verse });
        items.push({ kind: "word", id: wordLabel, label: wordLabel });
      } else {
        if (!isSingleChapter(book)) {
          items.push({ kind: "chapter", id: chapter, label: "Ch. " + chapter });
        }
        items.push({ kind: "verse", id: ref, label: "v. " + verse });
      }
    } else if (wordLabel) {
      items.push({ kind: "word", id: wordLabel, label: wordLabel });
    }
    return items;
  }

  function bindCrumbs(root) {
    (root || document).querySelectorAll("[data-crumb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.getAttribute("data-crumb");
        const id = btn.getAttribute("data-id") || "";
        if (kind === "books") openBooksView();
        else if (kind === "book") openBookView(id || state.browse.book);
        else if (kind === "chapter") openChapterView(state.browse.book, Number(id || state.browse.chapter));
        else if (kind === "verse") {
          state.tab = "translations";
          renderVerse(id || state.fromRef);
        }
      });
    });
  }

  function hideBrowse() {
    if (browseSec) browseSec.hidden = true;
  }

  function showBrowseShell() {
    if (browseSec) browseSec.hidden = false;
    results.hidden = true;
    trailEl.hidden = true;
    trailEl.innerHTML = "";
    out.innerHTML = "";
  }

  function openBooksView() {
    state.browse.view = "books";
    state.browse.book = "";
    state.browse.chapter = 0;
    state.browse.verse = 0;
    state.fromRef = "";
    state.trail = [];
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    showBrowseShell();
    setDeepView(false);
    renderBrowse();
  }

  function openBookView(book) {
    if (!bookMeta(book)) return;
    setBrowseFromRef(book + ".1.1");
    state.browse.verse = 0;
    if (isSingleChapter(book)) {
      state.browse.chapter = (state.chapters[book] || [1])[0];
      state.browse.view = "verses";
    } else {
      state.browse.chapter = 0;
      state.browse.view = "chapters";
    }
    state.fromRef = "";
    showBrowseShell();
    setDeepView(true);
    closeNav();
    renderBrowse();
  }

  function openChapterView(book, chapter) {
    if (!bookMeta(book)) return;
    setBrowseFromRef(book + "." + Number(chapter) + ".1");
    state.browse.verse = 0;
    state.browse.view = "verses";
    state.fromRef = "";
    showBrowseShell();
    setDeepView(true);
    closeNav();
    renderBrowse();
  }

  function renderBookButtons(testament) {
    return (state.books || []).filter((b) => b.t === testament).map((b) => {
      const name = bookDisplayName(b.id);
      return '<button type="button" class="cc-book-btn" data-book="' + esc(b.id) +
        '" aria-label="' + esc(name) + '" title="' + esc(name) + '">' +
        esc(bookAbbr(b.id)) + "</button>";
    }).join("");
  }

  function renderBrowse() {
    if (!browseBody) return;
    const view = state.browse.view;
    const mobileTabs = window.matchMedia("(max-width:39.99rem)").matches;
    if (view === "books") {
      if (testamentEl) testamentEl.hidden = !mobileTabs;
      if (browseHead) {
        browseHead.hidden = true;
        browseHead.innerHTML = "";
      }
      if (testamentEl) {
        testamentEl.querySelectorAll("[data-testament]").forEach((btn) => {
          btn.setAttribute("aria-selected", btn.getAttribute("data-testament") === state.browse.testament ? "true" : "false");
        });
      }
      if (mobileTabs) {
        browseBody.innerHTML = '<div class="cc-book-grid">' + renderBookButtons(state.browse.testament) + "</div>";
      } else {
        browseBody.innerHTML =
          '<section class="cc-book-section"><h2>Old Testament (39)</h2><div class="cc-book-grid">' +
          renderBookButtons("OT") + "</div></section>" +
          '<section class="cc-book-section"><h2>New Testament (27)</h2><div class="cc-book-grid">' +
          renderBookButtons("NT") + "</div></section>";
      }
    } else if (view === "chapters") {
      if (testamentEl) testamentEl.hidden = true;
      const book = state.browse.book;
      const name = bookDisplayName(book);
      if (browseHead) {
        browseHead.hidden = false;
        browseHead.innerHTML = crumbHtml(browseCrumbs()) +
          '<h2 class="cc-browse-title">' + esc(name) + "</h2>" +
          '<p class="cc-browse-sub">Choose a chapter</p>';
      }
      const chapters = state.chapters[book] || [];
      browseBody.innerHTML = '<div class="cc-num-grid-browse">' + chapters.map((n) =>
        '<button type="button" class="cc-num-btn" data-chapter="' + n + '">' + n + "</button>"
      ).join("") + "</div>";
    } else {
      if (testamentEl) testamentEl.hidden = true;
      const book = state.browse.book;
      const chapter = state.browse.chapter;
      const name = bookDisplayName(book);
      if (browseHead) {
        browseHead.hidden = false;
        browseHead.innerHTML = crumbHtml(browseCrumbs()) +
          '<h2 class="cc-browse-title">' + esc(name) + (isSingleChapter(book) ? "" : " " + chapter) + "</h2>" +
          '<p class="cc-browse-sub">Choose a verse</p>';
      }
      const verses = state.verseNums[book + "." + chapter] || [];
      browseBody.innerHTML = '<div class="cc-num-grid-browse">' + verses.map((n) =>
        '<button type="button" class="cc-num-btn" data-verse-pick="' + n + '">' + n + "</button>"
      ).join("") + "</div>";
    }
    bindCrumbs(browseHead);
    const currentCrumb = browseHead && browseHead.querySelector("[aria-current='true']");
    if (currentCrumb && currentCrumb.scrollIntoView) {
      currentCrumb.scrollIntoView({ inline: "nearest", block: "nearest" });
    }
    browseBody.querySelectorAll("[data-book]").forEach((btn) => {
      btn.addEventListener("click", () => openBookView(btn.getAttribute("data-book")));
    });
    browseBody.querySelectorAll("[data-chapter]").forEach((btn) => {
      btn.addEventListener("click", () => openChapterView(state.browse.book, Number(btn.getAttribute("data-chapter"))));
    });
    browseBody.querySelectorAll("[data-verse-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ref = state.browse.book + "." + state.browse.chapter + "." + Number(btn.getAttribute("data-verse-pick"));
        setHash("v=" + encodeURIComponent(ref));
        state.tab = "translations";
        state.trail = [];
        renderVerse(ref);
      });
    });
  }

  function trailLabelForWord(strong) {
    const lex = lexOf(strong);
    return xlitOf(lex) || lex.l || strong;
  }

  function pushTrail(step) {
    const last = state.trail[state.trail.length - 1];
    if (last && last.kind === step.kind && last.id === step.id) return;
    state.trail.push(step);
  }

  function renderTrail(wordLabel) {
    const crumbs = resultCrumbs(wordLabel || "");
    if (!crumbs.length) {
      trailEl.hidden = true;
      trailEl.innerHTML = "";
      return;
    }
    trailEl.hidden = false;
    trailEl.innerHTML = crumbs.map((item, i) => {
      const current = i === crumbs.length - 1 ? ' aria-current="true"' : "";
      const sep = i ? '<span class="cc-trail-sep" aria-hidden="true">&gt;</span>' : "";
      return sep + '<button type="button" data-crumb="' + esc(item.kind) + '"' +
        (item.id ? ' data-id="' + esc(item.id) + '"' : "") + current + ">" + esc(item.label) + "</button>";
    }).join("");
    bindCrumbs(trailEl);
    const current = trailEl.querySelector("[aria-current='true']");
    if (current && current.scrollIntoView) {
      current.scrollIntoView({ inline: "nearest", block: "nearest" });
    }
  }

  async function restoreStep(step) {
    if (!step) return;
    if (step.kind === "verse") await renderVerse(step.id, step.strong || "", true);
    else if (step.kind === "word") await renderWord(step.id, 0, true);
    else if (step.kind === "number") await renderNumber(Number(step.id), true);
    else if (step.kind === "english") await renderEnglish(step.id, true);
  }

  function showResults(html, wordLabel) {
    hideBrowse();
    results.hidden = false;
    setDeepView(true);
    closeNav();
    renderTrail(wordLabel);
    out.innerHTML = html;
    if (!state.skipScroll) {
      const rect = results.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.72) {
        results.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    state.skipScroll = false;
  }

  function wordTokens(text) {
    return cleanEnglish(text).split(/(\s+)/).filter((t) => t.length);
  }

  function normToken(tok) {
    return tok.toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, "");
  }

  function transSpread(verse) {
    const sets = TRANS.map((pair) => {
      const set = new Set();
      wordTokens(verse[pair[1]] || "").forEach((tok) => {
        const n = normToken(tok);
        if (n) set.add(n);
      });
      return set;
    });
    return '<div class="cc-spread">' + TRANS.map((pair, idx) => {
      const text = verse[pair[1]] || "";
      if (!text) {
        return '<div class="cc-trans"><b>' + pair[0] + "</b><p>This verse is not in this translation.</p></div>";
      }
      const html = wordTokens(text).map((tok) => {
        if (/^\s+$/.test(tok)) return tok;
        const n = normToken(tok);
        const shared = n && sets.every((set) => set.has(n));
        return shared ? esc(tok) : '<mark class="cc-diff">' + esc(tok) + "</mark>";
      }).join("");
      return '<div class="cc-trans"><b>' + pair[0] + "</b><p>" + html + "</p></div>";
    }).join("") + "</div>";
  }

  function letterStrip(rows, lang) {
    if (!rows.length) return "";
    const rtl = lang === "heb";
    const dir = rtl
      ? '<p class="cc-dir">Hebrew is read from right to left.</p>'
      : '<p class="cc-dir">Greek is read from left to right.</p>';
    const cols = rows.map((r) => {
      const picto = rtl && (r.t || r.o)
        ? '<span class="cc-picto">' + esc(r.t || r.o) + "</span>"
        : "";
      return '<div class="cc-letter-col">' +
        '<div class="glyph"' + (rtl ? ' dir="rtl"' : "") + ">" + esc(r.l) + "</div>" +
        '<div class="cc-letter-name">' + esc(r.n) + "</div>" +
        picto +
        '<div class="cc-letter-val">' + r.v + "</div>" +
        "</div>";
    }).join("");
    const fit = rows.length <= 7 ? " cc-strip-fit" : "";
    return dir + '<div class="cc-strip' + fit + '" dir="' + (rtl ? "rtl" : "ltr") + '"><div class="cc-strip-row">' + cols + "</div></div>";
  }

  function sumLine(rows, total) {
    if (!rows.length) return "";
    return '<p class="cc-sum">' + rows.map((r) => r.v).join(" + ") + " = <b>" + total + "</b></p>" +
      '<div class="cc-theme"><b>Symbolic theme</b><p>' + esc(symbolicThemeNote(total)) + "</p></div>";
  }

  function numberChips(values) {
    const hits = NUMBERS.filter((n) => values.indexOf(n) !== -1);
    if (!hits.length) return "";
    return '<div class="cc-chips">' + hits.map((n) =>
      '<button type="button" class="cc-chip" data-num="' + n + '">Number ' + n + "</button>"
    ).join("") + "</div>";
  }

  function verseNumberHits(verse) {
    const blob = TRANS.map((p) => cleanEnglish(verse[p[1]] || "")).join(" ").toLowerCase();
    const words = {
      3: ["three", "third"], 4: ["four", "fourth"], 7: ["seven", "seventh"],
      8: ["eight", "eighth"], 12: ["twelve", "twelfth"], 40: ["forty"], 70: ["seventy"],
    };
    return NUMBERS.filter((n) => (words[n] || []).some((w) => blob.indexOf(w) !== -1) || blob.indexOf(String(n)) !== -1);
  }

  function bridgeCards(lex, lang) {
    const links = lang === "heb" ? (lex.nt || []) : (lex.ot || []);
    if (!links.length) return "";
    return links.map((link) => {
      const x = link.x || link.s;
      const gloss = link.g || "";
      const shown = cleanXlit(x) || x;
      const line = lang === "heb"
        ? "The Greek Old Testament often uses <b>" + esc(shown) + "</b>" + (gloss ? " (" + esc(gloss) + ")" : "") + " for this Hebrew word."
        : "Echoes Hebrew <b>" + esc(shown) + "</b>" + (gloss ? " (" + esc(gloss) + ")" : "") + " in the Old Testament.";
      return '<div class="cc-bridge">' +
        "<p>" + line + "</p>" +
        '<div class="cc-bridge-actions">' +
          '<button type="button" class="btn btn-gold cc-bridge-pill" data-strong="' + esc(link.s) +
          '" data-preview="' + esc(link.s) + '">Explore ' + esc(cleanXlit(x) || x) + "</button>" +
        "</div></div>";
    }).join("");
  }

  function scholarNotes(lex) {
    const raw = cleanScholar(lex.def || "");
    const lsj = lex.lsj ? cleanScholar(lex.lsj) : "";
    const senses = sensesOf(lex);
    if (!raw && !lsj && !senses.length) return "";
    return '<details class="cc-notes"><summary>Scholar notes</summary>' +
      (senses.length ? "<p>Short glosses: " + esc(senses.join(", ")) + "</p>" : "") +
      (raw ? "<p>" + esc(raw) + "</p>" : "") +
      (lsj ? "<p>" + esc(lsj) + "</p>" : "") +
      "</details>";
  }

  function tabsHtml(kind, active) {
    const tabs = kind === "word"
      ? [["meaning", "Meaning"], ["translations", "Translations"], ["letters", "Letters & Numbers"], ["manuscripts", "Manuscripts"], ["verses", "Verses"]]
      : [["translations", "Translations"], ["manuscripts", "Manuscripts"], ["verses", "Verses"]];
    return '<div class="cc-tabs-wrap"><div class="cc-tabs" role="tablist">' + tabs.map((t) =>
      '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === active ? "true" : "false") + '">' +
      t[1] + "</button>"
    ).join("") + "</div></div>";
  }

  function bindTabs() {
    out.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.getAttribute("data-tab");
        out.querySelectorAll("[data-tab]").forEach((b) => {
          b.setAttribute("aria-selected", b.getAttribute("data-tab") === state.tab ? "true" : "false");
        });
        out.querySelectorAll("[data-panel]").forEach((panel) => {
          panel.hidden = panel.getAttribute("data-panel") !== state.tab;
        });
      });
    });
  }

  function ensurePeekDom() {
    if ($("cc-peek")) return;
    const peek = document.createElement("div");
    peek.id = "cc-peek";
    peek.className = "cc-peek";
    peek.hidden = true;
    peek.setAttribute("role", "dialog");
    const back = document.createElement("div");
    back.id = "cc-sheet-back";
    back.className = "cc-sheet-back";
    back.hidden = true;
    const sheet = document.createElement("div");
    sheet.id = "cc-sheet";
    sheet.className = "cc-sheet";
    sheet.hidden = true;
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    document.body.appendChild(peek);
    document.body.appendChild(back);
    document.body.appendChild(sheet);
    back.addEventListener("click", closePeek);
    peek.addEventListener("click", () => {
      if (state.peek && state.peek.strong) openWord(state.peek.strong);
    });
  }

  function peekHtml(strong, sample) {
    const lex = lexOf(strong);
    const lang = lex.lang || (strong.charAt(0) === "H" ? "heb" : "grc");
    const lemma = (sample && sample[0]) || lex.l || strong;
    let mini = "";
    if (lang === "heb") {
      const br = hebrewBreakdown(lemma);
      mini = '<div class="cc-peek-mini">' + br.rows.map((r) =>
        "<span>" + esc(r.l) + " " + r.v + "</span>"
      ).join("") + (br.rows.length ? "<span>Total " + br.total + "</span>" : "") + "</div>";
    }
    return "<h3" + (lang === "heb" ? ' dir="rtl"' : "") + ">" + esc(lex.l || lemma) + "</h3>" +
      '<p class="cc-xlit">' + esc(xlitOf(lex, sample)) + "</p>" +
      "<p>" + esc(firstSentence(explainOf(strong, lex))) + "</p>" +
      mini +
      '<button type="button" class="btn btn-gold" data-explore="' + esc(strong) + '">Explore full word</button>';
  }

  function placePeek(anchor) {
    const peek = $("cc-peek");
    const rect = anchor.getBoundingClientRect();
    const pad = 8;
    peek.hidden = false;
    const pw = peek.offsetWidth;
    const ph = peek.offsetHeight;
    let left = rect.left;
    let top = rect.bottom + pad;
    if (left + pw > window.innerWidth - pad) left = window.innerWidth - pw - pad;
    if (left < pad) left = pad;
    if (top + ph > window.innerHeight - pad) top = rect.top - ph - pad;
    if (top < pad) top = pad;
    peek.style.left = left + "px";
    peek.style.top = top + "px";
  }

  function openDesktopPeek(anchor, strong, sample) {
    ensurePeekDom();
    state.peek = { strong: strong };
    const peek = $("cc-peek");
    peek.innerHTML = peekHtml(strong, sample);
    bindExploreButton(peek.querySelector("[data-explore]"), strong);
    placePeek(anchor);
  }

  function openSheet(strong, sample) {
    ensurePeekDom();
    state.peek = { strong: strong };
    const sheet = $("cc-sheet");
    const back = $("cc-sheet-back");
    sheet.innerHTML = '<div class="cc-sheet-handle" aria-hidden="true"></div>' +
      '<button type="button" class="cc-sheet-close" aria-label="Close preview">×</button>' +
      peekHtml(strong, sample);
    sheet.hidden = false;
    back.hidden = false;
    document.body.classList.add("cc-sheet-open");
    sheet.querySelector(".cc-sheet-close").addEventListener("click", closePeek);
    bindExploreButton(sheet.querySelector("[data-explore]"), strong);
    bindSheetDrag(sheet);
  }

  function bindExploreButton(btn, strong) {
    if (!btn) return;
    let opened = false;
    const go = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (opened) return;
      opened = true;
      openWord(strong);
    };
    btn.addEventListener("click", go);
    btn.addEventListener("pointerup", go);
  }

  function bindSheetDrag(sheet) {
    let startY = 0;
    let dy = 0;
    let tracking = false;
    const onStart = (e) => {
      if (e.target && e.target.closest && e.target.closest("button")) {
        tracking = false;
        dy = 0;
        return;
      }
      tracking = true;
      startY = (e.touches ? e.touches[0].clientY : e.clientY);
      dy = 0;
    };
    const onMove = (e) => {
      if (!tracking) return;
      const y = (e.touches ? e.touches[0].clientY : e.clientY);
      dy = Math.max(0, y - startY);
      sheet.style.transform = "translateY(" + dy + "px)";
    };
    const onEnd = () => {
      sheet.style.transform = "";
      if (tracking && dy > 70) closePeek();
      tracking = false;
    };
    sheet.ontouchstart = onStart;
    sheet.ontouchmove = onMove;
    sheet.ontouchend = onEnd;
  }

  function closePeek() {
    const peek = $("cc-peek");
    const sheet = $("cc-sheet");
    const back = $("cc-sheet-back");
    if (peek) peek.hidden = true;
    if (sheet) {
      sheet.hidden = true;
      sheet.style.transform = "";
    }
    if (back) back.hidden = true;
    document.body.classList.remove("cc-sheet-open");
    state.peek = null;
  }

  async function openWord(strong) {
    closePeek();
    state.tab = "meaning";
    setHash("q=" + encodeURIComponent(strong));
    await renderWord(strong, 0);
    const card = out.querySelector(".cc-card");
    if (card && card.getBoundingClientRect().top > window.innerHeight * 0.55) {
      card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function manuscriptNotesGreek(words, ref) {
    const diffs = [];
    (words || []).forEach((w) => {
      const flags = w[9];
      if (!flags) return;
      const missing = ["NA28", "SBL", "TR", "Byz"].filter((k) => !flags[k]);
      const present = ["NA28", "SBL", "TR", "Byz"].filter((k) => flags[k]);
      if (missing.length && present.length) {
        diffs.push(esc(w[0]) + " is in " + present.join(", ") + " and absent from " + missing.join(", ") + ".");
      } else if (!present.length) {
        diffs.push(esc(w[0]) + " is not marked in the four major editions.");
      }
    });
    if (!diffs.length) {
      return '<p class="cc-quiet">Included in all four major Greek editions (NA28, SBL, TR, Byz).</p>';
    }
    return diffs.map((d) => '<div class="cc-diffnote"><p>' + d + "</p></div>").join("");
  }

  async function manuscriptNotesHebrew(verse, ref) {
    const notes = [];
    (verse.w || []).forEach((w) => {
      if (w[5] && w[5] !== "L") {
        notes.push("One Hebrew reading in this verse follows a variant text type rather than the Leningrad text.");
      }
    });
    const book = ref.split(".")[0];
    const lxx = await lxxShard(book);
    const row = lxx && lxx.verses ? lxx.verses[ref] : null;
    if (row) {
      const hebCount = (verse.w || []).length;
      const lxxCount = (row.w || []).length;
      if (hebCount !== lxxCount) {
        notes.push("The Hebrew verse has " + hebCount + " tagged words. The Greek Old Testament has " + lxxCount + ".");
      }
      notes.push("Greek Old Testament reading: " + (row.t || ""));
    }
    if (!notes.length) {
      return '<p class="cc-quiet">The Hebrew manuscripts used here agree, and no extra wording note is stored for this verse.</p>';
    }
    return notes.map((n) => '<div class="cc-diffnote"><p>' + esc(n) + "</p></div>").join("");
  }

  async function renderVerse(ref, highlightStrong, fromTrail) {
    closePeek();
    const book = ref.split(".")[0];
    const shard = await bookShard(book);
    const verse = shard.verses[ref];
    if (!verse) {
      showResults('<div class="cc-card"><p>No verse found for ' + esc(prettyRef(ref)) + ".</p></div>");
      return;
    }
    state.fromRef = ref;
    setBrowseFromRef(ref);
    state.browse.view = "verses";
    if (!fromTrail) pushTrail({ kind: "verse", id: ref, label: prettyRef(ref), strong: highlightStrong || "" });
    const meta = bookMeta(book);
    const isHeb = meta && meta.t === "OT";
    const words = verse.w || [];
    const orig = words.map((w, i) => {
      const strong = w[2] || "";
      const mark = highlightStrong && strong === highlightStrong ? " style=\"border-color:var(--gold-fill)\"" : "";
      return '<button type="button" class="cc-word" data-strong="' + esc(strong) +
        '" data-ref="' + esc(ref) + '" data-i="' + i + '" data-preview="' + esc(strong) + '"' + mark + ">" +
        esc(w[0]) + "<small>" + esc(cleanXlit(w[1]) || w[4] || strong) + "</small></button>";
    }).join(" ");

    if (state.tab !== "translations" && state.tab !== "manuscripts" && state.tab !== "verses") {
      state.tab = "translations";
    }

    const xref = await xrefShard(book);
    const links = (xref.verses && xref.verses[ref]) || [];
    const xrefHtml = links.length
      ? '<ul class="cc-occ">' + links.map((x) => {
          const id = x.id && state.refs.includes(x.id) ? x.id : null;
          const label = id ? prettyRef(id) : x.to;
          return "<li>" + (id
            ? '<a href="#v=' + encodeURIComponent(id) + '" data-verse="' + esc(id) + '">' + esc(label) + "</a>"
            : esc(x.to)) + "</li>";
        }).join("") + "</ul>"
      : "<p>No cross-references are listed for this verse.</p>";

    const ms = isHeb ? await manuscriptNotesHebrew(verse, ref) : manuscriptNotesGreek(words, ref);
    const numHits = verseNumberHits(verse);
    const prevRef = neighborVerse(ref, -1);
    const nextRef = neighborVerse(ref, 1);
    const bsb = cleanEnglish(verse.bsb || "");
    const verseText = bsb
      ? '<p class="cc-verse-text"><span class="cc-verse-bsb">BSB</span> ' + esc(bsb) + "</p>"
      : "";

    showResults(
      '<article class="cc-card">' +
        '<div class="cc-verse-head">' +
          verseArrow(-1, prevRef) +
          "<h2 class=\"stitle\">" + esc(prettyRef(ref)) + "</h2>" +
          verseArrow(1, nextRef) +
        "</div>" +
        verseText +
        (isHeb ? '<p class="cc-dir">Reads right to left</p>' : "") +
        '<p class="cc-orig"' + (isHeb ? ' dir="rtl"' : "") + ">" + orig + "</p>" +
        numberChips(numHits) +
      "</article>" +
      tabsHtml("verse", state.tab) +
      '<div class="cc-panel cc-tabpanel" data-panel="translations"' + (state.tab === "translations" ? "" : " hidden") + ">" +
        transSpread(verse) +
      "</div>" +
      '<div class="cc-panel cc-tabpanel" data-panel="manuscripts"' + (state.tab === "manuscripts" ? "" : " hidden") + ">" +
        ms +
      "</div>" +
      '<div class="cc-panel cc-tabpanel" data-panel="verses"' + (state.tab === "verses" ? "" : " hidden") + ">" +
        xrefHtml +
      "</div>"
    );
    bindTabs();
    bindJumps();
  }

  async function firstSample(strong, occ) {
    const refs = [];
    if (state.fromRef) refs.push(state.fromRef);
    // Keep fromRef first only when that verse actually contains the word.
    (occ.v || []).slice(0, 8).forEach((id) => {
      const ref = state.refs[id];
      if (ref && refs.indexOf(ref) === -1) refs.push(ref);
    });
    for (const ref of refs) {
      const shard = await bookShard(ref.split(".")[0]);
      const verse = shard.verses[ref];
      if (!verse) continue;
      const sample = (verse.w || []).find((w) => w[2] === strong);
      if (sample) return { ref: ref, verse: verse, sample: sample };
    }
    return { ref: refs[0] || "", verse: null, sample: null };
  }

  async function renderWord(strong, page, fromTrail) {
    closePeek();
    page = page || 0;
    const seq = ++state.renderSeq;
    const lex = lexOf(strong);
    const lang = lex.lang || (strong.charAt(0) === "H" ? "heb" : "grc");
    const lemma = lex.l || strong;
    if (state.fromRef) setBrowseFromRef(state.fromRef);
    if (!fromTrail) {
      pushTrail({ kind: "word", id: strong, label: trailLabelForWord(strong) });
      if (!page) state.tab = "meaning";
    }
    if (["meaning", "translations", "letters", "manuscripts", "verses"].indexOf(state.tab) === -1) {
      state.tab = "meaning";
    }

    let lettersHtml = "";
    if (lang === "heb") {
      const br = hebrewBreakdown(lemma);
      const values = br.rows.map((r) => r.v).concat([br.total]);
      lettersHtml = letterStrip(br.rows, "heb") + sumLine(br.rows, br.total) + numberChips(values);
    } else {
      const br = greekLetters(lemma);
      const values = br.rows.map((r) => r.v).concat([br.total]);
      lettersHtml = letterStrip(br.rows, "grc") + sumLine(br.rows, br.total) + numberChips(values);
    }

    showResults(
      '<article class="cc-card">' +
        '<h2 class="stitle cc-lemma-word"' + (lang === "heb" ? ' dir="rtl"' : "") + ">" + esc(lemma) + "</h2>" +
        '<p class="cc-xlit">' + esc(xlitOf(lex)) + " · " + esc(strong) + "</p>" +
      "</article>" +
      tabsHtml("word", state.tab) +
      '<div class="cc-panel cc-tabpanel" data-panel="meaning"' + (state.tab === "meaning" ? "" : " hidden") + ">" +
        '<p class="cc-explain">' + esc(explainOf(strong, lex)) + "</p>" +
        '<div class="cc-sense-tags">' + sensesOf(lex).map((s) => "<span>" + esc(s) + "</span>").join("") + "</div>" +
        "<p>" + esc(usageLine(lex, { n: lex.n, vc: lex.vc })) + "</p>" +
        (lex.pos ? "<p>" + esc(lex.pos) + "</p>" : "") +
        bridgeCards(lex, lang) +
        scholarNotes(lex) +
      "</div>" +
      '<div class="cc-panel cc-tabpanel" data-panel="translations"' + (state.tab === "translations" ? "" : " hidden") + ">" +
        "<p>Loading a sample verse.</p>" +
      "</div>" +
      '<div class="cc-panel cc-tabpanel" data-panel="letters"' + (state.tab === "letters" ? "" : " hidden") + ">" +
        lettersHtml +
      "</div>" +
      '<div class="cc-panel cc-tabpanel" data-panel="manuscripts"' + (state.tab === "manuscripts" ? "" : " hidden") + ">" +
        "<p>Loading manuscript notes.</p>" +
      "</div>" +
      '<div class="cc-panel cc-tabpanel" data-panel="verses"' + (state.tab === "verses" ? "" : " hidden") + ">" +
        "<p>Loading verses.</p>" +
      "</div>",
      trailLabelForWord(strong)
    );
    bindTabs();
    bindJumps();
    setStatus("");

    const occ = await occFor(strong);
    if (seq !== state.renderSeq) return;
    const start = page * PAGE;
    const slice = (occ.v || []).slice(start, start + PAGE);
    const refs = slice.map((id) => state.refs[id]).filter(Boolean);
    const found = await firstSample(strong, occ);
    if (seq !== state.renderSeq) return;
    const sample = found.sample;
    const sampleInContext = !!(sample && state.fromRef && found.ref === state.fromRef);
    const surface = sample ? sample[0] : "";
    const showForm = sampleInContext && surface && !sameForm(surface, lemma);
    const glossHint = (sample && sample[4] ? cleanEnglish(sample[4]).replace(/[\[\]<>]/g, "") : sensesOf(lex)[0]) || "";
    const grammar = sampleInContext && sample ? plainMorph(sample[7], glossHint) : (lex.pos || "");

    let ms = '<p class="cc-quiet">No manuscript note is stored for this word.</p>';
    if (found.verse && found.ref) {
      if (lang === "grc") ms = manuscriptNotesGreek(found.verse.w, found.ref);
      else ms = await manuscriptNotesHebrew(found.verse, found.ref);
    }
    if (seq !== state.renderSeq) return;

    const occItems = [];
    for (const ref of refs) {
      const shard = await bookShard(ref.split(".")[0]);
      if (seq !== state.renderSeq) return;
      const verse = shard.verses[ref] || {};
      occItems.push('<li><a href="#v=' + encodeURIComponent(ref) + '" data-verse="' + esc(ref) +
        '" data-strong="' + esc(strong) + '">' + esc(prettyRef(ref)) + "</a> " +
        esc(cleanEnglish(verse.bsb || "")) + "</li>");
    }
    const pages = Math.max(1, Math.ceil((occ.v || []).length / PAGE));
    const transVerse = found.verse;
    const transHtml = transVerse
      ? '<p class="cc-meta">Translations of ' + esc(prettyRef(found.ref)) + ". Highlighted words are the places the five translations differ.</p>" + transSpread(transVerse)
      : "<p>No sample verse is stored for this word.</p>";

    const meaning = out.querySelector('[data-panel="meaning"]');
    const translations = out.querySelector('[data-panel="translations"]');
    const manuscripts = out.querySelector('[data-panel="manuscripts"]');
    const versesPanel = out.querySelector('[data-panel="verses"]');
    const card = out.querySelector(".cc-card");
    if (card && showForm) {
      const form = document.createElement("p");
      form.className = "cc-form";
      if (lang === "heb") form.setAttribute("dir", "rtl");
      form.textContent = "Form in this verse: " + surface;
      card.appendChild(form);
    }
    if (meaning) {
      meaning.innerHTML =
        '<p class="cc-explain">' + esc(explainOf(strong, lex)) + "</p>" +
        '<div class="cc-sense-tags">' + sensesOf(lex).map((s) => "<span>" + esc(s) + "</span>").join("") + "</div>" +
        "<p>" + esc(usageLine(lex, occ)) + "</p>" +
        (grammar ? "<p>" + esc(grammar) + "</p>" : "") +
        bridgeCards(lex, lang) +
        scholarNotes(lex);
    }
    if (translations) translations.innerHTML = transHtml;
    if (manuscripts) manuscripts.innerHTML = ms;
    if (versesPanel) {
      versesPanel.innerHTML =
        (occItems.length ? '<ul class="cc-occ">' + occItems.join("") + "</ul>" : "<p>No tagged occurrences.</p>") +
        '<div class="cc-pager">' +
          '<button type="button" data-page="' + (page - 1) + '" data-strong="' + esc(strong) + '"' + (page <= 0 ? " disabled" : "") + ">Previous</button>" +
          "<span>Page " + (page + 1) + " of " + pages + "</span>" +
          '<button type="button" data-page="' + (page + 1) + '" data-strong="' + esc(strong) + '"' + (page + 1 >= pages ? " disabled" : "") + ">Next</button>" +
        "</div>";
    }
    bindTabs();
    bindJumps();
  }

  async function renderEnglish(word, fromTrail) {
    closePeek();
    if (!fromTrail) pushTrail({ kind: "english", id: word, label: word });
    const ids = state.english[word] || [];
    if (!ids.length) {
      showNoMatch(word);
      return;
    }
    const refs = ids.slice(0, 80).map((id) => state.refs[id]);
    const items = [];
    for (const ref of refs) {
      const shard = await bookShard(ref.split(".")[0]);
      const verse = shard.verses[ref] || {};
      items.push('<li><a href="#v=' + encodeURIComponent(ref) + '" data-verse="' + esc(ref) + '">' +
        esc(prettyRef(ref)) + "</a> " + esc(cleanEnglish(verse.bsb || "")) + "</li>");
    }
    showResults(
      '<div class="cc-card"><h2 class="stitle">' + esc(word) + "</h2>" +
      "<p>" + countLabel(ids.length, "verse", "verses") + " in the Berean Standard Bible " +
      (ids.length === 1 ? "contains" : "contain") + " this word.</p></div>" +
      '<div class="cc-panel"><ul class="cc-occ">' + items.join("") + "</ul>" +
      (ids.length > 80 ? "<p class=\"cc-meta\">Showing the first 80 verses.</p>" : "") +
      "</div>"
    );
    bindJumps();
  }

  function xlitMatches(q, prefix) {
    const key = searchKey(q);
    if (!key) return [];
    if (!prefix) return (state.xlitIndex[key] || []).slice();
    const hits = [];
    const seen = {};
    prefixKeys(state.xlitKeys, key, 80).forEach((k) => {
      (state.xlitIndex[k] || []).forEach((s) => {
        if (seen[s]) return;
        seen[s] = true;
        hits.push(s);
      });
    });
    return hits.slice(0, 20);
  }

  function showNoMatch(q) {
    const suggestions = suggestFor(q).slice(0, 6);
    const sugHtml = suggestions.length
      ? '<p>Closest matches:</p><div class="cc-suggest-inline">' + suggestions.map((item) =>
          '<button type="button" class="cc-hit" data-suggest="' + esc(item.q) + '">' + esc(item.label) + "</button>"
        ).join("") + "</div>"
      : "";
    showResults(
      '<div class="cc-card cc-nomatch"><h2 class="stitle">No match</h2>' +
      "<p>Nothing matched \"" + esc(q) + "\". Try a verse, a book and chapter, a Strong's number, or a Greek or Hebrew word.</p>" +
      sugHtml + "</div>"
    );
    out.querySelectorAll("[data-suggest]").forEach((btn) => {
      btn.addEventListener("click", () => runSearch(btn.getAttribute("data-suggest")));
    });
  }

  async function renderOriginal(q, prefix) {
    const list = xlitMatches(q, !!prefix);
    if (list.length === 1) {
      await renderWord(list[0], 0);
      return true;
    }
    if (!list.length) return false;
    showResults(
      '<div class="cc-card"><h2 class="stitle">Original-language matches</h2>' +
      list.map((s) => {
        const lex = lexOf(s);
        return '<button type="button" class="cc-hit" data-strong="' + esc(s) + '"><b>' +
          esc(s) + "</b> " + esc(lex.l || "") + " · " + esc(xlitOf(lex) || "") + " · " +
          esc(countLabel(lex.vc || 0, "verse", "verses")) + "</button>";
      }).join("") + "</div>"
    );
    bindJumps();
    return true;
  }

  async function renderNumber(n, fromTrail) {
    closePeek();
    const item = state.numbers.items[String(n)];
    if (!item) {
      await renderEnglish(String(n), fromTrail);
      return;
    }
    if (!fromTrail) pushTrail({ kind: "number", id: String(n), label: String(n) });
    const examples = (item.examples || []).slice(0, 20).map((ref) =>
      '<li><a href="#v=' + encodeURIComponent(ref) + '" data-verse="' + esc(ref) + '">' +
      esc(prettyRef(ref)) + "</a></li>"
    ).join("");
    const patterns = (item.patterns || []).map((p) =>
      '<li><a href="#v=' + encodeURIComponent(p.ref) + '" data-verse="' + esc(p.ref) + '">' +
      esc(prettyRef(p.ref)) + "</a> " + esc(p.note) + "</li>"
    ).join("");
    const theme = numberThemeHeadline(n);
    const note = ((item.patterns || [])[0] || {}).note || "";
    showResults(
      '<div class="cc-card"><h2 class="stitle">Number ' + n + "</h2>" +
      (theme ? "<p class=\"cc-num-detail-theme\">" + esc(theme) + "</p>" : "") +
      (note ? "<p class=\"cc-num-detail-note\">" + esc(note) + "</p>" : "") +
      "<p class=\"cc-meta\">" + countLabel(item.english_verses, "verse", "verses") + " · " +
      item.hebrew_tokens + " Heb · " + item.greek_tokens + " Grk</p>" +
      "<p class=\"cc-quiet\">Counts come from the tagged Hebrew and Greek text and the Berean Standard Bible.</p></div>" +
      '<div class="cc-panel"><h3>Passages in the text</h3><ul class="cc-occ">' + patterns + "</ul></div>" +
      '<div class="cc-panel"><h3>English examples</h3><ul class="cc-occ">' + examples + "</ul></div>"
    );
    bindJumps();
  }

  function bindPreviewables() {
    const nodes = out.querySelectorAll("[data-preview], .cc-word, .cc-chip, .cc-bridge-pill");
    nodes.forEach((el) => {
      el.addEventListener("mouseenter", async () => {
        if (isTouchUi()) return;
        const strong = el.getAttribute("data-strong") || el.getAttribute("data-preview");
        if (el.classList.contains("cc-chip")) return;
        if (!strong) return;
        let sample = null;
        if (el.classList.contains("cc-word")) {
          const ref = el.getAttribute("data-ref");
          const i = Number(el.getAttribute("data-i"));
          const shard = await bookShard(ref.split(".")[0]);
          sample = shard.verses[ref].w[i];
        }
        openDesktopPeek(el, strong, sample);
      });
      el.addEventListener("mouseleave", () => {
        if (isTouchUi()) return;
        setTimeout(() => {
          const peek = $("cc-peek");
          if (peek && !peek.matches(":hover") && !el.matches(":hover")) closePeek();
        }, 120);
      });
    });
    const peek = $("cc-peek");
    if (peek) {
      peek.addEventListener("mouseleave", () => {
        if (!isTouchUi()) closePeek();
      });
    }
  }

  function bindJumps() {
    out.querySelectorAll("[data-verse]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const ref = el.getAttribute("data-verse");
        const strong = el.getAttribute("data-strong");
        setHash("v=" + encodeURIComponent(ref));
        state.tab = "translations";
        renderVerse(ref, strong);
      });
    });
    out.querySelectorAll("[data-strong]").forEach((el) => {
      if (el.hasAttribute("data-verse") || el.classList.contains("cc-word")) return;
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const strong = el.getAttribute("data-strong");
        if (!strong) return;
        if (isTouchUi() && (el.classList.contains("cc-bridge-pill") || el.hasAttribute("data-preview"))) {
          openSheet(strong, null);
          return;
        }
        state.tab = "meaning";
        if (el.classList.contains("cc-bridge-pill")) state.fromRef = "";
        openWord(strong);
      });
    });
    out.querySelectorAll("[data-page]").forEach((el) => {
      el.addEventListener("click", () => {
        if (el.disabled) return;
        state.tab = "verses";
        renderWord(el.getAttribute("data-strong"), Number(el.getAttribute("data-page")), true);
      });
    });
    out.querySelectorAll(".cc-word").forEach((el) => {
      el.addEventListener("click", async (e) => {
        const ref = el.getAttribute("data-ref");
        const i = Number(el.getAttribute("data-i"));
        const shard = await bookShard(ref.split(".")[0]);
        const word = shard.verses[ref].w[i];
        if (!word || !word[2]) return;
        if (isTouchUi()) {
          e.preventDefault();
          openSheet(word[2], word);
          return;
        }
        state.tab = "meaning";
        state.fromRef = ref;
        openWord(word[2]);
      });
    });
    out.querySelectorAll(".cc-chip").forEach((el) => {
      el.addEventListener("click", () => {
        const n = el.getAttribute("data-num");
        if (isTouchUi()) {
          openNumberSheet(n);
          return;
        }
        state.trail && pushTrail({ kind: "number", id: n, label: n });
        renderNumber(Number(n), true);
      });
      el.addEventListener("mouseenter", () => {
        if (isTouchUi()) return;
        ensurePeekDom();
        const peek = $("cc-peek");
        peek.innerHTML = "<h3>Number " + esc(el.getAttribute("data-num")) + "</h3><p>Open the biblical number view.</p>" +
          '<button type="button" class="btn btn-gold" data-num="' + esc(el.getAttribute("data-num")) + '">Explore number</button>';
        peek.querySelector("[data-num]").addEventListener("click", (ev) => {
          ev.stopPropagation();
          renderNumber(Number(el.getAttribute("data-num")));
        });
        placePeek(el);
      });
    });
    bindPreviewables();
  }

  function openNumberSheet(n) {
    ensurePeekDom();
    const sheet = $("cc-sheet");
    const back = $("cc-sheet-back");
    sheet.innerHTML = '<div class="cc-sheet-handle" aria-hidden="true"></div>' +
      '<button type="button" class="cc-sheet-close" aria-label="Close preview">×</button>' +
      "<h3>Number " + esc(n) + "</h3><p>Open the biblical number view.</p>" +
      '<button type="button" class="btn btn-gold" data-num="' + esc(n) + '">Explore number</button>';
    sheet.hidden = false;
    back.hidden = false;
    document.body.classList.add("cc-sheet-open");
    sheet.querySelector(".cc-sheet-close").addEventListener("click", closePeek);
    const numBtn = sheet.querySelector("[data-num]");
    const openNum = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      closePeek();
      renderNumber(Number(n));
    };
    numBtn.addEventListener("click", openNum);
    numBtn.addEventListener("pointerup", openNum);
    bindSheetDrag(sheet);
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
      if (!query || seen[query]) return;
      seen[query] = true;
      items.push({ q: query, label: label });
    };
    if (!raw) return items;

    (state.books || []).forEach((b) => {
      const name = bookDisplayName(b.id);
      const abbr = bookAbbr(b.id);
      const hay = [name, abbr, b.id].concat(b.aliases || []).join(" ").toLowerCase();
      if (hay.indexOf(lower) !== -1 || searchKey(name).indexOf(key) === 0 || searchKey(abbr).indexOf(key) === 0) {
        const chapterMatch = raw.match(/(\d+)\s*$/);
        if (chapterMatch && (state.chapters[b.id] || []).indexOf(Number(chapterMatch[1])) !== -1) {
          push(name + " " + chapterMatch[1], name + " " + chapterMatch[1]);
        } else {
          push(name, name);
        }
      }
    });

    if (/^[gh]\s*\d+/i.test(raw) || /^\d+$/.test(raw)) {
      const strong = parseStrong(raw.indexOf(" ") === -1 && /^[gh]/i.test(raw) ? raw : raw);
      if (strong && state.lexicon[strong]) push(strong, strong + " · " + (xlitOf(lexOf(strong)) || strong));
      Object.keys(state.lexicon).forEach((s) => {
        if (items.length > 10) return;
        if (s.toLowerCase().indexOf(raw.replace(/\s+/g, "").toLowerCase()) === 0) {
          push(s, s + " · " + (xlitOf(lexOf(s)) || s));
        }
      });
    }

    if (/^\d+$/.test(raw) && state.numbers && state.numbers.items && state.numbers.items[raw]) {
      push(raw, "Number " + raw);
    } else if (/^\d/.test(raw) && state.numbers && state.numbers.items) {
      Object.keys(state.numbers.items).forEach((n) => {
        if (String(n).indexOf(raw) === 0) push(String(n), "Number " + n);
      });
    }

    if (key) {
      const seenStrong = {};
      const addStrong = (s, query) => {
        if (!s || seenStrong[s] || items.length >= 8) return;
        seenStrong[s] = true;
        const lex = lexOf(s);
        push(query || s, (xlitOf(lex) || query || s) + " · " + s);
      };
      (state.xlitIndex[key] || []).forEach((s) => addStrong(s, key));
      prefixKeys(state.xlitKeys, key, 24).forEach((k) => {
        (state.xlitIndex[k] || []).forEach((s) => addStrong(s, k));
      });
      prefixKeys(state.englishKeys, lower, 8).forEach((word) => push(word, word));
    }
    return items.slice(0, 8);
  }

  let suggestTimer = 0;

  function hideSuggest() {
    clearTimeout(suggestTimer);
    const box = $("cc-suggest");
    if (!box) return;
    box.hidden = true;
    box.innerHTML = "";
    const input = $("cc-q");
    if (input) input.setAttribute("aria-expanded", "false");
  }

  function renderSuggest(q) {
    const box = $("cc-suggest");
    const input = $("cc-q");
    if (!box || !input) return;
    const items = suggestFor(q);
    if (!String(q || "").trim() || !items.length) {
      hideSuggest();
      return;
    }
    box.hidden = false;
    input.setAttribute("aria-expanded", "true");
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

  async function runSearch(q, resetTrail) {
    q = String(q || "").trim();
    if (!q) return;
    hideSuggest();
    $("cc-q").value = q;
    if (resetTrail !== false) state.trail = [];
    if (!parseQueryRef(q)) state.fromRef = "";
    setStatus("Searching.");
    try {
      const strong = parseStrong(q);
      if (strong) { state.tab = "meaning"; await renderWord(strong, 0); setStatus(""); return; }
      const ref = parseQueryRef(q);
      if (ref) { state.tab = "translations"; await renderVerse(ref); setStatus(""); return; }
      const chapter = parseQueryChapter(q);
      if (chapter) { openChapterView(chapter.book, chapter.chapter); setStatus(""); return; }
      if (/^\d+$/.test(q)) { await renderNumber(Number(q)); setStatus(""); return; }
      const originalHit = await renderOriginal(q, false);
      if (originalHit) { setStatus(""); return; }
      if (/^[A-Za-z']+$/.test(q) && (state.english[q.toLowerCase()] || []).length) {
        await renderEnglish(q.toLowerCase());
        setStatus("");
        return;
      }
      const prefixHit = await renderOriginal(q, true);
      if (prefixHit) { setStatus(""); return; }
      showNoMatch(q);
      setStatus("");
    } catch (err) {
      console.error(err);
      setStatus("The search could not finish. Reload the page and try again.");
    }
  }

  function numberThemeHeadline(n) {
    const raw = String((state.themes || {})[String(n)] || "").trim();
    const match = raw.match(/points to\s+(.+?)\.?$/i);
    const text = match ? match[1].trim() : raw.replace(/\.$/, "");
    if (!text) return "";
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function fillLetters() {
    const grid = $("cc-letter-grid");
    const base = state.letters.filter((r) => r.n.indexOf("sofit") === -1);
    grid.innerHTML = base.map((r) => {
      const meaning = [r.o, r.t].filter(Boolean).join(", ");
      return '<article class="cc-letter">' +
        '<div class="glyph" dir="rtl">' + esc(r.l) + "</div>" +
        '<div class="cc-letter-copy">' +
        '<p class="cc-letter-name">' + esc(r.n) + "</p>" +
        '<p class="cc-letter-note">' + esc(meaning) + "</p>" +
        "</div>" +
        '<div class="cc-letter-val" aria-label="Numeric value ' + r.v + '">' + r.v + "</div>" +
        "</article>";
    }).join("");
  }

  function fillNumbers() {
    const grid = $("cc-num-grid");
    const items = state.numbers.items || {};
    const keys = Object.keys(items).sort((a, b) => Number(a) - Number(b));
    grid.innerHTML = keys.map((k) => {
      const it = items[k];
      const theme = numberThemeHeadline(k);
      const note = ((it.patterns || [])[0] || {}).note || "";
      const meta = countLabel(it.english_verses, "verse", "verses") + " · " + it.hebrew_tokens + " Heb · " + it.greek_tokens + " Grk";
      const label = "Number " + k + (theme ? ", " + theme : "");
      return '<button type="button" class="cc-num" data-q="' + k + '" aria-label="' + esc(label) + '">' +
        '<span class="cc-num-n">' + k + "</span>" +
        '<span class="cc-num-copy">' +
        '<span class="cc-num-theme">' + esc(theme || ("Number " + k)) + "</span>" +
        (note ? '<span class="cc-num-note">' + esc(note) + "</span>" : "") +
        '<span class="cc-num-meta">' + esc(meta) + "</span>" +
        "</span>" +
        '<span class="cc-num-go" aria-hidden="true"></span>' +
        "</button>";
    }).join("");
    grid.querySelectorAll("[data-q]").forEach((btn) => {
      btn.addEventListener("click", () => runSearch(btn.getAttribute("data-q")));
    });
  }

  async function boot() {
    try {
      ensurePeekDom();
      const [books, lexicon, letters, numbers, orig, english, explainers, themes] = await Promise.all([
        loadJSON("/books.json"),
        loadJSON("/lexicon.json"),
        loadJSON("/letters.json"),
        loadJSON("/numbers.json"),
        loadJSON("/orig.json"),
        loadJSON("/english.json"),
        loadJSON("/word_explainers.json"),
        loadJSON("/number_themes.json"),
      ]);
      state.books = books.books;
      state.refs = books.refs;
      state.lexicon = lexicon.entries || {};
      state.letters = letters.letters || [];
      state.letterMap = {};
      state.letters.forEach((r) => { state.letterMap[r.l] = r; });
      state.numbers = numbers;
      state.orig = orig;
      state.english = english.index || {};
      state.explainers = explainers.entries || {};
      state.themes = themes.items || {};
      state.ready = true;
      buildVerseIndex();
      buildSearchIndex();
      fillLetters();
      fillNumbers();
      setStatus("");
      $("cc-q").value = "";
      const hash = decodeURIComponent((location.hash || "").replace(/^#/, ""));
      const params = new URLSearchParams(location.search);
      if (params.get("q")) runSearch(params.get("q"));
      else if (hash.indexOf("v=") === 0) renderVerse(hash.slice(2));
      else if (hash.indexOf("q=") === 0) runSearch(hash.slice(2));
      else {
        state.skipScroll = true;
        openBooksView();
      }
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
      openBooksView();
      return;
    }
    runSearch(q);
  });
  (function bindTypeahead() {
    const input = $("cc-q");
    if (!input) return;
    let active = -1;
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", "cc-suggest");
    input.setAttribute("aria-expanded", "false");
    input.addEventListener("input", () => {
      clearTimeout(suggestTimer);
      suggestTimer = setTimeout(() => {
        active = -1;
        renderSuggest(input.value);
      }, 60);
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
        input.setAttribute("aria-activedescendant", opts[active].id);
      } else if (e.key === "Enter" && active >= 0 && opts[active]) {
        e.preventDefault();
        hideSuggest();
        runSearch(opts[active].getAttribute("data-suggest"));
      }
    });
    input.addEventListener("blur", () => {
      setTimeout(hideSuggest, 120);
    });
  })();
  document.addEventListener("click", (e) => {
    if (!e.target.closest || e.target.closest(".cc-search")) return;
    hideSuggest();
  });
  if (testamentEl) {
    testamentEl.querySelectorAll("[data-testament]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.browse.testament = btn.getAttribute("data-testament") || "OT";
        state.browse.view = "books";
        renderBrowse();
      });
    });
  }
  window.addEventListener("resize", () => {
    if (!state.ready) return;
    if (!browseSec || browseSec.hidden) return;
    if (state.browse.view === "books") renderBrowse();
    else renderBrowse();
  });
  window.addEventListener("hashchange", () => {
    if (!state.ready || state.applyingHash) return;
    const hash = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    if (hash.indexOf("v=") === 0) renderVerse(hash.slice(2));
    else if (hash.indexOf("q=") === 0) runSearch(hash.slice(2));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closePeek();
      closeNav();
      hideSuggest();
    }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t && t.closest && t.closest("input, textarea, select, [contenteditable='true']")) return;
    if (stepOpenVerse(e.key === "ArrowLeft" ? -1 : 1)) e.preventDefault();
  });

  boot();
})();
