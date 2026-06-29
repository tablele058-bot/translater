import { useState, useCallback, useRef, useEffect } from "react";
import { useTextToSpeech } from "../useTextToSpeech";
import { LANGUAGES, getLocale, getSpeechLang } from "../languages";
import { loadHistory, saveHistory, loadFavorites, saveFavorites } from "../storage";
import { IconMic, IconCopy, IconVolume, IconTrash, IconSwap, IconSun, IconMoon, IconClose, IconMenu, IconVoice } from "../icons";
import { Spinner } from "../components/Spinner";
import { AudioMeter } from "../components/AudioMeter";
import { SearchableSelect } from "../components/SearchableSelect";
import { Sidebar } from "../components/Sidebar";

import { translate as doTranslate } from "../translator";

const SPEECH_SUPPORTED = !!(window.SpeechRecognition || window.webkitSpeechRecognition);

export default function Home({ dark, setDark, user, signOut, navigate, route }) {
  const [history, setHistory] = useState("");
  const [interim, setInterim] = useState("");
  const [sourceLanguage, setSourceLanguage] = useState("Auto-Detect");
  const [targetLanguage, setTargetLanguage] = useState("Telugu");
  const [outputText, setOutputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recording, setRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [storedHistory, setStoredHistory] = useState(loadHistory);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  const [srcSearch, setSrcSearch] = useState("");
  const [tgtSearch, setTgtSearch] = useState("");

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const handler = (e) => {
      setIsDesktop(e.matches);
      if (!e.matches) setSidebarOpen(false);
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const micStreamRef = useRef(null);
  const analyserStreamRef = useRef(null);
  const recognitionRef = useRef(null);
  const recordingRef = useRef(false);
  const audioRef = useRef(null);

  const displayText = history + (interim ? " " + interim : "");
  const connected = true;
  const favSet = new Set(favorites);
  const favItems = storedHistory.filter(e => favSet.has(e.id));
  const recentItems = storedHistory.filter(e => !favSet.has(e.id));

  const { speak: speakTTS, speaking } = useTextToSpeech();

  const speakOutput = useCallback(() => {
    speakTTS(outputText, getLocale(targetLanguage));
  }, [outputText, targetLanguage, speakTTS]);

  const [copied, setCopied] = useState(false);
  const copyText = useCallback(async (text) => {
    if (!text) return;
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  }, []);

  const translate = useCallback(async () => {
    const text = (history + (interim ? " " + interim : "")).trim();
    if (!text) return;
    setLoading(true);
    setError(null);
    try {
      const result = await doTranslate(text, sourceLanguage, targetLanguage);
      if (result?.trim()) {
        const cleaned = String(result).replace(/<unk>\s*/g, "").replace(/\n*\[(?:Auto-)?[Dd]etected:[^\]]*\]\s*/g, "").trim();
        setOutputText(cleaned);
        const entry = { id: Date.now(), ts: Date.now(), src: sourceLanguage, tgt: targetLanguage, input: text, output: cleaned };
        setStoredHistory(prev => { const u = [entry, ...prev].slice(0, 200); saveHistory(u); return u; });
      } else {
        setError("Empty translation result");
      }
    } catch (err) {
      setError(err.message || "Translation failed");
    } finally {
      setLoading(false);
    }
  }, [history, interim, sourceLanguage, targetLanguage]);

  const swapLanguages = useCallback(() => {
    if (sourceLanguage === "Auto-Detect") return;
    setSourceLanguage(targetLanguage);
    setTargetLanguage(sourceLanguage);
  }, [sourceLanguage, targetLanguage]);

  const clear = useCallback(() => {
    setHistory(""); setInterim(""); setOutputText(""); setError(null);
  }, []);

  const keyDown = useCallback((e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); translate(); }
  }, [translate]);

  const toggleRecording = useCallback(() => {
    if (recording) {
      recognitionRef.current?.stop();
      recordingRef.current = false;
      setRecording(false);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (analyserStreamRef.current) { analyserStreamRef.current.getTracks().forEach(t => t.stop()); analyserStreamRef.current = null; }
      if (audioContextRef.current) { audioContextRef.current.close(); audioContextRef.current = null; }
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError("Speech recognition not supported"); return; }
    try {
      const recognition = new SR();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = getSpeechLang(sourceLanguage === "Auto-Detect" ? "English" : sourceLanguage);
      recognitionRef.current = recognition;
      recordingRef.current = true;
      let final = "";
      recognition.onresult = (event) => {
        let tmp = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) final += event.results[i][0].transcript + " ";
          else tmp += event.results[i][0].transcript;
        }
        setHistory(final.trim()); setInterim(tmp);
      };
      recognition.onerror = (e) => { if (e.error === "not-allowed") setError("Microphone denied"); setRecording(false); recordingRef.current = false; };
      recognition.onend = () => { if (recordingRef.current) recognition.start(); else setRecording(false); };
      recognition.start();
      setRecording(true);
      setError(null);
      navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
        analyserStreamRef.current = stream;
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        audioContextRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        analyserRef.current = analyser;
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!recordingRef.current) return;
          analyser.getByteFrequencyData(data);
          setAudioLevel(Math.min(data.reduce((a, b) => a + b, 0) / data.length / 128, 1));
          animFrameRef.current = requestAnimationFrame(tick);
        };
        tick();
      }).catch(() => {});
    } catch (e) { setError("Microphone: " + e.message); setRecording(false); }
  }, [recording, sourceLanguage]);

  const toggleFavorite = useCallback((id) => {
    setFavorites(prev => { const n = prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]; saveFavorites(n); return n; });
  }, []);

  const loadHistoryItem = useCallback((item) => {
    setHistory(item.input || ""); setOutputText(item.output || ""); setSourceLanguage(item.src); setTargetLanguage(item.tgt); setInterim(""); setError(null);
  }, []);

  const deleteHistoryItem = useCallback((id) => {
    setStoredHistory(prev => { const u = prev.filter(e => e.id !== id); saveHistory(u); return u; });
    setFavorites(prev => { const n = prev.filter(f => f !== id); saveFavorites(n); return n; });
  }, []);

  return (
    <>
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        dark={dark}
        storedHistory={storedHistory}
        favItems={favItems}
        recentItems={recentItems}
        favSet={favSet}
        toggleFavorite={toggleFavorite}
        loadHistoryItem={loadHistoryItem}
        deleteHistoryItem={deleteHistoryItem}
        isDesktop={isDesktop}
      />
      <div className="flex-1 min-w-0 max-w-full">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6">

          {/* Header */}
          <header className="flex items-center justify-between mb-5 pb-4 border-b dark:border-white/25 border-slate-300">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(prev => !prev)}
                className={`p-2 -ml-2 rounded-xl transition-colors ${
                  dark ? "text-white/60 bg-white/[0.03] border border-white/25 hover:bg-white/10 hover:text-white" : "text-slate-500 border border-slate-300 hover:text-slate-700 hover:bg-slate-200"
                }`}
                title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
              >
                {sidebarOpen && isDesktop ? <IconClose /> : <IconMenu />}
              </button>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400/30 to-teal-400/30 backdrop-blur-xl border border-emerald-400/20 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h12M9 3v2m0 4a4 4 0 100 8 4 4 0 000-8z" />
                </svg>
              </div>
              <div className="hidden sm:block cursor-pointer" onClick={() => navigate("/")}>
                <h1 className="text-base font-semibold tracking-tight gradient-text">onlinetranslato</h1>
                <p className="text-[11px] dark:text-white/40 text-slate-400">{route === "/space" ? "Click to go back" : "160+ languages"}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setDark(!dark)}
                className={`p-2 rounded-xl transition-colors ${dark ? "text-white/60 bg-white/[0.03] border border-white/25 hover:bg-white/10 hover:text-amber-400" : "text-slate-500 border border-slate-300 hover:text-amber-500 hover:bg-slate-200"}`}
                title={dark ? "Light mode" : "Dark mode"}
              >{dark ? <IconSun /> : <IconMoon />}</button>
              <button onClick={() => navigate("/voice")}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  route === "/voice"
                    ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30 shadow-[0_0_12px_rgba(52,211,153,0.15)]"
                    : dark
                      ? "text-white/60 bg-white/[0.03] border border-white/25 hover:bg-white/10 hover:text-emerald-400"
                      : "text-slate-500 border border-slate-300 hover:text-emerald-500 hover:bg-slate-200"
                }`}
                title="Voice"
              >
                <IconVoice />
              </button>
              <button onClick={() => navigate("/space")}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  route === "/space"
                    ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30 shadow-[0_0_12px_rgba(52,211,153,0.15)]"
                    : dark
                      ? "text-white/60 bg-white/[0.03] border border-white/25 hover:bg-white/10 hover:text-emerald-400"
                      : "text-slate-500 border border-slate-300 hover:text-emerald-500 hover:bg-slate-200"
                }`}
                title="The Space"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="12" r="4" />
                  <line x1="12" y1="2" x2="12" y2="6" />
                  <line x1="12" y1="18" x2="12" y2="22" />
                  <line x1="2" y1="12" x2="6" y2="12" />
                  <line x1="18" y1="12" x2="22" y2="12" />
                </svg>
              </button>
              <span className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs ${
                dark ? "border-white/25 bg-white/[0.02] backdrop-blur-2xl" : "border-slate-300 bg-white"
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-white/20"}`} />
                <span className={connected ? "text-emerald-400 font-medium" : "dark:text-white/40 text-slate-400"}>{connected ? "Live" : "..."}</span>
              </span>
              {user && (
                <div className="relative">
                  <button onClick={() => setProfileOpen(p => !p)}
                    className="flex items-center gap-2 px-2 py-1 rounded-xl dark:bg-white/[0.03] bg-white border dark:border-white/25 border-slate-300 cursor-pointer hover:dark:bg-white/10 hover:bg-slate-100 transition-colors"
                  >
                    <img src={user.imageUrl} alt=""
                      className="w-7 h-7 rounded-full object-cover ring-2 dark:ring-emerald-400/40 ring-emerald-500/30"
                    />
                    <span className="text-xs dark:text-white/70 text-slate-600 hidden sm:inline max-w-[120px] truncate">
                      {user.primaryEmailAddress?.emailAddress || user.fullName}
                    </span>
                  </button>
                  {profileOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                      <div className={`absolute right-0 top-full mt-2 z-50 min-w-[180px] rounded-xl border p-1.5 shadow-2xl ${
                        dark ? "bg-[#0d0d1a] border-white/25 backdrop-blur-3xl" : "bg-white border-slate-300"
                      }`}>
                        <div className={`px-3 py-2 text-xs border-b mb-1 ${dark ? "text-white/40 border-white/25" : "text-slate-400 border-slate-300"}`}>
                          <p className="font-medium dark:text-white/80 text-slate-700 truncate">{user.fullName || "User"}</p>
                          <p className="truncate">{user.primaryEmailAddress?.emailAddress}</p>
                        </div>
                        <button onClick={() => { signOut(); setProfileOpen(false); }}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer ${
                            dark ? "text-white/70 hover:bg-white/10 hover:text-red-400" : "text-slate-600 hover:bg-slate-100 hover:text-red-500"
                          }`}
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                          Sign out
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* Language Selectors */}
          <div className="flex items-center gap-2 mb-5">
            <SearchableSelect value={sourceLanguage} onChange={setSourceLanguage}
              options={["Auto-Detect", ...LANGUAGES]} search={srcSearch} onSearchChange={setSrcSearch} />
            <button onClick={swapLanguages} disabled={sourceLanguage === "Auto-Detect"}
              className={`p-2.5 rounded-xl transition-colors shrink-0 disabled:opacity-30 disabled:cursor-not-allowed ${
                dark ? "text-white/60 bg-white/[0.03] border border-white/25 hover:bg-white/10 hover:text-emerald-400" : "text-slate-400 border border-slate-300 hover:text-emerald-500 hover:bg-slate-200"
              }`}
            ><IconSwap /></button>
            <SearchableSelect value={targetLanguage} onChange={setTargetLanguage}
              options={LANGUAGES} search={tgtSearch} onSearchChange={setTgtSearch} />
          </div>

          {/* Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

            {/* Input */}
            <div className={`flex flex-col rounded-xl border glass-sheen ${
              dark ? "border-white/25 bg-white/[0.01] backdrop-blur-3xl shadow-2xl shadow-black/40 glow-green" : "border-slate-300 bg-white/80"
            }`}>
              <div className={`flex items-center justify-between px-4 py-3 border-b ${dark ? "border-white/25" : "border-slate-300"}`}>
                <span className={`text-sm font-medium ${dark ? "text-white/50" : "text-slate-500"}`}>Input</span>
                <div className="flex items-center gap-1">
                  <button onClick={toggleRecording} disabled={!SPEECH_SUPPORTED || processing}
                    className={`p-2 rounded-xl transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                      recording ? "bg-red-500/20 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.3)]"
                        : dark ? "text-white/60 bg-white/[0.03] border border-white/25 hover:bg-white/10 hover:text-emerald-400"
                        : "text-slate-400 border border-slate-300 hover:text-emerald-500 hover:bg-slate-100"
                    }`}
                    title={!SPEECH_SUPPORTED ? "Requires Chrome/Edge" : recording ? "Stop" : "Record"}
                  >{processing ? <Spinner /> : <IconMic active={recording} />}</button>
                  <button onClick={clear}
                    className={`p-2 rounded-xl transition-all cursor-pointer ${
                      dark ? "text-white/60 bg-white/[0.03] border border-white/25 hover:bg-white/10 hover:text-red-400" : "text-slate-400 border border-slate-300 hover:text-red-500 hover:bg-slate-100"
                    }`}><IconTrash /></button>
                </div>
              </div>
              <div className="relative flex-1">
                <textarea value={displayText}
                  onChange={(e) => { if (recording) return; setHistory(e.target.value); setInterim(""); }}
                  onKeyDown={keyDown} disabled={loading}
                  placeholder={recording ? "Speak now..." : "Type or paste..."}
                  rows={8}
                  className={`relative w-full resize-none bg-transparent px-4 py-3 text-sm sm:text-base outline-none min-h-[200px] ${
                    recording ? "text-transparent caret-transparent"
                      : dark ? "text-white placeholder-white/30" : "text-slate-800 placeholder-slate-400"
                  }`}
                />
                {recording && (
                  <div className={`absolute inset-0 px-4 py-3 text-sm sm:text-base pointer-events-none whitespace-pre-wrap break-words min-h-[200px] ${
                    dark ? "text-white" : "text-slate-800"
                  }`}>
                    <span>{history}</span>
                    {interim && <span className="dark:text-white/40 text-slate-500 italic">{interim}</span>}
                    <span className="inline-block w-[2px] h-[1em] bg-emerald-400 ml-0.5 align-text-bottom animate-pulse" />
                  </div>
                )}
              </div>
              <div className={`flex items-center justify-between px-4 py-2.5 border-t ${
                dark ? "border-white/25 bg-black/30" : "border-slate-300 bg-slate-50/50"
              }`}>
                <div className="flex items-center gap-2">
                  <AudioMeter active={recording} level={audioLevel} />
                  <span className={`text-xs ${dark ? "text-white/30" : "text-slate-400"}`}>{displayText.length > 0 ? `${displayText.length} / 5000` : ""}</span>
                </div>
                <div className="flex items-center gap-3">
                  {recording && <span className="text-xs text-red-400 font-medium animate-pulse">Recording...</span>}
                  {error && !recording &&
                    <span className={`text-xs max-w-[280px] sm:max-w-none truncate sm:whitespace-normal sm:overflow-visible ${dark ? "text-red-400/80" : "text-red-500"}`}>{error}</span>}
                  <span className={`text-xs hidden sm:inline ${dark ? "text-white/30" : "text-slate-400"}`}>Ctrl+Enter</span>
                </div>
              </div>
            </div>

            {/* Output */}
            <div className={`flex flex-col rounded-xl border glass-sheen ${
              dark ? "border-white/25 bg-white/[0.01] backdrop-blur-3xl shadow-2xl shadow-black/40 glow-purple" : "border-slate-300 bg-white/80"
            }`}>
              <div className={`flex items-center justify-between px-4 py-3 border-b ${dark ? "border-white/25" : "border-slate-300"}`}>
                <span className={`text-sm font-medium ${dark ? "text-white/50" : "text-slate-500"}`}>Translation</span>
                <div className="flex items-center gap-1">
                  <div className="relative group">
                    <button onClick={speakOutput} disabled={!outputText}
                      className={`p-2 rounded-xl transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                        speaking ? "text-emerald-400 bg-emerald-500/20 shadow-[0_0_12px_rgba(52,211,153,0.3)]"
                          : dark ? "text-white/60 bg-white/[0.03] border border-white/25 hover:bg-white/10 hover:text-emerald-400"
                          : "text-slate-400 border border-slate-300 hover:text-emerald-500 hover:bg-slate-100"
                      }`}
                      title={speaking ? "Stop" : "Speak output"}
                    ><IconVolume active={speaking} /></button>
                    {speaking && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
                    )}
                  </div>
                  <button onClick={() => copyText(outputText)} disabled={!outputText}
                    className={`p-2 rounded-xl transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                      dark ? "text-white/60 bg-white/[0.03] border border-white/25 hover:bg-white/10 hover:text-emerald-400" : "text-slate-400 border border-slate-300 hover:text-emerald-500 hover:bg-slate-100"
                    }`}
                  ><IconCopy copied={copied} /></button>
                </div>
              </div>
              <div className="flex-1 relative min-h-[220px]">
                {loading ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <Spinner />
                    <p className="text-sm text-emerald-400 font-medium">Translating...</p>
                  </div>
                ) : error && !outputText ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${dark ? "bg-red-500/10 backdrop-blur-md" : "bg-red-50"}`}>
                      <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                    <p className={`text-sm max-w-xs ${dark ? "text-white/50" : "text-slate-500"}`}>{error}</p>
                    <button onClick={translate}
                      className={`px-4 py-2 text-sm font-medium rounded-xl transition-colors cursor-pointer ${
                        dark ? "bg-white/[0.03] border border-white/25 text-white/70 hover:bg-white/10" : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                      }`}>Retry</button>
                  </div>
                ) : (
                  <textarea value={outputText} readOnly placeholder="Translation..."
                    rows={8}
                    className={`flex-1 w-full resize-none bg-transparent px-4 py-3 text-sm sm:text-base outline-none cursor-default min-h-[200px] ${
                      dark ? "text-white placeholder-white/30" : "text-slate-800 placeholder-slate-400"
                    }`}
                  />
                )}
              </div>
              <div className={`flex items-center justify-between px-4 py-2.5 border-t ${
                dark ? "border-white/25 bg-black/30" : "border-slate-300 bg-slate-50/50"
              }`}>
                <span className={`text-xs ${dark ? "text-white/30" : "text-slate-400"}`}>
                  {outputText.length > 0 ? `${outputText.length} chars` : ""}
                </span>
                <div className="flex items-center gap-2">
                  {error && outputText && (
                    <span className={`text-xs ${dark ? "text-red-400/80" : "text-red-500"}`}>{error}</span>
                  )}
                  {outputText && getLocale(targetLanguage) && (
                    <span className={`text-xs ${dark ? "text-white/30" : "text-slate-400"}`}>{getLocale(targetLanguage)}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Translate Button */}
          <div className="mt-6 flex justify-center">
            <button onClick={translate} disabled={loading || !displayText.trim()}
              className="w-full sm:w-auto px-10 py-3 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 shadow-lg shadow-emerald-500/20 disabled:from-white/5 disabled:to-white/5 disabled:text-white/30 disabled:shadow-none disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >{loading ? <><Spinner /> Translating...</> : "Translate"}</button>
          </div>

          {/* Footer */}
          <footer className={`mt-8 pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-2 ${
            dark ? "border-white/25" : "border-slate-300"
          }`}>
            <p className={`text-xs ${dark ? "text-white/20" : "text-slate-400"}`}>
              {LANGUAGES.length} languages · Speak
            </p>
          </footer>
        </div>
      </div>
    </>
  );
}
