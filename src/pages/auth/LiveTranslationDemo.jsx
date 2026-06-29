import { useState, useEffect } from "react";
import { motion } from "framer-motion";

export function LiveTranslationDemo({ pairs }) {
  const [idx, setIdx] = useState(0);
  const [typing, setTyping] = useState(false);
  const [displayedTo, setDisplayedTo] = useState("");

  useEffect(() => {
    setDisplayedTo(pairs[0].to);
    const interval = setInterval(() => {
      setTyping(true);
      setDisplayedTo("");
      const next = (idx + 1) % pairs.length;
      const target = pairs[next].to;
      let i = 0;
      const typer = setInterval(() => {
        setDisplayedTo(target.slice(0, i + 1));
        i++;
        if (i >= target.length) {
          clearInterval(typer);
          setTyping(false);
        }
      }, 35);
      setIdx(next);
    }, 3800);
    return () => clearInterval(interval);
  }, []);

  const pair = pairs[idx];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }} className="w-full max-w-sm">
      <div className="rounded-2xl bg-white border border-slate-200 shadow-lg shadow-slate-200/50 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold text-slate-500 tracking-wide uppercase">Live translation</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono text-emerald-600/80 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200">{pair.fromLang}</span>
            <svg className="w-3 h-3 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            <span className="text-[10px] font-mono text-purple-600/80 px-1.5 py-0.5 rounded bg-purple-50 border border-purple-200">{pair.toLang}</span>
          </div>
        </div>
        <div className="px-4 pt-4 pb-3">
          <p className="text-xs text-slate-400 mb-1.5 font-semibold">Source</p>
          <p className="text-base font-semibold text-slate-800 leading-relaxed">{pair.from}</p>
        </div>
        <div className="mx-4 h-px bg-slate-100" />
        <div className="px-4 pt-3 pb-4">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-lg">{pair.flag}</span>
            <p className="text-xs text-emerald-600/70 font-semibold">Translation</p>
          </div>
          <p className="text-base font-bold text-emerald-600 leading-relaxed min-h-[2rem]">
            {displayedTo}
            {typing && <span className="inline-block w-0.5 h-4 bg-emerald-500 ml-0.5 animate-pulse align-middle" />}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
