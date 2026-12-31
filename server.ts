import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { createFalClient } from "@fal-ai/client";

const fal = createFalClient(); // reads FAL_KEY; the key never reaches the browser
let runsLeft = Number(process.env.MAX_RUNS ?? 50); // protects your credit

async function readBody(req: IncomingMessage, limit = 10_000_000) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error("File is too large (10 MB max).");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// The only models GoStudio's key may be used with.
const MODELS = ["fal-ai/flux/schnell", "fal-ai/flux/dev", "google/nano-banana-2.1", "openai/gpt-image-2",
  "google/nano-banana-2.1/edit", "openai/gpt-image-2/edit"];
const RULES = `Rules: images only, never video. Use only these models: ${MODELS.join(", ")}.`;
const settings = { preferredModels: { "text-to-image": "fal-ai/flux/schnell" } };

// Send each snapshot to the browser as one line of JSON.
async function pipe(res: ServerResponse, updates: AsyncIterable<unknown>) {
  res.writeHead(200, { "content-type": "application/x-ndjson" });
  for await (const update of updates) {
    const u = update as any; // getters are not copied by JSON.stringify, so pick fields
    // Safety net: cancel the task if the agent picks a model that is not allowed.
    const used = [...JSON.stringify(u.output ?? []).matchAll(/"endpoint_id":"([^"]+)"/g)].map(m => m[1]);
    const blocked = used.find(id => !MODELS.includes(id));
    if (blocked) {
      await fal.agent.responses.cancel(u.id);
      res.write(JSON.stringify({ status: "failed", error: { message: `Stopped: ${blocked} is not an allowed model.` } }) + "\n");
      break;
    }
    res.write(JSON.stringify({
      id: u.id, status: u.status, text: u.output_text, artifacts: u.artifacts,
      pending: u.pending_inputs, error: u.error, conversation: u.fal?.conversation_id,
    }) + "\n");
  }
  res.end();
}

createServer(async (req, res) => {
  try {
    const { APP_USER, APP_PASSWORD } = process.env;
    const login = "Basic " + Buffer.from(`${APP_USER}:${APP_PASSWORD}`).toString("base64");
    if (APP_PASSWORD && req.headers.authorization !== login) {
      res.writeHead(401, { "www-authenticate": 'Basic realm="Studio agent"' });
      return res.end("Login required");
    }
    if (req.method === "GET" && req.url === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(await readFile(new URL("./public/index.html", import.meta.url)));
    }
    // Only our own page may call the API.
    if (req.method !== "POST" || req.headers["x-app"] !== "studio") return res.writeHead(404).end();

    if (req.url === "/api/upload") {
      const type = req.headers["content-type"] ?? "";
      if (!type.startsWith("image/")) throw new Error("Please attach an image.");
      const url = await fal.storage.upload(new Blob([new Uint8Array(await readBody(req))], { type }));
      return res.end(JSON.stringify({ url }));
    }

    const body = JSON.parse((await readBody(req)).toString());
    if (runsLeft-- <= 0) throw new Error("This demo has reached its usage limit.");

    if (req.url === "/api/run") {
      const content: any[] = [{ type: "input_text", text: `${body.text}\n\n${RULES}` }];
      if (body.image) content.push({ type: "input_image", image_url: body.image });
      return await pipe(res, fal.agent.stream({
        input: [{ role: "user", content: content as any }],
        conversation: body.conversation,
        fal: { on_ambiguity: "ask", generation_settings_overrides: settings },
      }));
    }
    if (req.url === "/api/answer") {
      await fal.agent.responses.answer(body.responseId, {
        input_request_id: body.requestId, answer: body.answer,
      });
      return await pipe(res, fal.agent.responses.stream(body.responseId));
    }
    res.writeHead(404).end();
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : "Something went wrong.";
    if (!res.headersSent) res.writeHead(500);
    res.end(JSON.stringify({ error: { message } }) + "\n");
  }
}).listen(process.env.PORT ?? 3000, () => console.log("http://localhost:" + (process.env.PORT ?? 3000)));
