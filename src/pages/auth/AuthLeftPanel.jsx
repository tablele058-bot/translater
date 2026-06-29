import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LiveTranslationDemo } from "./LiveTranslationDemo";
import { FEATURES, FLOATERS, HEADLINE_WORDS } from "./authConstants";

export function AuthLeftPanel({ pairs }) {
  const [wordIdx, setWordIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setWordIdx(i => (i + 1) % HEADLINE_WORDS.length), 2500);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      <div className="hidden lg:flex lg:w-[55%] xl:w-[58%] flex-col relative z-[1] min-h-dvh px-10 xl:px-14 py-10">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }} className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400/30 to-teal-500/20 border border-emerald-400/25 flex items-center justify-center">
            <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
            </svg>
          </div>
          <span className="text-lg font-extrabold tracking-tight">
            <span className="text-slate-900">online</span>
            <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">translato</span>
          </span>
        </motion.div>

        <div className="flex-1 flex flex-col justify-center max-w-lg">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.9, ease: [0.22,1,0.36,1] }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200/60 mb-6 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-emerald-700 tracking-wider uppercase">Powered by Neural AI</span>
            </div>
            <h1 className="text-5xl xl:text-6xl font-black tracking-tighter leading-[1.0] text-slate-900 mb-5">
              Speak to the<br />
              <span className="relative inline-block">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={wordIdx}
                    initial={{ opacity: 0, y: 20, clipPath: "inset(0 0 100% 0)" }}
                    animate={{ opacity: 1, y: 0,  clipPath: "inset(0 0 0% 0)"   }}
                    exit={{    opacity: 0, y: -20, clipPath: "inset(100% 0 0 0)" }}
                    transition={{ duration: 0.45, ease: [0.22,1,0.36,1] }}
                    className="bg-gradient-to-r from-green-400 via-emerald-400 to-teal-400 bg-clip-text text-transparent"
                  >
                    {HEADLINE_WORDS[wordIdx]}
                  </motion.span>
                </AnimatePresence>
              </span>
            </h1>
            <p className="text-lg text-slate-600 leading-relaxed max-w-sm font-medium">
              Break language barriers instantly. Translate text, voice, and documents across 160+ languages in real time.
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.8 }} className="mt-8">
            <LiveTranslationDemo pairs={pairs} />
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65, duration: 0.8 }} className="flex flex-wrap gap-2 mt-6">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.text}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 + i * 0.07 }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-white border border-slate-200 text-slate-700 shadow-sm"
              >
                <span>{f.icon}</span><span>{f.text}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {FLOATERS.map((f, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{ left: `${f.x}%`, top: `${f.y}%` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.6, 0.6, 0], y: [0, -18, -28, -40] }}
            transition={{ delay: f.d + 0.8, duration: 6, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }}
          >
            <span className="text-xs font-mono text-slate-300 select-none">{f.text}</span>
          </motion.div>
        ))}
      </div>

      <div className="absolute inset-0 pointer-events-none -z-20">
        <div className="absolute top-0 left-0 w-[500px] h-[500px] rounded-full bg-emerald-500/6 blur-[140px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-purple-500/5 blur-[120px]" />
      </div>
    </>
  );
}
