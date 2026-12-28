# Grade 3 · private Urdu review

|Course|Units|Lessons|Rounds|Notes|Worksheets|Pages|
|---|---:|---:|---:|---:|---:|---:|
|Science|12|24|84|12|84|144|
|Pakistan Studies|8|17|56|8|56|97|
|Mathematics|12|35|84|12|84|155|

The 256 new PDFs are distinct. Grade 3 Urdu already has 29 mapped lesson bodies and 80 distinct notes and homework PDFs. These were retained. The three-grade private review inventory totals 912 PDFs including existing Grade 2 and 3 Urdu resources.

Use Node 24 from A, B mobile Playwright, the local Chromium executable in EMA_CHROMIUM and the private output/local/urdu-g3-SUBJECT.txt inputs. Use fresh unit destinations. Run in order:

    node scripts/urdu-g3-batch.mjs /absolute/path/to/mobile science
    node scripts/urdu-g3-batch.mjs /absolute/path/to/mobile pakistan-studies
    node scripts/urdu-g3-batch.mjs /absolute/path/to/mobile mathematics
    swift scripts/urdu-g3-check.swift output/local/urdu-g3-*

Each unit contains a written projection, SHA-256 manifest, notes, seven worksheets and preview. Verified authored lesson bodies and activity structures against the unified import, original SVG geometry, resource digests, option order and worksheet mapping. Chromium checked layout bounds and embedded Noto Nastaliq Urdu. PDFKit verified all 396 pages, Urdu text extraction, page counts and hashes. Reviewed contact sheets for layout. The final Mathematics pass added clock faces, fraction strips, tables and grids. Spot checks included regrouping, division, currency in paisa, area and perimeter.

Practice includes prompts and options. Hints and any authored explanations still need Urdu localization. Native educator review is pending for age suitability, wording, letter shaping and print readability. Check geographic orientation, chronology, species terminology and safety instructions with subject reviewers. No classroom import, public admission, audio or official assessment changes. H1 and Islamiyat remain held.
