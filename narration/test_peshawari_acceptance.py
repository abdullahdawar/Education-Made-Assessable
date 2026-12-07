import unittest

from peshawari_acceptance import WEIGHTS, distance, evaluate, words


class AcceptanceTests(unittest.TestCase):
    def test_text_keeps_distinctions(self):
        self.assertEqual(words("هګۍ، درې!"), ["هګۍ", "درې"])
        self.assertEqual(distance(words("هګۍ درې"), words("هګی درې درې")), 2)

    def test_holds_high_score_with_bad_transcription(self):
        item = dict(reviewer="r01", passage="held-out-01", candidate="test", group="held-out",
                    expected="درې", heard="شپږ", ratings=dict.fromkeys(WEIGHTS, 5))
        self.assertEqual(evaluate([item])["test"]["disposition"], "hold")

    def test_sufficient_evidence_requires_distinct_listeners_on_each_passage(self):
        rows = [dict(reviewer=f"r{listener}", passage=f"p{p}", candidate="test", group="held-out",
                     expected="درې", heard="درې", ratings=dict.fromkeys(WEIGHTS, 5))
                for listener in range(3) for p in range(5)]
        self.assertEqual(evaluate(rows)["test"]["disposition"], "eligible for owner review")
        self.assertEqual(evaluate(rows[:-1])["test"]["disposition"], "hold")
        rows[0]["recommendation"] = "reject"
        self.assertEqual(evaluate(rows)["test"]["disposition"], "hold")
        with self.assertRaises(ValueError):
            evaluate(rows + [rows[0]])


if __name__ == "__main__":
    unittest.main()
