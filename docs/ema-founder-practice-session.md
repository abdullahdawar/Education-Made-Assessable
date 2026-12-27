# Founder batch · practice revision

B f9f253351092300c5358770ceaa24351c9ebded0, A 64fa1911eacec69472976a4bbc85f35220d1a236. This supersedes the practice and private expiry rules of ema-founder-batch-templates.md. The public term and all release holds remain unchanged.

From pinned B mobile with Node 24, A the absolute source checkout and D its output/local/ema-batch, run in a private offline workspace:

    umask 077
    node "$A/scripts/ema-batch-materialize.mjs" template "$D" "$T"

Use a fresh T. The raw practice-review.json pin is 0cd18e20bca390da2142712b53bc944c636dfa33432779e6d0eea9436b47a7eb. Two fresh runs produced identical 33 course bodies, manifests, index and evidence. Template SHA-256 f9904e9b8aaca5d2e4b5511947989324fb5a883dd99ac4db472d5233c6a51b62 is for reproducibility only. Invalid pins and negative time sentinels prevent admission. Never sign templates.

The batch contains 1,862 rounds across 276 units and 30 courses. It includes 70 Grade 2 Science, 388 explained plain, 28 picture-backed and 1,376 plain rows with neutral feedback. The 122 unresolved rows and 16 specialized activities remain excluded. The 86 missing voice slots and 19 missing Urdu bodies are explicit. Verified 6,230 originals and derivatives, 536,290,250 media bytes, 538,764,179 raw bytes and 543,696,919 projected frame bytes. No media duplication in templates.

## One authorized session

Use a fresh, private, non-synced directory H with mode 0700. Use the actual isolated bootstrap commitment, never a fabricated or copied commitment. For simulator testing require genuine authorization for that private simulator and scope. Keep the simulator and physical app identities, keys, storage and evidence separate. Destroy the simulator instance and its test data after testing. Never repurpose its packages or credentials. For the physical route use only the designated phone, after its real bootstrap. No production or school configuration.

Supply a protected authorization JSON file AUTH with target simulator or physical, physical false or true respectively, scope founder-batch-v1, exact sorted courses, device, until, rightsExpiry, authorizedUntil, authorizedRightsExpiry, record, evidencePath and evidenceDigest. Verify actual permission for all 33 courses and the target, including the deadline and media rights. The evidenceDigest is SHA-256 of the exact retained authority evidence. Set EMA_AUTHORIZED_EVIDENCE_SHA256 independently and set only EMA_SIMULATOR_COMMITMENT or EMA_PHYSICAL_COMMITMENT from the corresponding device. Use integer Unix seconds. Private rightsExpiry must equal until, within both verified limits and at most one hour for simulator or seven days for physical. If evidence does not establish a permitted term, stop. Do not infer a date from owner approval.

From pinned B mobile in an interactive offline terminal, run exactly one route:

    node "$A/scripts/ema-founder-session.mjs" simulator "$D" "$H" "$AUTH"
    node "$A/scripts/ema-founder-session.mjs" physical "$D" "$H" "$AUTH"

This generates one transient Ed25519 key in memory and stops for a separate action after verifying all inputs. The private proposal includes only the public pin. The operator must verify target and scope. In a second terminal, B independently checks its own verified input snapshot DB against the exact proposed index, course and manifest bytes. F is the session directory printed by the first command, the parent of independent-B.

    node "$A/scripts/ema-batch-compare.mjs" "$DB" "$F"

Only after independent verification and explicit authorization to sign this exact session, enter SIGN followed by the target and the independently verified digest, separated by spaces. Abort if any mismatch, expiry or doubt. The workflow rechecks every asset, signs the exact index and manifests, verifies signatures and creates individual EMA5 frames in controlled-files. It writes index.signature as base64url. Use B's isolated founder-batch configuration with the exact private session fields, unsigned index bytes and signature. No private key on disk or client. Stop on any error and discard the incomplete session. Offline expiry does not erase plaintext. Delete transfer copies including Recently Deleted after import, retire the isolated app and clear the test data. No transfer to C, public distribution or release approval.

The template run and rejection of noninteractive signing and invalid template finalization were tested. The live paths await an authentic bootstrap and verified session authorization. No actual signing or transfer took place.
