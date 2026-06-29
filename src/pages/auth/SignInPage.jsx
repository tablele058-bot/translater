import { SignIn } from "@clerk/clerk-react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Text, Float, Stars } from "@react-three/drei";
import { useRef, Suspense, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TranslatoGlobe } from "./TranslatoGlobe";
import { AuthLeftPanel } from "./AuthLeftPanel";
import { SIGNIN_DEMO_PAIRS } from "./authConstants";

function LandingScene() {
  const groupRef = useRef();

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.05;
      groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      <Stars radius={50} depth={50} count={2000} factor={4} saturation={0} fade speed={1} />
      <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
        <Text position={[-2, 1, 0]} fontSize={0.4} color="#34d399">console.log("Hello World");</Text>
      </Float>
      <Float speed={2.5} rotationIntensity={0.8} floatIntensity={1.5}>
        <Text position={[1.5, -0.5, 1]} fontSize={0.35} color="#a78bfa">print("Hola Mundo")</Text>
      </Float>
      <Float speed={1.5} rotationIntensity={0.2} floatIntensity={1.2}>
        <Text position={[0, -1.5, -1]} fontSize={0.5} color="#67e8f9">System.out.println("Ciao");</Text>
      </Float>
      <mesh>
        <octahedronGeometry args={[0.8, 0]} />
        <meshStandardMaterial color="#059669" wireframe emissive="#10b981" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

export default function SignInPage() {
  const [showSignIn, setShowSignIn] = useState(() => window.location.pathname === "/sign-in");

  return (
    <div className="min-h-dvh flex bg-[#03030a] font-sans antialiased overflow-hidden relative">
      <AnimatePresence mode="wait">

        {!showSignIn && (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.95 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#03030a]"
          >
            <div className="absolute inset-0 -z-10">
              <Canvas camera={{ position: [0, 0, 5], fov: 60 }}>
                <ambientLight intensity={0.2} />
                <directionalLight position={[2, 2, 2]} intensity={2} color="#10b981" />
                <Suspense fallback={null}><LandingScene /></Suspense>
              </Canvas>
            </div>

            <div className="z-10 text-center flex flex-col items-center p-6 backdrop-blur-sm rounded-3xl border border-white/10 bg-black/20">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400/30 to-teal-500/20 border border-emerald-400/25 flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
                </svg>
              </div>
              <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter mb-4">
                Decode the <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">Syntax</span><br/>of the World.
              </h1>
              <p className="text-white/50 max-w-lg mb-8 text-lg">
                Real-time, neural-powered translation for text, voice, and syntax. Breaking barriers down to the native level.
              </p>
              <button
                onClick={() => { window.location.href = '/sign-in'; }}
                className="px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl shadow-[0_0_40px_rgba(16,185,129,0.3)] transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                Continue to Platform
              </button>
            </div>
          </motion.div>
        )}

        {showSignIn && (
          <motion.div
            key="signin"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            className="w-full flex min-h-dvh relative"
          >
            <div className="hidden lg:flex lg:w-[55%] xl:w-[58%] relative z-0 bg-slate-50 overflow-hidden">
              <div className="absolute inset-0 opacity-30">
                <Canvas camera={{ position: [0, 0, 3.2], fov: 52 }}>
                  <ambientLight intensity={0.5} />
                  <directionalLight position={[3, 2, 2]} intensity={2.5} color="#a7f3d0" />
                  <pointLight position={[-3,-2,-1]} intensity={1.5} color="#8b5cf6" />
                  <pointLight position={[2,-3, 2]} intensity={0.8} color="#06b6d4" />
                  <Suspense fallback={null}><TranslatoGlobe /></Suspense>
                </Canvas>
              </div>
              <AuthLeftPanel pairs={SIGNIN_DEMO_PAIRS} />
            </div>

            <div className="w-full lg:flex-1 flex items-center justify-center relative z-10 px-6 py-10 bg-white">
              <div className="hidden lg:block absolute left-0 top-0 bottom-0 w-px bg-slate-200" />

              <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.9, ease: [0.22,1,0.36,1] }} className="w-full max-w-sm relative z-10">
                <div className="lg:hidden text-center mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400/25 to-teal-500/20 border border-emerald-400/20 flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
                    </svg>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">onlinetranslato</h2>
                  <p className="text-sm text-slate-500 mt-1">Translate across 160+ languages</p>
                </div>

                <div className="mb-7 hidden lg:block">
                  <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Welcome back</h2>
                  <p className="text-sm text-slate-500 mt-1">Sign in to continue translating</p>
                </div>

                <div className="relative group">
                  <SignIn
                    routing="path"
                    path="/sign-in"
                    afterSignInUrl="/"
                    appearance={{
                      elements: {
                        rootBox: "w-full",
                        card: [
                          "rounded-2xl shadow-none p-7",
                          "bg-slate-50/95",
                          "border border-slate-200",
                          "backdrop-blur-3xl relative z-10",
                        ].join(" "),
                        headerTitle: "text-lg font-bold text-slate-900",
                        headerSubtitle: "text-slate-500 text-sm",
                        socialButtonsBlockButton: "rounded-xl h-11 font-medium text-sm transition-all duration-200 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:shadow-sm",
                        formButtonPrimary: "rounded-xl h-12 font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white transition-all duration-300 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/35 hover:-translate-y-0.5",
                        formFieldLabel: "text-slate-600 text-xs font-semibold tracking-wide uppercase",
                        formFieldInput: "rounded-xl h-11 text-sm transition-all duration-200 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/25",
                        footerActionText: "text-slate-500 text-sm",
                        footerActionLink: "text-emerald-500 hover:text-emerald-400 font-semibold transition-colors",
                        dividerLine: "bg-slate-200",
                        dividerText: "text-slate-400 text-xs",
                        identityPreviewText: "text-slate-900 font-semibold text-sm",
                        identityPreviewEditButton: "text-emerald-500 hover:text-emerald-400 font-semibold",
                        cardBox: "shadow-none",
                        alert: "bg-red-50 border-red-100 rounded-xl px-4 py-3",
                        alertText: "text-red-600 text-sm font-medium",
                      },
                    }}
                  />
                </div>

                <div className="flex items-center justify-center gap-5 mt-6">
                  {[
                    { icon: "\ud83d\udd12", text: "Secure login" },
                    { icon: "\u26a1", text: "Instant access" },
                    { icon: "\ud83c\udf0d", text: "160+ languages" },
                  ].map(({ icon, text }) => (
                    <div key={text} className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                      <span>{icon}</span><span>{text}</span>
                    </div>
                  ))}
                </div>

                <p className="text-center text-[11px] text-slate-400 mt-4 font-medium">
                  By signing in you agree to our{" "}
                  <a href="/terms" className="underline underline-offset-2 text-emerald-600 hover:text-emerald-500 transition-colors">
                    Terms of Service
                  </a>
                </p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
