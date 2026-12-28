// Isolated simulator entry only. Place this file in tools and point index at it.
import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Reader } from "../src/Reader.tsx";
import { authorizeDevice } from "../src/founderDevice";
import { vault, dec, ensure } from "../src/vault";
import { review } from "./urdu-review";
import policy from "./policy.json";
import incoming from "./incoming.json";
import "../src/style.css";
async function launch() {
  ensure(import.meta.env.MODE === "founder-urdu");
  const target = await authorizeDevice(true);
  const v = await vault(
    "Urdu simulator",
    "disposable test only",
    incoming.raw ? "practice" : undefined,
  );
  const raw = incoming.raw || v.state.review;
  const p = await review(dec(raw), policy, target);
  if (incoming.raw)
    await v.edit((s) => {
      s.review = raw;
    });
  const book = {
    course: p.course,
    title: "Grade 4 Mathematics",
    units: [
      {
        id: p.unit,
        label: { en: "Numbers above and below zero" },
        pages: p.pages,
        programs: [],
      },
    ],
  };
  function Screen() {
    const [lang, set] = useState("ur"),
      [file, open] = useState(-1),
      [n, turn] = useState(0),
      [saved, mark] = useState(v.state.reviewMark);
    const f = p.files[file];
    return (
      <div style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <strong>
          {incoming.raw ? "Imported" : "Reopened"} · {saved?.page || "Review"}
        </strong>
        <div>
          {["en", "ps", "ur"].map((l) => (
            <button
              key={l}
              onClick={() => {
                set(l);
                open(-1);
              }}
            >
              {l}
            </button>
          ))}
        </div>
        {lang === "ur" && (
          <div dir="rtl" lang="ur">
            تحریری مواد ·{" "}
            {p.files.map((x, i) => (
              <button
                key={x.id}
                onClick={() => {
                  open(i);
                  turn(0);
                }}
              >
                {i ? "مشق " + i : "نوٹس"}
              </button>
            ))}
          </div>
        )}
        {f && (
          <>
            <img
              style={{ width: "100%" }}
              alt={f.id}
              src={
                "data:image/png;base64," +
                f.images[n].data.replaceAll("-", "+").replaceAll("_", "/")
              }
            />
            <button onClick={() => turn((n + 1) % f.images.length)}>
              Page {n + 1}/{f.images.length}
            </button>
          </>
        )}
        <Reader
          writtenMath
          book={book}
          lang={lang}
          localPractice
          saved={saved}
          mark={async (unit, page) => {
            await v.edit((s) => {
              s.reviewMark = { unit, page };
            });
            mark({ unit, page });
          }}
        />
      </div>
    );
  }
  createRoot(document.getElementById("root")).render(<Screen />);
}
launch().catch(
  (e) =>
    (document.body.innerText =
      "Failed " + e.name + " " + e.message.slice(0, 80)),
);
