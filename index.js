
import http from "http";

const PORT = process.env.PORT || 10000;
const API_KEY = process.env.ELEVENLABS_API_KEY;

const VOICES = {
  ar: process.env.ARABIC_VOICE_ID || "9PfjTmxnWpKz0dwWbaa1",
  sw: process.env.SWAHILI_VOICE_ID || "NNTtrISJmI6dACOueZvr"
};

const sendJson = (res, status, data) => {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
};

const server = http.createServer(async (req, res) => {
  const pathname = new URL(
    req.url || "/",
    "http://localhost"
  ).pathname;

  console.log(`Request: ${req.method} ${pathname}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    return res.end();
  }

  // Health check
  if (req.method === "GET" &&
      (pathname === "/" || pathname === "/health")) {
    return sendJson(res, 200, {
      status: "ok",
      service: "Sahih Bukhari Voice Server",
      apiKeyConfigured: Boolean(API_KEY)
    });
  }

  // AI Voice endpoint
  if (req.method === "POST" && pathname === "/tts") {
    try {
      if (!API_KEY) {
        console.error("ERROR: ELEVENLABS_API_KEY is missing");
        return sendJson(res, 503, {
          error: "AI voice service is not configured"
        });
      }

      let body = "";
      for await (const chunk of req) {
        body += chunk;
      }

      const { text, language } = JSON.parse(body || "{}");

      if (!text || typeof text !== "string" ||
          !["ar", "sw"].includes(language) ||
          text.length > 5000) {
        return sendJson(res, 400, {
          error: "Invalid text or language"
        });
      }

      const voiceId = VOICES[language];

      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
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

      if (!response.ok) {
        const detail = await response.text();
        console.error(
          `ElevenLabs error: HTTP ${response.status}: ${detail.slice(0, 500)}`
        );

        return sendJson(res, response.status, {
          error: "Voice provider request failed",
          detail: detail.slice(0, 500)
        });
      }

      const audio = Buffer.from(await response.arrayBuffer());

      console.log(
        `Voice generated: language=${language}, bytes=${audio.length}`
      );

      res.writeHead(200, {
        "Content-Type": "audio/mpeg",
        "Content-Length": audio.length,
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store"
      });

      return res.end(audio);

    } catch (error) {
      console.error("TTS request error:", error.message);

      return sendJson(res, 400, {
        error: "Invalid request",
        detail: error.message
      });
    }
  }

  return sendJson(res, 404, {
    error: "Not found"
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Sahih Bukhari voice server listening on port ${PORT}`);
});
