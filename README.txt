SAHIH BUKHARI VOICE SERVER

This small Node.js server connects the Android app to ElevenLabs.
It keeps the ElevenLabs API key on the server (never put it in the Android app).

Files:
- index.js
- package.json

Render setup:
- Runtime / Language: Node
- Build command: npm install
- Start command: npm start
- Root directory: leave blank
- Environment variables:
  ELEVENLABS_API_KEY = your private ElevenLabs API key
  ARABIC_VOICE_ID = 9PfjTmxnWpKz0dwWbaa1
  SWAHILI_VOICE_ID = NNTtrISJmI6dACOueZvr

After deployment, open the service URL. It should display:
{"status":"ok","service":"Sahih Bukhari Voice Server"}

The app's server URL setting should use the base URL only, without /tts.
