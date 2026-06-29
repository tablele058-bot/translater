const GROQ_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const TEXT_URLS = [
  import.meta.env.VITE_URL1,
  import.meta.env.VITE_URL2,
  import.meta.env.VITE_URL3,
  import.meta.env.VITE_URL4,
].filter(Boolean);

let rrIndex = 0;
const deadUrls = new Set();

function pickUrl() {
  const alive = TEXT_URLS.filter(u => !deadUrls.has(u));
  if (alive.length === 0) {
    deadUrls.clear();
    rrIndex = 0;
    return TEXT_URLS[0];
  }
  const idx = rrIndex % alive.length;
  rrIndex++;
  return alive[idx];
}

const MAX_CONCURRENT = 16;
let inFlight = 0;
const requestQueue = [];
let draining = false;

function enqueue(fn) {
  return new Promise((resolve, reject) => {
    requestQueue.push({ fn, resolve, reject });
    if (!draining) drain();
  });
}

async function drain() {
  draining = true;
  while (requestQueue.length > 0) {
    if (inFlight >= MAX_CONCURRENT) {
      await new Promise(r => setTimeout(r, 100));
      continue;
    }
    const { fn, resolve, reject } = requestQueue.shift();
    inFlight++;
    fn().then(resolve, reject).finally(() => { inFlight--; });
  }
  draining = false;
}

async function fetchJson(url, path, method = 'POST', body = null) {
  const res = await fetch(url + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function translateViaGroq(text, tgtDisplay) {
  if (!GROQ_KEY) throw new Error("No Groq key");
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${GROQ_KEY}` },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: `Translate to ${tgtDisplay}. ONLY reply with the translated text:\n\n${text}` }],
      temperature: 0.3,
    }),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content?.trim() || text;
}

async function translateOne(baseUrl, text, src, tgt) {
  const body = JSON.stringify({ data: [text, src, tgt] });
  const json = await fetchJson(baseUrl, '/gradio_api/call/translate', 'POST', body);
  if (json.data) return String(json.data[0]);
  if (json.event_id) {
    const sseRes = await fetch(baseUrl + '/gradio_api/call/translate/' + json.event_id);
    if (!sseRes.ok) throw new Error(`SSE ${sseRes.status}`);
    const raw = await sseRes.text();
    const lines = raw.split('\n').filter(l => l.startsWith('data: '));
    const last = lines[lines.length - 1];
    if (last) {
      try { return String(JSON.parse(last.slice(6))[0]); }
      catch { return raw; }
    }
  }
  throw new Error('Empty result');
}

async function translate(text, src, tgt) {
  return enqueue(async () => {
    for (let attempt = 0; attempt < TEXT_URLS.length; attempt++) {
      const baseUrl = pickUrl();
      try {
        return await translateOne(baseUrl, text, src, tgt);
      } catch {
        deadUrls.add(baseUrl);
      }
    }
    if (GROQ_KEY) return translateViaGroq(text, tgt);
    throw new Error("All backends failed");
  });
}

const VOICE_URL = import.meta.env.VITE_VOICE_URL;

function parseVoiceResult(data) {
  if (!Array.isArray(data) || data.length < 3) return null;
  const text = String(data[0] || "");
  const trans = String(data[1] || "");
  const audio = data[2];
  const path = typeof audio === "string" ? audio : audio?.path || audio?.name || audio?.url || null;
  return { transcription: text, translation: trans, audioPath: path };
}

async function uploadAudio(blob) {
  const fd = new FormData();
  const ext = blob.type.includes("webm") ? "webm" : blob.type.includes("mp4") ? "mp4" : "wav";
  fd.append("files", blob, `audio.${ext}`);
  const res = await fetch(VOICE_URL + "/gradio_api/upload", { method: "POST", body: fd });
  if (!res.ok) throw new Error("Upload failed: " + res.status);
  const paths = await res.json();
  return Array.isArray(paths) ? paths[0] : paths;
}

async function processVoice(audioBlob, targetLang) {
  if (!VOICE_URL) throw new Error("Voice backend not configured");
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 120000);
    try {
      const filePath = await uploadAudio(audioBlob);
      const body = JSON.stringify({ data: [filePath, targetLang] });
      const res = await fetch(VOICE_URL + "/gradio_api/call/process_voice", {
        method: "POST", headers: { "Content-Type": "application/json" }, body, signal: ac.signal,
      });
      if (!res.ok) throw new Error("Voice HTTP " + res.status);
      const json = await res.json();

      function handleResult(result) {
        if (!result) return null;
        if (result.transcription.startsWith("Error:")) throw new Error(result.transcription);
        const audioUrl = result.audioPath
          ? (result.audioPath.startsWith("http") ? result.audioPath : VOICE_URL + "/gradio_api/file/" + result.audioPath)
          : null;
        return { transcription: result.transcription, translation: result.translation, audioUrl };
      }

      if (json.data) { const h = handleResult(parseVoiceResult(json.data)); if (h) return h; }
      if (json.event_id) {
        const sseRes = await fetch(VOICE_URL + "/gradio_api/call/process_voice/" + json.event_id, { signal: ac.signal });
        if (!sseRes.ok) throw new Error("SSE " + sseRes.status);
        const raw = await sseRes.text();
        const lines = raw.split("\n");
        let lastResult = null;
        for (let i = 0; i < lines.length; i++) {
          if (lines[i] === "event: error") {
            const nextData = lines[i + 1];
            const msg = nextData && nextData.startsWith("data: ") ? nextData.slice(6) : "Backend error";
            throw new Error(msg === "null" || msg === '"null"' ? "Backend error" : msg);
          }
          if (lines[i].startsWith("data: ")) {
            try { const p = JSON.parse(lines[i].slice(6)); const r = parseVoiceResult(p); if (r) lastResult = r; } catch {}
          }
        }
        if (lastResult) { const h = handleResult(lastResult); if (h) return h; }
        throw new Error("No result from backend");
      }
      throw new Error("Bad API response");
    } catch (err) {
      lastErr = err;
      if (err.name === "AbortError") lastErr = new Error("Request timed out");
    } finally { clearTimeout(timer); }
  }
  throw lastErr;
}

export { translate, processVoice };