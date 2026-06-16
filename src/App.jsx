import { useState, useCallback, useRef, useEffect } from "react";
import { Client } from "@gradio/client";

const SPACE = "reddybhai9989/local-translation-engine";

const LANGUAGES = [
  "Acehnese (Arabic)", "Acehnese (Latin)", "Afrikaans", "Akan",
  "Albanian", "Amharic", "Arabic (Egyptian)", "Arabic (Levantine S.)",
  "Arabic (Mesopotamian)", "Arabic (Moroccan)", "Arabic (N. Levantine)",
  "Arabic (Najdi)", "Arabic (S. Levantine)", "Arabic (Standard)",
  "Arabic (Tunisian)", "Armenian", "Assamese", "Asturian", "Awadhi",
  "Aymara (Central)", "Azerbaijani (North)", "Bambara", "Banjar (Arabic)",
  "Banjar (Latin)", "Bashkir", "Basque", "Batak Toba", "Belarusian",
  "Bengali", "Bhojpuri", "Bodo", "Bosnian", "Buginese", "Bulgarian",
  "Burmese", "Catalan", "Cebuano", "Central Kanuri (Arabic)",
  "Central Kanuri (Latin)", "Chechen", "Chhattisgarhi",
  "Chinese (Simplified)", "Chinese (Traditional)", "Chuvash", "Croatian",
  "Czech", "Danish", "Dhivehi (Maldivian)", "Dinka (Northeastern)",
  "Dogri", "Dutch", "English", "Esperanto", "Estonian", "Ewe",
  "Faroese", "Finnish", "Fon", "French", "Galician", "Georgian",
  "German", "Guarani", "Gujarati", "Haitian Creole", "Hausa", "Hebrew",
  "Hindi", "Hungarian", "Icelandic", "Igbo", "Ilocano", "Indonesian",
  "Irish", "Italian", "Japanese", "Javanese", "Kabyle", "Kannada",
  "Kashmiri (Arabic)", "Kashmiri (Devanagari)", "Kazakh", "Khmer",
  "Kinyarwanda", "Kirundi", "Konkani", "Korean", "Kurdish (Kurmanji)",
  "Kurdish (Sorani)", "Kyrgyz", "Lao", "Latin", "Latvian", "Ligurian",
  "Lingala", "Lithuanian", "Luba-Kasai", "Luganda", "Luxembourgish",
  "Macedonian", "Magahi", "Maithili", "Malagasy", "Malay", "Malayalam",
  "Maltese", "Manipuri (Meitei)", "Marathi", "Minangkabau (Arabic)",
  "Minangkabau (Latin)", "Mongolian (Cyrillic)", "Mossi",
  "Ndebele (South)", "Nepali", "Northern Sotho", "Norwegian (Bokmal)",
  "Norwegian (Nynorsk)", "Nuer", "Occitan", "Odia", "Oromo",
  "Pangasinan", "Papiamento (Aruba)", "Pashto (Southern)", "Persian",
  "Polish", "Portuguese", "Punjabi (Gurmukhi)", "Quechua (Ayacucho)",
  "Romanian", "Russian", "Sanskrit", "Santali", "Sardinian",
  "Scottish Gaelic", "Serbian", "Shona", "Sicilian", "Sindhi (Arabic)",
  "Sinhala", "Slovak", "Slovenian", "Somali", "Sotho (Southern)",
  "Spanish", "Sundanese", "Swahili", "Swati", "Swedish",
  "Tagalog (Filipino)", "Tajik", "Tamil", "Tamasheq (Latin)",
  "Tamasheq (Tifinagh)", "Tatar", "Telugu", "Thai", "Tibetan",
  "Tigrinya", "Tok Pisin", "Tsonga", "Tswana", "Turkish", "Turkmen",
  "Twi", "Ukrainian", "Urdu", "Uzbek (Latin)", "Venetian", "Venda",
  "Vietnamese", "Waray", "Welsh", "Wolof", "Xhosa", "Yoruba", "Zulu",
];

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

function Spinner() {
  return (
    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }, [text]);
  return (
    <button onClick={copy} disabled={!text}
      className="p-1.5 rounded-lg transition-all cursor-pointer text-slate-500 hover:text-emerald-400 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
      title="Copy"
    >
      {copied ? (
        <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
        </svg>
      )}
    </button>
  );
}

function ClearButton({ onClick }) {
  return (
    <button onClick={onClick}
      className="p-1.5 rounded-lg transition-all cursor-pointer text-slate-500 hover:text-red-400 hover:bg-slate-800"
      title="Clear"
    >
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    </button>
  );
}

function Dropdown({ value, onChange, options, label }) {
  return (
    <div className="relative flex-1">
      <select value={value} onChange={onChange}
        className="w-full appearance-none bg-slate-900 border border-slate-800 text-slate-300 text-sm rounded-lg px-4 py-2.5 pr-10 outline-none transition-colors hover:border-slate-700 focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
      <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  );
}

function App() {
  const [inputText, setInputText] = useState("");
  const [sourceLanguage, setSourceLanguage] = useState("Auto-Detect");
  const [targetLanguage, setTargetLanguage] = useState("Telugu");
  const [outputText, setOutputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recording, setRecording] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const clientRef = useRef(null);
  const recognitionRef = useRef(null);
  const speakingRef = useRef(false);

  useEffect(() => {
    Client.connect(SPACE).then((c) => { clientRef.current = c; }).catch(() => {});
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener("voiceschanged", () => {}, { once: true });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      window.speechSynthesis.cancel();
    };
  }, []);

  const translate = useCallback(async () => {
    const text = inputText.trim();
    if (!text || !clientRef.current) return;

    setLoading(true);
    setError(null);
    setOutputText("");

    try {
      const res = await clientRef.current.predict("/translate", [
        text,
        sourceLanguage,
        targetLanguage,
      ]);
      let raw = res?.data?.[0];
      if (raw) {
        raw = String(raw);
        const autoMatch = raw.match(/\[Auto-detected: ([^\]]+)\]/);
        if (autoMatch && sourceLanguage === "Auto-Detect") {
          const detected = autoMatch[1].split("→")[0].trim();
          setSourceLanguage(detected);
        }
        raw = raw.replace(/\n*\[Auto-detected:[^\]]*\]\s*$/, "");
        if (raw.trim()) {
          setOutputText(raw);
        } else {
          setError("Translation returned empty result. Try a different language pair.");
        }
      }
    } catch (err) {
      if (err.message?.includes("Failed to fetch") || err.message?.includes("NetworkError")) {
        setError("Network error. Unable to reach the translation server.");
      } else if (err.message) {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [inputText, sourceLanguage, targetLanguage]);

  const clear = useCallback(() => {
    setInputText("");
    setOutputText("");
    setError(null);
  }, []);

  const keyDown = useCallback((e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      translate();
    }
  }, [translate]);

  const startRecording = useCallback(() => {
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }
    if (recording) {
      recognitionRef.current?.stop();
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = navigator.language;
      recognition.interimResults = true;
      recognition.continuous = true;
      recognitionRef.current = recognition;

      let finalTranscript = "";
      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + " ";
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        setInputText((finalTranscript + interim).trim());
      };

      recognition.onerror = (e) => {
        if (e.error === "not-allowed") setError("Microphone access denied. Please allow microphone permissions.");
        setRecording(false);
      };
      recognition.onend = () => { setRecording(false); };

      recognition.start();
      setRecording(true);
      setError(null);
    } catch (e) {
      setError("Could not start microphone: " + e.message);
      setRecording(false);
    }
  }, [recording]);

  const speakOutput = useCallback(() => {
    if (!outputText || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(outputText);
    utterance.volume = 1;
    utterance.rate = 1;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) utterance.voice = voices.find(v => v.lang.startsWith("en")) || voices[0];
    utterance.onstart = () => { setSpeaking(true); speakingRef.current = true; };
    utterance.onend = () => { setSpeaking(false); speakingRef.current = false; };
    utterance.onerror = () => { setSpeaking(false); speakingRef.current = false; };
    window.speechSynthesis.speak(utterance);
  }, [outputText]);

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 font-sans antialiased">
      <div className="max-w-5xl mx-auto px-4 py-5 sm:px-6">
        {/* Header */}
        <header className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h12M9 3v2m0 4a4 4 0 100 8 4 4 0 000-8z" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-white">onlinetranslato — Universal Translator</h1>
              <p className="text-xs text-slate-500">NLLB-200 · 160+ languages · Auto-detect</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900">
            <div className={`w-2 h-2 rounded-full ${clientRef.current ? "bg-emerald-400" : "bg-slate-600"}`} />
            <span className={`text-xs font-medium ${clientRef.current ? "text-emerald-400" : "text-slate-500"}`}>
              {clientRef.current ? "Connected" : "Connecting..."}
            </span>
          </div>
        </header>

        {/* Language row */}
        <div className="flex items-center gap-3 mb-4 flex-wrap sm:flex-nowrap">
          <Dropdown value={sourceLanguage} onChange={(e) => setSourceLanguage(e.target.value)}
            options={["Auto-Detect", ...LANGUAGES]} label="Source" />
          <svg className="w-5 h-5 text-slate-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
          <Dropdown value={targetLanguage} onChange={(e) => setTargetLanguage(e.target.value)}
            options={LANGUAGES} label="Target" />
        </div>

        {/* Editor grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Input */}
          <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <span className="text-sm font-medium text-slate-400">Input Text</span>
              <div className="flex items-center gap-1">
                <button onClick={startRecording} disabled={!SpeechRecognition}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed
                    ${recording ? "bg-red-500/20 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.3)]" : "text-slate-500 hover:text-emerald-400 hover:bg-slate-800"}`}
                  title={recording ? "Stop recording" : "Record voice"}
                >
                  {recording ? (
                    <svg className="w-4 h-4 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="6" width="4" height="12" rx="1" /><rect x="14" y="6" width="4" height="12" rx="1" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m-4 0h8" />
                      <path d="M12 4a4 4 0 00-4 4v3a4 4 0 008 0V8a4 4 0 00-4-4z" />
                    </svg>
                  )}
                </button>
                <ClearButton onClick={clear} />
              </div>
            </div>
            <textarea value={inputText} onChange={(e) => setInputText(e.target.value)}
              onKeyDown={keyDown} disabled={loading}
              placeholder="Paste any text in any language — short or long paragraphs..."
              rows={8}
              className="flex-1 w-full resize-none bg-transparent px-4 py-3 text-sm sm:text-base text-white placeholder-slate-600 outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-800 bg-slate-950/50">
              <span className="text-xs text-slate-600">{inputText.length > 0 ? `${inputText.length} chars` : ""}</span>
              <div className="flex items-center gap-3">
                {recording && <span className="text-xs text-red-400 font-medium animate-pulse">Recording...</span>}
                <span className="text-xs text-slate-600 hidden sm:inline">Ctrl+Enter</span>
              </div>
            </div>
          </div>

          {/* Output */}
          <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <span className="text-sm font-medium text-slate-400">Translation</span>
              <div className="flex items-center gap-1">
                <button onClick={speakOutput} disabled={!outputText}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed
                    ${speaking ? "text-emerald-400 bg-emerald-500/20 shadow-[0_0_12px_rgba(52,211,153,0.3)]" : "text-slate-500 hover:text-emerald-400 hover:bg-slate-800"}`}
                  title={speaking ? "Playing..." : "Read aloud"}
                >
                  {speaking ? (
                    <svg className="w-4 h-4 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0014 8.5v7a4.49 4.49 0 002.5-3.5z" />
                      <path d="M17.5 3a9.5 9.5 0 010 18" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                    </svg>
                  )}
                </button>
                <CopyButton text={outputText} />
              </div>
            </div>
            <div className="flex-1 relative min-h-[220px]">
              {loading ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                  <Spinner />
                  <p className="text-sm text-emerald-400 font-medium">Translating...</p>
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                  <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center">
                    <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                  <p className="text-sm text-slate-400 max-w-xs">{error}</p>
                  <button onClick={translate}
                    className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors cursor-pointer"
                  >Retry</button>
                </div>
              ) : (
                <textarea value={outputText} readOnly
                  placeholder="Translation will appear here..."
                  rows={8}
                  className="flex-1 w-full resize-none bg-transparent px-4 py-3 text-sm sm:text-base text-white placeholder-slate-600 outline-none cursor-default"
                />
              )}
            </div>
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-800 bg-slate-950/50">
              <span className="text-xs text-slate-600">{outputText.length > 0 ? `${outputText.length} chars` : ""}</span>
            </div>
          </div>
        </div>

        {/* Translate */}
        <div className="mt-5 flex justify-center">
          <button onClick={translate} disabled={loading || !inputText.trim() || !clientRef.current}
            className="w-full sm:w-auto px-10 py-3 rounded-lg font-semibold text-sm text-white
              bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400
              shadow-lg shadow-emerald-500/20
              disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-600 disabled:shadow-none
              disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98]
              flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? <><Spinner /> Translating...</> : "Translate"}
          </button>
        </div>

        {/* Footer */}
        <footer className="mt-8 pt-4 border-t border-slate-800/40 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-slate-700">
            onlinetranslato &middot; NLLB-200 &middot;{" "}
            <a href="https://huggingface.co/spaces/reddybhai9989/local-translation-engine"
              target="_blank" rel="noopener noreferrer"
              className="text-slate-600 hover:text-emerald-400 transition-colors"
            >huggingface.co/spaces</a>
          </p>
          <p className="text-xs text-slate-700">{LANGUAGES.length} languages</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
