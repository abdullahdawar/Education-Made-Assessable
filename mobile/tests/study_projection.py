"""Synthetic public tile projection only. Run with PYTHONPATH=tools."""
from g2 import practice

rounds = [
    dict(id=f"round-{n}", resourceId="plant", prompt={"en": "Find the stem."},
         hint={"en": "Look below the flower."}, answer="s",
         choices=[dict(id="s", label={"en": "Stem"}), dict(id="l", label={"en": "Leaf"})])
    for n in range(1, 8)
]
unit = dict(subject="science", slug="garden", activities=[dict(type="tiles", rounds=rounds)])
assert practice(unit, ["en"], 2) == ([], {"illustrationRequired": 7})
projected, held = practice(unit, ["en"], 2, reviewed_picture="plant")
assert not held and len(projected) == 7
assert all(r["resourceId"] == "plant" and "answer" not in r and r["solution"] == [0] for r in projected)
for subject, grade, picture in [("science", 2, "wrong"), ("science", 3, "plant"), ("islamiyat", 2, "plant")]:
    try:
        practice(dict(unit, subject=subject), ["en"], grade, reviewed_picture=picture)
    except ValueError:
        continue
    raise AssertionError("wrong source mapping accepted")
print("PASS 7 held by default, 7 projected with exact resource, 3 invalid mappings denied")
