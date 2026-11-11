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
  - `hero.ts`: afledte tal (gearets tal ganget op af level, se `GEAR_CURVE` og `LEVEL_BONUS` i `data.ts`, plus traits), XP og levels. `ascension.ts`: hero ascension (Essence, XP-boost og traits). `gear.ts`: drops og merge. `zones.ts`: åbne zoner, bosskrav og bossforsøg.
  - `rng.ts`: tilfældighed med seed, så simuleringer kan gentages.
- `src/App.svelte` og `src/ui/` er UI'et:
  - `game.svelte.ts`: spillets tilstand som `$state`, game loop (requestAnimationFrame med en reserve-timer) og hændelser fra kernen. HUD'ens "Speed ×1/×4/×16" er kun til test.
  - `battle/`: Battle-skærmen med næste boss øverst og ét kort pr. helt. `lane.ts` tegner banen som pixel art (scenen i halv opløsning, skaleret op uden udjævning, og teksten skarpt ovenpå) og står for alle effekter: optakt og slag, blink og tilbageslag ved træffere, gnister ved drab, mønter, XP og drops, der flyver hjem. `signals.svelte.ts` fortæller resten af UI'et, når en belønning lander (Gold hopper, XP-bjælken og Last drop blinker). `stats.svelte.ts` regner XP og guld pr. minut.
  - `art/`: grafikken, tegnet fra bunden i koden. `sprites.ts` har helten, alle mobs (16 × 16), bosser og The Warden (24 × 24, spejlede halvdele) og drop-ikoner som tekstgitre med paletter. `biomes.ts` bygger baggrunden pr. zone af lag med parallax (Meadow, Forest, Caves). `SpriteIcon.svelte` viser en figur i UI'et, fx i Zones.
  - `HeroScreen` (skærmen Heroes: fælles gear øverst og én boks pr. helt), `ZonesScreen` (mobs med sværhedsgrad og drops, bosser) og `GearScreen` (spor pr. slot med merge). `BossBlock` viser en boss med kill-krav og Challenge-knap.
  - `AscensionScreen` er skærmen for hero ascension. `ascension/portrait.ts` tegner heltens portræt (pixel art skaleret 4 gange op, med stjerner, gnister og glimtet ved en ascension). `PixelIcon.svelte` viser små ikoner fra `art/sprites.ts` (Essence-krystallen, stjernen og trait-ikonerne). `pulse.ts` står for små blink i UI'et, højst ét pr. element.
  - Menuen viser mærker for beslutninger, der venter (traits, man har råd til, merges og boss klar), og menuknappen får en prik.
- `tools/sim.ts` er simulatoren. `tools/balance-sim-zones.js` hører til prototype 02.
- `docs/` indeholder research og designdokumenter. `04-design-v2-screens.md` er den gældende retning.
- `wireframe/` er den gamle wireframe. Den viser stadig gear pr. helt og floors, men stilen og skærmstrukturen er udgangspunktet for UI'et.
- `prototypes/01-slot-machine/` er lagt på hylden.
- `prototypes/02-zones/` har et kampsystem og systemer, der stadig kan genbruges.

Kommandoer: `npm run dev` (udvikling på localhost:5173), `npm test`, `npm run check`, `npm run build` og `npm run sim -- 8 --every=120` (8 timer, hvor en bot merger, tager bosser og vælger mobs hvert 120. sekund; `--every=1800` svarer til en spiller, der kigger forbi hver halve time).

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
- Kortet har heltens navn og Lv, zone og mob med mobbens level (fx "Forest · Bear Lv 21") og selve banen.
- Under XP/min står effekten af level-forskellen, fx "+40% XP" (mint) eller "−40% XP" (rød). Det er også signalet om, at helten er vokset fra sin mob.
- Kortet viser XP-bjælken og tællere som Kills (på den valgte mob) og drops. Drops popper op på kortet, og "LEVEL UP" sker live i kampen.
- "N POINTS"-mærket er fjernet sammen med stat points. Kortet kan senere få et mærke for ascension.
- Der er ingen zonevælger på kampskærmen.

**Kamp** *(revideret 8. nov. 2026)*
- Helten går mod højre og møder fjender. Begge har en angrebsbjælke, der fyldes, og slår, når den er fuld.
- Helten kæmper mod den samme mob igen og igen, indtil man sender helten et andet sted hen.
- Ved død er der en kort respawn-pause, og så fortsætter helten mod samme mob. Straffen for at stå på en for stærk mob er, at man farmer langsomt.
- Kills tælles pr. mob.

**Belønninger** *(besluttet 9. nov. 2026)*
- XP, guld og loot tæller med det samme. Der er ingen Collect og ingen taske med loft.
- Helten stiger i level, så snart der er XP nok, og bliver stærkere med det samme.
- Grundene til at kigge forbi skal være beslutninger, der venter (ascension og traits, merges, bosser, der er klar, og helte, der er vokset fra deres zone), og senere fx et loft på offline-tid og lag med timere. De må ikke straffe den, der er væk.

**Heroes (This Prestige)** *(revideret og bygget 11. nov. 2026)*
- Fælles gear øverst (tier pr. slot), fordi det gælder alle helte.
- Derunder én boks pr. helt med level, XP-bjælke, zone og de vigtigste tal (Damage, Health og attack speed). Ingen heltevælger. Et tryk på zonen åbner Zones med den helt valgt.
- Ingen stat-fordeling. Gear giver grundtallene, og hvert level lægger +8 % Damage og Health oveni (Lv 11 giver +80 %). Boksen viser bonussen ved level, fx "Lv 8 · +56%". Attack speed kommer fra amuletten, og loot chance har ingen kilde, før traits kommer.
- Nederst i boksen fører en linje til heltens Ascension-skærm. Den viser antal ascensions, Essence, XP-boost og hvad en ascension giver nu.

**XP efter level** *(besluttet og bygget 11. nov. 2026)*
- Hver mob har et vejledende level, og zonen viser spændet: Meadow Lv 1–12, Forest Lv 17–25, Caves Lv 30–46. Mobbens level har afløst rang-mærket (T1 til T3) i UI'et, så "T" kun betyder gear-tier.
- En helt under mobbens level får +10 % XP pr. level, op til det dobbelte. En helt over får fuld XP de første 3 levels og derefter −10 % pr. level, ned til 10 %. Tallene ligger i `XP_RULE` i `data.ts` og er pladsholdere.
- Kun XP rammes, ikke Gold og drops, så de lave zoner stadig er værd at stå i.
- Bosser har ikke noget vejledende level endnu.

**Hero ascension** *(besluttet og bygget 11. nov. 2026)*
- Ascension nulstiller én helts level til 1. Zoner, bosser, gear og de andre helte røres ikke.
- Spilleren vælger selv hvornår. Følelsen skal være: "nu tager det for lang tid at stige i level, så jeg ascender".
- Ascension giver et XP-boost, så helten både kommer hurtigere tilbage og nemmere forbi sin mur. Muren skal blive ved med at komme igen i en eller anden form.
- **XP-boostet følger heltens samlede optjente currency**, ikke antallet af ascensions og ikke det, der står tilbage efter køb af traits. Så kan man ikke ascende igen og igen på lavt level for at samle boost, og man skal ikke vælge mellem boost og traits.
- Ascension giver **Essence** (arbejdsnavn). Jo højere level, jo mere, så man ikke kan ascende på level 5 og få noget ud af det. Formlen er (level − 10)² / 10, rundet ned: Lv 14 giver 1, Lv 20 giver 10, Lv 30 giver 40 og Lv 54 giver 193. Hver optjent Essence giver +2 % XP.
- Traits købes for den currency. Hver trait har et maks antal upgrades (som i IOM), og prisen stiger for hvert level. Man får alle traits før eller siden, så ingen kan ødelægge ("bricke") en helt med forkerte valg.
- De første fire traits: Might (+10 % Damage pr. upgrade, maks 10, pris 2 × n), Vigor (+10 % Health, maks 10, pris 2 × n), Haste (+0,05 angreb pr. sekund, maks 5, pris 5 × n) og Fortune (+1 % af mobbens dropchance, maks 5, pris 10 × n). Det hele koster 445 Essence. Haste er holdt lav, så attack speed ikke stikker af. Fortune er sjælden og lille, fordi loot chance skal være en "rare" upgrade i hele spillet og et af de primære mål at farme efter i starten. Tallene er pladsholdere i `ESSENCE` og `TRAITS` i `data.ts`.
- Senere kommer flere traits, fx crit og crit damage, og traits, der booster andre dele af spillet.
- Essence og traits er pr. helt. Man kan ikke ascende midt i et bossforsøg, og helten bliver stående i sin zone.
- **Ascension har sin egen skærm** *(Jacobs ønske, 11. nov. 2026: "skru helt op for polish")*. Den åbnes fra menuen (This Prestige) og fra linjen nederst i heltens boks på Heroes. Skærmen viser én helt ad gangen: et portræt i pixel art foran heltens zone med en stjerne pr. ascension, et panel med udbyttet nu, hvad de næste to levels giver, og før og efter (level, Essence, XP-boost), tre tal (Essence, Earned, XP boost) og et kort pr. trait med ikon, prikker for upgrades, nuværende og næste effekt og prisen på knappen.
- **Ascend-knappen holdes inde** i godt et sekund, så nulstillingen har vægt og ikke kan rammes ved en fejl. Imens fyldes knappen, og gnister samler sig om helten. Selve ascensionen giver et hvidt glimt, en ring, en ny stjerne og tal, der tæller op, og helten på Battle får samme glimt. Med animationer slået fra bliver knappen til et almindeligt tryk med en bekræftelse.
- Essence har sin egen farve (`--essence`, isblå som krystallerne i Caves) og en krystal som ikon.
- Claudes forslag, ikke besluttet: nye traits låses op af milestones.

**Gear (Permanent, overlever prestige)** *(besluttet 8. nov. 2026)*
- Gear er et spor pr. slot, ikke enkelte items. Slots: Weapon, Armor og Amulet. Flere slots låses op senere.
- Én item-type pr. slot. Tiers kan få egne navne senere.
- **Alle helte deler gear.** Hver slot bruger altid den højeste tier, man nogensinde har fundet eller merget. Den er permanent låst op, så man kan aldrig miste kraft ved at merge.
- Der er ingen Equip eller Unequip. Items i stashen er kun brændstof til merge.
- 3 ens bliver til 1 af næste tier ved merge.
- **Gear giver faste tal, og heltens level ganger dem op** *(besluttet og bygget 11. nov. 2026)*: (grundtal + gear) × level-bonus. Weapon giver Damage (T1 +14, ×1,5 pr. tier), Armor giver Health (T1 +60, ×1,5 pr. tier), og Amulet giver et fast tillæg til attack speed (+0,15 angreb pr. sekund pr. tier, så den ikke stikker af). Uden gear har helten 6 Damage, 50 Health og 1 angreb pr. sekund. Tallene er pladsholdere i `GEAR_CURVE`.
- Jacob valgte at gange frem for at lægge sammen, så både gear og level altid betyder noget, og en ascension kan mærkes.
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

**Flere helte** *(revideret 11. nov. 2026)*
- Vi går efter mere end én helt, så Battle har flere kampe i gang på samme tid.
- **Én helt pr. zone.** To helte kan ikke farme samme zone. (Claudes forslag: to helte kan bytte zone i ét tryk, så en svag helt ikke låses fast.)
- Hver helt har eget level. Gear, stash og guld er fælles.
- En ny helt skal levels op fra 1, men kan starte i en højere zone, fordi gear er fælles og giver faste tal. Målt med gearet fra slutningen af World 1 (Weapon T9, Armor T5, Amulet T5): en helt på Lv 1 har 365 Damage mod 1.913 på Lv 54 og kan farme alt i Caves undtagen Wraith uden problemer.
- Den første ekstra helt kommer fra en anden kilde end prestige (ikke besluttet hvilken; Claudes bud er Meadow-bossen). Flere helte derefter kommer umiddelbart fra account prestige.
- Det, der adskiller heltene, er level, zone og ascension. Klasser venter vi med.

**Prestige** *(to lag, besluttet 11. nov. 2026)*
- **Hero ascension** nulstiller kun én helt (se ovenfor).
- **Account prestige** er den store: den nulstiller level, zonefremskridt og heltenes ascension. Gear og stash bliver. Den er en større ting, som ikke er designet endnu.

## Prøvet og fravalgt
- **Slot-maskine som meta-progression (prototype 01):** konceptet kunne ikke mærkes.
- **Plinko** (overbrugt), **magnetpendul, lyn og kædereaktion** (for obskurt) og **roulette.**
- **RNG-stats på gear og unikke relics:** vi vil have faste tiers og farming.
- **Alt på én skærm (prototype 02):** skal deles op i skærme.
- **Hurtig stat-fordeling i et ark ved Collect:** fjernet for nu, men måske en idé til senere.
- **Gear pr. helt med Equip/Unequip og stash-filtre (wireframen):** for meget administration. Erstattet af fælles gear-spor pr. slot.
- **Auto-merge:** ikke nødvendigt, fordi man merger sjældent.
- **Zoner med 10 floors, boss på floor 10 og reset til floor 1 ved død (wireframen):** erstattet af frit valgbare mobs pr. zone og en boss med indgangskrav.
- **Stat points, der fordeles ved hvert level (Strength, Vitality, Agility, Luck):** for mange klik, når der kommer flere helte. Erstattet af faste tal pr. level, og senere traits ved ascension. Fjernet 11. nov. 2026.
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
- Account prestige: navn, valuta og meta-opgraderinger, og hvor tidligt den første skal komme.
- Hero ascension: endeligt navn på Essence. Tallene (formlen, priser og maks pr. trait, XP-boostet) hører til det store balance pass.
- **Stort balance pass** efter regelændringerne (faste stats, gear som faste tal, XP efter level, ascension). Jacob er ikke tilfreds med balancen nu. Loot chance og antal items pr. merge skal ses sammen, og attack speed må ikke stikke af.
- Klasser til heltene, hvis det føles fladt, at de kun er farmere.
- Warden: endeligt navn.
- Milestones: hvilke milestones findes (fx bosser, Wardens, hero level, kills, højeste gear-tier), og hvad låser hver op?
- Currencies: navne, hvad premium currency bruges til, og hvilke mekanikker den anden currency fodrer. Skal mobs også give den løbende, når bosser kun giver den én gang?
- Hvilken kilde der giver Hero 2 (ikke prestige). Wireframen har et låst "Recruit"-felt (Warden 3).
- Auto-advance og pins på Battle.
- Grunde til at kigge forbi: loft på offline-tid (fx 4 timer fra start, kan udvides), mærker for beslutninger, der venter, og senere lag med timere som Camps.
- Hvad guld bruges til. Der er ingen gold sink endnu.
- Tempo: hvor lang tid skal første boss, første world og første prestige tage?
- **Gear-design** (efter main loop): en komplet drop-struktur og faste gear-stats. Hovedstat pr. slot som faste tal er bygget (×1,5 pr. tier i stedet for fordobling). Tilbage står unikke buffs på bestemte tiers (fx T3, T5, T8), så der er grund til at farme en bestemt slot først. Merge-prisen skal vokse med tier (fx 3, 3, 4, 5, 6, 8, 10 …), så de første upgrades er hurtige, og det derefter går langsommere.
- Navne på zoner og items. Hvilke zoner dropper hvad, og skal højere tiers have ekstra effekter?
- Long-term: runs og farming må gerne blive lange, med parallelle lag at engagere sig i, mens heltene grinder. Alt skal køre offline (se `docs/02-design-v0-slot-machine.md`, afsnit 3b).

## Næste skridt
Hele loopet kan spilles: Battle, Heroes (overblik), Zones (vælg mob, bossforsøg) og Gear (merge). Banen er pixel art i baseline-stilen med hele World 1 tegnet (9 mobs, 3 bosser, The Warden og 3 biomes), og trin 1 og 2 af planen for en mere tilfredsstillende kamp er bygget (slag og drab med vægt, belønninger, der flyver hjem). Der er endnu ingen gemning, så en genindlæsning starter forfra, og ingen offline-tid.

Prioriteten er, at main loop føles godt og er satisfying. Næste skridt:
1. **Jacob prøver den nye bane** og giver feedback på følelsen, grafikken og UI'et (hans UI-liste).
2. **Resten af UI'et**, før der kommer nye mekanikker. Farverne er skiftet til "Let + mørk". Tilbage står: Jacobs UI-liste skærm for skærm (Battle-kortet, Gear, Zones og Hero) og respons på handlinger (merge og Challenge får blink og hop som i banen).
3. **Trin 3 af kamp-planen** (kræver små regelændringer, så det er Jacobs valg): crits, kill streak og lyd.
4. **Gem og offline-tid**, så spillet kan spilles over flere dage.
5. **Gear-design i simulatoren:** buffs pr. tier, hovedstats og merge-priser.

Rækkefølge for arbejdet med helte (aftalt 11. nov. 2026, skridt 1 til 4 er bygget):
1. **Bygget:** faste stats pr. level og ny Heroes-skærm (stat points er fjernet).
2. **Bygget:** level pr. mob og XP efter level-forskel.
3. **Bygget:** gear som faste tal, og level ganger dem op.
4. **Bygget:** hero ascension med Essence, traits og egen skærm.
5. Hero 2 og én helt pr. zone.
6. Account prestige, når den er designet.
7. Balance pass, hvor simulatoren lærer flere helte.

Resten af UI'et (kort, menu, skærme) har wireframens former med banens farver på mørk bund. Kun banen og figurerne er pixel art.

Tempo med pladsholder-tallene (seed 1, én helt):
- **Besøg hver 2. min, uden ascension:** Meadow boss 10 min, Forest boss 26 min, Caves boss 1 t 10, Warden 4 t 25.
- **Besøg hver 2. min, med ascension:** det samme frem til Caves-bossen. Botten ascender første gang efter 1 t 35 fra Lv 42 (+108 Essence), er tilbage på Lv 40 efter 8 minutter, og The Warden falder efter 2 t 10. Efter tre til fire ascensions er alle traits købt.
- **Besøg hver 30. min:** Meadow boss 2 t, Warden 7 t (første ascension lige efter).
- Tallene er målt efter de fire skridt (faste stats, XP efter level, gear som faste tal og ascension, 11. nov. 2026). Intet er tunet for alvor. Botten ascender, når en helt ikke er steget i level i 10 minutter (`--stall`). Den første ascension er meget stærk, og efter The Warden står helten på Lv 50 til 54 uanset antal ascensions, fordi World 1 ikke har stærkere mobs. **Det store balance pass er næste skridt** (Jacobs beslutning 11. nov. 2026: ascension først, balance bagefter).
