/**
 * AI-laag van de pipeline, achter één interface zodat de provider
 * uitwisselbaar is. Fase 1 levert een `OfflineProvider` die zonder API-key
 * werkt (deterministische, eenvoudige vragen + "transcriptie volgt"); in
 * fase 2 koppelen we een echte vision/LLM-provider via AI_PROVIDER in .env.
 */
import type { GeneratedQuestion, KeyTerm, Subchapter } from "../../src/lib/schema";

export interface PhotoTranscription {
  transcription: string;
  diagramDescription?: string;
  /** Voorstel van de AI: bij welk subhoofdstuk hoort deze foto? */
  suggestedSubchapterId: string | null;
  confidence: number;
}

export interface AIProvider {
  readonly name: string;
  /** Vision: foto van handgeschreven notities -> gestructureerde tekst. */
  transcribePhoto(input: {
    file: string;
    imageBase64: string;
    mediaType: "image/jpeg" | "image/png" | "image/webp";
    candidates: Pick<Subchapter, "id" | "title" | "summary">[];
  }): Promise<PhotoTranscription>;
  /** Genereer oefenvragen (mc + open + flashcards) voor één subhoofdstuk. */
  generateQuestions(sub: Subchapter): Promise<GeneratedQuestion[]>;
}

/* ------------------------------------------------------------------ */

/**
 * Werkt zonder netwerk. Genereert flashcards uit kernbegrippen en
 * eenvoudige "welk begrip hoort bij deze definitie"-meerkeuzevragen.
 * Foto's krijgen een placeholder-transcriptie en worden gekoppeld op basis
 * van woorden in de bestandsnaam.
 */
export class OfflineProvider implements AIProvider {
  readonly name = "offline";

  async transcribePhoto({ file, candidates }: Parameters<AIProvider["transcribePhoto"]>[0]): Promise<PhotoTranscription> {
    const words = file.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    let best: { id: string; hits: number } | null = null;
    for (const c of candidates) {
      const hay = `${c.id} ${c.title}`.toLowerCase();
      const hits = words.filter((w) => hay.includes(w)).length;
      if (hits > 0 && (!best || hits > best.hits)) best = { id: c.id, hits };
    }
    return {
      transcription:
        "This photo has not been transcribed yet: no vision provider is configured. Set AI_PROVIDER in .env and run the sync again.",
      suggestedSubchapterId: best?.id ?? null,
      confidence: best ? 0.4 : 0,
    };
  }

  async generateQuestions(sub: Subchapter) {
    const qs: GeneratedQuestion[] = [];
    sub.keyTerms.forEach((kt, i) => {
      if (!kt.definition && !kt.image) return;
      qs.push({
        id: `${sub.id}-fc-${i + 1}`, type: "flashcard", chapterId: sub.chapterId, subchapterId: sub.id,
        difficulty: "basis",
        front: kt.image ? kt.term : `What does "${kt.term}" mean?`,
        back: kt.definition,
        ...(kt.image ? { backImage: kt.image } : {}),
      });
    });
    const terms = sub.keyTerms.filter((k) => k.definition);
    terms.slice(0, 3).forEach((kt, i) => {
      const distractors = pickOthers(terms, kt, 3);
      if (distractors.length < 1) return;
      const opts = shuffleStable([kt, ...distractors], i);
      qs.push({
        id: `${sub.id}-mc-${i + 1}`, type: "mc", chapterId: sub.chapterId, subchapterId: sub.id, difficulty: "basis",
        prompt: `Which term matches this description? "${kt.definition}"`,
        options: opts.map((o, j) => ({
          id: String.fromCharCode(97 + j),
          text: o.term,
          explanation: o === kt ? `Correct: this is the description of ${kt.term}.` : `${o.term} means: ${o.definition}`,
        })),
        correctOptionId: String.fromCharCode(97 + opts.indexOf(kt)),
      });
    });
    if (terms.length >= 2) {
      qs.push({
        id: `${sub.id}-open-1`, type: "open", chapterId: sub.chapterId, subchapterId: sub.id, difficulty: "gemiddeld",
        prompt: `Explain in your own words how ${terms.slice(0, 2).map((k) => `"${k.term}"`).join(" and ")} are related.`,
        modelAnswer: terms.slice(0, 2).map((k) => `${k.term}: ${k.definition}`).join(" "),
        rubric: ["Both terms described correctly", "The relationship stated explicitly", "A practical example"],
      });
    }
    // Formules/uitleg als afbeelding: "schrijf het op" en zelf nakijken met de afbeelding.
    sub.keyTerms.filter((k) => k.image).slice(0, 6).forEach((kt, i) => {
      qs.push({
        id: `${sub.id}-recall-${i + 1}`, type: "open", chapterId: sub.chapterId, subchapterId: sub.id, difficulty: "basis",
        prompt: `Write down from memory: ${kt.term}. Give the formula or definition and what each part means.`,
        modelAnswer: kt.definition,
        modelImage: kt.image,
        rubric: ["Formula or definition complete and correct", "Every part or variable named correctly", "I know when to apply it"],
      });
    });
    return qs;
  }
}

function pickOthers(all: KeyTerm[], not: KeyTerm, n: number) {
  return all.filter((k) => k !== not).slice(0, n);
}
function shuffleStable<T>(arr: T[], seed: number) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (i * 7 + seed * 3) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------------------ */

export function createProvider(log: (m: string) => void): AIProvider {
  const name = (process.env.AI_PROVIDER ?? "offline").toLowerCase();
  if (name !== "offline") {
    // Fase 2: hier komt de echte provider (vision + vraaggeneratie met een
    // vast JSON-schema dat we met QuestionSchema valideren).
    log(`AI_PROVIDER='${name}' is nog niet geïmplementeerd (fase 2); de offline-provider wordt gebruikt.`);
  }
  return new OfflineProvider();
}
