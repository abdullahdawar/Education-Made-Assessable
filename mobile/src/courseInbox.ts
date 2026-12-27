import { reviewable, maxTransport } from "./courseRegistry.ts";
import type { ByteSource } from "./practiceMedia.ts";
import { ensure } from "./vault.ts";

type Inbox = {
  postMessage(request: {
    course: string;
    offset?: number;
    count?: number;
  }): Promise<unknown>;
};
export function inbox() {
  return (
    window as Window & {
      webkit?: { messageHandlers?: { emaCourseInbox?: Inbox } };
    }
  ).webkit?.messageHandlers?.emaCourseInbox;
}

// Only whole course IDs from the verified index. No caller-supplied path.
export async function courseFile(bridge: Inbox, course: string) {
  ensure(reviewable(course));
  const size = await bridge.postMessage({ course });
  if (size === 0) return;
  ensure(
    typeof size === "number" &&
      Number.isSafeInteger(size) &&
      size > 8 &&
      size <= maxTransport,
  );
  function range(start: number, end: number): ByteSource {
    return {
      size: end - start,
      slice(from, to = end - start) {
        ensure(
          Number.isInteger(from) &&
            Number.isInteger(to) &&
            from >= 0 &&
            to >= from &&
            to <= end - start,
        );
        return range(start + from, start + to);
      },
      async arrayBuffer() {
        ensure(end - start <= 6 * 1024 * 1024);
        const out = new Uint8Array(end - start);
        for (let offset = start; offset < end; offset += 1048576) {
          const count = Math.min(end - offset, 1048576);
          const reply = await bridge.postMessage({ course, offset, count });
          ensure(
            typeof reply === "string" &&
              reply.length === Math.ceil(count / 3) * 4,
          );
          const bytes = atob(reply);
          ensure(bytes.length === count);
          for (let i = 0; i < count; i++)
            out[offset - start + i] = bytes.charCodeAt(i);
        }
        return out.buffer;
      },
    };
  }
  return { ...range(0, size), expectedCourse: course };
}
