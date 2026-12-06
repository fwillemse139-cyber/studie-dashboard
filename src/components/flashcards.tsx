"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import type { AttemptResult, Flashcard } from "@/lib/schema";

interface Props {
  title: string;
  chapterId: string;
  cards: Flashcard[];
  subTitles: Record<string, string>;
  backHref: string;
}

const RATINGS: { result: AttemptResult; label: string; key: string; cls: string }[] = [
  { result: 0, label: "Wist ik niet", key: "1", cls: "border-red/40 hover:bg-red-soft text-red" },
  { result: 0.5, label: "Twijfel", key: "2", cls: "border-amber/40 hover:bg-amber-soft text-amber" },
  { result: 1, label: "Wist ik", key: "3", cls: "border-green/40 hover:bg-green-soft text-green" },
];

/**
 * Active recall: eerst zelf het antwoord ophalen, dan omdraaien en eerlijk
 * beoordelen. Kaarten die je niet wist komen aan het eind van de stapel terug.
 */
export function Flashcards({ title, chapterId, cards: initialCards, subTitles, backHref }: Props) {
  const [cards] = useState(initialCards);
  const router = useRouter();
  const startedAt = useRef(new Date().toISOString());
  const [deck, setDeck] = useState(cards);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  // Eerste beoordeling per kaart telt voor de beheersing.
  const [firstRating, setFirstRating] = useState<Record<string, AttemptResult>>({});
  const [saved, setSaved] = useState<"idle" | "saving" | "done" | "error">("idle");

  const card = deck[pos];
  const finished = pos >= deck.length;

  const save = useCallback(
    (ratings: Record<string, AttemptResult>) => {
      setSaved("saving");
      fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: "flashcards",
          targetId: chapterId,
          startedAt: startedAt.current,
          answers: cards.map((c) => ({ questionId: c.id, subchapterId: c.subchapterId, chapterId: c.chapterId, result: ratings[c.id] ?? 0 })),
        }),
      })
        .then((r) => {
          if (!r.ok) throw new Error();
          setSaved("done");
          router.refresh();
        })
        .catch(() => setSaved("error"));
    },
    [cards, chapterId, router],
  );

  const rate = useCallback(
    (result: AttemptResult) => {
      if (!card || !flipped) return;
      const ratings = card.id in firstRating ? firstRating : { ...firstRating, [card.id]: result };
      const nextDeck = result < 1 ? [...deck, card] : deck; // niet geweten: terug achteraan
      setFirstRating(ratings);
      setDeck(nextDeck);
      setFlipped(false);
      setPos(pos + 1);
      if (pos + 1 >= nextDeck.length) save(ratings);
    },
    [card, flipped, firstRating, deck, pos, save],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
      const r = RATINGS.find((x) => x.key === e.key);
      if (r) rate(r.result);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rate, finished]);

  const known = Object.values(firstRating).filter((r) => r === 1).length;

  return (
    <div className="mx-auto max-w-2xl px-5 py-8 lg:py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-ink-faint">Flashcards</p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        </div>
        <Link href={backHref} className="rounded-lg p-2 text-ink-faint hover:bg-surface-2 hover:text-ink" aria-label="Stoppen">
          <X className="size-5" />
        </Link>
      </div>

      {cards.length === 0 ? (
        <p className="mt-8 text-ink-soft">Nog geen flashcards voor deze selectie.</p>
      ) : finished ? (
        <section className="mt-8 rounded-2xl border border-line bg-surface p-8 text-center">
          <p className="text-sm text-ink-faint">Stapel afgerond</p>
          <p className="mt-2 text-4xl font-semibold tabular-nums">
            {known} / {cards.length}
          </p>
          <p className="mt-1 text-ink-soft">kaarten wist je in één keer.</p>
          <p className="mt-3 text-sm text-ink-faint" aria-live="polite">
            {saved === "saving" && "Voortgang opslaan…"}
            {saved === "done" && "Beheersing bijgewerkt."}
            {saved === "error" && <span className="text-red">Opslaan mislukt.</span>}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <button
              onClick={() => {
                setDeck(shuffleCards(cards));
                setPos(0);
                setFirstRating({});
                setSaved("idle");
                startedAt.current = new Date().toISOString();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 font-medium hover:bg-surface-2"
            >
              <RotateCcw className="size-4" aria-hidden /> Opnieuw
            </button>
            <Link href={backHref} className="rounded-xl bg-pen px-4 py-2 font-medium text-white hover:brightness-110 dark:text-[#10172a]">
              Klaar
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className="mt-6 flex items-center gap-3 text-sm text-ink-faint">
            <span className="tabular-nums">
              {Math.min(Object.keys(firstRating).length + 1, cards.length)} / {cards.length}
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-pen transition-[width]" style={{ width: `${(Object.keys(firstRating).length / cards.length) * 100}%` }} />
            </div>
            {deck.length > cards.length && <span>{deck.length - pos} te gaan</span>}
          </div>

          <button
            key={`${card.id}-${pos}`}
            onClick={() => setFlipped((f) => !f)}
            className="flip mt-6 block w-full text-left"
            data-flipped={flipped}
            aria-label={flipped ? "Kaart omdraaien naar vraag" : "Kaart omdraaien naar antwoord"}
          >
            <div className="flip-inner relative min-h-72">
              <div className="flip-face absolute inset-0 flex flex-col rounded-2xl border border-line bg-surface p-8 shadow-[0_1px_0_var(--line),0_12px_30px_-18px_rgba(24,35,61,0.35)]">
                <p className="text-sm text-ink-faint">{subTitles[card.subchapterId]}</p>
                <p className="my-auto py-6 text-center font-serif text-2xl leading-snug">{card.front}</p>
                <p className="text-center text-sm text-ink-faint">Haal het antwoord eerst zelf op. Klik of druk op spatie om om te draaien.</p>
              </div>
              <div className="flip-face flip-back absolute inset-0 flex flex-col rounded-2xl border border-pen/30 bg-pen-soft p-8">
                <p className="text-sm text-ink-faint">{card.front}</p>
                <div className="my-auto flex flex-col items-center gap-3 py-4">
                  {card.backImage && (
                    <div className="max-w-full overflow-x-auto rounded-xl bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element -- statische afbeelding uit Notion */}
                      <img src={card.backImage} alt={`Antwoord: ${card.front}`} className="max-h-44 max-w-full" />
                    </div>
                  )}
                  {card.back && <p className="text-center font-serif text-xl leading-relaxed">{card.back}</p>}
                </div>
              </div>
            </div>
          </button>

          <div className={`mt-5 grid grid-cols-3 gap-2 transition-opacity ${flipped ? "opacity-100" : "pointer-events-none opacity-0"}`} aria-hidden={!flipped}>
            {RATINGS.map((r) => (
              <button key={r.key} onClick={() => rate(r.result)} tabIndex={flipped ? 0 : -1} className={`rounded-xl border-2 bg-surface px-3 py-2.5 font-medium ${r.cls}`}>
                {r.label}
                <span className="ml-1.5 text-xs opacity-60">{r.key}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function shuffleCards<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
