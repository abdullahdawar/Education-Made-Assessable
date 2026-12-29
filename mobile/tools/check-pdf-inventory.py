"""Audit local source bytes against the private render ledgers. Never authorizes a file."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import sys

session, inventory = map(Path, sys.argv[1:])
ledger = (inventory / "pages").read_bytes()
assert sha256(ledger).hexdigest() == "2fe3d3f59850dec1b0953e5911a116c21be3581fa756d38a8539772187889a2c"
pages = defaultdict(list)
for line in ledger.decode().splitlines(keepends=True):
    digest, page, size, pixel_hash = line.split()
    assert int(page) == len(pages[digest]) + 1
    pages[digest].append(line)

existing = [r for r in json.loads((session / "rows").read_bytes()) if r["kind"] == "existing"]
drafts = json.loads((session / "subset").read_bytes())
assert len(existing) == 368 and len(drafts) == 1264
assert len({r["sha"] for r in existing + drafts}) == 1632
subset = "".join(line for r in drafts for line in pages[r["sha"]]).encode()
assert sha256(subset).hexdigest() == "b9782b3ee37c1f4d6d317cd6b05fd465728e2de8ce391f8b17646e1c0e99ab01"
for rows, pin in [
    (existing, "4c7cea8b8f749765ceac7c739968bf3d56bf36d9e6af9c1de4096592f2de80db"),
    (drafts, "458244df6ea7c3039e180bf9f2fc0a60e955795135bc3c77e94de6e21d945026"),
]:
    bindings = []
    counts = Counter()
    for row in rows:
        data = Path(row["path"]).read_bytes()
        digest = sha256(data).hexdigest()
        count = len(pages[digest])
        assert data.startswith(b"%PDF-") and digest == row["sha"]
        assert len(data) == row["bytes"] and count and row["pages"] in (0, count)
        counts[count] += 1
        bindings.append(f"{digest} {count}")
    assert sha256("\n".join(sorted(bindings)).encode()).hexdigest() == pin
    print(pin, len(rows), sorted(counts.items()), sum(r["bytes"] for r in rows),
          max(r["bytes"] for r in rows), sum(r["bytes"] > 98304 for r in rows))
