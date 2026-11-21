# Idle-spil: kontekst til nye sessioner

Jeg (Jacob) designer mit eget idle/incremental-spil og fortsætter arbejdet fra tidligere chats. Læs denne fil, `README.md` og `docs/04-design-v2-screens.md`, og kig på `src/` (spillet) og `wireframe/index.html` (den gamle wireframe, som stil og skærmstruktur kommer fra). Bekræft kort din forståelse, før du bygger noget.

Projektet ligger i `C:\dev\idle-game` og er et git-repo, der pushes til https://github.com/jacobgamby09/idle-game (branch `main`). Den gamle kopi i OneDrive bruges ikke længere.

## Arbejdsform
- **Sprog:** Vi taler dansk. Al tekst i spillet er engelsk, og spiltermer omtales på engelsk (Battle, Gear, Merge, Warden osv.).
- **Snak før byg:** Når jeg siger "lad os snakke om det", skal der ikke bygges endnu. Ellers virker små, klikbare prototyper og wireframes bedst for mig, fordi jeg skal kunne mærke en idé.
- **Udtryk:** Minimalistisk som Antimatter Dimensions, Trimps og Kittens Game, men med moderne mekanikker. Formerne er pladsholdere, og der kommer rigtige assets senere.
- **Inspiration:** Idle Obelisk Miner (IOM), Unnamed Space Idle, The Tower, CIFI og Leaf Blower Revolution. Vi laver noget originalt, aldrig kopier. Research ligger i `docs/01-research.md` (overblik over fem spil) og `docs/05-research-systemer-og-stats.md` (systemer, stats og mekanikker i IOM, USI, CIFI og Melvor Idle, 12. nov. 2026).
- **Teknik** *(besluttet 9. nov. 2026)*: Vite + TypeScript + Svelte 5. Spillet bygges til browseren først.
  - Spillogikken ligger i `src/core/` som ren TypeScript uden DOM. `npm run check` fejler, hvis kernen rører DOM'en.
  - UI'et ligger i `src/` som Svelte-komponenter. Banen bliver canvas.
  - Store tal håndteres med break_eternity.js (`Decimal`), og `fmt()` i kernen formaterer dem til visning.
  - Tempoet tunes med simulatoren `tools/sim.ts`, der kører kernen i Node.
  - `npm run build` giver én selvstændig `dist/index.html`, som kan lægges op som artifact.

## Mappen
- `src/core/` er spillets kerne med tests i `*.test.ts`:
  - `data.ts`: indhold og tal (World 1 med zoner, mobs, bosser og warden, kurver for fjender, XP og gear, og fjendernes egenskaber i `EnemyProps`). Navne og tal er pladsholdere.
  - `state.ts`: tilstanden (helte, gear-spor, kills, klarede bosser).
  - `combat.ts`: kampen pr. helt (med fjendernes Armor, Regenerating og Enrage og heltens Block, crit og Pierce, se `soak()`), hændelser til UI'et og `estimate()` til sværhedsgrad.
  - `hero.ts`: afledte tal (gearets tal ganget op af level, se `GEAR_CURVE` og `LEVEL_BONUS` i `data.ts`, plus heltens skill points, heltens egen ascension og det mount, helten rider), XP og levels, og `addHero`. `skills.ts`: skill points (ét pr. level, Repeat last build og Reset points). `ascension.ts`: ascension (kurven, som al heltens XP tæller på, levels, der venter, Ascend, heltens egen multiplier og breakpoints). `mastery.ts`: trofæer, trin og bonusser. `gear.ts`: drops og merge. `zones.ts`: åbne zoner, bosskrav og bossforsøg.
  - `shop.ts`: Gold-shoppen (priser, køb og effekterne på tempo, Gold, Damage og Health).
  - `chest.ts`: kister (chancen for mødet i banen, loot-tabellen, og hvad en kiste giver). Tabellen ligger i `CHESTS` i `data.ts`.
  - `bounty.ts`: Bounties (tavlen, kæden i starten, skabelonerne til nye opgaver, Claim og Swap, målingen af spillerens tempo, og Hero 2 som belønning for 50 hentede bounties: `heroRecruited`, og `syncRecruits`, der opretter helten). `perks.ts`: køb af perks for Marks (frit valg), hvornår en perk viser sig, og perks' effekter i kampen. Tallene ligger i `BOUNTY`, `BOUNTY_CHAIN` og `PERKS` i `data.ts`.
  - `mount.ts`: mounts (level, hvad de giver, hvem der rider dem (`heroMount`, `ride`), chancen for mødet i banen, og hvad The Warden giver). Tallene ligger i `MOUNTS` og `MOUNT_CHANCE` i `data.ts`.
  - `save.ts`: gemning (tilstanden til JSON og tilbage, med versionsnummer). `offline.ts`: offline-tid og rapporten over, hvad der skete imens.
  - `rng.ts`: tilfældighed med seed, så simuleringer kan gentages.
- `src/App.svelte` og `src/ui/` er UI'et:
  - `game.svelte.ts`: spillets tilstand som `$state`, game loop (requestAnimationFrame med en reserve-timer), hændelser fra kernen, gemning i `localStorage` og offline-tid. HUD'ens "Speed ×1/×4/×16" er kun til test. På udviklingsserveren ligger tilstanden i `window.__warden` (`game`, `mountTuning` og `chestTuning`), så sjældne ting kan prøves: `__warden.mountTuning.chance = 1` giver et mount ved næste møde, og `__warden.chestTuning.chance = 1` en kiste.
  - `battle/`: Battle-skærmen med næste boss øverst og ét kort pr. helt. `lane.ts` tegner banen som pixel art (scenen i halv opløsning, skaleret op uden udjævning, og teksten skarpt ovenpå) og står for alle effekter: optakt og slag, blink og tilbageslag ved træffere, gnister ved drab, mønter, XP og drops, der flyver hjem. `signals.svelte.ts` fortæller resten af UI'et, når en belønning lander (Gold hopper, XP-bjælken og Last drop blinker). `stats.svelte.ts` regner XP og guld pr. minut.
  - `art/`: grafikken, tegnet fra bunden i koden. `sprites.ts` har helten (med en dragt pr. helt, `HERO_VARIANTS`), alle mobs (16 × 16), bosser og The Warden (24 × 24, spejlede halvdele) og drop-ikoner som tekstgitre med paletter. `biomes.ts` bygger baggrunden pr. zone af lag med parallax (Meadow, Forest, Caves). `worldmap.ts` tegner det gamle overworld-kort (World 1 som en ø set oppefra, med bosserne stående på stien ud af deres zoner). Spillet bruger det ikke, siden Zones blev en liste 21. nov. 2026, men World-buddets bud 4 gør. `SpriteIcon.svelte` viser en figur i UI'et, fx i Zones.
  - `HeroScreen` (skærmen Heroes: fælles gear øverst og én boks pr. helt), `ZonesScreen` (worlden som en liste med ét kort pr. zone, som foldes ud med mobs og boss; `zones/MobRows.svelte` er mob-rækkerne, som mob-arket også bruger, og `zones/SceneStrip.svelte` er zonens baggrund fra banen som en stribe. Det gamle overworld-kort, `WorldMap.svelte` og `art/worldmap.ts`, ligger stadig i koden, men bruges ikke af spillet) og `GearScreen` (spor pr. slot med merge). `BossBlock` viser en boss med kill-krav og Challenge-knap. `EnemyTags` viser en fjendes egenskaber som mærker ("Armor 12", "Swift", "Regen 3%/s", "Enrage").
  - `mastery/`: `MasteryScreen` (listen med fremskridt), `TrophyScreen` (trophy board som almindeligt UI med figurerne som pixel art) og `MasteryTabs`.
  - `AscensionScreen` er skærmen Ascension: én helt ad gangen med heltens ascension level, de levels, der venter, portræt, Ascend-knap og breakpoints. `SkillPoints.svelte` er heltens skill points i boksen på Heroes. `ascension/portrait.ts` tegner heltens portræt (pixel art skaleret 4 gange op, med stjerner, gnister og glimtet ved en ascension). `PixelIcon.svelte` viser små ikoner fra `art/sprites.ts` (krystallen, stjernen og skill-ikonerne). `pulse.ts` står for små blink i UI'et, højst ét pr. element.
  - `ShopScreen` er Gold-shoppen.
  - `BountiesScreen` er skærmen Bounties (Permanent): Hero 2 øverst (en bjælke mod 50 hentede bounties, og helten selv, når den er kommet), tavlen med opgaverne og perks. Det er det eneste sted, en opgave kan hentes. `bounty/BountyStrip.svelte` er linjen med den nærmeste opgave (altid øverst på Battle, og på Shop, Zones og Gear, når opgaven løses dér; en opgave, der er klar, fører til Bounties), og `bounty/claim.ts` står for Claim (Marks, der flyver op i HUD'en, og beskederne).
  - `MountsScreen` er skærmen Mounts (Permanent): mountet i spring foran sin world, level som prikker, hvem der rider det ("Ridden by", når der er flere helte), og hvad Gallop, Charge og Bond giver nu og på næste level. Stag ligger i `art/sprites.ts` (`mountArt`), både vildt og med helten på.
  - `AwaySheet` er oversigten "While you were away", og `OptionsScreen` har gemning og Reset. Linjerne med det nye i `AwaySheet` er links til skærmen, hvor det bor. `StatsScreen` er skærmen Stats (Miscellaneous): indtil videre kun **Game time** (spillets egen tid, `game.time`, som tæller hurtigere med Speed ×4 og ×16, tæller offline-tid med og ikke nulstilles ved en ascension). Jacob bad om den 20. nov. 2026 til testfasen, så han kan holde sit spil op mod simulatorens tider.
  - `MobSheet.svelte` er mob-arket på Battle (åbnes fra feltet med zone og mob på heltens kort, `ui.mobSheet`). `UnlockCard.svelte` er unlock-kortet over bundbaren, og `unlocks.svelte.ts` har køen, kortenes tekster og reglerne for, hvilke hændelser der får et kort (`announceEvent`, `announceAway`).
  - Menuen viser mærker for beslutninger, der venter (skill points, der skal sættes, ascension levels, der venter, upgrades i shoppen, man har råd til, merges og boss klar), og menuknappen får en prik.
- `tools/sim.ts` er simulatoren. `tools/balance-sim-zones.js` hører til prototype 02.
- `docs/` indeholder research og designdokumenter. `04-design-v2-screens.md` er den gældende retning.
- `wireframe/` er den gamle wireframe. Den viser stadig gear pr. helt og floors, men stilen og skærmstrukturen er udgangspunktet for UI'et.
- `prototypes/01-slot-machine/` er lagt på hylden.
- `prototypes/02-zones/` har et kampsystem og systemer, der stadig kan genbruges.

Kommandoer: `npm run dev` (udvikling på localhost:5173), `npm test`, `npm run check`, `npm run build` og `npm run sim -- 8 --every=120` (`--nomount`, `--nochest` og `--nobounty` slår mounts, kister og Bounties fra, `--solo` lader Hero 2 blive væk, og `--mount=3` starter med mountet på level 3, og `--redeem=1`, `--redeem=3`, `--redeem=stall` eller `--redeem=never` vælger, hvornår botten ascender; 8 timer, hvor en bot merger, tager bosser og vælger mobs hvert 120. sekund; `--every=1800` svarer til en spiller, der kigger forbi hver halve time).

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
- Kort-bud (`art/map-bud.html`): https://claude.ai/artifact/WmwpD1dWS2DALivJ2AQHTe
  - Jacobs idé (12. nov. 2026): et world map oven på eller i stedet for Zones, som ligner et landkort, kan trækkes rundt og viser hver zones navn, level-spænd og gear-drops (level-spændet er siden fjernet). Et tryk på en zone åbner dens mobs og boss.
  - Fire klikbare bud: Sti (pixel art, en sti op gennem zonerne, kun op og ned), Overworld (pixel art, en ø set oppefra, trækkes i begge retninger), Pergament (tegnet med blæk) og Atlas (mørkt, i UI'ets streger, med level som højdekurver). Claudes bud var Sti. **Jacob valgte Overworld (12. nov. 2026), og det blev bygget ind i Zones.** Afløst af en liste 21. nov. 2026 (se World-bud).
- Mount-bud (`art/mount-bud.html`, bygget til én fil med `npx vite build --config art/mount-bud/vite.config.ts`): https://claude.ai/artifact/TouZi8piSrRqqCAbX4zVDt
  - Fire bud på World 1's mount i pixel art (16. nov. 2026): Stag (lys krop, gyldent gevir), Ram (blå uld, krøllede horn), Strider (hvid løbefugl med isblå fjer) og Hornbeetle (gyldent skjold, horn). Hvert bud vises vildt, med helten på og i banen (kamp med Charge, og fangsten) i alle tre biomes. **Jacob valgte Stag (16. nov. 2026).**
  - Fælles for buddene: mountet er hverken mint (helten) eller varmt (fjender), det vilde mount glimter, og når helten rider, får det et mint sadeldække. Figurerne er 24 pixels brede. Siden bruger spillets egne sprites og biomes (`art/mount-bud/main.ts`).
- Bounty-bud (`art/bounty-bud.html`, bygget til én fil med `npx vite build --config art/bounty-bud/vite.config.ts`): https://claude.ai/artifact/WZrMGaof2jhZrtpny2qvyD
  - Klikbar mockup af Bounties (17. nov. 2026), lavet fordi Jacob fandt starten til Lv 12 for passiv. Kampen, Gold, levels, drops, shoppen og merges kører på spillets rigtige kerne og bane, så tempoet ved ×1 er det ægte. Bounties, Marks, Rank og perks findes kun i `art/bounty-bud/main.ts`, og intet gemmes.
  - Viser linjen øverst på Battle (den nærmeste opgave, som bliver til Claim), den faste kæde på 12 trin, tavlen med tre pladser og Swap, og perks købt for Marks. "Efter kæden" hopper til en tavle med alle tre pladser. **Jacob sagde "byg det" (17. nov. 2026), og Bounties er bygget ind i spillet.** Mockuppen har stadig sine egne tal (fx "Kill 15 Slimes" og merges som opgave) og viser stadig Rank og Claim på Battle, som er fjernet i spillet (18. nov. 2026).
- Points-bud (`art/points-bud.html`, bygget til én fil med `npx vite build --config art/points-bud/vite.config.ts`): https://claude.ai/artifact/K3Vg14C9getY5BafbkVTKG
  - Klikbar mockup af skill points og en enklere ascension (19. nov. 2026), lavet efter Jacobs tanke om at gå tilbage til points, man selv fordeler, og lade ascension være en fast bonus (som prestige i NGU Idle: "bare" en multiplier). Kampen, Gold, levels, drops, shoppen, merges, zonerne og bosserne kører på spillets rigtige kerne og bane. Points og ascension findes kun i `art/points-bud/main.ts`, som skriver dem ind i kernens traits og optjente Essence, så kernen ikke er ændret. Intet gemmes. **Jacob sagde "lad os bygge det" (19. nov. 2026), og det er bygget ind i spillet** (se "Skill points og ascension"). Mockuppen bruger kernens gamle Essence og traits og kan derfor ikke længere bygges fra koden. Linket virker stadig. Tallene herunder er mockuppens, ikke spillets.
  - **Reglerne i mockuppen** (tallene er pladsholdere, `RULES` øverst i filen):
    - **Points:** ét pr. level. De sættes i Might, Vigor og Haste fra start (med traits' lofter: 10, 10 og 5) og afløser traits. En ascension nulstiller både level og points (Jacobs valg: så er en ascension også en gratis chance for at bygge helten om, og senere kan der komme forskellige slags builds pr. ascension).
    - **Repeat last build:** sætter points i samme rækkefølge som sidst, efterhånden som levels kommer, så en ny ascension koster nul tryk, medmindre man vil noget andet. Den slås til ved den første ascension. Uden den ville det være 500 til 1.500 tryk pr. helt i World 1.
    - **Reset points** koster Gold (10 pr. point, ganget med ascension + 1), så man ikke er låst i de godt to timer før den første ascension, men heller ikke bygger om før hver boss.
    - **Ascension er fælles for alle helte** og er et tal, ikke en valuta: hver ascension giver XP ×1,25 og +5 % Damage og Health til alle. Hver helt ascender for sig (level og points er heltens egne).
    - **Kravet vokser** (Jacobs ønske: det skal kræve mere og mere XP for hver gang): Lv 14 første gang og 3 levels mere pr. ascension (17, 20, 23 …), altså ca. 1,7 gange så meget XP hver gang. I spillet i dag er der intet krav, der vokser: man kan ascende fra Lv 14, og det er kun Essence-formlen, der gør et lavt level lidet værd.
    - **Breakpoints:** Ascension 1, 3 og 5 åbner Precision, Ferocity og Fortune som nye stats til points. Ascension 8 og 12 giver 5 og 10 points fra start ("Head start").
  - Tre spring: Forfra, Første ascension (Lv 14 med 12 points sat) og Senere, to helte (Ascension 4, Forest åben, Hero 2 lige startet forfra med Repeat last build).
  - **Helten går selv tilbage til worldens første mob ved en ascension** *(Jacobs ønske 19. nov. 2026)*. Uden det stod en helt, der ascendede på Boar, fast på Lv 1 (Boar er Hard for den, og den steg ikke et level på godt seks minutter), fordi points forsvinder sammen med level. Nu er den på Lv 8 efter ca. fem minutter på Slime. Spilleren skal stadig selv sende den videre, når den er vokset fra Slime.
  - **Mærkerne på Battle-kortet** er små mærker under heltens navn i samme form som tier-mærkerne ("1 POINT" i handlingens farve og "ASCEND" i Essences), ikke en række for sig. Jacob kunne ikke lide den første udgave med store fyldte piller.
  - Åbent: om kravet skal være et level eller XP i alt, om der skal være en grund til at vente med at ascende ud over styrken til et bossforsøg, om points løber tør for steder at stå (50 pladser mod Lv 56 før The Warden), og hvad der sker med Ascension-skærmens portræt og Essence-krystallen.
- QoL-skitse (`art/qol-bud.html`, bygget til én fil med `npx vite build --config art/qol-bud/vite.config.ts`): https://claude.ai/artifact/UadS8zpQp59kfrDoVkW3hP
  - Klikbar skitse af to QoL-ønsker fra Jacob (21. nov. 2026): mob-arket på Battle og unlock-kortet. **Jacob sagde "vild med det, lad os bruge det" (21. nov. 2026), og begge dele er bygget ind i spillet** (se "Battle" og "Nye mekanikker kommer løbende").
  - Siden er spillets egne skærme (`App.svelte`) med et panel til at starte tre steder (Forfra, Forest åben, Caves med to helte), vise unlock-kortene og sende en vild Stag ind i banen. Den kan stadig bruges som testside. Intet gemmes (`art/qol-bud/flag.ts` sætter `__wardenSketch`, så `game.svelte.ts` hverken læser eller skriver gemmet).
- World-bud (`art/world-bud.html`, bygget til én fil med `npx vite build --config art/world-bud/vite.config.ts`): https://claude.ai/artifact/KdidHhDFrxQpPfkX26YuHA
  - **Hvorfor** (Jacob, 21. nov. 2026): overworld-kortet giver ikke den følelse, han ønskede. Det er svært at overskue, og World 2 og frem får måske flere zoner. Han vil have en world-oversigt, der er nem at overskue, viser det vigtigste og er nem at navigere i. **Jacob valgte 1 · Liste (21. nov. 2026), og den er bygget ind i Zones** (se "Zones og bosser"). Claudes bud var 2 · Rute.
  - Fire klikbare bud i en telefon, med fire tilstande (Start, Forest åben, Caves med to helte, og World 2 med seks zoner). World 1 læses fra spillets kerne (zoner, drops, sværhedsgrad pr. helt, bossernes krav). World 2 er en pladsholder med lånte navne og figurer (`art/world-bud/model.svelte.ts`), kun for at vise flere zoner. Man kan sende en helt, åbne en zone og slå en boss ("Mockup: fyld kravene"), så den næste zone åbner.
    - **1 · Liste:** ét kort pr. zone med mobs som små felter (figur, drop og sværhedsgrad som farvet kant), heltene og bossen. Et tryk folder zonen ud.
    - **2 · Rute:** worlden som én rejse ned ad skærmen. Zoner er stop, og bosserne er portene imellem. Mint er klaret, stiplet er låst. Et tryk åbner et ark. **Claudes bud.**
    - **3 · Tavle:** ét skema med en række pr. zone og en celle pr. mob og boss. "Find gear" fremhæver de mobs, der dropper et bestemt slot.
    - **4 · Kort og liste:** kortet som et billede, der kan være på skærmen, med nummererede nåle, og en liste under med samme numre. Hver world skal have sit eget tegnede kort.
  - Fælles for buddene: en vælger for world øverst (en låst world viser sit krav), en vælger for helt (sværhedsgraden følger helten), zonens baggrund fra banen som stribe i pixel art, og heltene som prikker, hvor de står.
  - Stederne at starte, som mock- og testsiderne deler, ligger i `art/presets.ts`.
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
- Kortet har heltens navn og Lv, zone og mob (fx "Forest · Bear") og selve banen. Mobbens level vises ikke længere (20. nov. 2026).
- Under XP/min står effekten af level-forskellen, fx "+40% XP" (mint) eller "−40% XP" (rød). Det er også signalet om, at helten er vokset fra sin mob.
- Kortet viser XP-bjælken og tællere som Kills (på den valgte mob) og drops. Drops popper op på kortet, og "LEVEL UP" sker live i kampen.
- **Mob-arket** *(Jacobs ønske, bygget 21. nov. 2026 efter en klikbar skitse)*: feltet med zone og mob øverst til højre på heltens kort er en knap med kant og pil. Et tryk åbner et ark nedefra, hvor helten kan sendes til en anden mob uden om Zones.
  - Arket viser zonens mobs i samme rækker som i Zones (navn og egenskaber, loot, sværhedsgrad og XP-effekt) og de åbne zoner som vælger øverst. Det åbner i den zone, helten står i. Et tryk på en mob sender helten derhen og lukker arket, og nederst fører et link til Zones ("All zones and bosses").
  - Hvert heltekort åbner sit eget ark. Under et bossforsøg er feltet ikke en knap.
  - **Bossen står ikke i arket** (Jacobs valg): Challenge hører til i Zones og på Battle's "Next boss".
  - Det afløser den gamle beslutning om, at der ikke er en zonevælger på kampskærmen. Kortet selv har ikke fået flere knapper.
  - Åbent (Claudes forslag, ikke bygget): at Bounties-linjen åbner arket, når opgaven er en bestemt mob.

**Kamp** *(revideret 8. nov. 2026)*
- Helten går mod højre og møder fjender. Begge har en angrebsbjælke, der fyldes, og slår, når den er fuld.
- Helten kæmper mod den samme mob igen og igen, indtil man sender helten et andet sted hen.
- Ved død er der en kort respawn-pause, og så fortsætter helten mod samme mob. Straffen for at stå på en for stærk mob er, at man farmer langsomt.
- Kills tælles pr. mob.

**Fjendernes egenskaber og kampens stats** *(besluttet 12. nov. 2026, trin 1 og 2 er bygget)*
- **Hvorfor:** researchen af IOM, USI, CIFI og Melvor Idle (`docs/05-research-systemer-og-stats.md`) viste, at de store spil ikke lever af mange stats, men af mekanikker, der giver valg, og at et nyt tal først er interessant, når fjenden svarer igen. Derfor kommer fjendernes egenskaber før flere stats. Målet er 15 til 20 stats i World 1 og seks til syv mekanikker, der giver valg.
- **Fire egenskaber på fjenderne** (bygget):
  - **Armor:** et fast tal trækkes fra hvert af heltens slag. Svaret er hårde slag (Weapon og Damage). Attack speed hjælper ikke. Armor måles i "fair slag" (det slag, der fælder en mob med samme power på 4 slag): let er 0,25 og tung 0,5.
  - **Swift:** slår dobbelt så tit med 0,9 × skade pr. slag. Svaret er Block.
  - **Regenerating:** heler 3 % af sit liv pr. sekund (bosser 0,5 %). Svaret er tempo. Er heltens skade for lav, dør fjenden aldrig.
  - **Enrage** (kun bosser): +10 % skade for hver 5 sekunder, kampen har varet (`ENRAGE`). Svaret er en kort kamp, og senere Boss damage fra Bounties. Banen viser "ENRAGE ×2", når det sker.
  - Et slag gør altid mindst 10 % af sin skade (`MIN_HIT`), både mod Armor og mod Block, så intet er helt låst.
- **Fordelingen i World 1:** Meadow lærer Armor (Boar let, Meadow Brute). Forest tilføjer Swift (Spider) og Regenerating (Treant), og Elder Treant har Armor og Regenerating. Caves blander: Bat Swift, Golem tung Armor, Wraith Swift og Regenerating, Cave Wyrm tung Armor og Enrage. The Warden har alle fire. Slime, Wolf og Bear har ingen.
- **Block** (bygget): et fast tal, der trækkes fra hvert slag, helten får. Det kommer fra et fjerde gear-slot, **Shield** (T1 +2, ×1,6 pr. tier, ganget op af level). Slottet er skjult, til Forest er åben.
- **Sådan ses det:** mærker på mobben i Zones, på bossen og på Battle-kortet, en linje i Zones med heltens tal (Hit, fart, Health, Block) og "your hit 109 → 10" ved pansrede mobs, når Armor tager mindst en fjerdedel af slaget. I banen er et slag, som Armor tog mere end halvdelen af, gråt, og "ARMOR" popper op. En låst boss viser ikke sine egenskaber, og forklaringen af en egenskab kommer først, når den findes i en åben zone.
- **Crit** (bygget): chancen er 0 fra start, og et crit ganger slaget med 1,5 (`CRIT`). To skills hæver dem: Precision (+2 % crit chance pr. point, maks 10, altså 20 %) og Ferocity (+0,1 på faktoren, maks 10, altså ×2,5). Crit ganges på, før fjendens Armor trækkes fra, så et crit slår igennem, hvor et almindeligt slag bliver spist. I banen er et crit gyldent med et udråbstegn og flere gnister.
- **Pierce** (bygget): ignorerer en andel af fjendens Armor. Den kommer kun fra mastery, så den er sjælden og har et loft (40 %, når Boar og Golem begge står i Gold).
- **Hvem ejer hvilke stats:** Gear ejer Damage, Health, attack speed og Block. Skill points ejer Crit chance og Crit damage (og Might, Vigor, Haste og Fortune). Mastery giver svaret på mobbens egen egenskab: Boar og Golem giver Pierce, Spider og Bat ganger Block op. Gold-shoppen ejer tempo, Gold og lidt Damage og Health. Bounties (Marks) ejer Boss damage, Double drop, Offline time, Lure, og tavlens egne perks (bygget 17. nov. 2026, revideret 18. og 19. nov.). Hero 2 er ikke en perk, men belønningen for 50 hentede bounties.
- **De næste trin** (Bounties er bygget, stances er ikke):
  3. **Stance pr. helt** (Hero 2 er bygget 20. nov. 2026, og stances venter, til Jacob har mærket to helte): Heavy (mere skade pr. slag, lavere attack speed), Guarded (mere Block, lavere Damage) og Frenzy (højere attack speed, mindre Health). Stance skiftes frit og er det eneste "vælg én" pr. helt, så det ikke bliver til jonglering.
  4. **Bygget:** Bounties med perks (se "Bounties" under "Systemer på sigt").

**Belønninger** *(besluttet 9. nov. 2026)*
- XP, guld og loot tæller med det samme. Der er ingen Collect og ingen taske med loft.
- Helten stiger i level, så snart der er XP nok, og bliver stærkere med det samme.
- Grundene til at kigge forbi skal være beslutninger, der venter (skill points og ascension, merges, bosser, der er klar, og helte, der er vokset fra deres zone), og senere fx et loft på offline-tid og lag med timere. De må ikke straffe den, der er væk.

**Gem og offline-tid** *(bygget 11. nov. 2026)*
- Spillet gemmes i browserens `localStorage` hvert 10. sekund, når siden skjules eller lukkes, og ved vigtige hændelser (level up, ny bedste tier, trofæ, boss og ascension). Gemmet følger browseren og enheden, så computer og telefon har hvert sit, også på artifact-linket.
- Gemmet har et versionsnummer (`SAVE_VERSION`). Indlæsning fylder ud med et nyt spil, hvor felter mangler, så gamle gem kan læses, når spillet får nye felter. Ændres formatet, skrives gamle gem om i `migrate` i `save.ts` (version 3 kom 19. nov. 2026, da Hero 2 holdt op med at være en perk, version 5 kom 20. nov. 2026, da ascension blev heltens egen, og mounts fik en rytter, og version 6 samme dag, da ascension blev et level, der optjenes af XP). Et gem, der ikke kan læses, lægges til side under `warden-prototype:save:unreadable`.
- Kampen gemmes ikke. Helten starter på vej mod sin mob med fuldt liv, og et bossforsøg i gang er afbrudt.
- **Offline-tid:** når man kommer tilbage, spiller kernen den tid, man var væk, med de samme regler som ellers. Heltene farmer kun: ingen merges, ascensions eller bossforsøg sker af sig selv. Loftet er 4 timer (`OFFLINE_CAP` i `data.ts`), og perken Offline time fra Bounties hæver det med en time pr. level, op til 12 timer (`offlineCap`).
- En skjult fane står stille og regnes som fravær, så en skjult fane og en lukket side giver det samme, og loftet ikke kan omgås ved at lade fanen stå åben.
- Fravær under et minut mærkes ikke. Fra et minut kommer en kort besked, og fra fem minutter oversigten "While you were away" med Gold, kills, drops, levels pr. helt og det nye (bedste tier, trofæer, mekanikker, der blev låst op).
- **Options** (Miscellaneous) viser, hvornår der sidst blev gemt, har "Save now" og en Reset med bekræftelse.
- Claudes forslag, ikke bygget: eksport og import af gemmet som tekst, så man kan flytte det mellem enheder.

**Heroes (This Prestige)** *(revideret og bygget 11. nov. 2026)*
- Fælles gear øverst (tier pr. slot), fordi det gælder alle helte.
- Derunder én boks pr. helt med level, XP-bjælke, zone og de vigtigste tal (Damage, Health, attack speed og Block, når Shield er låst op). Ingen heltevælger. Et tryk på zonen åbner Zones med den helt valgt.
- Gear giver grundtallene, og hvert level lægger +8 % Damage og Health oveni (Lv 11 giver +80 %) og giver ét skill point (se "Skill points og ascension"). Uden gear har helten 8 Damage, 50 Health og 0,8 angreb pr. sekund. Boksen viser bonussen ved level, fx "Lv 8 · +56%". Attack speed kommer fra amuletten og skillen Haste, og loot chance fra skillen Fortune.
- Under tallene står heltens skill points, og nederst i boksen fører en linje til Ascension. Den viser heltens ascension, XP-faktoren og heltens level mod kravet (eller "Ascend", når den er klar).

**XP efter level** *(besluttet og bygget 11. nov. 2026)*
- Hver mob har et vejledende level (Meadow 1–12, Forest 17–25, Caves 30–46), som kun styrer XP.
- **Level vises ikke længere på zoner og mobs** *(Jacobs valg 20. nov. 2026)*: mærkerne blev misvisende, fordi ascension afgør, hvor en helt kan stå (en helt på Lv 1 med ascension 12 farmer Caves). Sværhedsgraden (Easy til Deadly) viser, hvor helten kan stå, og reglen herunder vises stadig som "+40% XP" og "−40% XP". Det er den, der får en helt til at gå i stå i en zone, den er vokset fra, og giver en nyascenderet helt dobbelt XP.
- En helt under mobbens level får +10 % XP pr. level, op til det dobbelte. En helt over får fuld XP de første 3 levels og derefter −10 % pr. level, ned til 10 %. Tallene ligger i `XP_RULE` i `data.ts` og er pladsholdere.
- Kun XP rammes, ikke Gold og drops, så de lave zoner stadig er værd at stå i.
- Bosser har ikke noget vejledende level endnu.

**Nye mekanikker kommer løbende** *(Jacobs princip, 11. nov. 2026)*
- En mekanik er skjult, til den faktisk kan bruges, så der ikke er for meget at forholde sig til fra start. Dens felt i menuen står tomt med en lås og kravet, fx "Hero Lv 14".
- Når den låses op, kommer der et **unlock-kort**, feltet får et NEW-mærke, og menuknappen får en prik, til skærmen er åbnet første gang.
- **Unlock-kortet** *(Jacobs ønske, bygget 21. nov. 2026 efter en klikbar skitse; før var det en besked, der forsvandt efter få sekunder)*: et kort over bundbaren med ikon eller figur, "NEW", navn, én linje om, hvad det er, og knapperne "Later" og "Open Shop ›".
  - **Ingen tvang** (Jacobs krav): spillet kører videre, kortet dækker ikke skærmen (resten af skærmen rykker op), og det bliver stående, til man vælger. "Later" mister intet, fordi NEW-mærket bliver.
  - Flere kort står i kø og vises ét ad gangen ("+1 more"). Åbner man selv skærmen, falder kortet væk.
  - **Kun det store får et kort:** en ny skærm (Mastery, Bounties, Shop, Ascension), en ny zone, Shield-slottet, Hero 2 og **det første mount** (Jacobs valg: ikke når mountets level stiger). Resten er stadig beskeder: trofæer, perks, den første kiste, nye bedste tiers og bosser.
  - Står man i Zones, når en boss falder, kommer zonens kort ikke (man står der allerede), og beskeden siger "Forest unlocked".
  - **Efter fravær:** med oversigten "While you were away" er linjerne med det nye links til skærmen, hvor det bor, i stedet for kort. Efter et kort fravær uden oversigt kommer kortene.
- Ascension er den første: den er skjult i menuen og på Heroes, til en helt har nået Lv 14 (kravet til den første ascension). Den bliver ved med at være åben, når helten starter forfra.

**Skill points og ascension** *(bygget om 19. nov. 2026 efter Jacobs tanke og en klikbar mockup; afløser Essence og traits fra 11. nov. Ascension blev heltens egen 20. nov. 2026 og samme dag et level, der optjenes løbende af XP)*
- **Hvorfor:** Jacob ville tilbage til points, man selv fordeler, og have ascension enklere: en fast bonus, som prestige i NGU Idle, der "bare" er en multiplier. Ascension er stadig en vigtig progression, og efter at have spillet til Hero 2 ville han have den til at betyde mere (se kurven herunder).
- **Skill points** (`src/core/skills.ts`): hvert level giver ét point, som spilleren sætter i heltens skills. Points er heltens egne.
  - Skills (`SKILLS` i `data.ts`): Might (+5 % Damage pr. point, maks 10), Vigor (+5 % Health, maks 10) og Haste (+0,03 angreb pr. sekund, maks 5) er åbne fra start. Precision (+2 % crit chance, maks 10), Ferocity (+0,1 på crit-faktoren, maks 10) og Fortune (+1 % af mobbens dropchance, maks 5) åbner ved heltens ascension 1, 3 og 5. Der er 50 pladser i alt.
  - **Points står, hvor de er sat, til helten ascender** (Jacobs valg: så er en ascension også en gratis chance for at bygge helten om, og senere kan der komme forskellige slags builds pr. ascension). Claudes første forslag, at points fulgte heltens højeste level og overlevede en ascension, blev fravalgt.
  - **Repeat last build** sætter points i samme rækkefølge som i forrige ascension, efterhånden som levels kommer, også mens man er væk. Den slås til af sig selv ved heltens første ascension. Uden den ville det være 500 til 1.500 tryk pr. helt i World 1.
  - **Reset points** giver alle points tilbage for Gold (10 pr. point, ganget med ascension + 1) og slår Repeat last build fra. Så er man ikke låst før den første ascension, men bygger heller ikke om før hver boss. Det kan ikke gøres midt i et bossforsøg.
  - Et point kan ikke flyttes enkeltvis. Knapperne er "+" og "+5" (når der er mindst fem at sætte).
- **Ascension er et level, der optjenes løbende og indløses** *(Jacobs ønske og valg, bygget 20. nov. 2026)* (`src/core/ascension.ts`). Den er heltens egen og et tal, ikke en valuta.
  - **Kurven:** al XP, helten tjener, tæller også mod dens ascension level (`Hero.ascXp`) på en kurve, der aldrig nulstilles. Level n koster 776 × 1,5^(n − 1) XP (`ASCENSION.base` og `growth`). Grundprisen svarer til den XP, det koster at nå Lv 14 første gang, så det første level er optjent dér.
  - **Levels venter, til helten ascender.** Ascend indløser alle levels, der venter, på én gang (`ascensionPending`, `ascend`), og nulstiller heltens level og points. Der er intet level-krav, og det koster ikke noget at vente. Zoner, bosser, gear og de andre helte røres ikke.
  - **Hvert level** ganger heltens Damage og Health med 1,08 og lægger +25 % til dens XP (`ASCENSION.power` og `xp`). XP lægges sammen (level 4 er ×2,00), ellers løber den løbsk, når levels kommer i klumper. Styrken ganges (level 10 er ×2,16, level 19 er ×4,32) og ganges på points, level, gear, mastery, shop og mount.
  - **Ascension er nødvendig, ikke bare optimal** (Jacobs mål): zoner og bosser er sat efter den (se "Balance"), så en spiller, der aldrig ascender, går i stå i Forest.
  - **Den var fælles for alle helte fra 19. til 20. nov.** (Jacobs første tanke: "hver hero har sit eget level, men måske deler ascension?"). Da Hero 2 skulle bygges, ville Jacob have den adskilt. Claudes iagttagelse: så bliver reglen ren, fordi alt i heltens boks er heltens eget, og en ny helt får sin egen kurve at klatre op ad.
  - **Helten går selv tilbage til worldens første mob** (Slime) ved en ascension (Jacobs ønske). Ellers stod den fast på Lv 1 på en mob, den ikke kunne klare, fordi points forsvinder sammen med level. Et mount eller en kiste i banen går ikke tabt.
  - **Breakpoints** (`BREAKPOINTS`) er heltens egne: heltens ascension level 1, 3 og 5 åbner Precision, Ferocity og Fortune for den, og level 8 og 12 giver den 5 og 10 points fra Lv 1 ("Head start"). Hero 2 har altså kun Might, Vigor og Haste, til den selv har ascendet. Tallene er de samme som før kurven, så de kommer nu tidligere (der er ca. 19 levels pr. helt i World 1 mod 8 før). Det er ikke tunet.
  - Trofæet Ascensions tæller alle heltes ascension levels sammen (ikke tryk på Ascend, så det ikke betaler sig at indløse ét ad gangen). Trinene er 1, 10, 30 og 60 (før 1, 5, 15 og 30 ascensions). Claudes valg, Jacob har ikke set det.
  - Man kan ikke ascende midt i et bossforsøg. Ascension er skjult, til en helt har nået Lv 14, og bliver ved med at være åben.
- **Skærmene:**
  - **Heroes** har skill points i heltens boks (`SkillPoints.svelte`): en række pr. skill med ikon, hvad den giver nu og med ét point mere, prikker og knapper, og nederst Repeat last build og Reset points. En skill, der ikke er åben, står med en lås og "Ascension N". Linjen nederst fører til Ascension og viser heltens ascension level, XP-faktoren og "Ascend +3" (eller "Next 62%", når intet venter).
  - **Ascension** viser én helt ad gangen, med heltevælgeren øverst, når der er flere: heltens ascension level og det, den står på efter Ascend ("Ascension 4 → 7", med XP og Damage og Health nu og efter), portrættet med stjerner og en bjælke mod det næste level, der ikke er optjent endnu ("Next level · 72%"), en kort liste over det, der nulstilles ("Resets: Level, Skill points"), knappen, der holdes inde i godt et sekund ("Hold to ascend +3"), og listen af breakpoints. Selve ascensionen giver et hvidt glimt, en ring, en ny stjerne og et banner, og helten på Battle får samme glimt. Med animationer slået fra er knappen et almindeligt tryk med en bekræftelse.
    - **Forenklet 21. nov. 2026** (Jacob: der var for meget tekst og for mange tal). Skærmen viser kun de tal, der vokser (XP og Damage og Health, nu og efter), og de står ét sted. Tabellen med før og efter ("Level 17 → 1", "10 placed → place again", "Boar → Slime") er væk. I stedet står listen over det, der nulstilles, som mærker (`RESETS` i `AscensionScreen.svelte`), og den får flere punkter, når der kommer mere. Under knappen står én linje: "Aric starts over on Slime. Everything else stays."
  - **"This Prestige" er fjernet fra skærmenes overskrifter** (Heroes, Zones, Shop og Ascension) *(Jacobs valg 21. nov. 2026, "for nu")*, og linjen "Ascension resets on Prestige" er væk. Menuen beholder gruppen "This Prestige" og linjen om, hvad der overlever en prestige (Jacobs valg 21. nov. 2026): grupperne giver menuen struktur, og "Permanent" giver kun mening ved siden af den anden.
  - **Battle-kortet** har små mærker under heltens navn i samme form som tier-mærkerne: "N POINTS" (handlingens farve, fører til Heroes) og "ASCEND +N" med antallet af levels, der venter (isblå, fører til Ascension). Jacob kunne ikke lide den første udgave med store fyldte piller.
  - Menuen viser antal points, der venter, på Heroes, og "READY" på Ascension, når en helt har et level, der venter. "While you were away" viser de ascension levels, hver helt optjente imens.
- Krystallen og farven `--essence` (isblå) står nu for ascension. Ordet Essence bruges ikke længere i spillet.
- **Gamle gem** (version 3 og ældre): heltenes ascensions lægges sammen til den fælles, men højst så mange, som det højeste level, der er nået, svarer til med det nye krav. Essence og traits falder væk, og points er frie og skal sættes forfra (`migrate` i `save.ts`, version 4). I version 5 gik den fælles ascension til helten (der var kun én helt i gemmene), og et mount uden rytter gik til den første helt. **Version 6** (20. nov. 2026) giver helten den XP, den mindst har tjent (det, hver af dens ascensions krævede, og det, den har nu). Dens ascensions bliver stående som indløste levels, og resten venter på Ascend.
- **Tallene med kurven** *(målt i spillets egen kode 20. nov. 2026, tre seeds, med mount og Hero 2, besøg hver 2. min)*:
  - Indløser ved hvert level: Meadow Brute 46 til 56 min, Elder Treant 1 t 52 til 2 t 40 (ascension 9 til 10), Cave Wyrm 3 t 11 til 4 t 31 (15 til 16) og The Warden 5 t 11 til 8 t 09 (19 til 20). Ca. 23 tryk på Ascend pr. helt.
  - Indløser ved tre levels: 44 til 50 min, 2 t 14 til 3 t 21, 3 t 19 til 5 t 09 og 6 t 11 til 7 t 29. Ca. 7 tryk pr. helt.
  - Venter, til helten går i stå: 44 til 50 min, 2 t 40 til 3 t 45, 4 t 11 til 5 t 25 og 7 t 27 til 7 t 59.
  - Ascender aldrig: 44 til 50 min, 5 t 27 til 6 t 27, og Cave Wyrm falder ikke på 30 timer (helten står på Lv 58 med 10 % XP).
  - Hero 2 kommer efter ca. 3 timer. Ved besøg hver halve time og uden mount er det ikke målt.
- **Før kurven: tallene med et level-krav** *(19. nov. 2026, gælder ikke længere)*. Hver ascension gav XP ×1,15 og +3 % Damage og Health, og kravet var Lv 14 og 5 levels mere for hver (19, 24, 29 …). Mockuppens tal (10 % pr. point, 3 levels pr. trin, XP ×1,25 og +5 %) gjorde helten dobbelt så stærk ved Lv 21 og lod The Warden falde efter 5 timer. Med de nuværende tal (tre seeds, med mount, besøg hver 2. min, en bot, der ascender, så snart kravet er nået):
  - Første ascension efter 18 til 24 min (før ca. 2 t 20), Meadow Brute efter 30 til 40 min (før 40 til 54), Elder Treant efter ca. 1 t 33 (før 2 t til 2 t 50), Cave Wyrm efter 4 t 50 til 5 t 15 (før 6 t 10 til 8 t) og The Warden efter 10 t 05 til 13 t 35 (før 16 t til 16 t 42). Uden mount falder The Warden efter ca. 21 timer (før ca. 28), og med besøg hver halve time efter 14,5 timer (før 21 til 22,5).
  - **World 1 er altså ca. 30 % kortere end før, og bosserne er ikke justeret** (det er Jacobs valg). Alle fire er stadig for stærke, når de åbner, ved besøg hver 2. min. Ved besøg hver halve time kan Meadow Brute og Elder Treant slås med det samme.
  - Der er 8 ascensions, når The Warden falder (krav Lv 54), og alle 50 pladser er fyldt fra Lv 51.
  - **Det kan ikke betale sig at vente med at ascende:** en bot, der først ascender, når helten er gået i stå, er ca. 4 timer langsommere (The Warden efter 17,5 timer). Den eneste grund til at vente er styrken til et bossforsøg.
- **Vejen til kurven** *(Jacobs ønske og valg 20. nov. 2026; målt i simulatoren og derefter bygget ind i spillet samme dag. Flagene `--curve`, `--cpmult`, `--cxpmult` og `--redeem` herunder er simulatorens fra dengang: i dag er kurven kernens egen, `--cbase`, `--cgrow`, `--cxp` og `--cpower` overstyrer den, og `--gap` og `--boss` lægges oven i spillets tal)*
  - **Hvorfor:** Jacob har spillet til Hero 2 og lidt længere og synes, ascension har for lav impact ("du kan komme lidt for langt uden at ascende"). Han vil have, at ascension vokser med den tid, man venter, så det ikke altid er bedst at ascende, så snart man kan, eller at man i hvert fald ikke straffes for at vente.
  - **Formlen** (Jacob sagde ja): al XP, helten tjener, tæller også mod ascension på en kurve, der aldrig nulstilles. Level n koster grundpris × faktor^(n − 1). Optjente levels venter og virker først efter Ascend, og der er intet level-krav. Det er samme familie som Cookie Clicker og AdVenture Capitalist (alt tjent nogensinde), ikke Egg, Inc. og Idle Obelisk Miner (kun dette run), hvor en aftagende kurve gør korte runs bedst.
  - XP-bonussen skal lægges sammen pr. level (fx +10 %) i stedet for at ganges (×1,15), ellers løber den løbsk, når levels kommer i klumper.
  - **I simulatoren:** `--curve` slår formlen til (`--cbase=776`, `--cgrow=1.5`, `--cxp=0.1`, `--cpower=0.03` er standard, og `--redeem=1`, `--redeem=3` eller `--redeem=stall` vælger botten). Kernen kender ikke kurven: botten fører selv regnskab med XP og sætter `Hero.ascensions`. Det eneste i kernen er `ASCENSION.xpAdd`, som er 0 i spillet.
  - **Målt** (tre seeds, med mount og Hero 2, besøg hver 2. min, The Warden falder efter): i dag 7 t 01 til 9 t 43. Med kurven: indløs ved hvert level 5 t 05 til 6 t 23 (ca. 20 ascensions pr. helt), indløs ved tre levels 5 t 13 til 6 t 13 (ca. 6 pr. helt), og vent, til helten er gået i stå, 7 t 27 til 8 t 01 (ca. 8 pr. helt). Heltene har ascension level 15 til 16, når The Warden falder (8 i dag).
  - **Det betyder:** at vente på tre levels koster intet, og tidligt er det en fordel at vente (Meadow Brute falder efter 22 til 28 min mod 28 til 36, fordi helten ikke nulstilles lige før bossen). Kun den, der venter helt til helten går i stå, er 25 til 30 % langsommere sent i World 1. Med faktor 1,3 (flere levels, 21 til 24 ved The Warden) er alle tre botter lige hurtige.
  - **World 1 bliver ca. 25 % kortere med standardtallene**, fordi der er dobbelt så mange levels à 3 %. Med 6 % pr. level falder The Warden efter 4 t 07 til 5 t 47. Hvad et level giver, og bosserne (som Jacob vil have op), sættes, når formlen er på plads.
  - Simulatorens bot går nu efter kædens trin om en bestemt mob ("Kill 25 Slimes"). Uden det stod kæden stille for en bot, der aldrig kom forbi Slime, og Hero 2 kom aldrig.
  - **Ascension skal være nødvendig, ikke bare optimal** *(Jacobs mål 20. nov. 2026)*: man skal nærmest gå i stå til sidst, hvis man ikke ascender, fordi gear, Bounties og Gold alene er for langsomt, og fordi der bliver for langt mellem de normale levels. Der er brug for både XP-bonus og styrke. Længden af World 1 er ikke længere det vigtigste mål.
    - **I dag er den ikke nødvendig:** en bot, der aldrig ascender, slår Meadow Brute, Elder Treant og Cave Wyrm næsten lige så hurtigt som en, der gør (Cave Wyrm efter 4 t 35 til 5 t 47 mod 3 t 27 til 4 t 17). Kun The Warden er en mur (20 til 21,5 timer mod 7 til 10). Fjenderne vokser ca. 100 gange gennem World 1, og ascension står for ×1,24 af det.
    - **Jacobs ønsker til fjenderne:** bosserne er de primære mure, men mobs skal også op, så en ny zone føles som et hop i styrke. Meadow frem til Meadow Brute må gerne være medgørlig, og Meadow Brute er den første rigtige test.
    - **Første kandidat, målt i simulatoren** (Elder Treant er siden hævet til +1,5 trin, se herunder) (`--curve --cpmult=1.08 --cxp=0.25 --gap=1 --boss=1.2,0.5,1,1`): hvert ascension level ganger Damage og Health med 1,08 og lægger +25 % XP til, Forest er ét trin stærkere og Caves to (mobs og bosser), og bosserne får derudover +1,2, +0,5, +1 og +1 trin. Tre seeds, med mount og Hero 2, besøg hver 2. min:
      - Indløser ved hvert level: Meadow Brute 46 til 56 min, Elder Treant 1 t 28 til 1 t 52 (ascension 7 til 8), Cave Wyrm 3 t 03 til 4 t 33 (15 til 16) og The Warden 5 t 07 til 6 t 51 (19).
      - Indløser ved tre levels: 44 til 50 min, 1 t 30 til 2 t 12, 3 t 19 til 5 t 01 og 7 t 23 til 7 t 51.
      - Venter, til helten går i stå: 44 til 50 min, 2 t 22 til 2 t 45, 4 t 41 til 5 t 03 og 7 t 19 til 7 t 47.
      - Ascender aldrig: Meadow Brute 44 til 50 min, Elder Treant 2 t 45 til 4 t 11, og derefter går den i stå. Cave Wyrm falder ikke på 30 timer, og helten står på Lv 58 med 10 % XP.
      - Zonerne åbner Hard, Hard, Hard (Forest) og Hard, Deadly, Deadly (Caves).
    - **Meadow Brute er ikke en ascension-test i kandidaten:** gear og levels slår den uden. Med +2,6 trin falder den efter 1 t 18 til 1 t 34 med ascension 3 og efter ca. 3,5 timer uden, men så er den første mur over en time lang. De første ascension levels er for få og for små til at bære den første boss (ét level ved Lv 14, to ved Lv 20).
    - **Meadow Brute tester gear og level, og Elder Treant er den første ascension-mur** *(Jacobs valg 20. nov. 2026)*: Meadow Brute bliver ved ca. +1,2 trin (44 til 56 min), og de første ascension levels gøres ikke billigere eller større.
      - **Elder Treant på +0,5 trin er ikke en mur:** botten uden ascension slår den efter 2 t 45 til 4 t 11, mod 1 t 28 til 2 t 45 for dem, der ascender. Målt med hårdere Elder Treant (samme flag ellers, tre seeds), med ascension (de tre botter) og uden:
        - +1 trin: 1 t 38 til 2 t 53 (ascension 6 til 9) og 3 t 53 til 5 t 01 uden.
        - +1,5 trin: 1 t 52 til 3 t 21 (6 til 10) og 5 t 27 til 6 t 27 uden.
        - +2 trin: 2 t 14 til 3 t 57 (8 til 10) og ca. 10 t 15 uden.
      - **Cave Wyrm og The Warden flytter sig ikke** af en hårdere Elder Treant (Cave Wyrm 3 t 11 til 5 t 27 og The Warden 5 t 03 til 8 t 09 i alle tre), fordi de ascension levels, Elder Treant kræver, alligevel skal bruges i Caves. Prisen er altså kun en længere Forest: op til en time mere.
      - **Jacob valgte +1,5 trin** *(20. nov. 2026; Claudes bud var +2)*. Kandidaten er nu `--curve --cpmult=1.08 --cxp=0.25 --gap=1 --boss=1.2,1.5,1,1`. Målt på tre seeds:
        - Indløser ved hvert level: Meadow Brute 46 til 56 min, Elder Treant 1 t 52 til 2 t 41 (ascension 9 til 10), Cave Wyrm 3 t 11 til 3 t 51 (15) og The Warden 5 t 13 til 5 t 57 (19).
        - Indløser ved tre levels: 44 til 50 min, 2 t 16 til 3 t 21, 3 t 17 til 5 t 05 og 6 t 55 til 7 t 21.
        - Venter, til helten går i stå: 44 til 50 min, 2 t 40 til 3 t 17, 4 t 45 til 5 t 03 og 7 t 29 til 7 t 55.
        - Ascender aldrig: 44 til 50 min, 5 t 27 til 6 t 27, og Cave Wyrm falder ikke på 30 timer.
    - **Zone levels** (Jacobs tanke: de bliver misvisende, når ascension afgør det meste): ikke besluttet. Claudes bud: fjern level som mærke på zoner og mobs, og lad sværhedsgraden vise, hvor man kan stå. Behold reglen bag XP efter level (vist som "+40% XP" og "−40% XP"), fordi det er den, der får en helt til at gå i stå i en zone, den er vokset fra, og giver en nyascenderet helt dobbelt XP.
    - Kernen har fået `ASCENSION.powerMult` (1 i spillet) ved siden af `xpAdd`. `--redeem=never`, `--cpmult`, `--cxpmult`, `--gap` og `--boss` er nye flag i simulatoren.
  - Åbent: grundpris og faktor, hvad et level giver, om trofæet Ascensions tæller levels eller indløsninger, og hvordan Battle-kortet og Ascension-skærmen viser levels, der venter (Claudes bud: "ASCEND +3" og "Ascension 4 → 7").
- Åbent: om breakpoints skal flyttes, nu hvor der er dobbelt så mange levels (Fortune er åben før Elder Treant, og Head start II før Cave Wyrm), om trofæets trin passer, om "ASCEND +1" står for tit på Battle-kortet for den, der indløser hvert level, hvad points skal bruges til, når alle 50 pladser er fyldt (fra Lv 51), og om Reset points bliver for dyr (prisen ganges med ascension + 1, altså op til ×20). Claudes forslag, ikke besluttet: breakpoints, der hæver loftet på en skill, og nye skills, der booster andre dele af spillet.

**Gear (Permanent, overlever prestige)** *(besluttet 8. nov. 2026)*
- Gear er et spor pr. slot, ikke enkelte items. Slots: Weapon, Armor, Amulet og Shield (kom 12. nov. 2026 og er skjult, til Forest er åben). Flere slots låses op senere.
- Én item-type pr. slot. Tiers kan få egne navne senere.
- **Alle helte deler gear.** Hver slot bruger altid den højeste tier, man nogensinde har fundet eller merget. Den er permanent låst op, så man kan aldrig miste kraft ved at merge.
- Der er ingen Equip eller Unequip. Items i stashen er kun brændstof til merge.
- Et merge gør et antal ens til 1 af næste tier, og **prisen stiger med tier** *(11. nov. 2026)*: 3, 5, 8, 12, 18, 27, 40, 60, 90 (`MERGE_COSTS`). T1 til T2 er hurtigt, og derfra skal der grindes. Dropchancen er 5 %. Zonerne dropper stadig deres egen tier (Meadow T1, Forest T2, Caves T3), bortset fra Shield, der ligger én tier efter (Spider T1, Bat T2).
- **Fire slots og tre mobs pr. zone** *(12. nov. 2026)*: hver zone mangler ét slot. Meadow: Slime Sword, Wolf Chestplate, Boar Amulet. Forest: Spider Shield, Bear Sword, Treant Amulet. Caves: Bat Shield, Golem Chestplate, Wraith Sword. Spider og Bat dropper svaret på deres egen egenskab (Shield mod Swift), og Treant dropper Amulet (tempo mod Regenerating). Armor T2 fås kun ved merge.
- **Gear giver faste tal, og heltens level ganger dem op** *(besluttet og bygget 11. nov. 2026)*: (grundtal + gear) × level-bonus. Weapon giver Damage (T1 +5, ×1,6 pr. tier), Armor giver Health (T1 +30, ×1,6 pr. tier), Amulet giver et fast tillæg til attack speed (+0,1 angreb pr. sekund pr. tier, så den ikke stikker af), og Shield giver Block (T1 +2, ×1,6 pr. tier, ganget op af level som Damage og Health). Uden gear har helten 8 Damage, 50 Health og 0,8 angreb pr. sekund. Tallene er pladsholdere i `GEAR_CURVE`.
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
- **Zones er en liste med ét kort pr. zone** *(Jacobs valg 21. nov. 2026 blandt fire klikbare bud, se World-buddet under "Online-versioner"; afløser overworld-kortet fra 12. nov.)*. Jacob fandt kortet svært at overskue, og det tog dårligt flere zoner.
  - Øverst står heltevælgeren (når der er flere helte) og den valgte helts tal (Hit, fart, Health, Block). Sværhedsgraden i listen følger den valgte helt, og en forklaring af farverne står nederst.
  - **Et lukket kort** viser zonens baggrund fra banen som en stribe i pixel art, nummer og navn, bossens status ("Boss 62%", "Boss ready", "Boss fight" eller "Cleared"), heltene som prikker med forbogstav, og en række små felter: ét pr. mob (figur, drop med slot og tier, og sværhedsgraden som farvet kant forneden) og ét for bossen (✓, ! eller andelen af kravet). En mob, en helt står på, har en mint kant.
  - **Et tryk folder zonen ud** (én ad gangen): forklaringen af de egenskaber, zonen har, mobs som rækker, hvor et tryk sender den valgte helt, og bossen med kravene som bjælker og Challenge. Skærmen åbner med den zone foldet ud, den valgte helt står i, og skifter man helt, følger den med.
  - En låst zone er et stiplet kort med navn, lås og krav ("Defeat Meadow Brute"), og striben er grå. (Kortet viste kun kravet. Nu står navnet der også.)
  - The Warden står sidst som sit eget kort ("Waits beyond Caves", til Caves er åben), og derunder et låst kort for World 2 ("Defeat The Warden"). Det låste kort er Claudes tilføjelse i stedet for buddets world-vælger, som først giver mening, når World 2 findes. Jacob har ikke set det endnu.
  - Unlock-kortet for en ny zone åbner Zones med den zone foldet ud (`ui.zone`).
  - Mob-rækkerne er de samme som i mob-arket på Battle (`zones/MobRows.svelte`).
  - Feltet i menuen hedder stadig Zones.
- Låste zoner viser kravet.
- **Mob-rækken** *(Jacobs ønske, 12. nov. 2026)*: alle mobs står ens i tre linjer: navn og egenskaber, så loot, så sværhedsgrad og XP-effekt (mobbens level stod her til 20. nov. 2026). Kills/min og antal dræbte er fjernet fra Zones, fordi der var for meget at læse (kills står på Battle-kortet og i bossens krav).

**Balance** *(første runde, 11. nov. 2026, efter Jacobs ønsker)*
- **Jacobs ønsker:** en meget stejlere kurve inde i zoner og fra zone til zone, meget længere mellem gear-tiers (dog ikke fra T1 til T2), bosser, man ikke kan slå, lige når de åbner, så man skal tilbage og grinde gear eller ascensions, og et langsommere tempo, så det føles godt at blive hurtigere. Upgrades som game speed og kortere tid mellem fjender kan komme senere.
- **Fjender:** liv og skade vokser begge ×1,5 pr. trin i power. Inde i en zone er der ét trin mellem mobs, og mellem zoner er der 1,7 trin ekstra (`ZONE_GAP`, hævet fra 1,5, da Gold-shoppen kom). En boss har ti gange så meget liv som en mob og hårdere slag, og hver boss har sin egen power i forhold til zonens sidste mob. Da egenskaberne kom (12. nov. 2026), blev Elder Treant, Cave Wyrm og The Warden sænket (dengang −0,4, −1,8 og −0,3 i forhold til zonens sidste mob; se anden runde herunder for de nuværende tal), fordi Armor, Swift, Regenerating og Enrage gør dem hårdere. Enrage straffer lange kampe hårdt, så Cave Wyrm er sænket mest. En mur med Armor falder i hop, når et nyt Weapon-tier lander, så små ændringer i en boss' power flytter ikke altid tiden.
- **Tempo** *(revideret 11. nov. 2026 med Gold-shoppen, Jacobs ønske)*: tempoet starter langsomt og købes hurtigere i shoppen. Fra start er der 3 sekunder mellem fjender og 10 sekunders ventetid efter død, og helten heler 6 % af sit liv pr. tur mellem to kampe (sat ned fra 15 % den 16. nov. 2026, se anden runde) (fast pr. tur, så en kortere tur ikke giver mindre heling). Grundfarten er 0,8 angreb pr. sekund, og en fair mob tager 3 til 5 slag. Det giver ca. 9 kills i minuttet fra start og op til ca. 27, når helten one-shotter med Stride fyldt op.
- **Bosser som mure** (hvad botten havde uden mount, da de faldt, målt 16. nov. 2026): Meadow Brute kræver Weapon T3 og Armor T2. Elder Treant kræver den første ascension, Weapon T4 og T3 i resten. Cave Wyrm kræver syv til otte ascensions, Weapon T5 og T4 i resten. The Warden kræver 26 til 32 ascensions, T5 i alle slots og en næsten fyldt shop. Alle fire er for stærke, når de åbner, på alle tre seeds, både med og uden mount.
- **Når en zone åbner:** Forest er Fair, Hard, Hard (Spider er Easy på ét af tre seeds), og Caves er Hard, Deadly, Deadly. Målet var Fair, Hard, Deadly. Swift løste, at den første mob i en ny zone var for let, og Caves åbner nu hårdt, til man har et Shield og et stærkere Weapon.
- **Mål for længden af World 1** (Jacob godkendte dem 11. nov. 2026): Meadow 30 min, første ascension ca. 1 t, Forest 2 til 3 t, Caves 8 til 10 t og The Warden 20 til 30 t. Efter anden runde regnes målene **med mount**, fordi næsten alle har det før Caves er slut: simulatoren rammer Meadow 38 min til 1 t, første ascension ca. 2 t 20 til 2 t 45, Forest 2 t 05 til 3 t 20, Caves 7 t 15 til 10 t 45 og The Warden 19 t 15 til 22 t 50. Uden mount er det Caves ca. 13 t og The Warden 35 til 40 t.
- **Anden runde** *(16. nov. 2026, Jacobs ønsker)*: starten skal gå lidt langsommere, så man lærer spillet at kende, men man skal stadig føle fremskridt hele tiden. Bosserne skal være mure: når man når en boss, skal man grinde lidt mere og ikke slå den med det samme, og det gælder uden mount.
  - **En svagere helt fra start:** grundtallene er 8 Damage og 50 Health (før 10 og 60). Det mærkes i starten og forsvinder, når gearet tager over, fordi gear lægges til grundtallet.
  - **Hvert level koster mere XP:** `xpToNext` starter på 16 (før 12) og vokser stadig ×1,2 pr. level. Lv 10 nås efter 10 til 12 minutter (før 6), og Meadow Brute åbner efter 20 til 24 minutter (før 16 til 18).
  - **Hårdere bosser:** Meadow Brute +0,55 (først +0,65, lettet da kisterne kom), Elder Treant −0,2, Cave Wyrm −1,5 og The Warden 0 i forhold til zonens sidste mob (før +0,5, −0,4, −1,8 og −0,3).
  - Fjendernes kurve, zonernes afstand og kill-kravene er ikke rørt.
  - **Mindre heling** (Jacob efter et frisk gennemspil: helten havde alt for meget hp regen, og det er et oplagt sted at give plads til upgrades): helingen pr. tur er sat fra 15 % til 6 %, og Rest i shoppen har fået 10 levels i stedet for 5 (6 % → 26 %). Målt på tre seeds flytter det næsten ikke længden af World 1 (The Warden efter 18 t 20 til 21 t 30 med mount og 35 til 36,5 t uden), men helten dør oftere (300 til 700 gange i World 1), og zonerne åbner hårdere: Forest Hard, Hard, Hard og Caves Hard, Deadly, Deadly. Senere kan traits, mounts og Bounties også give heling.
  - Meadow Brute svinger mest (44 min til 1 t 10 på fire seeds), fordi botten nogle gange står længe uden et Weapon. En spiller, der selv går efter Slime, er hurtigere.
  - **Kisterne flytter ikke de store tal** (målt på tre seeds): The Warden falder efter 19 t 35 til 23 t 40 med mount og 35 til 37 t uden. Botten åbner 4.000 til 6.000 kister i World 1 og når at fylde hele shoppen, også Treasure.
- **Med Bounties** *(målt 17. nov. 2026, tre seeds, besøg hver 2. min)*: Meadow Brute falder efter 40 til 54 min, Elder Treant efter 2 t til 2 t 50 med mount (2 t 50 til 3 t 30 uden), Cave Wyrm efter 6 t 10 til 8 t (12 t 20 til 13 t 15 uden) og The Warden efter 15 t 45 til 17 t 10 (ca. 28 t uden). Uden Bounties giver samme kode 18 t 20 til 21 t 30 med mount og 35 til 36,5 t uden. Målene for World 1 (The Warden 20 til 30 t) er altså ramt lidt for hurtigt med mount, og bosserne er ikke justeret.
- **Tredje runde: zoner og bosser sat efter ascension** *(20. nov. 2026, Jacobs ønsker)*. Ascension skal være nødvendig, bosserne er de primære mure, men mobs skal også op, så en ny zone føles som et hop i styrke. Meadow frem til Meadow Brute må gerne være medgørlig.
  - `ZONE_GAP` er 2,7 (før 1,7): Forest er ét trin stærkere end før og Caves to, både mobs og bosser. XP og Gold følger med.
  - Bosserne i forhold til zonens sidste mob: Meadow Brute +1,75 (før +0,55), Elder Treant +1,3 (før −0,2), Cave Wyrm −0,5 (før −1,5) og The Warden +1 (før 0).
  - **Meadow Brute tester gear og level** (Jacobs valg): den falder efter 44 til 56 min, også uden ascension. **Elder Treant er den første ascension-mur** (Jacob valgte +1,5 trin oven i de øvrige ændringer; Claudes bud var +2): 1 t 52 til 3 t 45 med ascension 6 til 10 og 5,5 til 6,5 timer uden.
  - Zonerne åbner Hard, Hard, Hard (Forest) og Hard, Deadly, Deadly (Caves).
  - **World 1 tager nu 5 til 8 timer med mount og Hero 2** (før kurven 7 til 10). Længden er ikke længere det vigtigste mål (Jacob), så målene fra første runde (The Warden 20 til 30 t) gælder ikke. Tallene i første og anden runde herover er fra før.
- Alle knapper ligger i `src/core/data.ts`. Simulatorens log viser, hvad hver mur krævede.

**Flere helte** *(revideret 11. nov. 2026)*
- Vi går efter mere end én helt, så Battle har flere kampe i gang på samme tid.
- **Heltene kan stå, hvor de vil** *(Jacobs valg 20. nov. 2026; reglen "én helt pr. zone" fra 11. nov. er droppet)*: to helte kan farme samme zone og samme mob. Jacob er ikke nervøs for, at det bedste altid er at stille begge i den seneste zone, fordi flere mekanikker kræver, at man står bestemte steder (drops pr. mob, bossernes kill-krav, mastery og Bounties). Det løste også, at en helt går hjem til Slime ved en ascension, hvor en anden helt kunne stå.
- **Delingen** *(aftalt 20. nov. 2026)*: det, man ejer, er fælles, og det, helten er, er heltens eget.
  - Fælles: gear og stash, Gold og Marks, shop og perks, mastery og kills, Bounties, og hvilke mounts man har.
  - Heltens eget: level og XP, skill points og build, ascension (med krav og breakpoints), hvor den står, og hvilket mount den rider. Senere stance.
  - Jacob er opmærksom på, at balancen er svær, fordi det hurtigt bliver forvirrende for spilleren. Skærmene følger delingen: det fælles har egne skærme, og det individuelle står i heltens boks på Heroes og på Ascension.
- **Hero 2 er bygget** *(20. nov. 2026)*: det 50. Claim opretter helten med det samme. Den hedder Bryn (pladsholder, `HERO_NAMES`), starter på Lv 1 på Slime med ascension 0 og er til fods. I banen har den sin egen dragt (blå fjer og petrol dragt mod Arics mint og indigo), Battle får et kort mere, og Heroes får mærket NEW.
- **Det må gerne gå hurtigere, når man har Hero 2** *(Jacobs valg 20. nov. 2026)*: bosserne bremses ikke, og World 2 og frem tilpasses, at man har to helte.
- **Målt i simulatoren med Hero 2** *(20. nov. 2026, tre seeds, med mount, besøg hver 2. min; botten ascender begge helte, så snart de kan, og lader den, der fører an, ride Stag)*: Hero 2 kommer efter 2 t 51 til 3 t 57, Cave Wyrm falder efter 3 t 41 til 4 t 27 (uden Hero 2 på samme seeds: 3 t 59 til 5 t 21) og The Warden efter 7 t 13 til 8 t 03 (uden: 9 t 53 til 11 t 24). World 1 er altså 20 til 30 % kortere med Hero 2. Meadow Brute og Elder Treant falder, før helten kommer, og er uændrede (30 til 40 min og 1 t 24 til 1 t 38). Bryn henter hurtigt ind: fire ascensions på godt en halv time, og lige så mange som Aric (9) efter 11 timer. Ved besøg hver halve time (ét seed) kommer Hero 2 efter 11,5 timer, og The Warden falder efter 13,5.
- **Aktiviteter uden for zonerne** *(Jacobs idé 20. nov. 2026, ikke designet)*: mekanikker, hvor en helt ikke står i en zone, men fx er i en mine eller ude at fiske (mining, fishing eller lignende). En helt laver én ting ad gangen. Claudes bud: aktiviteterne skal fodre Battle, og nyt UI må ikke antage, at en helt altid står på en mob (i dag er heltens plads altid en mob, `Hero.target`).
- En ny helt skal levels op fra 1, men kan starte i en højere zone, fordi gear er fælles og giver faste tal. Målt med gearet fra slutningen af World 1 (Weapon T9, Armor T5, Amulet T5): en helt på Lv 1 har 365 Damage mod 1.913 på Lv 54 og kan farme alt i Caves undtagen Wraith uden problemer. Det er målt, før fjendernes egenskaber kom til: Golems Armor og Bats Swift gør det sværere for en helt på Lv 1.
- **Hero 2 kommer fra Bounties** *(Jacobs valg 18. nov. 2026, revideret 19. nov.)*: den er belønningen for 50 hentede bounties og koster ingen Marks (se "Bounties"). Den er World 1's gulerod og kommer efter ca. 3 til 3,5 timer for den, der henter sine bounties løbende, og 11 til 12 timer ved besøg hver halve time. Flere helte derefter kommer umiddelbart fra account prestige, men hvis hver worlds Bounties ender med en helt, flytter det. Det er ikke besluttet.
- Det, der adskiller heltene, er level, build, ascension, placering og hvem der rider Stag. Stances kommer, hvis de føles som kopier. Klasser venter vi med.

**Prestige** *(to lag, besluttet 11. nov. 2026)*
- **Ascension** nulstiller kun én helts level og points og indløser dens ascension levels. Bonussen er heltens egen (se "Skill points og ascension").
- **Account prestige** er den store: den nulstiller level, zonefremskridt og heltenes ascension. Gear og stash bliver. Den er en større ting, som ikke er designet endnu.

**Systemer på sigt** *(retning 11. nov. 2026: Jacob kan lide dem alle, intet af det er bygget)*
- **Hvorfor:** der er for lidt at lave i starten (intet før Lv 14 ud over at vælge mob og det første merge), og spillet skal have flere knapper at skrue på end Damage og Health. Battle er stadig main progression, men Idle Obelisk Miner og Unnamed Space Idle har mange andre systemer, og vi skal have flere aktiviteter.
- **Rammen:** Battle er nordstjernen, og alt andet fodrer zoner, bosser og The Warden. Hvert system får sin egen skærm, sin egen valuta og to til tre knapper, som kun det ejer. Næste unlock er altid synligt som et låst felt med sit krav.
- **Flere knapper i kampen:** trin 1 og 2 er bygget (se "Fjendernes egenskaber og kampens stats"): Armor, Swift, Regenerating og Enrage på fjenderne, og Block, crit og Pierce til helten. Boss damage og Double drop kom med Bounties. Derudover findes tempo (pause mellem fjender, ventetid efter død) og udbytte (Gold, XP, Essence), som allerede findes.
- **Gold-shop:** bygget (se "Gold-shop" herunder). En selektiv shop, hvor Gold køber boosts til forskellige dele af spillet, så man kan bruge sit Gold på det, man bedst kan lide. En sektion pr. system, og en ny sektion dukker op, når et system låses op.
- **Bounties er bygget** *(17. nov. 2026, efter et oplæg 12. nov., en klikbar mockup og Jacobs "byg det")*. De er svaret på, at starten til Lv 12 var for passiv: der skal være små mål at sigte efter og noget at trykke på.
  - **Tavlen** ligger under Permanent og åbner efter 10 kills. Den har tre pladser i tre længder: Quick (ca. 5 min, 1 Mark), Standard (ca. 30 min, 6 Marks) og Long (ca. 3 timer, 40 Marks). En opgave tæller af sig selv, også offline, hentes med Claim og afløses straks af en ny. Ingen timere, og intet udløber.
  - **Kæden i starten** er 12 faste trin i den første plads. Det første er klaret, når tavlen åbner, så man lærer Claim: Kill 10 enemies, Kill 25 Slimes, Buy an upgrade in the Shop, Reach Hero Lv 6, Find a gear drop, Kill 10 Wolves, Buy 3 upgrades, Merge an item, Reach Hero Lv 10, Earn a Wood trophy, Meet the Meadow Brute's kill requirement, Challenge the Meadow Brute. Trinene giver 1 Mark, og de sidste fire 2. Standard åbner efter 4 trin og Long efter 8.
    - Alle kædens trin tæller i alt og ikke fra det øjeblik, de kommer. En spiller, der er forbi et trin (eller har et gammelt gem), får det derfor med det samme og skal ikke tilbage til en mob, helten er vokset fra.
    - Ingen trin er kister eller andet, der kan gå i stå på uheld.
  - **Efter kæden** kommer opgaver fra skabeloner: Kill N enemies, Kill N af en bestemt mob, Earn N Gold, Find N gear drops, Gain N levels (kun Quick og Standard) og Open N chests (ikke Quick). To af samme slags hænger ikke på tavlen samtidig, så højst én er bundet til en bestemt mob, og kun en mob, helten kan klare (Easy eller Fair).
    - **Størrelsen følger spillerens tempo den sidste halve time** (kills og Gold pr. minut som glidende gennemsnit, `trackPace`), ikke den mob, helten står på lige nu. Ellers kunne det betale sig at stille helten et dårligt sted, lige før en ny opgave kommer. Antallet ligger fast, når opgaven er kommet, så den går hurtigere, hvis man bliver hurtigere imens.
    - **Fravalgt efter målinger:** "Merge N items" som skabelon (det kunne betale sig at gemme items til en opgave, og botten tjente fire gange så mange Marks) og "Gain N levels" på Long (levels kommer hurtigt lige efter en ascension).
  - **Swap:** én gratis udskiftning pr. opgave. Kædens trin og opgaver, der er klar, kan ikke skiftes ud.
  - **Claim sker kun på skærmen Bounties** *(Jacobs ønske 18. nov. 2026)*. Linjen på Battle viser stadig opgaven, og når den er klar, står der "Ready", og et tryk fører til Bounties. Så ser man sine perks, hver gang man henter Marks.
  - **Marks** er valutaen og er permanente. De har rosa som farve (`--mark`) og står i HUD'en ved siden af Gold, når tavlen er åben.
  - **Perks købes frit, og Rank er fjernet** *(Jacobs ønske 18. nov. 2026, inspireret af Contracts i Idle Obelisk Miner)*. Før åbnede hver Rank én perk i fast rækkefølge, og det var for lineært. Nu bruges Marks frit på de perks, der er åbne, så man kan blive stærkere (Boss damage, Double drop), få mere offline-tid eller få tavlen til at give mere (Gilded, Fourth slot). Ingen kan vælge forkert, for alt kan købes før eller siden.
  - **Bounties er pr. world** *(Jacobs idé 18. nov. 2026)*: listen er World 1's perks, og worlden har en gulerod (Hero 2). World 2 får sin egen sektion med nye perks og en ny gulerod. Tavlen og Marks er de samme. Hvad World 2's liste indeholder, er ikke besluttet.
  - **Hero 2 er World 1's gulerod og kommer efter 50 hentede bounties** *(Jacobs idé 19. nov. 2026)*. Den koster ingen Marks (`BOUNTY.recruitAt`, `heroRecruited` i `bounty.ts`). Kortet øverst på skærmen viser helten som en mørk skygge og en bjælke, fx "37/50 bounties", og det 50. Claim opretter helten med det samme (`syncRecruits`) og giver beskeden "Bryn recruited". Derefter viser kortet helten med navn og level. Et gem med 50 hentede bounties, men kun én helt, får helten ved indlæsning. Se "Flere helte".
    - **Vejen hertil:** først var Hero 2 perken Recruit i fem trin (10, 20, 30, 40 og 50 Marks), så ét køb til 150 Marks (trinene var ikke intuitive), og så en belønning. Købet betød i praksis "køb ingen perks i 3,5 timer": en bot, der købte perks, nåede aldrig 150 Marks, og en, der sparede op, brugte ikke perks imens. Nu tæller alt mod Hero 2, og Marks er fri til perks.
    - **Antal frem for Marks tjent i alt** (Jacobs valg): "50 bounties" er lettere at forstå, og hvert Claim flytter bjælken ét hak. Prisen er, at Quick-opgaverne tæller mest, så den, der kigger forbi tit, er over tre gange så hurtig (150 Marks tjent i alt ville give 3,5 og 6,5 timer).
    - Gemmets version er 3: et gem, hvor Recruit er købt (helt eller delvist), får de Marks tilbage i `migrate`.
  - **En perk viser sig, når den kan bruges**, og står indtil da som et låst felt med sit krav: Gilded, Double drop og Offline time, når tavlen åbner. Boss damage, når den første boss kan udfordres ("First boss ready"). Swap, Fourth slot og Lure, når kæden i starten er slut. En perk, der viser sig, giver en besked.
  - **Perks** (level n koster grundprisen gange n², som traits): Gilded (5 % chance for dobbelt udbytte, maks 5, grundpris 3; var tredobbelt til 19. nov. 2026, hvor Jacob fandt den for stærk, fordi den føltes som et must have), Double drop (+2 % chance for, at et drop bliver til to, maks 10, 4), Offline time (+1 time, 4 til 12 timer, maks 8, 3), Boss damage (+5 % skade i et bossforsøg, maks 10, 2), Swap (+1 udskiftning, maks 3, 4), Fourth slot (en plads mere af Standard-længde, 150) og Lure (mount chance +0,003 %, maks 10, 12). De første levels er sat ned (Gilded fra 10, Double drop fra 8 og Offline time fra 5), så der er noget at købe for de første 3 Marks. Hele listen koster ca. 7.900 Marks. **Second wind er fjernet** (Jacob: ligegyldig her).
  - **Linjen på Battle** står øverst og viser den nærmeste opgave: en, der er klar, ellers kædens trin, ellers den, der er tættest på mål. Kræver opgaven et køb, en anden mob eller et merge, fører linjen til Shop, Zones eller Gear, og dér står den også. Er opgaven klar, fører linjen til Bounties.
  - Menuen viser, hvor mange opgaver der er klar (ellers hvor mange perks der er råd til), "While you were away" nævner dem, og en opgave, der bliver klar, mens man står et andet sted, giver en besked. Mens man er væk, bliver højst én opgave pr. plads klar, fordi den skal hentes, før den næste kommer.
  - **Målt i simulatoren** *(19. nov. 2026, tre seeds, med mount, Gilded som dobbelt)*: Hero 2 er rekrutteret efter 3 t 01 til 3 t 33 ved besøg hver 2. min (omkring når Elder Treant falder) og efter 11 til 12 timer ved besøg hver halve time. The Warden falder efter 16 t til 16 t 42 (hver 2. min) og 21 til 22,5 timer (hver halve time). Botten henter ca. 355 bounties og tjener 1.220 til 1.280 Marks på 26 timer (ca. 105 bounties og 750 til 950 Marks ved besøg hver halve time). Tallene er fra før, Hero 2 var bygget, og er uden helten (tallene med står under "Flere helte"). Alle fire bosser er stadig for stærke, når de åbner. **Bosserne er ikke tunet op igen**, det er Jacobs valg.
  - **Mens Hero 2 var et køb** (18. nov.): en bot, der kun sparede op til Recruit, havde 150 Marks efter 2 t 55 til 3 t 40 (6,5 timer ved besøg hver halve time), og botten tjente 1.400 til 1.700 Marks på 26 timer, mens Gilded gav tredobbelt.
  - **Før Rank blev fjernet** (17. nov.): botten havde ca. 1.000 Marks, når The Warden faldt, og Bounties gjorde World 1 ca. 20 % kortere (The Warden efter 15 t 45 til 17 t 10 med mount og ca. 28 t uden, mod 18 t 20 til 21 t 30 og 35 til 36,5 t uden Bounties).
  - Åbent: shoppens upgrade "Bounty" (+5 % Gold) hedder næsten det samme som systemet, om Marks skal have et andet navn, om Long-opgaver om en bestemt mob er for lange at binde en helt til (fx "Kill 1,700 Boars"), og om Gilded stadig er for billig som dobbelt (fyldt op giver den 25 % flere Marks for 165, og en Long-opgave, der rammer, giver 80 Marks). "Styrke" er i dag kun Boss damage og Double drop, så der kan blive brug for en perk mere. Om 50 er det rigtige antal, og om det er for hårdt, at den, der kigger forbi hver halve time, først har Hero 2 efter 11 til 12 timer.
- **Sjældne møder i banen** (Jacobs idé 12. nov. 2026, retning, ikke bygget): ikke alle møder er mobs. Kister og mounts bygges på samme mekanik (mob som standard, en lille chance for noget andet).
  - **Kister er bygget** (16. nov. 2026): 2 % af møderne er en kiste (`CHEST_CHANCE`). Den kommer ind i banen i stedet for mobben, helten slår den op med ét slag, og indholdet tæller med det samme (ingen Collect). Mønterne flyver hjem til Gold, og kortet viser "Chest". En kiste er ikke et kill. Den går ikke tabt, hvis man skifter mob.
  - **Indholdet er en loot-tabel** (Jacobs krav: kisterne skal kunne rumme fremtidig valuta og andet). Hver kiste i `CHESTS` har en liste af linjer med vægt og mængde, og én linje vælges, når kisten åbnes. I dag er der én kiste ("Chest") med én linje: Gold svarende til 6 til 12 kills på den mob, helten står på, så kisten følger zonen. Bounty, Haul og masterys Gold-bonus ganges på.
  - **Sådan udvides den:** en ny slags belønning (en valuta, et item, et relic) er et nyt led i typerne `Reward` og `LootEntry` i `data.ts` og en gren i `roll` og `grantReward` i `chest.ts`. En ny slags kiste (fx en Relic chest) er en ny linje i `CHESTS` med sin egen vægt. Banen og beskederne læser belønningerne fra hændelsen `chest`.
  - Kister må ikke give gear frit, for så forsvinder valget af mob efter slot. Relics er ikke afklaret (Claudes bud: en fast samling pr. zone uden tilfældige stats, hvor dubletter løfter level). Et mastery-trofæ for kister er ikke bygget, fordi trophy board har et fast layout.
  - **Mounts:** ét mount pr. world (Jacobs valg 16. nov. 2026: der kommer en del worlds, så valget mellem mounts kommer med World 2). Det dukker op som en sjælden mob, og man får det, når man slår det. Hver gang man møder det igen, stiger dets level.
  - **Mount chance er en stat:** den starter meget lavt og ender på 0,1 % med alle upgrades (Jacobs valg 16. nov. 2026, efter at have set, hvor hurtigt 0,1 til 0,25 % giver et mount). Den hæves i shoppen og andre steder, fx mastery og Bounties. Starttallet er 1 ud af 4.000 møder (0,025 %, Jacobs valg), så upgrades firedobler chancen. Det første mount kommer så i snit efter 2,5 til 7,5 timer, og World 1 giver ca. 5 fangster uden upgrades.
  - Følger af den lave chance (Claudes bud, ikke besluttet): mounts er synlige som et låst felt fra start, og upgrades til mount chance kan købes, før man har et mount, så jagten kan gøres kortere. Hver fangst er ét level, fordi der er få af dem. Tallet vises som "1 in 4,000" i spillet.
  - Mounts skal være stærke, men aldrig nødvendige: bosserne skal kunne slås uden, og mountet gør kun, at man kommer hurtigere frem (som pets i IOM). De giver travel speed og andre stats.
  - Forskellige mounts tilgodeser forskellige slags spil, fx ét til Damage og Health og ét, der booster mining (en mulig ny mekanik). Jacob vil have andre mounts end Claudes første bud (Boar, Tortoise, Wolf, Mule).
  - Stances bliver ved siden af mounts: stance er, hvordan helten kæmper, og mount er, hvad helten er god til.
  - **The Warden giver worldens mount ved det første kill** (Jacobs valg 16. nov. 2026): 100 %, uanset om man har det i forvejen. Har man det, stiger det ét level. Kun det første kill er sikkert, så senere kills efter en prestige giver ikke et sikkert level. Det er garantien mod uheld, så der er ingen skjult sikring i banen, og alle har World 1's mount, når World 2 åbner. Det er også The Wardens engangsbelønning.
  - **Mounts er bygget** (16. nov. 2026). Stag giver tre ting, level 1 → level 10 (maks): **Gallop** (turen mellem to fjender −25 % → −38,5 %, ganget på Stride), **Charge** (det første slag i hver kamp ganges med 2,5 → 3,85) og **Bond** (Damage og Health +10 % → +19 %).
  - **Kurven er tung i starten** (Jacobs ønske 16. nov. 2026): at få mountet må gerne være et power spike, mens hvert level derefter er et mindre skridt, og forskellen fra level 1 til 10 skal stadig kunne mærkes. Level 1 giver derfor godt halvdelen af det, level 10 giver (pr. level derefter: Gallop −1,5 %, Charge +0,15 og Bond +1 %). En test holder fast i, at level 1 er over halvdelen.
  - **Målt i simulatoren** (tre seeds, efter anden balance-runde): med mount falder The Warden efter 19 til 23 timer, uden mount efter 35 til 40, og alle fire bosser falder uden mount. Det er Bond (Damage og Health), der flytter bosserne mest. Før bosserne blev gjort hårdere, gav samme kurve 15 til 17 timer med mount og ca. 26 uden.
  - Sådan virker det: mødet afgøres, når helten starter turen (`Fight.next`), så mountet kommer ind fra højre i stedet for mobben. Det står stille og glimter, kortet viser "Stag · rare", og helten fanger det, når angrebsbjælken er fuld. Det giver ingen kills, Gold eller XP. Et mount i banen går ikke tabt, hvis man skifter mob, og man kan ikke starte et bossforsøg, før det er fanget. På level 10 dukker det ikke op mere.
  - **Et mount har én rytter** *(Jacobs valg 20. nov. 2026)*: man ejer mountet i fællesskab, men kun én helt rider det, og kun den får Gallop, Charge og Bond (`Hero.mount`, `heroMount` og `ride` i `mount.ts`). Hero 2 er til fods, til man har et mount nr. 2.
    - Mountet kan flyttes frit mellem heltene på Mounts ("Ridden by"), bare ikke midt i et bossforsøg (Claudes bud, Jacob sagde ja). Så er det et valg: Bond til den, der skal slå bossen, eller Gallop til den, der farmer. Rider den anden helt et andet mount, bytter de.
    - Et nyt mount går til helten, der fandt det, hvis den er til fods, og ellers til den første helt uden mount. Mødet i banen kan ske hos begge helte, og en fangst løfter level, uanset hvem der fanger.
  - Rytteren rider i banen, Heroes viser "Rides Stag" med level og Charge hos rytteren, og en fangst, mens man er væk, står i "While you were away". Mounts ligger som et låst felt under Permanent ("Rare find"), til det første er fanget.
  - Et gammelt gem, hvor The Warden allerede er slået, får mountet på level 1 ved indlæsning.
  - **Fangsten er ét slag** (Jacobs valg 16. nov. 2026): mountet kommer som en mob i banen og kræver kun ét slag at fange. Det kan ikke flygte og slår ikke igen. Banen viser "MOUNT FOUND", og helten rider videre.
  - **World 1's mount er Stag** (Jacobs valg 16. nov. 2026 blandt fire bud): lys krop og gyldent gevir, 24 pixels bred, med et mint sadeldække, når helten rider. Figuren ligger i `art/mount-bud/main.ts` (`STAG_TOP` og de to ben-frames) og skal flyttes til `src/ui/art/sprites.ts`, når mounts bygges.
  - Mount chance kan hæves med Tracker i shoppen (1 ud af 2.000, se "Gold-shop") og med perken Lure fra Bounties (op til 0,08 %, 1 ud af 1.250). Det sidste stykke til 0,1 % skal komme fra mastery og er ikke bygget.
  - Åbent: om mounts overlever account prestige (Claudes bud: ja), om The Warden har en chance for mountet ved senere kills, og hvad mining er (se "Aktiviteter uden for zonerne" under "Flere helte").
- **Workshop:** materialer fra zonerne, hvor hver mob giver sit eget materiale, og hver zone har sit eget spor (fra prototype 02).
- **Expeditions:** en spejder sendes af sted med en timer (fx 5 minutter eller 4 timer). Giver grunde til at kigge forbi.
- **Mastery** er bygget (se "Mastery" herunder).
- **En mulig kadence for World 1** (skitse): Mastery efter det første kill (bygget), Gold-shop ved 25 Gold (bygget), Bounties efter 10 kills (bygget), Ascension ved Hero Lv 14, Hero 2 efter 50 hentede bounties (bygget, ca. 3 til 4 timer), Workshop efter Forest-bossen, Expeditions efter Caves-bossen og account prestige efter The Warden.
- Ét system bygges ad gangen, og Jacob mærker det, før det næste kommer.

**Gold-shop (This Prestige)** *(besluttet og bygget 11. nov. 2026)*
- Gold køber upgrades, der gælder alle helte. Shoppen er svaret på, at der var for lidt at lave før Lv 14, og den første gold sink.
- Den er skjult, til der er tjent 25 Gold (prisen på den billigste upgrade). Feltet i menuen viser kravet, og mærket viser, hvor mange upgrades der er råd til.
- En sektion pr. system. Den første er **Battle** med seks upgrades:
  - **Stride:** −0,2 s mellem fjender pr. level, maks 10 (3,0 s → 1,0 s).
  - **Recovery:** −1 s ventetid efter død, maks 8 (10 s → 2 s).
  - **Rest:** +2 % liv pr. tur mellem to kampe, maks 10 (6 % → 26 %).
  - **Bounty:** +5 % Gold fra kills, maks 20 (op til +100 %). Den lange gold sink.
  - **Sharpen** og **Toughen:** +3 % Damage og Health, maks 10 (+30 %).
- Den anden sektion er **Treasure** *(bygget 16. nov. 2026)*, som viser sig, når den første kiste er åbnet:
  - **Scout:** +0,2 % chest chance pr. level, maks 10 (2 % → 4 %).
  - **Haul:** +10 % Gold i kister, maks 10 (op til +100 %).
  - **Tracker:** mount chance fra 1 ud af 4.000 til 1 ud af 2.000 over 10 levels. Den vises som "1 in 4,000" og kan købes, før man har et mount.
  - Priser: Scout 120 × 2,2, Haul 100 × 2 og Tracker 300 × 2,5.
- **Jacobs ønsker:** starttiderne skal være høje, så tempoet både styrer fremdriften og føles godt at opgradere, og Damage og Health må gerne være i shoppen.
- **Loft på alt.** Tempoet må ikke stikke af. Sharpen og Toughen er små og dyre, fordi Gold vokser ×1,5 pr. mob-trin: uden loft kunne man vente sig forbi enhver mur, og gear og ascension ville miste deres rolle.
- **Priser:** level n koster grundprisen gange en faktor i n'te (Stride 25 × 2,8, Recovery 30 × 2,3, Rest 40 × 2,4, Bounty 30 × 1,6, Sharpen og Toughen 60 × 3). I Meadow er der råd til et køb ca. hvert andet minut, og de sidste levels af Stride, Sharpen og Toughen falder sent i Caves. Tallene ligger i `SHOP` i `data.ts`.
- Bonusserne ganges på de andre (gear, level, skill points, ascension og mastery).
- Loot chance og XP sælges ikke: loot chance skal være sjælden, og XP-boost hører til ascension. Boss damage og armor passer herind senere, når fjenderne får egenskaber, der kalder på dem.
- Shoppen nulstilles ved prestige. Nye sektioner dukker op, når et system låses op.

**Mastery** *(Jacobs idé, bygget 11. nov. 2026)*
- En samling af trofæer, man kan vise frem, som også giver bonus i spillet. Den låses op efter det første kill.
- **Trin:** Wood (100), Bronze (1.000), Silver (5.000) og Gold (10.000) kills pr. mob. Wood er lagt ind før Jacobs tre trin, så systemet viser sig i de første minutter.
- **Hver mob giver sin egen slags bonus pr. trin** *(revideret 12. nov. 2026)*: Slime +5 % Gold, Wolf og Bear +2,5 % Damage, Treant +2,5 % Health og Wraith +0,5 % gear drops. En mob med en egenskab giver svaret på den: Boar og Golem +5 % Pierce, Spider og Bat +5 % Block. Bronze på Wolf giver altså +5 % Damage, som i Jacobs eksempel. XP, attack speed og Essence fra enkelte mobs er taget ud.
- **Sæt:** når alle tre mobs i en zone har samme trin, giver zonens sæt +2 % Damage og Health pr. trin. Sættet for hele World 1 følger det laveste trin blandt alle ni mobs og giver +3 % Damage og Health pr. trin. Det er det sværeste trofæ.
- **Bosser er ikke med** *(Jacobs indvending, 11. nov. 2026)*: de kan kun slås én gang, så der er intet at mestre, og de ville stå i guld med det samme. De tælles i `state.mastery.bosses` og kan komme tilbage som rigtig mastery, når en boss kan slås én gang pr. prestige.
- **Aktiviteter:** Merges (10, 50, 200, 500 giver +5 % Gold pr. trin) og Ascensions (1, 10, 30, 60 ascension levels på tværs af helte giver +2 % gear drops pr. trin; før kurven var det 1, 5, 15, 30 ascensions). Nye aktiviteter får deres egne trofæer ved at tilføje en definition i `src/core/mastery.ts`.
  - Ascensions-trofæet gav først Essence og så +2,5 % XP, men det lå oven i ascensionens egen XP-faktor, så samme handling gav XP to steder. Jacob valgte gear drops i stedet (19. nov. 2026). Tiderne i simulatoren flyttede sig ikke (The Warden efter 9 t 53 til 11 t 24 på tre seeds med mount).
- **Gear drops er en andel af chancen, ikke procentpoint** *(Jacobs spørgsmål 19. nov. 2026)*: grundchancen er 5 % pr. kill, og Fortune (+1 % pr. point, maks 5), Wraith-trofæet (+0,5 % pr. trin) og Ascensions-trofæet (+2 % pr. trin) lægges sammen og ganges på (`lootMult`). Alt fyldt op er +15 %, altså 5 % → 5,75 %. Double drop (op til 20 % chance for to items) ligger ved siden af.
  - **Teksten i spillet er "+2% gear drops" og ikke "loot chance"** (Claudes bud, Jacob har ikke set det endnu): +2 % af en chance kan læses som procentpoint, mens +2 % drops kun kan betyde 2 % flere. Zones viser mobbens faktiske chance med én decimal, fx "5.1%", så bonussen kan ses.
  - Åbent: Fortune er svag (fem points flytter chancen fra 5 % til 5,25 %, mens fem points i Might giver +25 % Damage).
- Bonusserne lægges sammen, de ganges ikke. Tællerne ligger for sig (`state.mastery`), så samlingen kan overleve en prestige.
- **To skærme under ét felt i menuen (Permanent)**, med en vælger øverst:
  - **Progress:** en lang liste med ét kort pr. trofæ (figuren i sine egne farver med en kant i trinnets farve, trin, prikker, bjælke mod næste trin og bonus nu og næste). Listen bliver længere, når zoner og aktiviteter låses op.
  - **Trophy board:** et samlet kort, lavet til at blive delt (fx på Reddit). Udtrykket er **"ramme med plade"** *(Jacobs valg 11. nov. 2026 efter fire bud og to runder af varianter)*: hver figur står i sine egne farver i et mørkt felt med en ramme i trinnets metal (træ er mat med årer, og bronze, sølv og guld har et blankt strøg) og en plade forneden med navn og trin. Øverst står sættet for World 1 med helten, derunder tre felter pr. zone med zonens sæt som et mærke ved navnet, og nederst merges og ascensions. Trofæer, man ikke har endnu, er stiplede felter med en mørk silhuet, og mobs i zoner, der ikke er åbnet, hedder "???". Rammer, tekst og former er almindeligt UI, så de står skarpt, og kun figurerne er pixel art i en hel skala. Kortet er ca. 695 px højt og kan være på én telefonskærm (målt på 390 × 844). Bonusserne står under kortet.
  - Trinnenes farver og metaller ligger som klasserne `.m0` til `.m4` i `theme.css`.
  - **Fravalgt undervejs:** en væg tegnet som ét lærred med hylder, mursten, skær og glimt (ikke skarp nok), runde mønter med figuren præget i (figurerne blev til silhuetter), et typografisk scorecard, og hele feltet i metallets farve (Jacobs favorit, men for meget). Buddene ligger i `art/trophy-bud.html` (kører kun fra udviklingsserveren: `?set=vitrine` og `?set=ramme` viser varianterne) og som billeder i `art/mockups/`.
- Et nyt trin giver en besked og et NEW-mærke på Mastery i menuen.

## Prøvet og fravalgt
- **Slot-maskine som meta-progression (prototype 01):** konceptet kunne ikke mærkes.
- **Plinko** (overbrugt), **magnetpendul, lyn og kædereaktion** (for obskurt) og **roulette.**
- **RNG-stats på gear og unikke relics:** vi vil have faste tiers og farming.
- **Alt på én skærm (prototype 02):** skal deles op i skærme.
- **Hurtig stat-fordeling i et ark ved Collect:** fjernet for nu, men måske en idé til senere.
- **Gear pr. helt med Equip/Unequip og stash-filtre (wireframen):** for meget administration. Erstattet af fælles gear-spor pr. slot.
- **Auto-merge:** ikke nødvendigt, fordi man merger sjældent.
- **Zoner med 10 floors, boss på floor 10 og reset til floor 1 ved død (wireframen):** erstattet af frit valgbare mobs pr. zone og en boss med indgangskrav.
- **Stat points, der fordeles ved hvert level (Strength, Vitality, Agility, Luck):** for mange klik, når der kommer flere helte. Fjernet 11. nov. 2026 og afløst af faste tal pr. level og traits ved ascension. **Kom tilbage 19. nov. 2026 som skill points** med Repeat last build, der løser klikkene.
- **Essence og traits (11. til 19. nov. 2026):** en ascension gav Essence efter level, (level − 10)² / 15, som købte traits, og al optjent Essence gav +2 % XP. Jacob ville have ascension enklere og valgene flyttet til hvert level. Afløst af skill points og ascension som en fast bonus.
- **Fælles ascension for alle helte (19. til 20. nov. 2026):** bonussen, kravet og breakpoints var fælles, mens hver helt ascendede for sig. Jacob ville have den adskilt, da Hero 2 skulle bygges. Nu er ascension heltens egen.
- **Ascension med et level-krav (19. til 20. nov. 2026):** hver ascension gav XP ×1,15 og +3 % Damage og Health og krævede Lv 14 og 5 levels mere for hver gang. Jacob fandt, at den havde for lav impact (man kom for langt uden), og at det altid var bedst at ascende, så snart man kunne. Afløst af et ascension level, der optjenes af al XP og indløses, når man vil.
- **Level-mærker på zoner og mobs (11. til 20. nov. 2026):** "Forest Lv 17–25" og "Bear Lv 21". Fjernet, fordi ascension afgør, hvor en helt kan stå. Reglen bag (XP efter level-forskel) er der stadig.
- **Én helt pr. zone (11. til 20. nov. 2026):** to helte måtte ikke farme samme zone. Droppet, før den blev bygget: heltene kan stå, hvor de vil.
- **Ét mount, som alle helte rider (16. til 20. nov. 2026):** nu har et mount én rytter og kan flyttes mellem heltene.
- **Overworld-kort som indgang til Zones (12. til 21. nov. 2026):** World 1 som en ø i pixel art, der kunne trækkes rundt, med et mærke pr. zone og bosserne stående på stien. Jacob fandt det svært at overskue, og det tog dårligt flere zoner. Afløst af en liste med ét kort pr. zone. Tegningen ligger stadig i `art/worldmap.ts`.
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
- Skill points og ascension: tallene (pr. point, kurvens grundpris og faktor, XP og Damage og Health pr. ascension level, breakpoints, Reset points) er første bud fra simulatoren, og Jacob har ikke spillet dem endnu. Se de åbne punkter under "Skill points og ascension".
- **Balance:** første runde er lavet 11. nov. 2026 (se "Balance" under den gældende retning). Tilbage står Jacobs egen fornemmelse efter at have spillet, loot chance over for merge-priser, og upgrades til tempoet (game speed, kortere pause mellem fjender), som ikke er bygget.
- Klasser til heltene, hvis det føles fladt, at de kun er farmere.
- Warden: endeligt navn.
- Milestones: hvilke milestones findes (fx bosser, Wardens, hero level, kills, højeste gear-tier), og hvad låser hver op?
- Currencies: navne, hvad premium currency bruges til, og hvilke mekanikker den anden currency fodrer. Skal mobs også give den løbende, når bosser kun giver den én gang?
- Hero 2 er bygget (20. nov. 2026). Åbent: om de to helte føles som kopier, til stances kommer (kun build, ascension, placering og Stag skiller dem), om navnet og dragten (Bryn, blå og petrol) skal blive, og hvad heltene skal lave uden for zonerne (mining, fishing).
- Auto-advance og pins på Battle.
- Grunde til at kigge forbi: loftet på offline-tid er 4 timer og skal kunne udvides (hvordan?), mærker for beslutninger, der venter, og senere lag med timere som Camps.
- Gold-shoppen: de næste sektioner (fx Gear og Mastery), og om mærket i menuen for upgrades, man har råd til, er for påtrængende.
- Tempo: hvor lang tid skal første boss, første world og første prestige tage?
- **Gear-design** (efter main loop): en komplet drop-struktur og faste gear-stats. Hovedstat pr. slot som faste tal er bygget (×1,5 pr. tier i stedet for fordobling). Tilbage står unikke buffs på bestemte tiers (fx T3, T5, T8), så der er grund til at farme en bestemt slot først. Merge-prisen skal vokse med tier (fx 3, 3, 4, 5, 6, 8, 10 …), så de første upgrades er hurtige, og det derefter går langsommere.
- Navne på zoner og items. Hvilke zoner dropper hvad, og skal højere tiers have ekstra effekter?
- Long-term: runs og farming må gerne blive lange, med parallelle lag at engagere sig i, mens heltene grinder. Alt skal køre offline (se `docs/02-design-v0-slot-machine.md`, afsnit 3b).

## Næste skridt
Hele loopet kan spilles: Battle, Heroes (overblik), Zones (vælg mob, bossforsøg) og Gear (merge). Banen er pixel art i baseline-stilen med hele World 1 tegnet (9 mobs, 3 bosser, The Warden og 3 biomes), og trin 1 og 2 af planen for en mere tilfredsstillende kamp er bygget (slag og drab med vægt, belønninger, der flyver hjem). Spillet gemmer sig selv og regner offline-tid (op til 4 timer), så det kan spilles over flere dage.

Prioriteten er, at main loop føles godt og er satisfying. Næste skridt:
1. **Jacob prøver den nye bane** og giver feedback på følelsen, grafikken og UI'et (hans UI-liste).
2. **Resten af UI'et**, før der kommer nye mekanikker. Farverne er skiftet til "Let + mørk". Tilbage står: Jacobs UI-liste skærm for skærm (Battle-kortet, Gear, Zones og Hero) og respons på handlinger (merge og Challenge får blink og hop som i banen).
3. **Trin 3 af kamp-planen:** crits er bygget (12. nov. 2026). Tilbage står kill streak og lyd, som er Jacobs valg.
4. **Bygget:** gem og offline-tid.
5. **Bygget:** Gold-shoppen.
6. **Trin 1 og 2 er bygget:** fjendernes egenskaber, Block, crit (nu som skills), Pierce på trofæerne og Enrage (se "Fjendernes egenskaber og kampens stats"). Stances venter på Hero 2.
7. **Bygget:** mounts og kister (se "Sjældne møder i banen").
8. **Bygget:** Bounties (se "Systemer på sigt"), bygget om 18. og 19. nov. 2026 med frit valg af perks og Hero 2 som belønning for 50 hentede bounties. Jacob skal mærke dem i starten og sige, om bosserne skal tunes op igen.
9. **Bygget:** Hero 2 (20. nov. 2026, se "Flere helte"), sammen med ascension pr. helt og Stag med én rytter, og samme dag ascension som et level, der optjenes af XP, med stærkere zoner og bosser. Jacob skal mærke to helte og den nye ascension. Derefter stances, hvis heltene føles som kopier, og aktiviteter uden for zonerne (mining, fishing), når de er designet.
10. **Gear-design i simulatoren:** buffs pr. tier, hovedstats og merge-priser.

Rækkefølge for arbejdet med helte (aftalt 11. nov. 2026, skridt 1 til 4 er bygget):
1. **Bygget:** faste stats pr. level og ny Heroes-skærm (stat points er fjernet).
2. **Bygget:** level pr. mob og XP efter level-forskel.
3. **Bygget:** gear som faste tal, og level ganger dem op.
4. **Bygget:** hero ascension med egen skærm. Bygget om 19. nov. 2026 til skill points og en fælles ascension, og 20. nov. til heltens egen ascension og til et level, der optjenes løbende.
5. **Bygget:** Hero 2 (20. nov. 2026). Kilden er 50 hentede bounties, og reglen om én helt pr. zone er droppet.
6. Account prestige, når den er designet.
7. **Første runde lavet:** balance pass (se "Balance"). Simulatoren styrer to helte (Hero 2 kommer af sig selv ved 50 hentede bounties, og `--solo` holder den væk).

Resten af UI'et (kort, menu, skærme) har wireframens former med banens farver på mørk bund. Kun banen og figurerne er pixel art.

Tempo med pladsholder-tallene (seed 1, én helt):
- **Besøg hver 2. min** (tre seeds, uden mount, efter anden balance-runde 16. nov. 2026): Lv 10 efter 10 til 12 min, Meadow boss 38 min til 1 t, første ascension ca. 2 t 20 til 2 t 45, Forest boss 3 t 10 til 3 t 25, Caves boss 12 t 50 til 13 t 30 og Warden 35 t 10 til 39 t 50.
- **Besøg hver 30. min** er ikke målt, siden Gold-shoppen kom. Før mastery og shop var det Meadow boss 2 t, Forest boss 5 t 30, Caves boss 18 t og Warden 47 t 30.
- Botten ascender, så snart et ascension level venter (`--redeem=3` venter på tre, `--redeem=stall` til helten ikke er steget i level i 15 minutter, `--stall`, og `--redeem=never` ascender aldrig), sætter points efter en fast prioritet (mest Might, så Vigor og crit), køber den billigste upgrade i shoppen (`--noshop` slår det fra) og grinder gear to ud af tre besøg, når en boss er for stærk. Kør fx `npm run sim -- 30 --every=120`. **Tallene i dette afsnit er fra før skill points** (19. nov. 2026). De nye står under "Skill points og ascension".
- **Med mounts** (samme runde, tre seeds): det første mount kom efter 40 min, 3 t 11 og 9 t 29, Forest boss faldt efter 2 t 05 til 3 t 20, Caves boss efter 7 t 15 til 10 t 45 og Warden efter 19 t 15 til 22 t 50.
- Botten sætter points efter en fast prioritet og lader derefter Repeat last build gøre resten. Jacob har ikke spillet det endnu.
