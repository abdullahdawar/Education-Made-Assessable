import { originalBridge, eligiblePDF, renderOriginal } from "./originalPDF.ts";
import { batch } from "./founder.ts";
import { voiceName, sameRecording } from "./recordedVoice.ts";
import { pixels } from "./preview.ts";
import { memo, useRef, useState, useEffect } from "react";
import { readAsset, type Media, type Asset } from "./practiceMedia.ts";
import type { Book } from "./reader.ts";
import type { Locale } from "./vault.ts";

export function LessonMedia({
  book,
  media,
  unit,
  page,
  locale,
  preferred,
  onVoice,
}: {
  book: Book;
  media: Media;
  unit: string;
  page: string;
  locale: Locale;
  preferred?: string;
  onVoice: (id: string) => void;
}) {
  if (!page) {
    const pages = media.assets
      .filter(
        (a) => a.binding === "unit" && a.unit === unit && a.locale === locale,
      )
      .sort((a, b) => a.number! - b.number!);
    const worksheets = book.units
      .find((u) => u.id === unit)
      ?.study?.worksheets.filter((w) => w.locale === locale);
    return (
      <>
        {pages.length > 0 && <Notes book={book} media={media} pages={pages} />}
        {!!worksheets?.length && (
          <Worksheets
            book={book}
            media={media}
            unit={unit}
            items={worksheets}
          />
        )}
      </>
    );
  }
  if (media.voices) {
    const choices = media.assets.filter(
      (a) =>
        a.unit === unit &&
        a.page === page &&
        a.locale === locale &&
        a.mime === "audio/mpeg" &&
        voiceName(locale, a.voiceId),
    );
    const chosen = choices.find((a) => a.voiceId === preferred);
    return (
      <div lang="en" dir="ltr">
        {batch &&
          locale !== "ur" &&
          (locale === "en" ? ["adam", "bella"] : ["omnivoice-peshawari"])
            .filter((id) => !choices.some((a) => a.voiceId === id))
            .map((id) => (
              <small key={id}>
                {voiceName(locale, id)} recording unavailable for this lesson.
              </small>
            ))}
        {choices.length ? (
          batch ? (
            <div className="voices" role="group" aria-label="Recorded voice">
              <strong>Listen to this lesson</strong>
              <small>
                {chosen
                  ? "Selected · " + voiceName(locale, chosen.voiceId!)
                  : preferred
                    ? "Saved voice unavailable. Choose another recording."
                    : "Choose a recorded voice"}
              </small>
              {choices.map((a) => (
                <button
                  key={a.path}
                  aria-pressed={chosen === a}
                  onClick={() => onVoice(a.voiceId!)}
                >
                  {voiceName(locale, a.voiceId!)}
                </button>
              ))}
            </div>
          ) : (
            <label>
              Recorded voice
              <select
                value={chosen?.voiceId ?? ""}
                onChange={(e) => onVoice(e.target.value)}
              >
                <option value="" disabled>
                  {preferred
                    ? "Saved voice unavailable. Choose a voice"
                    : "Choose a voice"}
                </option>
                {choices.map((a) => (
                  <option key={a.path} value={a.voiceId}>
                    {voiceName(locale, a.voiceId)}
                  </option>
                ))}
              </select>
            </label>
          )
        ) : batch ? (
          locale === "ur" ? (
            <p>No Urdu recording is included.</p>
          ) : null
        ) : (
          <p>No recording for this lesson in the selected language.</p>
        )}
        {chosen && (
          <Resource
            key={chosen.path}
            book={book}
            media={media}
            asset={chosen}
          />
        )}
      </div>
    );
  }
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
function resetOnDetach(node: HTMLAudioElement | null) {
  if (node)
    return () => {
      node.pause();
      node.removeAttribute("src");
      node.load();
    };
}
const Resource = batch ? memo(ResourceView, sameRecording) : ResourceView;
function ResourceView({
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
  const audio = asset.mime === "audio/wav" || asset.mime === "audio/mpeg";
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
        {audio ? "recording" : "PDF"} ·{" "}
        {batch ? Math.ceil(asset.bytes / 1024) + " KB" : asset.bytes + " bytes"}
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
            ref={resetOnDetach}
            key={url}
            style={{ maxWidth: "100%" }}
            aria-label={
              asset.voiceId
                ? "Lesson recording · " + voiceName(asset.locale, asset.voiceId)
                : "Lesson recording"
            }
            onPlay={(event) => {
              const playing = event.currentTarget;
              playing
                .closest("article")
                ?.querySelectorAll("audio")
                .forEach((other) => {
                  if (other !== playing) {
                    other.pause();
                    other.currentTime = 0;
                  }
                });
            }}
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

function Worksheets({
  book,
  media,
  unit,
  items,
}: {
  book: Book;
  media: Media;
  unit: string;
  items: import("./study.ts").Study["worksheets"];
}) {
  const [id, select] = useState(items[0].id);
  const current = items.find((w) => w.id === id)!;
  const pages = media.assets
    .filter(
      (a) =>
        a.binding === "worksheet" &&
        a.unit === unit &&
        a.locale === current.locale &&
        a.resourceId === id,
    )
    .sort((a, b) => a.number! - b.number!);
  const label = "Worksheet " + id.slice(-1);
  return (
    <div lang="en" dir="ltr">
      <label>
        Study worksheet
        <select value={id} onChange={(e) => select(e.target.value)}>
          {items.map((w) => (
            <option key={w.id} value={w.id}>
              Worksheet {w.id.slice(-1)}
            </option>
          ))}
        </select>
      </label>
      {pages.length === current.count ? (
        <Notes key={id} book={book} media={media} pages={pages} label={label} />
      ) : (
        <p role="alert">Worksheet unavailable.</p>
      )}
    </div>
  );
}

function Notes({
  book,
  media,
  pages,
  label = "Unit notes",
}: {
  book: Book;
  media: Media;
  pages: Asset[];
  label?: string;
}) {
  const [index, select] = useState(-1),
    [error, fail] = useState(false),
    [ready, show] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const item = pages[index];
  useEffect(() => {
    if (!item) return;
    let live = true;
    readAsset(book, media, item)
      .then((blob) => pixels(blob))
      .then((bytes) => {
        if (!live) return;
        const ctx = canvas.current!.getContext("2d")!;
        const image = ctx.createImageData(1024, 1448);
        for (let i = 0; i < bytes.length; i++) {
          image.data.fill(bytes[i], i * 4, i * 4 + 3);
          image.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
        show(true);
      })
      .catch(() => {
        if (live) {
          fail(true);
          select(-1);
        }
      });
    return () => {
      live = false;
    };
  }, [book, media, item]);
  function go(n: number) {
    show(false);
    fail(false);
    select(n);
  }
  return (
    <section lang="en" dir="ltr">
      <button aria-expanded={!!item} onClick={() => go(item ? -1 : 0)}>
        {item ? "Close" : error ? "Retry" : "Open"} PDF preview · {label} ·{" "}
        {pages.length} {pages.length === 1 ? "page" : "pages"}
      </button>
      {error && (
        <p role="alert">
          Page unavailable. Retry or re-add the approved course.
        </p>
      )}
      {originalBridge && eligiblePDF(book.course, pages[0]) && (
        <Original
          key={pages[0].original}
          asset={pages[0]}
          media={media}
          label={label}
        />
      )}
      {item && (
        <>
          <p role="status">
            {ready ? "Page" : "Loading page"} {index + 1} of {pages.length}
          </p>
          <button disabled={!index || !ready} onClick={() => go(index - 1)}>
            Previous page
          </button>
          <button
            disabled={index === pages.length - 1 || !ready}
            onClick={() => go(index + 1)}
          >
            Next page
          </button>
          <canvas
            hidden={!ready}
            ref={canvas}
            width={1024}
            height={1448}
            style={{ width: "100%", height: "auto" }}
            aria-label={label + " page " + (index + 1)}
          />
        </>
      )}
    </section>
  );
}

function Original({
  asset,
  media,
  label,
}: {
  asset: Asset;
  media: Media;
  label: string;
}) {
  const [page, setPage] = useState(0),
    [image, setImage] = useState(""),
    [error, setError] = useState(false);
  useEffect(() => {
    if (!page) return;
    let live = true;
    renderOriginal(media, asset, page)
      .then((url) => {
        if (live) setImage(url);
      })
      .catch(() => {
        if (live) {
          setError(true);
          setPage(0);
        }
      });
    return () => {
      live = false;
    };
  }, [page, media, asset]);
  function go(n: number) {
    setError(false);
    setImage("");
    setPage(n);
  }
  return (
    <div>
      <button aria-expanded={!!page} onClick={() => go(page ? 0 : 1)}>
        {page ? "Close" : "Open"} original PDF · {label}
      </button>
      {error && (
        <p role="alert">
          Original unavailable. Add the matching PDF in Manage courses &amp;
          storage.
        </p>
      )}
      {!!page && (
        <>
          <p role="status">
            {image ? "Page" : "Loading page"} {page} of {asset.count}
          </p>
          <button disabled={!image || page === 1} onClick={() => go(page - 1)}>
            Previous PDF page
          </button>
          <button
            disabled={!image || page === asset.count}
            onClick={() => go(page + 1)}
          >
            Next PDF page
          </button>
          {image && (
            <img
              style={{ width: "100%" }}
              src={image}
              alt={label + " original PDF page " + page}
            />
          )}
        </>
      )}
    </div>
  );
}
