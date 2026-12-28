# Grade 4 Urdu private review checkpoint

Computing: 4 units, 12 lessons, 28 rounds, 32 PDFs, 56 pages. Mathematics: 10 units, 31 lessons, 70 rounds, 80 PDFs, 131 pages. The 280 distinct PDF hashes matched the private manifests. PDFKit checked page counts and Urdu extraction. Contact sheets were inspected for layout. The first mathematics example crosses zero from 4 to 1, −2 and −5. These checks do not certify linguistic accuracy.

Pakistan Studies: 11 units, 36 lessons, 77 rounds, 88 PDFs, 146 pages. Check safeguarding and civic terminology with an educator. Geography and historical material require subject review.

Science: 10 units, 30 lessons, 70 rounds, 80 PDFs, 130 pages. Check anatomy, health guidance, experiment supervision, electrical and light safety, and Earth terminology with a science educator.

Total: 35 units, 109 lessons, 245 rounds, 35 notes and 245 worksheets across 463 pages. Existing Urdu subject resources remain separate. Native educator, subject and rights review are pending, including activity wording, hints and explanations. No assessment, religious, audio or release changes.

Private inputs in output/local/urdu-g4-{subject}.txt use one blank-line-separated block per source unit in order. Each block has title and illustration caption, one heading and body row per lesson, then objectives, prompts, distinct choice labels in first-appearance order and seven worksheet tasks. Separate fields with vertical bars. The renderer checks source correspondence and writes a new directory per unit, refusing overwrite. Set EMA_CHROMIUM to the local executable and run node scripts/urdu-g4-batch.mjs MOBILE_PATH SUBJECT [UNIT_SLUG]. Run swift scripts/urdu-g4-check.swift on the resulting unit directories and inspect preview.png. The local drafts and outputs stay outside Git.
