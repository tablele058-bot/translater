import { useState, useRef, useEffect } from "react";

export function SearchableSelect({ value, onChange, options, search, onSearchChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filtered = options.filter(o =>
    o.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative flex-1 min-w-0" ref={ref}>
      <div onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between dark:bg-white/[0.03] dark:backdrop-blur-2xl bg-white border dark:border-white/25 border-slate-300 dark:text-white/80 text-slate-700 text-sm rounded-xl px-4 py-2.5 cursor-pointer transition-colors dark:hover:border-white/40 hover:border-slate-400"
      >
        <span className={`truncate ${value === "Auto-Detect" ? "dark:text-white/40 text-slate-400" : ""}`}>{value}</span>
        <svg className={`w-4 h-4 dark:text-white/30 text-slate-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </div>
      {open && (
        <div className="absolute z-50 mt-1 w-full dark:bg-black/30 dark:backdrop-blur-3xl bg-white border dark:border-white/25 border-slate-300 rounded-xl shadow-2xl overflow-hidden">
          <div className="p-2">
            <input autoFocus value={search}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="Search languages..."
              className="w-full dark:bg-white/10 bg-slate-100 dark:text-white text-slate-800 text-sm rounded-lg px-3 py-2 outline-none placeholder:dark:text-white/30 placeholder:text-slate-400"
            />
          </div>
          <div className="max-h-60 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center dark:text-white/40 text-slate-400 text-sm">No matches</div>
            ) : (
              filtered.map(opt => (
                <div key={opt}
                  onClick={() => { onChange(opt); setOpen(false); onSearchChange(""); }}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors ${
                    opt === value
                      ? "dark:bg-emerald-500/10 bg-emerald-50 dark:text-emerald-400 text-emerald-600"
                      : "dark:text-white/70 text-slate-600 dark:hover:bg-white/10 hover:bg-slate-100"
                  }`}
                >{opt}</div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
