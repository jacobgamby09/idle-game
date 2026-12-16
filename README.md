# Idle-spil (arbejdstitel)

Idle/incremental-spil inspireret af Idle Obelisk Miner, Unnamed Space Idle, The Tower, CIFI og Leaf Blower Revolution. Al tekst i spillet er på engelsk.

Bygget med Vite, TypeScript og Svelte 5. Store tal håndteres med break_eternity.js.

## Kom i gang
Kræver Node.js (24 eller nyere).

```bash
npm install
npm run dev
```

Åbn derefter http://localhost:5173.

Stjerneatlas kan også prøves med [én helt](http://localhost:5173/art/stjerneatlas.html?heroes=1), [to helte](http://localhost:5173/art/stjerneatlas.html?heroes=2) eller [en layoutprøve med fire](http://localhost:5173/art/stjerneatlas.html?heroes=4). Prøverne kører med isolerede testdata og nulstilles ved genindlæsning.

Heroes bruger [Company](http://localhost:5173/art/stjerneatlas.html?hero=company). Tryk på Total Hero Levels for at se hver helts bidrag. Vælg Bryn og tryk på Next level for at se, hvad Aric får ud af Bryns næste level. Prøv [en enkelt helt](http://localhost:5173/art/stjerneatlas.html?hero=company&heroes=1), [fire helte](http://localhost:5173/art/stjerneatlas.html?hero=company&heroes=4) eller [den kompakte holdliste](http://localhost:5173/art/stjerneatlas.html?hero=company&heroes=4&collapsed=1).

Gear bruger Armory. Afprøv [et tomt slot](http://localhost:5173/art/stjerneatlas.html?gear=early), [seks merges og The Forge](http://localhost:5173/art/stjerneatlas.html?gear=armory) eller [en kæde helt til T10](http://localhost:5173/art/stjerneatlas.html?gear=late). Alle tre åbner spillets Gear-skærm med isolerede testdata. Genindlæs siden for at starte prøven forfra.

Cards bruger Vault til [Packs](http://localhost:5173/art/stjerneatlas.html?cards=packs) og [Collection](http://localhost:5173/art/stjerneatlas.html?cards=collection) og Ledger til [Deck](http://localhost:5173/art/stjerneatlas.html?cards=deck). Prøv at opgradere Boss Slayer til Lv 3, bytte et kort i Deck 1 eller trykke på den ledige plads i Deck 2. [Starter Pack](http://localhost:5173/art/stjerneatlas.html?cards=packs&start=1) viser starten med tre åbne slots og to låste sæt. Prøven bruger spillets egen skærm med isolerede data. Genindlæs siden for at starte forfra.

Dungeons åbner med [Hunt](http://localhost:5173/art/stjerneatlas.html?dungeons=hunt). Vælg **Missing only**, og tryk på et banner for at se bossen, Drop Table og Auto-Repeat. **Continue** efter et run åbner den samme portal igen. Pilen ved Dungeons fører tilbage til listen med det valgte filter. Prøv også [portalen til Sunken Crypt](http://localhost:5173/art/stjerneatlas.html?dungeons=portal) eller [starten med Mossy Burrow](http://localhost:5173/art/stjerneatlas.html?dungeons=hunt&start=1). Genindlæs siden for at nulstille testdata.

[Relics](http://localhost:5173/art/stjerneatlas.html?relics=codex) grupperer effekter og fund efter dungeon. Tryk på et fund for at se de illustrerede detaljer. Vælg [Missing](http://localhost:5173/art/stjerneatlas.html?relics=codex&filter=missing) og åbn Grove Dew for at se bonus, dropchance og genvej til Hollow Grove. På [Keystones](http://localhost:5173/art/stjerneatlas.html?relics=codex&tab=keystones) kan du se begge heltes valg, før du bytter deres sten. Tryk på et fund i [offline-rapporten](http://localhost:5173/art/stjerneatlas.html?relics=codex&away=1) for at åbne det direkte. Tilføj `&start=1` til samlingen for den første dungeon, `&late=1` for en fuld samling eller `&busy=1` for at sende Bryn i minen. Genindlæs siden for at nulstille testdata.

[Mining](http://localhost:5173/art/stjerneatlas.html?mining=descent) viser den aktive mineskakt og lader dig flytte hver helt direkte til en åben etage. Tryk på en åben etages overskrift for at folde den sammen. Heltene fortsætter arbejdet. Prøv [alle tre etager foldet sammen](http://localhost:5173/art/stjerneatlas.html?mining=descent&late=1&collapsed=1) eller [starten med Copper](http://localhost:5173/art/stjerneatlas.html?mining=descent&start=1).

I The Forge kan du prøve at [åbne en Gem socket ved level 3](http://localhost:5173/art/stjerneatlas.html?forge=ember&slot=amulet) og hæve merge cap til [T7 ved level 6](http://localhost:5173/art/stjerneatlas.html?forge=ember) eller [T10 ved level 10](http://localhost:5173/art/stjerneatlas.html?forge=ember&late=1). Tryk på en milepæl for at læse effekten. Genindlæs siden for at nulstille testdata.

Mastery åbner [Rings](http://localhost:5173/art/stjerneatlas.html?mastery=rings) med aktive bonusser øverst og trofæerne i ringe, der kan foldes sammen. Tryk på Damage for at se kilderne. Tryk på Wolf for at åbne [Forecast](http://localhost:5173/art/stjerneatlas.html?mastery=forecast) med bonusserne før og efter Bronze på Wolf, Ring 1 og World 1. Change skifter prognose uden at flytte en helt. [Trophy Board](http://localhost:5173/art/stjerneatlas.html?mastery=monument) viser samlingen og lader dig fastgøre et trofæ. Prøv også [det første trofæ](http://localhost:5173/art/stjerneatlas.html?mastery=rings&start=1), [de sidste tre Gold](http://localhost:5173/art/stjerneatlas.html?mastery=forecast&late=1) eller [trofæerne i offline-rapporten](http://localhost:5173/art/stjerneatlas.html?mastery=rings&away=1). Genindlæs siden for at starte prøven forfra.

| Kommando | Hvad den gør |
|---|---|
| `npm run dev` | Starter spillet lokalt og genindlæser ved ændringer |
| `npm test` | Kører testene for kernen og UI'et |
| `npm run check` | Typetjekker UI og kerne (og fanger, hvis kernen rører DOM'en) |
| `npm run sim -- 8` | Simulerer 8 timers spil i Node |
| `npm run build` | Bygger én selvstændig `dist/index.html` |
| `npm exec -- vite build --config art/stjerneatlas/vite.config.ts` | Bygger den isolerede prøve som `dist-bud/stjerneatlas.html` |

## Mapper
- `AGENTS.md` – arbejdsform, aktiv spilmodel og visuelle beslutninger.
- `CLAUDE.md` – kontekst til nye Claude-sessioner (læses automatisk af Claude Code).
- `src/core/` – spillets kerne: ren TypeScript uden DOM, så den kan køre i både browser og Node.
- `src/App.svelte`, `src/ui/` – UI'et: HUD, skærme, menu og ikoner.
- `tools/sim.ts` – simulator til at tune tempoet.
- `docs/` – research og designdokumenter. `04-design-v2-screens.md` er den gældende retning.
- `wireframe/` – den gamle klikbare wireframe. Åbn `index.html` direkte i en browser.
- `prototypes/01-slot-machine/` – første prototype (helt + slot-maskine). Lagt på hylden.
- `prototypes/02-zones/` – anden prototype (zoner, loot tables, Warden, Kollaps). Kør dens simulator med `node tools/balance-sim-zones.js 40`.
