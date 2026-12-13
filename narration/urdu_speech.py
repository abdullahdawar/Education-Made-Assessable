"""Prepare a source-preserving, private Urdu speech draft for human review."""

import argparse
import hashlib
import json
import re
import unicodedata
from pathlib import Path

# Keep dates, times, decimals and signed quantities together for explicit review.
NUMERAL = re.compile(r"[+\-−]?\d+(?:[.,٫٬:/\-–]\d+)*(?:[%٪])?")


def fingerprint(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def prepare(source, digit_readings=None):
    """Require reviewed Urdu readings for every numeral; never alter source text."""
    text = unicodedata.normalize("NFC", source)
    readings = {} if digit_readings is None else digit_readings
    if not isinstance(readings, dict) or not all(isinstance(key, str) for key in readings):
        raise ValueError("Numeral readings must be a JSON object")

    numerals = {match.group() for match in NUMERAL.finditer(text)}
    missing = numerals - readings.keys()
    unused = readings.keys() - numerals
    if missing or unused:
        raise ValueError(f"Review numeral readings: missing {sorted(missing)}, unused {sorted(unused)}")

    overrides = {}
    for numeral, words in readings.items():
        if not isinstance(words, str) or not any(
            character.isalpha() and unicodedata.name(character, "").startswith("ARABIC ")
            for character in words
        ):
            raise ValueError(f"Provide Urdu words for {numeral}")
        overrides[numeral] = unicodedata.normalize("NFC", words.strip())

    draft = NUMERAL.sub(lambda token: overrides[token.group()], text)
    letters = [character for character in draft if character.isalpha()]
    if not letters or re.search(r"\d", draft) or any(
        not unicodedata.name(character, "").startswith("ARABIC ") for character in letters
    ):
        raise ValueError("Speech draft requires nonempty Urdu script without unresolved numerals or Latin letters")
    return {"sourceHash": fingerprint(source), "inputHash": fingerprint(draft), "input": draft}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Exact UTF-8 Urdu lesson or evaluation text")
    parser.add_argument("--digit-readings", type=Path, help="JSON mapping from numeral to reviewed Urdu phrase")
    args = parser.parse_args()
    try:
        # Open bytes so the source fingerprint includes its exact line endings.
        source = args.source.read_bytes().decode("utf-8")
        readings = json.loads(args.digit_readings.read_text(encoding="utf-8")) if args.digit_readings else None
        print(json.dumps(prepare(source, readings), ensure_ascii=False))
    except (OSError, ValueError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
