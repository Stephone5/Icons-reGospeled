(function () {
  const DATA = "/concordance-data";
  const PAGE = 40;
  const state = {
    books: null,
    refs: [],
    lexicon: {},
    letters: [],
    letterMap: {},
    numbers: null,
    orig: { forms: {}, lemmas: {} },
    english: {},
    cache: {},
    ready: false,
  };

  const $ = (id) => document.getElementById(id);
  const statusEl = $("cc-status");
  const out = $("cc-out");
  const results = $("cc-results");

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

  function cleanLexicon(text) {
    let s = String(text || "");
    s = s.replace(/<br\s*\/?>/gi, " ");
    s = s.replace(/<\/?(?:b|i|em|strong|ref|re|a|span)(?:\s[^>]*)?>/gi, " ");
    s = s.replace(/<[^>]+>/g, " ");
    s = s.replace(/Ref=['"][^'"]*['"]\s*>?/gi, " ");
    s = s.replace(/\b(?:href|title|ref)=['"][^'"]*['"]/gi, " ");
    s = s.replace(/_{2,}(\d+)/g, " $1.");
    s = s.replace(/_{2,}\(([a-z])\)/gi, " ($1)");
    s = s.replace(/\s+/g, " ").trim();
    s = s.replace(/^[:;\s]+/, "");
    return s;
  }

  function sameForm(a, b) {
    return fold(a).replace(/[^0-9a-z\u0370-\u03ff\u0590-\u05ff]/g, "") ===
      fold(b).replace(/[^0-9a-z\u0370-\u03ff\u0590-\u05ff]/g, "");
  }

  function lxxContentWords(row) {
    const skip = new Set(["G3588", "G2532", "G1161", "G1063", "G1722", "G1519", "G1537"]);
    return (row && row.w ? row.w : []).filter((w) => w[2] && !skip.has(w[2]));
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

  function prettyRef(ref) {
    const [b, c, v] = String(ref).split(".");
    const meta = bookMeta(b);
    return (meta ? meta.name : b) + " " + c + ":" + v;
  }

  function parseQueryRef(q) {
    const m = String(q).trim().match(/^([1-3]?\s*[A-Za-z]+)\.?\s+(\d+)(?::|\.)(\d+)$/);
    if (!m) return null;
    const key = m[1].replace(/\s+/g, " ").trim().toLowerCase();
    const book = (state.books || []).find((b) =>
      b.id.toLowerCase() === key ||
      b.name.toLowerCase() === key ||
      (b.aliases || []).includes(key)
    );
    if (!book) return null;
    return book.id + "." + Number(m[2]) + "." + Number(m[3]);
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

  function greekValue(word) {
    const map = {
      α: 1, β: 2, γ: 3, δ: 4, ε: 5, ϛ: 6, ζ: 7, η: 8, θ: 9, ι: 10,
      κ: 20, λ: 30, μ: 40, ν: 50, ξ: 60, ο: 70, π: 80, ϟ: 90, ρ: 100,
      σ: 200, ς: 200, τ: 300, υ: 400, φ: 500, χ: 600, ψ: 700, ω: 800, ϡ: 900,
    };
    let total = 0;
    for (const ch of fold(word)) total += map[ch] || 0;
    return total;
  }

  function editionBadges(flags) {
    if (!flags) return "";
    return ["NA28", "SBL", "TR", "Byz"].map((k) =>
      '<span class="cc-badge ' + (flags[k] ? "on" : "off") + '">' + k + "</span>"
    ).join("");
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
    statusEl.textContent = msg;
  }

  function showResults(html) {
    results.hidden = false;
    out.innerHTML = html;
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function transBlock(label, text) {
    return '<div class="cc-trans"><b>' + esc(label) + "</b><p>" +
      (text ? esc(text) : "This verse is not in this translation.") + "</p></div>";
  }

  async function renderVerse(ref, highlightStrong) {
    const book = ref.split(".")[0];
    const shard = await bookShard(book);
    const verse = shard.verses[ref];
    if (!verse) {
      showResults('<div class="cc-card"><p>No verse found for ' + esc(prettyRef(ref)) + ".</p></div>");
      return;
    }
    const meta = bookMeta(book);
    const isHeb = meta && meta.t === "OT";
    const words = verse.w || [];
    const orig = words.map((w, i) => {
      const strong = w[2] || "";
      const mark = highlightStrong && strong === highlightStrong ? " style=\"border-color:var(--gold-fill)\"" : "";
      return '<button type="button" class="cc-word" data-strong="' + esc(strong) +
        '" data-ref="' + esc(ref) + '" data-i="' + i + '"' + mark + ">" +
        esc(w[0]) + "<small>" + esc(w[4] || w[1] || strong) + "</small></button>";
    }).join(" ");

    let scribeHtml = "";
    let lxxHtml = "";
    if (!isHeb) {
      scribeHtml = '<div class="cc-panel"><h3>Scribe strip</h3>' +
        '<p>Each Greek word lists the editions that include it: NA28, SBL, TR, and Byz.</p>' +
        '<div class="cc-table-wrap"><table class="cc-table"><thead><tr><th>Word</th><th>Strong\'s</th><th>Editions</th></tr></thead><tbody>' +
        words.map((w) => "<tr><td>" + esc(w[0]) + "</td><td>" + esc(w[2] || "") + "</td><td><div class=\"cc-badges\">" +
          editionBadges(w[9]) + "</div></td></tr>").join("") +
        "</tbody></table></div></div>";
    } else {
      const lxx = await lxxShard(book);
      const row = lxx && lxx.verses ? lxx.verses[ref] : null;
      if (row) {
        const hebCount = words.length;
        const lxxCount = (row.w || []).length;
        const content = lxxContentWords(row);
        scribeHtml = '<div class="cc-panel"><h3>Scribe strip</h3>' +
          "<p>Hebrew text type for this verse is taken from STEP Bible TAHOT. OpenLXX reading:</p>" +
          '<p class="cc-orig">' + esc(row.t) + "</p>" +
          "<p>Hebrew tagged words: " + hebCount + ". OpenLXX tagged words: " + lxxCount + ".</p>" +
          (content.length
            ? "<p>Septuagint content words: " + content.map((w) => esc(w[1] || w[0]) + (w[2] ? " (" + esc(w[2]) + ")" : "")).join(", ") + ".</p>"
            : "") +
          "</div>";
        lxxHtml = '<div class="cc-panel"><h3>Septuagint</h3>' +
          '<p class="cc-orig">' + esc(row.t) + "</p>" +
          '<p class="cc-meta">OpenLXX has ' + lxxCount + " tagged words here. The Hebrew text has " +
          hebCount + " tagged words.</p>" +
          '<div class="cc-table-wrap"><table class="cc-table"><thead><tr><th>Greek</th><th>Lemma</th><th>Strong\'s</th><th>Grammar</th></tr></thead><tbody>' +
          (row.w || []).map((w) => "<tr><td>" + esc(w[0]) + "</td><td>" + esc(w[1]) + "</td><td>" +
            (w[2] ? '<a href="#q=' + encodeURIComponent(w[2]) + '" data-jump="' + esc(w[2]) + '">' + esc(w[2]) + "</a>" : "") +
            "</td><td>" + esc(w[3]) + "</td></tr>").join("") +
          "</tbody></table></div></div>";
      } else {
        scribeHtml = '<div class="cc-panel"><h3>Scribe strip</h3><p>No OpenLXX text is stored for this verse.</p></div>';
        lxxHtml = '<div class="cc-panel"><h3>Septuagint</h3><p>No OpenLXX text is stored for this verse.</p></div>';
      }
    }

    const xref = await xrefShard(book);
    const links = (xref.verses && xref.verses[ref]) || [];
    const xrefHtml = links.length
      ? '<ul class="cc-occ">' + links.map((x) => {
          const id = x.id && state.refs.includes(x.id) ? x.id : null;
          const label = id ? prettyRef(id) : x.to;
          return "<li>" + (id
            ? '<a href="#v=' + encodeURIComponent(id) + '" data-verse="' + esc(id) + '">' + esc(label) + "</a>"
            : esc(x.to)) +
            ' <span class="cc-meta">votes ' + esc(x.votes) + "</span></li>";
        }).join("") + "</ul>"
      : "<p>No OpenBible.info cross-references are listed for this verse.</p>";

    showResults(
      '<article class="cc-card">' +
        "<h2 class=\"stitle\">" + esc(prettyRef(ref)) + "</h2>" +
        '<p class="cc-orig"' + (isHeb ? ' dir="rtl"' : "") + ">" + orig + "</p>" +
        '<p class="cc-meta">Tap a word to open its card, occurrence count, grammar, and letter values.</p>' +
      "</article>" +
      '<div class="cc-panel"><h3>Translation spread</h3><div class="cc-spread">' +
        transBlock("BSB", verse.bsb) + transBlock("WEB", verse.web) +
        transBlock("KJV", verse.kjv) + transBlock("ASV", verse.asv) +
        transBlock("YLT", verse.ylt) +
      "</div></div>" +
      scribeHtml +
      lxxHtml +
      '<div class="cc-panel"><h3>Cross-references</h3>' + xrefHtml + "</div>"
    );
    bindJumps();
  }

  async function renderWord(strong, page) {
    page = page || 0;
    const lex = state.lexicon[strong] || {};
    const occ = await occFor(strong);
    const start = page * PAGE;
    const slice = (occ.v || []).slice(start, start + PAGE);
    const refs = slice.map((id) => state.refs[id]).filter(Boolean);

    let sample = null;
    if (refs[0]) {
      const shard = await bookShard(refs[0].split(".")[0]);
      const verse = shard.verses[refs[0]];
      sample = (verse.w || []).find((w) => w[2] === strong) || (verse.w || [])[0];
    }

    const lang = lex.lang || (strong.charAt(0) === "H" ? "heb" : "grc");
    let valueHtml = "";
    if (sample && lang === "heb") {
      const br = hebrewBreakdown(sample[0]);
      valueHtml = '<div class="cc-panel"><h3>Hebrew letters and value</h3>' +
        '<div class="cc-table-wrap"><table class="cc-table"><thead><tr><th>Letter</th><th>Name</th><th>Origin</th><th>Value</th></tr></thead><tbody>' +
        br.rows.map((r) => "<tr><td>" + esc(r.l) + "</td><td>" + esc(r.n) + "</td><td>" + esc(r.o) + "</td><td>" + r.v + "</td></tr>").join("") +
        "</tbody></table></div><p>Word value: <b>" + br.total + "</b></p></div>";
    } else if (sample) {
      valueHtml = '<div class="cc-panel"><h3>Greek isopsephy</h3><p>' +
        esc(sample[0]) + " = <b>" + greekValue(sample[0]) + "</b></p></div>";
    }

    let scribe = "";
    if (sample && lang === "grc") {
      scribe = '<div class="cc-panel"><h3>Scribe strip</h3><p>Editions that include this form in ' +
        esc(prettyRef(refs[0])) + ":</p><div class=\"cc-badges\">" + editionBadges(sample[9]) + "</div>" +
        (sample[6] ? "<p>Spelling notes: " + esc(sample[6]) + "</p>" : "") +
        "<p class=\"cc-meta\">NA28, SBL, TR, and Byz flags come from STEP Bible TAGNT.</p></div>";
    } else if (sample && refs[0]) {
      const book = refs[0].split(".")[0];
      const lxx = await lxxShard(book);
      const row = lxx && lxx.verses ? lxx.verses[refs[0]] : null;
      const content = lxxContentWords(row);
      scribe = '<div class="cc-panel"><h3>Scribe strip</h3>' +
        "<p>Hebrew text type in " + esc(prettyRef(refs[0])) + ": " + esc(sample[5] || "L") +
        ". L is the Leningrad text, Q is the Qere reading.</p>";
      if (row) {
        scribe += "<p>OpenLXX reading for " + esc(prettyRef(refs[0])) + ":</p>" +
          '<p class="cc-orig">' + esc(row.t) + "</p>";
        if (content.length) {
          scribe += "<p>Septuagint content words: " +
            content.map((w) => esc(w[1] || w[0]) + (w[2] ? " (" + esc(w[2]) + ")" : "")).join(", ") +
            ".</p>";
        }
      } else {
        scribe += "<p>No OpenLXX text is stored for this verse.</p>";
      }
      scribe += "</div>";
    }

    const occItems = [];
    for (const ref of refs) {
      const shard = await bookShard(ref.split(".")[0]);
      const verse = shard.verses[ref] || {};
      occItems.push('<li><a href="#v=' + encodeURIComponent(ref) + '" data-verse="' + esc(ref) +
        '" data-strong="' + esc(strong) + '">' + esc(prettyRef(ref)) + "</a> " +
        esc(verse.bsb || "") + "</li>");
    }

    const pages = Math.max(1, Math.ceil((occ.v || []).length / PAGE));
    const lemma = lex.l || (sample && sample[0]) || strong;
    const surface = sample ? sample[0] : "";
    const showForm = surface && !sameForm(surface, lemma);
    showResults(
      '<article class="cc-card">' +
        '<h2 class="stitle cc-lemma-word"' + (lang === "heb" ? ' dir="rtl"' : "") + ">" + esc(lemma) + "</h2>" +
        (showForm ? '<p class="cc-form"' + (lang === "heb" ? ' dir="rtl"' : "") + ">Form in verse: " + esc(surface) + "</p>" : "") +
        "<p><b>Transliteration:</b> " + esc(lex.x || (sample && sample[1]) || "") + "</p>" +
        "<p><b>Strong's:</b> " + esc(strong) + "</p>" +
        "<p><b>Part of speech:</b> " + esc(lex.m || "") + "</p>" +
        "<p><b>Grammar:</b> " + esc(sample ? sample[7] : "") + "</p>" +
        "<p><b>Gloss:</b> " + esc(cleanLexicon(lex.g || "")) + "</p>" +
        "<p>" + esc(cleanLexicon(lex.def) || "No lexicon entry is stored for this number.") + "</p>" +
        (lex.lsj ? "<p><b>LSJ:</b> " + esc(cleanLexicon(lex.lsj)) + "</p>" : "") +
        "<p><b>Occurrences:</b> " + occ.n + " tagged uses in " + occ.vc +
        " verses, counted across all 31,102 verses.</p>" +
      "</article>" +
      valueHtml + scribe +
      '<div class="cc-panel"><h3>Occurrences</h3>' +
        (occItems.length ? '<ul class="cc-occ">' + occItems.join("") + "</ul>" : "<p>No tagged occurrences.</p>") +
        '<div class="cc-pager">' +
          '<button type="button" data-page="' + (page - 1) + '" data-strong="' + esc(strong) + '"' + (page <= 0 ? " disabled" : "") + ">Previous</button>" +
          "<span>Page " + (page + 1) + " of " + pages + "</span>" +
          '<button type="button" data-page="' + (page + 1) + '" data-strong="' + esc(strong) + '"' + (page + 1 >= pages ? " disabled" : "") + ">Next</button>" +
        "</div></div>"
    );
    bindJumps();
  }

  async function renderEnglish(word) {
    const ids = state.english[word] || [];
    const refs = ids.slice(0, 80).map((id) => state.refs[id]);
    const items = [];
    for (const ref of refs) {
      const shard = await bookShard(ref.split(".")[0]);
      const verse = shard.verses[ref] || {};
      items.push('<li><a href="#v=' + encodeURIComponent(ref) + '" data-verse="' + esc(ref) + '">' +
        esc(prettyRef(ref)) + "</a> " + esc(verse.bsb || "") + "</li>");
    }
    showResults(
      '<div class="cc-card"><h2 class="stitle">' + esc(word) + "</h2>" +
      "<p>" + ids.length + " verses in the Berean Standard Bible contain this word.</p></div>" +
      '<div class="cc-panel"><ul class="cc-occ">' + items.join("") + "</ul>" +
      (ids.length > 80 ? "<p class=\"cc-meta\">Showing the first 80 verses.</p>" : "") +
      "</div>"
    );
    bindJumps();
  }

  async function renderOriginal(q) {
    const key = fold(q);
    const strongs = new Set([].concat(state.orig.forms[key] || [], state.orig.lemmas[key] || []));
    if (!strongs.size) {
      // prefix match
      Object.keys(state.orig.forms).forEach((form) => {
        if (form.indexOf(key) === 0) (state.orig.forms[form] || []).forEach((s) => strongs.add(s));
      });
    }
    const list = Array.from(strongs).slice(0, 20);
    if (list.length === 1) {
      await renderWord(list[0], 0);
      return;
    }
    if (!list.length) {
      showResults('<div class="cc-card"><p>No Greek or Hebrew match for that word.</p></div>');
      return;
    }
    showResults(
      '<div class="cc-card"><h2 class="stitle">Original-language matches</h2>' +
      list.map((s) => {
        const lex = state.lexicon[s] || {};
        return '<button type="button" class="cc-hit" data-strong="' + esc(s) + '"><b>' +
          esc(s) + "</b> " + esc(lex.l || "") + " · " + esc(lex.g || "") + "</button>";
      }).join("") + "</div>"
    );
    bindJumps();
  }

  async function renderNumber(n) {
    const item = state.numbers.items[String(n)];
    if (!item) {
      await renderEnglish(String(n));
      return;
    }
    const examples = (item.examples || []).slice(0, 20).map((ref) =>
      '<li><a href="#v=' + encodeURIComponent(ref) + '" data-verse="' + esc(ref) + '">' +
      esc(prettyRef(ref)) + "</a></li>"
    ).join("");
    const patterns = (item.patterns || []).map((p) =>
      '<li><a href="#v=' + encodeURIComponent(p.ref) + '" data-verse="' + esc(p.ref) + '">' +
      esc(prettyRef(p.ref)) + "</a> " + esc(p.note) + "</li>"
    ).join("");
    showResults(
      '<div class="cc-card"><h2 class="stitle">Number ' + n + "</h2>" +
      "<p>Hebrew tagged uses: <b>" + item.hebrew_tokens + "</b> (Strong's " + esc((item.hebrew_strongs || []).join(", ")) + ").</p>" +
      "<p>Greek tagged uses: <b>" + item.greek_tokens + "</b> (Strong's " + esc((item.greek_strongs || []).join(", ")) + ").</p>" +
      "<p>BSB verses with " + esc((item.english_words || []).join(" or ")) + ": <b>" + item.english_verses + "</b>.</p>" +
      "<p class=\"cc-meta\">Counts are taken from the tagged text and the Berean Standard Bible across all 31,102 verses.</p></div>" +
      '<div class="cc-panel"><h3>Passages in the text</h3><ul class="cc-occ">' + patterns + "</ul></div>" +
      '<div class="cc-panel"><h3>English examples</h3><ul class="cc-occ">' + examples + "</ul></div>"
    );
    bindJumps();
  }

  function bindJumps() {
    out.querySelectorAll("[data-verse]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const ref = el.getAttribute("data-verse");
        const strong = el.getAttribute("data-strong");
        location.hash = "v=" + encodeURIComponent(ref);
        renderVerse(ref, strong);
      });
    });
    out.querySelectorAll("[data-strong]").forEach((el) => {
      if (el.hasAttribute("data-verse") || el.classList.contains("cc-word")) return;
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const strong = el.getAttribute("data-strong");
        if (!strong) return;
        location.hash = "q=" + encodeURIComponent(strong);
        renderWord(strong, 0);
      });
    });
    out.querySelectorAll("[data-jump]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        renderWord(el.getAttribute("data-jump"), 0);
      });
    });
    out.querySelectorAll("[data-page]").forEach((el) => {
      el.addEventListener("click", () => {
        if (el.disabled) return;
        renderWord(el.getAttribute("data-strong"), Number(el.getAttribute("data-page")));
      });
    });
    out.querySelectorAll(".cc-word").forEach((el) => {
      el.addEventListener("click", async () => {
        const ref = el.getAttribute("data-ref");
        const i = Number(el.getAttribute("data-i"));
        const shard = await bookShard(ref.split(".")[0]);
        const word = shard.verses[ref].w[i];
        if (word && word[2]) renderWord(word[2], 0);
      });
    });
  }

  async function runSearch(q) {
    q = String(q || "").trim();
    if (!q) return;
    $("cc-q").value = q;
    setStatus("Searching.");
    try {
      const strong = parseStrong(q);
      if (strong) { await renderWord(strong, 0); setStatus("Showing " + strong + "."); return; }
      const ref = parseQueryRef(q);
      if (ref) { await renderVerse(ref); setStatus("Showing " + prettyRef(ref) + "."); return; }
      if (/^\d+$/.test(q)) { await renderNumber(Number(q)); setStatus("Showing number " + q + "."); return; }
      if (/^[A-Za-z']+$/.test(q)) { await renderEnglish(q.toLowerCase()); setStatus("Showing English matches."); return; }
      await renderOriginal(q);
      setStatus("Showing original-language matches.");
    } catch (err) {
      console.error(err);
      setStatus("The search could not finish. Reload the page and try again.");
    }
  }

  function fillLetters() {
    const grid = $("cc-letter-grid");
    const base = state.letters.filter((r) => r.n.indexOf("sofit") === -1);
    grid.innerHTML = base.map((r) =>
      '<article class="cc-letter"><div class="glyph" dir="rtl">' + esc(r.l) + "</div>" +
      "<p><b>" + esc(r.n) + "</b> · " + r.v + "</p>" +
      "<p>" + esc(r.o) + "</p><p class=\"cc-meta\">" + esc(r.t) + "</p></article>"
    ).join("");
  }

  function fillNumbers() {
    const grid = $("cc-num-grid");
    const items = state.numbers.items || {};
    grid.innerHTML = Object.keys(items).map((k) => {
      const it = items[k];
      return '<article class="cc-num"><button type="button" data-q="' + k + '">' + k + "</button>" +
        "<p>Hebrew uses: " + it.hebrew_tokens + "</p>" +
        "<p>Greek uses: " + it.greek_tokens + "</p>" +
        "<p>BSB verses: " + it.english_verses + "</p></article>";
    }).join("");
    grid.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => runSearch(btn.getAttribute("data-q")));
    });
  }

  async function boot() {
    try {
      const [books, lexicon, letters, numbers, orig, english] = await Promise.all([
        loadJSON("/books.json"),
        loadJSON("/lexicon.json"),
        loadJSON("/letters.json"),
        loadJSON("/numbers.json"),
        loadJSON("/orig.json"),
        loadJSON("/english.json"),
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
      state.ready = true;
      fillLetters();
      fillNumbers();
      setStatus("Ready. " + state.refs.length + " verses are indexed.");
      const hash = decodeURIComponent((location.hash || "").replace(/^#/, ""));
      if (hash.indexOf("v=") === 0) renderVerse(hash.slice(2));
      else if (hash.indexOf("q=") === 0) runSearch(hash.slice(2));
      else {
        const params = new URLSearchParams(location.search);
        if (params.get("q")) runSearch(params.get("q"));
      }
    } catch (err) {
      console.error(err);
      setStatus("The concordance tables could not load.");
    }
  }

  $("cc-form").addEventListener("submit", (e) => {
    e.preventDefault();
    runSearch($("cc-q").value);
  });
  $("cc-quick").querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => runSearch(btn.getAttribute("data-q")));
  });

  boot();
})();
