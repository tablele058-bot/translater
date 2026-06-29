import { useState, useCallback, useRef, useEffect } from "react";
import { AudioMeter } from "./AudioMeter";
import { Spinner } from "./Spinner";
import { processVoice } from "../translator";

const QUICK_TARGETS = ["Spanish", "Hindi", "Telugu", "French"];

export default function VoiceCard({ dark }) {
  const [recording, setRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [targetLang, setTargetLang] = useState("Spanish");
  const [loading, setLoading] = useState(false);
  const [transcription, setTranscription] = useState("");
  const [translation, setTranslation] = useState("");
  const [outputUrl, setOutputUrl] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState(null);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const recordingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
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

      const recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4" });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4" });
        setRecordedUrl(URL.createObjectURL(blob));
        setHasRecorded(true);
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
        if (audioContextRef.current) { audioContextRef.current.close(); audioContextRef.current = null; }
      };
      recorder.start();
      recordingRef.current = true;
      setRecording(true);
      setError(null);
      setRecordedUrl(null);
      setTranscription("");
      setTranslation("");
      setOutputUrl(null);
    } catch (e) {
      setError(e.message === "Permission denied" ? "Microphone access denied" : "Mic: " + e.message);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    recordingRef.current = false;
    setRecording(false);
  }, []);

  const toggleRecording = useCallback(() => {
    if (recording) stopRecording();
    else startRecording();
  }, [recording, startRecording, stopRecording]);

  const handleTranslate = useCallback(async () => {
    if (chunksRef.current.length === 0) { setError("No audio recorded"); return; }
    setLoading(true);
    setError(null);
    setTranscription("");
    setTranslation("");
    setOutputUrl(null);
    const blob = new Blob(chunksRef.current, { type: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4" });
    try {
      const result = await processVoice(blob, targetLang);
      setTranscription(result.transcription || "");
      setTranslation(result.translation || "");
      setOutputUrl(result.audioUrl || null);
    } catch (err) {
      setError(err.message || "Voice processing failed");
    } finally {
      setLoading(false);
    }
  }, [targetLang]);

  return (
    <div className={`rounded-xl border ${dark ? "border-white/20 bg-white/[0.02]" : "border-slate-300 bg-white/80"}`}>
      <div className={`flex items-center justify-between px-4 py-2.5 border-b ${dark ? "border-white/20" : "border-slate-300"}`}>
        <span className={`text-sm font-medium ${dark ? "text-white/50" : "text-slate-500"}`}>Audio Translator</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3">

        {/* Left */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <button onClick={toggleRecording}
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                recording ? "bg-red-500/20 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.3)] scale-110"
                  : hasRecorded ? "bg-emerald-500/20 text-emerald-400"
                  : dark ? "bg-white/[0.03] border border-white/25 text-white/60 hover:bg-white/10 hover:text-emerald-400"
                  : "bg-slate-100 border border-slate-300 text-slate-400 hover:bg-slate-200 hover:text-emerald-500"
              }`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m-4 0h8" />
                <path d="M12 4a4 4 0 00-4 4v3a4 4 0 008 0V8a4 4 0 00-4-4z" />
              </svg>
            </button>
            <div className="flex items-center gap-2">
              {recording && <AudioMeter active={true} level={audioLevel} />}
              {recording && <span className="text-xs text-red-400 font-medium animate-pulse">Recording...</span>}
              {!recording && hasRecorded && <span className="text-xs text-emerald-400/60">Recorded</span>}
              {!recording && !hasRecorded && <span className={`text-xs ${dark ? "text-white/30" : "text-slate-400"}`}>Tap to record</span>}
            </div>
          </div>

          {recordedUrl && (
            <audio src={recordedUrl} controls className="w-full h-8" />
          )}

          <div className="flex items-center gap-1 flex-wrap">
            <span className={`text-[10px] uppercase tracking-wider mr-1 ${dark ? "text-white/40" : "text-slate-400"}`}>To:</span>
            {QUICK_TARGETS.map(l => (
              <button key={l} onClick={() => setTargetLang(l)}
                className={`px-2 py-1 text-xs rounded-lg border transition-all cursor-pointer ${
                  l === targetLang
                    ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30 font-medium"
                    : dark ? "text-white/60 border-white/20 hover:bg-white/10" : "text-slate-500 border-slate-300 hover:bg-slate-100"
                }`}
              >{l}</button>
            ))}
          </div>

          <button onClick={handleTranslate} disabled={loading || !hasRecorded}
            className="w-full py-2 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 shadow-lg shadow-emerald-500/20 disabled:from-white/5 disabled:to-white/5 disabled:text-white/30 disabled:shadow-none disabled:cursor-not-allowed transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
          >{loading ? <><Spinner className="h-4 w-4" /> Translate</> : "Translate"}</button>
        </div>

        {/* Right */}
        <div className="flex flex-col gap-2 min-h-[80px]">
          {error ? (
            <div className="flex items-center justify-center h-full">
              <span className={`text-xs ${dark ? "text-red-400/80" : "text-red-500"}`}>{error}</span>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 h-full">
              <Spinner className="h-4 w-4" />
              <span className="text-xs text-emerald-400 font-medium">Processing...</span>
            </div>
          ) : (
            <>
              {transcription && (
                <div className={`px-2 py-1.5 rounded-lg ${dark ? "bg-white/[0.03]" : "bg-slate-50"}`}>
                  <span className={`text-[10px] uppercase tracking-wider ${dark ? "text-white/30" : "text-slate-400"}`}>Transcription</span>
                  <p className={`text-xs mt-0.5 ${dark ? "text-white/90" : "text-slate-700"}`}>{transcription}</p>
                </div>
              )}
              {translation && (
                <div className={`px-2 py-1.5 rounded-lg ${dark ? "bg-white/[0.03]" : "bg-slate-50"}`}>
                  <span className={`text-[10px] uppercase tracking-wider ${dark ? "text-white/30" : "text-slate-400"}`}>Translation ({targetLang})</span>
                  <p className={`text-xs mt-0.5 ${dark ? "text-white/90" : "text-slate-700"}`}>{translation}</p>
                </div>
              )}
              {outputUrl && (
                <audio src={outputUrl} controls className="w-full h-8 mt-1" />
              )}
              {!transcription && !translation && (
                <div className="flex items-center justify-center h-full">
                  <span className={`text-xs ${dark ? "text-white/20" : "text-slate-300"}`}>Record and translate to see output</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
