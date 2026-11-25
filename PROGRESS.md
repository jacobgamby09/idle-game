# Progress

En kort log over, hvad der er bygget i spillet, med det nyeste øverst. Den opdateres, hver gang noget nyt bliver tilføjet.
Begrundelser, målinger og åbne spørgsmål står i [CLAUDE.md](CLAUDE.md).

## Status lige nu

- **Senest tilføjet:** Abilities og Scrolls med egen skærm, og shoppens få, store trin (25. nov. 2026).
- **Online:** version 56 på [artifact-linket](https://claude.ai/artifact/DrjXv8fEELdfKxJWpJueHk).
- **Git:** seneste commit er "Trin 2: Abilities og Scrolls, shoppens store trin og Bounties på floor 10" (25. nov. 2026), pushet til GitHub.
- **Tests:** 231 består. `npm run check` og `npm run build` er grønne.

## Det kan spilles i dag

- **Endless Dungeon:** spillet starter her, rekorden er målestokken, og dens floors åbner systemerne.
- **Battle:** ét kort pr. helt med banen i pixel art, mob-ark og næste boss. Elites og Golden Mobs dukker op i banen, når de er købt.
- **World 1:** Meadow, Forest og Caves med ni mobs, tre bosser og The Warden. Kills på én mob åbner den næste.
- **Heroes:** to helte (Hero 2 fra floor 60), én ad gangen på skærmen, level med et loft, skill points, stjerner og ascension pr. helt.
- **Gear:** fire slots som spor med merge, fælles for alle helte.
- **Systemer:** Abilities med Scrolls, Gold-shop med engangskøb (Unlocks), Mastery med trophy board, Bounties med perks, mounts (Stag) og kister.
- **Rundt om:** gem og offline-tid, unlock-kort, Wiki, Stats og Options.

## Log

### 25. nov. 2026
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

- **Efter Trin 2:** Jacob spiller starten. Åbent er de første Scrolls (de kommer først med vogteren på floor 10), Bloodlust (botten vælger den aldrig) og dungeonens kurve (floor 100 falder tidligere med abilities).
- **Ascension:** måske sjældnere og større (målt 24. nov. 2026, ikke besluttet, parkeret).
- **Bounties:** belønningerne skal gentænkes, nu hvor Hero 2 er flyttet.
- **Mining:** en helt dedikeres, veins i tiers, og sin egen skade. Åbner på floor 70.
- **Fishing:** en helt dedikeres. Hører til World 2.
- **De ledige floors:** 40, 50, 80 og 90.
- **Account prestige.**
