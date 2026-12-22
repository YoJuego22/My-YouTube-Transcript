export interface Segment {
  startMs: number;
  endMs: number;
  text: string;
}

const PARAGRAPH_MS = 60_000;

export function parseJson3(data: any): Segment[] {
  const segments: Segment[] = [];
  for (const event of data?.events ?? []) {
    const text = (event.segs ?? [])
      .map((seg: any) => seg.utf8 ?? "")
      .join("")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;
    const startMs = Number(event.tStartMs ?? 0);
    segments.push({ startMs, endMs: startMs + Number(event.dDurationMs ?? 0), text });
  }
  // Automatic captions stay on screen while the next line appears; players show overlapping lines twice.
  return segments.map((segment, i) => {
    const next = segments[i + 1];
    return next && next.startMs > segment.startMs && next.startMs < segment.endMs
      ? { ...segment, endMs: next.startMs }
      : segment;
  });
}

const pad = (value: number, size = 2): string => String(value).padStart(size, "0");

function clock(ms: number): { h: number; m: number; s: number; ms: number } {
  const total = Math.floor(ms / 1000);
  return { h: Math.floor(total / 3600), m: Math.floor(total / 60) % 60, s: total % 60, ms: Math.floor(ms % 1000) };
}

export function formatDuration(ms: number): string {
  const { h, m, s } = clock(ms);
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

function subtitleTime(ms: number, separator: string): string {
  const t = clock(ms);
  return `${pad(t.h)}:${pad(t.m)}:${pad(t.s)}${separator}${pad(t.ms, 3)}`;
}

/** Paragraphs of about a minute: one line per caption would spend tokens on line breaks and times. */
export function toReadable(segments: Segment[], timestamps: boolean): string {
  const paragraphs: { startMs: number; texts: string[] }[] = [];
  for (const { startMs, text } of segments) {
    const current = paragraphs.at(-1);
    if (current && startMs - current.startMs < PARAGRAPH_MS) current.texts.push(text);
    else paragraphs.push({ startMs, texts: [text] });
  }
  return paragraphs
    .map(({ startMs, texts }) => (timestamps ? `[${formatDuration(startMs)}] ` : "") + texts.join(" "))
    .join("\n\n");
}

export const toSrt = (segments: Segment[]): string =>
  segments
    .map((s, i) => `${i + 1}\n${subtitleTime(s.startMs, ",")} --> ${subtitleTime(s.endMs, ",")}\n${s.text}\n`)
    .join("\n");

const escapeVtt = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const toVtt = (segments: Segment[]): string =>
  "WEBVTT\n\n" +
  segments
    .map((s) => `${subtitleTime(s.startMs, ".")} --> ${subtitleTime(s.endMs, ".")}\n${escapeVtt(s.text)}\n`)
    .join("\n");
