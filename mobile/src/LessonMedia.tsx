import { useState, useEffect } from "react";
import { readAsset, type Media, type Asset } from "./practiceMedia.ts";
import type { Book } from "./reader.ts";
import type { Locale } from "./vault.ts";

export function LessonMedia({
  book,
  media,
  unit,
  page,
  locale,
}: {
  book: Book;
  media: Media;
  unit: string;
  page: string;
  locale: Locale;
}) {
  return (
    <div lang="en" dir="ltr">
      {media.assets
        .filter(
          (a) => a.unit === unit && a.page === page && a.locale === locale,
        )
        .map((a) => (
          <Resource key={a.path} book={book} media={media} asset={a} />
        ))}
    </div>
  );
}
function Resource({
  book,
  media,
  asset,
}: {
  book: Book;
  media: Media;
  asset: Asset;
}) {
  const [open, setOpen] = useState(false),
    [url, setUrl] = useState(""),
    [error, fail] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true,
      src = "";
    readAsset(book, media, asset)
      .then((blob) => {
        if (active) {
          src = URL.createObjectURL(blob);
          setUrl(src);
        }
      })
      .catch(() => {
        if (active) {
          fail(true);
          setOpen(false);
        }
      });
    return () => {
      active = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [book, media, asset, open]);
  const audio = asset.mime === "audio/wav";
  const reset = (bad: boolean) => {
    fail(bad);
    setUrl("");
    setOpen(false);
  };
  return (
    <div>
      <button
        aria-expanded={open}
        onClick={() => {
          if (open) reset(false);
          else {
            fail(false);
            setOpen(true);
          }
        }}
      >
        {open ? "Close" : error ? "Retry" : "Open"}{" "}
        {audio ? "recording" : "PDF"} · {asset.bytes} bytes
      </button>
      {error && (
        <p role="alert">
          File unavailable. Try again or remove and re-add the approved course.
        </p>
      )}
      {open &&
        (!url ? (
          <p role="status">Checking file…</p>
        ) : audio ? (
          <audio
            key={url}
            style={{ maxWidth: "100%" }}
            aria-label="Lesson recording"
            controls
            src={url}
            onError={() => reset(true)}
          />
        ) : (
          <iframe
            key={url}
            title="Lesson PDF"
            style={{ width: "100%", height: "60vh" }}
            src={url}
            onError={() => reset(true)}
          />
        ))}
    </div>
  );
}
