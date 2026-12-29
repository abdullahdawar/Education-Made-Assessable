import { writtenPDF, renderWrittenFile } from "./writtenPDF.ts";
import type { Vault } from "./vault.ts";
import { useEffect, useState, useRef } from "react";
import { pageBlob, type Extra } from "./sidecar.ts";
export function UrduPages({
  vault,
  extra,
  unit,
}: {
  vault: Vault;
  extra: Extra;
  unit: string;
}) {
  const files = extra.header.units.find((u) => u.id === unit)!.files;
  const [doc, pick] = useState(0),
    [page, turn] = useState(-1);
  const [original, openOriginal] = useState(false);
  const pic = files[doc].images[page];
  const [image, set] = useState<{ pic: typeof pic; url: string }>();
  useEffect(() => {
    if (!pic) return;
    let active = true,
      url = "";
    const load = original
      ? renderWrittenFile(vault, { e: extra, unit, doc: files[doc] }, page + 1)
      : pageBlob(extra, pic);
    load
      .then((blob) => {
        if (active) {
          url = typeof blob === "string" ? blob : URL.createObjectURL(blob);
          set({ pic, url });
        }
      })
      .catch(() => {
        if (active) set({ pic, url: "" });
      });
    return () => {
      active = false;
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, [extra, pic, original, vault, unit, doc, page, files]);
  return (
    <section lang="ur" dir="rtl">
      <label>
        مطالعہ{" "}
        <select
          aria-label="Urdu document"
          value={doc}
          onChange={(e) => {
            set(undefined);
            openOriginal(false);
            pick(+e.target.value);
            turn(-1);
          }}
        >
          {files.map((f, i) => (
            <option key={f.id} value={i}>
              {i ? "مشق " + i : "نوٹس"}
            </option>
          ))}
        </select>
      </label>
      {writtenPDF && (
        <button
          lang="en"
          dir="ltr"
          aria-expanded={original && !!pic}
          onClick={() => {
            set(undefined);
            openOriginal(true);
            turn(original && pic ? -1 : 0);
          }}
        >
          {original && pic ? "Close original PDF" : "Open original PDF"}
        </button>
      )}
      <button
        aria-expanded={!original && !!pic}
        onClick={() => {
          set(undefined);
          openOriginal(false);
          turn(!original && pic ? -1 : 0);
        }}
      >
        {!original && pic ? "بند کریں" : "صفحہ کھولیں"}
      </button>
      {pic && (
        <>
          <div dir="ltr" role="status">
            {page + 1} / {files[doc].images.length}
          </div>
          {page > 0 && (
            <button onClick={() => turn(page - 1)}>پچھلا صفحہ</button>
          )}
          {page + 1 < files[doc].images.length && (
            <button onClick={() => turn(page + 1)}>اگلا صفحہ</button>
          )}
          {image?.pic === pic &&
            (image.url ? (
              <ZoomPage
                key={pic.sha}
                src={image.url}
                alt={
                  original
                    ? "Original PDF page " + (page + 1)
                    : doc
                      ? "مشق " + doc
                      : "نوٹس " + (page + 1)
                }
              />
            ) : (
              <p role="alert" lang="en">
                {original
                  ? "Original unavailable. Add the matching PDF under Manage courses & storage."
                  : "Page unavailable. Close and retry."}
              </p>
            ))}
        </>
      )}
    </section>
  );
}

export function ZoomPage({ src, alt }: { src: string; alt: string }) {
  const [scale, set] = useState(100);
  const viewport = useRef<HTMLDivElement>(null);
  function zoom(next: number) {
    const box = viewport.current;
    if (!box) return;
    const x = (box.scrollLeft + box.clientWidth / 2) / scale;
    const y = (box.scrollTop + box.clientHeight / 2) / scale;
    set(next);
    requestAnimationFrame(() => {
      box.scrollLeft = next === 100 ? 0 : x * next - box.clientWidth / 2;
      box.scrollTop = next === 100 ? 0 : y * next - box.clientHeight / 2;
    });
  }
  return (
    <>
      <div
        dir="ltr"
        role="group"
        lang="en"
        aria-label="Page zoom"
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 6,
        }}
      >
        <button
          type="button"
          aria-label="Zoom out"
          disabled={scale === 100}
          onClick={() => zoom(scale - 50)}
        >
          −
        </button>
        <output aria-live="polite">{scale}%</output>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={scale === 400}
          onClick={() => zoom(scale + 50)}
        >
          +
        </button>
        <button
          type="button"
          disabled={scale === 100}
          onClick={() => zoom(100)}
        >
          Fit width
        </button>
      </div>
      <div
        ref={viewport}
        role="region"
        tabIndex={0}
        dir="ltr"
        aria-label={alt}
        style={{
          width: "100%",
          maxHeight: "65vh",
          overflow: "auto",
          overscrollBehavior: "contain",
        }}
      >
        <img
          src={src}
          alt={alt}
          style={{
            display: "block",
            maxWidth: "none",
            width: scale + "%",
            height: "auto",
          }}
        />
      </div>
    </>
  );
}
