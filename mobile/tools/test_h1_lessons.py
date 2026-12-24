"""Run with the same read-only metadata and resources as the H1 pilot."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from h1 import LOCAL
from h1_lessons import build
from h1_map import source_hashes


class Admission(unittest.TestCase):
    def test_changed_queue(self):
        with TemporaryDirectory(dir=LOCAL) as temp:
            queue = Path(temp)/"queue.json"
            queue.write_text("[]")
            with self.assertRaisesRegex(ValueError, "language metadata changed"):
                source_hashes(queue)

    def test_missing_source_hashes(self):
        assets = Path(os.environ["EMA_H1_ASSETS"])
        original = Path.read_text

        def read(path, *args, **kwargs):
            if path == assets/"narration-manifest.json":
                return "[]"
            return original(path, *args, **kwargs)

        with TemporaryDirectory(prefix="h1-", dir=LOCAL) as out, patch.object(Path, "read_text", read):
            with self.assertRaisesRegex(ValueError, "Pashto source drift"):
                build(Path(out), assets, Path(os.environ["EMA_H1_QUEUE"]))

    def test_package_fields(self):
        with TemporaryDirectory(prefix="h1-", dir=LOCAL) as out:
            build(Path(out), Path(os.environ["EMA_H1_ASSETS"]), Path(os.environ["EMA_H1_QUEUE"]))
            books = list(Path(out).glob("g1-*.json"))
            self.assertEqual(len(books), 6)
            for file in books:
                book = json.loads(file.read_text())
                self.assertEqual(set(book), {"mode","title","course","revision","units"})
                for unit in book["units"]:
                    self.assertEqual(set(unit), {"id","label","pages","programs"})
                    self.assertEqual(unit["programs"], [])
                    for page in unit["pages"]:
                        self.assertEqual(set(page), {"id","label","body","hashes"})
                        self.assertLessEqual(set(page["body"]), {"en","ps"})


if __name__ == "__main__":
    unittest.main()
