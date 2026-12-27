# EMA5 Grade 2 Science · private review only

A baseline a6c93cf1f399e58453411b0b66b4d8c46dd1a3dc. B 9b1cebd286e48c6262b30e0fee57fe498d0a291e and C 7a6988f74c6408c343ac505bdcfae80390e8ff1b. See ema4-handoff.md for the registry pin, independent signed ledger and custodian workflow. No actual signing, public admission, school credit or assessment material.

## Scope and tests

The 10-unit, 30-lesson bilingual draft uses exact course text, labels and source IDs. The private review.json indexes all original and derivative digests, voice settings, missing entries and source associations. The study assets bind the exact course JSON digest. Worksheet IDs are unit-wide, one original per language and number. Source SVGs match authored artwork; alt labels are authored. No official forms, programs or keys. Only local activity solutions are projected.

|Media|Count|Bytes|
|---|---:|---:|
|Mono MP3 frames, ID3 prefix removed|89|18,452,352|
|Notes, 20 originals|22|1,474,049|
|Illustrations|10|104,333|
|Homework, 140 originals|140|2,875,337|
|Total|261|22,906,071|

Course JSON 106,338 bytes. Total raw 23,012,409 bytes. Projected transport 23,215,903 bytes with a signature-length placeholder. Encoded manifest 167,912 characters. Largest asset 704,256 bytes. Within 384 media, 2 MiB per file, 4 MiB course, 393216 encoded manifest characters, 6 MiB header, 64 MiB raw and 66 MiB transport. No signed real envelope exists.

69 of 70 rounds passed. Animal Features / animal-feature-evidence / round-5 has five choices and four ordered picks. B rejects 625 combinations and C explicitly rejects this shape. Preserve the original and review digest. B and C need an agreed bounded exception and positive/negative tests, or educator-approved revised source with fresh review. No removed distractor or altered solution. The missing Pashto Animal Features / investigate recording stays held. Real EMA5 preparation and final signing require all 70 original rounds and all 90 voice slots. No generic replacement.

From A run with umask 077 and M pointing to pinned B mobile. First build the EMA4 Science review as documented. Use an empty destination for each run. Set EMA_CHROMIUM to the installed Chromium headless shell if Playwright's default is absent. The run used local revision 1243, offline with all requests blocked. Use Swift and Node 24.

    python3 scripts/ema5-review.py "$M"
    node scripts/ema4.mjs "$M" inspect output/local/ema5-g2-science

The tool renders the approved-format SVG subset into opaque 768 × 432 RGB and uses B's passive grayscale PDF renderer. Review all originals and pixels for legibility, hidden material and rights. A raw /JS byte sequence in a compressed lecture stream is not evidence of an executable action. No original PDF or SVG is shipped. The study fixture uses B's synthetic data only. In a fresh private D run:

    node scripts/ema4.mjs "$M" synthetic5 "$D"
    node scripts/ema4-check.mjs "$M" "$D"

B imported using fake IndexedDB. C's verify accepted the same bytes in a disposable Go test. Both rejected modified media. Missing, duplicate, wrong-original, invalid gzip, wrong picture association, oversized selection and bad signature tests passed. EMA4 regression passed both validators. These are structural tests, not physical playback or independent approval.

## Voice provenance and permissions

Local unified narration and audit manifests match the actual stored recordings. Compare English source 6d8d8ba357… binds Adam 2c378b6694… and Bella 02327b2880… at 0.8 speed. Profiles map am_adam and af_bella to Kokoro-82M v1.0 FP32. Model fingerprint 1be3dd826c72d22d97376b8539c90ea1890bee11eaac67bc51b59f6ee5f4b11b. Installed model.onnx SHA-256 7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5 and voices.bin bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d. The [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M) lists Apache-2.0. Preserve notices and confirm independent voice, source and output rights.

Compare Pashto source 63a81bd55d… binds 822e3657d1… to omnivoice-pbu-review. The runtime checkout matches a650381a67905fd6ad08b323ed026b042a07b623. Manifest revision 017094167b5c9ed565a5076ac9b3b93c5ecf5c73, Q8_0, pbu, seed 721, 32 steps. Local base and tokenizer hashes match narration/omnivoice_trial.py exactly. The adapter uses automatic voice generation without reference audio, embedding or named speaker. No speaker permission is inferred. The [upstream model](https://huggingface.co/k2-fsa/OmniVoice) and [GGUF weights](https://huggingface.co/Serveurperso/OmniVoice-GGUF) carry noncommercial terms. Code licensing alone does not resolve output use. See omnivoice-grade-1-6-review.md for component distinctions.

Private device testing requires explicit owner scope, named devices and users, secure storage and deletion terms, and positive evidence for source, model, voices, derivatives, playback and device copying in the actual intended context. Public or commercial use requires documented applicable permissions for the exact model conversion and outputs, attribution and notices, independent educator and native-language review, expiry and territory, exact signed evidence and independently approved final transport. No such clearance was established. Keep religious and historical assessment holds intact.

## Superseding checkpoint · B bec2e224e74d61aa7f110f018c0530fa6c4590dc

The scoped B exception now accepts all 70 original rounds. Checked every tile order and solution against the source. The 261 original and derivative digest pairs match the previous run. The new course hash is 2bc34e2bba7d7174cc4e112bc4235e288386fe7f840fc6c77eb08765a8ba0cd4. Raw bytes 23,013,200. Projected transport 23,216,958. B inspection and synthetic import/tamper tests passed. C 7a6988f still needs the exact slot exception.

The Grade 2 queue records normalization-review for Animal Features / investigate / ps, source e1b5d848b705d69c93d1d1a9fda8776f30dfc1441a1295de90303afaaebac9fa. No matching recording in the local Grade 2 playback assets, unified manifest or Lab records. Leave the slot unavailable. The real signing gate still requires the 90th recording and independent approval.

Owner attestation for private testing is retained locally with its exact wording, source and timestamp. Use EMA_FOUNDER_AUDIT=1 with inspect and the private owner-attestation.json to create a fresh disposable evidence pin and detached signature over founder-audit.json. This authenticates the evidence snapshot only. It is neither a package signature nor proof of reviewer identity. Do not use its pin for public admission.

B needs a separate founder-only build policy before any real Files import. Use a distinct private scope and ephemeral signer, independently pinned course and manifest digests, one named device, offline-only storage and an explicit single missing-audio allowance. Keep the same byte, signature, identity, resource, expiry and credit checks. Reject the QA scope in production and C. Require a fresh authorized device test key for that build. No real envelope, distribution or phone transfer here.
