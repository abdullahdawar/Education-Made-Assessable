# Grade 2 private Urdu resource review

|Course|Units|Lessons|Written rounds|Notes|Worksheets|Pages|
|---|---:|---:|---:|---:|---:|---:|
|Science|10|30|70|10|70|120|
|Pakistan Studies|8|16|56|8|56|88|
|Mathematics|13|38|0|13|91|142|

All 248 new PDFs are distinct. Existing Grade 2 Urdu subject resources were checked separately (10 notes and 70 worksheets, 80 unique files) and preserved. The four non-held Grade 2 courses now have 328 private review PDFs. No Urdu audio, official forms, private keys or classroom imports.

Use Node 24, B mobile Playwright, a local Chromium executable in EMA_CHROMIUM and the private output/local/urdu-g2-SUBJECT.txt translation inputs. From A, use fresh output directories and run:

    node scripts/urdu-g2-batch.mjs /absolute/path/to/mobile science
    node scripts/urdu-g2-batch.mjs /absolute/path/to/mobile pakistan-studies
    node scripts/urdu-g2-batch.mjs /absolute/path/to/mobile mathematics
    swift scripts/urdu-g2-check.swift output/local/urdu-g2-science-* output/local/urdu-g2-pakistan-studies-* output/local/urdu-g2-mathematics-*

An optional final unit slug limits rendering. Each unit has written.json, manifest.json, notes.pdf, seven worksheets and preview.png. Checked lesson IDs and original bodies against the saved classroom, original artwork against authored SVG, source hashes, worksheet order and choice IDs. PDFKit checked all 350 pages for text, counts and file digests. Chromium checks section bounds and embedded Noto Nastaliq Urdu. Reviewed thumbnails for visible layout and diagrams. Added clock faces, place-value tables and scale marks. Arithmetic spot checks include 34, 53 and 82 for grouped tens, 43 for the difference, 56 for the sum and nine for three quarters of twelve.

Practice projections include prompts and ordered options. Hints and explanations still require written localization before interactive admission. Mathematics has zero text rounds in this source and specialized games remain separate. Native educator review must check print-size legibility, terminology, joining and mathematical direction. The disputed Kashmir map retains the source qualification and requires geography review. Festival wording and the paraphrased religious example require specialist review. Preserve Islamiyat and H1 holds. Independent rights and admission decisions remain pending.
