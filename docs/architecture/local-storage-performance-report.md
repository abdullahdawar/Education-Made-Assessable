# Local storage performance · 21 December 2026

Node 24.21.0, fake-indexeddb and WebCrypto on the development Mac. Each run starts with 3,600 pending UUIDs, times 20 individual encrypted appends and reopens for 3,620 rows of history. Timings include transaction completion. Values are the tenth and nineteenth ordered samples. Heap is a post-reopen sample and RSS is a process high-water mark. Neither measures phone memory. Do not use these small samples as release limits.

| Fixture | Median ms | p95 ms | Serialized bytes | Heap bytes |
| --- | ---: | ---: | ---: | ---: |
| Five synthetic 1 MiB strings, split storage before encoding change | 81.29 | 104.69 | 7,855,699 | 158,093,528 |
| Same workload with direct ASCII encoding | 61.62 | 87.30 | 7,855,699 | 148,796,904 |
| Mathematics practice, four reading projections, real form selection and local grading | 76.06 | 113.30 | 9,704,462 | 129,964,760 |

The third run used 4,698,164 bytes of local reference files including PDFs, SVG and JSON plus Grade 1 English, Grade 2 Urdu, Grade 3 Mathematics and Grade 4 Computing reader data. It recorded 467,148 KiB peak RSS including setup and recovery. It inserts local data directly for timing. The browser integration separately tests signatures and authorization. Earlier 17 December measurements recorded a 499 ms median on the single-envelope fixture and 139 ms after splitting. Host load varies between runs.

Browser edits still clone the loaded state and encrypt mutable history. An unchanged library keeps its encrypted row. Profile and changed library writes share one IndexedDB transaction and sequence check. The encoding change avoids large intermediate string copies and is byte-compatible with unpadded base64url. The native adapter still uses a single encrypted snapshot. Check native heap, eviction, quota headroom and power interruption on representative devices before adopting further storage changes.

Reproduce from the project root with the private reference directory prepared in the [checkpoint](engineering-continuation-checkpoint.md).

```sh
cd mobile
node --experimental-strip-types tools/profile-bench.mjs
EMA_BENCH_REFERENCE="$ref" node --experimental-strip-types tools/profile-bench.mjs
```
