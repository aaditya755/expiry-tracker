"use client";

import { useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";

const INPUT =
  "w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#F5A623]";
const LABEL = "text-[#1C2B3A] font-semibold text-sm mb-1 block";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await (isSignup ? api.signup(form) : api.login(form));
      // A full load, so nothing cached while signed out is reused.
      window.location.assign("/");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FDFAF5] pb-10">
      <div className="bg-[#1C2B3A] px-5 pt-12 pb-6">
        <p className="text-[#F5A623] text-xs font-mono tracking-widest uppercase mb-1">
          ExpiryGuard
        </p>
        <h1 className="text-white text-2xl font-bold">
          {isSignup ? "Create Account" : "Sign In"}
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          {isSignup
            ? "Keep your kitchen list on every device"
            : "Welcome back to your kitchen"}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="px-4 mt-6 space-y-4 max-w-md mx-auto">
        {isSignup && (
          <div>
            <label htmlFor="name" className={LABEL}>
              Name
            </label>
            <input
              id="name"
              name="name"
              autoComplete="name"
              required
              maxLength={80}
              value={form.name}
              onChange={handleChange}
              className={INPUT}
            />
          </div>
        )}
        <div>
          <label htmlFor="email" className={LABEL}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={handleChange}
            className={INPUT}
          />
        </div>
        <div>
          <label htmlFor="password" className={LABEL}>
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            minLength={isSignup ? 8 : undefined}
            value={form.password}
            onChange={handleChange}
            className={INPUT}
          />
          {isSignup && (
            <p className="text-slate-400 text-xs mt-1">At least 8 characters</p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-red-500 text-sm">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full bg-[#F5A623] text-white font-bold text-base py-4 rounded-2xl shadow-md active:scale-95 transition-transform disabled:opacity-60"
        >
          {busy ? "Please wait..." : isSignup ? "Create Account" : "Sign In"}
        </button>

        <p className="text-center text-sm text-slate-500">
          {isSignup ? "Already have an account? " : "New here? "}
          <Link
            href={isSignup ? "/login" : "/signup"}
            className="text-[#F5A623] font-semibold"
          >
            {isSignup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </form>
    </div>
  );
}
