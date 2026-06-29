import { SignUp } from "@clerk/clerk-react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, Suspense } from "react";
import { motion } from "framer-motion";
import { TranslatoGlobe } from "./TranslatoGlobe";
import { AuthLeftPanel } from "./AuthLeftPanel";
import { SIGNUP_DEMO_PAIRS } from "./authConstants";

export default function SignUpPage() {
  return (
    <div className="min-h-dvh flex font-sans antialiased overflow-hidden relative">
      <div className="hidden lg:flex lg:w-[55%] xl:w-[58%] relative z-0 bg-slate-50 overflow-hidden">
        <div className="absolute inset-0 opacity-60">
          <Canvas camera={{ position: [0, 0, 3.2], fov: 52 }}>
            <ambientLight intensity={0.5} />
            <directionalLight position={[3, 2, 2]} intensity={2.5} color="#a7f3d0" />
            <pointLight position={[-3,-2,-1]} intensity={1.5} color="#8b5cf6" />
            <pointLight position={[2,-3, 2]} intensity={0.8} color="#06b6d4" />
            <Suspense fallback={null}><TranslatoGlobe /></Suspense>
          </Canvas>
        </div>
        <AuthLeftPanel pairs={SIGNUP_DEMO_PAIRS} />
      </div>

      <div className="w-full lg:flex-1 flex items-center justify-center relative z-10 px-6 py-10 bg-white">
        <div className="hidden lg:block absolute left-0 top-0 bottom-0 w-px bg-slate-200" />

        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease: [0.22,1,0.36,1] }}
          className="w-full max-w-sm relative z-10"
        >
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
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Create your account</h2>
            <p className="text-sm text-slate-500 mt-1">Sign up to start translating</p>
          </div>

          <div className="relative group">
            <SignUp
              routing="path"
              path="/sign-up"
              afterSignUpUrl="/"
              signInUrl="/sign-in"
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
            By signing up you agree to our{" "}
            <a href="/terms" className="underline underline-offset-2 text-emerald-600 hover:text-emerald-500 transition-colors">
              Terms of Service
            </a>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
