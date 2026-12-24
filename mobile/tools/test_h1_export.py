"""Run against the three read-only Grade 1 handoff files."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from h1 import LOCAL
from h1_export import build, pinned, MAP, LESSONS, PRACTICE


class Export(unittest.TestCase):
    def test_changed_input(self):
        with tempfile.TemporaryDirectory(dir=LOCAL) as tmp:
            changed = Path(tmp)/"changed.json"
            changed.write_text("{}")
            for digest in (MAP, LESSONS, PRACTICE):
                with self.assertRaises(ValueError):
                    pinned(changed, digest)

    def test_private_payload(self):
        root = Path(os.environ["EMA_H1_HANDOFF"])
        source = {(r["course"],r["unit"],r["id"]):r
                  for r in json.loads((root/"lessons.json").read_text())}
        counts = dict(en=0, ps=0, ur=0)
        rounds = []
        with tempfile.TemporaryDirectory(dir=LOCAL, prefix="h1-") as tmp:
            build(Path(tmp), root)
            for path in Path(tmp).glob("g1-*.json"):
                book = json.loads(path.read_text())
                self.assertEqual(set(book), {"mode","revision","course","title","units"})
                for unit in book["units"]:
                    self.assertEqual(set(unit), {"id","label","pages","programs","practice"})
                    self.assertEqual(unit["programs"], [])
                    if book["course"] == "g1-islamiyat":
                        self.assertEqual(unit["practice"], [])
                    for item in unit["pages"]:
                        self.assertEqual(set(item), {"id","body","label","hashes"})
                        row = source.pop((book["course"],unit["id"],item["id"]))
                        self.assertEqual(set(item["body"]), set(row["locales"])-set(row["priorMismatch"]))
                        for k,v in item["body"].items():
                            self.assertEqual(v, row["body"][k])
                            counts[k] += 1
                    rounds.extend(unit["practice"])
        self.assertFalse(source)
        self.assertEqual(counts, dict(en=166,ps=154,ur=8))
        self.assertEqual(len(rounds), 221)
        for r in rounds:
            self.assertEqual(set(r), {"id","tiles","prompt","hint","explain","take","solution"})


if __name__ == "__main__":
    unittest.main()
