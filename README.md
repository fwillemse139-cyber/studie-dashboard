# Studiedashboard

Zet Notion-aantekeningen en foto's van handgeschreven notities om in een leeromgeving met hoofdstukken, kernbegrippen, oefentoetsen en flashcards. Alles draait lokaal; data staat als leesbare JSON in `data/`.

## Starten

```bash
npm install
npm run seed      # mock-dataset: Strategisch Management (2 hoofdstukken, 7 onderdelen, 39 vragen)
npm run dev       # http://localhost:3000
```

## Scripts

| Script | Wat het doet |
| --- | --- |
| `npm run dev` | Dashboard in ontwikkelmodus |
| `npm run seed` | Mock-data opnieuw schrijven (`-- --keep-progress` laat je voortgang staan) |
| `npm run sync` | Notion + foto's synchroniseren (ook via de knop **Sync nu**) |
| `npm run sync -- --dry-run` | Laten zien wat er zou veranderen, zonder te schrijven |
| `npm run sync -- --photos` | Alleen de foto-map verwerken |
| `npm run sync -- --drop-mock` | Bij je eerste echte sync: mock-data archiveren |
| `npm test` | Tests voor de ID-behoudende merge |
| `npm run typecheck` | TypeScript-controle |

## Architectuur

```
scripts/
  sync.ts              orchestrator van de pipeline
  pipeline/notion.ts   Notion-blokken -> hoofdstukken/subhoofdstukken
  pipeline/photos.ts   raw-notes/photos/ scannen, hashen, koppelen
  pipeline/ai.ts       AI-provider-interface (vision + vraaggeneratie)
  seed*.ts             mock-dataset
data/
  course.json          cursusstructuur en lesstof
  questions.json       meerkeuze, open vragen, flashcards
  progress.json        beheersing, toetshistorie, herhaalrij
  sync-state.json      verwerkte foto's (hash) + laatste sync-log
src/
  lib/schema.ts        strikt datamodel (Zod -> TypeScript-types)
  lib/merge.ts         ID-behoudende merge (de kern van "voortgang blijft bewaard")
  lib/mastery.ts       beheersingsscore, herhaaladvies, toetssamenstelling
  app/                 dashboard, lezer, oefentoets, flashcards, API-routes
```

### Waarom je voortgang een sync altijd overleeft

- ID's van (sub)hoofdstukken zijn slugs die na aanmaak nooit veranderen.
- Een sync matcht eerst op het **Notion block-ID** en daarna op de titel. Hernoemen of verplaatsen in Notion houdt dus hetzelfde ID.
- Wat uit Notion verdwijnt wordt **gearchiveerd**, niet verwijderd. Komt het terug, dan is je voortgang er nog.
- Vragen worden alleen opnieuw gegenereerd als de inhoud van een subhoofdstuk echt is veranderd (content-hash).
- Alle schrijfacties worden eerst gevalideerd en daarna atomair weggeschreven.

### Notion-structuur

Op je rootpagina: **H1** = hoofdstuk, **H2** = subhoofdstuk, **H3** = tussenkop. Subpagina's worden ook als hoofdstuk herkend. **Geel gemarkeerde tekst** wordt een kernbegrip. Callouts met 💡 worden een tip, ⚠️ een waarschuwing en 📌 een voorbeeld.

### Foto's koppelen

Zet foto's (`.jpg`, `.png`, `.webp`) in `raw-notes/photos/`. Een foto wordt gekoppeld via:

1. een bestandsnaam die begint met het subhoofdstuk-ID: `vrio-model__college4.jpg`;
2. of een submap met die naam: `raw-notes/photos/vrio-model/college4.jpg`;
3. of (fase 2) het voorstel van de vision-AI.

Elke foto wordt op basis van zijn hash maar één keer verwerkt.
