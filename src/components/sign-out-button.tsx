"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export function SignOutButton({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
      <span className="min-w-0 flex-1 truncate text-ink-soft" title={email}>
        {email}
      </span>
      <button
        onClick={signOut}
        disabled={busy}
        className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-ink-soft hover:bg-surface-2 hover:text-ink disabled:opacity-60"
      >
        <LogOut className="size-4" aria-hidden />
        Uitloggen
      </button>
    </div>
  );
}
