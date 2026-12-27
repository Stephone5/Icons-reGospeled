#!/usr/bin/env python3
"""Build static word explainers and keep curated notes as the first tier.

Reads the already-built concordance shards. Does not download sources.
"""
from __future__ import annotations

import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "concordance-data"
CURATED_PATH = DATA / "word_explainers_curated.json"
OUT_PATH = DATA / "word_explainers.json"
THEMES_PATH = DATA / "number_themes.json"

CORE = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 40, 70]
CORE_DIGITS = set("12345678")
JUNK_SENSE = re.compile(
    r"^(objectively|subjectively|intrans|trans|syn|later|by meton|abstract|"
    r"metaphorical|see|distributive|connecting.*|emphatic.*)$",
    re.I,
)
EM_DASH = re.compile(r"[\u2014\u2013]")


def load_json(path: Path):
    return json.loads(path.read_text())


def write_json(path: Path, payload) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")))


def clean_text(text: str) -> str:
    s = str(text or "")
    s = EM_DASH.sub(", ", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\[[^\]]*\]", " ", s)
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"\s+", " ", s).strip(" ;,.:")
    return s


def sentence_count(text: str) -> int:
    return len([p for p in re.split(r"(?<=[.!?])\s+", text.strip()) if p])


def ensure_two_or_three(text: str) -> str:
    text = clean_text(text)
    if not text.endswith("."):
        text += "."
    parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", text) if p.strip()]
    if len(parts) > 3:
        parts = parts[:3]
    if len(parts) == 1:
        parts.append("English Bibles use more than one wording for this term, so the surrounding verses still matter.")
    out = " ".join(parts)
    if not out.endswith("."):
        out += "."
    return out


def is_proper(rec: dict) -> bool:
    pos = (rec.get("pos") or "").lower()
    morph = rec.get("m") or ""
    if pos == "proper name":
        return True
    if morph.startswith("N:N"):
        return True
    return False


def clean_senses(rec: dict) -> list[str]:
    out = []
    seen = set()
    for raw in rec.get("senses") or []:
        s = clean_text(raw)
        if not s or JUNK_SENSE.match(s) or len(s) < 2:
            continue
        key = s.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(s)
        if len(out) >= 3:
            break
    if not out:
        g = clean_text(rec.get("g") or "")
        if g:
            out.append(g.split(",")[0].strip())
    return out or ["a biblical term"]


def join_senses(senses: list[str]) -> str:
    if len(senses) == 1:
        return senses[0]
    if len(senses) == 2:
        return senses[0] + " and " + senses[1]
    return senses[0] + ", " + senses[1] + ", and " + senses[2]


def usage_clause(rec: dict) -> str:
    n = int(rec.get("n") or 0)
    vc = int(rec.get("vc") or 0)
    times = "time" if n == 1 else "times"
    verses = "verse" if vc == 1 else "verses"
    if n <= 0:
        return "The tagged text keeps this lemma in the lexicon even where a verse count is thin."
    return f"The tagged Hebrew and Greek text uses it {n} {times} in {vc} {verses}."


def bridge_clause(rec: dict) -> str:
    lang = rec.get("lang")
    if lang == "heb":
        links = rec.get("nt") or []
        if links:
            link = links[0]
            gloss = clean_text(link.get("g") or "")
            name = link.get("x") or link.get("l") or link.get("s")
            extra = f" ({gloss})" if gloss else ""
            return f"The Greek Old Testament often answers it with {name}{extra}."
    else:
        links = rec.get("ot") or []
        if links:
            link = links[0]
            gloss = clean_text(link.get("g") or "")
            name = link.get("x") or link.get("l") or link.get("s")
            extra = f" ({gloss})" if gloss else ""
            return f"It often stands behind the Hebrew {name}{extra} in the Old Testament story."
    return ""


def gloss_clause(glosses: list[str]) -> str:
    clean = []
    seen = set()
    for g in glosses:
        s = clean_text(g).lower()
        s = re.sub(r"[^a-z' ]+", " ", s)
        s = re.sub(r"\s+", " ", s).strip()
        s = re.sub(r"^(and|or|of|the|a|an|to|in|for)\s+", "", s)
        if not s or s in seen or len(s) < 2:
            continue
        seen.add(s)
        clean.append(s)
        if len(clean) >= 4:
            break
    if not clean:
        return "English translations keep a short label here, and the verse around it carries the rest of the sense."
    if len(clean) == 1:
        return f"English lines often render it as {clean[0]}."
    return "English lines render it as " + join_senses(clean) + ", so one short label rarely carries the whole idea."


def synthesize(strong: str, rec: dict, glosses: list[str]) -> str:
    lemma = rec.get("xp") or rec.get("l") or strong
    pos = rec.get("pos") or "word"
    senses = clean_senses(rec)
    sense_text = join_senses(senses)
    if is_proper(rec):
        morph = rec.get("m") or ""
        kind = "place name" if "L" in morph else "personal name"
        text = (
            f"{lemma} is a {kind} in the biblical text. "
            f"{usage_clause(rec)} "
            f"English Bibles keep the name itself, and the surrounding story tells who or what it is."
        )
        return ensure_two_or_three(text)

    first = (
        f"{lemma} is a {pos.lower()} that listeners heard as {sense_text}."
    )
    second = gloss_clause(glosses) if glosses else (
        f"A single English word such as {senses[0]} covers only part of that range."
    )
    third_bits = [usage_clause(rec)]
    bridge = bridge_clause(rec)
    if bridge:
        third_bits.append(bridge)
    third = " ".join(third_bits)
    return ensure_two_or_three(first + " " + second + " " + third)


def collect_glosses() -> dict[str, list[str]]:
    glosses: dict[str, list[str]] = defaultdict(list)
    seen: dict[str, set[str]] = defaultdict(set)
    verse_dir = DATA / "verses"
    for path in sorted(verse_dir.glob("*.json")):
        data = load_json(path)
        for verse in (data.get("verses") or {}).values():
            for word in verse.get("w") or []:
                strong = word[2] if len(word) > 2 else ""
                gloss = word[4] if len(word) > 4 else ""
                if not strong or not gloss:
                    continue
                key = clean_text(gloss).lower()
                if not key or key in seen[strong]:
                    continue
                seen[strong].add(key)
                glosses[strong].append(gloss)
                if len(glosses[strong]) >= 8:
                    continue
    return glosses


def symbolic_theme_note(total: int, themes: dict | None = None) -> str:
    themes = themes or (load_json(THEMES_PATH).get("items") or {})
    n = int(total)
    if n == 373:
        return (
            "373 carries the mirrored digits 3, 7, and 3. "
            "In biblical number symbolism, 3 points to divine fullness (the Trinity) "
            "and 7 points to completion, framing wholeness on both sides."
        )
    if str(n) in themes:
        return themes[str(n)]
    clean = []
    for core in CORE:
        if n > core and n % core == 0:
            k = n // core
            if 2 <= k <= 12 or k in CORE or k == 111:
                clean.append((core, k))
    if clean:
        clean.sort(key=lambda pair: (-pair[0], pair[1]))
        core, k = clean[0]
        theme = themes[str(core)]
        theme_tail = theme.split("points to ", 1)[-1].rstrip(".")
        return f"{n} is {k} times {core}. {core} points to {theme_tail}."
    digits = str(n)
    if (
        n >= 10
        and digits == digits[::-1]
        and all(ch in CORE_DIGITS for ch in digits)
        and len(set(digits)) >= 1
    ):
        uniq = []
        for ch in digits:
            if ch not in uniq:
                uniq.append(ch)
        bits = []
        for ch in uniq:
            theme = themes.get(ch)
            if theme:
                bits.append(theme[0].lower() + theme[1:].rstrip("."))
        if bits:
            joined = "; ".join(bits)
            return (
                f"{n} carries the mirrored digits {', '.join(digits)}. "
                f"In biblical number symbolism, {joined}."
            )
    if n >= 100 and len(set(digits)) == 1 and digits[0] in CORE_DIGITS:
        theme = themes.get(digits[0], "")
        if theme:
            return f"{n} repeats the digit {digits[0]}. {theme}"
    return f"No traditional biblical number theme is tied to {n}."


def build() -> dict:
    lexicon = load_json(DATA / "lexicon.json")["entries"]
    curated = load_json(CURATED_PATH)["entries"]
    glosses = collect_glosses()
    entries = {}
    for strong, rec in lexicon.items():
        if strong in curated:
            entries[strong] = curated[strong]
        else:
            entries[strong] = synthesize(strong, rec, glosses.get(strong) or [])
    for strong, text in curated.items():
        entries.setdefault(strong, text)
    payload = {
        "license": "Mixed: curated original notes; remaining entries synthesized from STEP Bible CC BY 4.0 senses, public-domain English glosses, and occurrence counts",
        "source": "word_explainers_curated.json plus lexicon synthesis",
        "attribution": "STEP Bible, https://www.STEPBible.org; BSB, WEB, KJV, ASV, YLT public domain",
        "entries": entries,
    }
    write_json(OUT_PATH, payload)
    return payload


def main() -> None:
    payload = build()
    print(f"wrote {OUT_PATH} entries {len(payload['entries'])}")


if __name__ == "__main__":
    main()
