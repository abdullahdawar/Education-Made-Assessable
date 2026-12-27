import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Book } from "./reader.ts";
import type { Locale } from "./vault.ts";
import { readAsset, type Media } from "./practiceMedia.ts";
import { pixels } from "./preview.ts";

export function StudyPicture({
  book,
  unit,
  media,
  lang,
  children,
}: {
  book: Book;
  unit: Book["units"][number];
  media?: Media;
  lang: Locale;
  children: ReactNode;
}) {
  const [status, set] = useState<"checking" | "failed" | "ready">("checking");
  const [attempt, retry] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const asset = media?.assets.find(
    (a) => a.binding === "activity" && a.unit === unit.id,
  );
  const alt = unit.study?.illustration.alt[lang];
  useEffect(() => {
    let active = true;
    if (!media?.studySource || !asset || !alt) {
      set("failed");
      return;
    }
    readAsset(book, media, asset)
      .then((blob) => pixels(blob, true))
      .then((b) => {
        if (!active) return;
        const ctx = canvas.current!.getContext("2d")!;
        const image = ctx.createImageData(768, 432);
        for (let i = 0, j = 0; i < b.length; i += 3, j += 4) {
          image.data[j] = b[i];
          image.data[j + 1] = b[i + 1];
          image.data[j + 2] = b[i + 2];
          image.data[j + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
        set("ready");
      })
      .catch(() => {
        if (active) set("failed");
      });
    return () => {
      active = false;
    };
  }, [media, book, asset, attempt, alt]);
  return (
    <section>
      <canvas
        role="img"
        lang={lang}
        aria-label={alt}
        hidden={status !== "ready"}
        ref={canvas}
        width={768}
        height={432}
        style={{ width: "100%", height: "auto" }}
      />
      {status === "ready" ? (
        children
      ) : status === "checking" ? (
        <p role="status">Checking the activity picture…</p>
      ) : (
        <div lang="en" dir="ltr">
          <p role="alert">
            Picture unavailable. Re-add the approved course if retry fails.
          </p>
          <button
            onClick={() => {
              set("checking");
              retry((n) => n + 1);
            }}
          >
            Retry picture
          </button>
        </div>
      )}
    </section>
  );
}
