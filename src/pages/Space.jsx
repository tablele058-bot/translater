import { useState, useEffect, useCallback, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { motion } from "framer-motion";
import LanguageWorldMap from "../LanguageWorldMap";
import RealEarth from "../RealEarth";
import { loadHistory, STORAGE_KEY } from "../storage";

function computeStats(history) {
  const total = history.length;
  const langSet = new Set();
  const pairCount = {};
  history.forEach((h) => {
    if (h.src && h.src !== "Auto-Detect") langSet.add(h.src);
    if (h.tgt) langSet.add(h.tgt);
    const key = `${h.src || "Auto"} → ${h.tgt}`;
    pairCount[key] = (pairCount[key] || 0) + 1;
  });
  let topPair = "", topCount = 0;
  for (const [k, v] of Object.entries(pairCount)) {
    if (v > topCount) { topCount = v; topPair = k; }
  }
  const now = Date.now();
  const today = history.filter((h) => now - h.ts < 86400000).length;
  const week = history.filter((h) => now - h.ts < 604800000).length;
  return { total, languages: langSet.size, topPair, topCount, today, week };
}

export default function SpacePage({ dark = false, navigate, embedded }) {
  const [stats, setStats] = useState({ total: 0, languages: 0, topPair: "", topCount: 0, today: 0, week: 0 });
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const h = loadHistory();
    setHistory(h);
    setStats(computeStats(h));
  }, []);

  const clearAll = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setHistory([]);
    setStats({ total: 0, languages: 0, topPair: "", topCount: 0, today: 0, week: 0 });
  }, []);

  const languageList = [...new Set(history.flatMap((h) => [h.src, h.tgt].filter(Boolean)))];

  const content = (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className={`rounded-2xl border shadow-sm overflow-hidden ${dark ? "border-emerald-500/20 bg-[#0a0a1a] shadow-emerald-500/5" : "border-slate-200 bg-white"}`}>
          <div className="h-[360px]">
            <Canvas camera={{ position: [0, 0, 3.5], fov: 50 }}>
              <Suspense fallback={null}>
                <ambientLight intensity={0.3} />
                <directionalLight position={[2, 2, 2]} intensity={dark ? 3 : 2} color="#a7f3d0" />
                <pointLight position={[-3,-2,-1]} intensity={1.5} color="#8b5cf6" />
                <RealEarth dark={dark} />
              </Suspense>
            </Canvas>
          </div>
          <div className={`px-5 py-4 border-t ${dark ? "border-emerald-500/20" : "border-slate-200"}`}>
            <p className={`text-xs font-semibold ${dark ? "text-emerald-400/60" : "text-slate-500"}`}>
              {languageList.length > 0
                ? `${languageList.length} languages explored · ${stats.total} total translations`
                : "Start translating to explore the language universe"}
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={`rounded-2xl border p-5 shadow-sm overflow-y-auto max-h-[412px] ${dark ? "border-white/10 bg-[#0a0a1a]" : "border-slate-200 bg-white"}`}
        >
          <div className="space-y-5">
            <div>
              <h3 className={`text-[10px] font-bold tracking-wider uppercase mb-2 ${dark ? "text-emerald-400/60" : "text-slate-400"}`}>By Region</h3>
              <div className="space-y-2">
                {[
                  { name: "Europe", color: "#a78bfa", langs: "English, French, German, Italian, Spanish, Portuguese, Dutch, Polish, Russian, Swedish, Greek", count: 11 },
                  { name: "Asia", color: "#f472b6", langs: "Hindi, Chinese, Japanese, Korean, Bengali, Telugu, Tamil, Urdu, Thai, Vietnamese, Indonesian, Turkish, Persian", count: 13 },
                  { name: "Africa", color: "#fbbf24", langs: "English, Hausa, Yoruba, Swahili, Arabic, Afrikaans", count: 6 },
                  { name: "Middle East", color: "#a3e635", langs: "Arabic, Hebrew, Persian, Turkish", count: 4 },
                  { name: "Americas", color: "#4ade80", langs: "English, Spanish, Portuguese, French", count: 4 },
                  { name: "Oceania", color: "#fb923c", langs: "English", count: 1 },
                ].map(r => (
                  <div key={r.name} className="flex items-center gap-2 text-xs">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                    <span className={`font-medium w-20 shrink-0 ${dark ? "text-slate-300" : "text-slate-600"}`}>{r.name}</span>
                    <span className={`truncate ${dark ? "text-slate-500" : "text-slate-400"}`}>{r.langs}</span>
                    <span className={`ml-auto shrink-0 ${dark ? "text-slate-600" : "text-slate-300"}`}>{r.count}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className={`text-[10px] font-bold tracking-wider uppercase mb-2 ${dark ? "text-emerald-400/60" : "text-slate-400"}`}>Most Spoken Worldwide</h3>
              <div className="space-y-1.5">
                {[
                  { lang: "English", speakers: "1.5B", pct: 100 },
                  { lang: "Chinese (Simplified)", speakers: "1.2B", pct: 80 },
                  { lang: "Hindi", speakers: "600M", pct: 40 },
                  { lang: "Spanish", speakers: "550M", pct: 37 },
                  { lang: "French", speakers: "320M", pct: 21 },
                  { lang: "Arabic (Standard)", speakers: "310M", pct: 20 },
                  { lang: "Bengali", speakers: "280M", pct: 18 },
                  { lang: "Portuguese", speakers: "260M", pct: 17 },
                  { lang: "Russian", speakers: "260M", pct: 17 },
                  { lang: "Japanese", speakers: "125M", pct: 8 },
                ].map((l, i) => (
                  <div key={l.lang} className="flex items-center gap-2 text-xs">
                    <span className={`w-4 shrink-0 text-right ${dark ? "text-slate-500" : "text-slate-400"}`}>{i + 1}</span>
                    <span className={`font-medium w-28 shrink-0 ${dark ? "text-slate-300" : "text-slate-600"}`}>{l.lang}</span>
                    <div className={`flex-1 h-2 rounded-full overflow-hidden ${dark ? "bg-white/10" : "bg-slate-100"}`}>
                      <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400" style={{ width: `${l.pct}%` }} />
                    </div>
                    <span className={`w-12 text-right shrink-0 ${dark ? "text-slate-500" : "text-slate-400"}`}>{l.speakers}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <LanguageWorldMap history={history} dark={dark} />
    </>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className={`min-h-dvh w-full transition-colors duration-200 ${dark ? "bg-[#03030a]" : "bg-slate-50"}`}>
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className={`absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full blur-[130px] animate-blob ${dark ? "bg-emerald-500/20" : "bg-emerald-500/15"}`} />
        <div className={`absolute -bottom-40 -left-40 w-[400px] h-[400px] rounded-full blur-[110px] animate-blob2 ${dark ? "bg-purple-500/20" : "bg-purple-500/10"}`} />
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                dark ? "border-white/20 text-slate-400 hover:bg-white/10 hover:text-white" : "border-slate-300 text-slate-500 hover:bg-slate-100"
              }`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m7 7l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className={`text-lg font-bold tracking-tight ${dark ? "text-white" : "text-slate-800"}`}>The Space</h1>
              <p className={`text-xs ${dark ? "text-slate-500" : "text-slate-400"}`}>Your language universe</p>
            </div>
          </div>
          {stats.total > 0 && (
            <button onClick={clearAll}
              className={`text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                dark ? "text-slate-500 hover:text-red-400 hover:bg-white/10" : "text-slate-400 hover:text-red-500 hover:bg-slate-100"
              }`}
            >Reset</button>
          )}
        </div>
        {content}
      </div>
    </div>
  );
}
