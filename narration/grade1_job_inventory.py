"""Reconcile the current 94-topic catalogue without mutating narration jobs."""
from collections import Counter

from generate import sections
from grade1_omnivoice_review import ROOT, SUBJECTS, WORK, load, sha


def identity(row, fields=("Subject", "Unit", "Section")):
    return "/".join(row[field] for field in fields)


def indexed(rows, fields=("Subject", "Unit", "Section")):
    result = {}
    for row in rows:
        key = identity(row, fields)
        if key in result:
            raise ValueError(f"Duplicate topic: {key}")
        result[key] = row
    return result


def sources(path):
    return {f"{u['subject']}/{u['slug']}/{section}": sha(body["ps"])
            for u in load(path)["units"] if u["subject"] in SUBJECTS
            and u["grade"] == 1 and u["state"] == "published"
            for section, body in sections(u) if body.get("ps")}


def reconcile(raw, clips, active, failures):
    live = sources(WORK / "import.json")
    queue = indexed(load(WORK / "queue.json"))
    render = indexed(raw)
    validated = indexed(clips, ("subject", "unit", "section"))
    notes = ROOT / "curriculum/grade-1-v2/peshawari"
    held_rows = [r for r in load(notes / "normalization-review.json") if r.get("reason")]
    held_rows.extend(r for r in load(notes / "islamiyat-plain-language.json") if r.get("narrationHold"))
    held = indexed(held_rows, ("subject", "unit", "section"))
    prepared_queue = WORK / "next/ready-queue.json"
    prepared_bundle = WORK / "next/ready-import.json"
    prepared = indexed(load(prepared_queue)) if prepared_queue.exists() else queue
    candidate = sources(prepared_bundle) if prepared_bundle.exists() else live

    if (set(prepared) | set(held)) != set(live) or set(prepared) & set(held):
        raise ValueError("Prepared jobs and qualified-review holds must partition the eligible catalogue")
    if not set(render) <= set(queue) <= set(prepared) or not set(validated) <= set(render):
        raise ValueError("A rendered or validated job is outside the current queue")
    for rows, expected in ((queue, live), (render, live), (prepared, candidate)):
        for key, row in rows.items():
            if row["SourceHash"] != expected[key]:
                raise ValueError(f"Source hash mismatch: {key}")
    for key, row in validated.items():
        if sha(row["source"]) != live[key]:
            raise ValueError(f"Technical validation references stale text: {key}")

    topics = {}
    for key in live:
        if key in held:
            state = "held"
        elif key in validated:
            state = "validated"
        elif key in render:
            state = "awaiting_validation"
        elif key in active:
            state = "running"
        elif key in failures:
            state = "failed"
        elif key in queue:
            state = "queued"
        else:
            state = "awaiting_import"
        topics[key] = {"state": state, "sourceHash": live[key]}
        if key in held:
            topics[key]["hold"] = held[key].get("reason") or held[key]["narrationHold"]

    by_subject = {}
    for subject in SUBJECTS:
        counts = Counter(row["state"] for key, row in topics.items() if key.startswith(subject + "/"))
        by_subject[subject] = dict(counts)
    return topics, by_subject
