# Urdu coverage · Grades 1–6

Source A 6f125fde7bd30e5997ddb6146134ec8175124aa6. Run `python3 scripts/urdu-coverage.py` from A on macOS with Swift and PDFKit. Inputs are docs/grades-1-6-curriculum-inventory.json and output/local/unified-classroom/import.json plus its referenced resources. Exact course IDs are grade-N/subject. The 39 catalog entries match the saved import. Six English courses are outside scope. Computer Science starts at Grade 4.

The 33 scoped courses contain 318 units and 768 lessons. Only the six Urdu courses have actual Urdu content. The other 27 have zero Urdu fields and PDFs. Counts require an explicit ur field with Arabic-script text, never a locale fallback. Five Grade 2 punctuation choices contain the literal ! and count as punctuation. Labels and fields indicate presence, not translation or reading quality.

|Field|Urdu / total|
|---|---:|
|Unit titles|46/318|
|Lesson bodies|122/768|
|Lesson titles|114/768|
|Objective labels|255/1353|
|Activity titles|46/319|
|Explicit activity instructions|17/319|
|Round prompts|322/1941|
|Choice labels|1061/6097|
|Rounds with prompt, hint, choices and any supplied explanation|322/1941|
|Notes PDFs|46/318|
|Homework worksheets|322/2226|

Instruction counts use all activities as denominator, including those with no instructions field. The script reports individual fields and PDF counts as verified/listed/target. Each target assumes one notes document and seven homework worksheets per unit. Existing English and Pashto resources remain available. PDFKit opened all 368 Urdu PDFs, extracted Arabic-script text and created a thumbnail for every page. These probes do not establish legibility, correct shaping or complete translation. No student assessment PDFs were identified among the notes and worksheets.

## Course inventory

Rows give unit count, Urdu bodies, complete Urdu practice rounds, verified Urdu PDFs and historical or private assessment counts. For all non-Urdu subjects the other Urdu field counts are zero. The script prints full per-course denominators.

|ID|Units|Bodies|Rounds|Notes|Worksheets|Forms|Exams|
|---|---:|---:|---:|---:|---:|---:|---:|
|grade-1/islamiyat|10|0/20|0/20|0/10|0/70|30|2|
|grade-1/mathematics|13|0/35|0/70|0/13|0/91|39|2|
|grade-1/pakistan-studies|8|0/16|0/24|0/8|0/56|24|2|
|grade-1/science|8|0/23|0/25|0/8|0/56|24|2|
|grade-1/urdu|12|8/27|0/24|0/12|0/84|36|2|
|grade-2/islamiyat|7|0/14|0/49|0/7|0/49|21|2|
|grade-2/mathematics|13|0/38|0/0|0/13|0/91|39|2|
|grade-2/pakistan-studies|8|0/16|0/56|0/8|0/56|24|2|
|grade-2/science|10|0/30|0/70|0/10|0/70|30|2|
|grade-2/urdu|10|20/20|70/70|10/10|70/70|30|2|
|grade-3/islamiyat|11|0/25|0/77|0/11|0/77|33|2|
|grade-3/mathematics|12|0/35|0/84|0/12|0/84|36|2|
|grade-3/pakistan-studies|8|0/17|0/56|0/8|0/56|24|2|
|grade-3/science|12|0/24|0/84|0/12|0/84|36|2|
|grade-3/urdu|10|29/29|70/70|10/10|70/70|30|2|
|grade-4/computer-science|4|0/12|0/28|0/4|0/28|12|2|
|grade-4/islamiyat|15|0/43|0/105|0/15|0/105|45|2|
|grade-4/mathematics|10|0/31|0/70|0/10|0/70|30|2|
|grade-4/pakistan-studies|11|0/36|0/77|0/11|0/77|33|2|
|grade-4/science|10|0/30|0/70|0/10|0/70|30|2|
|grade-4/urdu|13|39/39|91/91|13/13|91/91|39|2|
|grade-5/computer-science|5|0/10|0/35|0/5|0/35|15|2|
|grade-5/islamiyat|11|0/22|0/77|0/11|0/77|33|2|
|grade-5/mathematics|11|0/23|0/77|0/11|0/77|33|2|
|grade-5/pakistan-studies|9|0/18|0/63|0/9|0/63|27|2|
|grade-5/science|10|0/21|0/70|0/10|0/70|30|2|
|grade-5/urdu|7|14/14|49/49|7/7|49/49|21|2|
|grade-6/computer-science|5|0/10|0/35|0/5|0/35|15|2|
|grade-6/islamiyat|8|0/16|0/56|0/8|0/56|24|2|
|grade-6/mathematics|8|0/16|0/56|0/8|0/56|24|2|
|grade-6/pakistan-studies|11|0/22|0/77|0/11|0/77|33|2|
|grade-6/science|12|0/24|0/84|0/12|0/84|36|2|
|grade-6/urdu|6|12/12|42/42|6/6|42/42|18|2|

## Decisions and exclusions

The 954 private forms and 66 cumulative papers are metadata counts. Urdu question coverage is unknown. No private form, answer or marking scheme was inspected. Grade 1 H1 excludes all historical forms and papers. Six Islamiyat courses remain held for qualified review. The owner attestation supports private review of existing assets. It does not certify new translations, independent reviews or public admission. Preserve source hashes and provenance for each derivative. Grade 1 Urdu has eight mapped bodies and 19 separate private drafts under output/local/urdu-*-review.html. The drafts are excluded from counts.

Start with grade-1/science, science-01 through science-08. Its 23 lessons, 25 practice rounds, eight notes and 56 worksheets need Urdu. Use the safe lesson map and Grade 1 resource inventory. Keep H1 separate. Next close Grade 1 Urdu gaps and review the five higher Urdu courses for instructions. Continue Science, Mathematics, Pakistan Studies and Computer Science in grade order, then qualified Islamiyat review. Verify official learner prompts separately through authorized redacted metadata.

The source uses localized objects for labels, bodies and activity fields. curriculum/tools/build-grade-1-review.py selects RTL and Noto Nastaliq Urdu, Geeza Pro and Noto Sans Arabic fallbacks. Check embedded glyphs, line height, joined letters, page boundaries, Urdu punctuation and mixed-direction numerals. Isolate math expressions and ordered symbols in LTR spans inside RTL text. B 2fec19e mobile/src/vault.ts recognizes ur, but study.ts fixes bilingual course locale sets to en ps and Urdu subject to ur. EMA6 therefore needs explicit multilingual schema, resource binding and reader tests before migration. Preserve source languages and optional selection.
