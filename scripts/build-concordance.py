#!/usr/bin/env python3
"""Build static concordance shards from licensed sources.

Downloads raw files into .cache/concordance (gitignored), filters by license,
and writes compact JSON into public/concordance-data/. Raw STEPBible files
are never copied into the repo.
"""
from __future__ import annotations

import html
import json
import re
import unicodedata
import zipfile
from collections import defaultdict
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".cache" / "concordance"
OUT = ROOT / "public" / "concordance-data"

STEP_BASE = "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master"
UA = "IconsReGospeledConcordance/1.0 (https://iconsrg.org; educational)"

EXCLUDED_NAME_MARKERS = (
    "TTESV",
    "CC BY-NC",
    "CC-BY-NC",
    "ESV",
    "NIV",
    "NET Bible",
    "CCAT",
)

BOOKS = [
    # id, name, testament, tahot/tagnt, usfm, bsb, openbible, aliases
    ("Gen", "Genesis", "OT", "Gen", "GEN", "Genesis", "Gen", ["genesis", "gen", "ge"]),
    ("Exo", "Exodus", "OT", "Exo", "EXO", "Exodus", "Exod", ["exodus", "exo", "ex", "exod"]),
    ("Lev", "Leviticus", "OT", "Lev", "LEV", "Leviticus", "Lev", ["leviticus", "lev", "le"]),
    ("Num", "Numbers", "OT", "Num", "NUM", "Numbers", "Num", ["numbers", "num", "nu"]),
    ("Deu", "Deuteronomy", "OT", "Deu", "DEU", "Deuteronomy", "Deut", ["deuteronomy", "deu", "deut", "dt"]),
    ("Jos", "Joshua", "OT", "Jos", "JOS", "Joshua", "Josh", ["joshua", "jos", "josh"]),
    ("Jdg", "Judges", "OT", "Jdg", "JDG", "Judges", "Judg", ["judges", "jdg", "judg"]),
    ("Rut", "Ruth", "OT", "Rut", "RUT", "Ruth", "Ruth", ["ruth", "rut", "ru"]),
    ("1Sa", "1 Samuel", "OT", "1Sa", "1SA", "1 Samuel", "1Sam", ["1 samuel", "1samuel", "1sa", "1sam"]),
    ("2Sa", "2 Samuel", "OT", "2Sa", "2SA", "2 Samuel", "2Sam", ["2 samuel", "2samuel", "2sa", "2sam"]),
    ("1Ki", "1 Kings", "OT", "1Ki", "1KI", "1 Kings", "1Kgs", ["1 kings", "1kings", "1ki", "1kgs"]),
    ("2Ki", "2 Kings", "OT", "2Ki", "2KI", "2 Kings", "2Kgs", ["2 kings", "2kings", "2ki", "2kgs"]),
    ("1Ch", "1 Chronicles", "OT", "1Ch", "1CH", "1 Chronicles", "1Chr", ["1 chronicles", "1chronicles", "1ch", "1chr"]),
    ("2Ch", "2 Chronicles", "OT", "2Ch", "2CH", "2 Chronicles", "2Chr", ["2 chronicles", "2chronicles", "2ch", "2chr"]),
    ("Ezr", "Ezra", "OT", "Ezr", "EZR", "Ezra", "Ezra", ["ezra", "ezr"]),
    ("Neh", "Nehemiah", "OT", "Neh", "NEH", "Nehemiah", "Neh", ["nehemiah", "neh"]),
    ("Est", "Esther", "OT", "Est", "EST", "Esther", "Esth", ["esther", "est", "esth"]),
    ("Job", "Job", "OT", "Job", "JOB", "Job", "Job", ["job"]),
    ("Psa", "Psalm", "OT", "Psa", "PSA", "Psalm", "Ps", ["psalm", "psalms", "psa", "ps"]),
    ("Pro", "Proverbs", "OT", "Pro", "PRO", "Proverbs", "Prov", ["proverbs", "pro", "prov", "pr"]),
    ("Ecc", "Ecclesiastes", "OT", "Ecc", "ECC", "Ecclesiastes", "Eccl", ["ecclesiastes", "ecc", "eccl", "ec"]),
    ("Sng", "Song of Solomon", "OT", "Sng", "SNG", "Song of Solomon", "Song", ["song of solomon", "song of songs", "song", "sng", "sos"]),
    ("Isa", "Isaiah", "OT", "Isa", "ISA", "Isaiah", "Isa", ["isaiah", "isa", "is"]),
    ("Jer", "Jeremiah", "OT", "Jer", "JER", "Jeremiah", "Jer", ["jeremiah", "jer"]),
    ("Lam", "Lamentations", "OT", "Lam", "LAM", "Lamentations", "Lam", ["lamentations", "lam"]),
    ("Ezk", "Ezekiel", "OT", "Ezk", "EZK", "Ezekiel", "Ezek", ["ezekiel", "ezk", "ezek"]),
    ("Dan", "Daniel", "OT", "Dan", "DAN", "Daniel", "Dan", ["daniel", "dan", "da"]),
    ("Hos", "Hosea", "OT", "Hos", "HOS", "Hosea", "Hos", ["hosea", "hos"]),
    ("Jol", "Joel", "OT", "Jol", "JOL", "Joel", "Joel", ["joel", "jol"]),
    ("Amo", "Amos", "OT", "Amo", "AMO", "Amos", "Amos", ["amos", "amo"]),
    ("Oba", "Obadiah", "OT", "Oba", "OBA", "Obadiah", "Obad", ["obadiah", "oba", "obad"]),
    ("Jon", "Jonah", "OT", "Jon", "JON", "Jonah", "Jonah", ["jonah", "jon"]),
    ("Mic", "Micah", "OT", "Mic", "MIC", "Micah", "Mic", ["micah", "mic"]),
    ("Nam", "Nahum", "OT", "Nam", "NAM", "Nahum", "Nah", ["nahum", "nam", "nah"]),
    ("Hab", "Habakkuk", "OT", "Hab", "HAB", "Habakkuk", "Hab", ["habakkuk", "hab"]),
    ("Zep", "Zephaniah", "OT", "Zep", "ZEP", "Zephaniah", "Zeph", ["zephaniah", "zep", "zeph"]),
    ("Hag", "Haggai", "OT", "Hag", "HAG", "Haggai", "Hag", ["haggai", "hag"]),
    ("Zec", "Zechariah", "OT", "Zec", "ZEC", "Zechariah", "Zech", ["zechariah", "zec", "zech"]),
    ("Mal", "Malachi", "OT", "Mal", "MAL", "Malachi", "Mal", ["malachi", "mal"]),
    ("Mat", "Matthew", "NT", "Mat", "MAT", "Matthew", "Matt", ["matthew", "mat", "matt", "mt"]),
    ("Mrk", "Mark", "NT", "Mrk", "MRK", "Mark", "Mark", ["mark", "mrk", "mk"]),
    ("Luk", "Luke", "NT", "Luk", "LUK", "Luke", "Luke", ["luke", "luk", "lk"]),
    ("Jhn", "John", "NT", "Jhn", "JHN", "John", "John", ["john", "jhn", "joh", "jn"]),
    ("Act", "Acts", "NT", "Act", "ACT", "Acts", "Acts", ["acts", "act"]),
    ("Rom", "Romans", "NT", "Rom", "ROM", "Romans", "Rom", ["romans", "rom", "ro"]),
    ("1Co", "1 Corinthians", "NT", "1Co", "1CO", "1 Corinthians", "1Cor", ["1 corinthians", "1corinthians", "1co", "1cor"]),
    ("2Co", "2 Corinthians", "NT", "2Co", "2CO", "2 Corinthians", "2Cor", ["2 corinthians", "2corinthians", "2co", "2cor"]),
    ("Gal", "Galatians", "NT", "Gal", "GAL", "Galatians", "Gal", ["galatians", "gal"]),
    ("Eph", "Ephesians", "NT", "Eph", "EPH", "Ephesians", "Eph", ["ephesians", "eph"]),
    ("Php", "Philippians", "NT", "Php", "PHP", "Philippians", "Phil", ["philippians", "php", "phil"]),
    ("Col", "Colossians", "NT", "Col", "COL", "Colossians", "Col", ["colossians", "col"]),
    ("1Th", "1 Thessalonians", "NT", "1Th", "1TH", "1 Thessalonians", "1Thess", ["1 thessalonians", "1thessalonians", "1th", "1thess"]),
    ("2Th", "2 Thessalonians", "NT", "2Th", "2TH", "2 Thessalonians", "2Thess", ["2 thessalonians", "2thessalonians", "2th", "2thess"]),
    ("1Ti", "1 Timothy", "NT", "1Ti", "1TI", "1 Timothy", "1Tim", ["1 timothy", "1timothy", "1ti", "1tim"]),
    ("2Ti", "2 Timothy", "NT", "2Ti", "2TI", "2 Timothy", "2Tim", ["2 timothy", "2timothy", "2ti", "2tim"]),
    ("Tit", "Titus", "NT", "Tit", "TIT", "Titus", "Titus", ["titus", "tit"]),
    ("Phm", "Philemon", "NT", "Phm", "PHM", "Philemon", "Phlm", ["philemon", "phm", "phlm"]),
    ("Heb", "Hebrews", "NT", "Heb", "HEB", "Hebrews", "Heb", ["hebrews", "heb"]),
    ("Jas", "James", "NT", "Jas", "JAS", "James", "Jas", ["james", "jas", "jm"]),
    ("1Pe", "1 Peter", "NT", "1Pe", "1PE", "1 Peter", "1Pet", ["1 peter", "1peter", "1pe", "1pet"]),
    ("2Pe", "2 Peter", "NT", "2Pe", "2PE", "2 Peter", "2Pet", ["2 peter", "2peter", "2pe", "2pet"]),
    ("1Jn", "1 John", "NT", "1Jn", "1JN", "1 John", "1John", ["1 john", "1john", "1jn"]),
    ("2Jn", "2 John", "NT", "2Jn", "2JN", "2 John", "2John", ["2 john", "2john", "2jn"]),
    ("3Jn", "3 John", "NT", "3Jn", "3JN", "3 John", "3John", ["3 john", "3john", "3jn"]),
    ("Jud", "Jude", "NT", "Jud", "JUD", "Jude", "Jude", ["jude", "jud"]),
    ("Rev", "Revelation", "NT", "Rev", "REV", "Revelation", "Rev", ["revelation", "rev", "re"]),
]

BOOK_BY_ID = {b[0]: b for b in BOOKS}
ALIAS = {}
for b in BOOKS:
    ALIAS[b[0].lower()] = b[0]
    ALIAS[b[1].lower()] = b[0]
    ALIAS[b[3].lower()] = b[0]
    ALIAS[b[4].lower()] = b[0]
    ALIAS[b[5].lower()] = b[0]
    ALIAS[b[6].lower()] = b[0]
    for a in b[7]:
        ALIAS[a] = b[0]

STEP_FILES = {
    "TAGNT-Mat-Jhn.txt": "Translators Amalgamated OT+NT/TAGNT Mat-Jhn - Translators Amalgamated Greek NT - STEPBible.org CC-BY.txt",
    "TAGNT-Act-Rev.txt": "Translators Amalgamated OT+NT/TAGNT Act-Rev - Translators Amalgamated Greek NT - STEPBible.org CC-BY.txt",
    "TAHOT-Gen-Deu.txt": "Translators Amalgamated OT+NT/TAHOT Gen-Deu - Translators Amalgamated Hebrew OT - STEPBible.org CC BY.txt",
    "TAHOT-Jos-Est.txt": "Translators Amalgamated OT+NT/TAHOT Jos-Est - Translators Amalgamated Hebrew OT - STEPBible.org CC BY.txt",
    "TAHOT-Job-Sng.txt": "Translators Amalgamated OT+NT/TAHOT Job-Sng - Translators Amalgamated Hebrew OT - STEPBible.org CC BY.txt",
    "TAHOT-Isa-Mal.txt": "Translators Amalgamated OT+NT/TAHOT Isa-Mal - Translators Amalgamated Hebrew OT - STEPBible.org CC BY.txt",
    "TBESG.txt": "Lexicons/TBESG - Translators Brief lexicon of Extended Strongs for Greek - STEPBible.org CC BY.txt",
    "TBESH.txt": "Lexicons/TBESH - Translators Brief lexicon of Extended Strongs for Hebrew - STEPBible.org CC BY.txt",
    "TFLSJ.txt": "Lexicons/TFLSJ  0-5624 - Translators Formatted full LSJ Bible lexicon - STEPBible.org CC BY.txt",
    "TFLSJ-extra.txt": "Lexicons/TFLSJ extra - Translators Formatted full LSJ Bible lexicon - STEPBible.org CC BY.txt",
    "TEGMC.txt": "Morphology codes/TEGMC - Translators Expansion of Greek Morphhology Codes - STEPBible.org CC BY.txt",
    "TEHMC.txt": "Morphology codes/TEHMC - Translators Expansion of Hebrew Morphology Codes - STEPBible.org CC BY.txt",
    "TVTMS.txt": "Versification/TVTMS - Translators Versification Traditions with Methodology for Standardisation for Eng+Heb+Lat+Grk+Others - STEPBible.org CC BY.txt",
}

DOWNLOADS = [
    *[(CACHE / "step" / name, f"{STEP_BASE}/{path.replace(' ', '%20')}") for name, path in STEP_FILES.items()],
    (CACHE / "eng" / "bsb.txt", "https://bereanbible.com/bsb.txt"),
    (CACHE / "eng" / "eng-web_usfm.zip", "https://ebible.org/Scriptures/eng-web_usfm.zip"),
    (CACHE / "eng" / "eng-kjv2006_usfm.zip", "https://ebible.org/Scriptures/eng-kjv2006_usfm.zip"),
    (CACHE / "eng" / "eng-asv_usfm.zip", "https://ebible.org/Scriptures/eng-asv_usfm.zip"),
    (CACHE / "eng" / "engylt_usfm.zip", "https://ebible.org/Scriptures/engylt_usfm.zip"),
    (CACHE / "lxx" / "gsb-usfm-greek.zip", "https://openlxx.org/data/gsb-usfm-greek.zip"),
    (CACHE / "xref" / "cross-references.zip", "https://a.openbible.info/data/cross-references.zip"),
]

HEB_LETTERS = [
    {"l": "א", "n": "Aleph", "v": 1, "o": "ox head", "t": "strength, first"},
    {"l": "ב", "n": "Bet", "v": 2, "o": "tent floor plan", "t": "house, household"},
    {"l": "ג", "n": "Gimel", "v": 3, "o": "foot or camel", "t": "walk, lift up"},
    {"l": "ד", "n": "Dalet", "v": 4, "o": "tent door", "t": "door, enter"},
    {"l": "ה", "n": "He", "v": 5, "o": "man with raised arms", "t": "behold, breath"},
    {"l": "ו", "n": "Vav", "v": 6, "o": "tent peg or hook", "t": "nail, join"},
    {"l": "ז", "n": "Zayin", "v": 7, "o": "mattock or weapon", "t": "cut, weapon"},
    {"l": "ח", "n": "Het", "v": 8, "o": "tent wall or fence", "t": "fence, protect"},
    {"l": "ט", "n": "Tet", "v": 9, "o": "basket or clay seal", "t": "surround, clay"},
    {"l": "י", "n": "Yod", "v": 10, "o": "arm and hand", "t": "hand, work"},
    {"l": "כ", "n": "Kaf", "v": 20, "o": "open palm", "t": "palm, bend"},
    {"l": "ך", "n": "Kaf sofit", "v": 20, "o": "open palm, final form", "t": "palm, bend"},
    {"l": "ל", "n": "Lamed", "v": 30, "o": "shepherd staff", "t": "staff, teach"},
    {"l": "מ", "n": "Mem", "v": 40, "o": "water", "t": "water, mighty"},
    {"l": "ם", "n": "Mem sofit", "v": 40, "o": "water, final form", "t": "water, mighty"},
    {"l": "נ", "n": "Nun", "v": 50, "o": "sprouting seed", "t": "seed, continue"},
    {"l": "ן", "n": "Nun sofit", "v": 50, "o": "sprouting seed, final form", "t": "seed, continue"},
    {"l": "ס", "n": "Samekh", "v": 60, "o": "prop or thorn", "t": "support, grab"},
    {"l": "ע", "n": "Ayin", "v": 70, "o": "eye", "t": "eye, see"},
    {"l": "פ", "n": "Pe", "v": 80, "o": "mouth", "t": "mouth, speak"},
    {"l": "ף", "n": "Pe sofit", "v": 80, "o": "mouth, final form", "t": "mouth, speak"},
    {"l": "צ", "n": "Tsadi", "v": 90, "o": "trail or fish hook", "t": "hunt, desire"},
    {"l": "ץ", "n": "Tsadi sofit", "v": 90, "o": "trail or fish hook, final form", "t": "hunt, desire"},
    {"l": "ק", "n": "Qof", "v": 100, "o": "sun on the horizon", "t": "circle, time"},
    {"l": "ר", "n": "Resh", "v": 200, "o": "head of a man", "t": "head, first"},
    {"l": "ש", "n": "Shin", "v": 300, "o": "two front teeth", "t": "teeth, consume"},
    {"l": "ת", "n": "Tav", "v": 400, "o": "crossed sticks", "t": "mark, covenant"},
]

HEB_VALUE = {row["l"]: row["v"] for row in HEB_LETTERS}
GREEK_VALUE = {
    "α": 1, "β": 2, "γ": 3, "δ": 4, "ε": 5, "ϛ": 6, "ς": 6, "στ": 6,
    "ζ": 7, "η": 8, "θ": 9, "ι": 10, "κ": 20, "λ": 30, "μ": 40, "ν": 50,
    "ξ": 60, "ο": 70, "π": 80, "ϟ": 90, "ϙ": 90, "ρ": 100, "σ": 200,
    "τ": 300, "υ": 400, "φ": 500, "χ": 600, "ψ": 700, "ω": 800, "ϡ": 900,
    "ͳ": 6, "ͷ": 90, "ϸ": 900,
}

NUMBER_WORDS = {
    3: {"h": ["H7969"], "g": ["G5140"], "en": ["three", "third"]},
    4: {"h": ["H702"], "g": ["G5064"], "en": ["four", "fourth"]},
    7: {"h": ["H7651"], "g": ["G2033"], "en": ["seven", "seventh"]},
    8: {"h": ["H8083"], "g": ["G3638"], "en": ["eight", "eighth"]},
    12: {"h": ["H8147", "H6240"], "g": ["G1427"], "en": ["twelve", "twelfth"]},
    40: {"h": ["H705"], "g": ["G5062"], "en": ["forty"]},
    70: {"h": ["H7657"], "g": ["G1440"], "en": ["seventy"]},
}

PATTERN_NOTES = {
    3: [
        {"ref": "Gen.1.13", "note": "Third day of creation in Genesis 1."},
        {"ref": "Mat.12.40", "note": "Jesus names three days and three nights."},
        {"ref": "1Co.15.4", "note": "Raised on the third day, according to the Scriptures."},
    ],
    4: [
        {"ref": "Gen.2.10", "note": "A river parted into four heads."},
        {"ref": "Ezk.1.5", "note": "Four living creatures in Ezekiel's vision."},
        {"ref": "Rev.4.6", "note": "Four living creatures around the throne."},
    ],
    7: [
        {"ref": "Gen.2.2", "note": "God rested on the seventh day."},
        {"ref": "Jos.6.4", "note": "Seven priests, seven trumpets, seven days at Jericho."},
        {"ref": "Rev.1.4", "note": "Seven churches in Asia."},
    ],
    8: [
        {"ref": "Gen.17.12", "note": "Circumcision on the eighth day."},
        {"ref": "1Pe.3.20", "note": "Eight persons brought safely through water."},
        {"ref": "Jhn.20.26", "note": "After eight days Jesus came again to the disciples."},
    ],
    12: [
        {"ref": "Gen.35.22", "note": "The sons of Jacob were twelve."},
        {"ref": "Mat.10.1", "note": "Jesus called his twelve disciples."},
        {"ref": "Rev.21.12", "note": "Twelve gates and twelve angels."},
    ],
    40: [
        {"ref": "Gen.7.12", "note": "Rain on the earth forty days and forty nights."},
        {"ref": "Exo.24.18", "note": "Moses on the mountain forty days and forty nights."},
        {"ref": "Mat.4.2", "note": "Jesus fasted forty days and forty nights."},
    ],
    70: [
        {"ref": "Gen.46.27", "note": "Seventy persons of the house of Jacob came into Egypt."},
        {"ref": "Jer.25.11", "note": "The nations serve Babylon seventy years."},
        {"ref": "Luk.10.1", "note": "The Lord appointed seventy others."},
    ],
}


def log(msg: str) -> None:
    print(msg, flush=True)


def download(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        return
    log(f"download {url}")
    req = Request(url, headers={"User-Agent": UA})
    with urlopen(req, timeout=180) as resp, dest.open("wb") as out:
        while True:
            chunk = resp.read(1024 * 256)
            if not chunk:
                break
            out.write(chunk)


def assert_clean_name(name: str) -> None:
    upper = name.upper()
    for marker in EXCLUDED_NAME_MARKERS:
        if marker.upper() in upper and "STEPBIBLE" not in upper:
            # Allow ordinary words; block the known excluded files.
            if marker.upper() in {"ESV", "NIV"} and marker.upper() not in Path(name).name.upper():
                continue
            if "TTESV" in upper or "CCAT" in upper or "CC BY-NC" in upper or "CC-BY-NC" in upper:
                raise SystemExit(f"Excluded source present: {name}")
    if "TTESV" in upper or "CCAT" in upper:
        raise SystemExit(f"Excluded source present: {name}")


def nfc(text: str) -> str:
    return unicodedata.normalize("NFC", text or "")


def fold(text: str) -> str:
    text = nfc(text).replace("ς", "σ")
    decomposed = unicodedata.normalize("NFD", text)
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    return stripped.lower()


def strip_html(text: str) -> str:
    text = html.unescape(text or "")
    text = re.sub(r"<br\s*/?>", " ", text, flags=re.I)
    text = re.sub(r"</?(?:b|i|em|strong|ref|re|a|span)(?:\s[^>]*)?>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"Ref=['\"][^'\"]*['\"]\s*>?", " ", text, flags=re.I)
    text = re.sub(r"\b(?:href|title|ref)=['\"][^'\"]*['\"]", " ", text, flags=re.I)
    text = text.replace("\u2014", ", ").replace("\u2013", ", ")
    text = re.sub(r"_{2,}(\d+)\.?", r" \1. ", text)
    text = re.sub(r"_{2,}", " ", text)
    text = re.sub(r"\s+", " ", text).strip(" :")
    return text


SECONDARY_REL = (
    "a Meaning of",
    "a Name of",
    "a Spelling of",
    "a Part of",
    "a form of",
    "combination of",
    "in Aramaic of",
    "in Hebrew of",
    "a group of",
)

LATIN_SKIP = {
    "oratio", "sermo", "vox", "verbum", "vir", "deus", "et", "al", "ibid",
    "cf", "viz", "i", "e", "the", "a", "an", "of", "to", "in", "for",
}

ABBREV_RE = re.compile(
    r"\b(?:al|etc|esp|absol|cf|viz|i\.e|e\.g|sc|seq|ib|ibid|metaph|fig|"
    r"lit|prop|gen|dat|acc|pl|sing|masc|fem|neut|impf|aor|pf|fut|"
    r"T om|WH|TR|RV|AV|LXX|NT|OT|ICC|MM|VGT|DB|LAE)\b\.?",
    re.I,
)
VERSE_DUMP_RE = re.compile(
    r"\b(?:[1-3]\s*)?(?:Gen|Exo|Ex|Lev|Num|Deu|Dt|Jos|Jdg|Rut|Sa|Ki|Ch|Ezr|Neh|"
    r"Est|Job|Psa|Ps|Pro|Ecc|Sng|Isa|Jer|Lam|Ezk|Eze|Dan|Hos|Jol|Amo|Oba|Jon|"
    r"Mic|Nam|Hab|Zep|Hag|Zec|Mal|Mat|Mt|Mrk|Mk|Luk|Lk|Jhn|Jn|Act|Rom|Co|"
    r"Gal|Eph|Php|Col|Th|Ti|Tit|Phm|Heb|Jas|Pe|Jn|Jud|Ju|Rev)"
    r"\.?\s*\d+[:.]\d+[a-z]?(?:\s*,\s*\d+[:.]\d+[a-z]?)*",
    re.I,
)
HEB_RUN_RE = re.compile(r"[\u0590-\u05FF]{1,}")
GREEK_RUN_RE = re.compile(r"[\u0370-\u03FF\u1F00-\u1FFF]+")


def relation_rank(dstrong_field: str) -> int:
    tail = dstrong_field.split("=", 1)[1].strip() if "=" in dstrong_field else ""
    if not tail:
        return 0
    if tail.startswith("a Name of"):
        return 1
    if tail.startswith("a Meaning of"):
        return 2
    if tail.startswith("a Spelling of") or tail.startswith("a form of"):
        return 3
    return 4


def clean_xlit(text: str) -> str:
    s = (text or "").replace(".", "").replace("'", "").replace("/", "")
    s = re.sub(r"\s+", "", s)
    return s.lower()


def clip_sense(text: str) -> str:
    s = re.sub(r"\s+", " ", text or "").strip(" ;,.:")
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"\s+", " ", s).strip(" ;,.:")
    if re.search(r"\d", s):
        return ""
    if s[:1] in "([{" or s.lower().startswith("see "):
        return ""
    if re.search(r"\b(?:Kennedy|Sources|Thayer|Cremer|Moulton|Abbott|see word)\b", s, re.I):
        return ""
    if len(s) > 64:
        s = s[:64].rsplit(" ", 1)[0]
    return s


def unique_senses(items: list[str], limit: int = 3) -> list[str]:
    out = []
    seen = set()
    for raw in items:
        s = clip_sense(raw)
        if not s or len(s) < 2:
            continue
        key = s.lower()
        if key in seen:
            continue
        if key in LATIN_SKIP:
            continue
        seen.add(key)
        out.append(s)
        if len(out) >= limit:
            break
    return out


def senses_from_gloss(gloss: str) -> list[str]:
    g = strip_html(gloss or "")
    g = g.replace(":", ", ")
    parts = re.split(r"[,;/]| or ", g)
    return unique_senses(parts, 3)


def senses_from_hebrew_def(definition: str, gloss: str) -> list[str]:
    text = strip_html(definition or "")
    found = senses_from_gloss(gloss)
    m = re.search(r"1\)\s*([^0-9]+?)(?:\s1[a-z]\)|$)", text)
    if m:
        found.extend(re.split(r"[,;/]", m.group(1)))
    if not found:
        m = re.search(r"means\s+([^.<]+)", text, re.I)
        if m:
            found.extend(re.split(r"[,;/]| and ", m.group(1)))
    if not found and text:
        found.append(text.split(".")[0])
    return unique_senses(found, 3)


def senses_from_greek_def(definition: str, gloss: str) -> list[str]:
    text = strip_html(definition or "")
    text = re.sub(r"\[[^\]]*LXX[^\]]*\]", " ", text, flags=re.I)
    text = re.sub(r"Lat\.\s*[^.]{0,80}", " ", text)
    text = VERSE_DUMP_RE.sub(" ", text)
    text = ABBREV_RE.sub(" ", text)
    text = GREEK_RUN_RE.sub(" ", text)
    found = senses_from_gloss(gloss)
    numbered = re.findall(
        r"(?:\d+)\.+\s+([A-Za-z][^.:]{2,70})",
        text,
    )
    for chunk in numbered:
        chunk = chunk.split(",")[0]
        chunk = re.sub(r"^(?:a|an|the)\s+", "", chunk, flags=re.I)
        if re.match(r"^(?:of|in|as|with|before|after)\b", chunk, re.I):
            continue
        found.append(chunk)
    return unique_senses(found, 3)


def plain_pos(morph: str) -> str:
    code = (morph or "").upper()
    lang = "Hebrew" if code.startswith("H:") or code.startswith("A:") or code.startswith("N:") else "Greek"
    body = code.split(":", 1)[-1]
    kind = "word"
    if body.startswith("N-") or body.startswith("N"):
        kind = "noun"
    elif body.startswith("V"):
        kind = "verb"
    elif body.startswith("A") and not body.startswith("ADV"):
        kind = "adjective"
    elif body.startswith("ADV"):
        kind = "adverb"
    elif "CONJ" in body:
        kind = "conjunction"
    elif "PREP" in body or body.startswith("R"):
        kind = "preposition"
    elif "PRT" in body or "PART" in body or body.startswith("T"):
        kind = "particle"
    gender = ""
    if "M/F" in body or "F/M" in body:
        gender = "masculine or feminine "
    elif "-F" in body or body.endswith("F"):
        gender = "feminine "
    elif "-M" in body or body.endswith("M"):
        gender = "masculine "
    elif "-N" in body:
        gender = "neuter "
    if "N--" in body or body.endswith("-P") or "N-P" in body or morph.upper().startswith("N:"):
        return "Proper name"
    return f"{gender}{kind}".strip().capitalize()


def extract_lxx_hebrew_forms(definition: str) -> list[str]:
    text = definition or ""
    m = re.search(r"\[in LXX[^\]]*\]", text, flags=re.I)
    blob = m.group(0) if m else ""
    if not blob:
        m = re.search(r"in LXX.{0,180}", text, flags=re.I)
        blob = m.group(0) if m else ""
    forms = []
    for form in HEB_RUN_RE.findall(blob):
        if form not in forms:
            forms.append(form)
    return forms[:6]


def norm_strong(raw: str) -> str:
    raw = (raw or "").strip().strip("{}")
    m = re.match(r"^([GHgh])0*(\d+)([A-Za-z]*)$", raw)
    if not m:
        return raw.upper()
    return f"{m.group(1).upper()}{int(m.group(2))}{m.group(3).upper()}"


def base_strong(raw: str) -> str:
    s = norm_strong(raw)
    m = re.match(r"^([GH]\d+)", s)
    return m.group(1) if m else s


def hebrew_value(text: str) -> int:
    total = 0
    for ch in nfc(text):
        total += HEB_VALUE.get(ch, 0)
    return total


def greek_value(text: str) -> int:
    folded = fold(text)
    total = 0
    i = 0
    while i < len(folded):
        if folded[i : i + 2] == "στ":
            # stigma is rare in running text; count sigma+tau unless isolated
            pass
        ch = folded[i]
        total += GREEK_VALUE.get(ch, 0)
        i += 1
    return total


def write_json(path: Path, payload) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def parse_ref_token(token: str):
    token = token.strip()
    m = re.match(r"^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)", token)
    if not m:
        return None
    book = ALIAS.get(m.group(1).lower())
    if not book:
        return None
    return book, int(m.group(2)), int(m.group(3))


def parse_openbible_ref(token: str):
    token = token.strip()
    m = re.match(r"^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)", token)
    if not m:
        return None
    book = ALIAS.get(m.group(1).lower())
    if not book:
        return None
    return f"{book}.{int(m.group(2))}.{int(m.group(3))}"


def load_morph(path: Path) -> dict:
    mapping = {}
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if "\t" not in line:
            continue
        code, rest = line.split("\t", 1)
        code = code.strip()
        if not code or code.lower() == "code":
            continue
        meaning = rest.split("\t")[0].strip()
        if "Function=" in rest:
            meaning = rest.split("\t")[0].strip()
            # Prefer the Function= expansion line
            for part in line.split("\t"):
                if part.startswith("Function="):
                    meaning = part.strip()
                    break
        if code and meaning:
            mapping[code] = meaning.replace(" ; ", "; ")
    return mapping


def expand_morph(code: str, table: dict) -> str:
    if not code:
        return ""
    if code in table:
        return table[code]
    parts = [p for p in re.split(r"[/\\]", code) if p]
    out = []
    for part in parts:
        hit = table.get(part) or table.get("H" + part) or table.get("G" + part) or table.get("A" + part)
        out.append(hit or part)
    return " / ".join(out)


def parse_lexicon(path: Path, lang: str) -> dict:
    grouped = defaultdict(list)
    extras = defaultdict(list)
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if not line or line[0] not in "GH":
            continue
        cols = line.split("\t")
        if len(cols) < 7:
            continue
        e_strong = norm_strong(cols[0])
        d_field = cols[1] if len(cols) > 1 else ""
        d_strong = norm_strong(cols[2] if len(cols) > 2 else cols[0])
        lemma = cols[3].strip() if len(cols) > 3 else ""
        xlit = cols[4].strip() if len(cols) > 4 else ""
        morph = cols[5].strip() if len(cols) > 5 else ""
        gloss = cols[6].strip() if len(cols) > 6 else ""
        definition = strip_html(cols[7] if len(cols) > 7 else gloss)
        rec = {
            "s": base_strong(e_strong),
            "d": d_strong,
            "l": lemma,
            "x": xlit,
            "m": morph,
            "g": gloss,
            "def": definition[:2400],
            "lang": lang,
            "_rank": relation_rank(d_field),
        }
        grouped[base_strong(e_strong)].append(rec)
        if rec["_rank"] == 2:
            extras[base_strong(e_strong)].append(gloss)
    entries = {}
    for key, rows in grouped.items():
        rows_sorted = sorted(enumerate(rows), key=lambda pair: (pair[1]["_rank"], pair[0]))
        chosen = dict(rows_sorted[0][1])
        chosen.pop("_rank", None)
        extra_glosses = extras.get(key) or []
        if extra_glosses:
            chosen["xg"] = extra_glosses[:8]
        entries[key] = chosen
        if chosen.get("d"):
            entries.setdefault(base_strong(chosen["d"]), chosen)
    return entries


def parse_lsj(paths: list[Path]) -> dict:
    extra = {}
    for path in paths:
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
            if not line.startswith("G"):
                continue
            cols = line.split("\t")
            if len(cols) < 7:
                continue
            key = base_strong(cols[0])
            definition = strip_html(cols[7] if len(cols) > 7 else "")
            if key and definition and key not in extra:
                extra[key] = definition[:900]
    return extra


def clean_surface_greek(field: str) -> tuple[str, str]:
    field = field.strip()
    m = re.match(r"^(.*?)\s+\(([^)]+)\)\s*$", field)
    if m:
        return m.group(1).strip(" ,.;·"), m.group(2).strip()
    return field.strip(" ,.;·"), ""


def parse_tagnt(paths: list[Path]) -> dict:
    verses = defaultdict(list)
    line_re = re.compile(
        r"^([123A-Za-z]+)\.(\d+)\.(\d+)(?:\[(\d+)\.(\d+)\])?(?:\([^)]+\))?(?:\{[^}]+\})?#\d+="
    )
    for path in paths:
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
            m = line_re.match(line)
            if not m:
                continue
            book = ALIAS.get(m.group(1).lower())
            if not book:
                continue
            chapter, verse = int(m.group(2)), int(m.group(3))
            if m.group(4) and m.group(5):
                chapter, verse = int(m.group(4)), int(m.group(5))
            cols = line.split("\t")
            if len(cols) < 6:
                continue
            surface, xlit = clean_surface_greek(cols[1])
            gloss = cols[2].strip()
            sg = cols[3]
            strong, morph = (sg.split("=", 1) + [""])[:2] if "=" in sg else (sg, "")
            lemma_gloss = cols[4]
            lemma = lemma_gloss.split("=", 1)[0].strip()
            editions = cols[5].strip()
            variants = cols[7].strip() if len(cols) > 7 else ""
            verses[f"{book}.{chapter}.{verse}"].append(
                {
                    "w": nfc(surface),
                    "x": xlit,
                    "s": base_strong(strong),
                    "sd": norm_strong(strong),
                    "m": morph,
                    "g": gloss,
                    "lem": nfc(lemma),
                    "ed": editions,
                    "var": variants,
                    "lang": "grc",
                }
            )
    return verses


def hebrew_primary_strong(dstrongs: str) -> str:
    # Prefer the braced lexical root, else the last H-number that is not a prefix (H90xx).
    braced = re.findall(r"\{(H\d+[A-Za-z]*)\}", dstrongs)
    if braced:
        return base_strong(braced[-1])
    found = re.findall(r"H\d+[A-Za-z]*", dstrongs)
    lexical = [base_strong(x) for x in found if not base_strong(x).startswith("H9")]
    if lexical:
        return lexical[-1]
    return base_strong(found[-1]) if found else ""


def parse_tahot(paths: list[Path]) -> dict:
    verses = defaultdict(list)
    line_re = re.compile(r"^([123A-Za-z]+)\.(\d+)\.(\d+)(?:\([^)]+\))?#\d+=")
    for path in paths:
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
            m = line_re.match(line)
            if not m:
                continue
            book = ALIAS.get(m.group(1).lower())
            if not book:
                continue
            chapter, verse = int(m.group(2)), int(m.group(3))
            # Psalm titles are verse 0 in English numbering; attach to verse 1.
            if book == "Psa" and verse == 0:
                verse = 1
            cols = line.split("\t")
            if len(cols) < 6:
                continue
            surface = cols[1].replace("/", "").replace("\\", "").replace("׃", "").strip()
            xlit = cols[2].replace("/", "").replace("\\", "").strip()
            gloss = cols[3].strip()
            strong = hebrew_primary_strong(cols[4])
            morph = cols[5].strip()
            text_type = cols[0].split("=")[-1]
            verses[f"{book}.{chapter}.{verse}"].append(
                {
                    "w": nfc(surface),
                    "x": xlit,
                    "s": strong,
                    "sd": strong,
                    "m": morph,
                    "g": gloss,
                    "lem": "",
                    "ed": text_type,
                    "var": cols[6].strip() if len(cols) > 6 else "",
                    "lang": "heb",
                }
            )
    return verses


USFM_BOOK_RE = re.compile(r"\\id\s+([1-3A-Z]+)")
USFM_C_RE = re.compile(r"\\c\s+(\d+)")
USFM_V_RE = re.compile(r"\\v\s+(\d+)")


def strip_usfm(text: str) -> str:
    text = re.sub(r"\\f\s.*?\\f\*", " ", text, flags=re.S)
    text = re.sub(r"\\x\s.*?\\x\*", " ", text, flags=re.S)
    text = re.sub(r"\\fig\s.*?\\fig\*", " ", text, flags=re.S)
    text = re.sub(r"\\\+?w\s+([^|\\]+)\|[^\\]*\\\+?w\*", r"\1", text)
    text = re.sub(r"\\\+?w\s+([^\\]+?)\\\+?w\*", r"\1", text)
    text = re.sub(r"\\w\s+([^|\\]+)\|[^\\]*\\w\*", r"\1", text)
    text = re.sub(r"\\w\s+([^\\]+)\\w\*", r"\1", text)
    text = re.sub(r"\\add\s*", "", text)
    text = re.sub(r"\\add\*", "", text)
    text = re.sub(r"\\[a-z0-9]+\*?", " ", text)
    text = text.replace("¶", " ")
    text = text.replace("\u2014", ", ").replace("\u2013", ", ")
    text = re.sub(r"\s+,", ",", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def parse_usfm_zip(zip_path: Path, keep_words=False) -> dict:
    verses = {}
    with zipfile.ZipFile(zip_path) as zf:
        for name in zf.namelist():
            if not name.lower().endswith(".usfm"):
                continue
            raw = zf.read(name).decode("utf-8", errors="replace")
            id_m = USFM_BOOK_RE.search(raw)
            if not id_m:
                continue
            book = ALIAS.get(id_m.group(1).lower())
            if not book:
                continue
            chapter = None
            current = None
            buf = []
            word_buf = []

            def flush():
                if current is None:
                    return
                text = strip_usfm(" ".join(buf))
                rec = {"t": text}
                if keep_words:
                    rec["words"] = word_buf[:]
                verses[current] = rec

            for line in raw.splitlines():
                c_m = USFM_C_RE.match(line)
                if c_m:
                    flush()
                    chapter = int(c_m.group(1))
                    current = None
                    buf, word_buf = [], []
                    continue
                v_m = USFM_V_RE.match(line)
                if v_m and chapter is not None:
                    flush()
                    verse = int(v_m.group(1))
                    current = f"{book}.{chapter}.{verse}"
                    rest = line[v_m.end() :]
                    buf = [rest]
                    word_buf = parse_lxx_words(rest) if keep_words else []
                    continue
                if current is not None:
                    buf.append(line)
                    if keep_words:
                        word_buf.extend(parse_lxx_words(line))
            flush()
    return verses


LXX_WORD_RE = re.compile(
    r'\\w\s+([^|\\]+?)(?:\|([^\\]*))?\\w\*'
)


def parse_lxx_words(line: str) -> list:
    words = []
    for m in LXX_WORD_RE.finditer(line):
        surface = m.group(1).strip()
        attrs = m.group(2) or ""
        lemma = ""
        strong = ""
        morph = ""
        lm = re.search(r'lemma="([^"]*)"', attrs)
        sm = re.search(r'strong="([^"]*)"', attrs)
        mm = re.search(r'x-morph="([^"]*)"', attrs)
        if lm:
            lemma = lm.group(1)
        if sm:
            strong = base_strong(sm.group(1))
        if mm:
            morph = mm.group(1)
        words.append({"w": nfc(surface), "lem": nfc(lemma), "s": strong, "m": morph})
    return words


def parse_bsb(path: Path) -> dict:
    verses = {}
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines()[3:]:
        if "\t" not in line:
            continue
        ref, text = line.split("\t", 1)
        m = re.match(r"^(.+?) (\d+):(\d+)$", ref.strip())
        if not m:
            continue
        book = ALIAS.get(m.group(1).lower())
        if not book:
            continue
        clean = text.strip().replace("\u2014", ", ").replace("\u2013", ", ")
        verses[f"{book}.{int(m.group(2))}.{int(m.group(3))}"] = clean
    return verses


def parse_xrefs(zip_path: Path) -> dict:
    by_verse = defaultdict(list)
    with zipfile.ZipFile(zip_path) as zf:
        raw = zf.read("cross_references.txt").decode("utf-8", errors="replace")
    for i, line in enumerate(raw.splitlines()):
        if i == 0 or not line.strip():
            continue
        cols = line.split("\t")
        if len(cols) < 3:
            continue
        src = parse_openbible_ref(cols[0])
        if not src:
            continue
        dest = cols[1].strip()
        votes = int(cols[2]) if cols[2].lstrip("-").isdigit() else 0
        by_verse[src].append((votes, dest))
    out = {}
    for src, rows in by_verse.items():
        rows.sort(key=lambda r: -r[0])
        cleaned = []
        for votes, dest in rows[:12]:
            dest_norm = dest
            # Normalize first ref of a range for linking.
            first = dest.split("-")[0]
            parsed = parse_openbible_ref(first)
            cleaned.append({"to": dest, "id": parsed or dest, "votes": votes})
        out[src] = cleaned
    return out


def edition_flags(editions: str) -> dict:
    text = editions or ""
    return {
        "NA28": "NA28" in text,
        "SBL": "SBL" in text,
        "TR": bool(re.search(r"(^|\+)TR(\+|$)", text)),
        "Byz": "Byz" in text,
    }


GREEK_SKIP = {
    "G3588", "G2532", "G1161", "G1063", "G1722", "G1519", "G1537",
    "G4314", "G3361", "G3756", "G846", "G1473", "G4771", "G1487",
    "G2443", "G3739", "G3778", "G1565", "G5101", "G3956", "G3004",
    "G1510", "G1096", "G2064", "G4160", "G2192",
}
HEBREW_SKIP = {"H853", "H834", "H3588", "H5921", "H413", "H4480", "H3808", "H3605"}


def hebrew_form_index(lex_h: dict) -> dict:
    index = defaultdict(list)
    for strong, rec in lex_h.items():
        if not re.match(r"^H\d+$", strong):
            continue
        lemma = rec.get("l") or ""
        nfc_lemma = nfc(lemma)
        folded = fold(lemma)
        bare = "".join(ch for ch in folded if "\u05d0" <= ch <= "\u05ea")
        for key in (nfc_lemma, folded, bare):
            if key and strong not in index[key]:
                index[key].append(strong)
    return index


def hebrew_pos_kind(morph: str) -> str:
    body = (morph or "").upper().split(":")[-1]
    if body.startswith("V"):
        return "verb"
    if body.startswith("N"):
        return "noun"
    if body.startswith("A") and not body.startswith("ADV"):
        return "adj"
    return "other"


def match_hebrew_form(form: str, index: dict, lex_h: dict, prefer: str = "noun") -> dict | None:
    nfc_form = nfc(form)
    folded = fold(form)
    bare = "".join(ch for ch in folded if "\u05d0" <= ch <= "\u05ea")
    hits = []
    for key in (nfc_form, folded, bare):
        for strong in index.get(key) or []:
            if strong not in hits:
                hits.append(strong)
    if not hits:
        return None

    def score(strong: str) -> tuple:
        rec = lex_h.get(strong) or {}
        lemma = rec.get("l") or ""
        exact = 0 if nfc(lemma) == nfc_form else 1
        fold_hit = 0 if fold(lemma) == folded else 1
        kind = hebrew_pos_kind(rec.get("m") or "")
        pos = 0 if prefer and kind == prefer else 1
        gloss = (rec.get("g") or "").lower()
        verbish = 1 if gloss.startswith("to ") else 0
        return (exact, fold_hit, pos, verbish, int(re.sub(r"\D", "", strong) or 0))

    strong = sorted(hits, key=score)[0]
    rec = lex_h.get(strong) or {}
    senses = rec.get("senses") or senses_from_hebrew_def(rec.get("def") or "", rec.get("g") or "")
    return {
        "s": strong,
        "l": rec.get("l") or form,
        "x": clean_xlit(rec.get("x") or ""),
        "g": ", ".join(senses[:3]) or strip_html(rec.get("g") or ""),
    }


def enrich_lexicon_entry(rec: dict) -> dict:
    lang = rec.get("lang")
    gloss = rec.get("g") or ""
    definition = rec.get("def") or ""
    extra = rec.get("xg") or []
    if lang == "heb":
        senses = senses_from_gloss(gloss)
        for g in extra:
            tail = (g.split(":")[-1] if ":" in g else g).strip()
            senses.extend(senses_from_gloss(tail))
        senses.extend(senses_from_hebrew_def(definition, gloss))
        senses = unique_senses(senses, 3)
    else:
        senses = senses_from_greek_def(definition, gloss)
    if not senses:
        senses = unique_senses([strip_html(gloss) or "See scholar notes"], 1)
    rec["senses"] = senses
    rec["x"] = (rec.get("x") or "").lower()
    rec["xp"] = clean_xlit(rec.get("x") or "")
    rec["pos"] = plain_pos(rec.get("m") or "")
    rec.pop("xg", None)
    return rec


def attach_bridge_links(lexicon_out: dict, lex_h: dict, ot: dict, lxx: dict) -> None:
    form_index = hebrew_form_index(lex_h)
    pair_counts = defaultdict(lambda: defaultdict(int))
    for ref, words in ot.items():
        row = lxx.get(ref)
        if not row:
            continue
        heb = []
        for w in words:
            s = w.get("s") or ""
            if s.startswith("H") and not s.startswith("H9") and s not in HEBREW_SKIP:
                heb.append(s)
        greek = []
        for x in row.get("words") or []:
            s = x.get("s") or ""
            if s.startswith("G") and s not in GREEK_SKIP:
                greek.append(s)
        for h in set(heb):
            for g in set(greek):
                pair_counts[h][g] += 1
                pair_counts[g][h] += 1

    for rec in lexicon_out.values():
        enrich_lexicon_entry(rec)
    for strong, rec in lexicon_out.items():
        links = []
        seen = set()
        if rec.get("lang") == "grc":
            prefer = "verb" if "V" in (rec.get("m") or "") else "noun"
            for form in extract_lxx_hebrew_forms(rec.get("def") or ""):
                hit = match_hebrew_form(form, form_index, lex_h, prefer=prefer)
                if hit and hit["s"] not in seen:
                    links.append(hit)
                    seen.add(hit["s"])
            if links:
                rec["ot"] = links[:3]
                continue
            for h, n in sorted(pair_counts.get(strong, {}).items(), key=lambda kv: -kv[1]):
                if h in seen or not h.startswith("H") or h in HEBREW_SKIP:
                    continue
                src = lexicon_out.get(h) or lex_h.get(h)
                if not src:
                    continue
                senses = src.get("senses") or senses_from_hebrew_def(src.get("def") or "", src.get("g") or "")
                links.append({
                    "s": h,
                    "l": src.get("l") or "",
                    "x": clean_xlit(src.get("x") or ""),
                    "g": ", ".join(senses[:3]) or strip_html(src.get("g") or ""),
                })
                seen.add(h)
                if len(links) >= 3:
                    break
            rec["ot"] = links[:3]
        else:
            ranked = sorted(pair_counts.get(strong, {}).items(), key=lambda kv: -kv[1])
            top = ranked[0][1] if ranked else 0
            for g, n in ranked:
                if not g.startswith("G") or g in GREEK_SKIP or g in seen:
                    continue
                if n < 3 or (top and n < max(3, int(top * 0.4))):
                    continue
                src = lexicon_out.get(g)
                if not src:
                    continue
                senses = src.get("senses") or senses_from_greek_def(src.get("def") or "", src.get("g") or "")
                links.append({
                    "s": g,
                    "l": src.get("l") or "",
                    "x": clean_xlit(src.get("x") or ""),
                    "g": ", ".join(senses[:3]) or strip_html(src.get("g") or ""),
                })
                seen.add(g)
                if len(links) >= 1:
                    break
            rec["nt"] = links[:1]


def main() -> None:
    for dest, url in DOWNLOADS:
        assert_clean_name(str(dest))
        assert_clean_name(url)
        download(url, dest)
        assert_clean_name(dest.name)

    # Refuse excluded files anywhere in the cache.
    for path in CACHE.rglob("*"):
        if path.is_file():
            name = path.name.upper()
            if "TTESV" in name or "CCAT" in name or "BY-NC" in name:
                raise SystemExit(f"Excluded file in cache: {path}")

    log("parse morphology")
    morph_g = load_morph(CACHE / "step" / "TEGMC.txt")
    morph_h = load_morph(CACHE / "step" / "TEHMC.txt")

    log("parse lexicons")
    lex_g = parse_lexicon(CACHE / "step" / "TBESG.txt", "grc")
    lex_h = parse_lexicon(CACHE / "step" / "TBESH.txt", "heb")
    lsj = parse_lsj([CACHE / "step" / "TFLSJ.txt", CACHE / "step" / "TFLSJ-extra.txt"])

    log("parse TAGNT / TAHOT")
    nt = parse_tagnt([CACHE / "step" / "TAGNT-Mat-Jhn.txt", CACHE / "step" / "TAGNT-Act-Rev.txt"])
    ot = parse_tahot(
        [
            CACHE / "step" / "TAHOT-Gen-Deu.txt",
            CACHE / "step" / "TAHOT-Jos-Est.txt",
            CACHE / "step" / "TAHOT-Job-Sng.txt",
            CACHE / "step" / "TAHOT-Isa-Mal.txt",
        ]
    )

    log("parse English translations")
    bsb = parse_bsb(CACHE / "eng" / "bsb.txt")
    web = {k: v["t"] for k, v in parse_usfm_zip(CACHE / "eng" / "eng-web_usfm.zip").items()}
    kjv = {k: v["t"] for k, v in parse_usfm_zip(CACHE / "eng" / "eng-kjv2006_usfm.zip").items()}
    asv = {k: v["t"] for k, v in parse_usfm_zip(CACHE / "eng" / "eng-asv_usfm.zip").items()}
    ylt = {k: v["t"] for k, v in parse_usfm_zip(CACHE / "eng" / "engylt_usfm.zip").items()}

    log("parse OpenLXX and cross-references")
    lxx = parse_usfm_zip(CACHE / "lxx" / "gsb-usfm-greek.zip", keep_words=True)
    xrefs = parse_xrefs(CACHE / "xref" / "cross-references.zip")

    verse_ids = list(bsb.keys())
    if len(verse_ids) != 31102:
        log(f"WARNING: BSB verse count is {len(verse_ids)}, expected 31102")
    id_of = {ref: i for i, ref in enumerate(verse_ids)}

    log("build shards")
    if OUT.exists():
        for old in OUT.rglob("*"):
            if old.is_file():
                old.unlink()
    OUT.mkdir(parents=True, exist_ok=True)

    occ_tokens = defaultdict(int)
    occ_verses = defaultdict(set)
    orig_index = defaultdict(set)
    lemma_index = defaultdict(set)
    english_index = defaultdict(set)
    lexicon_out = {}
    books_out = []
    search_rows = []

    words_by_book = defaultdict(dict)
    lxx_by_book = defaultdict(dict)
    xref_by_book = defaultdict(dict)

    for book in BOOKS:
        bid = book[0]
        books_out.append(
            {
                "id": bid,
                "name": book[1],
                "t": book[2],
                "aliases": book[7],
            }
        )

    for ref, bsb_text in bsb.items():
        book, ch, vs = ref.split(".")
        words = ot.get(ref) or nt.get(ref) or []
        compact_words = []
        for w in words:
            strong = w["s"]
            if strong:
                occ_tokens[strong] += 1
                occ_verses[strong].add(ref)
                orig_index[fold(w["w"])].add(strong)
                if w.get("lem"):
                    lemma_index[fold(w["lem"])].add(strong)
                    orig_index[fold(w["lem"])].add(strong)
                if w.get("x"):
                    orig_index[fold(w["x"])].add(strong)
            morph_table = morph_h if w["lang"] == "heb" else morph_g
            item = [
                w["w"],
                clean_xlit(w["x"]),
                strong,
                w["m"],
                w["g"],
                w["ed"],
                w.get("var") or "",
                expand_morph(w["m"], morph_table),
            ]
            if w["lang"] == "heb":
                item.append(hebrew_value(w["w"]))
            else:
                item.append(greek_value(w["w"]))
                flags = edition_flags(w["ed"])
                item.append(flags)
            compact_words.append(item)
            if strong and strong not in lexicon_out:
                src = lex_h.get(strong) or lex_g.get(strong) or lex_h.get(base_strong(strong)) or lex_g.get(base_strong(strong))
                if src:
                    rec = {
                        "s": strong,
                        "l": src["l"],
                        "x": src["x"],
                        "m": src["m"],
                        "g": src["g"],
                        "def": src["def"],
                        "lang": src["lang"],
                        "license": "CC BY 4.0",
                        "source": "STEP Bible TBESH/TBESG",
                        "attribution": "STEP Bible, https://www.STEPBible.org",
                    }
                    if src.get("xg"):
                        rec["xg"] = src["xg"]
                    if src["lang"] == "grc" and strong in lsj:
                        rec["lsj"] = lsj[strong]
                        rec["lsj_source"] = "STEP Bible TFLSJ"
                    lexicon_out[strong] = rec
        words_by_book[book][ref] = {
            "r": ref,
            "bsb": bsb_text,
            "web": web.get(ref, ""),
            "kjv": kjv.get(ref, ""),
            "asv": asv.get(ref, ""),
            "ylt": ylt.get(ref, ""),
            "w": compact_words,
        }
        if ref in lxx:
            lxx_words = lxx[ref].get("words") or []
            lxx_by_book[book][ref] = {
                "t": " ".join(x["w"] for x in lxx_words) or lxx[ref].get("t", ""),
                "w": [[x["w"], x["lem"], x["s"], x["m"]] for x in lxx_words],
            }
            for x in lxx_words:
                if x["s"]:
                    orig_index[fold(x["w"])].add(x["s"])
                    if x["lem"]:
                        lemma_index[fold(x["lem"])].add(x["s"])
        if ref in xrefs:
            xref_by_book[book][ref] = xrefs[ref]
        search_rows.append({"id": id_of[ref], "r": ref, "t": bsb_text})
        for token in re.findall(r"[A-Za-z']+", bsb_text.lower()):
            if len(token) >= 2:
                english_index[token].add(id_of[ref])

    # Fill lexicon entries that appear only as lemmas.
    for strong, rec in list(lex_h.items()) + list(lex_g.items()):
        key = base_strong(strong)
        if key not in lexicon_out and re.match(r"^[GH]\d+$", key):
            lexicon_out[key] = {
                "s": key,
                "l": rec["l"],
                "x": rec["x"],
                "m": rec["m"],
                "g": rec["g"],
                "def": rec["def"],
                "lang": rec["lang"],
                "license": "CC BY 4.0",
                "source": "STEP Bible TBESH/TBESG",
                "attribution": "STEP Bible, https://www.STEPBible.org",
            }
            if rec.get("xg"):
                lexicon_out[key]["xg"] = rec["xg"]
            if rec["lang"] == "grc" and key in lsj:
                lexicon_out[key]["lsj"] = lsj[key]
                lexicon_out[key]["lsj_source"] = "STEP Bible TFLSJ"

    log("plain-English senses and Greek-Hebrew bridges")
    attach_bridge_links(lexicon_out, lex_h, ot, lxx)
    for strong, rec in lexicon_out.items():
        rec["n"] = occ_tokens.get(strong, 0)
        rec["vc"] = len(occ_verses.get(strong, []))

    # Occurrence shards by Strong prefix letter + first digit.
    occ_shards = defaultdict(dict)
    for strong, verses in occ_verses.items():
        shard = f"{strong[0]}{strong[1] if len(strong) > 1 else '0'}"
        occ_shards[shard][strong] = {
            "n": occ_tokens[strong],
            "vc": len(verses),
            "v": [id_of[r] for r in verse_ids if r in verses],
        }

    # Numbers
    numbers = {
        "license": "Derived counts from STEP Bible TAGNT/TAHOT and BSB",
        "source": "Computed occurrence counts",
        "attribution": "Counts from tagged Hebrew and Greek text; English from BSB",
        "verse_count": len(verse_ids),
        "items": {},
    }
    for num, spec in NUMBER_WORDS.items():
        h_count = sum(occ_tokens[s] for s in spec["h"] if s in occ_tokens)
        g_count = sum(occ_tokens[s] for s in spec["g"] if s in occ_tokens)
        if num == 12:
            # Hebrew "twelve" is usually written as two + ten.
            twelve_refs = set()
            for ref, words in ot.items():
                strongs = {w["s"] for w in words}
                glosses = " ".join(w["g"] for w in words).lower()
                if "twelve" in glosses or ({"H8147", "H6240"} <= strongs):
                    twelve_refs.add(ref)
            h_count = len(twelve_refs)
        # Twelve in Hebrew is often ten + two; keep the listed Strong counts separate.
        en_refs = []
        for word in spec["en"]:
            for vid in sorted(english_index.get(word, [])):
                en_refs.append(verse_ids[vid])
        # unique preserve order
        seen = set()
        en_unique = []
        for r in en_refs:
            if r not in seen:
                seen.add(r)
                en_unique.append(r)
        numbers["items"][str(num)] = {
            "n": num,
            "hebrew_tokens": h_count,
            "greek_tokens": g_count,
            "english_verses": len(en_unique),
            "hebrew_strongs": spec["h"],
            "greek_strongs": spec["g"],
            "english_words": spec["en"],
            "examples": en_unique[:40],
            "patterns": PATTERN_NOTES[num],
        }

    meta_step = {
        "license": "CC BY 4.0",
        "source": "STEP Bible",
        "attribution": "Credit STEP Bible, https://www.STEPBible.org",
    }
    manifest = {
        "title": "Icons reGospeled Original-Language Concordance",
        "phase": 1,
        "verse_count": len(verse_ids),
        "license": "Mixed: see sources",
        "source": "Derived static shards",
        "attribution": "See credits on /concordance/",
        "sources": [
            {
                **meta_step,
                "files": "TAGNT, TAHOT, TBESH, TBESG, TFLSJ, TVTMS, TEGMC, TEHMC",
                "excluded": "TTESV CC BY-NC ESV tagging file",
            },
            {
                "license": "CC0",
                "source": "OpenLXX",
                "attribution": "OpenLXX, https://openlxx.org",
            },
            {
                "license": "CC BY 4.0",
                "source": "OpenBible.info",
                "attribution": "OpenBible.info cross-references, https://www.openbible.info/labs/cross-references/",
            },
            {
                "license": "Public domain / CC0",
                "source": "BSB, WEB, KJV, ASV 1901, YLT",
                "attribution": "Public-domain English translations",
            },
        ],
        "books": [b[0] for b in BOOKS],
        "occ_shards": sorted(occ_shards),
    }

    write_json(OUT / "manifest.json", manifest)
    write_json(OUT / "books.json", {"license": "n/a", "source": "Canon index", "attribution": "Standard Protestant canon names", "books": books_out, "refs": verse_ids})
    write_json(OUT / "lexicon.json", {"license": "CC BY 4.0", "source": "STEP Bible TBESH TBESG TFLSJ", "attribution": "STEP Bible, https://www.STEPBible.org", "entries": lexicon_out})
    write_json(OUT / "morph.json", {"license": "CC BY 4.0", "source": "STEP Bible TEGMC TEHMC", "attribution": "STEP Bible, https://www.STEPBible.org", "greek": morph_g, "hebrew": morph_h})
    write_json(OUT / "letters.json", {"license": "Traditional Hebrew letter names and values", "source": "Standard 22-letter Hebrew table with final forms", "attribution": "Widely published letter names, pictographic origins, and alphanumeric values", "letters": HEB_LETTERS, "greek": GREEK_VALUE})
    write_json(OUT / "numbers.json", numbers)
    write_json(
        OUT / "orig.json",
        {
            "license": "CC BY 4.0 / CC0",
            "source": "STEP Bible TAGNT TAHOT and OpenLXX",
            "attribution": "STEP Bible; OpenLXX",
            "forms": {k: sorted(v) for k, v in orig_index.items() if k},
            "lemmas": {k: sorted(v) for k, v in lemma_index.items() if k},
        },
    )
    write_json(
        OUT / "english.json",
        {
            "license": "Public domain",
            "source": "Berean Standard Bible",
            "attribution": "Berean Standard Bible, public domain",
            "index": {k: sorted(v) for k, v in english_index.items()},
        },
    )
    # search-verses is omitted: english.json plus book shards cover lookup.

    for book in BOOKS:
        bid = book[0]
        write_json(
            OUT / "verses" / f"{bid}.json",
            {
                "license": "Mixed: STEP Bible CC BY 4.0; English public domain",
                "source": "TAHOT/TAGNT plus BSB WEB KJV ASV YLT",
                "attribution": "STEP Bible, https://www.STEPBible.org",
                "book": bid,
                "verses": words_by_book[bid],
            },
        )
        if lxx_by_book[bid]:
            write_json(
                OUT / "lxx" / f"{bid}.json",
                {
                    "license": "CC0",
                    "source": "OpenLXX",
                    "attribution": "OpenLXX, https://openlxx.org",
                    "book": bid,
                    "verses": lxx_by_book[bid],
                },
            )
        write_json(
            OUT / "xref" / f"{bid}.json",
            {
                "license": "CC BY 4.0",
                "source": "OpenBible.info",
                "attribution": "OpenBible.info, https://www.openbible.info/labs/cross-references/",
                "book": bid,
                "verses": xref_by_book[bid],
            },
        )

    for shard, payload in occ_shards.items():
        write_json(
            OUT / "occ" / f"{shard}.json",
            {
                "license": "CC BY 4.0",
                "source": "Derived from STEP Bible TAGNT/TAHOT",
                "attribution": "STEP Bible, https://www.STEPBible.org",
                "entries": payload,
            },
        )

    # Size and license report
    max_size = 0
    total = 0
    log("output files:")
    for path in sorted(OUT.rglob("*")):
        if path.is_file():
            size = path.stat().st_size
            total += size
            max_size = max(max_size, size)
            if size > 20 * 1024 * 1024:
                log(f"  LARGE {size} {path.relative_to(OUT)}")
            name = path.name.upper()
            if any(x in name for x in ("TTESV", "CCAT")):
                raise SystemExit(f"Excluded name in output: {path}")
    log(f"verses {len(verse_ids)} lexicon {len(lexicon_out)} occ_strongs {len(occ_verses)}")
    log(f"total_bytes {total} max_file {max_size}")
    # Spot checks
    g26 = occ_verses.get("G26")
    h7225 = occ_verses.get("H7225")
    log(f"G26 tokens {occ_tokens.get('G26')} verses {len(g26 or [])}")
    log(f"H7225 tokens {occ_tokens.get('H7225')} verses {len(h7225 or [])}")
    if "Jhn.1.1" not in bsb or "Gen.1.1" not in bsb:
        raise SystemExit("Missing key verses")
    log("word explainers")
    import subprocess
    import sys

    subprocess.check_call([sys.executable, str(ROOT / "scripts" / "build-explainers.py")])
    log("build complete")


if __name__ == "__main__":
    main()
