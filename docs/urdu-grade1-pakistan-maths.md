# Grade 1 private Urdu review · Pakistan Studies and Mathematics

Pakistan Studies covers 8 units, 16 lessons, 24 rounds, 8 notes and 56 worksheets. Mathematics covers 13 units, 35 lessons, 70 ordered practice rounds, 13 notes and 91 worksheets. Three specialized activities remain separate. There are 168 distinct PDFs with 210 pages. The four completed Grade 1 subject reviews now total 328 PDFs. English and Islamiyat are outside this batch.

Use private storage, Node 24, B mobile Playwright and local EMA_CHROMIUM. With empty destinations and the private output/local/urdu-pakistan-studies-data.txt, urdu-maths-data.txt and urdu-maths-hints.txt files run:

    node scripts/urdu-pakistan-batch.mjs /absolute/path/to/mobile
    node scripts/urdu-maths-batch.mjs /absolute/path/to/mobile
    swift scripts/urdu-science-check.swift output/local/urdu-g1-pakistan-* output/local/urdu-g1-maths-*

Each unit checkpoints written.json, manifest.json, notes.pdf, seven worksheets and preview.png. The renderer checks Grade 1 safe resource hashes, mapped English lesson hashes, ordered options, page bounds and embedded Noto Nastaliq Urdu. Mathematics uses isolated LTR numeric expressions in RTL text. The source worksheets use the first seven practice tasks, with counting sourced from the worksheet section. No official keys are included.

PDFKit verified page counts, Arabic-script extraction and SHA-256. All page previews were checked for layout, artwork and writing space. The shapes practice page was tightened after overflow and the flag colouring worksheet was rebuilt from original artwork geometry. All 70 Mathematics practice responses matched independent checks against the original option identities. Native educator review remains required for mathematical language, number patterns, diagram interpretation, geographic and religious wording and print-size legibility. Maintain H1 and independent rights holds. No classroom import, public release or audio.
