"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";

type Mode = "login" | "signup";

const INPUT =
  "mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[0.95rem] outline-none focus:border-pen focus:ring-2 focus:ring-pen/25";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = params.get("next");
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "signup") {
        const res = await fetch("/api/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) throw new Error(body.error ?? "Account aanmaken mislukt");
      }
      const { error } = await createClient().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) {
        throw new Error(/invalid/i.test(error.message) ? "E-mailadres of wachtwoord klopt niet." : error.message);
      }
      router.replace(target);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1 text-sm font-medium" role="tablist">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`rounded-lg px-3 py-2 ${mode === m ? "bg-surface text-ink shadow-sm" : "text-ink-soft hover:text-ink"}`}
          >
            {m === "login" ? "Inloggen" : "Account aanmaken"}
          </button>
        ))}
      </div>

      <label className="block text-sm font-medium" htmlFor="email">
        E-mailadres
      </label>
      <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />

      <label className="mt-4 block text-sm font-medium" htmlFor="password">
        Wachtwoord
      </label>
      <input
        id="password"
        type="password"
        required
        minLength={mode === "signup" ? 8 : undefined}
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={INPUT}
      />
      {mode === "signup" && <p className="mt-1.5 text-xs text-ink-faint">Minstens 8 tekens. Alleen uitgenodigde e-mailadressen kunnen een account maken.</p>}

      {error && (
        <p className="mt-4 rounded-lg bg-red/10 px-3 py-2 text-sm text-red" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-5 w-full rounded-xl bg-pen px-4 py-2.5 font-medium text-white hover:brightness-110 disabled:opacity-60 dark:text-[#10172a]"
      >
        {busy ? "Even geduld…" : mode === "login" ? "Inloggen" : "Account aanmaken"}
      </button>
    </form>
  );
}
