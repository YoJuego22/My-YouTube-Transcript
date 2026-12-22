import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { formatDuration, toReadable, toSrt, toVtt } from "./lib/format.ts";
import type { Segment } from "./lib/format.ts";
import { chooseTrack, matchesLanguage, parseVideoId } from "./lib/select.ts";
import { fetchSegments, fetchVideo } from "./lib/youtube.ts";

interface Args {
  video: string;
  language?: string;
  timestamps?: boolean;
  save_as?: "srt" | "vtt" | "txt";
}

const FILE_WRITERS: Record<"srt" | "vtt" | "txt", (segments: Segment[]) => string> = {
  srt: toSrt,
  vtt: toVtt,
  txt: (segments) => toReadable(segments, false),
};

async function preferredLanguages(context: any): Promise<string[]> {
  const settings = await context?.hydra?.settings?.();
  return String(settings?.languages ?? "")
    .split(",")
    .map((code) => code.trim())
    .filter(Boolean);
}

export const ytTranscript = {
  name: "yt_transcript",
  description:
    "Gets the transcript (captions) of a YouTube video from its URL or ID. Use it to summarize, quote or answer " +
    "questions about a video. Returns the title, the channel, the caption languages available and the text. " +
    "It can also save the captions as a file for the user.",
  schema: z.object({
    video: z.string().describe("The video's URL (watch, youtu.be, shorts, live, embed) or its 11-character ID."),
    language: z
      .string()
      .optional()
      .describe("Caption language code, e.g. \"es\" or \"en\". Omit to use the user's preferred languages."),
    timestamps: z.boolean().optional().describe("Start each paragraph with its time. Default true."),
    save_as: z
      .enum(["srt", "vtt", "txt"])
      .optional()
      .describe("Also save the captions as this kind of file. Only when the user asks for a file."),
  }),
  execute: async ({ video, language, timestamps = true, save_as }: Args, context: any): Promise<string> => {
    const videoId = parseVideoId(video);
    const info = await fetchVideo(videoId);
    const track = chooseTrack(info.tracks, language ? [language] : await preferredLanguages(context));
    const segments = await fetchSegments(track);

    const available = info.tracks.map((t) => (t.auto ? `${t.language} (auto)` : t.language)).join(", ");
    const lines = [
      `Title: ${info.title}`,
      `Channel: ${info.channel}`,
      `Duration: ${formatDuration(info.durationSeconds * 1000)}`,
      `Video: https://www.youtube.com/watch?v=${videoId}`,
      `Captions: ${track.language}${track.auto ? " (auto-generated, may contain mistakes)" : ""}`,
      `Available: ${available}`,
    ];
    if (language && !matchesLanguage(track, language)) {
      lines.push(`Note: there are no captions in "${language}"; these are in "${track.language}".`);
    }

    if (save_as) {
      const safeLanguage = track.language.replace(/[^\w-]/g, "");
      const file = path.join(context.filesDir, `${videoId}.${safeLanguage}.${save_as}`);
      await fs.mkdir(context.filesDir, { recursive: true });
      await fs.writeFile(file, FILE_WRITERS[save_as](segments), "utf8");
      context.addResultFile({ absPath: file, kind: "file", size: (await fs.stat(file)).size });
      lines.push(`File: ${path.basename(file)} is already shown to the user; do not paste the transcript.`);
    }

    return `${lines.join("\n")}\n\n${toReadable(segments, timestamps)}`;
  },
};
