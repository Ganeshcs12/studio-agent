# Write-up

**User problems:** not knowing what to type, not knowing whether anything is happening, getting stuck when the agent asks a question, and losing earlier work.

**Version 1 (live):** streaming chat, progress bar, image results and download, image upload, follow-up edits, agent questions and approvals, local chat history, example prompts, clear errors, login and a usage cap.

**What I chose and why:** example prompts, live progress, in-chat questions and history each address one of those problems. Upload and follow-ups let users improve a result instead of starting over, and download lets them keep it.

**Trade-offs:** a plain Node server and one HTML page instead of a framework, so there is less code to explain. History uses localStorage, which avoids a database and user accounts but stays on one device. Video is off because the test key does not allow it.

**Version 2, in priority order:**
1. User accounts and server-side history, so chats follow the user across devices.
2. Resume interrupted runs, so a refresh does not lose paid work.
3. Model selection, to control quality and cost.
4. URL and video attachments, for more ways to edit.
5. Saved skills, to repeat a recipe in one click.
6. Video, audio and 3D generation.

**What I learned:** I learned that the fal Agent SDK needs the right key permissions and credit before it can generate anything. While testing, I noticed that editing takes longer than I expected, so users need to see that the app is still working. I also saw that small things, like a download button and a clearer layout, make the app easier to use.

**AI tools:** I used an AI assistant to write the code.