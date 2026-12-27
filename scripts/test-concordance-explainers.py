#!/usr/bin/env python3
"""Checks for concordance explainers, number themes, and copy rules."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "concordance-data"
CURATED = DATA / "word_explainers_curated.json"
EXPLAINERS = DATA / "word_explainers.json"
THEMES = DATA / "number_themes.json"
LEXICON = DATA / "lexicon.json"

REQUIRED = [
    "G3056", "G746", "G2316", "G26", "G5485", "G3341", "G3340", "G4102", "G4100",
    "H2617", "H7965", "H1697", "H7307", "H5315", "H7225", "H430", "H1254", "H8451",
    "G166", "G1067", "G1343", "G2962", "G5547", "G4151", "G4982", "G1577", "G932",
    "G266", "G2222", "G5457", "G225", "G4561", "G2889", "G1391", "H3519", "H530",
    "H6666", "H4941", "H3045", "H8085", "H6918", "H3722", "H3068",
    "G1722", "G1510", "G3588", "G2532", "G4314", "H853", "H8064", "H776",
]
CORE_NUMBERS = ["1", "2", "3", "4", "5", "6", "7", "8", "10", "12", "40", "70"]
EM_DASH = re.compile(r"[\u2014\u2013]")
BANNED = re.compile(
    r"\b(worth sitting with|sit with it|let it land|let it breathe)\b",
    re.I,
)
NEGATION_FLIP = re.compile(
    r"\b(not just|isn't just|is not just|rather than|less \w+, more)\b",
    re.I,
)


def sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p for p in parts if p]


def fail(msg: str) -> None:
    print("FAIL:", msg)
    raise SystemExit(1)


def check_copy(label: str, text: str) -> None:
    if EM_DASH.search(text):
        fail(f"{label} contains an em or en dash")
    if BANNED.search(text):
        fail(f"{label} contains banned phrasing")
    if NEGATION_FLIP.search(text):
        fail(f"{label} contains a negation flip")


def starter_strongs() -> set[str]:
    ranges = [("Jhn", 1, 1, 18), ("Gen", 1, 1, 10), ("Psa", 23, 1, 6), ("Mat", 5, 1, 12)]
    found: set[str] = set()
    for book, ch, a, b in ranges:
        data = json.loads((DATA / "verses" / f"{book}.json").read_text())
        for v in range(a, b + 1):
            verse = data["verses"][f"{book}.{ch}.{v}"]
            for word in verse.get("w") or []:
                if word[2]:
                    found.add(word[2])
    return found


def main() -> None:
    if not CURATED.exists():
        fail("missing word_explainers_curated.json")
    if not EXPLAINERS.exists():
        fail("missing word_explainers.json")
    if not THEMES.exists():
        fail("missing number_themes.json")

    curated = json.loads(CURATED.read_text())["entries"]
    explainers = json.loads(EXPLAINERS.read_text())["entries"]
    themes = json.loads(THEMES.read_text())
    lexicon = json.loads(LEXICON.read_text())["entries"]

    if len(curated) < 120:
        fail(f"curated set too small: {len(curated)}")

    missing_req = [s for s in REQUIRED if s not in curated]
    if missing_req:
        fail("curated missing required words: " + ", ".join(missing_req))

    missing_starter = sorted(starter_strongs() - set(curated))
    if missing_starter:
        fail("curated missing starter words: " + ", ".join(missing_starter[:20]))

    for strong, text in curated.items():
        check_copy(strong, text)
        n = len(sentences(text))
        if n < 2 or n > 3:
            fail(f"{strong} curated explanation has {n} sentences")

    missing_lex = [s for s in lexicon if s not in explainers]
    if missing_lex:
        fail(f"explainers missing {len(missing_lex)} lexicon entries, e.g. {missing_lex[:8]}")

    for strong, text in explainers.items():
        check_copy("explainer " + strong, text)
        n = len(sentences(text))
        if n < 2 or n > 3:
            fail(f"{strong} explainer has {n} sentences: {text}")
        if strong in curated and text != curated[strong]:
            fail(f"{strong} merged explainer does not match curated text")

    items = themes.get("items") or {}
    for num in CORE_NUMBERS:
        if num not in items:
            fail("number_themes missing " + num)
        check_copy("theme " + num, items[num])

    # Import note builder from the explainer script.
    sys.path.insert(0, str(ROOT / "scripts"))
    from importlib.machinery import SourceFileLoader

    mod = SourceFileLoader("build_explainers", str(ROOT / "scripts" / "build-explainers.py")).load_module()
    note_373 = mod.symbolic_theme_note(373, items)
    check_copy("note 373", note_373)
    if "3" not in note_373 or "7" not in note_373:
        fail("373 note should mention digits 3 and 7")
    note_7 = mod.symbolic_theme_note(7, items)
    if "completion" not in note_7.lower() and "wholeness" not in note_7.lower():
        fail("7 should use the direct completion theme")
    note_24 = mod.symbolic_theme_note(24, items)
    if "12" not in note_24:
        fail("24 should be explained as a multiple of 12")
    note_31 = mod.symbolic_theme_note(31, items)
    if "No traditional biblical number theme is tied to 31" not in note_31:
        fail("31 should get the honest no-theme line")

    print(
        f"ok curated {len(curated)} explainers {len(explainers)} "
        f"starter {len(starter_strongs())}"
    )


if __name__ == "__main__":
    main()
