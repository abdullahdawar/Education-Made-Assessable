"""Check Grade 1 prompts without printing or exporting private marking data."""
from difflib import SequenceMatcher
import unicodedata


def normalize(prompt):
    prompt = unicodedata.normalize("NFKC", prompt).casefold()
    return " ".join("".join(char if char.isalnum() else " " for char in prompt).split())


def overlap(first, second):
    """Catch formatting-only edits and high-similarity rewrites."""
    a, b = normalize(first), normalize(second)
    if not a or not b:
        return False
    a, b = sorted((a, b))
    if a.replace(" ", "") == b.replace(" ", ""):
        return True
    if min(len(a), len(b)) < 24:
        return False
    return SequenceMatcher(None, a, b, autojunk=False).ratio() >= .92


def collisions(units):
    """Compare examinations to all unit tests and to the other course exam."""
    tests, exams = {}, {}
    for unit in units:
        for field, group in (("assessments", tests), ("examinations", exams)):
            for a in unit.get(field) or ():
                for q in a["questions"]:
                    location = (unit["slug"], a["slot"], q["id"])
                    for language, prompt in q["prompt"].items():
                        key = (unit["grade"], unit["subject"], language)
                        group.setdefault(key, []).append((location, prompt))
    results = []
    for key, entries in exams.items():
        for index, (where, prompt) in enumerate(entries):
            candidates = tests.get(key, []) + [
                (other, value) for other, value in entries[:index]
            ]
            for other, value in candidates:
                if overlap(prompt, value):
                    results.append(f"{key[1]}/{key[2]}: {where} overlaps {other}")
    return results
