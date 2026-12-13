import unittest

from generate import digest
from pashto_admission import index_queue, plan


class PashtoAdmissionTests(unittest.TestCase):
    def test_existing_grade_one_identity_and_future_review_grades(self):
        row = dict(Subject="science", Unit="light", Section="first", SourceHash="hash")
        self.assertIn((1, "science", "light", "first"), index_queue([row], 1))
        for grade in range(2, 7):
            with self.subTest(grade=grade):
                self.assertIn((grade, "science", "light", "first"),
                              index_queue([{**row, "Grade": grade, "ReviewOnly": True}], grade))
                with self.assertRaises(ValueError):
                    index_queue([{**row, "Grade": grade}], grade)

    def test_source_and_draft_are_independently_hashed(self):
        source = "د ۲۸٫۵۰ روپو بیه"
        speech = "اته ویشت روپۍ او پنځوس پیسې"
        unit = dict(grade=3, subject="mathematics", slug="money", state="published",
                    lessons=[dict(id="first", body={"ps": source})])
        row = dict(grade=3, subject="mathematics", unit="money", topic="first",
                   language="ps", status="normalization-review", sourceHash=digest(source))
        self.assertEqual(len(plan([unit], [row], 3, [])["held"]), 1)
        drafts = [dict(unit="money", lesson="first", sourceHash=digest(source), speechDraft=speech)]
        entry = plan([unit], [row], 3, drafts)["admitted"][0]
        self.assertEqual(entry["SourceHash"], digest(source))
        self.assertEqual(entry["SpeechHash"], digest(speech))
        row["sourceHash"] = digest("different")
        self.assertEqual(plan([unit], [row], 3, drafts)["held"][0]["Reason"], "stale classroom source")

    def test_religious_admissions_are_blocked(self):
        base = dict(Grade=2, ReviewOnly=True, SourceHash="hash")
        for subject, unit, section in [
            ("islamiyat", "prayer", "first"),
            ("pakistan-studies", "repair-and-fairness", "model"),
        ]:
            with self.subTest(subject=subject), self.assertRaises(ValueError):
                index_queue([{**base, "Subject": subject, "Unit": unit, "Section": section}], 2)


if __name__ == "__main__":
    unittest.main()
