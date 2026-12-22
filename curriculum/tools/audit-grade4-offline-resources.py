"""Verify offline practice resources and emit a content inventory without assessments."""
import argparse
import hashlib
import json
from pathlib import Path


def sha(data):
    return hashlib.sha256(data).hexdigest()


def resource(root, row):
    kinds = {"notes": "application/pdf", "homework": "application/pdf", "illustration": "image/svg+xml"}
    relative = Path(row["path"])
    if row["kind"] not in kinds or relative.is_absolute() or relative.parts[:1] != ("resources",):
        raise ValueError("Unsupported core offline resource")
    path = (root / relative).resolve()
    if not path.is_relative_to(root / "resources"):
        raise ValueError("Resource escapes the bundle directory")
    data = path.read_bytes()
    mime = kinds[row["kind"]]
    if mime == "application/pdf" and not data.startswith(b"%PDF-"):
        raise ValueError(f"Invalid PDF header for {row['id']}")
    if mime == "image/svg+xml":
        import xml.etree.ElementTree as xml
        svg = xml.fromstring(data)
        if svg.tag != "{http://www.w3.org/2000/svg}svg":
            raise ValueError(f"Invalid SVG root for {row['id']}")
        for node in svg.iter():
            if node.tag.rsplit("}", 1)[-1] in {"script", "foreignObject", "style", "a"}:
                raise ValueError("SVG includes an interactive or embedded element")
            for name, value in node.attrib.items():
                if name.lower().startswith("on") or name.rsplit("}", 1)[-1] in {"src", "href"}:
                    raise ValueError("SVG includes an executable or external reference")
                if "url(" in value.lower() and not all(
                    item.strip(" '\042").startswith("#") for item in value.lower().split("url(")[1:]
                ):
                    raise ValueError("SVG includes a nonlocal URL")
    return dict(id=row["id"], kind=row["kind"], path=relative.as_posix(), mimeType=mime,
                language=row.get("language"), sha256=sha(data), bytes=len(data))


def inventory(root, grade=4):
    units = json.loads((root / "import.json").read_text(encoding="utf-8"))["units"]
    if not units:
        raise ValueError("Review bundle is empty")
    entries = []
    for unit in units:
        if unit["grade"] != grade:
            raise ValueError("Unit grade does not match the review bundle")
        resources = [resource(root, row) for row in unit["resources"]]
        lessons = [dict(id=row["id"], sources={lang: sha(body.encode()) for lang, body in row["body"].items()})
                   for row in unit["lessons"]]
        activities = [dict(id=row["id"], type=row["type"], rounds=[r["id"] for r in row.get("rounds", [])])
                      for row in unit["activities"]]
        # Hash an explicit projection. The staging import contains protected forms.
        public = {name: unit[name] for name in ("grade", "subject", "slug", "position", "state",
                                                 "label", "description", "objectives", "lessons", "activities")}
        public["resources"] = resources
        version = sha(json.dumps(public, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode())
        entries.append(dict(course=unit["subject"], unit=unit["slug"], contentVersion=version, lessons=lessons,
                            activities=activities, resources=resources))
    return dict(schemaVersion=1, grade=grade, units=entries)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--grade", type=int, choices=range(1, 7), default=4)
    args = parser.parse_args()
    result = inventory(args.bundle.resolve(), args.grade)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(result['units'])} offline practice inventories verified")


if __name__ == "__main__":
    main()
