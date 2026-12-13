"""Check the staged student-only PDFs without exposing assessment data."""
import argparse
import json
from pathlib import Path

from pypdf import PdfReader

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("review",type=Path)
args=parser.parse_args()
units=json.loads((args.review/"import.json").read_text())["units"]
errors=[]
files=0
pages=0
for unit in units:
    for item in unit.get("resources") or []:
        if item["kind"] not in ("notes","homework"): continue
        path=args.review/item["path"]
        try:
            pdf=PdfReader(path)
            files+=1
            pages+=len(pdf.pages)
            if not pdf.pages: errors.append(f"{path}: empty document")
            if item["kind"]=="homework" and len(pdf.pages)!=1:
                errors.append(f"{path}: homework spans {len(pdf.pages)} pages")
            for i,p in enumerate(pdf.pages,1):
                if not p.extract_text().strip(): errors.append(f"{path}: page {i} has no text")
                if float(p.mediabox.width)<400 or float(p.mediabox.height)<580:
                    errors.append(f"{path}: invalid print page size")
        except Exception as exc:
            errors.append(f"{path}: {exc}")
print(f"Checked {files} PDFs and {pages} pages; {len(errors)} issues")
for error in errors: print(error)
raise SystemExit(bool(errors))
