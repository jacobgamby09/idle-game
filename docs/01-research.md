# Idle-spil research: fem inspirationskilder

*3. november 2026. Grundlag for design af vores eget idle/incremental-spil.*

*Opfølgning 12. november 2026: `05-research-systemer-og-stats.md` går i dybden med systemer og stats i IOM, USI, CIFI og Melvor Idle. Tre fejl herfra er rettet nedenfor (USI's offline, CIFI's skibe og chests).*

Spillene: **Idle Obelisk Miner** (IOM), **Unnamed Space Idle** (USI), **The Tower: Idle Tower Defense**, **CIFI: Cell Idle Factory Incremental** og **Leaf Blower Revolution** (LBR).

> **Om kilderne.** Fem research-agenter tog ét spil hver. Miljøets netværk blokerede Reddit, Google Play, App Store, Steam og de fleste wikier for direkte læsning, og Firecrawl ramte sin daglige grænse. Næsten alt bygger derfor på søgemaskine-uddrag af wikier, guides, butikssider og anmeldelser. Kun LBR's Steam- og Play-side og forsiden af IOM's wiki er læst direkte. Ratings og downloads er øjebliksbilleder. Hvad Reddit-brugerne mener, er stort set ikke verificeret. Usikre punkter er markeret med **(?)**.

---

## 1. Overblik

| | Udvikler | Platforme | Udgivet | Forretningsmodel | Popularitet | Nordstjerne-tal |
|---|---|---|---|---|---|---|
| **IOM** | Checkbox Entertainment, Nordirland (én udvikler) | Android, iOS, Play Games PC | feb. 2023 | F2P + IAP, **ingen ads** | Play 4,9★ (35,8K), 1M+ | Obelisk Level |
| **USI** | Sylv, udgivet af Jdog Corp | Steam (Early Access), Android, iOS, itch (browser) | Steam jul. 2023 | F2P + IAP, **ingen ads** | Steam ~92 % positive af ~3K, peak 6.385 samtidige | Højeste sector |
| **The Tower** | Tech Tree Games, Houston | iOS, Android | 2021 | F2P + IAP + rewarded ads | Play 4,0★ (151K), 5M+ | Wave / lifetime coins |
| **CIFI** | Octocube Games ApS, **Roskilde** | Android, Play Games PC | dec. 2022 | F2P + IAP + frivillige ads | Play 500K+ | Cells → Mod Points |
| **LBR** | Humble North, Tyskland (én udvikler) | Steam, Android, iOS | Steam dec. 2020 | F2P + IAP/DLC | Steam ~94 % af 26,5K, Play 4,8★, 1M+ | Blade af højeste type |

| | Kerneinput | Prestige-filosofi | Signatur |
|---|---|---|---|
| **IOM** | Hold fingeren nede, hakken skader klipper i en radius | Prestige giver PP til Artifacts. Obelisken er en permanent gate uden reset, og skaden gemmes | Armor-tærskler og 15+ delsystemer, der låses op af obelisken |
| **USI** | Skibet kæmper selv gennem sectors. Man levler cores og bygger loadout | Første prestige er en "bestillingsformular" uden multiplikator. Den egentlige bonus-reset er Reinforce | Loadout-puzzle med kontra-mekanikker og en Task List, der kræver bredde |
| **The Tower** | Tårnet skyder automatisk. Man køber Cash-upgrades i runnet | Hver run er en prestige. Workshop, Labs, Cards, UW og Modules er permanente | Realtids-labs og asynkrone turneringer i ligaer |
| **CIFI** | Kaskade af generator-tiers (MK1–8) og en skibsflåde | Loop Reset med stigende krav, så man kan "bricke" sig selv. Traversal ligger ovenover | Hvert skib åbner et nyt system. Risikabel prestige-timing og sent genreskift |
| **LBR** | Man fejer fysiske blade med musen | Fire resets: Prestige, BLC, MLC og ULC. Bosser låser dem op, og ULC har et "sacrifice"-valg | Taktilt input, absurd humor og en ny shop for hver bladtype |

---

## 2. Spil for spil

### Idle Obelisk Miner
**Loop:** Man holder fingeren på skærmen, og klipper i en radius tager skade. Ores sælges for Gold eller craftes til Bars. Bars går til Upgrades og Contracts. Der er 132 floors fordelt på 4 Worlds. Hver ore hører til bestemte floors, så valget af floor er også et valg af ressource. Golden floors giver ×5, Rainbow floors ×50.

**Lag:**
- **Run:** Level, floors, upgrades og contracts.
- **Prestige** (fra level 20): Prestige Points beregnes som `12 × 1,084^(level−10) × mult` og bruges på Artifacts i 4 tiers. Relics, Workshop, Skill Tree, Cards, Pets og Challenges bevares.
- **Obelisken** er en boss uden reset. **Skaden gemmes mellem forsøg.** Armor fratrækkes før crits, så man skal nå breakpoints. Armor vokser ×2,8 pr. level (×9,5 efter OB60), mens PP kun vokser ×1,084 pr. level. Man er derfor nødt til at stable multiplikatorer fra mange systemer.
- **Unlocks fra obelisken:** Skill Tree (OB4), Challenges (OB10), Contracts (12), Cards (15), Pets (17), Construct og Veins (19), Stargazing (23), Archaeology (30), Fishing (37), Arcanist (70) og flere.
- **Lokale prestiges i delsystemer:** Archaeology Ascension, event-prestige og tre tiers af Challenges.

**Offline:** En reduceret simulation på den floor, man forlod. Loftet er 12 timer, eller 24 med Founder-pakken.

**Monetisering:** "No Ads. None. Not even opt-in ones." Man kan købe gem packs, Perk Bundles med permanente ×2 og en Founder's Bundle til $24,99. Omsætningen er **estimeret** til $50–100K om dagen (?). Spillerne er uenige om, hvor meget det er pay-to-win.

**Roser:** Dybden, nettet af systemer der griber ind i hinanden, ingen ads og en aktiv udvikler.
**Kritiserer:** Der var ingen tutorial (rettet i v2.2.50), starten er langsom og ikke idle, og der er hårde armor-walls ved OB19, 23–24 og 62–66.

### Unnamed Space Idle
**Loop:** Skibet flyver selv gennem nummererede sectors med fjendebølger og en boss til sidst. Drab giver Salvage og Void Matter. Man levler cores i weapon-, shield- og utility-slots op mod milestones, nogle med et valg mellem to noder. Ressourcerne fordeles mellem Compute, Reactor, Synth, Research og Crew. Våbenvalget har betydning: tick-damage kan ikke skade barrierer, og Disruptors kontrer fjender, der phaser.

**Lag:**
- **Prestige:** Giver ingen multiplikator i sig selv ("there's never an inherent bonus to prestige"). Man prestiger for at tage et nyt skrog i brug (Frigate S4, Cruiser S12 … Titan S150) og for at aktivere **Bases**. Shards, Synth-upgrades, fixtures og achievements bevares.
- **Task List (S72–74):** En gate, der kræver bredde. Man skal klare alle challenges, hele warp-træet og så videre.
- **Reinforce (fra S80):** Den egentlige bonus-reset. Den nulstiller næsten alt og giver bonusser ved S80, S90 og S100. Tommelfingerreglen er at reinforce, når næste sector ville tage mere end 1–2 dage.
- **Fleet og Galaxies:** Permanente upgrades, der overlever Reinforce.
- **Reintegration:** Endgame efter Veil Shift-regionerne (S155). Hvad den nulstiller, er ikke verificeret (?).

**Offline:** Op til 24 timer, som kan hæves til 4 dage. Kamp simuleres ikke. Salvage og Void Matter regnes ud fra, hvor langt skibet er nået (gennemsnittet over de seneste ~5 minutter gælder kun capital-ressourcerne), og man kommer ikke forbi en boss offline.

**Monetisering:** Ingen ads. IAP er AI Points, timeskips og skins. Al automation kan optjenes gratis via achievements: "no pay-to-win and barely any pay-to-advance".

**Roser:** "Probably the best idler I've ever played", fair monetisering og hyppige opdateringer.
**Kritiserer:** Det sene spil (Fleet) føles afkoblet med lange ventetider, prestige mangler incitament, og det er kedeligt at sætte skibet op igen.

### The Tower: Idle Tower Defense
**Loop:** Tårnet skyder automatisk på bølger, der kommer fra alle sider. Man bruger Cash i runnet på Attack, Defense og Utility og vælger Perks undervejs. Når tårnet dør, er runnet slut. Senere i spillet varer et run 5–10+ timer.

**Lag:** Spillet har ingen prestige-knap, for hvert run er selv nulstillingen. Det permanente lag består af:
- **Workshop** (Coins): grundniveauer og Enhancements.
- **Labs** (Coins + realtid): 5 slots, og timerne kan vare uger. Game Speed niveau 7 tager ~25 dage.
- **Tiers:** 24 i alt, låses op ved wave 100/300, med Battle Conditions fra ~T14.
- **Cards** (gems), **Ultimate Weapons** (Power Stones, 9 stk.) og **Modules** (gacha + merge).
- **Relics, Bots, Guilds** og **Vault**.

**Signatur:** Asynkrone **turneringer** to gange om ugen. Man spiller i grupper på 30 med op- og nedrykning gennem 7 ligaer, og hver liga har sværere battle conditions. Der er to mål, der trækker hver sin vej: *farming* (coins pr. time) og *pushing* (højeste wave).

**Offline:** Næsten intet ud over labs. Appen skal være åben.

**Monetisering:** Rewarded ads, gem-pakker, starter pack, milestone-pass og event-pass. Mange kalder de høje ligaer pay-to-win.

**Roser:** "Simpelt men fængende", små upgrades der lægger sig oven i hinanden, dybe builds, en stor teori-kultur og hurtige patches.
**Kritiserer:** "Ikke rigtig idle", batteriforbruget, runs på 8+ timer og pay-to-win.

### CIFI: Cell Idle Factory Incremental
**Loop:** 8 tiers af generatorer, hvor hvert tier producerer tieret under sig (en klassisk kaskade). Hvert tick er 8 sekunder i starten. Tech-upgrades er Hardware (+10 %/lvl) og Software (+1 % pr. *manuelt* købt generator), så manuelle køb er også en multiplikator. En flåde på 8 skibe ligger ovenpå, og **hvert skib åbner et nyt system:**

| Skib | Åbner |
|---|---|
| Cradle | Generatorerne |
| Auxesia | Tech Upgrades |
| Zagreus | Loops / Loop Mods |
| Hephaestus | Automation Hub |
| Demeter | Shard Mining |
| Koios | Research |
| Zeus | Space Academy |
| Ouroboros | Traversal + Hunters |

**Lag:**
- **Loop Reset:** Giver Mod Points til et permanent Loop Mods-træ. Kravet stiger for hvert reset, så resetter man for tidligt, kan man **"bricke"** sig selv og sidde fast.
- **Traversal:** Ligger oven over Loop Reset og giver Orbs til Ouroboros Gems. Hvad den nulstiller, er usikkert (?).
- **"Meltdown":** Dæmper de gamle indtægtskilder, så man må lave sin build om.
- **Hunters:** Sent i spillet skifter spillet genre til auto-battle med stages og bosser.

**Offline:** Fuldt offline-udbytte. Loops kan overflowe, og så skal man hente dem straks, når man kommer tilbage. Chests kræver dog, at man er til stede: Token Chest hvert 140. sekund (højst 400 om dagen) og Diamond Chest hvert 400. sekund (højst 100 om dagen). Et dagligt loft findes, men det kommunikeres dårligt.

**Monetisering:** Frivillige ads, en No-Ads-pakke (~£5 (?)), autoclicker-bundles og mange packs. Én anmelder skriver: "balanced around the assumption that you will purchase the No-Ads package along with the auto-clickers."

**Roser:** "Ridiculous depth" og prestige-strategien. Udvikleren angiver, at spillet har vundet r/incremental_games' pris for bedste mobil-incremental tre år i træk (ikke verificeret).
**Kritiserer:** Langsomt tempo, design der kræver tændt skærm, stigende følelse af pay-to-win, og at man har brug for eksterne værktøjer.

> CIFI er lavet af et dansk studie på ~11 personer i Roskilde. Det kan være relevant at netværke med dem.

### Leaf Blower Revolution
**Loop:** Musen *er* løvblæseren. Bladene er fysiske objekter, man fejer ud af skærmen, og der er combos. Hver bladtype (Basic, Gold, Platinum …) har sin egen shop. Senere kommer der kamp til, hvor *slap damage* er hovedstatten.

**Lag** (hvert lag nulstiller laget under sig):
1. **Prestige (Leaf Portal):** Giver Prestige Coins. Prestige er nødvendig for overhovedet at få adgang til Areas.
2. **Big Leaf Crunch:** Låses op med Black Flasks. Giver BLC Coins, og det første køb er typisk "Master of Leaves" (+400 %).
3. **Mega Leaf Crunch:** Låses op ved at **besejre Evil Bob på etage 100 i Leaf Tower**. Låser Cards op.
4. **Ultra Leaf Crunch:** Kræver, at bossen Weaver of Worlds er besejret 20 gange. **Man vælger selv, hvilke mekanikker der ofres.** Pets, Unique Leaves, Tools og Milestones bevares.

Derudover er der 40+ areas og galakser, 38+ shops og 32+ pets. Andre systemer er crafting/fusion, Borbventures (ekspeditioner), Cheese Pub (minispil), dungeons (Tower, Pyramid og Crypt), cards, mines, fishing og challenges med et rent F2P-spor.

**Offline:** Et øjebliksbillede af det bedste blade-pr.-minut. Spillerne udnytter det, og mange lader spillet køre om natten.

**Monetisering:** F2P med 7 DLC'er på Steam (Premium Pack $24,99 med 2000 Gems og Time Travel). Spillet bliver sjældent kaldt pay-to-win.

**Tid:** HowLongToBeat angiver 64 timer for hovedspillet, 336 timer med sidemål og 439 timer for alt. Spillere rapporterer 600–9.500 timer.

**Roser:** "Every time I think I'm near endgame the game throws an entirely new concept." Spillerne roser også humoren, Borbs, de hyppige opdateringer og at spillet er gratis.
**Kritiserer:** For lidt offline, et rodet mobil-UI, uigennemskuelig crafting og en stor nerf i v2.24, der ramte langtidsspillere hårdt.

---

## 3. Fælles DNA: det alle fem gør

1. **Én nordstjerne.** Hvert spil har ét læsbart tal, som alle sidesystemer i sidste ende fodrer: Obelisk Level, sector, wave/tier, Mod Points eller bladtype. Spillet har mange systemer, men spilleren mister aldrig retningen.
2. **Et nyt system ved hver milepæl.** Systemer låses op gradvist via obelisken (IOM), skibene (CIFI), sectors (USI), bladtyper og bosser (LBR) og tiers og labs (Tower). Det er den egenskab, spillerne roser mest. Man føler aldrig, at man har set det hele.
3. **Lagdelte resets, hvor en samling overlever.** Pets, cards, relics, artifacts og evolutions bliver ved hver reset. Derfor føles en reset som et løft og ikke som et tab.
4. **Konkrete gates.** Bosser (Evil Bob, Obelisk), wave-krav (Tower), bredde-krav (USI Task List) og tærskler (CIFI e1000 Cells). De bedste gates er en *ting*, man slår, frem for et tal, man venter på.
5. **Et kamplag, selv i spil der ikke handler om kamp.** Alle fem har en form for auto-battle: obelisken, skibet, tårnet, Hunters og Leaf Tower. Kamp giver idle-tallene en synlig, dramatisk anvendelse.
6. **Mange valutaer, én pr. system.** Hvert nyt system får sin egen valuta. Det holder systemerne adskilte og giver mange små mål på én gang.
7. **Grunde til at vende tilbage.** Realtids-timere (Tower labs), chests og lootbugs, events hver anden uge, turneringer to gange om ugen og daglige quests.
8. **Små teams, hyppige opdateringer og et stærkt fællesskab.** To af fem er enmandsstudier, og USI er næsten et. Alle har en spillerdrevet wiki, Discord med titusinder af medlemmer og fan-lavede simulatorer og optimizere. Matematisk dybde skaber teorisnak, og teorisnakken er gratis markedsføring.
9. **Ekstrem levetid.** Spillere bruger hundredvis til tusindvis af timer over flere år. Indholdet bliver udvidet hver 1–6 måned.

---

## 4. Fem måder at lave prestige på

Det mest interessante designvalg er, at de fem spil griber resets helt forskelligt an:

| Model | Spil | Hvad det giver | Risiko |
|---|---|---|---|
| **Run som prestige** | Tower | Korte loops og "bare én run mere" | Runs vokser til 8+ timer, og batteri og tålmodighed slides |
| **Prestige som ombygning** | USI | Prestige bliver en strategisk build-beslutning og ikke en refleks | Første lag kan føles ligegyldigt, og det bliver kedeligt at sætte op igen |
| **Prestige med risiko** | CIFI | Timingen har vægt og belønner planlægning | "Bricking" føles som straf, hvis spillet ikke advarer |
| **Bosser som porte og frit offervalg** | LBR | Konkrete mål og spillerens egen medbestemmelse ved reset | Kompleksiteten løber løbsk |
| **Gate uden reset og skade der gemmes** | IOM | Intet forsøg er spildt, og al idle-tid tæller | Hårde walls, når gaten vokser hurtigere end indtjeningen |

Derudover har IOM **lokale prestiges i delsystemerne** (Archaeology Ascension og events). De giver flere rytmer at nulstille i, uden at hovedprogressionen røres.

---

## 5. Hvad spillerne roser og kritiserer på tværs

**Roser:**
- Dybde og konstant nyhed
- Udviklere, der er synlige og opdaterer ofte
- Ingen eller kun frivillige ads (IOM og USI får meget goodwill for det)
- Fair F2P, hvor alt kan optjenes (USI, LBR)
- Humor og personlighed (LBR)

**Kritiserer (de ting vi skal undgå):**
1. **"Ikke rigtig idle".** Spillet kræver, at appen eller skærmen er tændt (Tower, LBR, CIFI's chests). Konsekvensen er batteriforbrug og at spillet kører hele natten. Det er den hyppigste klage.
2. **Walls og langsomt tempo,** særligt når gaten skalerer meget hurtigere end indtjeningen.
3. **Uigennemskuelig kompleksitet.** IOM havde ingen tutorial, LBR's crafting er svær at forstå, og CIFI kræver eksterne værktøjer.
4. **Følelsen af pay-to-win,** når køb skalerer med fremskridtet (Tower-ligaer, IOM), eller når automatisering skal købes (CIFI's autoclickers).
5. **Store nerfs,** der straffer langtidsspillere (LBR v2.24).
6. **Sent spil, der føles afkoblet** fra resten (USI Fleet).

---

## 6. Designprincipper vi kan tage med (principper, ikke kopier)

1. **Vælg én tydelig nordstjerne,** og lad alle systemer pege mod den.
2. **Planlæg en unlock-kadence.** Et nyt system eller koncept med faste mellemrum, og gør *næste* unlock synligt (som IOM's Unlocks-fane).
3. **Gør det aktive input taktilt.** At holde nede med en radius (IOM) eller feje (LBR) føles godt fra første sekund. Automatisering skal være charmerende, men en anelse svagere end aktivt spil.
4. **Lad hvert reset-lag have sin egen rolle.** For eksempel: lag 1 = ombygning/strategi, lag 2 = ren bonus, lag 3 = noget spilleren selv vælger at ofre.
5. **Lad gates være konkrete ting, man slår,** og lad fremskridt mod dem blive gemt (IOM's skade, der gemmes).
6. **Design offline bevidst fra dag 1.** Reel offline-progress med et loft, der kan hæves. Tilstedeværelses-belønninger skal være valgfrie og have et dagligt loft, som spilleren kan se.
7. **Lad nogle ting blive permanente undervejs** (USI's Compute bliver permanent ved 1e22×), og vær helt tydelig om, hvad der overlever hvert reset.
8. **Byg et kamplag med kontra-mekanikker,** så builds bliver et puzzle og ikke kun et større tal (USI's barrierer og phasing).
9. **Giv to modsatrettede mål ud fra de samme systemer** (Tower: farm vs. push). Det skaber variation i builds og teorisnak.
10. **Byg personlighed ind i grinden:** humor og en maskot. Det gør gentagelsen charmerende og skaber fællesskab.
11. **Monetisering bygget på tillid:** ingen tvungne ads, automation der kan optjenes, og køb der sparer tid uden at give en uendelig fordel.
12. **Hav en onboarding-plan fra start.** Selv udvikleren bag IOM, som var imod tutorials, endte med at bygge en.

---

## 7. Beslutninger til næste skridt

Før vi designer, skal vi have taget stilling til:

- **Platform:** Browser (hurtigst at prototype, som USI startede på itch), mobil eller Steam?
- **Kerneinput:** Hvad er den ene taktile handling, spillet er bygget op om?
- **Tema og tone:** Rumfart og fabrik er brugt meget. Humor som i LBR?
- **Kamplag:** Ja eller nej, og i så fald hvilken slags (boss-gate, auto-battle, tower defense)?
- **Sessionsrytme:** Daglige check-ins eller aktive sessioner? Og hvor generøst skal offline være?
- **Prestige-arkitektur:** Hvor mange lag i første version, og hvilken rolle har hvert lag?
- **Forretningsmodel:** Ingen ads med IAP, premium eller et hybrid som Steam-DLC?
- **Scope for første version:** Et realistisk første mål er nok 1 kerneloop, 2 reset-lag og 4–6 systemer, der låses op.

---

## 8. Huller i researchen

- Reddit og Discord er ikke læst direkte, så spillerstemningen bygger primært på butiksanmeldelser og anmeldelsessider.
- Ikke verificeret: hvad CIFI's Traversal og USI's Reintegration nulstiller, IOM's tid til endgame, om LBR har ads på mobil, og CIFI's rating på Play.
- Kilderne er uenige om flere tal, fx Tower-tiers, card-priser og LBR's spillertal.
- Hvis der skal graves dybere, skal reddit.com, play.google.com, apps.apple.com, store.steampowered.com og wiki-domænerne tillades i miljøets netværksindstillinger.

---

## 9. Udvalgte kilder

**IOM:** [shminer.miraheze.org](https://shminer.miraheze.org/wiki/Obelisk_Miner_Wiki) (officiel wiki) · [idleobeliskminer.com](https://idleobeliskminer.com/) · [Gamigion-case](https://www.gamigion.com/idle-obelisk-miner-one-guy-no-ads-no-tutorial-100k-day/) · [Google Play](https://play.google.com/store/apps/details?id=com.checkbox.minershminer)

**USI:** [spaceidle.game-vault.net](https://spaceidle.game-vault.net/wiki/) (wiki) · [Steam](https://store.steampowered.com/app/2471100/Unnamed_Space_Idle/) · [itch-prototype](https://rankith.itch.io/unnamed-space-idle-prototype) · [Idle Trigger-anmeldelse](https://idletrigger.com/unnamed-space-idle-review/) · [SteamDB](https://steamdb.info/app/2471100/charts/)

**The Tower:** [Fandom-wiki](https://the-tower-idle-tower-defense.fandom.com/wiki/Currency) · [towerstats.org](https://towerstats.org/guide/labs/) · [v29 patch notes](https://www.techtreegames.com/post/v29-patch-notes-august-25-2026) · [Lost Scot-anmeldelse](https://lostscotpro.com/reviews/the-tower-idle-tower-defense-review) · [Google Play](https://play.google.com/store/apps/details?id=com.TechTreeGames.TheTower)

**CIFI:** [cifi.game-vault.net](https://cifi.game-vault.net/wiki/Loop_Resets) (wiki) · [The Idle Gamer-anmeldelse](https://theidlegamer.com/cifi-cell-idle-factory-incremental/) · [cifi-tools.com](https://cifi-tools.com/) · [Octocube Games](https://octocubegames.com/) · [Hacker News-tråd](https://news.ycombinator.com/item?id=40155856)

**LBR:** [leafblowerrevolution.wiki.gg](https://leafblowerrevolution.wiki.gg/wiki/Resets) (wiki) · [Steam](https://store.steampowered.com/app/1468260/Leaf_Blower_Revolution__Idle_Game/) · [Google Play](https://play.google.com/store/apps/details?id=com.ezplugins.leafblowerrevolution) · [GamingOnLinux](https://www.gamingonlinux.com/2023/11/please-save-me-i-have-discovered-leaf-blower-revolution) · [Udviklerblog](https://lbr.humblenorth.de/lbr/wp2/the-fishing-update-v2-27-0/)
