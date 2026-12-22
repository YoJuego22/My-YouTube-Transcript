// The only file that knows how YouTube answers. When YouTube changes something, fix it here.
import { parseJson3 } from "./format.ts";
import type { Segment } from "./format.ts";
import type { Track } from "./select.ts";

export interface Video {
  title: string;
  channel: string;
  durationSeconds: number;
  tracks: Track[];
}

const PLAYER_URL = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";
// The web client's caption URLs come back empty without a proof-of-origin token; this client's do not.
// If YouTube retires the version, requests start failing with HTTP 400: raise it.
const CLIENT = { clientName: "ANDROID", clientVersion: "20.10.38", hl: "en" };
const TIMEOUT_MS = 20_000;

async function request(url: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    throw new Error(`Could not reach YouTube: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (response.status === 429) {
    throw new Error("YouTube is limiting requests from this network (HTTP 429). Do not retry now; try again later.");
  }
  if (!response.ok) {
    throw new Error(`YouTube answered HTTP ${response.status}. If it happens with every video, the add-on needs an update.`);
  }
  return response;
}

export function readPlayer(player: any): Video {
  const status = player?.playabilityStatus;
  if (status?.status && status.status !== "OK") {
    throw new Error(`YouTube does not give this video: ${status.reason ?? status.status}`);
  }
  const captionTracks: any[] = player?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  if (captionTracks.length === 0) throw new Error("This video has no captions.");

  return {
    title: player.videoDetails?.title ?? "(unknown)",
    channel: player.videoDetails?.author ?? "(unknown)",
    durationSeconds: Number(player.videoDetails?.lengthSeconds ?? 0),
    tracks: captionTracks.map((track) => ({
      language: String(track.languageCode),
      auto: track.kind === "asr",
      url: String(track.baseUrl),
    })),
  };
}

export async function fetchVideo(videoId: string): Promise<Video> {
  const response = await request(PLAYER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ context: { client: CLIENT }, videoId }),
  });
  return readPlayer(await response.json());
}

export async function fetchSegments(track: Track): Promise<Segment[]> {
  const url = new URL(track.url, "https://www.youtube.com");
  if (url.protocol !== "https:" || url.hostname !== "www.youtube.com") {
    throw new Error("YouTube returned a caption address on an unexpected site; it was not opened.");
  }
  url.searchParams.set("fmt", "json3");

  const body = await (await request(url.href)).text();
  // YouTube refuses captions with an empty 200, so an empty body must not pass for an empty transcript.
  if (!body.trim()) {
    throw new Error("YouTube returned empty captions: it is refusing this request. The add-on may need an update.");
  }
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error("YouTube returned captions in an unexpected format. The add-on may need an update.");
  }
  const segments = parseJson3(data);
  if (segments.length === 0) throw new Error("The caption track has no text.");
  return segments;
}
