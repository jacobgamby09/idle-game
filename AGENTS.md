# Warden · fælles arbejdsnoter

Vi taler dansk med Jacob og bruger de engelske spiltermer. Tekst i spillet er på engelsk. Det aktive projekt er Git-repoet i `C:\dev\idle-game`. OneDrive-kopien er historisk.

## Retning

Et originalt, langsigtet idle-spil til telefonen. Inspirationen omfatter Idle Obelisk Miner, Unnamed Space Idle og CIFI. En spiller, der vender tilbage, skal hurtigt kunne se hvad hver helt har lavet, hvad der er klar, og hvilket valg der bringer kontoen videre. World 1 lægger fundamentet. Forslag til senere worlds, prestige og flere helte skal behandles som designidéer, indtil de er aftalt.

Læs [PROGRESS.md](PROGRESS.md) for nuværende status og [README.md](README.md) for opsætning. [CLAUDE.md](CLAUDE.md) indeholder historik, beslutninger, målinger og ældre spilmodeller. Kontrollér den aktive model i kildekoden, hvis dokumenter er uenige.

## Det aktive spil

- Vite, Svelte 5, TypeScript og Node 24+. `src/main.ts` aktiverer Atlas via `src/ui/loop2-on.ts` før spillet indlæses. Ældre modeller findes stadig til tests og simuleringer.
- `src/core/` er ren TypeScript uden DOM. Her ligger regler, progression, økonomi, gem og offline-tid. World 1 har 71 forbundne noder i fire ringe. Små noder er til farming, Notables er gauntlets, og Landmarks låser systemer og nye ringe op.
- Gameplayet omfatter to helte, fælles Gear, Cards, Mining, Forge, Dungeons, Abilities, Relics og Mastery. Hold fast i den aktive models unlock-krav. Læs tilstand og muligheder fra kernen.
- `src/ui/game.svelte.ts` forbinder UI, loop, navigation og gem. `src/App.svelte` styrer topbar, navigation, skærme, beskeder og fælles mærker. Brug disse tal til status i Menu og Overview.

## Stjerneatlas

- `src/ui/theme.css` er udgangspunktet. Mørk marineblå baggrund, varme guldmarkeringer, mint til fremgang og blå til XP. Brug Crimson Pro til overskrifter, DM Sans til handlinger og almindelige tal. Skrifter og illustrationer pakkes med spillet.
- Overview viser én stor scene eller to samtidige scener. Ved flere helte vises en scene med faste holdrækker, hvor et tryk skifter fokus. Giv adgang til de samme oplysninger uanset antallet af helte. Brug scroll og udfoldning efter behov. Undlad produktionstal pr. tidsenhed. `battle/lane.ts` tegner kampene, og `battle/AbilityStrip.svelte` viser det aktive sæt med ringe, status og genvej til det valgte slot.
- Atlas viser den valgte node, ellers målet fra Overview. Den gyldne vej er vejledning. Kun spillerens egne handlinger må flytte helte og ændre køer. Mål og layout er lokale visningsvalg uden for save-formatet.
- Menu adskiller illustrerede aktiviteter fra Upgrades. Nye aktiviteter i `src/ui/modes.ts` får automatisk plads under All activities, når der er over tre. Spilleren vælger selv tre favoritter. Vis handlinger og konkrete krav ved låste funktioner. Bevar sikre skærmkanter på iPhone, touch, fokusmarkering og reduceret bevægelse.
- Gear bruger Armory med én scene, fælles slots, tier-lager og Merge all. Vis forventede og faktiske tierløft. Når The Forge er låst, peger genvejen på The Deep Mine. Tomme slots må kun foreslå fundsteder, spilleren kan nå. Afprøv `/art/stjerneatlas.html?gear=early`, `?gear=armory` og `?gear=late` med Vite.
- Cards bruger Vault til Packs og Collection og Ledger til Deck. Kortene er gemt, før de vendes. Vis sættets næste bonus og de aktive effekter før et bytte. Et tomt slot skal kunne fyldes fra hele samlingen uanset de valgte filtre. Afprøv `/art/stjerneatlas.html?cards=packs`, `?cards=collection` og `?cards=deck`. Tilføj `&start=1` for Starter Pack.
- Dungeons bruger Hunt som overblik og Portal for den valgte dungeon. Menu åbner Hunt. Genveje til en bestemt dungeon åbner dens portal. Bevar heltevalg og Missing only ved retur fra et run. Afprøv `/art/stjerneatlas.html?dungeons=hunt`, `?dungeons=portal` og `?dungeons=hunt&start=1`.
- Mining bruger Descent med heltefordelingen fra Survey. `ui.depth` vælger en åben etage eller er `null`, når alle er foldet sammen. Hold visningsvalget adskilt fra heltenes opgaver. Vis kun den næste låste etage med kravet. Hold navn og Ore skjult indtil oplåsning. Prøv `?mining=descent&late=1&collapsed=1`.
- The Forge bruger Ember med tre milepæle pr. slot. Hent krav og effekter fra `FORGE`. Gem socket åbner ved level 3, og merge cap stiger ved 6 og 10. Udstyrets tier bevares ved et Forge-køb. Prøv `?forge=ember&slot=amulet`, `?forge=ember` og `?forge=ember&late=1`.
- Relics bruger Codex som overblik og Reliquary til illustrerede detaljer. Relics og Keystones har hvert sit filter i `ui.relics`. Skjul ukendte fund fra låste dungeons. Vis hvordan begge heltes udstyr ændres før et bytte. Genveje til et bestemt fund bruger `openFind`. Prøv `?relics=codex&filter=missing`, `?relics=codex&tab=keystones` og `?relics=codex&away=1`.
- Mastery åbner Rings med aktive bonusser og foldbare ringe. Forecast viser effekten af et enkelt trin, inklusive de sæt der følger med. Monument er Trophy Board. Bevar visningsvalg i `ui.mastery` og brug kernens `setMobs` til medlemskab. En prognose må ikke flytte en helt. Prøv `?mastery=rings`, `?mastery=forecast&late=1`, `?mastery=monument` og `?mastery=rings&away=1`.
- Heroes bruger Company. Total Hero Levels står over holdlisten, når `accountOpen` er sand. `ui.companyFolded` styrer den kompakte visning i sessionen, og `ui.hero` vælger helt i begge visninger. Prognosen i `heroes/profile.ts` læser kernens tal uden at ændre spillet. Prøv `?hero=company`, `?hero=company&start=1` og `?hero=company&heroes=4&collapsed=1`.
- Stats åbner Chronicle fra Menu. Logbook sammenligner totalerne med ét målepunkt i spilletid. `ui.stats` holder visningen, og kun målepunkt og personligt mål gemmes lokalt i browseren. Nyt spil og import nulstiller dem. Brug `stats/records.ts` til begge faner, og vis kun åbne systemer. Prøv `?stats=chronicle`, `?stats=logbook` og `?stats=chronicle&start=1`.

## Arbejdsform og kontrol

- Når Jacob vil drøfte noget, så drøft det først. Ved visuelle beslutninger er en spilbar prøve nyttig. Hold balance og save-format adskilt fra visuelle ændringer.
- Start med `git status`. Respektér andre lokale ændringer. Push til `main` udgiver på GitHub Pages. Skeln mellem lokalt arbejde og det, der er udgivet.
- Kør `npm run check`, `npm test` og `npm run build`. Buildet skal kunne åbnes som én selvstændig `dist/index.html`. Tjek den relevante navigation og små skærme manuelt.
- Med `npm run dev` kan `/art/stjerneatlas.html?heroes=1`, `?heroes=2` og `?heroes=4` bruges til visuel kontrol af ét, to og tre ability-slots. `?heroes=4&modes=6` åbner Menu med seks kort og Edit favorites. Prøverne bruger særskilte testdata og deaktiveret lager. Fire helte og seks aktiviteter er layoutprøver. Undgå at bruge spillerens eget gem som testdata.
- Opdater status og den korte log i `PROGRESS.md` med det nyeste øverst, når noget bygges. Hold historiske noter adskilt fra nye beslutninger.
