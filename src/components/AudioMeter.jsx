export function AudioMeter({ active, level }) {
  return (
    <div className="flex items-end gap-[2px] h-4">
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i}
          className={`w-[3px] rounded-full transition-all duration-75 ${
            active && level >= (i + 1) / 12
              ? "bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.5)]"
              : "dark:bg-white/10 bg-slate-300"
          }`}
          style={{ height: `${((i + 1) / 12) * 100}%` }}
        />
      ))}
    </div>
  );
}
