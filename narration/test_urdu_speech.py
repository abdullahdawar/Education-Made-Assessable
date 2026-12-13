import unittest

from urdu_speech import fingerprint, prepare


class UrduSpeechTests(unittest.TestCase):
    def test_numerals_require_explicit_review(self):
        for text in (
            "۲۵ صفحے پڑھیں۔",
            "وقت ۳:۳۰ ہے۔",
            "درجہ حرارت −۲٫۵ ہے۔",
            "گنتی 25، ٣ اور ۵ ہے۔",
            "حصہ ۲۵٪ ہے۔",
        ):
            with self.subTest(text=text), self.assertRaisesRegex(ValueError, "missing"):
                prepare(text)

    def test_number_forms_have_exact_source_and_input_hashes(self):
        source = "کتاب میں ۲۵ صفحے ہیں۔ پہلے ۳ صفحے غور سے پڑھیں۔"
        expected = "کتاب میں پچیس صفحے ہیں۔ پہلے تین صفحے غور سے پڑھیں۔"
        prepared = prepare(source, {"۲۵": "پچیس", "۳": "تین"})
        self.assertEqual(prepared, {
            "sourceHash": fingerprint(source),
            "inputHash": fingerprint(expected),
            "input": expected,
        })

    def test_rejects_stale_or_incomplete_overrides(self):
        with self.assertRaisesRegex(ValueError, "unused"):
            prepare("ایک کتاب۔", {"۳": "تین"})
        with self.assertRaisesRegex(ValueError, "missing"):
            prepare("وقت ۳:۳۰ ہے۔", {"۳": "تین", "۳۰": "تیس"})
        with self.assertRaisesRegex(ValueError, "unresolved numerals"):
            prepare("وقت ۳:۳۰ ہے۔", {"۳:۳۰": "ساڑھے ۳"})

    def test_keeps_original_hash_when_normalizing_unicode(self):
        source = "ا\u0653واز"
        prepared = prepare(source)
        self.assertEqual(prepared["input"], "آواز")
        self.assertEqual(prepared["sourceHash"], fingerprint(source))
        self.assertNotEqual(prepared["sourceHash"], prepared["inputHash"])

    def test_rejects_empty_and_mixed_script(self):
        for source in ("\n", "سبق A تیار ہے۔"):
            with self.subTest(source=source), self.assertRaises(ValueError):
                prepare(source)
