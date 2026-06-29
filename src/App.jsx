import { useState, useCallback, useEffect, lazy, Suspense } from "react";
import { SignedIn, SignedOut, useUser, useClerk, useAuth } from "@clerk/clerk-react";
import { THEME_KEY } from "./storage";
import { IconClose, IconChat } from "./icons";
import { Spinner } from "./components/Spinner";
import { useChat } from "./useChat";

const SignInPage = lazy(() => import("./pages/auth/SignInPage"));
const SignUpPage = lazy(() => import("./pages/auth/SignUpPage"));
const Home = lazy(() => import("./pages/Home"));
const Space = lazy(() => import("./pages/Space"));
const Voice = lazy(() => import("./pages/Voice"));

export default function App() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [route, setRoute] = useState(window.location.pathname);

  useEffect(() => {
    const handler = () => setRoute(window.location.pathname);
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);

  const navigate = useCallback((path) => {
    window.history.pushState(null, "", path);
    setRoute(path);
  }, []);

  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  }, [dark]);

  const chat = useChat();
  const { isLoaded } = useAuth();

  const loadingScreen = (
    <div className="min-h-dvh dark:bg-[#03030a] bg-slate-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Spinner className="w-8 h-8 text-emerald-400" />
        <p className="text-sm dark:text-white/50 text-slate-500 font-medium">Loading...</p>
      </div>
    </div>
  );

  if (!isLoaded) return loadingScreen;

  if (route === "/sign-in" || route === "/sign-up") {
    return (
      <Suspense fallback={loadingScreen}>
        {route === "/sign-in" ? <SignInPage /> : <SignUpPage />}
      </Suspense>
    );
  }

  return (
    <>
      <SignedOut>
        <Suspense fallback={loadingScreen}>
          <SignInPage />
        </Suspense>
      </SignedOut>
      <SignedIn>
        <div className="min-h-dvh dark:bg-[#070711] bg-slate-50 dark:text-slate-100 text-slate-800 font-sans antialiased transition-colors duration-200 flex relative overflow-x-hidden">

          {/* Animated background orbs */}
          <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10 hidden dark:block">
            <div className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-emerald-500/20 blur-[150px] animate-blob" />
            <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] rounded-full bg-purple-500/15 blur-[130px] animate-blob2" />
            <div className="absolute top-1/3 left-1/4 w-[400px] h-[400px] rounded-full bg-teal-500/10 blur-[120px] animate-blob3" />
            <div className="absolute top-1/2 right-1/4 w-[350px] h-[350px] rounded-full bg-cyan-500/10 blur-[110px] animate-blob4" />
          </div>

          {route === "/space" ? (
            <Suspense fallback={<div className="flex-1 flex items-center justify-center py-20"><Spinner /><span className="ml-3 text-sm text-slate-400">Loading Space...</span></div>}>
              <Space dark={dark} navigate={navigate} />
            </Suspense>
          ) : route === "/voice" ? (
            <Suspense fallback={<div className="flex-1 flex items-center justify-center py-20"><Spinner /><span className="ml-3 text-sm text-slate-400">Loading Voice...</span></div>}>
              <Voice dark={dark} navigate={navigate} />
            </Suspense>
          ) : (
            <Suspense fallback={<div className="flex-1 flex items-center justify-center py-20"><Spinner /></div>}>
              <Home dark={dark} setDark={setDark} user={user} signOut={signOut} navigate={navigate} route={route} />
            </Suspense>
          )}

          {/* Chat widget */}
          <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
            {chat.open && (
              <div className={`w-[360px] max-h-[520px] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
                dark ? "bg-[#070711] border-white/25" : "bg-white border-slate-300"
              }`}>
                <div className={`flex items-center justify-between px-4 py-3 border-b ${
                  dark ? "border-white/25" : "border-slate-300"
                }`}>
                  <span className={`text-sm font-semibold ${dark ? "text-white/80" : "text-slate-700"}`}>AI Chat</span>
                  <div className="flex items-center gap-2">
                    <button onClick={chat.clear}
                      className={`text-xs px-2 py-1 rounded-lg cursor-pointer ${
                        dark ? "text-white/40 hover:text-white/80 hover:bg-white/5" : "text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                      }`}
                    >Clear</button>
                    <button onClick={() => chat.setOpen(false)}
                      className={`p-1 rounded-lg cursor-pointer ${dark ? "text-white/40 hover:text-white/80 hover:bg-white/5" : "text-slate-400 hover:text-slate-600 hover:bg-slate-100"}`}
                    ><IconClose /></button>
                  </div>
                </div>

                {!chat.hasKey ? (
                  <div className="flex-1 p-4 flex flex-col items-center justify-center gap-3">
                    <p className={`text-xs text-center ${dark ? "text-white/40" : "text-slate-400"}`}>
                      Groq API key not configured. Add VITE_GROQ_API_KEY to .env.local
                    </p>
                  </div>
                ) : chat.messages.length === 0 ? (
                  <div className={`flex-1 flex items-center justify-center p-8 text-center ${dark ? "text-white/30" : "text-slate-400"}`}>
                    <div>
                      <p className="text-sm font-medium">AI Assistant</p>
                      <p className="text-xs mt-1">Powered by Groq + Llama 3.3 70B</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {chat.messages.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] px-3 py-2 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                          msg.role === "user"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : dark ? "bg-white/5 text-white/80" : "bg-slate-100 text-slate-700"
                        }`}>
                          {msg.content || (chat.loading && i === chat.messages.length - 1 ? (
                            <span className="inline-flex gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{animationDelay:"0ms"}} />
                              <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{animationDelay:"150ms"}} />
                              <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{animationDelay:"300ms"}} />
                            </span>
                          ) : "")}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {chat.hasKey && (
                  <div className={`flex items-center gap-2 p-3 border-t ${dark ? "border-white/25" : "border-slate-300"}`}>
                    <input id="chat-input" type="text" placeholder="Ask something..."
                      onKeyDown={(e) => { if (e.key === "Enter" && !chat.loading) { chat.send(e.target.value); e.target.value = ""; } }}
                      className={`flex-1 px-3 py-2 text-sm rounded-xl border outline-none ${
                        dark ? "bg-white/5 border-white/20 text-white placeholder-white/30" : "bg-slate-50 border-slate-300 text-slate-800"
                      }`}
                    />
                    <button onClick={() => { const inp = document.getElementById("chat-input"); if (inp && inp.value.trim() && !chat.loading) { chat.send(inp.value.trim()); inp.value = ""; } }}
                      disabled={chat.loading}
                      className={`p-2 rounded-xl cursor-pointer disabled:opacity-30 ${
                        dark ? "text-white/60 hover:text-emerald-400 hover:bg-white/5" : "text-slate-400 hover:text-emerald-500 hover:bg-slate-100"
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            )}

            <button onClick={() => chat.setOpen((p) => !p)}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg cursor-pointer transition-all duration-200 active:scale-90 ${
                chat.open
                  ? "bg-red-500/20 text-red-400"
                  : "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-emerald-500/30 hover:shadow-emerald-500/50"
              }`}
            >
              {chat.open ? <IconClose /> : <IconChat />}
            </button>
          </div>
        </div>
      </SignedIn>
    </>
  );
}
