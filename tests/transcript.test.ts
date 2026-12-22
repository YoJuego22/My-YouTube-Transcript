import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { test } from "node:test";
import * as addon from "../yt-transcript/index.ts";
import { formatDuration, parseJson3, toReadable, toSrt, toVtt } from "../yt-transcript/lib/format.ts";
import { chooseTrack, parseVideoId } from "../yt-transcript/lib/select.ts";
import { fetchSegments, readPlayer } from "../yt-transcript/lib/youtube.ts";

const ID = "dQw4w9WgXcQ";
const track = (language: string, auto = false) => ({ language, auto, url: "https://www.youtube.com/api/timedtext" });

test("addon.json names exactly the tools the code exports", async () => {
  const manifest = JSON.parse(await fs.readFile(new URL("../yt-transcript/addon.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.values(addon).map((tool) => tool.name), Object.keys(manifest.tools));
});

test("parseVideoId accepts the usual addresses", () => {
  for (const input of [
    ID,
    `https://www.youtube.com/watch?v=${ID}&t=42s`,
    `https://youtu.be/${ID}?si=abc`,
    `youtube.com/shorts/${ID}`,
    `https://m.youtube.com/live/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
  ]) {
    assert.equal(parseVideoId(input), ID, input);
  }
});

test("parseVideoId refuses anything else", () => {
  for (const input of ["", "hello", `https://example.com/watch?v=${ID}`, "https://www.youtube.com/@channel"]) {
    assert.throws(() => parseVideoId(input), /not a YouTube video/, input);
  }
});

test("chooseTrack prefers manual captions, regional variants and the spoken language", () => {
  assert.equal(chooseTrack([track("en", true), track("en")], ["en"]).auto, false);
  assert.equal(chooseTrack([track("en"), track("es-419")], ["es", "en"]).language, "es-419");
  assert.equal(chooseTrack([track("ar"), track("fr"), track("fr", true)], ["es"]).language, "fr");
});

test("parseJson3 drops empty events and trims overlaps", () => {
  const segments = parseJson3({
    events: [
      { tStartMs: 0, dDurationMs: 5000 },
      { tStartMs: 0, dDurationMs: 5000, segs: [{ utf8: "hello" }, { utf8: "\nworld" }] },
      { tStartMs: 2000, segs: [{ utf8: "\n" }] },
      { tStartMs: 3000, dDurationMs: 2000, segs: [{ utf8: "a < b" }] },
    ],
  });
  assert.deepEqual(segments, [
    { startMs: 0, endMs: 3000, text: "hello world" },
    { startMs: 3000, endMs: 5000, text: "a < b" },
  ]);
  assert.match(toSrt(segments), /^1\n00:00:00,000 --> 00:00:03,000\nhello world\n\n2\n/);
  assert.match(toVtt(segments), /^WEBVTT\n\n00:00:00\.000 --> [\s\S]*a &lt; b/);
});

test("toReadable starts a paragraph each minute", () => {
  const segments = [0, 30_000, 61_000].map((startMs) => ({ startMs, endMs: startMs + 1000, text: `t${startMs}` }));
  assert.equal(toReadable(segments, true), "[0:00] t0 t30000\n\n[1:01] t61000");
  assert.equal(formatDuration(3_661_000), "1:01:01");
});

test("readPlayer explains why there is no transcript", () => {
  assert.throws(() => readPlayer({ playabilityStatus: { status: "ERROR", reason: "Video unavailable" } }), /Video unavailable/);
  assert.throws(() => readPlayer({ playabilityStatus: { status: "OK" } }), /no captions/);
});

test("fetchSegments reports an empty answer and never leaves YouTube", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response(""));
  await assert.rejects(fetchSegments(track("en")), /empty captions/);
  await assert.rejects(fetchSegments({ ...track("en"), url: "https://example.com/x" }), /unexpected site/);
  assert.equal(fetchMock.mock.callCount(), 1);
});
