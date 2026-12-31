# Studio agent

Chat app that creates and edits images with the fal Agent SDK.

**Version 1:** streaming chat, progress bar, image results, image download, login, follow-up edits, agent questions and approvals, image upload, local chat history, example prompts, clear errors, usage cap.

**Version 2, in order:**

1. Per-user accounts and server-side history: chats follow the user across devices.
2. Resume interrupted runs: a refresh should not lose paid work.
3. Model selection: control quality and cost.
4. Video and URL attachments: more ways to edit.
5. Saved skills: repeat a recipe in one click.
6. Video, audio and 3D (video is off: the test key does not allow it).

## Run

Needs Node.js 22.22+.

&#x20;   npm install
    export FAL\_KEY=your\_key   # AGENT permission preset
    npm start                 # http://localhost:3000


Variables: `FAL\_KEY` (required), `MAX\_RUNS` (default 50, resets on restart), `APP\_USER` and `APP\_PASSWORD` (set both to require login), `PORT`.

Models are limited to the six GoStudio allows. The server asks the agent to use them and cancels a task that reports another one.

## Limits

History is stored in one browser, and generated file links may expire. The usage cap is shared by all visitors.

