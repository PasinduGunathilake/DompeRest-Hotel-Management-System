"use client";

import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authClient } from "@/lib/auth-client";
import { loginSchema, type LoginFormValues } from "@/lib/validations/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { Hotel, Lock, Mail, AlertCircle, LogIn, Eye, EyeOff } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (formData: LoginFormValues) => {
    setError("");

    try {
      const { data, error: signInError } = await authClient.signIn.email(formData);

      if (signInError) {
        setError(signInError.message ?? "Invalid email or password.");
      } else if (data) {
        const role = (data.user as { role?: string }).role;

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
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-4 font-sans">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo / Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30 mb-4">
            <Hotel className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Grand HMS
          </h1>
          <p className="text-indigo-300 text-sm mt-1">
            Hotel Management System — Staff Portal
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
          <h2 className="text-xl font-bold text-white mb-1">
            Welcome back
          </h2>
          <p className="text-sm text-indigo-300 mb-6">
            Sign in to access your staff dashboard.
          </p>

          {error && (
            <div className="flex items-center gap-2.5 p-3.5 mb-6 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-xs font-semibold text-indigo-200 uppercase tracking-wider">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-5 w-5 text-indigo-400" />
                <input
                  id="login-email"
                  type="email"
                  placeholder="Enter your email"
                  className={`login-input w-full pl-11 pr-4 py-2.5 bg-white/5 border rounded-xl text-white placeholder-indigo-400/50 focus:outline-none focus:ring-2 transition-all text-sm ${
                    errors.email
                      ? "border-rose-500/60 focus:ring-rose-500/40 focus:border-rose-500/60"
                      : "border-white/10 focus:ring-blue-500/40 focus:border-blue-500/40"
                  }`}
                  autoComplete="email"
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-rose-300 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="text-xs font-semibold text-indigo-200 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-5 w-5 text-indigo-400" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className={`login-input w-full pl-11 pr-12 py-2.5 bg-white/5 border rounded-xl text-white placeholder-indigo-400/50 focus:outline-none focus:ring-2 transition-all text-sm ${
                    errors.password
                      ? "border-rose-500/60 focus:ring-rose-500/40 focus:border-rose-500/60"
                      : "border-white/10 focus:ring-blue-500/40 focus:border-blue-500/40"
                  }`}
                  autoComplete="current-password"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-2.5 text-indigo-400 hover:text-white transition-colors p-0.5"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-rose-300 mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Authenticating...
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  Sign In
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/5 text-center">
            <p className="text-xs text-indigo-400">
              Contact your system administrator for account issues.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-indigo-500 mt-6">
          © {new Date().getFullYear()} Grand Hotel Management System
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-slate-400">
        Loading portal...
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
