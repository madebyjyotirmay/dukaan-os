import { createServer } from "vite";
import { schema, local } from "./engine.js";
const key = process.env.SARVAM_API_KEY;
async function sarvam(path, body) {
  const r = await fetch("https://api.sarvam.ai/" + path, {
    method: "POST",
    headers: {
      "api-subscription-key": key,
      ...(typeof body === "string"
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body,
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw Error("Sarvam returned " + r.status);
  return r.json();
}
const app = await createServer({
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  plugins: [
    {
      name: "dukaan",
      configureServer(server) {
        server.middlewares.use("/api", async (req, res) => {
          res.setHeader("Content-Type", "application/json");
          const send = (x) => res.end(JSON.stringify(x));
          try {
            if (req.url === "/mode") return send({ live: !!key });
            if (
              req.method !== "POST" ||
              req.headers["x-dukaan"] !== "1" ||
              (req.headers.origin &&
                req.headers.origin !== "http://127.0.0.1:5173")
            )
              throw Error();
            let chunks = [],
              size = 0;
            for await (const c of req) {
              if ((size += c.length) > 3000000) throw Error();
              chunks.push(c);
            }
            const bytes = Buffer.concat(chunks);
            if (req.url === "/voice" && key) {
              const form = new FormData();
              const mp4 = req.headers["content-type"]?.includes("mp4");
              form.set(
                "file",
                new Blob([bytes], { type: mp4 ? "audio/mp4" : "audio/webm" }),
                mp4 ? "voice.m4a" : "voice.webm",
              );
              form.set("model", "saaras:v4");
              form.set("mode", "transcribe");
              return send({
                text: (await sarvam("speech-to-text", form)).transcript,
              });
            }
            if (req.url !== "/plan") throw Error();
            const { text, state } = JSON.parse(bytes.toString());
            const current = schema.parse(state);
            if (typeof text !== "string" || !text.trim() || text.length > 500)
              throw Error();
            if (!key) return send(local(text, current));
            const result = await sarvam(
              "v2/chat/completions",
              JSON.stringify({
                model: "sarvam-105b",
                max_tokens: 1400,
                response_format: { type: "json_object" },
                messages: [
                  {
                    role: "system",
                    content:
                      'Compose a mithai shop workspace. Return JSON only {"kg":40,"views":["Mix","Margin"]}. kg is total khoya in whole kg 1-100. Keep current kg unless changed. Choose ordered unique blocks: Sales (yesterday), Stock (khoya), Mix (allocation sliders), Margin (projected contribution), Order (khoya shortage purchase draft). Preserve relevant blocks for follow-ups. No transactions. For unsupported requests return {}.',
                  },
                  { role: "user", content: JSON.stringify({ current, text }) },
                ],
              }),
            );
            send(schema.parse(JSON.parse(result.choices[0].message.content)));
          } catch (e) {
            res.statusCode = 400;
            send({
              error: e.message.startsWith("Sarvam returned")
                ? e.message
                : "Could not process that. Try a plan with 1–100 kg, stock, sales or an order.",
            });
          }
        });
      },
    },
  ],
});
await app.listen();
app.printUrls();
