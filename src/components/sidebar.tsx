"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, ChevronDown, Layers, LayoutDashboard, Menu, Shuffle, Target, X } from "lucide-react";
import type { MasteryTone } from "@/lib/mastery";
import { toneDot } from "./tone";
import { SyncButton } from "./sync-button";
import { ThemeToggle } from "./theme-toggle";
import { SignOutButton } from "./sign-out-button";

export interface NavChapter {
  id: string;
  title: string;
  mastery: number;
  subs: { id: string; title: string; tone: MasteryTone }[];
}

export function Sidebar({
  courseTitle,
  chapters,
  lastSyncedAt,
  userEmail,
}: {
  courseTitle: string;
  chapters: NavChapter[];
  lastSyncedAt: string | null;
  userEmail: string | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(true)} className="rounded-lg p-1.5 hover:bg-surface-2" aria-label="Open menu">
          <Menu className="size-5" />
        </button>
        <span className="truncate font-semibold">{courseTitle}</span>
      </div>

      {open && <div className="fixed inset-0 z-40 bg-ink/30 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <aside
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-line bg-surface transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-start justify-between gap-2 px-5 pt-5 pb-4">
          <div className="min-w-0">
            <p className="text-sm text-ink-faint">Study dashboard</p>
            <p className="truncate text-lg leading-tight font-semibold tracking-tight">{courseTitle}</p>
          </div>
          <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-surface-2 lg:hidden" aria-label="Close menu">
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
          <ul className="space-y-0.5">
            <NavItem href="/" icon={LayoutDashboard} label="Overview" active={pathname === "/"} />
            <NavItem href="/toets" icon={Shuffle} label="Practice quiz" active={pathname.startsWith("/toets")} />
            <NavItem href="/flashcards" icon={Layers} label="Flashcards" active={pathname.startsWith("/flashcards")} />
            <NavItem href="/oefenen" icon={Target} label="CFA-style questions" active={pathname.startsWith("/oefenen")} />
          </ul>

          <p className="mt-6 mb-2 px-3 text-sm font-medium text-ink-faint">Study material</p>
          <ul className="space-y-1">
            {chapters.map((ch, i) => (
              <ChapterNode key={ch.id} ch={ch} index={i + 1} pathname={pathname} />
            ))}
          </ul>
        </nav>

        <div className="space-y-2 border-t border-line p-3">
          <SyncButton lastSyncedAt={lastSyncedAt} />
          <ThemeToggle />
          {userEmail && <SignOutButton email={userEmail} />}
        </div>
      </aside>
    </>
  );
}

function NavItem({ href, icon: Icon, label, active }: { href: string; icon: typeof BookOpen; label: string; active: boolean }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[0.95rem] transition-colors ${active ? "bg-pen-soft font-medium text-pen" : "text-ink-soft hover:bg-surface-2 hover:text-ink"}`}
      >
        <Icon className="size-4.5" aria-hidden />
        {label}
      </Link>
    </li>
  );
}

function ChapterNode({ ch, index, pathname }: { ch: NavChapter; index: number; pathname: string }) {
  const inChapter = pathname.startsWith(`/leren/${ch.id}`);
  const [expanded, setExpanded] = useState(true);
  return (
    <li>
      <div className="flex items-center">
        <Link
          href={`/leren/${ch.id}`}
          className={`flex min-w-0 flex-1 items-baseline gap-2 rounded-lg px-3 py-2 text-[0.95rem] ${pathname === `/leren/${ch.id}` ? "bg-pen-soft font-medium text-pen" : inChapter ? "font-medium text-ink" : "text-ink-soft hover:bg-surface-2 hover:text-ink"}`}
        >
          {/* Hoofdstukken zijn echt een reeks: nummering draagt informatie. */}
          <span className="text-sm text-ink-faint tabular-nums">{index}</span>
          <span className="truncate">{ch.title}</span>
          <span className="ml-auto text-xs text-ink-faint tabular-nums">{ch.mastery}%</span>
        </Link>
        <button
          onClick={() => setExpanded((e) => !e)}
          className="rounded-md p-1.5 text-ink-faint hover:bg-surface-2"
          aria-expanded={expanded}
          aria-label={`${expanded ? "Collapse" : "Expand"}: ${ch.title}`}
        >
          <ChevronDown className={`size-4 transition-transform ${expanded ? "" : "-rotate-90"}`} />
        </button>
      </div>
      {expanded && (
        <ul className="mt-0.5 ml-[1.15rem] space-y-0.5 border-l border-line pl-2">
          {ch.subs.map((s) => {
            const href = `/leren/${ch.id}/${s.id}`;
            const active = pathname === href;
            return (
              <li key={s.id}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm ${active ? "bg-pen-soft font-medium text-pen" : "text-ink-soft hover:bg-surface-2 hover:text-ink"}`}
                >
                  <span className={`size-2 shrink-0 rounded-full ${toneDot[s.tone]}`} aria-hidden />
                  <span className="truncate">{s.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}
