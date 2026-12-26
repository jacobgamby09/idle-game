# Progress

En kort log over, hvad der er bygget i spillet, med det nyeste øverst. Den opdateres, hver gang noget nyt bliver tilføjet.
Begrundelser, målinger og åbne spørgsmål står i [CLAUDE.md](CLAUDE.md).

## Status lige nu

- **Frontier og Trail er spilbare lokalt** · Alle almindelige Atlas-noder kræver én sejr. Den giver én permanent holdbonus. Tidligere guldkøb tæller stadig. Trail åbner ved tre almindelige noder og stopper før vogtere og bosser. Den nye økonomi mangler en gennemspilning af World 1.
- **Senest tilføjet lokalt** · 16. dec. 2026 · Stats åbner med Chronicle. Logbook er den detaljerede fane med målepunkt og Changes only.
- **Online:** version 97 på **https://jacobgamby09.github.io/idle-game/** (GitHub Pages, bygget og lagt op af sig selv ved hvert push til `main`). [Artifact-linket](https://claude.ai/artifact/DrjXv8fEELdfKxJWpJueHk) findes stadig.
- **Git** · Stjerneatlas ligger på `codex/stjerneatlas`. Seneste udgivelse på `main` er version 97, "Merge all og ingen dobbelttryk-zoom".
- **Åbne spørgsmål** · Balancen fra version 92 omkring Slime Glade, gear, gauntlets, fart og crit er stadig til drøftelse.
- **Tests** · 553 består. De ni Stats-tests dækker blandt andet optælling, oplåsninger, milepæle, målepunkter og offline-tid. Typetjek og begge builds er grønne.
- **Gemmet:** version 20. Et gem fra version 19 beholder level, XP og alt, der er erobret: points tømmes, og de små noders trin falder væk.

## Det kan spilles i dag

- **Overview** · Spillet starter på Slime Glade. Hver helt har en levende scene med en blå XP-linje eller aktivitetens fremdrift. Tryk på scenen for detaljer og på en ability for effekt, level og Manage. To helte får hver sin scene eller en fælles holdliste. Tracked Goal viser næste ringboss eller det mål, spilleren selv vælger på Atlas.
- **Atlas (World 1):** ét kort på 71 noder (42 små, 14 Notables og 15 Landmarks) i fire bånd med Fog of War. Ét kill erobrer en lille node, og et clear af gauntleten en Notable, som et talent på trin 1, og Gold løfter det til 4/4. Små noder giver XP, Gold og gear, og Notables giver Keys og Booster Packs. Landmarks åbner Cards, Mossy Burrow, The Deep Mine, Hero 2, Dungeons, slots og det næste bånd, og bosserne er portene mellem båndene. Hver helt kan have tre noder i kø og går selv videre. Slime Glade er erobret med det første kill, Meadow Brute falder efter ca. 43 min og The Warden efter ca. 19 timer i simulatoren.
- **Dungeons** · Hunt viser alle fire indgange. Missing only viser de manglende fund i åbne dungeons med navn og chance. Vælg et banner for at se Portal med rum, boss, Auto-Repeat og Drop Table med interval og eget bedste roll. Mossy Burrow er gratis med pause. Sunken Crypt, Hollow Grove og Wyrm's Vault bruger Keys ved sejr. Keys findes på Notables.
- **Relics** · Codex viser passive bonusser og Keystones på hver sin fane, grupperet efter dungeon. Tryk på et fund for at se effekten, roll-intervallet og dropchancen pr. sejr. Missing fremhæver fund, der fuldender et sæt og giver flere Keys i den tilhørende ring. Keystones kan flyttes eller byttes, når de berørte helte farmer.
- **Mining** · The Deep Mine åbner Mining og The Forge. Send heltene til hver sin etage eller lad dem arbejde sammen. Fold en etage ud for at følge arbejdet og udfordre bossen bag barrikaden. Alle etager kan være foldet sammen, mens heltene fortsætter.
- **The Forge** · Brug Ore og Gold på fælles udstyr. Hvert slot får en Gem socket ved level 3. Merge cap stiger fra T5 til T7 ved level 6 og til T10 ved level 10. Gems viser samlingen og konsekvensen af at flytte en Gem.
- **Heroes** · Company viser heltenes aktivitet, XP, Damage og Health. Fold holdet sammen og skift helt via portrætterne. Total Hero Levels vises over listen, når bonussen åbner. Tryk på et tal for at se kilderne eller Next level for at se virkningen på helten, holdet og minen. Hero 2 har sin egen Landmark-node. Hver helt får en fast bonus pr. level uden skill points eller levelloft.
- **Gear** · Armory viser fælles udstyr med en scene pr. slot, tier-lager, enkeltmerge og Merge all. Loftet er T5, til The Forge løfter det.
- **Cards** · Notables, Dungeons og Landmarks giver packs med tre kort. Vend dem enkeltvis eller med Reveal all. Collection viser 24 kort i fire sæt, kopier, næste sætbonus og manuelle opgraderinger. Alle ejede kort giver passive effekter. Deck viser de aktive effekter i tre gemte decks med tre til fem slots og sammenligner kort, før spilleren bekræfter et bytte.
- **Mastery** · Tryk på en aktiv bonus for at se kilderne. Tryk på et monster eller en aktivitet for at se næste trin i Forecast, inklusive afledte sætbonusser. Gold og sæt åbner krav og belønninger direkte. Trophy Board viser samlingen og kan fastgøre et trofæ.
- **Abilities** · Ni abilities for Scrolls (loft 20) åbner i trin gennem de fire Dungeons. Slot 2 og 3 kommer fra Landmark-noderne Ability Slot 2 og 3.
- **Stats** · Chronicle viser spilletid, de fire ringe, personligt mål, totaler og samlinger. Logbook viser alle åbne systemer og ændringer siden sidste målepunkt. Tryk på et tal for at se hvad det tæller, og hvordan det fordeler sig. Nyt spil og import nulstiller målepunktet og det personlige mål.
- **Rundt om** · Gem og offline-tid (op til 24 timer), Export / Import af gemmet som en kode, unlock-kort, Wiki og Options. Spillet kan lægges på hjemmeskærmen som web-app.
- **Lagt på hylden:** The Spire, Bounties, Gold-shoppen og skærmen Zones. **Sat på pause:** Elites, Golden Mobs, Ascension, Mounts og Chests & Shards.

## Log

### 26. dec. 2026

- **Atlas** · Frontier i klienten. Der er fortsat 71 noder. Kortet viser flueben, bonus ved første sejr og loot pr. sejr. De gamle simuleringer kører fortsat med Classic. Brug `setAtlas(true, 'frontier')` til nye målinger. På noder med dobbelt ring fordeles Gold, gear, Keys, Packs og Scrolls pr. sejr. Fast Track øger chancen for sjældne fund.
- **Trail** · Vælg destination og rute pr. helt. Forhåndsvisning og Track goal flytter ingen. Gem, offline, stop og tilbagetog er dækket af tests. Kontrolleret lokalt ved 320 og 375 px, 560 tests, typekontrol og selvstændigt HTML-build. Ingen udgivelse.

### 16. dec. 2026
- **Stats valgt og bygget ind lokalt** · Chronicle er forsiden, og Logbook viser detaljerne. Spillet og prøven deler skærm uden tidsknap. Målepunktet og det personlige mål gemmes i browseren uden for gemmekoden. Målingen tæller offline-fremskridt med. Stats og Mastery udelader nu de fire pauserede Ascension-trin også efter Meadow Brute, medmindre et ældre gem har optjent dem. Afprøvet ved 320 × 568 og 390 × 844 samt med genindlæsning i det almindelige spil. Balance, gemmeformat og onlineversion er uændrede.
- **Stats, lokal designprøve** · På `/art/stjerneatlas.html` viser `?stats=chronicle` spilletid, ringe, personligt mål uden belønning, totaler og samlinger. `?stats=logbook` viser ændringer siden et valgfrit målepunkt. Tryk på et tal for at se kilder og fordeling. Begge deler en testkonto og kan simulere ti minutter. Genindlæsning starter forfra. Tilføj `&start=1` for en ny helt. Afprøvet i browser ved 320 × 568 og 390 × 844. Spillets balance, gem og onlineversion er uændrede.
- **Heroes valgt og bygget ind lokalt** · Company er nu fælles for spillet og prøven. Total Hero Levels bliver stående, når listen foldes sammen. Portrætterne skifter helt i den kompakte visning. En enkelt helt har ét samlet karakterark. Abilities åbner det aktive sæt og slot, og Shared gear viser bidrag og genvej til det valgte slot. Valg af layout og antal helte er fjernet. Afprøvet i browser ved 320 × 568 og 390 × 844 med nyt spil og hold på én, to og fire helte. Fire helte er en layoutprøve. Balance, gem og onlineversion er uændrede.
- **Heroes, lokal designprøve** · På `/art/stjerneatlas.html` viser `?hero=champion` helten med portræt og karakterark, mens `?hero=company&heroes=4` starter med fælles bonusser og en foldbar liste. Skift mellem de to med samme hold og valgte helt. Holdknappen starter en ny prøve med én, to eller fire helte. Tryk på et tal for at se kilderne eller Next level for at se ændringen for helten, holdet og minen. Afprøvet i browser ved 320 × 568 og 390 × 844. Fire helte er kun en layoutprøve. Spilleregler, gem og onlineversion er uændrede.
- **Mastery valgt og bygget ind lokalt** · Rings, Forecast og Monument er fælles for spillet og prøven. Tilbage fra Forecast genskaber placeringen i listen. Foldede ringe og fastgjort trofæ gælder i sessionen og nulstilles ved import eller nyt spil. Menu tæller optjente trin. En gevinst i offline-rapporten åbner det konkrete trofæ. Afprøvet ved 320 × 568 og 390 × 844 samt med ti minutters simuleret fravær. De gamle prøvekontroller er fjernet. Spilleregler, balance og save-format er uændrede.
- **Mastery, anden runde** · På `/art/stjerneatlas.html` viser `?mastery=rings` de aktive bonusser over en fast liste af trofæer i ringe, der kan foldes sammen. `?mastery=forecast` viser totalerne før og efter et valgt trin. Tryk på en bonus for at se bidragene. Begge viser hvem der farmer hvor. Wolf ved Bronze giver i prøven et løft fra +23 % til +30,5 % Damage og fra +18 % til +23 % Health, inklusive begge sæt. Afprøvet ved 320 × 568 og 390 × 844. De forrige bud kan stadig åbnes. Spillets normale skærme, balance, gem og onlineversion er uændrede.
- **Mastery, lokal designprøve** · På `/art/stjerneatlas.html` viser `?mastery=monument` optjente trin og trofæerne pr. ring. `?mastery=tracker` sorterer efter, hvor stor en del af næste krav der er nået. Begge deler fremskridt, fastgjort mål, detaljer og oversigt over bonuskilder. Wolf starter 24 kills fra Bronze på Wolf, Ring 1 og World 1. De samtidige løft vises samlet. Prøv `&start=1` for Slime og `&late=1` for de sidste tre Gold. Prøven tæller 56 opnåelige trin, mens Ascension er sat på pause. Tidligere optjente Ascensions bevares i opgørelsen. Afprøvet ved 320 × 568 og 390 × 844. Den almindelige Mastery-skærm, spillereglerne, gemmet og onlineversionen er uændrede.

### 15. dec. 2026
- **Relics og Keystones valgt og bygget ind lokalt** · Codex og Reliquarys illustrerede detaljer er nu fælles for spillet og prøven. Begge faner husker deres filter under besøg i Dungeons. Et tryk på en bestemt Keystone eller et fund i offline-rapporten åbner detaljerne. Visningen nulstilles ved import eller nyt spil. Afprøvet ved 320 × 568 og 390 × 844 samt med en halv times simuleret Auto-Repeat. Spilregler, balance og save-format er uændrede.
- **Relics og Keystones, lokal designprøve** · På `/art/stjerneatlas.html` viser `?relics=reliquary` hver genstand i en illustreret niche. `?relics=codex` grupperer effekter og tal efter dungeon. Missing fremhæver sidste fund i et sæt. Detaljerne skelner mellem bonus, interval og chance pr. sejr. `&tab=keystones` åbner heltenes sten med forhåndsvisning af bytte. Begge forslag bruger samme isolerede samling og kan åbne den rigtige portal. Den almindelige Relics-skærm, spillereglerne og save-formatet er uændrede.
- **Mining og The Forge valgt og bygget ind lokalt** · Tryk på overskriften for at lukke den åbne etage. Beholdning, helte og bossstatus er synlige i overblikket. Heltene kan flyttes uden at folde en etage ud. I The Forge viser hvert slot den næste milepæl i guld, hvor mange levels der mangler, og hvad der låses op. Spillet og prøven har nu samme visninger. Afprøvet ved 320 × 568 og 390 × 844. Spilregler, balance og save-format er uændrede.
- **Mining og The Forge, lokal designprøve** · På `/art/stjerneatlas.html` viser `?mining=descent` en levende minebane på den valgte etage, og `?mining=survey` samler heltefordeling og etager. Prøv `?forge=ember` for udstyr over ambolten eller `?forge=blueprint` for alle slots med direkte køb. Begge har Gems med forhåndsvisning af flytning og udskiftning. Tilføj `&start=1` for Copper eller `&late=1` for tre etager og Forge 9. Prøven med to etager starter med Aric klar til Iron Colossus og nok materialer til at åbne Merge T7. Den bruger isolerede data. De almindelige skærme, balance, gem og onlineversion er uændrede.
- **Dungeons valgt og bygget ind lokalt** · Menu åbner Hunt. Tryk på et banner eller en genvej fra Atlas, Overview eller Relics for at åbne den valgte portal. Efter et manuelt run viser Continue samme portal. Tilbagepilen bevarer helten og Missing only og fører til det valgte banner, hvis det stadig er på listen. Låste portaler fører til det rigtige Landmark. Spillet og prøven har nu samme visninger uden designvælger. Testet ved 320 × 568 og 390 × 844. Spilregler, balance og save-format er uændrede.
- **Dungeons, lokal designprøve** · Åbn `/art/stjerneatlas.html?dungeons=portal` for en boss og scene ad gangen eller `?dungeons=hunt` for alle fire indgange med Missing only. Begge starter med to helte, otte Keys og fem unikke fund. Tilføj `&start=1` for Mossy Burrow og tre låste dungeons. De to forslag deler Drop Table, Auto-Repeat, rum, manuel kamp, tilbagetog og resultat med de faktiske fund. Ingen ændring af regler, gem eller den udgivne version.
- **Cards valgt og bygget ind lokalt** · Vault til Packs og Collection, Ledger til Deck. Spillet og prøven viser den samme skærm uden designvælger eller nulstillingsknap. Upgrades only samler de kort, der er klar. Plus på et tomt slot viser valgbare kort, også med Equipped only slået til. Åbn `/art/stjerneatlas.html?cards=packs`, `?cards=collection` eller `?cards=deck`. Tilføj `&start=1` for starten. Spilregler, balance og save-format er uændrede.
- **Cards, lokal designprøve** · Brug `/art/stjerneatlas.html?cards=vault` til den illustrerede visning eller `?cards=ledger` til listen. Tilføj `&start=1` for Starter Pack. Ellers er der 19 kort, ni packs, tre opgraderinger og tre gemte decks. Begge forslag bruger spillets egne træk og kan vende kort enkeltvis eller med Reveal all. Kortarket viser næste level, den afgørende opgradering for en sætbonus og de aktive effekter før et bytte. Ingen ændring af regler, save-format eller den udgivne version.
- **Armory valgt og bygget ind lokalt** · Paths, vælgeren og nulstillingspilen er fjernet. Gear husker det valgte slot under besøg i The Forge. Tomme slots viser et muligt fundsted på Atlas, og den låste Forge viser The Deep Mine. Begge genveje bevarer heltens aktivitet og kø. Korte skærme bruger en lavere scene. Merges gemmes med det samme. Spilregler og save-format er uændrede. Prøv `?gear=early`, `?gear=armory` eller `?gear=late` på `/art/stjerneatlas.html`.
- **To Gear-forslag, lokal prøve** · Åbn `/art/stjerneatlas.html?gear=armory` eller `?gear=paths` med Vite. Armory viser ét slot med scene og tier-lager. Paths viser alle slots med trykbare tiers. Skift mellem dem uden at miste fremskridt, eller brug nulstillingspilen til at starte forfra. Begge viser ventede og faktiske tierløft med spillets egne merges. I prøven kan Shield løftes til Forge Lv 6, så der åbnes for T6 og T7. Overview og Menu tæller nu alle merges ligesom Merge all. Spilregler og gem er uændrede.
- **Overview og Abilities** · Fjernet de rullende produktionstal. Kamp, kø, XP, seneste gearfund og aktivitetens detaljer er tilgængelige i alle layouts. Ringe viser slag, nedkøling og aktive effekter. Manage åbner heltens aktuelle opsætning med det valgte slot. Abilities har fået samme ikoner og tydeligere markering af opsætningen.
- **Menu** · Atlas, Dungeons og Mining står som før. Ved flere aktiviteter kan man folde listen ud og bytte favoritter. Prøven med seks kort bruger Forge, Cards og Mastery som eksempler. Kun prøven flytter de tre fra Upgrades. Valgene gemmes lokalt i det almindelige spil og kun i hukommelsen under prøven. Atlas, balance og save-format er uændrede.

### 14. dec. 2026
- **Stjerneatlas, fase 1 og 2, lokal prøve** · Fælles tema, indlejrede skrifter, nye scener i Meadow, topbar, navigation, knapper og ark. Overview viser produktion pr. helt og et fælles mål. Atlas viser stjernehimmel, gylden rute, helte ved deres aktivitet og næste trin. Menu har illustrerede Modes og status under Upgrades. Test speed er flyttet til Options. [AGENTS.md](AGENTS.md) beskriver arbejdet og de isolerede prøver med en, to og fire helte. De to ekstra figurer indgår kun i layoutprøven. Spilregler og gem er uændrede.

### 10. dec. 2026
- **Version 97:** Merge all på Gear (ét tryk merger alle slots nedefra og op, og knappen viser antallet), og `touch-action: manipulation` på alle elementer, så dobbelttryk ikke zoomer.

### 9. dec. 2026
- **Version 96: fuld højde som web-app på iOS.** På hjemmeskærmen regner iOS skærmen for kort med statuslinjens højde, så der stod et bånd under bundbaren. Roden er nu 100vh som web-app (og 100dvh i en fane), `html` har bundbarens farve dér som sikring, og Options har "Display" med enhedens egne mål. Ikke bekræftet på iOS 26.
- **Version 95: ægte fuldskærm som web-app på iPhone.**
  - `#app` er fast fra øverste til nederste pixel, og de sikre kanter ligger inde i top-baren og bundbaren, så deres baggrunde går ind bag uret og hjemme-stregen. Arkene nedefra og de overlays, der fylder skærmen, følger med.
  - Stierne til manifest og ikoner er relative i `index.html`, og manifestet har `start_url` og `scope` som `./` og `theme_color` #271f45.
- **Version 94: GitHub Pages er live, og Ore har sine egne ikoner.**
  - Repoet er gjort offentligt, og Pages er slået til med GitHub Actions som kilde. Spillet ligger på https://jacobgamby09.github.io/idle-game/ og følger `main`.
  - Geminis tre Ore-ikoner (Batch 7A) er koblet ind: `hdOreUrl` i `hd.ts` og `OreIcon.svelte`. De står ved Ore på lager og på prisknapperne på Mining og Upgrades, i Ore-boksene og på Forge-knapperne på The Forge og i feltet Mining i "While you were away".
  - Den lille 45°-firkant og de nedskalerede årer er væk dér. Årerne står stadig i banen og ved "Iron vein · 320 Health".
- **Version 93: fire playtest-fixes, GitHub Pages og Export/Import.**
  - Mastery følger ringene: en mob står i den ring, dens figur først ses i på Atlas (Spider i Ring 1, Golem i Ring 2), og den viser sig, så snart en node med den kan angribes. Ringenes sæt følger med (4, 3 og 2 mobs), og trophy board har en kolonne pr. mob.
  - En helt starter med fuldt liv, når den sendes til en ny node, går videre i sin rute-kø eller kaldes tilbage fra minen. Run Shield følger ikke med.
  - En helt, der hakker på årer, kan gå direkte ind i en Dungeon. Kun et forsøg mod en Mine Boss holder den tilbage.
  - "✓ 1 clear" og "✓ 72.0k kills" i node-arket har et fast mellemrum.
  - Options har Export / Import: Copy save code, et felt til at sætte en kode ind med validering ("Save found · Aric Lv 53 · 17/71 nodes"), og Load this save med bekræftelse. Det gamle spil lægges til side.
  - Web-app: `theme-color`, iOS-tags, manifest og et app-ikon (Aric på mørk bund, bygget af `tools/make-icon.py`), og siden holder sig fri af statuslinjen og hjemme-stregen.
  - `.github/workflows/pages.yml` bygger og lægger `dist/` på GitHub Pages ved push til `main`, og `vite.config.ts` har `base: './'`. Pages kunne ikke slås til: repoet er privat, og planen tillader det ikke.
  - Wikien: How fights work, Mastery, Mining og Saving.

### 7. dec. 2026
- **Version 92: Hero Level uden skill points og fire node-typer** (Jacobs to kerne-forbedringer). Gemmets version 20.
  - **Hero Level:** skill points er væk fra kerne, skærme og mærker. Hvert level giver en fast bonus af sig selv (Lv 50 er ×14,6 Damage og ×10,7 Health), sat så styrkekurven er den samme som før. Heroes er en ren oversigt: level og XP, level-bonus, tal med tap-forklaringer, abilities, Keystone og Shared gear.
  - **Små noder (42) er idle-steder:** én mob på ét level, ét kill erobrer noden, og mobben kommer igen. Gear med 12 % pr. kill, mere Gold og XP, og ingen Keys eller Booster Packs. De ligger i 14 niveauer, så et niveau kan tages i ét stræk, og det næste er en mur.
  - **Notables (14) er gauntlets:** 10 mobs i Ring 1, 15 i Ring 2 og 20 i Ring 3 og 4, med trin, Best, milestones og Clear Bonus. Her dropper Keys (6 % pr. clear af 20) og Booster Packs (1,2 %).
  - **Skærmene:** heltens kort har ingen trin på en lille node, node-arket viser "Lv 14", "✓ 72.0k kills", "Chestplate T1 · 12%" og "XP 12 / kill" på en lille node og "10 fights", "Best 4/10", Key og Pack på en Notable, og banen viser "CONQUERED".
  - **Gemmet:** level og XP bliver, points tømmes, og små noders trin falder væk.
  - **Målt** (12 seeds): The Warden efter 19 t 16 ved besøg hver 2. min (16 t 29 til 21 t 38) og 21 t 21 ved besøg hver halve time, på alle 12 seeds. 43 packs og 134 Keys på et døgn.
  - Wikien følger med (XP and levels, Atlas, Cards and Booster Packs med flere).

### 6. dec. 2026
- **Version 91: fund som i et ARPG** (Jacobs ønske: væk fra "Roll XX% ?" og roll-bjælken). Kun visningen, så reglerne, balancen og gemmet er urørt.
  - **Formatet:** det rullede tal og hele intervallet i en dæmpet parentes: "+5% Hero XP (3–10%)", og i en sætning "... with 36% (25–45%) of the attack bar filled." Tallet har kvalitetens farve, og toppen af intervallet får et gyldent MAX.
  - **Relics, The Forge og beskederne** bruger formatet. "Roll 74%", "?"-pillen og bjælken er væk overalt.
  - **Dungeons:** "Collection" er en Drop Table med ikon, navn, interval og drop-chance, og "Owned: +5%" på det, man har.
  - **Dungeon Cleared:** "Relic found", "New best!" med tallet før og efter ("36% → 44%"), og "Relic · kept yours" for et ringere fund.
  - Wikiens artikler Dungeons og The Forge følger med.

### 5. dec. 2026
- **Version 90: playtest-runde 2** (Jacobs fire punkter: Mining Floors, Forge-klarhed, Relics-skærm og Roll Quality). Kun skærme og wiki, så balancen og gemmet er urørt.
  - **Mining som Floors:** "Floor 1 · Copper" som et kort med Floor-nummer, Ore på lager, åre, Send og Recall og Floor-bossen med sin bjælke. Andre åbne Floors er smalle rækker, og der vises kun ét låst Floor ("Floor 2 · Locked · Defeat Copper Crusher"). Upgrades og The Forge viser kun Ore fra åbne Floors.
  - **Mine Boss-mærket** står nu snorlige i midten af sin boks.
  - **The Forge:** effekt-linjen "All Weapons: +12% → +16% Damage", de tre milepæle altid under hakkene (Lv 3 Gem Socket, Lv 6 Merge T7, Lv 10 Merge T10) med lås eller flueben, og tap-forklaringer på Forge-bonus og Merge cap.
  - **Relics-skærmen** (Menu, Upgrades): de aktive bonusser øverst, alle Relics med roll, bjælke og Dungeon (ufundne kun for åbne Dungeons), og Keystones med en knap pr. helt.
  - **"Roll 74%"** med tap-forklaring på Relics, Keystones og Gems, også på Dungeons, hvor chancen for et fund nu hedder "18% drop".
  - Wikiens artikler Mining, The Forge og Dungeons følger med.
- **Version 89: første store playtest-runde** (Jacobs fem punkter efter en gennemspilning til starten af Ring 2).
  - **Atlas-kortet:** DUNGEON under de fire Dungeons' Landmarks og BOSS under de fire bosser, bossen selv som figur i sin Landmark, et tydeligt ikon pr. slags talent, "Lv 40" under en node, ingen har kæmpet på, og en snorlige "18/71"-pille.
  - **BOSS-mærket:** ét ens mærke på alle fjender, hvor Boss Damage virker (Landmarks, Dungeons' bosser og Mine Bosser), også over fjenden i banen.
  - **Ring 1 til 4:** Mastery, Abilities ("Atlas & Bosses"), Dungeons, Mining, "While you were away" og wikien taler om Atlas og ringe i stedet for Meadow, Forest, Caves og Zones. En fuld samling giver nu flere Keys i Dungeonens egen ring.
  - **Abilities i trin:** Mossy Burrow åbner Power Strike, Flurry og Second Wind, Sunken Crypt Shield Bash og Iron Skin, Hollow Grove Bloodlust og Plunder, og Wyrm's Vault Execute og Rush. Priserne stiger med ringene (10 til 200 Scrolls). En ability, et gem allerede har købt, bliver.
  - **Ring 2 har en mur:** de to noder, der fører ind, er 0,6 trin stærkere (10 til 40 minutter efter Meadow Brute i simulatoren), og Ring 3, Ring 4, Cave Wyrm og The Warden er lettet lidt.
  - **Målt** på 12 seeds: The Warden falder efter 17 t 42 (14 t 27 til 20 t 31) ved besøg hver 2. min og efter 23 t 34 (20 t 36 til 26 t 38) ved besøg hver halve time, på alle seeds. Ingen af bosserne Meadow Brute, Elder Treant og Cave Wyrm kan slås ved ankomst.
  - 4 nye tests (467 i alt). Wikiens artikler Atlas, Abilities, Dungeons og Mining følger med.
- **Version 88: XP i blå** (Jacobs ønske): mærket "XP" og bjælken på heltens kort og "XP … / fight" i node-arket er blå (`--xp`, #5aa9ff), så de skiller sig fra de mint run-trin.
- **Version 87: XP, der kan ses** (Jacobs to ønsker): heltens kort på Overview har en linje med "XP" og "680 / 23.5k" over en bjælke på 6 px, og node-arket viser XP pr. kamp gennem runnet ("XP 27–50 / fight"), regnet af kernens nye `killXp`, så tallet er det, der tikker ind (også Slime Glades 3× XP før erobringen). 2 nye tests (463 i alt).
- **Version 86: Atlas i bundbaren** (Jacobs ønske): bundbaren har nu tre knapper, Overview, Atlas og Menu. Atlas-knappen fører direkte til kortet og har et gyldent tal for de trin, der er råd til.
- **Version 85: Atlas UX- og klarheds-polish** (Jacobs fire punkter efter den første iPhone-playtest af version 84). Kampens balance er urørt, og gemmet er stadig version 19.
  - **Kompakt node-ark:** hovedet på én linje med et lille kryds, en kamp-række (figur, navn, level, længde, egenskaber og Best eller clears), en loot-linje, talent-boksen med en forklaringslinje og Upgrade, og kun knapper nederst (Send, Here, + Queue, Remove).
  - **Ægte Mob Level:** ét level for hele kortet, læst af fjendens styrke (Slime Glade Lv 1–2, Wolf Run 9–13, Ashen Reach 110–114, The Warden 120). Det samme tal står i arket og over mobben i banen.
  - **Forklaringer:** en mikro-linje for alle 39 stats under talentet og på kortets ark, og tap-popovers på fjendens egenskaber, Atlas Bonuses, Total Card Bonuses og heltens tal på Heroes.
  - **Atlas HUD:** tælleren er en pille, der åbner arket Atlas Bonuses (summen af alle talenter), en gylden pil sidder på noder, der er råd til, og noderne har en lysere bund under ikonet.
  - **Rute-køens sikkerhedsline:** efter 5 fald i træk uden en ny Best på en node fra køen går helten tilbage til den forrige node og farmer videre. "While you were away" har feltet Fell back.
  - **Målt** på 12 seeds: uændret ved besøg hver 2. min (The Warden 18 t 56), og 25 t 52 ved besøg hver halve time (26 t 07 i version 84), hvor linen bruges 0 til 2 gange pr. gennemspil.
  - 10 nye tests (461 i alt). Wikiens artikler Atlas og How fights work følger med.

### 4. dec. 2026
- **Version 84: Atlas er spillets model.** Zones er afløst af Atlas under Modes, og gemmet er version 19.
  - **Atlas-skærmen** (stilen Astral Constellation): et kort, der trækkes rundt og zoomes, med mint tråde mellem erobrede noder, røde noder, der kan angribes, gyldne Landmarks, der lyser i tågen, og kun bonus-ikon og trin ("1/4", "6/10") på kortet. Et tryk åbner nodens ark med fjende, drops, talent, Upgrade for Gold, Send, Queue og Challenge.
  - **Tre justeringer i kernen:** en rute-kø på tre noder pr. helt (helten går selv videre, også offline), en blødere Slime Glade (erobret efter ca. 2,5 min i stedet for 6,5, med samme minut 0) og Notables som farm-noder (1,2 % pack-chance og mere Gold og flere Keys i Clear Bonus).
  - **Cards → Packs er et lager** af fundne packs med Open, og der er ingen Gold-priser. Overview viser heltens node, 10 eller 20 trin og køen. "While you were away" viser erobrede noder, køens skift og fundne packs.
  - **Gemmets version 19:** kortet, køen og lageret gemmes, og et gem fra version 18 regnes om, så intet lukker igen.
  - **Wikien** har artiklen Atlas, og Cards and Booster Packs forklarer drops og lageret.
  - **Målt** på 12 seeds à 24 timer: The Warden efter 18 t 56 (alle seeds), 2,13 mio. Gold, 49 % af Gold-trinene købt, 43 packs og 0 til 2 Legendaries. Ved besøg hver halve time falder The Warden efter 26 timer (32 uden kø).
  - 13 nye tests (451 i alt).
- **Atlas i kernen og simulatoren (ikke i spillet):** World Map = Talent Tree bag en slukket kontakt (`ATLAS.on`, `setAtlas`).
  - **Kortet:** 71 noder (42 små med 10/10 runs, 14 Notables med 20/20 og 15 Landmarks med en boss eller en vogter) i fire bånd med to arme, Fog of War, talenter, der løftes for Gold fra 1/4 til 4/4, og gear T1 til T4 efter afstand.
  - **Booster Packs dropper** (clears, Dungeons og Landmarks) og lægges på et lager. De kan ikke købes for Gold i Atlas.
  - **Simulatoren** `tools/atlas-sim.ts` (`npm run atlas`) har en Atlas-bot og en kalibrering (`--pace`), der lægger nodernes styrke efter kortets tidsplan.
  - **Målt** på 12 seeds à 24 timer: The Warden efter 18 t 40 (alle seeds), 1,62 mio. Gold, 46 % af Gold-trinene købt, 46 packs og 0 til 2 Legendaries. Ingen boss eller Dungeon kan klares ved ankomst. Ved besøg hver halve time tager det 32 timer (24 med en rute-kø).
  - 37 nye tests. Skønnet over en kamp mod Enrage regner ikke længere en håbløs kamp slag for slag.

### 3. dec. 2026
- **Version 83: klar Set Bonus og to zoner på kortet.** På Collection står sættets bonus dæmpet ("Set Bonus · Crit damage"), til sættet er samlet, og derefter lysende ("+20% Crit damage"), og de tre trin er bokse med det udregnede tal: "Own 6/6 · +20%", "All Lv 3 · +30%" og "All Lv 5 · +40%". Det fulde kort har overskrifterne PASSIVE og ⚡ IN DECK på tekstpladen, med en svag toning og en farvet streg om den aktive del (guld, og mint i decket). Alle 24 kort er målt ved 360 px, også på Lv 10, uden tekst uden for tekstpladen.
- **Version 82: kortenes samlede bonusser.** På Deck står deckets aktive effekter lagt sammen lige under de fem slots ("⚡ +15% Damage"), og de skifter med det samme, når man skifter deck eller kort. På Collection står de passive effekter som en linje øverst. Knappen Bonuses i hovedet (og linjen på Collection) åbner arket Total Card Bonuses med tre dele: Active Deck, Collection Passives og Set Bonuses.
- **Version 81: HP-tal og flyvende tal i banen.** Livet står som tal ved både heltens og fjendens liv-bjælke ("48/50", og skjoldet ved siden af i isblå). Hvert slag flyver op som et tal: hvidt, gyldent og større med "!" for et crit, orange for en ability, rødt over helten (isblåt, når Vanguards skjold tog det), og mint for heling (Second Wind, Leech og helingen mellem to kampe). Tallene spredes, lever godt et halvt sekund og stopper under liv-bjælken, så de ikke rammer "Lv 4 Slime". Gælder i zoner, bossforsøg, Dungeons og minen.
- **Version 80: en renere Overview.** "Next boss" er væk, så Overview kun er heltenes kort. Kortets hoved er én linje: navn, level, de små mærker, og hvor helten er som ren tekst ("Meadow · Slime", "Mine · Copper", "Sunken Crypt · Room 2/5", "Boss · Meadow Brute"). Feltet er ikke længere en knap, og mob-arket er fjernet: en helt sendes fra zonens ark på Zones. Over de 20 trin under banen står "2/20" til venstre og "Best 2/20" eller "Cleared" til højre.
- **Version 79: Zones som lodret rute (Jacobs håndtegnede skitse):**
  - Hele World 1 står som én rejse: Meadow, Forest og Caves under hinanden med zonens scene som banner (navn, fremgang og heltenes prikker), og The Warden som slutkort nederst.
  - **Dungeon-fliser til højre:** Mossy Burrow (til Sunken Crypt åbner) og Sunken Crypt ved Meadow, Hollow Grove ved Forest og Wyrm's Vault ved Caves, med lås, Keys eller en lysende kant, når et run kan startes. Et tryk fører til Dungeons med den Dungeon valgt.
  - **Bosserne som porte på stien:** kravet ("Boar 0/20"), en rød Challenge-pille, når bossen er klar, eller et mint flueben på en mint sti.
  - **Zonens ark** (`zones/ZoneSheet.svelte`): et tryk på en zone åbner et ark med zonens mobs og boss. Et tryk på en mob sender helten og lukker arket.
  - Lagt online som version 79 (Jacob bad om den som version 78, men det nummer var brugt af de rensede kortbilleder).
- **Rensede kortbilleder (version 78):** Gemini har fjernet en sidste 1 × 35 px grå streg i venstre kant af `card-back.webp` og finrenset rammerne og packs. Samme mål som før, så intet i koden er ændret.
- **Version 77: to rettelser til Pack Opening.** Den firkantede streg om kortet er væk: gløden er en drop-shadow, der følger kortets silhuet (også Legendary-vingerne), og kortet på scenen bruger ikke længere temaets `.card`-klasse, som gav den hvide ramme. Packen åbner ikke længere af sig selv: den vugger, til man trykker på den.
- **Version 76: Cards UI & Juice-polish (Jacobs fire punkter efter playtest på iPhone):**
  - **Kortet:** navnet står i fed hvid tekst med mørk skygge i banneret på alle fire rarities, og level er en lille mørk pille over banneret. Det kompakte kort til tre kolonner har navnet på tekstpladen og level i banneret.
  - **Kortets detalje-ark** (`cards/CardSheet.svelte`): det store kort, næste levels tal, Equip to Deck eller Remove from Deck, og Upgrade. Åbnes fra Collection, fra deckets slots og kortenes "i" i Deck, og fra de tre kort efter en pack.
  - **Pack Opening:** packen vugger, ryster og rives op i et glimt, kortene flyver ned, kanten gløder i raritys farve før vendingen, og vendingen er ægte 3D. Epic og Legendary får pause, skærmryst, ringe, gnister, stråler og stjerner.
  - **Collection og Deck:** sæt-piller øverst (All, Offense, Survival, Fortune, Mining), tre kolonner, så et helt sæt kan være på skærmen, og Deck 1/2/3 og de fem slots bliver stående øverst i Deck.
  - Geminis rensede rammer og packs (uden hvide kanter) er med. Lagt online som version 76.
- **Cards & Booster Packs er spillets model (version 75, efter Jacobs grønne lys):** feltet Cards står i menuen, hvor Shop stod, og shoppen findes ikke længere i spillet. Alle har 24 timers offline-tid.
- **Skærmen Cards** (`CardsScreen.svelte`) har tre faner: Packs (packs med billede, odds og pris, og linjen om en sikret Rare), Deck (tre gemte decks, deckets slots, og et tryk på et kort sætter det i eller tager det ud) og Collection (de fire sæt med sættets bonus og alle kort, også dem, der mangler).
- **Kortene som pixel art** (`cards/CardView.svelte`): ramme pr. rarity med illustrationen bag rammen, navn og level i banneret, passiv effekt og aktiv effekt med lyn på tekstpladen, og kopier som bjælke eller en lysende UPGRADE under kortet. Alle 34 billeder fra Batch 6A og 6B er koblet på.
- **Åbningen af en pack** (`cards/PackOpening.svelte`): kortene vender sig ét ad gangen med NEW!, +1 eller READY!, og et Epic eller Legendary lader op og kommer med glimt, stråler og en ring. "Open another" køber den samme pack igen.
- **Gemmets version 18:** kortene gemmes. Et gem fra version 17 får det Gold tilbage, dets trin i shoppen kostede, og starter med Starter Pack klar.
- **Wikien** har artiklen Cards and Booster Packs i stedet for Shop, og otte andre artikler følger med. Simulatoren har kort som standard (`--nocards` giver shoppen).
- Lagt online som version 75.

### 2. dec. 2026
- **Cards & Booster Packs i kernen (ikke i spillet endnu):** packs à tre kort for Gold (starter-pack, Standard og fire Focused), 24 kort i fire sæt med passiv og aktiv effekt og sættets bonus, pity på Rare, kopier og manuel Upgrade, kontoens deck med tre til fem slots og tre gemte decks, og 24 timers offline-tid (`src/core/cards.ts`, `CARDS` i `data.ts`). Kontakten er slukket, så version 74 er uændret.
- **Simulatoren kan spille med kort** (`--cards`): botten køber packs, opgraderer kort og vælger deck til hverdagen og til hver boss. Målt på 12 seeds à 24 timer: The Warden falder efter ca. 19 timer med ca. 110 packs og 0 til 6 Legendaries, og intet kan klares ved ankomst.
- **Zones som faner og ét samlet kort (version 74, Jacobs ønske):** zonerne står som tre faner øverst ("✓ Cleared", "1/3", "Boss ready", eller en lås med bossen, der åbner zonen), og den valgte zone er ét kort med scenen som banner, mobs som flade rækker og bossen nederst. Striben med heltens tal er væk.
- **Flade mob-rækker** (`zones/MobRows.svelte`, også i mob-arket på Overview): navn og egenskaber som let tekst, "Shield T1 · 5% · Cleared" på én linje, "Here" eller en slank "Send ›", en mint streg ved heltens mob, og en låst mob på én nedtonet linje ("Bear 12/20").
- **Bossen i Zones** er flad (`BossBlock` med `flat`): Challenge, én krav-linje med en slank streg, eller "✓ Defeated". The Warden er en nedtonet linje, til Caves er åben, og et slankt kort derfra.
- Lagt online som version 74.
- **Send direkte fra minen (fejl fra Jacobs playtest af version 72):** en helt, der hakker på årer, kan sendes til en mob fra Zones og mob-arket uden Recall først (`setTarget`). Den kan også udfordre en zone-boss direkte og går tilbage til sin åre bagefter. Kun en boss, en Mine Boss og en Dungeon låser helten.
- **Dungeon-banen fryser, når et run er slut:** før kæmpede helten videre mod zonens mobs oven på Dungeonens baggrund på tabs- og sejrsskærmen. Nu spilles slut-effekterne færdige, og billedet står stille (`DelveRun.svelte`, `laneMute` i `lane.ts`).
- **Battle hedder Overview** i bundbaren (med et nyt ikon) og i wikien.
- **Menuen har tre grupper:** Modes (Zones, Dungeons, Mining), Upgrades (Heroes, Gear, Forge, Abilities, Shop, Mastery) og Miscellaneous. Linjen om Prestige nederst er væk, og skærmenes undertitler følger grupperne.
- **Mining har to faner:** Mine (de tre dybder som ét kort hver med Ore og status, og den valgte dybde med åre, Send og Recall og Mine Boss, uden scroll på en telefon) og Upgrades (Ore på lager, Mining-tallene og de ni opgraderinger som rækker med Orens farve, og et tal på fanen for køb, der er råd til).
- **Version 73** er lagt online.

### 1. dec. 2026
- **Early-Game Tempo & Punch (efter Jacobs første gennemspil af version 71):** turen mellem to kampe er 1,8 s (før 3,0), ventetiden efter død 2,5 s (før 6,0), og helten slår 1,0 gang i sekundet (før 0,8). Stride og Recovery tager dem ned til 0,6 s og 0,5 s.
- **To-trins priskurve i shoppen:** de centrale upgrades starter på 8 til 15 Gold og vokser blidt de første trin, og derefter er priserne stejle. Der falder 22 køb på de første 10 minutter i simulatoren.
- **Køb, der kan mærkes:** Sharpen, Toughen, Might og Vigor giver +8 % (før +5 %), Haste +0,05 angreb pr. sekund, og Vanguard et skjold på 5 % pr. trin.
- **Mini-milestones:** første gang et run når 5/20, 10/20 og 15/20 på en mob, giver det Gold og ét sikkert gear-drop, med et banner i banen og små ruder under bjælken med runnets trin.
- **Kurven og økonomien er lagt om til det nye tempo:** stærkere mobs, bosser og Dungeons, fladere Gold og færre Keys pr. clear. The Warden falder efter ca. 18 timer, 33 % af shoppen er købt, og ingen boss eller Dungeon kan klares ved ankomst.
- **Gemmets version 17,** "While you were away" med Milestones, og wikien om milestones.
- **Version 72** er lagt online.
- **20-mobs runs og Gold Shop 2.0 er bygget ind i spillet:** banen viser "Lv X Mob" over fjenden, Vanguards skjold og "FELL AT 7/20", og et 20/20 clear giver lysring, mønter og et banner med Clear Bonussen. Battle-kortet viser "7/20 · Best 12/20" og runnets 20 trin som en bjælke. Zones viser "Best X/20" eller "Cleared" og 20/20 som krav. Shoppen har fire sektioner, Heroes seks åbne skills og Total Hero Levels, og Abilities' slots åbnes af Elder Treant og Cave Wyrm. Ascension, Mounts og Chests er ude af menuen.
- **Gemmets version 16,** "While you were away" med 20/20 clears, og wikien skrevet om til runs.
- **Version 71** er lagt online.
- **20-mobs runs og Gold Shop 2.0 i kernen, bag en slukket kontakt (spillet er uændret):** hver mob er et run på 20 mobs på ét liv, hvor mobben stiger fra Lv 1 til Lv 10. 20/20 giver en Clear Bonus og åbner den næste mob, og Elites, Golden Mobs, Ascension, Mounts og Chests & Shards er sat på pause. Heltens level har intet loft, alle seks skills er åbne, og Total Hero Levels er kontoens bonus. Shoppen har fire sektioner med 27 upgrades og 685 trin (`runs.ts`, `RUNS` i `data.ts`). Simulatoren har fået `--runs`. Målt på 12 seeds à 24 timer: åbningen sidder (1/20, Weapon, død på 2/20), The Warden falder efter ca. 18 timer, 26 % af shoppen er købt, og en Hero 2, der levles, er ca. ti timer hurtigere end en, der parkeres i minen på Lv 1.
- **Core Loop 2.0 er bygget ind i spillet:** et nyt spil starter i Meadow, The Spire og Bounties er ude af menuen, og Mining og The Forge er nye skærme. En helt i minen og en Mine Boss-kamp ses i banen på Battle. Dungeons har Mossy Burrow og viser rolls i perfektionens farve. Ascension viser Total Ascensions, og Gear viser loftet for merge. Geminis Batch 5A (minen, årer, Mine Bosser, Gems og fire ability-ikoner) er koblet på.
- **Shop med seks sektioner og 402 trin:** Unlocks, Battle, Dungeons & Loot, Treasure, Mining og Account, med ti nye upgrades (Boss Slayer, Fortify, Keen Edge, Keysmith, Lucky Find, Relic Polish, Shard Hunter, Chest Stash, Offline Cap og Quick Study) og høje lofter. Ca. en tredjedel er købt, når The Warden falder.
- **Ni abilities, alle for Scrolls, loft 20:** Execute, Rush, Iron Skin og Plunder er nye, og bosserne giver ikke længere abilities. Fra level 6 er hvert level stejlt dyrere.
- **Mining udvidet:** Pickaxe Crit, Double Ore, Barricade Breaker og Gem Polish, og Forge 7 til 10 er strakt ind i World 2.
- **Gemmets version 15,** "While you were away" med Mining og rolls, og wikien med artiklerne Mining og The Forge and Gems.
- **Version 70** er lagt online.
- **Tjek-sim på 12 seeds:** The Warden efter 17 t 05, 33 % af shoppen købt, abilities på Lv 7 til 8, Elites efter 32 min, Golden Mobs efter 1 t 59 og 1,3 mio. Gold på 24 timer.
- **Core Loop 2.0, anden runde (stadig bag den slukkede kontakt):** Hero 2 kommer fra Copper Crusher, så Mining starter med én helt. Total Ascensions giver hele kontoen +5 % styrke og +5 % Mining-skade pr. ascension. World 1 er strakt fra ca. 3,5 til ca. 18 timers aktivt spil med en jævn stige af mobs, et første loft på Lv 20 og sjældnere ascensions. Gold er skåret fra 65 mio. på 12 timer til ca. 1,5 mio. på 24. Mossy Burrow er gratis med 20 minutters pause, og de første bosser giver flere Scrolls. Målt på 12 seeds à 24 timer med fem strategier for Hero 2 og ved besøg hver halve time.

### 30. nov. 2026
- **Core Loop 2.0 i kernen, bag en slukket kontakt:** ny unlock-stige uden The Spire (Shop efter de første kills, Abilities, Hero 2 og Mining fra Mossy Burrow, Ascension fra Meadow Brute), kister som en chance pr. møde, Roll Ranges med Auto-Keep Best på Relics og Keystones, og Mining som kontoens mini-incremental: årer, Ore, opgraderinger for Ore og Gold, The Forge (Forge Level pr. gear-slot, Gem Sockets og loftet for merge), Gems og tre dybder med hver sin Mine Boss bag en barrikade (`loop2.ts`, `forge.ts`, `mining.ts`). Simulatoren har fået `--loop2` og en bot, der bruger minen. Spillet er uændret, til tallene er godkendt.

### 28. nov. 2026
- **Version 69:** alle fem kister er tegnet om lige forfra, både lukket og åben, og låget skifter til det åbne, når kisten åbnes. Banen frøs før efter 0,9 s ved en sejr i The Spire, i Dungeons og i åbningen, midt i mønter, XP og LEVEL UP. Nu spiller animationerne færdig, før banen falder til ro (`laneBusy` i `lane.ts`). Bygget af Gemini efter Jacobs test på telefonen.
- **Batch 4 og playtest-polering bygget ind (version 68):** Gemini har færdiggjort de sidste 31 ikoner (alle 5 kister, 4 valutaer, 6 Shards, 6 Relics, 3 Keystones, 5 Abilities og 4 Gear-slots) samt to dedikerede ridende sprites (`hero-aric-stag` og `hero-bryn-stag`), vendt `mob-slime` mod venstre og forstørret kompakt boss-ikon i `BossBlock`. Hele World 1 kører nu 100 % på High-Craft Pixel Art (68 assets indlejret i `dist/index.html`, 1.018 KB / 542 KB gzip).
- **Ny grafik i spillet (version 67):** Gemini har bygget Batch 1 til 3 ind: syv baggrunde, Aric og Bryn, Stag, alle syv bosser og 15 mobs (med seks nye til Dungeons' rum) og to ikoner. Billederne ligger inde i `dist/index.html`. Batch 4 (31 ikoner) mangler.
- **Ny retning for grafikken:** figurer, baggrunde og ikoner bliver billed-assets i højere opløsning efter `docs/ASSET_MANIFEST.md`, lagt i `public/assets/`. Gemini producerer dem og bygger dem ind. Spillet tegner stadig alt i koden, til det er sket.
- **Version 65:** "+40% XP" står nu ved mobben på heltens kort, og Flurrys tekst er skrevet om, så det er til at se, hvad den gør.
- **Heltens kort på Battle (version 64):** tællerne under XP-bjælken (Kills, XP/min, Gold/min og Last drop) er afløst af heltens abilities som en tydelig bjælke. Et tryk på en ability folder dens info ud. Bjælken er skjult, til Abilities er låst op.
- **Dungeons-skærmen strammet op (version 63):** Enter og Auto-Repeat står lige under fjenderne, scenen har et mørkt, køligt skær, bosserne hedder Bone Brute, Bramble Lord og Vault Wyrm, bokse er blevet til skillelinjer, samlingen viser sit mål ("3/3: +10% Meadow Keys") og Relics deres level ("2/5"), og Heroes viser heltens Keystone.
- **Fjernet (version 62):** rækken "Dungeon abilities" på The Spire og på Dungeons. Abilities vælges kun på deres egen skærm.
- **Rettet (version 61):** et skift af ability på "Zones and bosses" gælder nu også i The Spire og i Dungeons. Dungeon-opsættet følger opsættet til zonerne, til man ændrer det på sin egen fane, og "Follow zones again" lader det følge igen.
- **Sprint 1 er bygget ind i spillet (version 60):** Endless Dungeon hedder The Spire, og et Floor er én kamp mod en Guardian, med dens liv som bjælke og "Best · 34% left". Åbningen er Floor 1's Guardian og slutter med målet om at åbne Shop.
- **Dungeons (Permanent):** Sunken Crypt, Hollow Grove og Wyrm's Vault, fem rum og en boss på ét liv. Et run koster en Key, som kun bruges ved sejr, og Keys dropper sjældent i zonerne. Skærmen viser loot-tabellen og Collection Log, og et run, man selv starter, fylder skærmen.
- **Auto-Repeat** er en stående ordre: helten går ind, hver gang der er en Key, også offline, og runnet kører på dens kort på Battle.
- **Seks Relics og tre Keystones:** Relics er fælles og stiger til Lv 5, og hver helt har ét Keystone-slot. Momentum Strike, Overkill Echo og Iron Thorns ændrer en regel i kampen.
- **Gemmets version 14,** "While you were away" med Dungeons, og wikien med The Spire og en ny artikel om Dungeons.
- **Zone Dungeons, Keys og Relics, kun i simulatoren:** Sunken Crypt, Hollow Grove og Wyrm's Vault med tre Tiers hver, Keys fra zonerne, Auto-Repeat som en stående ordre og seks Relics ligger i kernen bag en slukket kontakt (`--dungeons`). Spillet er uændret. De ni Tiers er lagt efter en måling, så intet Tier kan klares, når det åbner (0 af 108 åbninger på 12 seeds).
- **Zone Dungeons uden Tiers, og Keystones:** tre hårde Dungeons med to Relics og en Keystone hver fra dag 1, stærkere basis-loot (gear T2, T3 og T4 og 4, 8 og 14 Scrolls), sjældne Keys (2 i timen i starten, 10 sent) og én gratis Key fra Meadow Brute. Momentum Strike, Overkill Echo og Iron Thorns ligger i kampen. Stadig kun i simulatoren.
- **Endless Dungeon skal hedde The Spire** (Jacobs valg). Navnet skiftes, når skærmene bygges om.

### 27. nov. 2026
- **Enkelt-bosser i Endless Dungeon, kun i simulatoren:** et Floor som én boss-kamp ligger i kernen bag en slukket kontakt (`--bosses`). Spillet er uændret. Bosserne er kalibreret mod de 20 Floors (liv ×6 til ×11, skade ×0,5 til ×1, kampe på ca. 18 sekunder), og åbningen er én boss, som helten på Lv 1 falder til efter 13 sekunder.

### 26. nov. 2026
- **Endless Dungeon er 20 Floors:** et Floor er en mini-dungeon på 10 kampe på ét liv (9 rum og en Guardian; Floor 1 og 2 har 5), med en kort, fast tur mellem rummene. Et forsøg er ét Floor og slutter med en sejr, når Guardianen falder.
- **Stigen:** Shop på Floor 1, Abilities 2, Bounties 4, Ascension 6, Mastery 8, Hero 2 12, Mining 14 og World 1 mastered 20. Floors imellem giver Scrolls, Shards og garanterede kister (2 Rare, 3 Epic og 1 Legendary), som må ligge over lagerets loft.
- **Next Floor** på Dungeon-skærmen viser fjenden i rummene og Guardianen med deres egenskaber, antal rum, præcis hvad Floor'et giver eller åbner, og det bedste rum, man har nået ("Best 6/10"). Stigen røber kun, at et Floor holder noget.
- **Forsøget** har en rude pr. rum under banen. Sejrskortet ("FLOOR N CLEARED!") viser Gold, belønningen og det, der blev åbnet, og "Try Floor N+1" går direkte videre, når sejren ikke åbnede et nyt system.
- **Åbningen** er Floor 1: helten klarer fire rum og falder til Guardianen efter ca. 25 sekunder.
- **Dungeon-opsæt:** hver helt har to opsæt af abilities, ét til zoner og bosser og ét til dungeonen. Abilities-skærmen har en vælger for dem.
- **Temaer:** hvert Floor låner én af zonens mobs, i rækkefølgen "ingen egenskab, så én, så den sværeste". Floor 20 er en lille udgave af The Warden: Armor og Regenerating i rummene, og en Guardian med Enrage.
- **READY** kræver nu, at helten står til at have 20 % liv tilbage, og skønnet bag er rettet, så det ikke tror, at et crit fælder fjenden hver gang.
- **Gemmets version 13:** rekorden regnes om (det gamle floor 20 er Floor 6, og 100 er 20), og et gammelt gem får kisterne og Shards for sine Floors.
- **Wiki:** Endless Dungeon og Abilities er skrevet om. **Simulatoren** bruger de 20 Floors, og `--blocks` giver den gamle model.
- **Rettet efter Jacobs første gennemspil:** banen bag sejrskortet viser ikke længere en mob, og "GUARDIAN DOWN" skæres ikke over.

### 25. nov. 2026
- **The Chest & Shards, Fase 1:** kister åbnes ikke længere af sig selv i banen. En kiste kommer på en timer (den første efter 2,5 minut, derefter hvert kvarter), helten samler den op med ét slag, og den lægges på et lager med 10 pladser.
- **Rarity rulles, når kisten findes:** Normal ×1, Rare ×1,75, Epic ×3, Legendary ×6 og Mythic ×12. En kiste har 5 % chance for at rykke ét trin op, lige før den åbner.
- **Skærmen Chests** under Permanent åbner ved den første kiste: Chest Level øverst, kisten på sin scene i pixel art, lageret som fem rarity-faner, kistens slots, Open og Open All, og Shard-gitteret med et ark pr. Shard. Åbningen er tungere, jo sjældnere kisten er.
- **Seks Shards** sættes i kistens slots og bruges op, én pr. slot pr. kiste: Chest XP, Gold, Scroll, Gear, Hero XP og Echo. Hver rarity husker sine egne. De falder fra kills, Elites, Golden Mobs, vogtere og bosser.
- **Chest Level** (fra Chest XP) giver flere slots (2, 3 på level 5 og 4 på level 12), 2 pladser mere på lageret pr. level og bedre chance for de sjældne kister. Et fuldt lager giver kun et dryp af Chest XP.
- **Scrolls kommer nu fra Scroll Shards** i kister. Kister og Elites giver dem ikke længere direkte.
- **Scout i shoppen** gør tiden mellem to kister kortere (15 minutter ned til 7,5).
- **"While you were away"** viser kisterne med deres rarity og de Shards, der blev fundet. Menuen viser, hvor mange kister der ligger på lageret.
- **Gemmets version 12:** et gammelt gem starter med et tomt lager og en kiste lige om hjørnet, og det får Shards for sine vogtere og bosser.
- **Wiki:** artiklen hedder nu "Chests and Shards" og står under Systems.
- **Simulatoren** bruger spillets egne kister, og botten åbner dem ved hvert besøg.
- **Abilities og Scrolls:** fem kamp-abilities (Power Strike, Flurry, Second Wind, Shield Bash og Bloodlust), som virker af sig selv i kampen, mens de sidder i et af heltens slots. Level og Scrolls er fælles og permanente, og slots er heltens egne (1 fra start, 2 ved Ascension 3 og 3 ved Ascension 7).
- **Skærmen Abilities** under Permanent åbner på floor 5: heltens slots øverst og listen med Equip og køb af level. Scrolls står i HUD'en, og heltens kort på Battle viser dens abilities som små mærker.
- **Scrolls** kommer fra kister og Elites (50 % for én), vogtere (i stedet for Marks) og bosserne første gang. Bosserne giver også hver sin ability.
- **Shoppen har få, store trin:** fem pr. upgrade (Bounty ti). Det første koster som før, og fra det tredje er hvert trin et mål at spare op til.
- **Elites og Golden Mobs kommer senere:** Elites koster 400 Gold og viser sig, når Abilities er åbne. Golden Mobs koster 2.500 Gold, viser sig, når Elites er købt, og giver 15 gange så meget Gold.
- **Bounties åbner på floor 10** med en ny kæde på tolv trin, der fører forbi Abilities, Elites og dungeonen.
- **Bosserne er hævet,** så World 1 er lige så lang med abilities som før.
- **"While you were away"** viser Scrolls, kister, Elites og Golden Mobs hver for sig, med antal og udbytte.
- **Gemmets version 11:** shoppens trin regnes om, og et gammelt gem får de Scrolls og abilities, dets vogtere og bosser ville have givet.
- **Elites og Golden Mobs i spillet:** to engangskøb øverst i shoppen (Unlocks). Elites koster 60 Gold og Golden Mobs 150. Derefter er 6 % af møderne en Elite og 4 % en Golden Mob.
- **En Elite** er heltens mob med mere liv og hårdere slag. Den giver altid mobbens drop, tre gange så meget XP og Gold og tæller som tre kills. **En Golden Mob** giver otte gange så meget Gold.
- **I banen:** samme figur i en anden palet med et skær om sig. Eliten er violet med mærket ELITE, og Golden Mob er forgyldt og glimter. Heltens kort siger "Elite Wolf" eller "Golden Wolf".
- **Tempoet i shoppen:** Stride er fem trin à −0,4 s, og ventetiden efter død er 6 s fra start (før 10) med Recovery som fire trin.
- **Mastery åbner på floor 30** (før floor 10), og kædens trin "Earn a Wood trophy" er nu "Defeat an Elite".
- **Gemmets version 10:** et gem, der har åbnet Mastery, beholder den, og Stride og Recovery regnes om til de nye trin.
- **Wiki:** ny artikel "Elites and Golden Mobs".
- **Simulatoren** køber de to engangskøb gennem shoppen (`--elite=0` slår dem fra, og `--oldtempo` giver det gamle tempo).

### 24. nov. 2026
- **Elites og Golden Mobs i kernen, slået fra i spillet:** en sjælden udgave af heltens mob med mere liv og større belønning. Målt i simulatoren (`--elite`, `--golden`, `--drop`). Bygget ind i spillet dagen efter.
- **Rettet:** beskeden om, at en mob åbner, kommer nu også, når flere kills på én gang springer forbi kravet.
- **Mobs åbnes af kills:** zonens første mob åbner med zonen, og derfra åbner kills den næste (25 Slimes åbner Wolf, 40 Wolves åbner Boar og så videre). Det, der er åbnet, kan vælges frit.
- **En lukket mob** står i Zones og mob-arket som en silhuet med sit drop og kravet som bjælke, og en besked kommer, når den åbner.
- **Gemmets version 9:** i et gammelt gem er alt i de åbne zoner åbent.
- **Simulatoren** følger kravene (`--nogate` og `--gate=2`).
- **Wiki:** Zones and bosses viser, hvad der åbner hver mob.
- **Heroes viser én helt ad gangen:** med flere helte vælges helten i en vælger over boksen, som i Zones og Ascension. En prik i vælgeren viser en helt, der har points eller en stjerne at sætte.
- **Sværhedsgraden er helt væk:** de farvede kanter på zone-kortenes små mob-felter er fjernet, og wikiens artikel Difficulty med dem.
- **Mindre tekst på Heroes:** forklaringen nederst på skærmen er væk.

### 23. nov. 2026
- **Hjælpeteksten er væk:** mob-rækkerne viser kun navn, egenskaber og loot (ikke Easy til Deadly, XP-effekt og "your hit"), Zones har ingen forklaringer, og bossen gætter ikke på udfaldet.
- **Endless Dungeon uden tekst:** skærmen har rekord, næste unlock, knap og stige, og knappen hedder "Enter Dungeon at floor 61".
- **Et forsøg i dungeonen låser alt andet:** HUD, menu og bundbar er væk, til forsøget er slut. Skærmen viser banen, Health og de ti floors til vogteren, og til sidst en oversigt med Continue.
- **Stjernerne står ved skillens navn** i stedet for forrest i rækken af prikker, så prikkerne står ens i alle skills.
- **Level Cap og stjerner** afløser den gamle ascension-kurve: helten har ét level med et synligt loft ("Lv 12/16"), ascender ved loftet og får én permanent stjerne at sætte i en skill.
- **En ascension giver** styrke ×1,15, XP +60 %, et højere loft (16, 20, 25 …) og en stjerne. Højst tre stjerner pr. skill, og Fortune-stjernen giver +10 % gear drops.
- **Skills åbner** ved ascension 1 (Precision), 2 (Ferocity) og 4 (Fortune). Head start er væk.
- **Ny stjerne-vælger** på Ascension og Heroes.
- **Gemmets version 8:** gamle ascension levels regnes om, og stjernerne er frie.
- **Ingen heling mellem floors i dungeonen:** de ti floors mellem to vogtere klares på ét liv, og en vogter, der falder, heler helten helt. Kurven er justeret en smule, så floor 100 stadig falder kort efter The Warden.
- **Endless Dungeon** bygget: et forsøg, hvor én helt klatrer floor for floor, til den dør. Rekorden er fælles for kontoen.
- **Åbningen:** et nyt spil starter i dungeonen uden menuer. Helten vinder floor 1, dør på floor 2 og lander på Slime.
- **Unlocks på floors:** Shop 2, Bounties 5, Mastery 10, Ascension 20 og Hero 2 60. Floors 70 (Mining) og 100 står som mærker, men åbner intet endnu.
- **Ny skærm:** Endless Dungeon med rekord, næste unlock, stigen med floors og mærket READY i menuen.
- **Vogter på hvert 10. floor:** et checkpoint, som giver Marks første gang.
- **Et floor giver kun Gold og XP første gang** (Jacob sagde ok).
- **Hero 2 flyttet** fra 50 hentede bounties til floor 60. Kortet øverst på Bounties er fjernet.
- **Gemmets version 7:** gamle gem får den rekord, der svarer til det, de har åbnet.
- **Simulatoren** spiller åbningen og tager forsøg i dungeonen.
- **Wiki:** ny artikel om Endless Dungeon.

### 21. nov. 2026
- **Wiki** bygget (Miscellaneous): 20 artikler med søgning, hvor tallene læses fra kernen.
- **Block hedder Armor,** og slottet Armor hedder Chest.
- **Heltens Armor følger ascension.**
- **Gear-skærmen:** den nuværende bonus står stort i mint. T5 har fået sin egen farve (violet).
- **Heroes:** felterne med fælles gear har de samme fire linjer.
- **Zones er en liste** med ét kort pr. zone i stedet for overworld-kortet.
- **Mob-arket** på Battle og **unlock-kortet** over bundbaren.
- **Ascension-skærmen** forenklet.

### 20. nov. 2026
- **Hero 2** bygget (Bryn), med egen dragt i banen.
- **Ascension er heltens egen** og et level, der optjenes løbende af al XP.
- **Tredje balance-runde:** zoner og bosser sat efter ascension.
- **Et mount har én rytter** og kan flyttes mellem heltene.
- **Level-mærker fjernet** fra zoner og mobs.
- **Stats-skærm** med Game time.

### 19. nov. 2026
- **Skill points** (ét pr. level) med Repeat last build og Reset points. De afløser Essence og traits.
- **Bounties:** Hero 2 blev belønningen for 50 hentede bounties.

### 18. nov. 2026
- **Bounties bygget om:** perks købes frit for Marks, og Rank er fjernet.

### 17. nov. 2026
- **Bounties** bygget: tavlen, kæden i starten, Marks og perks.

### 16. nov. 2026
- **Mounts** bygget (Stag) med Gallop, Charge og Bond.
- **Kister** bygget, og sektionen Treasure i shoppen.
- **Anden balance-runde:** en svagere start, hårdere bosser og mindre heling.

### 12. nov. 2026
- **Fjendernes egenskaber:** Armor, Swift, Regenerating og Enrage.
- **Shield** som fjerde gear-slot, **crit** og **Pierce**.
- **Overworld-kort** som indgang til Zones (afløst 21. nov.).
- **Research** af systemer og stats i fire spil (`docs/05`).

### 11. nov. 2026
- **Gem og offline-tid** (op til 4 timer) og oversigten "While you were away".
- **Gold-shop** med seks upgrades.
- **Mastery** med trophy board.
- **Hero ascension** med egen skærm, og gear som faste tal, der ganges op af level.
- **XP efter level-forskel** og en ny Heroes-skærm.
- **Første balance-runde.**

### 10. nov. 2026
- **Banen som pixel art** med effekter ved slag, drab og belønninger.
- **UI-stilen "Let + mørk"** og bundbaren med Battle og Menu.

### 9. nov. 2026
- **Første commit:** Vite, TypeScript og Svelte 5.
- **Kernen:** World 1, kamp, gear-spor, bosser og simulator.
- **Spilbart loop:** Battle, Hero, Zones og Gear.

## På vej

- **Core Loop 2.0 skal spilles:** Jacob laver et reset på telefonen og spiller version 70 fra start. Åbent er, om 17 timer til The Warden er rigtigt, og om rolls og Scrolls kommer for hurtigt.
- **Batch 5B (Gemini):** egne billeder til Mossy Burrow og Mossback.
- **Balance-runde efter Sprint 1:** bosserne falder ca. en halv time tidligere med Relics, Keys ligger over målet sent (12 til 15 i timen), fordi Overkill Echo fordobler farmingen, og Scrolls stiger med halvdelen efter The Warden. Jacob spiller det først.
- **Sprint 2 og frem** (Jacobs plan, `docs/gemini-brainstorm.md`, afsnit 9): Zone Booster Packs, Companions, og Mining med Gear Slot Tiers.
- **The Chest & Shards, Fase 2:** Shard Ranks (ofre Shards for at opgradere en Shard), nye Shards (Amplifier, Luck) og perken Keep Best Chests. Ikke designet færdigt.

- **Efter Trin 2:** Jacob spiller starten. Åbent er de første Scrolls (de kommer først med vogteren på floor 10), Bloodlust (botten vælger den aldrig) og dungeonens kurve (floor 100 falder tidligere med abilities).
- **Ascension:** måske sjældnere og større (målt 24. nov. 2026, ikke besluttet, parkeret).
- **Bounties:** belønningerne skal gentænkes, nu hvor Hero 2 er flyttet.
- **Mining:** en helt dedikeres, veins i tiers, og sin egen skade. Åbner på Floor 14.
- **Fishing:** en helt dedikeres. Hører til World 2.
- **De ledige floors:** 40, 50, 80 og 90.
- **Account prestige.**
