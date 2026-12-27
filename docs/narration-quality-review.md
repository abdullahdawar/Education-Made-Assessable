# Private narration review · Dec 28

B 2fec19e99622fbb79b166b56aa605c8c2b08fdbe uses native audio controls in LessonMedia and Narrator. Recorded playback resumes by position. No speed or pitch override found. Source speed is set during synthesis. The six local MP3s were decoded with macOS afconvert to mono 24 kHz PCM. Full source, audio and model hashes are in the private Lab quality-review-28/metrics.json. Reproduce with python3 scripts/narration-audit.py followed by a fresh Lab directory path. No original changes.

|Lesson|Voice|Seconds|RMS dBFS|Peak dBFS|Quiet %|
|---|---|---:|---:|---:|---:|
|Grade 2 Science Compare|Adam|59.26|-22.67|-3.50|34.17|
|Same|Bella|61.68|-24.02|-3.56|36.07|
|Same|OmniVoice|50.23|-20.27|-6.14|24.32|
|Grade 6 Computer Science Blocks and Subroutines lesson 1|Adam|18.19|-22.26|-3.41|24.78|
|Same|Bella|18.60|-22.03|-3.34|27.31|
|Same|OmniVoice|13.94|-20.70|-6.42|21.43|

No full-scale samples. RMS is a level proxy. Quiet means 10 ms windows below about -50 dBFS RMS. Pauses count consecutive quiet windows of at least 250 ms. Grade 2 English speed 0.8, Grade 6 0.95. Kokoro FP32 model fingerprint 1be3dd826c72d22d97376b8539c90ea1890bee11eaac67bc51b59f6ee5f4b11b. OmniVoice Q8_0 revision 017094167b5c9ed565a5076ac9b3b93c5ecf5c73. See ema5-science-handoff.md for grade 2 full source hashes. Grade 6 EN 91cca5adab000d83889e337a6385d408b22827191d332cd3fe499590b3af63d9 and PS 91960762a3986fbdf9d4cf22d866e73d634e3ba3ab3855738901a2df32769e3b.

The English profile specifies 650 ms sentence pauses, 1.25 s paragraphs and 4 s questions. Grade 2 Pashto has 15 measured pauses between 570 and 600 ms. The adapter adds 167 ms between separately rendered phrases. Repeated timing and sentence resets are plausible contributors. These measurements do not establish naturalness, accent or pronunciation.

The private Bella comparison trims interior quiet spans of 0.5–1 s to 0.4 s, preserving larger pauses and speech samples. Duration falls to 58.86 s. Compare both versions at equal volume using the local review.html. Check intelligibility, emphasis, child comprehension, rhythm, question response time and abrupt joins. Next test varied clause spacing and connected phrase synthesis on the same approved engines. Obtain native Peshawari listening feedback before changing Pashto. Reject changes that reduce comprehension. No listening verdict or new approval recorded.

Urdu subject written counts by grade are 8/27, 20/20, 29/29, 39/39, 14/14 and 12/12. There are 122 available bodies and 19 missing Grade 1 bodies. The private founder batch includes zero Urdu recordings. Eight Grade 1 lessons have two experimental candidates each, held. The inventory lists 114 further held Urdu entries. Requested Urdu presentations for other subjects require separately verified texts and language policy decisions. Preserve H1 and separate religious, native review and rights gates.
