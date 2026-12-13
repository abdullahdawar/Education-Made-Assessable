import unittest

from peshawari import prepare


class PeshawariFrontendTest(unittest.TestCase):
    def test_preserves_script_and_boundaries(self):
        line = "ښ، ږ، څ، ځ، ړ، ټ، ډ، ڼ، خ، غ، ق، ې، ۍ، ئ\nبوټی اوبه غواړي."
        self.assertEqual(prepare(line), line)

    def test_expands_reviewed_integer_equations(self):
        self.assertEqual(prepare("۵ + ٣ = ۸."), "پنځه جمع درې مساوي دي له اته سره.")
        self.assertEqual(prepare("۷ − ۲ = ۵"), "اووه منفي دوه مساوي دي له پنځه سره")

    def test_refuses_ambiguous_inputs(self):
        for phrase in ("۵ + ٣ = ۷", "۲۱", "alpha پښتو", "۱٫۵", "پښتو\u202e", "۲ × ۳"):
            with self.subTest(phrase=phrase), self.assertRaises(ValueError):
                prepare(phrase)


if __name__ == "__main__":
    unittest.main()
