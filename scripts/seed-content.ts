/**
 * Realistische mock-inhoud: Strategisch Management (Bedrijfskunde, HBO).
 * Doorlopende casus: VeloNova, een fictieve Nederlandse e-bikefabrikant.
 *
 * In lesteksten markeert ==tekst== een kernbegrip (gele markeerstift in de UI).
 */
import type { KeyTerm, TheoryBlockInput as TheoryBlock } from "../src/lib/schema";

export interface SeedSub {
  id: string;
  title: string;
  summary: string;
  blocks: TheoryBlock[];
  keyTerms: KeyTerm[];
  photo?: string;
  questions: SeedQuestion[];
}

export type SeedQuestion =
  | {
      type: "mc";
      difficulty?: "basis" | "gemiddeld" | "gevorderd";
      prompt: string;
      options: { text: string; explanation: string; correct?: boolean }[];
    }
  | { type: "open"; difficulty?: "basis" | "gemiddeld" | "gevorderd"; prompt: string; modelAnswer: string; rubric: string[] }
  | { type: "flashcard"; front: string; back: string };

export interface SeedChapter {
  id: string;
  title: string;
  summary: string;
  subs: SeedSub[];
}

export const COURSE_META = {
  id: "strategisch-management",
  title: "Strategisch Management",
  description:
    "Van omgevingsanalyse naar strategische keuze: de modellen die je nodig hebt om een strategisch advies te onderbouwen.",
  context: "Bedrijfskunde, jaar 2, blok 3",
};

export const CHAPTERS: SeedChapter[] = [
  {
    id: "externe-analyse",
    title: "Externe analyse",
    summary:
      "De externe analyse brengt in kaart wat er buiten de organisatie gebeurt: op macroniveau (PESTEL) en in de bedrijfstak (vijfkrachtenmodel). Het resultaat is een geprioriteerde lijst kansen en bedreigingen die je later in de SWOT gebruikt.",
    subs: [
      {
        id: "pestel-analyse",
        title: "PESTEL-analyse",
        summary:
          "Met PESTEL scan je de macro-omgeving op zes factoren die een organisatie niet kan beïnvloeden, maar waar ze wel op moet inspelen.",
        blocks: [
          {
            type: "paragraph",
            text: "De ==macro-omgeving== bestaat uit ontwikkelingen die voor alle organisaties in een markt gelden en waar één organisatie geen invloed op heeft. De ==PESTEL-analyse== ordent die ontwikkelingen in zes categorieën, zodat je niets over het hoofd ziet.",
          },
          {
            type: "table",
            headers: ["Factor", "Vraag die je stelt", "Voorbeeld VeloNova"],
            rows: [
              ["Politiek", "Welke overheidskeuzes raken de markt?", "Afschaffing fietsplan-subsidie per 2027"],
              ["Economisch", "Hoe ontwikkelen koopkracht, rente en kosten?", "Hogere rente remt grote aankopen"],
              ["Sociaal-cultureel", "Welke trends in gedrag en waarden?", "Vergrijzing: meer 60+ e-bikers"],
              ["Technologisch", "Welke innovaties veranderen het speelveld?", "Solid-state accu's met dubbel bereik"],
              ["Ecologisch", "Welke milieufactoren en -eisen spelen?", "Recyclingplicht voor lithiumaccu's"],
              ["Legaal", "Welke wet- en regelgeving verandert?", "Helmplicht speed-pedelecs"],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Van trend naar betekenis",
            text: "Een PESTEL is pas waardevol als je per ontwikkeling benoemt **wat het betekent** voor de organisatie. Schrijf dus niet alleen \"vergrijzing\", maar \"vergrijzing vergroot de doelgroep voor comfort-e-bikes: kans\".",
          },
          {
            type: "list",
            ordered: true,
            items: [
              "Verzamel ontwikkelingen per factor uit betrouwbare bronnen (CBS, branchevereniging, vakpers).",
              "Bepaal per ontwikkeling de ==impact== op de organisatie (hoog/midden/laag).",
              "Schat de ==waarschijnlijkheid== en termijn in.",
              "Vertaal de belangrijkste ontwikkelingen naar kansen en bedreigingen.",
            ],
          },
        ],
        keyTerms: [
          { term: "Macro-omgeving", definition: "Externe ontwikkelingen die voor alle organisaties gelden en niet door één organisatie te beïnvloeden zijn." },
          { term: "PESTEL-analyse", definition: "Model dat de macro-omgeving ordent in Politieke, Economische, Sociaal-culturele, Technologische, Ecologische en Legale factoren." },
          { term: "Impact", definition: "De mate waarin een ontwikkeling de organisatie raakt." },
          { term: "Waarschijnlijkheid", definition: "De kans dat een ontwikkeling zich daadwerkelijk voordoet binnen de planningshorizon." },
        ],
        questions: [
          {
            type: "mc",
            difficulty: "basis",
            prompt: "De EU voert een recyclingplicht in voor lithiumaccu's. Onder welke PESTEL-factor valt dit primair?",
            options: [
              { text: "Ecologisch", explanation: "Het gaat om een milieuthema, maar de ontwikkeling zelf is een nieuwe wettelijke verplichting. Ecologisch is daarom niet de primaire factor." },
              { text: "Legaal", correct: true, explanation: "Juist. Het is een nieuwe wettelijke verplichting. De aanleiding is ecologisch, maar wat de organisatie raakt is de wet. Benoem in een verslag gerust beide aspecten." },
              { text: "Technologisch", explanation: "Er is geen sprake van een technologische innovatie, maar van regelgeving." },
              { text: "Politiek", explanation: "Politiek gaat over beleid en politieke stabiliteit. Een concrete, afdwingbare verplichting valt onder Legaal." },
            ],
          },
          {
            type: "mc",
            difficulty: "gemiddeld",
            prompt: "Welke uitspraak over de PESTEL-analyse is juist?",
            options: [
              { text: "Een PESTEL brengt de concurrentiekracht binnen de bedrijfstak in kaart.", explanation: "Dat doet het vijfkrachtenmodel (meso-niveau). PESTEL gaat over het macroniveau." },
              { text: "Een organisatie kan PESTEL-factoren via lobby direct sturen.", explanation: "PESTEL-factoren zijn per definitie niet door één organisatie te beïnvloeden. Lobby kan hooguit indirect effect hebben." },
              { text: "Een PESTEL is pas bruikbaar als je per ontwikkeling de betekenis voor de organisatie benoemt.", correct: true, explanation: "Klopt. Een lijst trends zonder vertaling naar kans of bedreiging helpt de strategische keuze niet verder." },
              { text: "Je neemt alleen ontwikkelingen op die zeker gaan gebeuren.", explanation: "Je neemt juist ook onzekere ontwikkelingen op en beoordeelt de waarschijnlijkheid. Dat is input voor scenario's." },
            ],
          },
          {
            type: "open",
            difficulty: "gemiddeld",
            prompt: "Noem twee sociaal-culturele ontwikkelingen die relevant zijn voor VeloNova en leg per ontwikkeling uit of het een kans of een bedreiging is.",
            modelAnswer:
              "1) Vergrijzing: het aandeel 60-plussers groeit, en deze groep kiest vaker een e-bike om langer mobiel te blijven. Dat is een kans voor comfortmodellen met lage instap. 2) Toenemende gezondheids- en duurzaamheidsbewustheid: forenzen kiezen vaker de fiets in plaats van de auto. Dat is een kans voor speed-pedelecs en leasefietsen via werkgevers.",
            rubric: [
              "Twee ontwikkelingen die echt sociaal-cultureel zijn (gedrag, waarden, demografie)",
              "Per ontwikkeling een expliciete keuze: kans of bedreiging",
              "Een onderbouwing die de koppeling met VeloNova legt",
            ],
          },
          { type: "flashcard", front: "Waar staat de E in PESTEL voor (twee keer)?", back: "Economisch en Ecologisch." },
          { type: "flashcard", front: "Wat onderscheidt de macro-omgeving van de meso-omgeving?", back: "Macro: algemene ontwikkelingen die niemand kan beïnvloeden (PESTEL). Meso: de bedrijfstak met concurrenten, afnemers en leveranciers (vijfkrachtenmodel)." },
          { type: "flashcard", front: "Welke twee criteria gebruik je om PESTEL-ontwikkelingen te prioriteren?", back: "Impact op de organisatie en waarschijnlijkheid (plus termijn)." },
        ],
      },
      {
        id: "vijfkrachtenmodel",
        title: "Vijfkrachtenmodel van Porter",
        summary:
          "Het vijfkrachtenmodel verklaart hoe aantrekkelijk (winstgevend) een bedrijfstak is aan de hand van vijf concurrentiekrachten.",
        blocks: [
          {
            type: "paragraph",
            text: "Porter stelt dat de ==winstgevendheid van een bedrijfstak== wordt bepaald door vijf krachten. Hoe sterker de krachten, hoe minder aantrekkelijk de bedrijfstak. Je analyseert hiermee de ==meso-omgeving==.",
          },
          {
            type: "list",
            items: [
              "**Dreiging van nieuwe toetreders**: hoe hoog zijn de ==toetredingsdrempels== (schaalvoordelen, merkentrouw, kapitaal)?",
              "**Onderhandelingsmacht van leveranciers**: zijn er weinig alternatieven, bijvoorbeeld voor accucellen?",
              "**Onderhandelingsmacht van afnemers**: kunnen grote dealers of leasemaatschappijen prijzen afdwingen?",
              "**Dreiging van substituten**: welke andere producten vervullen dezelfde behoefte (OV, deelscooter)?",
              "**Interne concurrentie**: hoeveel concurrenten, hoe snel groeit de markt, hoe groot zijn de vaste kosten?",
            ],
          },
          {
            type: "callout",
            tone: "warning",
            title: "Veelgemaakte fout",
            text: "Een ==substituut== is geen concurrent met hetzelfde product. Een andere e-bikefabrikant valt onder interne concurrentie. Een deelscooter is een substituut: ander product, zelfde behoefte.",
          },
          {
            type: "callout",
            tone: "example",
            title: "VeloNova",
            text: "Drie Aziatische producenten leveren 80% van de accucellen. De leveranciersmacht is daardoor **hoog**. Dat drukt de marge van alle e-bikemerken.",
          },
        ],
        keyTerms: [
          { term: "Winstgevendheid van een bedrijfstak", definition: "De gemiddelde rendementsmogelijkheid in een sector, bepaald door de vijf krachten." },
          { term: "Meso-omgeving", definition: "De bedrijfstak waarin de organisatie actief is: concurrenten, afnemers, leveranciers, toetreders en substituten." },
          { term: "Toetredingsdrempels", definition: "Barrières die het nieuwe spelers moeilijk maken de markt te betreden." },
          { term: "Substituut", definition: "Een ander product of andere dienst die in dezelfde klantbehoefte voorziet." },
        ],
        questions: [
          {
            type: "mc",
            difficulty: "basis",
            prompt: "Voor een e-bikefabrikant is de opkomst van deelscooters in steden een voorbeeld van...",
            options: [
              { text: "interne concurrentie", explanation: "Interne concurrentie gaat over aanbieders van hetzelfde product: andere e-bikemerken." },
              { text: "dreiging van substituten", correct: true, explanation: "Juist. Een deelscooter is een ander product dat dezelfde behoefte vervult: korte afstanden snel afleggen." },
              { text: "dreiging van nieuwe toetreders", explanation: "Een toetreder gaat hetzelfde product aanbieden in jouw bedrijfstak. Deelscooteraanbieders maken geen e-bikes." },
              { text: "onderhandelingsmacht van afnemers", explanation: "Afnemers zijn je klanten of dealers. Deelscooters zijn een alternatief voor je product, geen afnemer." },
            ],
          },
          {
            type: "mc",
            difficulty: "gevorderd",
            prompt: "Welke situatie verhoogt de onderhandelingsmacht van afnemers het sterkst?",
            options: [
              { text: "Veel kleine, verspreide afnemers die elk weinig kopen", explanation: "Dan is de afnemersmacht juist laag: één afnemer kan weinig afdwingen." },
              { text: "Een sterk gedifferentieerd product met hoge overstapkosten", explanation: "Differentiatie en overstapkosten maken afnemers juist afhankelijker en verlagen hun macht." },
              { text: "Een paar grote leasemaatschappijen die samen 60% van de omzet afnemen", correct: true, explanation: "Klopt. Geconcentreerde afnemers met een groot volume kunnen prijzen en voorwaarden afdwingen." },
              { text: "Weinig alternatieve leveranciers in de markt", explanation: "Weinig alternatieven verzwakt de positie van afnemers juist." },
            ],
          },
          {
            type: "open",
            difficulty: "gevorderd",
            prompt: "Analyseer de onderhandelingsmacht van leveranciers voor VeloNova. Concludeer of deze laag, gemiddeld of hoog is en geef één strategische reactie.",
            modelAnswer:
              "De leveranciersmacht is hoog. Drie producenten leveren circa 80% van de accucellen, overstappen vereist hercertificering van de accu-packs, en de accu is het duurste en meest kritische onderdeel. Strategische reactie: een tweede leverancier contracteren (dual sourcing) of een langetermijncontract met volume-afspraken sluiten om de afhankelijkheid te verminderen.",
            rubric: [
              "Een conclusie (hoog) met minimaal twee onderbouwende factoren (concentratie, overstapkosten, belang van het onderdeel)",
              "De koppeling met de casus (accucellen)",
              "Een concrete en logische strategische reactie",
            ],
          },
          { type: "flashcard", front: "Noem de vijf krachten van Porter.", back: "1) Nieuwe toetreders 2) Leveranciersmacht 3) Afnemersmacht 4) Substituten 5) Interne concurrentie." },
          { type: "flashcard", front: "Sterke vijf krachten betekent een ... bedrijfstak.", back: "Minder aantrekkelijke (minder winstgevende) bedrijfstak." },
          { type: "flashcard", front: "Drie voorbeelden van toetredingsdrempels?", back: "Schaalvoordelen, hoge kapitaalbehoefte, merkentrouw (ook: toegang tot distributiekanalen, wetgeving)." },
        ],
      },
      {
        id: "kansen-en-bedreigingen",
        title: "Kansen en bedreigingen prioriteren",
        summary:
          "De uitkomsten van PESTEL en vijfkrachtenmodel worden vertaald naar een korte, geprioriteerde lijst kansen en bedreigingen.",
        photo: "raw-notes/photos/college-week3-kansen-bedreigingen.png",
        blocks: [
          {
            type: "paragraph",
            text: "Na de analyses heb je vaak tientallen ontwikkelingen. Voor de SWOT selecteer je alleen de ==strategisch relevante== kansen en bedreigingen: die met de hoogste impact en waarschijnlijkheid.",
          },
          {
            type: "callout",
            tone: "info",
            title: "Kans of bedreiging?",
            text: "Een ==kans== is een externe ontwikkeling die de organisatie kan benutten om haar doelen te bereiken. Een ==bedreiging== is een externe ontwikkeling die het bereiken van doelen bemoeilijkt. Kansen en bedreigingen zijn altijd extern, en dezelfde trend kan voor de ene organisatie een kans en voor de andere een bedreiging zijn.",
          },
          {
            type: "list",
            items: [
              "Beperk je tot de **top 5** kansen en **top 5** bedreigingen.",
              "Formuleer neutraal en concreet: \"Groei leasemarkt e-bikes met 12% per jaar\" in plaats van \"leasen is populair\".",
              "Vermeld de bron, zodat je advies controleerbaar is.",
            ],
          },
        ],
        keyTerms: [
          { term: "Kans", definition: "Externe ontwikkeling die de organisatie kan benutten om haar doelstellingen te bereiken." },
          { term: "Bedreiging", definition: "Externe ontwikkeling die het bereiken van de doelstellingen bemoeilijkt." },
          { term: "Strategisch relevant", definition: "Hoge impact én redelijke waarschijnlijkheid binnen de planningshorizon." },
        ],
        questions: [
          {
            type: "mc",
            difficulty: "basis",
            prompt: "VeloNova heeft een verouderd ERP-systeem. Hoe classificeer je dit?",
            options: [
              { text: "Als bedreiging, want het remt de groei", explanation: "Een bedreiging is altijd extern. Het ERP-systeem is van VeloNova zelf." },
              { text: "Als zwakte, want het is een interne factor", correct: true, explanation: "Juist. Het ERP-systeem is intern en dus een zwakte, geen bedreiging. Dit onderscheid wordt vaak fout gemaakt." },
              { text: "Als kans, want vervanging levert efficiëntie op", explanation: "Een verbeterkans van iets intern is geen kans in de SWOT-betekenis. Kansen zijn extern." },
              { text: "Het hoort niet in de analyse", explanation: "Het hoort wel in de analyse, alleen in de interne analyse (sterktes en zwaktes)." },
            ],
          },
          {
            type: "mc",
            difficulty: "gemiddeld",
            prompt: "Welke formulering van een kans is het sterkst voor een strategisch advies?",
            options: [
              { text: "\"Duurzaamheid is hot.\"", explanation: "Te vaag, niet meetbaar en zonder bron." },
              { text: "\"De zakelijke leasemarkt voor e-bikes groeit naar verwachting met 12% per jaar tot 2028 (BOVAG, 2026).\"", correct: true, explanation: "Concreet, meetbaar, met termijn en bron: dit kun je in de confrontatiematrix gebruiken." },
              { text: "\"VeloNova moet meer gaan leasen.\"", explanation: "Dat is een strategische optie, geen kans. Een kans beschrijft een externe ontwikkeling." },
              { text: "\"Klanten willen betere fietsen.\"", explanation: "Te algemeen en zonder onderbouwing." },
            ],
          },
          {
            type: "open",
            prompt: "Leg uit waarom dezelfde externe ontwikkeling voor de ene organisatie een kans en voor een andere een bedreiging kan zijn. Gebruik een voorbeeld.",
            modelAnswer:
              "Of een ontwikkeling een kans of bedreiging is, hangt af van de doelen en de positie van de organisatie. Voorbeeld: de opkomst van deelscooters is een bedreiging voor een e-bikefabrikant die op stedelijke forenzen mikt (substituut), maar een kans voor een onderhoudsbedrijf dat servicecontracten met deelplatforms kan sluiten.",
            rubric: [
              "Uitleg: classificatie hangt af van doelen of positie van de organisatie",
              "Eén concreet voorbeeld met twee verschillende organisaties",
              "Per organisatie de juiste classificatie",
            ],
          },
          { type: "flashcard", front: "Zijn kansen en bedreigingen intern of extern?", back: "Altijd extern. Interne factoren zijn sterktes en zwaktes." },
          { type: "flashcard", front: "Hoeveel kansen en bedreigingen neem je mee naar de SWOT?", back: "Een beperkte selectie: richtlijn top 5 van elk, geselecteerd op impact en waarschijnlijkheid." },
        ],
      },
    ],
  },
  {
    id: "interne-analyse-en-strategiekeuze",
    title: "Interne analyse en strategiekeuze",
    summary:
      "De interne analyse laat zien waar de organisatie goed in is (en waar niet). Samen met de externe analyse leidt dit via de SWOT en confrontatiematrix naar een onderbouwde strategische keuze.",
    subs: [
      {
        id: "waardeketen",
        title: "Waardeketen van Porter",
        summary:
          "De waardeketen ontleedt een organisatie in activiteiten, zodat je ziet waar waarde wordt toegevoegd en waar kosten ontstaan.",
        blocks: [
          {
            type: "paragraph",
            text: "Porters ==waardeketen== verdeelt de activiteiten van een organisatie in ==primaire activiteiten== (die direct bijdragen aan het maken en leveren van het product) en ==ondersteunende activiteiten== (die de primaire activiteiten mogelijk maken). De ==marge== is het verschil tussen de waarde voor de klant en de kosten van alle activiteiten.",
          },
          {
            type: "table",
            headers: ["Primaire activiteiten", "Ondersteunende activiteiten"],
            rows: [
              ["Inkomende logistiek", "Infrastructuur van de onderneming"],
              ["Operaties (productie)", "Human resource management"],
              ["Uitgaande logistiek", "Technologieontwikkeling"],
              ["Marketing en verkoop", "Inkoop"],
              ["Service", ""],
            ],
          },
          {
            type: "callout",
            tone: "example",
            title: "VeloNova",
            text: "Sterk: service. Een eigen netwerk van mobiele monteurs repareert binnen 48 uur aan huis. Zwak: inkomende logistiek. Afhankelijk van één acculeverancier, met wisselende levertijden.",
          },
        ],
        keyTerms: [
          { term: "Waardeketen", definition: "Model van Porter dat de activiteiten van een organisatie opdeelt om bronnen van concurrentievoordeel te vinden." },
          { term: "Primaire activiteiten", definition: "Activiteiten die direct bijdragen aan het maken, verkopen en leveren van het product." },
          { term: "Ondersteunende activiteiten", definition: "Activiteiten die de primaire activiteiten faciliteren, zoals HRM en inkoop." },
          { term: "Marge", definition: "Het verschil tussen de waarde die de klant betaalt en de totale kosten van de activiteiten." },
        ],
        questions: [
          {
            type: "mc",
            difficulty: "basis",
            prompt: "Onder welk type activiteit valt 'Inkoop' in de waardeketen?",
            options: [
              { text: "Primair: inkomende logistiek", explanation: "Inkomende logistiek gaat over ontvangst, opslag en interne distributie van materialen. Het inkoopproces zelf is ondersteunend." },
              { text: "Ondersteunend", correct: true, explanation: "Juist. Inkoop (procurement) ondersteunt alle primaire activiteiten, niet alleen de logistiek." },
              { text: "Primair: operaties", explanation: "Operaties is het omzetten van input naar eindproduct." },
              { text: "Het valt buiten de waardeketen", explanation: "Inkoop is een van de vier ondersteunende activiteiten." },
            ],
          },
          {
            type: "mc",
            difficulty: "gemiddeld",
            prompt: "Het 48-uurs servicenetwerk van VeloNova is in de waardeketen vooral een bron van...",
            options: [
              { text: "kostenvoordeel in de inkomende logistiek", explanation: "Service hoort bij de laatste primaire activiteit, niet bij de inkomende logistiek." },
              { text: "differentiatie via de primaire activiteit service", correct: true, explanation: "Klopt. Snelle service aan huis verhoogt de waarde voor de klant en onderscheidt VeloNova van concurrenten." },
              { text: "efficiëntie in de infrastructuur", explanation: "Infrastructuur gaat over planning, financiën en management, niet over klantservice." },
              { text: "lagere marge", explanation: "Hoewel service kosten maakt, is het doel juist een hogere klantwaarde en dus een hogere marge." },
            ],
          },
          {
            type: "open",
            prompt: "Leg uit hoe je de waardeketen gebruikt om sterktes en zwaktes van een organisatie te bepalen.",
            modelAnswer:
              "Je loopt elke primaire en ondersteunende activiteit langs en beoordeelt of die (a) waarde toevoegt voor de klant en (b) kostenefficiënt wordt uitgevoerd, het liefst ten opzichte van concurrenten (benchmark). Activiteiten die beter of goedkoper zijn dan bij concurrenten zijn sterktes, activiteiten die slechter of duurder zijn zijn zwaktes. Let ook op de koppelingen tussen activiteiten.",
            rubric: [
              "Per activiteit beoordelen op waarde en kosten",
              "Vergelijking met concurrenten (relatief, niet absoluut)",
              "Vertaling naar sterktes en zwaktes",
            ],
          },
          { type: "flashcard", front: "Noem de vijf primaire activiteiten van de waardeketen.", back: "Inkomende logistiek, operaties, uitgaande logistiek, marketing en verkoop, service." },
          { type: "flashcard", front: "Noem de vier ondersteunende activiteiten.", back: "Infrastructuur, HRM, technologieontwikkeling, inkoop." },
          { type: "flashcard", front: "Wat is de 'marge' in de waardeketen?", back: "Waarde voor de klant minus de totale kosten van alle activiteiten." },
        ],
      },
      {
        id: "vrio-model",
        title: "VRIO-model",
        summary:
          "Met VRIO toets je of een middel of vaardigheid een duurzaam concurrentievoordeel oplevert.",
        blocks: [
          {
            type: "paragraph",
            text: "Het ==VRIO-model== (Barney) beoordeelt ==middelen en vaardigheden== aan de hand van vier vragen. Alleen als het antwoord op alle vier 'ja' is, is er sprake van een ==duurzaam concurrentievoordeel==.",
          },
          {
            type: "table",
            headers: ["Vraag", "Als 'nee'..."],
            rows: [
              ["**V**aluable: helpt het om kansen te benutten of bedreigingen af te weren?", "Concurrentienadeel"],
              ["**R**are: hebben weinig concurrenten het?", "Concurrentiegelijkheid"],
              ["**I**nimitable: is het moeilijk of duur na te bootsen?", "Tijdelijk voordeel"],
              ["**O**rganised: is de organisatie ingericht om het te benutten?", "Onbenut voordeel"],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Volgorde is belangrijk",
            text: "Doorloop de vragen op volgorde en stop bij de eerste 'nee'. Dan weet je precies welk type voordeel (of nadeel) je hebt.",
          },
        ],
        keyTerms: [
          { term: "VRIO-model", definition: "Toets of een resource Valuable, Rare, Inimitable en Organised is." },
          { term: "Middelen en vaardigheden", definition: "Tastbare en ontastbare bronnen (resources) en capabilities van een organisatie." },
          { term: "Duurzaam concurrentievoordeel", definition: "Voordeel dat concurrenten niet snel kunnen evenaren; ontstaat pas bij vier keer 'ja' in VRIO." },
        ],
        questions: [
          {
            type: "mc",
            difficulty: "gemiddeld",
            prompt: "Een resource is waardevol en zeldzaam, maar concurrenten kunnen hem binnen een jaar kopiëren. Wat levert dit op?",
            options: [
              { text: "Duurzaam concurrentievoordeel", explanation: "Daarvoor moet de resource ook moeilijk te imiteren zijn (en benut worden)." },
              { text: "Tijdelijk concurrentievoordeel", correct: true, explanation: "Juist. V en R zijn 'ja', maar I is 'nee': het voordeel verdwijnt zodra concurrenten het kopiëren." },
              { text: "Concurrentiegelijkheid", explanation: "Dat is het geval als de resource waardevol maar niet zeldzaam is." },
              { text: "Concurrentienadeel", explanation: "Dat geldt alleen als de resource niet waardevol is." },
            ],
          },
          {
            type: "mc",
            difficulty: "gevorderd",
            prompt: "Welke resource van VeloNova scoort het meest waarschijnlijk 'ja' op Inimitable?",
            options: [
              { text: "Een moderne lasrobot die bij een leverancier te koop is", explanation: "Een machine die iedereen kan kopen is goed na te bootsen." },
              { text: "Een landelijk netwerk van mobiele monteurs dat in tien jaar is opgebouwd, met vaste klantrelaties", correct: true, explanation: "Klopt. Opgebouwd over tijd, met relaties en ervaring: duur en tijdrovend om na te maken (path dependency)." },
              { text: "Een kortingsactie van 15%", explanation: "Een prijsactie is direct te kopiëren." },
              { text: "Een website in een nieuwe huisstijl", explanation: "Snel en goedkoop na te maken." },
            ],
          },
          {
            type: "open",
            difficulty: "gevorderd",
            prompt: "Pas VRIO toe op het servicenetwerk van VeloNova en concludeer welk type concurrentievoordeel het oplevert.",
            modelAnswer:
              "V: ja, snelle service aan huis verhoogt de klantwaarde en speelt in op vergrijzing (minder mobiele klanten). R: ja, concurrenten werken via dealers met langere doorlooptijden. I: ja, het netwerk is in jaren opgebouwd en vraagt getraind personeel, planningssystemen en klantrelaties. O: ja, mits planning en CRM zijn ingericht om het netwerk efficiënt in te zetten. Conclusie: duurzaam concurrentievoordeel.",
            rubric: [
              "Alle vier de vragen beantwoord, in de juiste volgorde",
              "Elk antwoord onderbouwd met casusinformatie",
              "Een conclusie met het juiste type voordeel",
            ],
          },
          { type: "flashcard", front: "Waar staat VRIO voor?", back: "Valuable, Rare, Inimitable, Organised." },
          { type: "flashcard", front: "V+R+I = ja, maar O = nee. Uitkomst?", back: "Onbenut concurrentievoordeel." },
        ],
      },
      {
        id: "swot-en-confrontatiematrix",
        title: "SWOT en confrontatiematrix",
        summary:
          "De SWOT vat interne en externe analyse samen. In de confrontatiematrix combineer je die factoren tot strategische opties.",
        photo: "raw-notes/photos/college-week5-confrontatiematrix.png",
        blocks: [
          {
            type: "paragraph",
            text: "De ==SWOT-analyse== zet sterktes en zwaktes (intern) naast kansen en bedreigingen (extern). De SWOT zelf is een samenvatting, geen conclusie. De strategische waarde ontstaat pas in de ==confrontatiematrix==.",
          },
          {
            type: "table",
            headers: ["", "Kansen", "Bedreigingen"],
            rows: [
              ["Sterktes", "**Groeien / aanvallen**: sterktes inzetten om kansen te benutten", "**Verdedigen**: sterktes inzetten om bedreigingen af te weren"],
              ["Zwaktes", "**Versterken / verbeteren**: zwaktes oplossen om kansen te benutten", "**Terugtrekken / herstructureren**: zwaktes en bedreigingen vallen samen"],
            ],
          },
          {
            type: "list",
            ordered: true,
            items: [
              "Scoor elke combinatie (bijvoorbeeld 0–3) op hoe sterk ze elkaar beïnvloeden.",
              "Tel per kwadrant de scores op: het kwadrant met de hoogste score wijst de ==strategische richting== aan.",
              "Formuleer uit de sterkste combinaties concrete ==strategische opties==.",
            ],
          },
        ],
        keyTerms: [
          { term: "SWOT-analyse", definition: "Overzicht van Strengths, Weaknesses (intern) en Opportunities, Threats (extern)." },
          { term: "Confrontatiematrix", definition: "Matrix waarin interne en externe factoren gecombineerd en gescoord worden om strategische opties te vinden." },
          { term: "Strategische richting", definition: "Het kwadrant met de hoogste score: aanvallen, verdedigen, versterken of terugtrekken." },
          { term: "Strategische opties", definition: "Concrete mogelijke koersen die volgen uit sterke combinaties in de confrontatiematrix." },
        ],
        questions: [
          {
            type: "mc",
            difficulty: "gemiddeld",
            prompt: "Combinatie: sterk servicenetwerk (S) × vergrijzing vergroot vraag naar service aan huis (O). In welk kwadrant valt deze optie?",
            options: [
              { text: "Verdedigen (S×T)", explanation: "Vergrijzing is hier een kans, geen bedreiging." },
              { text: "Groeien / aanvallen (S×O)", correct: true, explanation: "Juist. Een sterkte wordt ingezet om een kans te benutten: het meest aantrekkelijke kwadrant." },
              { text: "Versterken (W×O)", explanation: "Het servicenetwerk is een sterkte, geen zwakte." },
              { text: "Terugtrekken (W×T)", explanation: "Er is geen zwakte of bedreiging in deze combinatie." },
            ],
          },
          {
            type: "mc",
            difficulty: "basis",
            prompt: "Wat is het belangrijkste verschil tussen een SWOT en een confrontatiematrix?",
            options: [
              { text: "De SWOT gaat over extern, de confrontatiematrix over intern.", explanation: "Beide bevatten zowel interne als externe factoren." },
              { text: "De SWOT is een samenvatting; de confrontatiematrix combineert factoren tot strategische opties.", correct: true, explanation: "Klopt. Pas in de confrontatie ontstaan opties en een strategische richting." },
              { text: "De confrontatiematrix vervangt de SWOT.", explanation: "De confrontatiematrix bouwt voort op de SWOT. Zonder SWOT heb je geen input." },
              { text: "Er is geen verschil.", explanation: "Er is wel een wezenlijk verschil in functie." },
            ],
          },
          {
            type: "open",
            difficulty: "gevorderd",
            prompt: "Formuleer één strategische optie uit het W×O-kwadrant voor VeloNova en onderbouw deze.",
            modelAnswer:
              "Zwakte: afhankelijkheid van één acculeverancier (W). Kans: Europese accuproductie groeit door EU-subsidies (O). Optie: een tweede, Europese acculeverancier contracteren. Dat verkleint het leveringsrisico, verkort levertijden en past bij de duurzaamheidsclaim (minder transport). Dit is een 'versterken'-optie: een zwakte wegnemen door een kans te benutten.",
            rubric: [
              "Een expliciete zwakte (intern) en kans (extern) benoemd",
              "Een optie die de zwakte verkleint door de kans te benutten",
              "Een onderbouwing met het verwachte effect",
            ],
          },
          { type: "flashcard", front: "Welk kwadrant van de confrontatiematrix is S×T?", back: "Verdedigen: sterktes inzetten om bedreigingen af te weren." },
          { type: "flashcard", front: "Hoe bepaal je de strategische richting in een confrontatiematrix?", back: "Scoor elke combinatie, tel per kwadrant op; het kwadrant met de hoogste score wijst de richting aan." },
          { type: "flashcard", front: "Is de SWOT een conclusie?", back: "Nee. Het is een samenvatting; de confrontatiematrix levert de conclusies (opties)." },
        ],
      },
      {
        id: "generieke-concurrentiestrategieen",
        title: "Generieke concurrentiestrategieën",
        summary:
          "Porter onderscheidt drie generieke strategieën om concurrentievoordeel te behalen: kostenleiderschap, differentiatie en focus.",
        blocks: [
          {
            type: "paragraph",
            text: "Volgens Porter moet een organisatie een duidelijke keuze maken hoe ze concurrentievoordeel behaalt. Wie geen keuze maakt, raakt ==stuck in the middle==: niet de goedkoopste en niet de beste.",
          },
          {
            type: "list",
            items: [
              "**==Kostenleiderschap==**: de laagste kosten in de bedrijfstak, voor een brede markt.",
              "**==Differentiatie==**: een uniek product of unieke dienst waarvoor klanten meer willen betalen.",
              "**==Focusstrategie==**: je richt je op een niche, met kosten- of differentiatiefocus.",
            ],
          },
          {
            type: "callout",
            tone: "example",
            title: "VeloNova",
            text: "VeloNova richt zich op 60-plussers met comfort-e-bikes en service aan huis. Dat is een **differentiatiefocus**: een niche, en onderscheidend op service in plaats van prijs.",
          },
        ],
        keyTerms: [
          { term: "Kostenleiderschap", definition: "Concurrentievoordeel door de laagste kostprijs in een brede markt." },
          { term: "Differentiatie", definition: "Concurrentievoordeel door een uniek aanbod waarvoor klanten een hogere prijs betalen." },
          { term: "Focusstrategie", definition: "Richten op een specifiek marktsegment (niche), met kosten- of differentiatiefocus." },
          { term: "Stuck in the middle", definition: "Geen heldere generieke strategie: niet goedkoopst en niet onderscheidend." },
        ],
        questions: [
          {
            type: "mc",
            difficulty: "basis",
            prompt: "Een supermarktketen met de laagste prijzen in heel Nederland en een sterk gestandaardiseerd assortiment volgt...",
            options: [
              { text: "differentiatie", explanation: "Differentiatie draait om uniciteit en een hogere prijs." },
              { text: "kostenleiderschap", correct: true, explanation: "Juist. Laagste kosten, brede markt, gestandaardiseerd aanbod." },
              { text: "differentiatiefocus", explanation: "Dit is geen niche, maar een brede markt." },
              { text: "stuck in the middle", explanation: "De keuze is juist heel helder." },
            ],
          },
          {
            type: "mc",
            difficulty: "gemiddeld",
            prompt: "VeloNova overweegt een goedkoop instapmodel voor studenten naast de premium seniorenlijn. Welk risico benoem je volgens Porter?",
            options: [
              { text: "Kannibalisatie van de premiumlijn", explanation: "Dat is een reëel marketingrisico, maar niet het risico waar Porters theorie voor waarschuwt." },
              { text: "Stuck in the middle", correct: true, explanation: "Klopt. Tegelijk prijs- en servicevechter willen zijn kan de heldere positionering ondermijnen." },
              { text: "Te hoge toetredingsdrempels", explanation: "Toetredingsdrempels horen bij het vijfkrachtenmodel." },
              { text: "Geen risico; meer segmenten is altijd beter", explanation: "Porter waarschuwt juist voor een onduidelijke keuze." },
            ],
          },
          {
            type: "open",
            prompt: "Leg het verschil uit tussen differentiatie en differentiatiefocus. Geef bij beide een voorbeeld.",
            modelAnswer:
              "Bij differentiatie onderscheidt een organisatie zich met een uniek aanbod in een brede markt (bijvoorbeeld Apple in consumentenelektronica). Bij differentiatiefocus doet ze dat alleen voor een specifiek segment of een niche (bijvoorbeeld VeloNova voor 60-plussers met service aan huis). Het verschil zit in de breedte van de doelmarkt.",
            rubric: [
              "Het verschil is de breedte van de markt (breed versus niche)",
              "Een correct voorbeeld van differentiatie",
              "Een correct voorbeeld van differentiatiefocus",
            ],
          },
          { type: "flashcard", front: "Noem de drie generieke strategieën van Porter.", back: "Kostenleiderschap, differentiatie, focus (kosten- of differentiatiefocus)." },
          { type: "flashcard", front: "Wat betekent 'stuck in the middle'?", back: "Geen duidelijke keuze: niet de goedkoopste en niet onderscheidend, en daardoor geen concurrentievoordeel." },
        ],
      },
    ],
  },
];

/** Uitgeschreven foto-notities (zoals de vision-stap ze zou opleveren). */
export const PHOTO_NOTES: Record<string, { transcription: string; diagramDescription?: string }> = {
  "raw-notes/photos/college-week3-kansen-bedreigingen.png": {
    transcription:
      "Docent (wk 3): \"Kansen en bedreigingen zijn ALTIJD extern, dat is het tentamenpunt!\"\n" +
      "Prioriteren: impact × waarschijnlijkheid\n" +
      "→ hoog × hoog = top 5 voor SWOT\n" +
      "→ hoog × laag = scenario's / monitoren\n" +
      "Let op: bron vermelden bij elke kans (controleerbaarheid)",
    diagramDescription:
      "Een 2×2-raster met op de x-as 'waarschijnlijkheid' en op de y-as 'impact'. Het kwadrant rechtsboven is omcirkeld en gelabeld 'SWOT'; linksboven staat 'scenario's'.",
  },
  "raw-notes/photos/college-week5-confrontatiematrix.png": {
    transcription:
      "Confrontatiematrix, stappen:\n" +
      "1. max. 5 S/W/O/T\n" +
      "2. elke combi scoren 0-3 (++ = 3)\n" +
      "3. optellen per kwadrant\n" +
      "4. hoogste kwadrant = richting\n" +
      "SO = aanvallen, ST = verdedigen, WO = versterken, WT = terugtrekken\n" +
      "Tentamen: altijd 1 concrete optie per kwadrant uitschrijven!",
    diagramDescription:
      "Een matrix van 2×2 met de kwadranten SO, ST, WO en WT. In SO staat de score '23' omcirkeld als hoogste. Er loopt een pijl van SO naar de tekst 'groeistrategie'.",
  },
};
