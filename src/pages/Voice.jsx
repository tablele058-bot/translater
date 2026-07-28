import { useState } from "react";

const VOICE_URL = (import.meta.env.VITE_VOICE_URL || "").trim();

export default function VoicePage({ dark, navigate }) {
  const [ready, setReady] = useState(false);

  return (
    <div className="min-h-dvh w-full flex flex-col">
      <div className={`flex items-center gap-3 px-4 py-3 ${dark ? "bg-[#03030a]" : "bg-slate-50"}`}>
        <button onClick={() => navigate("/")}
          className={`p-2 rounded-xl border cursor-pointer ${dark ? "border-white/20 text-slate-400 hover:bg-white/10 hover:text-white" : "border-slate-300 text-slate-500 hover:bg-slate-100"}`}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m7 7l-7-7 7-7" />
          </svg>
        </button>
        <h1 className={`text-lg font-bold ${dark ? "text-white" : "text-slate-800"}`}>Voice Translator</h1>
      </div>

      {!ready && (
        <div className="flex-1 flex items-center justify-center">
          <p className={`text-sm ${dark ? "text-white/40" : "text-slate-400"}`}>Loading Gradio interface...</p>
        </div>
      )}

      <iframe
        src={VOICE_URL}
        className="flex-1 w-full border-0"
        onLoad={() => setReady(true)}
        title="Voice Translator"
        allow="microphone"
      />
    </div>
  );
}
