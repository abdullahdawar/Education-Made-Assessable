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

# Source-side identity check. The picture, distractor and order survive conversion.
for row in rounds:
    row["resourceId"] = "review-illustration"
rounds[4].update(choices=[dict(id=c, label={"en": c}) for c in "ABCDE"],
                 answer=list("DEBA"))
activity = dict(id="animal-feature-evidence", type="tiles", rounds=rounds)
unit = dict(subject="science", slug="animal-features", activities=[activity])
projected, held = practice(unit, ["en"], 2, reviewed_picture="review-illustration")
assert not held and len(projected) == 7
assert projected[4]["solution"] == [3, 4, 1, 0]
assert [tile["en"] for tile in projected[4]["tiles"]] == list("ABCDE")
activity["id"] = "unrelated"
try:
    practice(unit, ["en"], 2, reviewed_picture="review-illustration")
except ValueError:
    pass
else:
    raise AssertionError("unrelated source activity admitted")
print("PASS exact EMA5 ordered projection and wrong activity rejection")
