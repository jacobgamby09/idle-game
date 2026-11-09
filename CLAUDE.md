# Idle-spil: kontekst til nye sessioner

Jeg (Jacob) designer mit eget idle/incremental-spil og fortsætter arbejdet fra tidligere chats. Læs denne fil, `README.md` og `docs/04-design-v2-screens.md`, og kig på `src/` (spillet) og `wireframe/index.html` (den gamle wireframe, som stil og skærmstruktur kommer fra). Bekræft kort din forståelse, før du bygger noget.

Projektet ligger i `C:\dev\idle-game` og er et git-repo, der pushes til https://github.com/jacobgamby09/idle-game (branch `main`). Den gamle kopi i OneDrive bruges ikke længere.

## Arbejdsform
- **Sprog:** Vi taler dansk. Al tekst i spillet er engelsk, og spiltermer omtales på engelsk (Battle, Collect, Gear, Warden osv.).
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
- `src/core/` er spillets kerne (tilstand, tick, formatering) med tests i `*.test.ts`.
- `src/App.svelte` og `src/ui/` er skallen: HUD, skærme, menu og ikoner.
- `tools/sim.ts` er simulatoren. `tools/balance-sim-zones.js` hører til prototype 02.
- `docs/` indeholder research og designdokumenter. `04-design-v2-screens.md` er den gældende retning.
- `wireframe/` er den gamle wireframe. Den viser stadig gear pr. helt og floors, men stilen og skærmstrukturen er udgangspunktet for UI'et.
- `prototypes/01-slot-machine/` er lagt på hylden.
- `prototypes/02-zones/` har et kampsystem og systemer, der stadig kan genbruges.

Kommandoer: `npm run dev` (udvikling på localhost:5173), `npm test`, `npm run check`, `npm run sim -- 8` (8 timer) og `npm run build`.

Online-versioner (private links på min claude.ai-konto):
- Wireframe: https://claude.ai/artifact/SZ6VicudLtdo9R7ooW4ccH
- Prototype 02 (zoner): https://claude.ai/artifact/EULUkAEy2LETq5SuC6raxy
- Prototype 01 (slot): https://claude.ai/artifact/JtpPZLeCmm6C2kjEW7ehrN

## Den gældende retning (besluttet)

**Navigation (som i IOM)**
- Battle er hjemmeskærmen.
- Top-HUD'en bliver stående på alle skærme og viser Gold og senere flere valutaer.
- Bundbaren har én Menu-knap med et gitter-ikon, som bliver til X, når menuen er åben.
- Menuen er et gitter grupperet i **Permanent / This Prestige / Miscellaneous**. Låste felter viser deres krav, fx "Forest boss" eller "Warden 1".

**Battle**
- Ét kort pr. helt, og man scroller igennem dem.
- Kortet har heltens navn og Lv, zone og mob (fx "Forest · Bear T2") og selve banen.
- Tællere på kortet: Loot n/50, XP (med "LEVEL UP", når der er nok), Gold og Kills (på den valgte mob).
- Hvert kort har en Collect-knap, og der er "Collect all" øverst.
- Der er ingen zonevælger på kampskærmen.

**Kamp** *(revideret 8. nov. 2026)*
- Helten går mod højre og møder fjender. Begge har en angrebsbjælke, der fyldes, og slår, når den er fuld.
- Helten kæmper mod den samme mob igen og igen, indtil man sender helten et andet sted hen.
- Ved død er der en kort respawn-pause, og så fortsætter helten mod samme mob. Straffen for at stå på en for stærk mob er, at man farmer langsomt.
- Kills tælles pr. mob.

**Collect**
- XP, guld og loot hober sig op på kortet, indtil man trykker Collect. Helten stiger først i level ved Collect.
- Tasken har et loft (50 fra start, kan måske udvides med en prestige-opgradering). Når den er fuld, går loot tabt, men XP og guld tæller stadig.
- Collect giver en kort toast. Ubrugte stat points vises som et "N POINTS"-mærke på kortet, og mærket fører til Hero-skærmen.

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
- Auto-advance, auto-collect, pins på Battle og opgraderinger af tasken.
- Navne på zoner og items. Hvilke zoner dropper hvad, og skal højere tiers have ekstra effekter?
- Long-term: runs og farming må gerne blive lange, med parallelle lag at engagere sig i, mens heltene grinder. Alt skal køre offline (se `docs/02-design-v0-slot-machine.md`, afsnit 3b).

## Næste skridt
Techstacken er sat op med en kørende skal (HUD, menu, tomme skærme) og et kerne-skelet. Næste skridt er at bygge den nye model ind i `src/core/`: helte, mobs med drop tables, kamp, kills, Collect, hero stats, gear-spor med merge, zones og bosser. Derefter bygges skærmene Battle, Hero, Gear og Zones i Svelte med de UI-skærpelser, Jacob har på listen.
