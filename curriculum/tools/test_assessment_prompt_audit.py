import unittest

from assessment_prompt_audit import collisions, overlap


class PromptAuditTest(unittest.TestCase):
    def test_formatting_edits(self):
        self.assertTrue(overlap("Look at  the cup. Count its marks!", "“Look at the cup”\nCount its marks?"))
        self.assertTrue(overlap("د   کور نوم ولیکئ؟", "د کور نوم ولیکئ."))

    def test_small_word_edit(self):
        self.assertTrue(overlap("Look at the picture and carefully write the name of the object by the door.",
                                "Look at the picture and write the name of the object by the door."))
    def test_different_tasks(self):
        self.assertFalse(overlap("Find a word that rhymes with day.", "Draw a picture of something that grows."))
        self.assertFalse(overlap("Which shape has three edges?", "Which number comes after nine?"))

    def test_check_both_languages_across_units_and_exams(self):
        def assessment(slot, en, ps):
            return {"slot": slot, "questions": [{"id": "one", "prompt": {"en":en, "ps":ps}}]}
        units = [
            {"grade":1,"subject":"science","slug":"plants","assessments":[assessment(1,"Name one root.", "یوه ریښه وښایئ.")]},
            {"grade":1,"subject":"science","slug":"seeds","examinations":[assessment(4,"Look for the seed.", "یوه ریښه وښایئ؟")]},
        ]
        self.assertEqual(len(collisions(units)), 1)
        self.assertIn("science/ps", collisions(units)[0])


if __name__ == "__main__":
    unittest.main()
