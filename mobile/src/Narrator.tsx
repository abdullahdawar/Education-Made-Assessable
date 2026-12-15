import { useEffect, useState } from "react";
import { hash, type Locale } from "./vault.ts";

export function Narrator({
  lesson,
  lang,
  recording,
}: {
  lesson: string;
  lang: Locale;
  recording?: {
    blob: Blob;
    digest: string;
    source: string;
    position: number;
    save: (n: number) => void;
  };
}) {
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
      synth?.cancel();
    };
  }, [lang]);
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
    if (!selected) return note("No installed voice for this lesson.");
    if (s.paused && s.speaking) {
      s.resume();
      return;
    }
    s.cancel();
    const u = new SpeechSynthesisUtterance(lesson);
    u.voice = selected;
    u.lang = selected.lang;
    u.onerror = () => note("Playback unavailable.");
    s.speak(u);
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
    <div>
      {voices.length > 1 && (
        <select aria-label="Narrator" onChange={(e) => pick(e.target.value)}>
          {voices.map((v) => (
            <option value={v.voiceURI} key={v.voiceURI}>
              {v.name}
            </option>
          ))}
        </select>
      )}
      <button onClick={play}>▶ Listen</button>
      <button onClick={() => window.speechSynthesis?.pause()}>Pause</button>
      <button onClick={() => window.speechSynthesis?.cancel()}>Stop</button>
      <small role="status">{notice}</small>
    </div>
  );
}
