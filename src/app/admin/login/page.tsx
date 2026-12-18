"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("owner@seikoshop.local");
  const [password, setPassword] = useState("seiko-admin-dev");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error signing in.");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <div className="art-frame rounded-xl p-8">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-ember-400">
          <Lock className="h-3.5 w-3.5" />
          Owner Studio Access
        </div>
        <h1 className="mt-3 font-serif text-3xl text-ivory-50">
          Sign in to SeikoShop Studio
        </h1>
        <p className="mt-2 text-xs text-ivory-400">
          Bulk upload artwork, tag themes, schedule seasonal windows, and review
          weekly digest alerts.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-xs text-ivory-300">Owner email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1.5 w-full rounded-md border border-white/[0.12] bg-obsidian-950 px-3.5 py-2.5 text-base text-ivory-50 outline-none focus:border-ember-400"
            />
          </label>

          <label className="block">
            <span className="text-xs text-ivory-300">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1.5 w-full rounded-md border border-white/[0.12] bg-obsidian-950 px-3.5 py-2.5 text-base text-ivory-50 outline-none focus:border-ember-400"
            />
          </label>

          {error && (
            <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-ember-500 px-4 py-3 text-sm font-medium text-obsidian-950 transition-transform duration-150 ease-out hover:bg-ember-400 active:scale-[0.99] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Enter Studio"}
          </button>
        </form>

        <p className="mt-5 border-t border-white/[0.07] pt-4 font-mono text-[11px] text-ivory-400">
          Local dev defaults are prefilled (`ADMIN_EMAIL` / `ADMIN_PASSWORD` in
          `.env.example`).
        </p>
      </div>
    </div>
  );
}
