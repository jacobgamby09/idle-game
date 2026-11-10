# Idle-spil: kontekst til nye sessioner

Jeg (Jacob) designer mit eget idle/incremental-spil og fortsætter arbejdet fra tidligere chats. Læs denne fil, `README.md` og `docs/04-design-v2-screens.md`, og kig på `src/` (spillet) og `wireframe/index.html` (den gamle wireframe, som stil og skærmstruktur kommer fra). Bekræft kort din forståelse, før du bygger noget.

Projektet ligger i `C:\dev\idle-game` og er et git-repo, der pushes til https://github.com/jacobgamby09/idle-game (branch `main`). Den gamle kopi i OneDrive bruges ikke længere.

## Arbejdsform
- **Sprog:** Vi taler dansk. Al tekst i spillet er engelsk, og spiltermer omtales på engelsk (Battle, Gear, Merge, Warden osv.).
- **Snak før byg:** Når jeg siger "lad os snakke om det", skal der ikke bygges endnu. Ellers virker små, klikbare prototyper og wireframes bedst for mig, fordi jeg skal kunne mærke en idé.
- **Udtryk:** Minimalistisk som Antimatter Dimensions, Trimps og Kittens Game, men med moderne mekanikker. Formerne er pladsholdere, og der kommer rigtige assets senere.
- **Inspiration:** Idle Obelisk Miner (IOM), Unnamed Space Idle, The Tower, CIFI og Leaf Blower Revolution. Vi laver noget originalt, aldrig kopier. Research ligger i `docs/01-research.md`.
- **Teknik** *(besluttet 9. nov. 2026)*: Vite + TypeScript + Svelte 5. Spillet bygges til browseren først.
  - Spillogikken ligger i `src/core/` som ren TypeScript uden DOM. `npm run check` fejler, hvis kernen rører DOM'en.
  - UI'et ligger i `src/` som Svelte-komponenter. Banen bliver canvas.
  - Store tal håndteres med break_eternity.js (`Decimal`), og `fmt()` i kernen formaterer dem til visning.
  - Tempoet tunes med simulatoren `tools/sim.ts`, der kører kernen i Node.
  - `npm run build` giver én selvstændig `dist/index.html`, som kan lægges op som artifact.

## Mappen
- `src/core/` er spillets kerne med tests i `*.test.ts`:
  - `data.ts`: indhold og tal (World 1 med zoner, mobs, bosser og warden, kurver for fjender, XP og gear). Navne og tal er pladsholdere.
  - `state.ts`: tilstanden (helte, gear-spor, kills, klarede bosser).
  - `combat.ts`: kampen pr. helt, hændelser til UI'et og `estimate()` til sværhedsgrad.
  - `hero.ts`: afledte tal, XP og levels samt stat-fordeling. `gear.ts`: drops og merge. `zones.ts`: åbne zoner, bosskrav og bossforsøg.
  - `rng.ts`: tilfældighed med seed, så simuleringer kan gentages.
- `src/App.svelte` og `src/ui/` er UI'et:
  - `game.svelte.ts`: spillets tilstand som `$state`, game loop (requestAnimationFrame med en reserve-timer) og hændelser fra kernen. HUD'ens "Speed ×1/×4/×16" er kun til test.
  - `battle/`: Battle-skærmen med næste boss øverst og ét kort pr. helt. `lane.ts` tegner banen som pixel art (scenen i halv opløsning, skaleret op uden udjævning, og teksten skarpt ovenpå) og står for alle effekter: optakt og slag, blink og tilbageslag ved træffere, gnister ved drab, mønter, XP og drops, der flyver hjem. `signals.svelte.ts` fortæller resten af UI'et, når en belønning lander (Gold hopper, XP-bjælken og Last drop blinker). `stats.svelte.ts` regner XP og guld pr. minut.
  - `art/`: grafikken, tegnet fra bunden i koden. `sprites.ts` har helten, alle mobs (16 × 16), bosser og The Warden (24 × 24, spejlede halvdele) og drop-ikoner som tekstgitre med paletter. `biomes.ts` bygger baggrunden pr. zone af lag med parallax (Meadow, Forest, Caves). `SpriteIcon.svelte` viser en figur i UI'et, fx i Zones.
  - `HeroScreen`, `ZonesScreen` (mobs med sværhedsgrad og drops, bosser) og `GearScreen` (spor pr. slot med merge). `BossBlock` viser en boss med kill-krav og Challenge-knap.
  - Menuen viser mærker for beslutninger, der venter (points, merges, boss klar), og menuknappen får en prik.
- `tools/sim.ts` er simulatoren. `tools/balance-sim-zones.js` hører til prototype 02.
- `docs/` indeholder research og designdokumenter. `04-design-v2-screens.md` er den gældende retning.
- `wireframe/` er den gamle wireframe. Den viser stadig gear pr. helt og floors, men stilen og skærmstrukturen er udgangspunktet for UI'et.
- `prototypes/01-slot-machine/` er lagt på hylden.
- `prototypes/02-zones/` har et kampsystem og systemer, der stadig kan genbruges.

Kommandoer: `npm run dev` (udvikling på localhost:5173), `npm test`, `npm run check`, `npm run build` og `npm run sim -- 8 --every=120` (8 timer, hvor en bot fordeler points, merger, tager bosser og vælger mobs hvert 120. sekund; `--every=1800` svarer til en spiller, der kigger forbi hver halve time).

Online-versioner (private links på min claude.ai-konto):
- Spillet (bygget fra `dist/index.html` med `npm run build`): https://claude.ai/artifact/DrjXv8fEELdfKxJWpJueHk
- Pixel art-bud (`art/pixel-art-bud.html`): https://claude.ai/artifact/RiPkJFeZFUjndpwMh5DGo8
  - Grafikken skal være rigtig pixel art, tegnet fra bunden i koden (16 × 16 sprites, baggrunde i lag med parallax). De nuværende former i spillet er pladsholdere.
  - Jacob fandt Storybook (bud 2) for generisk og Dusk (bud 3) for voldsom i længden, men kan lide Dusks farvekontraster. **Bud 4 "Blend" i trinnet "Baseline" er valgt som stilens baseline (10. nov. 2026).** Der skal være plads til at gå til yderlighederne i senere biomes (lysere mod Storybook, tungere mod Dusk).
  - Blendens regler: én skyggefarve pr. biome til alle konturer (aldrig sort), himmel i farvebånd fra kølig til varm, baggrund som silhuetter, der falmer ind i himlen, detaljer kun på jord og figurer, helten i kølig mint og fjender i varme farver.
- UI-bud (`art/ui-bud.html`): https://claude.ai/artifact/9wk6c9XxkMSAQBW1wdSccR
  - Battle, Menu og Gear som klikbar telefon i tre trin af pixel-stilen: Let (kun farverne skifter), Mellem (alt på banens 2 px-gitter, ikoner tegnet som sprites, pixel-skrift til tal, navne og mærker) og Fuld (pixel-skrift overalt, paneler med lys og skygge, himlens farvebånd som baggrund). Hvert trin findes på lys og mørk bund.
  - **Jacob valgte "Let + mørk" (10. nov. 2026)**, ikke Claudes bud (Mellem). Se "UI-stil" under den gældende retning.
  - Mellem og Fuld bruger pixel-skrifterne Jersey 15 og Jersey 20. Hvis de bliver aktuelle senere: tallene har ikke samme bredde (1 er smallere), så tal, der tæller, vil hoppe.
- Wireframe: https://claude.ai/artifact/SZ6VicudLtdo9R7ooW4ccH
- Prototype 02 (zoner): https://claude.ai/artifact/EULUkAEy2LETq5SuC6raxy
- Prototype 01 (slot): https://claude.ai/artifact/JtpPZLeCmm6C2kjEW7ehrN

## Den gældende retning (besluttet)

**UI-stil** *(besluttet 10. nov. 2026)*
- "Let + mørk": UI'et beholder wireframens former (runde hjørner, tynde streger, streg-ikoner, Hanken Grotesk og Martian Mono), men bruger banens farver på en mørk bund. Kun banen og figurerne er pixel art.
- Farverne ligger som variabler i `src/ui/theme.css`. Der er ét udseende, så telefonens lyse eller mørke tema ændrer ikke noget.
- Farver har betydning: mint (`--hero`) er helten, XP og alt, der er klaret. Varm rød (`--enemy`) er fjender, bosser og fare. Guld er Gold. Blålilla (`--accent`) er handling: primære knapper, links og mærker for noget, der venter. Tiers har deres egne farver (`--t1` til `--t4`), de samme som drop-ikonerne i banen.

**Navigation** *(bundbaren revideret 10. nov. 2026)*
- Battle er hjemmeskærmen.
- Top-HUD'en bliver stående på alle skærme og viser Gold og senere flere valutaer.
- Bundbaren har to faste knapper med ikon og tekst: **Battle** fører altid hjem, og **Menu** åbner menuen. Et tryk mere på Menu lukker den og går tilbage til den skærm, man kom fra. Knappen for den skærm, man står på, er fremhævet. Der er intet kryds.
- Menuen er et gitter grupperet i **Permanent / This Prestige / Miscellaneous**. Låste felter viser deres krav, fx "Forest boss" eller "Warden 1".

**Battle**
- Ét kort pr. helt, og man scroller igennem dem.
- Kortet har heltens navn og Lv, zone og mob (fx "Forest · Bear T2") og selve banen.
- Kortet viser XP-bjælken og tællere som Kills (på den valgte mob) og drops. Drops popper op på kortet, og "LEVEL UP" sker live i kampen.
- Ubrugte stat points vises som et "N POINTS"-mærke på kortet, og mærket fører til Hero-skærmen.
- Der er ingen zonevælger på kampskærmen.

**Kamp** *(revideret 8. nov. 2026)*
- Helten går mod højre og møder fjender. Begge har en angrebsbjælke, der fyldes, og slår, når den er fuld.
- Helten kæmper mod den samme mob igen og igen, indtil man sender helten et andet sted hen.
- Ved død er der en kort respawn-pause, og så fortsætter helten mod samme mob. Straffen for at stå på en for stærk mob er, at man farmer langsomt.
- Kills tælles pr. mob.

**Belønninger** *(besluttet 9. nov. 2026)*
- XP, guld og loot tæller med det samme. Der er ingen Collect og ingen taske med loft.
- Helten stiger i level, så snart der er XP nok, og får stat points med det samme.
- Grundene til at kigge forbi skal være beslutninger, der venter (stat points, merges, bosser, der er klar, og helte, der er vokset fra deres mob), og senere fx et loft på offline-tid og lag med timere. De må ikke straffe den, der er væk.

**Hero (This Prestige)**
- Vælger mellem heltene.
- Level, XP-bjælke, zone og afledte tal (Damage, Health, Attack speed, Loot chance).
- Gear-tier pr. slot (fælles for alle helte, kun til visning).
- Stat-fordeling på Strength, Vitality, Agility og Luck med +1 og +5.

**Gear (Permanent, overlever prestige)** *(besluttet 8. nov. 2026)*
- Gear er et spor pr. slot, ikke enkelte items. Slots: Weapon, Armor og Amulet. Flere slots låses op senere.
- Én item-type pr. slot. Tiers kan få egne navne senere.
- **Alle helte deler gear.** Hver slot bruger altid den højeste tier, man nogensinde har fundet eller merget. Den er permanent låst op, så man kan aldrig miste kraft ved at merge.
- Der er ingen Equip eller Unequip. Items i stashen er kun brændstof til merge.
- 3 ens bliver til 1 af næste tier ved merge, og bonussen fordobles: T1 +5 %, T2 +10 %, T3 +20 %, T4 +40 %.
- Der er ingen RNG-stats. Fremskridt er et spørgsmål om farming.
- Hver mob har sin egen drop table med bestemte slots og tiers, så man vælger mob efter det gear-spor, man mangler.
- Gear-skærmen viser én liste pr. slot med nuværende tier og bonus øverst og derunder antal pr. tier (fx "T1 ×5", "T2 ×3") med en Merge-knap på linjen, når der er nok.
- Alt er manuelt. Der er ingen auto-merge, fordi man merger sjældent.

**Zones og bosser (This Prestige)** *(besluttet 8. nov. 2026)*
- Strukturen er World → Zones → Mobs + én boss pr. zone.
- En zone har 3-4 mobs i stigende tiers. Alle mobs i en åben zone kan vælges frit. Det er sværhedsgraden, der bestemmer, hvor man kan farme.
- Hver mob har sin egen drop table.
- Hver zone har én boss med et indgangskrav, fx "Kill 100 Wolves and 50 Bears". Bossen klares én gang og kan ikke farmes. Den låser næste zone op.
- Et bossforsøg skal klares i ét hug. Dør helten, stopper forsøget, og skaden gemmes ikke.
- Én helt kæmper mod bossen (vi ser, om flere sammen giver mening senere). Når kill-kravet er opfyldt, er det gratis at prøve igen.
- En boss giver en engangsbelønning: lidt premium currency og en currency, der fodrer andre mekanikker i spillet (inspireret af IOM).
- **Warden = en større boss**, der låser en ny world op og er markant sværere. (Zone-bosser og Wardens er samme slags mekanik i to størrelser.)
- Unlocks af mekanikker (Camps, Elite, flere helte, nye gear-slots osv.) spredes ud over forskellige milestones og hænger ikke kun på Wardens.
- Zones-skærmen har én sektion pr. zone med en liste af mobs (tier, drops, kills, knap til at sende en helt dertil) og nederst bossen med kravene som fremskridtsbjælker.
- Låste zoner viser kravet.

**Flere helte**
- Vi går efter mere end én helt. Heltene er parallelle farmere: hver zone dropper bestemte slots, så helte i forskellige zoner fodrer forskellige gear-spor på samme tid.
- Det, der adskiller heltene, er level, prestige level og zone. Klasser venter vi med.
- Hver helt har egne level og stats. Gear, stash og guld er fælles.

**Prestige**
- Nulstiller level, stats og zonefremskridt.
- Gear og stash bliver.

## Prøvet og fravalgt
- **Slot-maskine som meta-progression (prototype 01):** konceptet kunne ikke mærkes.
- **Plinko** (overbrugt), **magnetpendul, lyn og kædereaktion** (for obskurt) og **roulette.**
- **RNG-stats på gear og unikke relics:** vi vil have faste tiers og farming.
- **Alt på én skærm (prototype 02):** skal deles op i skærme.
- **Hurtig stat-fordeling i et ark ved Collect:** fjernet for nu, men måske en idé til senere.
- **Gear pr. helt med Equip/Unequip og stash-filtre (wireframen):** for meget administration. Erstattet af fælles gear-spor pr. slot.
- **Auto-merge:** ikke nødvendigt, fordi man merger sjældent.
- **Zoner med 10 floors, boss på floor 10 og reset til floor 1 ved død (wireframen):** erstattet af frit valgbare mobs pr. zone og en boss med indgangskrav.
- **Én menuknap, der bliver til et kryds (som i IOM):** krydset betød både "luk menuen" og "tilbage til Battle" og sagde ikke, hvor man endte. Erstattet af to faste knapper, Battle og Menu, 10. nov. 2026.
- **Collect og en taske med loft (50):** straffede spillere, der var væk (i simulatoren gik ~1.000 items tabt ved besøg hver halve time), og knappen gav ingen spænding, når gear bare er type og tier. Fjernet 9. nov. 2026.

## Fra prototype 02, som kan genbruges
- Loot tables pr. zone, hvor normale fjender, elite og boss har hver deres tabel.
- Zone-materialer, der hver driver deres eget spor i et Workshop.
- Camps: klarede zoner, der producerer af sig selv.
- Boss-trofæer, der overlever prestige.
- Warden (vores pendant til IOM's Obelisk): en port med armor, hvor skaden gemmes mellem forsøgene, og hvert niveau låser en ny mekanik op, fx Camps, Elite og Hero 2.
- Prestige-valuta, der samles løbende fra drab.
- Tilgangen med simulering af tempo.

## Åbne spørgsmål
- Prestige: navn, valuta og meta-opgraderinger. Er prestige pr. helt (prestige level adskiller heltene) eller fælles for kontoen?
- Klasser til heltene, hvis det føles fladt, at de kun er farmere.
- Warden: endeligt navn.
- Milestones: hvilke milestones findes (fx bosser, Wardens, hero level, kills, højeste gear-tier), og hvad låser hver op?
- Currencies: navne, hvad premium currency bruges til, og hvilke mekanikker den anden currency fodrer. Skal mobs også give den løbende, når bosser kun giver den én gang?
- Hvordan Hero 2 og flere låses op. Wireframen har et låst "Recruit"-felt (Warden 3).
- Auto-advance og pins på Battle.
- Grunde til at kigge forbi: loft på offline-tid (fx 4 timer fra start, kan udvides), mærker for beslutninger, der venter, og senere lag med timere som Camps.
- Hvad guld bruges til. Der er ingen gold sink endnu.
- Tempo: hvor lang tid skal første boss, første world og første prestige tage?
- **Gear-design** (efter main loop): en komplet drop-struktur og faste gear-stats. Retningen er en hovedstat pr. slot, der vokser jævnt pr. tier (ikke fordobling i det uendelige, som nu, hvor T9 = +1.280 %), plus unikke buffs på bestemte tiers (fx T3, T5, T8), så der er grund til at farme en bestemt slot først. Merge-prisen skal vokse med tier (fx 3, 3, 4, 5, 6, 8, 10 …), så de første upgrades er hurtige, og det derefter går langsommere.
- Navne på zoner og items. Hvilke zoner dropper hvad, og skal højere tiers have ekstra effekter?
- Long-term: runs og farming må gerne blive lange, med parallelle lag at engagere sig i, mens heltene grinder. Alt skal køre offline (se `docs/02-design-v0-slot-machine.md`, afsnit 3b).

## Næste skridt
Hele loopet kan spilles: Battle, Hero (stat points), Zones (vælg mob, bossforsøg) og Gear (merge). Banen er pixel art i baseline-stilen med hele World 1 tegnet (9 mobs, 3 bosser, The Warden og 3 biomes), og trin 1 og 2 af planen for en mere tilfredsstillende kamp er bygget (slag og drab med vægt, belønninger, der flyver hjem). Der er endnu ingen gemning, så en genindlæsning starter forfra, og ingen offline-tid.

Prioriteten er, at main loop føles godt og er satisfying. Næste skridt:
1. **Jacob prøver den nye bane** og giver feedback på følelsen, grafikken og UI'et (hans UI-liste).
2. **Resten af UI'et**, før der kommer nye mekanikker. Farverne er skiftet til "Let + mørk". Tilbage står: Jacobs UI-liste skærm for skærm (Battle-kortet, Gear, Zones og Hero) og respons på handlinger (merge, stat points og Challenge får blink og hop som i banen).
3. **Trin 3 af kamp-planen** (kræver små regelændringer, så det er Jacobs valg): crits, kill streak og lyd.
4. **Gem og offline-tid**, så spillet kan spilles over flere dage.
5. **Gear-design i simulatoren:** buffs pr. tier, hovedstats og merge-priser.

Resten af UI'et (kort, menu, skærme) har wireframens former med banens farver på mørk bund. Kun banen og figurerne er pixel art.

Tempo med pladsholder-tallene (seed 1, én helt):
- **Besøg hver 2. min:** Meadow boss 12 min, Forest boss 30 min, Caves boss 1 t 30, Warden 4 t 20.
- **Besøg hver 30. min:** Meadow boss 2 t, Warden 5 t 30. Forskellen skyldes nu kun beslutninger, der venter (points, valg af mob og bossforsøg).
