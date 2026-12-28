import { useEffect, useState } from "react";
import { pageBlob, type Extra } from "./sidecar.ts";
export function UrduPages({ extra, unit }: { extra: Extra; unit: string }) {
  const files = extra.header.units.find((u) => u.id === unit)!.files;
  const [doc, pick] = useState(0),
    [page, turn] = useState(-1);
  const pic = files[doc].images[page];
  const [image, set] = useState<{ pic: typeof pic; url: string }>();
  useEffect(() => {
    if (!pic) return;
    let active = true,
      url = "";
    pageBlob(extra, pic)
      .then((blob) => {
        if (active) {
          url = URL.createObjectURL(blob);
          set({ pic, url });
        }
      })
      .catch(() => {
        if (active) set({ pic, url: "" });
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [extra, pic]);
  return (
    <section lang="ur" dir="rtl">
      <label>
        مطالعہ{" "}
        <select
          aria-label="Urdu document"
          value={doc}
          onChange={(e) => {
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
      <button aria-expanded={!!pic} onClick={() => turn(pic ? -1 : 0)}>
        {pic ? "بند کریں" : "صفحہ کھولیں"}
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
              <img
                src={image.url}
                alt={doc ? "مشق " + doc : "نوٹس " + (page + 1)}
                style={{ width: "100%" }}
              />
            ) : (
              <p role="alert" lang="en">
                Page unavailable. Close and retry.
              </p>
            ))}
        </>
      )}
    </section>
  );
}
