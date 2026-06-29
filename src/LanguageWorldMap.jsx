import { useState, useMemo, useRef, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap } from "react-leaflet";
import { motion } from "framer-motion";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const INDIAN_STATES = [
  { name: "Andhra Pradesh", lat: 15.9, lng: 79.7, languages: ["Telugu"] },
  { name: "Arunachal Pradesh", lat: 27.1, lng: 93.6, languages: ["English", "Hindi"] },
  { name: "Assam", lat: 26.2, lng: 92.9, languages: ["Assamese"] },
  { name: "Bihar", lat: 25.1, lng: 85.1, languages: ["Hindi"] },
  { name: "Chhattisgarh", lat: 21.3, lng: 81.6, languages: ["Hindi"] },
  { name: "Goa", lat: 15.5, lng: 73.8, languages: ["Konkani"] },
  { name: "Gujarat", lat: 22.3, lng: 71.2, languages: ["Gujarati"] },
  { name: "Haryana", lat: 29.1, lng: 76.0, languages: ["Hindi"] },
  { name: "Himachal Pradesh", lat: 31.1, lng: 77.2, languages: ["Hindi"] },
  { name: "Jharkhand", lat: 23.4, lng: 85.3, languages: ["Hindi"] },
  { name: "Karnataka", lat: 15.3, lng: 75.4, languages: ["Kannada"] },
  { name: "Kerala", lat: 10.5, lng: 76.2, languages: ["Malayalam"] },
  { name: "Madhya Pradesh", lat: 23.5, lng: 78.5, languages: ["Hindi"] },
  { name: "Maharashtra", lat: 19.0, lng: 75.5, languages: ["Marathi"] },
  { name: "Manipur", lat: 24.8, lng: 93.9, languages: ["Manipuri (Meitei)"] },
  { name: "Meghalaya", lat: 25.5, lng: 91.2, languages: ["English"] },
  { name: "Mizoram", lat: 23.2, lng: 92.9, languages: ["Mizo"] },
  { name: "Nagaland", lat: 26.1, lng: 94.6, languages: ["English"] },
  { name: "Odisha", lat: 20.5, lng: 84.2, languages: ["Odia"] },
  { name: "Punjab", lat: 30.9, lng: 75.9, languages: ["Punjabi (Gurmukhi)"] },
  { name: "Rajasthan", lat: 26.2, lng: 73.0, languages: ["Hindi"] },
  { name: "Sikkim", lat: 27.5, lng: 88.5, languages: ["Nepali", "English"] },
  { name: "Tamil Nadu", lat: 10.8, lng: 78.7, languages: ["Tamil"] },
  { name: "Telangana", lat: 18.1, lng: 79.0, languages: ["Telugu", "Urdu"] },
  { name: "Tripura", lat: 23.9, lng: 91.4, languages: ["Bengali"] },
  { name: "Uttar Pradesh", lat: 27.0, lng: 80.0, languages: ["Hindi"] },
  { name: "Uttarakhand", lat: 30.0, lng: 79.0, languages: ["Hindi"] },
  { name: "West Bengal", lat: 23.0, lng: 87.9, languages: ["Bengali"] },
  { name: "Delhi", lat: 28.6, lng: 77.2, languages: ["Hindi", "English"] },
  { name: "Jammu & Kashmir", lat: 33.8, lng: 76.6, languages: ["Kashmiri (Arabic)", "Urdu"] },
  { name: "Chandigarh", lat: 30.7, lng: 76.8, languages: ["Punjabi (Gurmukhi)", "Hindi"] },
  { name: "Puducherry", lat: 11.9, lng: 79.8, languages: ["Tamil"] },
  { name: "Ladakh", lat: 34.2, lng: 77.6, languages: ["Hindi", "English"] },
  { name: "Lakshadweep", lat: 10.6, lng: 72.6, languages: ["Malayalam"] },
  { name: "Andaman & Nicobar", lat: 11.7, lng: 92.7, languages: ["Bengali", "Hindi"] },
];

const REGIONS = [
  {
    name: "North America", color: "#4ade80",
    countries: [
      { name: "United States", lat: 39.8, lng: -98.6, languages: ["English", "Spanish"] },
      { name: "Canada", lat: 56.1, lng: -106.3, languages: ["English", "French"] },
      { name: "Mexico", lat: 23.6, lng: -102.5, languages: ["Spanish"] },
    ]
  },
  {
    name: "South America", color: "#22d3ee",
    countries: [
      { name: "Brazil", lat: -14.2, lng: -51.9, languages: ["Portuguese"] },
      { name: "Argentina", lat: -38.4, lng: -63.6, languages: ["Spanish"] },
      { name: "Colombia", lat: 4.6, lng: -74.3, languages: ["Spanish"] },
    ]
  },
  {
    name: "Europe", color: "#a78bfa",
    countries: [
      { name: "United Kingdom", lat: 55.4, lng: -3.4, languages: ["English"] },
      { name: "France", lat: 46.6, lng: 2.2, languages: ["French"] },
      { name: "Germany", lat: 51.2, lng: 10.4, languages: ["German"] },
      { name: "Italy", lat: 41.9, lng: 12.6, languages: ["Italian"] },
      { name: "Spain", lat: 40.5, lng: -3.7, languages: ["Spanish"] },
      { name: "Portugal", lat: 39.4, lng: -8.2, languages: ["Portuguese"] },
      { name: "Netherlands", lat: 52.2, lng: 5.3, languages: ["Dutch"] },
      { name: "Poland", lat: 52.0, lng: 19.1, languages: ["Polish"] },
      { name: "Russia (Europe)", lat: 55.8, lng: 37.6, languages: ["Russian"] },
      { name: "Sweden", lat: 60.1, lng: 18.6, languages: ["Swedish"] },
      { name: "Greece", lat: 39.1, lng: 21.8, languages: ["Greek"] },
    ]
  },
  {
    name: "Africa", color: "#fbbf24",
    countries: [
      { name: "Nigeria", lat: 9.1, lng: 8.7, languages: ["English", "Hausa", "Yoruba"] },
      { name: "South Africa", lat: -30.6, lng: 22.9, languages: ["Afrikaans", "English"] },
      { name: "Egypt", lat: 26.8, lng: 31.0, languages: ["Arabic (Standard)"] },
      { name: "Kenya", lat: -0.3, lng: 37.9, languages: ["Swahili", "English"] },
      { name: "Morocco", lat: 31.8, lng: -7.0, languages: ["Arabic (Moroccan)", "French"] },
    ]
  },
  {
    name: "Asia", color: "#f472b6",
    countries: [
      { name: "India", lat: 20.6, lng: 78.9, languages: ["Hindi", "Bengali", "Telugu", "Tamil"] },
      { name: "China", lat: 35.9, lng: 104.2, languages: ["Chinese (Simplified)"] },
      { name: "Japan", lat: 36.2, lng: 138.3, languages: ["Japanese"] },
      { name: "South Korea", lat: 35.9, lng: 127.8, languages: ["Korean"] },
      { name: "Indonesia", lat: -0.8, lng: 117.2, languages: ["Indonesian"] },
      { name: "Thailand", lat: 15.9, lng: 100.6, languages: ["Thai"] },
      { name: "Vietnam", lat: 14.1, lng: 108.3, languages: ["Vietnamese"] },
      { name: "Philippines", lat: 12.9, lng: 121.8, languages: ["Tagalog (Filipino)"] },
      { name: "Turkey", lat: 39.0, lng: 35.2, languages: ["Turkish"] },
      { name: "Saudi Arabia", lat: 23.9, lng: 45.1, languages: ["Arabic (Standard)"] },
      { name: "Iran", lat: 32.4, lng: 53.7, languages: ["Persian"] },
      { name: "Pakistan", lat: 30.4, lng: 69.3, languages: ["Urdu", "English"] },
      { name: "Bangladesh", lat: 23.7, lng: 90.4, languages: ["Bengali"] },
      { name: "Russia (Asia)", lat: 61.5, lng: 105.3, languages: ["Russian"] },
    ]
  },
  {
    name: "Oceania", color: "#fb923c",
    countries: [
      { name: "Australia", lat: -25.3, lng: 133.8, languages: ["English"] },
      { name: "New Zealand", lat: -41.3, lng: 174.0, languages: ["English"] },
    ]
  },
  {
    name: "Middle East", color: "#a3e635",
    countries: [
      { name: "UAE", lat: 23.4, lng: 53.8, languages: ["Arabic (Standard)", "English"] },
      { name: "Israel", lat: 31.0, lng: 34.9, languages: ["Hebrew"] },
      { name: "Iraq", lat: 33.0, lng: 43.8, languages: ["Arabic (Mesopotamian)"] },
    ]
  },
];

const LANG_POPULATION = {
  "English": 1500, "Chinese (Simplified)": 1200, "Hindi": 600, "Spanish": 550,
  "French": 320, "Arabic (Standard)": 310, "Bengali": 280, "Portuguese": 260,
  "Russian": 260, "Japanese": 125, "German": 135, "Korean": 82,
  "Telugu": 96, "Tamil": 86, "Turkish": 88, "Vietnamese": 85,
  "Italian": 67, "Polish": 45, "Dutch": 30, "Swahili": 50,
  "Thai": 60, "Indonesian": 43, "Persian": 70, "Urdu": 70,
  "Tagalog (Filipino)": 82, "Hebrew": 9, "Afrikaans": 20,
  "Greek": 13, "Swedish": 13, "Hausa": 75, "Yoruba": 45,
  "Arabic (Moroccan)": 30, "Arabic (Mesopotamian)": 25, "Arabic (Egyptian)": 65,
  "Arabic (Levantine S.)": 25, "Arabic (Najdi)": 10,
};

function getMostSpoken(languages) {
  let best = languages[0];
  let bestPop = 0;
  for (const l of languages) {
    const pop = LANG_POPULATION[l] || 0;
    if (pop > bestPop) { bestPop = pop; best = l; }
  }
  return best;
}

function MapController({ expanded }) {
  const map = useMap();

  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize();
      setTimeout(() => map.invalidateSize(), 350);
    }, 100);
  }, [expanded, map]);

  return null;
}

function ZoomTracker({ onZoom }) {
  const map = useMap();
  const ref = useRef(onZoom);
  ref.current = onZoom;
  useEffect(() => {
    const handler = () => ref.current(map.getZoom());
    map.on("zoomend", handler);
    handler();
    return () => map.off("zoomend", handler);
  }, [map]);
  return null;
}

function StateLabel({ state, activeLangs, userHistoryLangs, dark }) {
  const hasTranslated = state.languages.some(l => userHistoryLangs.has(l));
  const mainLang = getMostSpoken(state.languages);
  const icon = L.divIcon({
    className: "",
    html: `<div style="
      display:flex;flex-direction:column;align-items:center;gap:0;
      transform:translate(-50%, -100%);padding-bottom:4px;
    ">
      <div style="
        background:${hasTranslated ? "rgba(16,185,129,0.25)" : dark ? "rgba(0,0,0,0.65)" : "rgba(30,30,30,0.7)"};
        backdrop-filter:blur(6px);
        border:1px solid rgba(255,255,255,0.12);
        border-radius:6px;
        padding:2px 7px;
        display:flex;flex-direction:column;align-items:center;
        box-shadow:0 1px 4px rgba(0,0,0,0.25);
      ">
        <span style="
          color:${hasTranslated ? "#34d399" : dark ? "#cbd5e1" : "#e2e8f0"};
          font-size:9px;font-weight:600;font-family:system-ui,sans-serif;
          white-space:nowrap;
        ">${state.name}</span>
        <span style="
          color:${hasTranslated ? "#6ee7b7" : dark ? "#64748b" : "#94a3b8"};
          font-size:8px;font-weight:500;font-family:system-ui,sans-serif;
          white-space:nowrap;
        ">${mainLang}</span>
      </div>
      <div style="
        width:5px;height:5px;
        border-radius:50%;
        background:${hasTranslated ? "#34d399" : "#94a3b8"};
        border:1.5px solid rgba(255,255,255,0.25);
        margin-top:-1px;
      "></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
  return (
    <Marker position={[state.lat, state.lng]} icon={icon}>
      <Popup>
        <div className="font-sans min-w-[160px]">
          <p className="font-bold text-sm text-slate-800 mb-1">{state.name}</p>
          <p className="text-[11px] text-emerald-600 font-semibold mb-2">Language: {mainLang}</p>
          <div className="flex flex-wrap gap-1 mb-1">
            {state.languages.map(l => (
              <span key={l} className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${activeLangs.has(l) ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                {l}
              </span>
            ))}
          </div>
          {hasTranslated && (
            <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              You translated here
            </p>
          )}
        </div>
      </Popup>
    </Marker>
  );
}

function CountryLabel({ country, regionColor, activeLangs, userHistoryLangs, dark }) {
  const hasTranslated = country.languages.some(l => userHistoryLangs.has(l));
  const mainLang = getMostSpoken(country.languages);

  const labelBg = dark
    ? (hasTranslated ? "rgba(16,185,129,0.2)" : "rgba(0,0,0,0.7)")
    : (hasTranslated ? "rgba(16,185,129,0.15)" : "rgba(30,30,30,0.75)");
  const labelBorder = dark
    ? (hasTranslated ? "rgba(52,211,153,0.4)" : "rgba(255,255,255,0.15)")
    : (hasTranslated ? "rgba(52,211,153,0.4)" : "rgba(255,255,255,0.2)");
  const nameColor = hasTranslated ? "#34d399" : (dark ? "#e2e8f0" : "#f1f5f9");
  const langColor = hasTranslated ? "#6ee7b7" : (dark ? "#94a3b8" : "#cbd5e1");

  const icon = L.divIcon({
    className: "",
    html: `<div style="
      display:flex;flex-direction:column;align-items:center;gap:0;
      transform:translate(-50%, -100%);padding-bottom:6px;
    ">
      <div style="
        background:${labelBg};
        backdrop-filter:blur(8px);
        border:1px solid ${labelBorder};
        border-radius:8px;
        padding:4px 10px;
        display:flex;flex-direction:column;align-items:center;
        box-shadow:0 2px 8px rgba(0,0,0,0.3);
        transition:all 0.2s;
      ">
        <span style="
          color:${nameColor};
          font-size:11px;font-weight:700;font-family:system-ui,sans-serif;
          letter-spacing:0.01em;white-space:nowrap;
        ">${country.name}</span>
        <span style="
          color:${langColor};
          font-size:9px;font-weight:600;font-family:system-ui,sans-serif;
          letter-spacing:0.02em;white-space:nowrap;
        ">[${mainLang}]</span>
      </div>
      <div style="
        width:${hasTranslated ? "10px" : "8px"};
        height:${hasTranslated ? "10px" : "8px"};
        border-radius:50%;
        background:${hasTranslated ? "#34d399" : regionColor};
        border:2px solid ${hasTranslated ? "rgba(52,211,153,0.6)" : "rgba(255,255,255,0.3)"};
        margin-top:-1px;
        box-shadow:0 0 ${hasTranslated ? "10px" : "4px"} ${hasTranslated ? "rgba(52,211,153,0.4)" : "rgba(0,0,0,0.2)"};
      "></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });

  return (
    <Marker position={[country.lat, country.lng]} icon={icon}>
      <Popup>
        <div className="font-sans min-w-[180px]">
          <p className="font-bold text-sm text-slate-800 mb-1">{country.name}</p>
          <p className="text-[11px] text-emerald-600 font-semibold mb-2">Most spoken: {mainLang}</p>
          <div className="flex flex-wrap gap-1 mb-1.5">
            {country.languages.map(l => (
              <span key={l} className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${activeLangs.has(l) ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                {l}
              </span>
            ))}
          </div>
          <p className="text-[10px] text-slate-400">{LANG_POPULATION[mainLang] ? `${LANG_POPULATION[mainLang]}M speakers worldwide` : ""}</p>
          {hasTranslated && (
            <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              You translated here
            </p>
          )}
        </div>
      </Popup>
    </Marker>
  );
}

export default function LanguageWorldMap({ history = [], dark = false }) {
  const [expanded, setExpanded] = useState(false);
  const [zoom, setZoom] = useState(2);
  const userHistoryLangs = useMemo(() => {
    const s = new Set();
    history.forEach(h => {
      if (h.src && h.src !== "Auto-Detect") s.add(h.src);
      if (h.tgt) s.add(h.tgt);
    });
    return s;
  }, [history]);

  const showStates = zoom >= 5;

  const mapContent = (
    <MapContainer
      center={[20, 0]}
      zoom={2}
      zoomControl={false}
      style={{ height: "100%", width: "100%" }}
      attributionControl={false}
      minZoom={2}
      maxZoom={10}
      maxBounds={[[-90, -180], [90, 180]]}
    >
      <ZoomControl position="bottomright" />
      <TileLayer
        url={dark ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"}
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
      />
      <MapController expanded={expanded} />
      <ZoomTracker onZoom={setZoom} />

      {REGIONS.map(region =>
        region.countries.map(country => (
          <CountryLabel
            key={country.name}
            country={country}
            regionColor={region.color}
            activeLangs={userHistoryLangs}
            userHistoryLangs={userHistoryLangs}
            dark={dark}
          />
        ))
      )}

      {showStates && INDIAN_STATES.map(state => (
        <StateLabel
          key={state.name}
          state={state}
          activeLangs={userHistoryLangs}
          userHistoryLangs={userHistoryLangs}
          dark={dark}
        />
      ))}
    </MapContainer>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className={`rounded-2xl border shadow-sm overflow-hidden ${expanded ? "fixed inset-4 z-50 shadow-2xl" : ""} ${dark ? "border-white/10 bg-[#0a0a1a]" : "border-slate-200 bg-white"}`}
    >
      {expanded && (
        <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setExpanded(false)} />
      )}

      <div className={`relative ${expanded ? "z-50 h-full flex flex-col" : ""}`}>
        <div className={`flex items-center justify-between px-5 py-4 border-b ${expanded ? "shrink-0" : ""} ${dark ? "border-white/10" : "border-slate-200"}`}>
          <div>
            <h2 className={`text-sm font-bold ${dark ? "text-slate-200" : "text-slate-700"}`}>World Language Map</h2>
            <p className={`text-[11px] mt-0.5 ${dark ? "text-slate-500" : "text-slate-400"}`}>
              {userHistoryLangs.size > 0
                ? `${userHistoryLangs.size} languages mapped across ${REGIONS.length} regions`
                : "Explore languages by region"}
            </p>
          </div>
          <button
            onClick={() => setExpanded(p => !p)}
            className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
              dark
                ? "border-white/20 text-slate-400 hover:bg-white/10 hover:text-emerald-400"
                : "border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-emerald-600"
            }`}
          >
            {expanded ? "Collapse" : "View Full Map"}
          </button>
        </div>

        <div className={`${expanded ? "flex-1" : "h-[320px]"}`}>
          {mapContent}
        </div>

        {!expanded && (
          <div className={`px-5 py-3 border-t flex items-center gap-4 overflow-x-auto ${dark ? "border-white/10" : "border-slate-200"}`}>
            {REGIONS.map(r => (
              <div key={r.name} className="flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.color }} />
                <span className={`text-[10px] font-medium ${dark ? "text-slate-500" : "text-slate-500"}`}>{r.name}</span>
              </div>
            ))}
            {userHistoryLangs.size > 0 && (
              <span className={`text-[10px] font-semibold ml-auto shrink-0 flex items-center gap-1 ${dark ? "text-emerald-400" : "text-emerald-600"}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Active
              </span>
            )}
          </div>
        )}

        {expanded && (
          <div className={`shrink-0 px-5 py-3 border-t flex items-center gap-4 overflow-x-auto ${dark ? "border-white/10 bg-[#0a0a1a]" : "border-slate-200 bg-white"}`}>
            {REGIONS.map(r => (
              <div key={r.name} className="flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.color }} />
                <span className={`text-[10px] font-medium ${dark ? "text-slate-500" : "text-slate-500"}`}>{r.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}