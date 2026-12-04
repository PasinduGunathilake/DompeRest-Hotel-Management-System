"use client";

import { Suspense, useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Lock,
  User,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  Building2,
  Sparkles,
} from "lucide-react";
import { motion } from "framer-motion";
import { loginSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [greeting, setGreeting] = useState("Welcome");

  useEffect(() => {
    const hours = new Date().getHours();
    if (hours < 12) setGreeting("Good morning");
    else if (hours < 18) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const validation = validateData(loginSchema, { username, password });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        username,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError(
          result.error === "CredentialsSignin"
            ? "Invalid username or password."
            : result.error
        );
      } else if (result?.ok) {
        const sessionRes = await fetch("/api/auth/session");
        const session = await sessionRes.json();
        const role = session?.user?.role;

        let redirectUrl = callbackUrl;
        if (callbackUrl === "/" || callbackUrl === "/login") {
          switch (role) {
            case "SystemAdmin":
              redirectUrl = "/system-admin";
              break;
            case "Owner":
            case "Manager":
              redirectUrl = "/dashboard";
              break;
            case "Receptionist":
              redirectUrl = "/receptionist";
              break;
            case "Cleaner":
              redirectUrl = "/cleaner";
              break;
            case "Cooker":
              redirectUrl = "/kitchen";
              break;
            default:
              redirectUrl = "/unassigned";
          }
        }
        router.push(redirectUrl);
        router.refresh();
      }
    } catch {
      setError("An unexpected network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#0a0f1d] text-slate-100 flex items-center justify-center p-3 sm:p-6 lg:p-10 font-sans selection:bg-[#2563eb] selection:text-white overflow-hidden">
      
      {/* 🔮 Deep Midnight & Royal Indigo Framer Motion Background Animation */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        
        {/* Animated Royal Blue Glow Orb 1 - Top Left */}
        <motion.div
          animate={{
            x: [0, 90, -40, 0],
            y: [0, -70, 50, 0],
            scale: [1, 1.25, 0.9, 1],
          }}
          transition={{
            duration: 14,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -top-16 -left-16 w-[500px] h-[500px] rounded-full bg-blue-600/30 blur-[110px]"
        />

        {/* Animated Deep Indigo/Purple Glow Orb 2 - Bottom Right */}
        <motion.div
          animate={{
            x: [0, -80, 60, 0],
            y: [0, 80, -60, 0],
            scale: [1, 1.3, 0.95, 1],
          }}
          transition={{
            duration: 17,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -bottom-20 -right-20 w-[550px] h-[550px] rounded-full bg-indigo-600/30 blur-[120px]"
        />

        {/* Animated Electric Violet Glow Orb 3 - Top Right */}
        <motion.div
          animate={{
            x: [0, -60, 40, 0],
            y: [0, 50, -40, 0],
            scale: [0.9, 1.2, 0.85, 0.9],
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-10 right-1/4 w-[420px] h-[420px] rounded-full bg-violet-600/25 blur-[100px]"
        />

        {/* Floating Ambient Glowing Particles */}
        {[
          { id: 1, top: "15%", left: "18%", size: "w-3 h-3", color: "bg-blue-400/70", dur: 6, x: 25, y: -30 },
          { id: 2, top: "75%", left: "12%", size: "w-4 h-4", color: "bg-indigo-400/60", dur: 8, x: -30, y: -45 },
          { id: 3, top: "22%", left: "82%", size: "w-3.5 h-3.5", color: "bg-violet-400/60", dur: 7, x: -25, y: 35 },
          { id: 4, top: "82%", left: "88%", size: "w-5 h-5", color: "bg-blue-500/60", dur: 9, x: 30, y: -40 },
          { id: 5, top: "48%", left: "6%", size: "w-3 h-3", color: "bg-cyan-400/70", dur: 7.5, x: 20, y: 25 },
        ].map((p) => (
          <motion.div
            key={p.id}
            animate={{
              x: [0, p.x, -p.x, 0],
              y: [0, p.y, p.y / 2, 0],
              opacity: [0.3, 0.9, 0.3],
              scale: [1, 1.3, 0.9, 1],
            }}
            transition={{
              duration: p.dur,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className={`absolute ${p.size} ${p.color} rounded-full blur-[1px] shadow-lg shadow-blue-500/40`}
            style={{ top: p.top, left: p.left }}
          />
        ))}

        {/* Dark Grid Lines Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b25_1px,transparent_1px),linear-gradient(to_bottom,#1e293b25_1px,transparent_1px)] bg-[size:36px_36px]" />
      </div>

      {/* Main Luxury Dark Glass Split Container */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 w-full max-w-5xl bg-[#111827]/90 backdrop-blur-2xl border border-slate-800/80 rounded-[32px] shadow-2xl shadow-black/80 overflow-hidden grid grid-cols-1 md:grid-cols-2 min-h-[580px] transition-all"
      >
        
        {/* Left Form Section */}
        <div className="flex flex-col justify-between p-6 sm:p-8 md:p-10">
          <div>
            {/* Top Brand Logo */}
            <div className="flex items-center gap-2.5 mb-8">
              <div className="h-9 w-9 rounded-xl bg-[#2563eb] flex items-center justify-center text-white shadow-md shadow-blue-500/25">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight text-white">
                  DompeRest HMS
                </span>
              </div>
            </div>

            {/* Title */}
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Sign In
              </h1>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#38bdf8]" />
                <span>{greeting}! Enter your staff credentials to continue.</span>
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2.5 p-3 mb-5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs animate-in fade-in duration-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-semibold text-slate-300 mb-1.5"
                >
                  Username
                </label>
                <div className={`relative flex items-center bg-[#1a2333] border rounded-xl transition-all ${
                  fieldErrors.username
                    ? "border-rose-500 ring-2 ring-rose-500/25"
                    : "border-[#2b3952] focus-within:border-[#2563eb] focus-within:ring-2 focus-within:ring-[#2563eb]/25"
                }`}>
                  <User className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (fieldErrors.username) setFieldErrors((prev) => ({ ...prev, username: undefined }));
                    }}
                    placeholder="Enter your username"
                    className="w-full bg-transparent pl-10 pr-3.5 py-3 text-sm text-white placeholder-slate-500 focus:outline-none font-normal"
                    autoComplete="username"
                  />
                </div>
                <FormFieldError error={fieldErrors.username} />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className={`relative flex items-center bg-[#1a2333] border rounded-xl transition-all ${
                  fieldErrors.password
                    ? "border-rose-500 ring-2 ring-rose-500/25"
                    : "border-[#2b3952] focus-within:border-[#2563eb] focus-within:ring-2 focus-within:ring-[#2563eb]/25"
                }`}>
                  <Lock className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    placeholder="••••••••"
                    className="w-full bg-transparent pl-10 pr-10 py-3 text-sm text-white placeholder-slate-500 focus:outline-none font-normal"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-slate-400 hover:text-slate-200 transition-colors p-1 focus:outline-none cursor-pointer"
                    tabIndex={-1}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <FormFieldError error={fieldErrors.password} />
              </div>

              {/* Vibrant Blue Primary Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 h-11 bg-[#2563eb] hover:bg-[#1d4ed8] active:bg-[#1e40af] text-white font-medium text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <>
                    <svg
                      className="animate-spin h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </button>
            </form>
          </div>

          {/* Bottom Info */}
          <div className="mt-8 pt-4 flex items-center justify-between text-xs text-slate-500 border-t border-slate-800">
            <div className="flex items-center gap-1.5 text-blue-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Encrypted Role Portal</span>
            </div>
            <span>© 2026 DompeRest HMS</span>
          </div>
        </div>

        {/* Right Hero Section - Luxury Hotel Lobby Aesthetic Card with Dark Contrast */}
        <div className="hidden md:block p-3 sm:p-4">
          <div className="relative h-full w-full rounded-[24px] sm:rounded-[28px] overflow-hidden bg-slate-900 border border-slate-800 min-h-[480px]">
            {/* Direct reliable image render */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/login-hero.jpg"
              alt="Grand Luxury Hotel Reception Lobby & Concierge"
              className="absolute inset-0 w-full h-full object-cover object-center transform hover:scale-105 transition-transform duration-700 ease-out"
            />

            {/* Deep Dark Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0f1d]/90 via-[#0a0f1d]/20 to-transparent pointer-events-none" />

            <div className="absolute bottom-6 left-6 right-6 p-4 sm:p-5 rounded-2xl bg-[#0d1527]/85 backdrop-blur-xl border border-white/10 shadow-2xl text-white">
              <div className="flex items-center gap-2 mb-1">
                <span className="h-2 w-2 rounded-full bg-[#2563eb] animate-ping" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                  Hotel Management Suite
                </span>
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-100 leading-snug">
                Effortless management for all Staffs and operations.
              </h3>
            </div>
          </div>
        </div>

      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0a0f1d] text-slate-400">
          Loading DompeRest HMS Portal...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
