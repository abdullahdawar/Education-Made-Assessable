# Meeting script

**Classroom.** “EMA connects a primary lesson with practice, feedback and access to the next unit. This local Grade 1 review has six subjects. In Mathematics I can open Counting, read the notes, switch the written language, listen to the English track and complete an activity. A second distinct submitted unit assessment opens the next unit. Objective items receive server marks and subjective items can await review. Course examinations are tracked separately.”

**Code.** “I’ll trace that through our actual implementation. This React component requests a course. The Go API checks the anonymous learner session and reads the course and unit records from MySQL. An attempt pins the published assessment version. When I submit, the server validates the responses, scores them, stores the result and calculates access. The browser receives public questions and results.”

**Speech.** “We run the pretrained Kokoro-82M v1.0 model locally on the Intel CPU. Our code prepares the lesson text, applies pacing, calls the phonemizer and ONNX model, encodes the waveform and validates the file. Let’s use a new sentence. I’ll generate it first with Bella and then with Adam. Each command creates a fresh file, and the terminal measures its timings.”

**Playback.** “Student playback streams previously generated and reviewed recordings. That lets us keep model loading off the learner path and check that the audio still matches the lesson. The Urdu excerpts and Pashto diagnostics are private research. The written Peshawari direction is approved, and the grade-wide rewrite and a suitable voice are still open.”

**Close.** “The next priorities are Grade 1 educator review, repeatable private fixtures, local-language quality and a measured deployment plan. Which of those would you like to look at in more depth?”
