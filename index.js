import http from "http";
import { EdgeTTS } from "node-edge-tts";

const PORT = process.env.PORT || 10000;

const VOICES = {
  ar: { voice: "ar-SA-ZariyahNeural", lang: "ar-SA" },
  sw: { voice: "sw-TZ-RehemaNeural", lang: "sw-TZ" }
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    ...CORS,
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url || "/", "http://localhost").pathname;
  console.log(`Request: ${req.method} ${pathname}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS);
    return res.end();
  }

  if (req.method === "GET" && (pathname === "/" || pathname === "/health")) {
    return sendJson(res, 200, {
      status: "ok",
      service: "Sahih Bukhari Voice Server",
      provider: "Microsoft Edge neural voices",
      voices: {
        ar: VOICES.ar.voice,
        sw: VOICES.sw.voice
      }
    });
  }

  if (req.method === "POST" && pathname === "/tts") {
    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 250000) {
          return sendJson(res, 413, { error: "Request is too large" });
        }
      }

      let payload;
      try {
        payload = JSON.parse(body || "{}");
      } catch {
        return sendJson(res, 400, { error: "Invalid JSON request" });
      }

      const { text, language } = payload;
      if (typeof text !== "string" || !text.trim() ||
          !Object.hasOwn(VOICES, language) || text.length > 5000) {
        return sendJson(res, 400, { error: "Invalid text or language" });
      }

      const selected = VOICES[language];
      const tts = new EdgeTTS({
        voice: selected.voice,
        lang: selected.lang,
        outputFormat: "audio-24khz-96kbitrate-mono-mp3",
        timeout: 30000
      });

      const chunks = [];
      for await (const chunk of tts.streamAudio(text.trim())) {
        if (Buffer.isBuffer(chunk)) chunks.push(chunk);
      }

      const audio = Buffer.concat(chunks);
      if (!audio.length) {
        throw new Error("The speech provider returned empty audio");
      }

      console.log(`Voice generated: language=${language}, voice=${selected.voice}, bytes=${audio.length}`);
      res.writeHead(200, {
        ...CORS,
        "Content-Type": "audio/mpeg",
        "Content-Length": audio.length,
        "Cache-Control": "no-store"
      });
      return res.end(audio);
    } catch (error) {
      console.error("TTS request error:", error?.stack || error);
      if (!res.headersSent) {
        return sendJson(res, 502, {
          error: "Voice generation failed",
          detail: String(error?.message || error).slice(0, 300)
        });
      }
      return res.destroy(error);
    }
  }

  return sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Sahih Bukhari voice server listening on port ${PORT}`);
});
