import http from "http";
import { EdgeTTS } from "node-edge-tts";

const PORT = process.env.PORT || 10000;

const ARABIC_VOICES = [
  { id: "ar-SA-ZariyahNeural", name: "Zariyah", country: "Saudi Arabia", gender: "Female", lang: "ar-SA" },
  { id: "ar-SA-HamedNeural", name: "Hamed", country: "Saudi Arabia", gender: "Male", lang: "ar-SA" },
  { id: "ar-EG-SalmaNeural", name: "Salma", country: "Egypt", gender: "Female", lang: "ar-EG" },
  { id: "ar-EG-ShakirNeural", name: "Shakir", country: "Egypt", gender: "Male", lang: "ar-EG" },
  { id: "ar-AE-FatimaNeural", name: "Fatima", country: "United Arab Emirates", gender: "Female", lang: "ar-AE" },
  { id: "ar-AE-HamdanNeural", name: "Hamdan", country: "United Arab Emirates", gender: "Male", lang: "ar-AE" },
  { id: "ar-BH-LailaNeural", name: "Laila", country: "Bahrain", gender: "Female", lang: "ar-BH" },
  { id: "ar-BH-AliNeural", name: "Ali", country: "Bahrain", gender: "Male", lang: "ar-BH" },
  { id: "ar-DZ-AminaNeural", name: "Amina", country: "Algeria", gender: "Female", lang: "ar-DZ" },
  { id: "ar-DZ-IsmaelNeural", name: "Ismael", country: "Algeria", gender: "Male", lang: "ar-DZ" },
  { id: "ar-OM-AyshaNeural", name: "Aysha", country: "Oman", gender: "Female", lang: "ar-OM" },
  { id: "ar-OM-AbdullahNeural", name: "Abdullah", country: "Oman", gender: "Male", lang: "ar-OM" },
  { id: "ar-QA-AmalNeural", name: "Amal", country: "Qatar", gender: "Female", lang: "ar-QA" },
  { id: "ar-QA-MoazNeural", name: "Moaz", country: "Qatar", gender: "Male", lang: "ar-QA" },
  { id: "ar-JO-SanaNeural", name: "Sana", country: "Jordan", gender: "Female", lang: "ar-JO" },
  { id: "ar-JO-TaimNeural", name: "Taim", country: "Jordan", gender: "Male", lang: "ar-JO" },
  { id: "ar-KW-NouraNeural", name: "Noura", country: "Kuwait", gender: "Female", lang: "ar-KW" },
  { id: "ar-KW-FahedNeural", name: "Fahed", country: "Kuwait", gender: "Male", lang: "ar-KW" },
  { id: "ar-LB-LaylaNeural", name: "Layla", country: "Lebanon", gender: "Female", lang: "ar-LB" },
  { id: "ar-LB-RamiNeural", name: "Rami", country: "Lebanon", gender: "Male", lang: "ar-LB" },
  { id: "ar-LY-ImanNeural", name: "Iman", country: "Libya", gender: "Female", lang: "ar-LY" },
  { id: "ar-LY-OmarNeural", name: "Omar", country: "Libya", gender: "Male", lang: "ar-LY" },
  { id: "ar-MA-MounaNeural", name: "Mouna", country: "Morocco", gender: "Female", lang: "ar-MA" },
  { id: "ar-MA-JamalNeural", name: "Jamal", country: "Morocco", gender: "Male", lang: "ar-MA" },
  { id: "ar-SY-AmanyNeural", name: "Amany", country: "Syria", gender: "Female", lang: "ar-SY" },
  { id: "ar-SY-LaithNeural", name: "Laith", country: "Syria", gender: "Male", lang: "ar-SY" },
  { id: "ar-TN-ReemNeural", name: "Reem", country: "Tunisia", gender: "Female", lang: "ar-TN" },
  { id: "ar-TN-HediNeural", name: "Hedi", country: "Tunisia", gender: "Male", lang: "ar-TN" },
  { id: "ar-YE-MaryamNeural", name: "Maryam", country: "Yemen", gender: "Female", lang: "ar-YE" },
  { id: "ar-YE-SalehNeural", name: "Saleh", country: "Yemen", gender: "Male", lang: "ar-YE" }
];

const VOICE_BY_ID = new Map(ARABIC_VOICES.map((voice) => [voice.id, voice]));
const DEFAULT_ARABIC_VOICE = "ar-SA-ZariyahNeural";
const SWAHILI_VOICE = { voice: "sw-TZ-RehemaNeural", lang: "sw-TZ" };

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
      defaultArabicVoice: DEFAULT_ARABIC_VOICE,
      swahiliVoice: SWAHILI_VOICE.voice,
      arabicVoices: ARABIC_VOICES
    });
  }

  if (req.method === "GET" && pathname === "/voices") {
    return sendJson(res, 200, {
      arabic: ARABIC_VOICES,
      swahili: [{ id: SWAHILI_VOICE.voice, name: "Rehema", country: "Tanzania", gender: "Female" }]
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

      const { text, language, voiceId } = payload;
      if (typeof text !== "string" || !text.trim() ||
          !["ar", "sw"].includes(language) || text.length > 5000) {
        return sendJson(res, 400, { error: "Invalid text or language" });
      }

      let selected;
      if (language === "sw") {
        selected = SWAHILI_VOICE;
      } else {
        selected = VOICE_BY_ID.get(voiceId || DEFAULT_ARABIC_VOICE);
        if (!selected) {
          return sendJson(res, 400, { error: "Unsupported Arabic voice ID" });
        }
      }

      const tts = new EdgeTTS({
        voice: selected.voice || selected.id,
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

      const actualVoice = selected.voice || selected.id;
      console.log(`Voice generated: language=${language}, voice=${actualVoice}, bytes=${audio.length}`);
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
