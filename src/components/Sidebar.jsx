import { useState } from "react";
import { IconStar, IconTrash, IconHistory, IconClose } from "../icons";
import { formatTime, STORAGE_KEY, FAV_KEY } from "../storage";

function HistoryCard({ item, dark, isFav, onToggleFav, onLoad, onDelete }) {
  return (
    <div className={`group flex items-start gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
      dark ? "hover:bg-white/5" : "hover:bg-slate-100"
    }`}
      onClick={onLoad}
    >
      <button onClick={(e) => { e.stopPropagation(); onToggleFav(); }}
        className="p-0.5 shrink-0 mt-0.5 transition-colors dark:hover:text-amber-400 hover:text-amber-500"
      >
        <IconStar filled={isFav} />
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className={`text-[11px] font-medium ${dark ? "text-emerald-400" : "text-emerald-600"}`}>
            {item.src} → {item.tgt}
          </span>
          <span className={`text-[11px] ${dark ? "text-white/30" : "text-slate-400"}`}>{formatTime(item.ts)}</span>
        </div>
        <p className={`text-sm truncate ${dark ? "text-white/70" : "text-slate-600"}`}>
          {item.input || item.output}
        </p>
      </div>
      <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className={`p-1 rounded-lg transition-all opacity-60 hover:opacity-100 ${
          dark ? "text-white/40 hover:text-red-400 hover:bg-white/10" : "text-slate-400 hover:text-red-500 hover:bg-slate-200"
        }`}
      >
        <IconTrash />
      </button>
    </div>
  );
}

export function Sidebar({ open, onClose, dark, storedHistory, favItems, recentItems, favSet, toggleFavorite, loadHistoryItem, deleteHistoryItem, isDesktop }) {
  const [tab, setTab] = useState("all");
  const [historySearch, setHistorySearch] = useState("");

  const baseItems = tab === "fav" ? favItems : storedHistory;
  const items = historySearch.trim()
    ? baseItems.filter(item =>
        item.input?.toLowerCase().includes(historySearch.toLowerCase()) ||
        item.output?.toLowerCase().includes(historySearch.toLowerCase())
      )
    : baseItems;

  const desktopHidden = isDesktop && !open;

  return (
    <>
      {open && !isDesktop && (
        <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      )}
      <aside className={`${
        isDesktop
          ? `sticky top-0 h-dvh flex-shrink-0 transition-all duration-300 ease-in-out overflow-hidden ${open ? "w-72 border-r" : "w-0 border-r-0"}`
          : `fixed top-0 left-0 z-50 h-dvh w-72 flex-shrink-0 transform transition-transform duration-300 ease-in-out ${open ? "translate-x-0" : "-translate-x-full"}`
      } ${
        dark ? "bg-black/20 backdrop-blur-3xl border-white/25" : "bg-white border-slate-300"
      }`}>
        <div className={`flex flex-col h-full min-w-72 ${desktopHidden ? "hidden" : ""}`}>
            <div className={`flex items-center justify-between px-4 py-4 border-b ${dark ? "border-white/25" : "border-slate-300"}`}>
            <div className="flex items-center gap-2">
              <IconHistory />
              <span className="text-sm font-semibold dark:text-white/70 text-slate-600">History</span>
              {storedHistory.length > 0 && (
                <span className={`text-[11px] ${dark ? "text-white/30" : "text-slate-400"}`}>{storedHistory.length}</span>
              )}
            </div>
            <button onClick={onClose}
              className={`p-1.5 rounded-lg transition-colors ${
                dark ? "text-white/40 hover:text-white/70 hover:bg-white/10" : "text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              }`}
              title={isDesktop ? "Collapse sidebar" : "Close"}
            >
              <IconClose />
            </button>
          </div>

          <div className={`flex gap-1 px-3 pt-3 pb-2 border-b ${dark ? "border-white/25" : "border-slate-300"}`}>
            <button onClick={() => setTab("all")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                tab === "all"
                  ? dark ? "bg-white/10 text-white" : "bg-slate-200 text-slate-800"
                  : dark ? "text-white/40 hover:text-white/70" : "text-slate-400 hover:text-slate-600"
              }`}
            >All</button>
            {favItems.length > 0 && (
              <button onClick={() => setTab("fav")}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1 ${
                    tab === "fav"
                      ? dark ? "bg-white/10 text-white" : "bg-slate-200 text-slate-800"
                      : dark ? "text-white/40 hover:text-white/70" : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <IconStar filled={false} /> {favItems.length}
              </button>
            )}
          </div>

          {baseItems.length > 0 && (
            <div className="px-3 pt-2 pb-1">
              <input value={historySearch}
                onChange={e => setHistorySearch(e.target.value)}
                placeholder="Search history..."
                className={`w-full text-xs rounded-lg px-3 py-2 outline-none transition-colors ${
                  dark
                    ? "bg-white/10 text-white/70 placeholder-white/30 focus:bg-white/20"
                    : "bg-slate-100 text-slate-600 placeholder-slate-400 focus:bg-slate-200"
                }`}
              />
            </div>
          )}

          <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
            {items.length === 0 ? (
              <div className={`px-3 py-8 text-center text-sm ${dark ? "text-white/30" : "text-slate-400"}`}>
                {historySearch.trim() ? "No matches in history" : tab === "fav" ? "No favorites yet" : "No history yet"}
              </div>
            ) : (
              items.map(item => (
                <HistoryCard
                  key={item.id}
                  item={item}
                  dark={dark}
                  isFav={favSet.has(item.id)}
                  onToggleFav={() => toggleFavorite(item.id)}
                  onLoad={() => { loadHistoryItem(item); onClose(); }}
                  onDelete={() => deleteHistoryItem(item.id)}
                />
              ))
            )}
          </div>

          {storedHistory.length > 0 && (
            <div className={`px-4 py-3 border-t ${dark ? "border-white/25" : "border-slate-300"}`}>
              <button onClick={() => {
                localStorage.removeItem(STORAGE_KEY);
                localStorage.removeItem(FAV_KEY);
                window.location.reload();
              }}
                className={`text-xs transition-colors ${dark ? "text-white/30 hover:text-red-400" : "text-slate-400 hover:text-red-500"}`}
              >Clear all history</button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
