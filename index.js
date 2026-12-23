import http from "node:http";

const PORT = Number(process.env.PORT || 8080);
const API_KEY = process.env.ELEVENLABS_API_KEY;

const VOICES = {
  ar: process.env.ARABIC_VOICE_ID || "9PfjTmxnWpKz0dwWbaa1",
  sw: process.env.SWAHILI_VOICE_ID || "NNTtrISJmI6dACOueZvr"
};

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204).end();
    return;
  }

  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", service: "Sahih Bukhari Voice Server" }));
    return;
  }

  if (req.method !== "POST" || req.url !== "/tts") {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  if (!API_KEY) {
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "AI voice service is not configured" }));
    return;
  }

  try {
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 30000) {
        res.writeHead(413, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Request too large" }));
        return;
      }
    }

    const input = JSON.parse(body || "{}");
    const language = input.language;
    const text = typeof input.text === "string" ? input.text.trim() : "";

    if (!["ar", "sw"].includes(language) || !text || text.length > 5000) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Provide language ar/sw and text up to 5000 characters" }));
      return;
    }

    const voiceId = VOICES[language];
    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_v3",
          language_code: language
        })
      }
    );

    if (!upstream.ok) {
      const detail = await upstream.text();
      res.writeHead(upstream.status, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Voice provider request failed", detail }));
      return;
    }

    const audio = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(200, {
      "Content-Type": "audio/mpeg",
      "Content-Length": audio.length,
      "Cache-Control": "no-store"
    });
    res.end(audio);
  } catch {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Invalid request" }));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Sahih Bukhari voice server listening on port ${PORT}`);
});
