# Grade 4 offline compatibility handoff

Grade 4 authoring uses the existing V2 classroom schema. The private review bundle is an input to the Go content importer. It includes protected assessment definitions. Keep it on the review host. The offline resource audit surfaces a narrower inventory for the V3 engineering workstream.

| Item | Current representation | Integration requirement |
| --- | --- | --- |
| Course | Grade number plus subject slug | Store the pair as the durable course key. MySQL and HTTP numeric course IDs belong to their server instance. |
| Unit | Grade, subject and published unit slug | Preserve the slug across editorial revisions. Position can change independently, subject to official progression rules. |
| Lesson | Stable lesson ID inside a unit, with localized label and body | Preserve the lesson key and language independently. The SHA-256 is computed from the exact UTF-8 body. A correction to punctuation or paragraph breaks can change the narration source hash. |
| Practice | Configuration-driven activity ID and round ID | Package the runnable practice configuration and activity runtime. Practice feedback and answers may be local. The current browser implementation supports bounded visual programming for Computing. It runs fixed movement commands with explicit step counts. |
| Printable resources | Local PDF files for notes and worksheets and local SVG illustrations | Use each resource ID within its unit. Verify MIME, length and SHA-256 before activation. Render Arabic-script content right to left with the correct language. |
| Content revisions | SHA-256 of the explicit public-content projection in the inventory | Treat the digest as an opaque content version for this schema. The digest covers lessons, activities, objectives and resource metadata. Recompute it after a content change and keep it distinct from an assessment version. |
| Official assessments | Server-side unit or cumulative slot with a versioned private definition | Unit slots are 1–3. Cumulative slots are 4–5 under the first unit's storage identity. The V2 importer fingerprints the private definition and advances its version when that definition changes. V3 coordination must use a server-provided opaque revision if an official assessment version is needed. |
| Narration | MP3 with lesson source, audio and model/configuration hashes in private manifests | Apply the relevant approval and distribution policy first. Grade 4 has private review audio. The inventory does not grant distribution rights or include audio. |
| Optional external media | Links are separate from core notes, worksheets and activities | An optional video needs equivalent lesson text or a worked example that works without the video. Grade 4 current units use authored lesson bodies and local resources. |

Run the offline audit against the private review output after materializing PDFs and illustrations:

```sh
python3 curriculum/tools/audit-grade4-offline-resources.py \
  output/local/grade4-accelerated-qa \
  --output output/local/grade4-accelerated-qa/offline-inventory.json
```

The JSON output includes schema version 1, unit keys, resource hashes and MIME types, lesson source hashes and practice identifiers. It carries neither official question prompts nor marking definitions, correct answers, rubrics or a digest computed from the private assessment definition. It is a review artifact. An installable V3 package still requires the engineering team's package contract, locally bundled activity runtime, reviewed media list and activation/rollback checks.

The V2 two-distinct-tests rule remains server enforced. Offline practice events may support practice progression, independently of official academic submissions and unlocking. Validate package integrity and an end-to-end offline install against V3 in its engineering checkout after the shared contracts are agreed. No mobile, authentication, SQLite or synchronization changes are included here.

## Stream B acceptance inventory

The [Grade 4 Stream B inventory](grade-4-stream-b-inventory.json) is the committed handoff for Mathematics, English and Science. It includes stable course, unit and lesson keys, mapped objectives, languages present in each unit, lesson and asset hashes, and locally playable practice configurations. Assessment entries carry only their slots, version numbers and states from the disposable review database. The assessment version numbers describe that database and may differ in another environment.

Narration entries include source and audio hashes, duration, language, narrator and registration status. They omit storage paths, reviewer identities and audio bytes. Every included track matched a current lesson source at export. Distribution, native listening and educator approval remain pending. Use the current inventory as a versioned reference and regenerate it when technical acceptance or source versions change.

## 21 December Stream B checkpoint

The offline audit verified 50 unit inventories, including the Urdu sentence workshop. The refreshed committed Stream B export remains scoped to the 29 units in the three accepted courses. It uses the latest published assessment version per slot and source-matched narration metadata from the disposable database snapshot. Keep the new Urdu unit and the recovered Computing and Islamiyat papers in V2 review pending course acceptance. V3 package installation and device acceptance remain open.

## Urdu reading lab

The offline resource audit now includes 51 units. The latest Urdu unit adds eight local PDFs and an original SVG. The accepted Stream B inventory remains scoped to the same three courses. The online PBS viewing exercise may be linked as an optional educator resource. Its map imagery and classified layers are outside the offline package.

## 22 December integration refresh

The offline audit now covers 53 imported units. The accepted-course export remains limited to Mathematics, English and Science and refreshes source-matched narration receipts. The writing studio adds eight Urdu PDFs, and First Revelation adds sixteen English and Pashto PDFs in the disposable classroom. Its three scripts remain held for Urdu voice review. The [census activity](grade-4-pakistan-census-practice.md) uses public aggregate numbers without shipping boundary data.

The 60-unit offline resource check covers the new Urdu, Computing, Pakistan Studies and Islamiyat resources. The schematic is an original fictional grid and does not package official map tiles or boundaries. Stream B's accepted-course export remains scoped to Mathematics, English and Science. The other review assets remain in the local classroom until their product scope is closed.

The final 62-unit offline audit includes the two Urdu Life Skills units. The accepted-course export adds Urdu and internal EMA Computing alongside Mathematics, English and Science. Each course carries its curriculum-alignment status. These five courses are the private engineering integration set. Public distribution requires separate clearance. Urdu provides authored and practice metadata without generated course audio. Computing exposes six EMA objective labels and the two independently verified Cambridge references. All narration entries stay subject to their distribution flags.

The current 69-unit resource audit includes the new population chart and six Islamiyat units. The accepted export includes Pakistan Studies as the sixth course. Its original diagrams are eligible for private engineering integration under the inventory policy. Third-party map tiles, official paper definitions and held audio remain out of the package.

## Final internal export

The [Stream B inventory](grade-4-stream-b-inventory.json) includes all seven internally accepted courses and every one of the 72 units, with 976 PDFs and 72 SVGs verified in the local bundle. It carries stable IDs, declared languages, objective references, source and resource hashes, activities, published assessment version metadata and source-matched registered track metadata. Assessment prompts, scoring definitions, audio files and source curriculum PDFs stay outside the committed handoff. Arabic text remains a lesson source with qualified recitation review. Distribution approval remains pending.
