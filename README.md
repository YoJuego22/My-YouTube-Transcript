# 🎬 YouTube Transcript for HydraOps

![HydraOps add-on](https://img.shields.io/badge/HydraOps-add--on-6f42c1)
![License: MIT](https://img.shields.io/badge/license-MIT-green)
![API key: not needed](https://img.shields.io/badge/API_key-not_needed-blue)

> **This is an add-on for HydraOps, not a standalone app.** You need HydraOps installed to use it.

It gives your HydraOps agents a tool called `yt_transcript`. Send an agent a YouTube link and it can read the video's
captions, then summarize them, quote them with their times, or save them as a subtitle file.

```mermaid
flowchart LR
  You -->|YouTube link| Agent[HydraOps agent]
  Agent -->|yt_transcript| Addon[This add-on]
  Addon <-->|captions| YouTube
  Addon -->|text with timestamps| Agent
  Addon -.->|optional| File[SRT, VTT or TXT file]
```

## Install it in HydraOps

### From GitHub

1. In HydraOps, open **Add-ons** and find the **From GitHub** box.
2. Paste this address:

   ```text
   https://github.com/YoJuego22/My-YouTube-Transcript
   ```

3. Open **YouTube Transcript (unofficial)**, read the preview and install it.
4. Switch the add-on on. It is installed switched off.
5. In **Agents → Tools**, add `yt_transcript` to each agent that should use it.

HydraOps marks it "Not verified by HydraOps", as it does with every add-on installed from GitHub. An add-on is code that
runs on your computer, so look through the preview before you install it.

To update it later, press **Check for update** on the add-on's card.

### By hand

1. Download this repository and copy the `yt-transcript/` folder into `my_addons/`, inside the HydraOps data folder.
2. In **Add-ons**, press **Reload**.
3. Follow steps 4 and 5 above.

Pick one way. HydraOps will not replace a copy you added by hand with the one from GitHub until you remove it.

## Use it

Ask your agent in plain words:

```text
Summarize this video and give me the time of each main point: <YouTube link>
```

```text
Save the English captions of this video as an SRT file: <YouTube link>
```

The tool takes these options, which the agent fills in for you:

| Option | What it does |
|---|---|
| `video` | The video's link (watch, youtu.be, shorts, live or embed) or its 11-character ID |
| `language` | Caption language, such as `en` or `es` |
| `timestamps` | Starts each paragraph with its time. On by default |
| `save_as` | Also saves a `srt`, `vtt` or `txt` file |

### Preferred languages

The add-on's card has a **Preferred languages** setting, `es, en` by default. With that order you get Spanish captions
whenever the video has them, even if it was recorded in English. Change the order, or leave it empty to get the video's
own language. Captions written by a person are chosen over automatic ones in the same language.

## Limits

- The video must already have captions, written or automatic. The add-on does not transcribe audio.
- Private, members-only and age-restricted videos do not work, because it never signs in.
- If YouTube refuses a request, the tool says so. It does not try to get around the block.

## Development

You need Node.js 22.18 or later.

```bash
npm install
npm test
npm run live -- "<video URL or ID>"
```

`npm test` does not use the network. `npm run live` asks the real YouTube, so run it first if the tool stops working.
Everything that depends on YouTube's answers is in `yt-transcript/lib/youtube.ts`.

## Legal

This project is not affiliated with YouTube or Google. It uses an undocumented endpoint, which YouTube can change at any
time and which its terms may not allow. YouTube's Developer Policies forbid scraping and undocumented APIs to
applications that use the official YouTube API, so do not bundle this add-on with one. Whoever installs it is
responsible for its use.

Released under the [MIT license](LICENSE).
