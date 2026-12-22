// Asks the real YouTube, so it is not part of `npm test`: npm run live -- <video URL or ID>
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ytTranscript } from "../yt-transcript/index.ts";

const filesDir = await fs.mkdtemp(path.join(os.tmpdir(), "yt-transcript-"));
try {
  const result = await ytTranscript.execute(
    { video: process.argv[2] ?? "dQw4w9WgXcQ", save_as: "srt" },
    {
      filesDir,
      hydra: { settings: async () => ({ languages: "es, en" }) },
      addResultFile: (file: { size: number }) => console.log(`SRT written: ${file.size} bytes\n`),
    },
  );
  console.log(result.slice(0, 1200));
} finally {
  await fs.rm(filesDir, { recursive: true, force: true });
}
