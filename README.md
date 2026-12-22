# YouTube Transcript for HydraOps

An add-on that gives HydraOps agents one tool, `yt_transcript`: the captions of a YouTube video as text with
timestamps, and optionally as an SRT, VTT or TXT file. No key, no dependencies.

## Install

Either copy the `yt-transcript/` folder into `my_addons/` in the HydraOps data folder and press **Reload** in the
Add-ons view, or, once this repository is public, paste its address in **Add-ons → From GitHub**.

Then switch the add-on on and add `yt_transcript` to the agent's tools (**Agents → Tools**).

## Develop

Needs Node.js 22.18 or later.

    npm install
    npm test
    npm run live -- <video URL or ID>

`npm test` uses no network. `npm run live` asks the real YouTube: run it when the tool stops working.
Everything that depends on YouTube's answers is in `yt-transcript/lib/youtube.ts`.

## Limits

- Only videos that already have captions, written or automatic. It does not transcribe audio.
- Private, members-only and age-restricted videos do not work: it never signs in.
- It does not try to get around YouTube's blocks. When YouTube refuses, the tool says so.

## Legal

This is not affiliated with YouTube or Google. It uses an undocumented endpoint, which YouTube can change at any time
and which its terms may not allow. YouTube's Developer Policies forbid scraping and undocumented APIs to applications
that use the official YouTube API, so do not bundle this add-on with one. Whoever installs it is responsible for its use.
