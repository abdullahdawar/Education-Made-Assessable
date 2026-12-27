# Ordinary EMA6 practice reader

Compatible service snapshot `31675ba6bed14148377c1b0ecb9199857a24e8d9` on feature/v3-backend-services. The integration branch does not merge or deploy the service. The default app has no approved catalog.

## Build inputs

Supply all three Vite values together from an independently reviewed release record. Never derive them by trusting a live catalog.

- `VITE_EMA_PUBLIC6_ORIGIN` is a single canonical HTTPS origin without a trailing slash.
- `VITE_EMA_PUBLIC6_PIN` is the dedicated Ed25519 public key in canonical unpadded base64url. Keep the signer offline and separate from school, founder and earlier practice keys.
- `VITE_EMA_PUBLIC6_OFFERS` is a JSON array of one to 32 unique rows. Each has exactly `course`, `revision`, `sha256` (whole transport), `manifestSha256`, `bytes`, and `expires` (Unix seconds). Use lowercase hex SHA-256 values. Keep the service review record outside the app.

Do not mix legacy practice settings or private builds with EMA6. Only reviewed canonical IDs can be pinned. All Islamiyat courses and g1-mathematics stay excluded. Every catalog row must match a pin. New downloads require more than 180 days remaining and all file rights must cover the offer. Only matching installed revisions and manifests appear in the dashboard. A changed build may hide previously saved courses even though their encrypted data remains. Removal blocks replay through that revision within the profile.

Use New practice profile, check for courses, download, then select grade and subject. The downloader retains one encrypted partial transfer per profile. Cancel and select the same offer to resume. Activation checks the staged transport digest, signed manifest, body and media before replacing a course. EMA6 requires public-practice-media-v6 and public-practice-v6, 1–13 units, 1–7 illustrated rounds per unit, English or English plus Pashto labels and matching art and worksheet bindings. The special ordering exception remains specific to Grade 2 Science. No file import, device speech substitution, official credit, forms or programs on this path. Legacy EMA5 ordinary study remains Grade 2 Science only.

## Reproduction and limits

From mobile with locked dependencies, installed Chrome, Go, OpenSSL and the pinned Git object available, run

```sh
npm test
node_modules/.bin/oxlint src tests tools/test-public6.mjs
npm run build
sh tools/test-public6.sh
```

58/58 tests passed including the original 54. Lint and type/build passed. The harness checks registry equality, compiles the archived service and runs its 27 negative cases. Six synthetic one-unit Science packages were saved through the learner UI. Cancellation and resume fetched the first range once. Chrome reopened the persistent profile offline and displayed all six grades, lesson text and practice cards. Grade 1 also passed a tile activity and opened a one-page worksheet preview. There were 15 HTTPS requests and none on reopen.

Playwright supplies local web assets at the emulated Capacitor origin. Its Node HTTPS adapter verifies the loopback service with a temporary test CA scoped to those requests. This does not test native TLS, WebView storage, browser CORS enforcement or service-worker caching. No recordings in this six-course run. No real course, production key, publication or device approval.

Separately, a clean Chrome profile against the unconfigured Vite preview showed the unavailable message and no download or file input. In isolated copies with tracked Android project files, `node_modules/.bin/cap sync android` then `node tools/check-android-payload.mjs` passed for default and synthetic EMA6 builds (nine assets each, 390995 and 392443 bytes respectively). No founder USB, maintenance or QA markers detected by that check. Keep synthetic builds out of distribution. Next verify the signed download on a licensed Android test environment with direct trusted HTTPS, low storage, cold restart and named audio before release review.
