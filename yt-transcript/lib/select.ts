export interface Track {
  language: string;
  auto: boolean;
  url: string;
}

const VIDEO_ID = /^[\w-]{11}$/;
const YOUTUBE_HOSTS = new Set(["youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com"]);

export function parseVideoId(input: string): string {
  const text = input.trim();
  if (VIDEO_ID.test(text)) return text;

  let id: string | null | undefined;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    const host = url.hostname.replace(/^www\./, "");
    const [first, second] = url.pathname.split("/").filter(Boolean);
    if (host === "youtu.be") id = first;
    else if (YOUTUBE_HOSTS.has(host)) {
      id = ["shorts", "live", "embed", "v"].includes(first) ? second : url.searchParams.get("v");
    }
  } catch {
    // Not a URL either: the error below covers it.
  }
  if (!id || !VIDEO_ID.test(id)) throw new Error(`"${text}" is not a YouTube video URL or ID.`);
  return id;
}

const baseLanguage = (code: string): string => code.toLowerCase().split("-")[0];

export const matchesLanguage = (track: Track, language: string): boolean =>
  baseLanguage(track.language) === baseLanguage(language);

/** The best track for the languages wanted, in order; captions written by a person win over automatic ones. */
export function chooseTrack(tracks: Track[], languages: string[]): Track {
  const manualFirst = [...tracks].sort((a, b) => Number(a.auto) - Number(b.auto));
  for (const language of languages) {
    const candidates = manualFirst.filter((track) => matchesLanguage(track, language));
    const exact = candidates.find((track) => track.language.toLowerCase() === language.toLowerCase());
    if (exact ?? candidates[0]) return exact ?? candidates[0];
  }
  // Automatic captions are in the language spoken, so they tell which one is the video's own.
  const spoken = tracks.find((track) => track.auto);
  return (spoken && manualFirst.find((track) => matchesLanguage(track, spoken.language))) ?? manualFirst[0];
}
