import { startSpeech } from "./speech.ts";
import { useEffect, useRef, useState } from "react";
import { hash, type Locale } from "./vault.ts";

export function Narrator({
  lesson,
  lang,
  recording,
  readAlong = false,
}: {
  lesson: string;
  readAlong?: boolean;
  lang: Locale;
  recording?: {
    blob: Blob;
    digest: string;
    source: string;
    position: number;
    save: (n: number) => void;
  };
}) {
  const paragraph = useRef<HTMLParagraphElement>(null);
  const session = useRef<ReturnType<typeof startSpeech> | undefined>(undefined);
  const [state, change] = useState<"idle" | "playing" | "paused">("idle");
  const [voices, set] = useState<SpeechSynthesisVoice[]>([]),
    [voice, pick] = useState(""),
    [notice, note] = useState(""),
    [url, show] = useState("");
  useEffect(() => {
    const synth = window.speechSynthesis;
    function refresh() {
      set(
        synth
          ?.getVoices()
          .filter(
            (v) =>
              v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === lang,
          ) ?? [],
      );
    }
    refresh();
    synth?.addEventListener("voiceschanged", refresh);
    return () => {
      synth?.removeEventListener("voiceschanged", refresh);
      session.current?.cancel();
    };
  }, [lang, lesson]);
  useEffect(() => {
    let object = "",
      closed = false;
    show("");
    if (recording)
      void Promise.all([
        hash(lesson),
        recording.blob.arrayBuffer().then((b) => hash(new Uint8Array(b))),
      ]).then(([source, digest]) => {
        if (
          !closed &&
          digest === recording.digest &&
          source === recording.source &&
          recording.blob.type === "audio/wav"
        ) {
          object = URL.createObjectURL(recording.blob);
          show(object);
        }
      });
    return () => {
      closed = true;
      if (object) URL.revokeObjectURL(object);
    };
  }, [lesson, recording?.digest, recording?.source]);
  function play() {
    const s = window.speechSynthesis;
    const selected = voices.find((v) => v.voiceURI === voice) ?? voices[0];
    if (!selected || !s || !window.SpeechSynthesisUtterance)
      return note(
        "No installed voice for this lesson. Word highlighting unavailable.",
      );
    const u = new SpeechSynthesisUtterance(lesson);
    u.voice = selected;
    u.lang = selected.lang;
    session.current = startSpeech(s, u, paragraph.current, (next, message) => {
      change(next);
      note(message);
    });
  }
  if (recording && url)
    return (
      <audio
        aria-label="Lesson audio"
        controls
        src={url}
        onLoadedMetadata={(e) => {
          e.currentTarget.currentTime = recording.position;
        }}
        onPause={(e) => recording.save(e.currentTarget.currentTime)}
      />
    );
  return (
    <>
      {readAlong && (
        <p ref={paragraph} style={{ whiteSpace: "pre-wrap" }}>
          {lesson}
        </p>
      )}
      <div lang="en" dir="ltr">
        {voices.length > 1 && (
          <select
            aria-label="Narrator"
            value={
              voices.find((v) => v.voiceURI === voice)?.voiceURI ??
              voices[0].voiceURI
            }
            onChange={(e) => {
              session.current?.cancel();
              pick(e.target.value);
              note("");
            }}
          >
            {voices.map((v) => (
              <option value={v.voiceURI} key={v.voiceURI}>
                {v.name}
              </option>
            ))}
          </select>
        )}
        <button onClick={play}>
          {state === "idle" ? "▶ Listen" : "Replay"}
        </button>
        <button
          disabled={state === "idle"}
          onClick={() =>
            state === "paused"
              ? session.current?.resume()
              : session.current?.pause()
          }
        >
          {state === "paused" ? "Resume" : "Pause"}
        </button>
        <button
          disabled={state === "idle"}
          onClick={() => session.current?.cancel()}
        >
          Stop
        </button>
        <small role="status">{notice}</small>
      </div>
    </>
  );
}
