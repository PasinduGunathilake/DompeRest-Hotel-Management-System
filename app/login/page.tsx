"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, User, AlertCircle, LogIn, Eye, EyeOff } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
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
        // Fetch session to determine role-based redirect
        const sessionRes = await fetch("/api/auth/session");
        const session = await sessionRes.json();
        const role = session?.user?.role;

        let redirectUrl = callbackUrl;
        if (callbackUrl === "/" || callbackUrl === "/login") {
          switch (role) {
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
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0d1527] px-4 py-12 font-sans selection:bg-blue-600 selection:text-white">
      <div className="w-full max-w-[450px] flex flex-col items-center">
        {/* Logo / Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-[#2563eb] text-white shadow-lg shadow-blue-500/20">
            <svg
              className="w-8 h-8 text-white fill-current"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Hotel Bed Icon"
            >
              {/* Head / Pillow */}
              <circle cx="6.5" cy="11.5" r="2.2" />
              {/* Bed Frame & Headboard/Footboard with blanket */}
              <path d="M2 6.5C2 5.67 2.67 5 3.5 5S5 5.67 5 6.5V9h14.5c1.93 0 3.5 1.57 3.5 3.5v5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5V16H5v1.5C5 18.33 4.33 19 3.5 19S2 18.33 2 17.5v-11zm18 6.5c0-.83-.67-1.5-1.5-1.5H11c-.83 0-1.5.67-1.5 1.5v1.5H20V13z" />
            </svg>
          </div>
          <h1 className="text-[28px] font-bold text-white tracking-tight mt-4 mb-1">
            GrandPlaza
          </h1>
          <p className="text-[13px] text-slate-400 font-normal">
            Hotel Management System — Staff Portal
          </p>
        </div>

        {/* Login Card */}
        <div className="w-full bg-[#141d2f] border border-[#222f46] rounded-2xl p-8 sm:p-10 shadow-2xl shadow-black/40">
          <h2 className="text-[24px] font-bold text-white tracking-tight mb-1.5">
            Welcome back
          </h2>
          <p className="text-[13px] text-slate-400 mb-7">
            Sign in to access your staff dashboard.
          </p>

          {error && (
            <div className="flex items-center gap-2.5 p-3 mb-6 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2"
              >
                USERNAME
              </label>
              <div className="relative flex items-center bg-[#1c2638] border border-[#2a384f] rounded-lg focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all">
                <User className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full bg-transparent pl-10 pr-3.5 py-3 text-sm text-white placeholder-slate-500 focus:outline-none font-normal"
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2"
              >
                PASSWORD
              </label>
              <div className="relative flex items-center bg-[#1c2638] border border-[#2a384f] rounded-lg focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all">
                <Lock className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-transparent pl-10 pr-10 py-3 text-sm text-white placeholder-slate-500 focus:outline-none font-normal tracking-wider"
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
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 h-12 bg-[#2563eb] hover:bg-[#1d4ed8] active:bg-[#1e40af] text-white font-semibold text-sm rounded-lg flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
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
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 stroke-[2.5]" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>

          <p className="text-xs text-slate-400 text-center mt-7 font-normal">
            Contact your system administrator for account issues.
          </p>
        </div>

        {/* Footer info below card */}
        <div className="mt-6 text-center">
          <p className="text-xs text-slate-500 mb-2">
            © 2026 Grand Hotel Management System
          </p>
          <div className="flex items-center justify-center gap-5 text-xs text-slate-400">
            <a href="#" className="hover:text-slate-300 transition-colors">
              Support
            </a>
            <a href="#" className="hover:text-slate-300 transition-colors">
              Privacy Policy
            </a>
            <a href="#" className="hover:text-slate-300 transition-colors">
              Terms
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0d1527] text-slate-400">
          Loading portal...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

