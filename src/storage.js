export const STORAGE_KEY = "ot_history";
export const FAV_KEY = "ot_favorites";
export const THEME_KEY = "ot_theme";

export function loadHistory() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}

export function saveHistory(h) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(h));
}

export function loadFavorites() {
  try { return JSON.parse(localStorage.getItem(FAV_KEY) || "[]"); } catch { return []; }
}

export function saveFavorites(f) {
  localStorage.setItem(FAV_KEY, JSON.stringify(f));
}

export function formatTime(ts) {
  const d = new Date(ts);
  const now = new Date();
  const diff = now - d;
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString();
}
