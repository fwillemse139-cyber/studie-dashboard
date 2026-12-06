import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Inloggen" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-sm">
        <p className="text-sm text-ink-faint">Studiedashboard</p>
        <h1 className="mt-1 text-3xl leading-tight font-semibold tracking-tight">
          Verder met leren
        </h1>
        <p className="mt-3 text-ink-soft">
          Iedereen leert van dezelfde aantekeningen. Je account houdt je eigen voortgang, toetsen en herhaalrij bij.
        </p>
        <Suspense fallback={<div className="mt-8 h-72 rounded-2xl border border-line bg-surface" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
