// SpeechSynthesis and DOM Range both use UTF-16 offsets. Keep the original
// string intact, including whitespace, combining marks and bidi controls.
export function wordIndex(text: string, locale: string) {
  if (typeof Intl.Segmenter !== "function") return;
  locale = locale.split(/[-_]/)[0];
  const edges = new Set<number>([text.length]);
  for (const part of new Intl.Segmenter(locale, {
    granularity: "grapheme",
  }).segment(text))
    edges.add(part.index);
  const words = new Map<number, number>();
  for (const part of new Intl.Segmenter(locale, {
    granularity: "word",
  }).segment(text)) {
    const end = part.index + part.segment.length;
    if (part.isWordLike && edges.has(part.index) && edges.has(end))
      words.set(part.index, end);
  }
  return words;
}

export function boundary(
  words: ReadonlyMap<number, number> | undefined,
  event: Pick<SpeechSynthesisEvent, "name" | "charIndex" | "charLength">,
) {
  const { name, charIndex: start, charLength: length } = event;
  if (
    name !== "word" ||
    !Number.isSafeInteger(start) ||
    start < 0 ||
    !Number.isSafeInteger(length) ||
    length <= 0
  )
    return;
  const end = words?.get(start);
  if (end !== undefined && end === start + length) return { start, end };
}

// One speech queue per window. Revoke ownership before cancel(), since a
// browser may deliver cancellation callbacks after a new lesson starts.
type Session = { cancel: () => void };
let active: Session | undefined;
export function startSpeech(
  synth: SpeechSynthesis,
  utterance: SpeechSynthesisUtterance,
  paragraph: HTMLParagraphElement | null,
  status: (state: "playing" | "paused" | "idle", message: string) => void,
) {
  active?.cancel();
  const registry = globalThis.CSS?.highlights;
  const words =
    paragraph && registry && typeof Highlight !== "undefined"
      ? wordIndex(utterance.text, utterance.lang)
      : undefined;
  let paused = false,
    seen = false,
    last = -1;
  const unavailable = "Word highlighting unavailable.";
  function clear() {
    registry?.delete("ema-word");
  }
  function finish(message: string) {
    if (active !== session) return;
    active = undefined;
    clear();
    status("idle", message);
  }
  const session = {
    cancel() {
      if (active !== session) return;
      finish("");
      synth.cancel();
    },
    pause() {
      if (active !== session || paused) return;
      paused = true;
      clear();
      status("paused", "Paused.");
      synth.pause();
    },
    resume() {
      if (active !== session || !paused) return;
      paused = false;
      clear();
      status("playing", paragraph && !seen ? unavailable : "");
      synth.resume();
    },
  };
  active = session;
  utterance.onpause = () => {
    if (active !== session || paused || !synth.paused) return;
    paused = true;
    clear();
    status("paused", "Paused.");
  };
  utterance.onresume = () => {
    if (active !== session || !paused || synth.paused) return;
    paused = false;
    clear();
    status("playing", paragraph && !seen ? unavailable : "");
  };
  utterance.onboundary = (event) => {
    if (active !== session || paused || !paragraph) return;
    clear();
    const range = boundary(words, event);
    const node = paragraph.firstChild;
    if (
      !range ||
      range.start <= last ||
      node?.nodeType !== Node.TEXT_NODE ||
      node.textContent !== utterance.text ||
      !paragraph.isConnected
    ) {
      if (!seen) status("playing", unavailable);
      return;
    }
    const mark = new Range();
    mark.setStart(node, range.start);
    mark.setEnd(node, range.end);
    registry.set("ema-word", new Highlight(mark));
    last = range.start;
    seen = true;
    status("playing", "Following along.");
  };
  utterance.onend = () => finish(paragraph && !seen ? unavailable : "");
  utterance.onerror = () => finish("Playback unavailable.");
  status("playing", paragraph ? unavailable : "");
  try {
    // A previous browser cancellation can still be draining the queue.
    if (synth.speaking || synth.pending) synth.cancel();
    if (synth.paused) synth.resume();
    synth.speak(utterance);
  } catch {
    finish("Playback unavailable.");
  }
  return session;
}
