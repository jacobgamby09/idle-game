# Brainstorm: Nye modes, lag og system-synergier

*23. november 2026. Udarbejdet sammen med Gemini som idébank til videre udvikling (World 1's ledige floors `30, 40, 50, 80, 90`, gentænkning af Bounties/Chests samt World 2 / Floor `100+`).*

Udgangspunktet er spillets nuværende tilstand i `C:\dev\idle-game` (Endless Dungeon som primær nordstjerne, ingen heling mellem floors frem mod Guardians, 2 helte fra Floor 60, Ascension pr. helt, Mastery, Bounties, Shop, Mounts og Chests).

---

## 1. Fem designprincipper for nye modes

1. **Bevar "hvem ejer hvilke stats":**
   Spillet har allerede en skarp ansvarsfordeling:
   * **Gear:** base Damage, Health, Attack speed, Armor
   * **Skill points:** Might, Vigor, Haste, Precision (crit %), Ferocity (crit mult), Fortune (drop %)
   * **Ascension (pr. helt):** XP-mult, Damage/Health/Armor-mult, Head start
   * **Mastery:** Pierce, Armor-mult og målrettede modtræk
   * **Shop (Gold):** tempo (Stride, Recovery, Rest), Gold, små Damage/Health, Treasure (Scout, Haul, Tracker)
   * **Bounties (Marks):** Boss damage, Double drop, Offline cap, Gilded, Swaps, Fourth slot, Lure
   * **Mounts:** Gallop (walk speed), Charge (første slag), Bond (power)

   *Hvert nyt mode bør eje sin egen uudnyttede niche* (fx combat sustain/procs, gear tempering, kryds-synergi eller regelændringer) frem for blot at være endnu en `+10 % Damage`-knap.

2. **Respektér todelingen før og efter Floor 60:**
   * **Floor 1–59 (1 helt):** Nye modes bør være **selvstændige** (kører uden helt) eller korte, valgfrie afstikkere — ellers går main progression i stå.
   * **Floor 60+ (2+ helte):** Indfør **hero-dedikerede modes**, så spilleren hele tiden har *flere attraktive opgaver end helte*. Det underskud skaber meningsfuld prioritering.

3. **80/20-reglen for Idle vs. Aktiv:**
   * En check-in-spiller (2–3 gange dagligt) skal altid få ~80 % af max-effektivitet, 100 % offline, uden straf.
   * En aktiv min-maxer skal kunne hente 20–30 % ekstra edge gennem **presets, timing, kortere risikoruter eller overclocking** — ikke gennem meningsløs klikken.

4. **Kryds-synergi ("IOM/CIFI-netværket"):**
   Hvert nyt mode skal helst påvirke *mindst ét andet mode* ud over Endless Dungeon (fx Mining → Gear Tempering + Sigils; Bounties → Chests → Ores/Sigils; Mounts → Expeditions).

5. **Skift "hjerne-type" mellem nabo-unlocks:**
   Varier oplevelsen hen over unlock-stigen: tal/opgraderinger → kamp-taktik → spatialt puslespil → ressource-prioritering → klimaks-raid.

---

## 2. Forslag til samlet Floor-roadmap (World 1 & overgang til World 2)

| Floor | Unlock | Type | Hvad det ejer / rolle i spillet |
| :--- | :--- | :--- | :--- |
| **2** | **Shop** *(bygget)* | Core | Gold-sink, tempo og Treasure |
| **5** | **Bounties** *(bygget)* | Core / Mål | Retning, Marks, Perks — **+ opgraderer Chests via milestones** |
| **10** | **Mastery** *(bygget)* | Permanent samling | Trophies, Pierce og modtræk mod traits |
| **20** | **Ascension** *(bygget)* | Prestige lag 1 | Individuel helte-skalering og gratis respec |
| **30** | **Stances** *(foreslået)* | Taktisk valg | Aktivt modspil mod traits + *Leech/Steady* til Dungeon-udholdenhed |
| **40** | **The Crucible / Alchemy** *(foreslået)* | Selvstændigt mode | Realtids-brygning; ejer **Combat Procs & Sustain** |
| **50** | **Keystones** *(eller Rune Grid)* *(foreslået)* | Build-lag / Loadout | 1 udskifteligt Keystone-slot pr. helt (fra Dungeon, Chests, Mining, Mastery) |
| **60** | **Hero 2 (Bryn)** *(bygget)* | Stor milepæl | Åbner parallel prioritering |
| **70** | **Mining** *(planlagt)* | Hero-dedikeret | Veins i tiers; ejer **Gear Tempering** og Ores |
| **80** | **Expeditions** *(eller Trials)* *(foreslået)* | Hero-dedikeret *(eller taktisk)* | Skaber 3-vejs prioritering med 2 helte + ny brug af Mounts |
| **90** | **Rift Raid** *(foreslået)* | Multi-hero klimaks | Aric + Bryn kæmper **sammen** på én bane |
| **100** | **World 1 Mastered → World 2** | Meta-skifte | Account Prestige / Echoes, Fishing, Excavation, Observatory |

---

## 3. Bounties + Chests: Sammenkoblet opgraderingsspor

*Kontekst:* Nu hvor Hero 2 er flyttet fra 50 hentede bounties til Floor 60, mangler Bounties en ny, langtidsholdbar gulerod. Samtidig har `CHESTS` i `src/core/data.ts` allerede en datadrevet loot-tabel, som i dag kun indeholder `Wooden Chest → Gold`.

### Koncept: Bounty Milestones opgraderer Chest-økosystemet
Antal hentede bounties i alt (permanent tæller) låser trin for trin op for nye kiste-tiers og funktioner i banen — og binder dermed **Bounties, Battle-møder og alle nye modes** sammen:

| Hentede Bounties | Milestone-unlock | Effekt |
| :--- | :--- | :--- |
| **10** | **Iron Chest** | Ny kiste-type i banen. Kan indeholde **Gold**, **1–2 Marks** eller et **garanteret Gear-drop** fra den mob, helten står på. |
| **25** | **Chest Streak / Finder's Eye** | Pity-timer eller lille opgraderingschance: en Wooden Chest har 15 % chance for at opgradere til Iron Chest ved åbning. |
| **50** | **Gilded Chest** | Sjælden kiste-type. Kan indeholde **dobbelte Gear-drops**, større bunker **Marks** samt ressourcer fra åbne modes (**Ores**, **Sigils**, **Essens**). |
| **85** | **Bounty Cache (QoL)** | Hver bounty-plads kan nu gemme +1 færdig opgave i buffer, hvis man er offline (mindsker spild ved lange fravær). |
| **125** | **Relic / Mythic Chest** | Ultrajælden kiste. Kan give **+1 Mount level** (eller Mount-snacks), sjældne **High-tier Sigils** eller **Rift Keys**. |

### Hvorfor det passer perfekt ind i koden
* `LootEntry` i `src/core/data.ts` skal blot udvides med nye reward-typer (`marks`, `gear`, `ore`, `sigil` osv.), efterhånden som nye modes bygges.
* Shop-upgrades som **Scout** (chest chance) og **Haul** (chest reward) bliver automatisk mere spændende i mid- og endgame!
* Bounties forbliver relevante langt ind i World 2 uden at give magt-inflation på de samme gamle stats.

---

## 4. Selvstændige modes (kræver ingen helt)

### A. Stances *(Floor 30)*
Bygger videre på den eksisterende plan (*Heavy, Guarded, Frenzy*), men udnytter at Endless Dungeon ikke har heling mellem floors:
* **Heavy:** Højere skade pr. slag, lavere attack speed *(mod Armor)*.
* **Guarded:** Højere Armor, lavere skade *(mod Swift)*.
* **Frenzy:** Højere attack speed, lavere Health *(mod Regen / hurtig farm)*.
* **Leech / Steady *(ny)*:** Heler en lille andel af skade eller max HP ved kill, men lavere skade *(bygget til de 10 dungeon-floors på ét liv)*.
* *Idle vs. Aktiv:* Idle-spilleren vælger én standard-stance; aktiv spiller skifter Stance før bosser, Guardians og hårde traits.

### B. The Crucible / Alchemy *(Floor 40 — ejer Combat Procs & Sustain)*
En autonom bryggeri-skærm uden helte, der kører i realtid (100 % offline) og bruger Gold + små materialer fra mobs/chests til at brygge aktive **Tonics / Oils** (starter med 1 aktiv slot, senere 2–3):
* **Leech Oil:** Giver lifesteal pr. slag (stor værdi i Endless Dungeon).
* **Wound Poison:** Reducerer fjendens `Regen` med 30–60 %.
* **Overkill / Cleave:** Overskudsskade fra et dræbende slag (især med Mounts *Charge*!) føres videre til næste fjende/floor.
* **Treasure Brew:** Øger chancen for højere Chest-tiers.
* *Idle vs. Aktiv:* Auto-brew på én favorit-tonic til 24/7 idle; aktiv spiller blander special-bryg op til et Dungeon- eller Warden-push.

### C. Rune Grid / Sigil Board *(Floor 50 — spatialt puslespil)*
Et minimalistisk gitter (3×3 i World 1, vokser til 4×4 og 5×5 senere). **Sigils** findes fra Dungeon Guardians, Gilded Chests og Mining.
* **Nabo-mekanikker:**
  * *Amplifier:* +35 % effekt til vandrette/lodrette naboer.
  * *Hermit:* Fordobles, hvis den rører mindst ét tomt felt.
  * *Aegis Conduit:* Konverterer 10 % af heltens Armor til flad Damage.
  * *Vein Link:* +20 % Mining Speed pr. tilstødende rød Sigil.
* *Idle vs. Aktiv:* Ét godt allround-board fungerer fint passivt; min-maxere får 2–3 gemte **presets** (*Farm*, *Dungeon Push*, *Mining*).

### D. Trials / Iron Runs *(Alternativ til Floor 50 eller 80 — ejer Regelændringer)*
Korte, valgfrie Dungeon-runs med særregler (*No Shield*, *Double Regen*, *No Ascension Power*, *Single Skill Only*).
* **Belønning = permanente regelændringer** (ikke flade +10 %-stats):
  * *"Merge-rabat: −1 item på merges fra T3 og op."*
  * *"Start hvert Dungeon-forsøg med Charge aktiv på hvert floor."*
  * *"En helt, der ascender, må selv vælge start-zone i stedet for Slime."*
  * *"Guardians kan nu også droppe Sigils / Rift Keys."*

### E. The Observatory / Alignments *(World 2 — realtid + roterende "vejr")*
Langsigtet realtids-kanalisering (1–24 timer, 100 % offline — *The Tower Labs*-rytme) kombineret med en **Alignment**, der roterer hver 8. eller 12. time (fx *"Iron Tide: 2× Mining"*, *"Blood Moon: 2× Mastery kills"*, *"Golden Hour: 2× Chest chance"*).
* *Idle vs. Aktiv:* Permanente noder kører offline for alle; aktive spillere surfer på dagens Alignment ved at flytte helte derefter.

---

## 5. Hero-dedikerede modes (fra Floor 60+)

### F. Mining *(Floor 70 — ejer Gear Tempering & Ores)*
En helt dedikeres til at bryde **Veins i tiers** med sin egen **Mining Damage** (hvor højere veins har hårdhed/armor).
* **Hvad Ores driver:**
  1. **Gear Tempering:** Små, glidende permanente forbedringer på hvert af de 4 gear-slots — giver konstant fremdrift i de lange stræk mellem dyre merges (`12 → 18 → 27 → 40 → 60 items`).
  2. **Crafting/opgradering** af Sigils (Rune Grid) og Catalysts (Alchemy).
* *Idle vs. Aktiv:* Stabil offline-mining mod valgt vein. Aktiv edge: opsamlede **Seismic Charges / Drills** eller kortvarige **Rich Veins**, der giver ×2–3 udbytte ved aktivt valg.

### G. Expeditions / Scouting *(Floor 80 — skaber 3-vejs prioritering med 2 helte)*
Send en helt ud på en rute i en åben zone i **30 min, 2 timer eller 8 timer**. Belønninger: **Relic Chests, Sigils, Blueprints eller Mount-træning**.
* **Mount-synergi:** Et Mount har én rytter — hvis *Gallop* også skærer 25–40 % af Expedition-tiden, opstår et fedt valg: *skal Stag sidde på min farmer, min dungeon-pusher eller min scout?*
* *Idle vs. Aktiv:* 8-timers ruten er skabt til natten over; 30-min ruten giver ~20–25 % højere udbytte pr. time til den aktive spiller.

### H. The Training Yard / Sparring *(Alternativ hero-mode)*
Helten sparrer mod specialiserede konstruktioner (*Armor Dummy, Swift Dummy, Endurance Dummy*). Giver hverken Gold eller Gear nu, men bygger permanent **Stance Proficiency** eller låser passive bonusser til ATB-kampen. Klassisk *"ofre kortsigtet farm for langsigtet styrke"*-valg.

### I. Fishing *(World 2 — bevidst anderledes end Mining)*
Undgå at gøre Fishing til "Mining med fisk". Hvor Mining er stabilt grind mod hårdhed, er Fishing **Agn + Samling + Sjældne fangster**:
* Vælg **Bait** (fra Alchemy/Bounties/Mining) for at targete bestemte fiskearter i forskellige vande.
* Første fangst af en art — og senere sjældne **Trophy Fish** — giver unikke permanente buffs (*+2 timer offline cap*, *"Mount Bond gælder 50 % for alle helte"*, *"+1 % Double Strike"*) samt **Mount-snacks** til at levle Mounts.

### J. Excavation / The Dig *(World 2 — lokal prestige-mode)*
En helt graver i et lagdelt tempel med sit eget lille opgraderingstræ og en **lokal prestige-knap** (*Collapse the Dig*), der kan nulstilles hver 2.–6. time uden at røre Endless Dungeon, helte eller zoner. Holder spillet levende med hurtige resets, når hovedspillets progression bliver langsommere i World 2 (samme rolle som *Archaeology* i IOM).

---

## 6. Klimaks- og Meta-modes

### K. Rift Raid *(Floor 90 — samler alle helte på én bane)*
En periodisk kamp (fx 1–2 gange dagligt eller med **Rift Keys** fra Chests/Guardians), hvor **alle dine helte kæmper samtidig** på én bane i 60 sekunder mod en enorm boss.
* **To belønningsspor:**
  1. *Total akkumuleret skade* (permanent milepæl-skala — intet forsøg er nogensinde spildt).
  2. *Højeste enkelt-forsøg* (sætter din Raid Rank / passive indkomst).
* *Idle vs. Aktiv:* Kører fint 100 % automatisk; aktiv spiller kan time en fælles **Sync Strike** når begge heltes angrebsbjælker er fulde samtidig (~15–20 % ekstra burst).

### L. Account Prestige & "Echoes" *(World 1 → World 2)*
Når man på et tidspunkt laver en større konto-prestige (World 1 → World 2):
* **Echoes:** Før nulstillingen kan du gemme et **Echo** (et skygge-snapshot af én af dine helte), som automatisk passer én gammel World 1-opgave på fx 25–35 % kraft (fx Mining Tier 1 eller Mastery-farm i Meadow), mens dine rigtige helte tager hul på World 2.
* Giver en stærk følelse af at vokse fra det gamle grind (ligesom automation-skifterne i USI og CIFI).

---

## 7. Valgt retning for Hero Ascension: Level Cap + Permanent Skill Star (★)

*Besluttet og simuleret 23. november 2026 som afløser for den skjulte `ascXp`-kurve.*

### Kerneidé
Fjern den separate `ascXp`-konto og de to slags "levels". En helt har kun **ét Level**, men med et synligt **Level Cap** (fx `Lv 12/16`).

* **Start-cap & kurve:** Starter på **Lv 16** (giver luft til Floor 20 Guardian uden softlock), hopper til **Lv 20** ved første Ascension og stiger derefter `+5` pr. trin (`16 → 20 → 25 → 30 … → 60`, ca. 9 ascensions i World 1).
* **Når cap nås:** Helten stopper med at levle. Vi starter **uden Overcharge** (simuleringen viste, at selv ved besøg hver halve time falder The Warden på ~8 t 42 – 11 t 12, fordi Gold, Gear, Mastery, Bounties, Chests og Mounts fortsætter 100 %). Overcharge kan evt. komme senere som Bounty-perk.
* **Ved Ascension (pr. helt):**
  * Level nulstilles til `1`, almindelige skill points nulstilles (`Repeat last build` fylder dem ind igen), og helten sendes tilbage til worldens første mob.
  * Fast **Ascension-løft:** ca. **×1,15** styrke og **+60 %** (eller `+40 %`) XP pr. trin.
  * **+1 permanent Ascension Point (`★`)**, som spilleren frit placerer på én åben skill på den helt (efter nye skills på trinnet er åbnet, så Asc 1-stjernen kan sættes direkte i *Precision*).
* **Regler for `★` (rækkefølge, ikke udelukkelse):**
  1. **Ingen respec af `★` nødvendig:** Hver skill har et stjerne-loft (anbefalet **maks 3 `★` pr. skill i World 1**, udvides i World 2). Så kan man ikke bare dumpe alle 9 stjerner i Might, og valget bliver udelukkende *rækkefølgen* — ingen kan bricke deres helt.
  2. **Permanent bund:** Stjernen nulstilles aldrig og overflødiggør *Head start*. Tæller som **2 normale points** på Might, Vigor, Haste, Precision og Ferocity — og **+10 % gear drops** (eget tal) på Fortune.
  3. **Hæver skillens max-loft:** `+3 max` på Might, Vigor og Ferocity; **`+1 max`** på Haste, Precision og Fortune (så fart, crit og drop chance ikke løber løbsk). Løser samtidig loftet på 50 skill-pladser.
* **Hvornår skills åbner:** *Precision* ved Asc 1, *Ferocity* ved Asc 2, *Fortune* ved Asc 4.
* **Bevidst fravalgt for nu:** Ingen *Overcharge* og ingen *Trial Guardian*-kamp (Zone Bosses, Warden og Dungeon Guardians er rigeligt).

---

## 8. Langsigtet Hero-dybde uden bricking (flere års progression)

*Grundfilosofi (23. nov. 2026):* Spillet skal kunne spilles i **år**, men uden låste klasser eller uoprettelige valg, der kan "bricke" en helt i forhold til metaen.

### A. Activity XP som "Soft-Class"-system (Melvor-modellen)
Alle modes, hvor man allokerer en helt (Zones/Hunting, Endless Dungeon, Mining, Fishing, Expeditions), får deres egen **Activity XP** + talent-noder eller milestone-bonusser:
* **Account-delt (hvad der er åbent):** Hvilke veins, fiskevande og opskrifter der er låst op, gælder hele kontoen (så nye helte i World 2 ikke sidder fast i låste områder).
* **Hero-bestemt (soft-class specialisering):** Hver helts eget **Activity Level** og dens bonusser/talenter i den aktivitet. Jo mere Bryn miner, jo bedre miner bliver hun; jo mere Aric delver, jo bedre Dungeon-pusher bliver han. Intet låses ude — man kan altid skifte fokus (evt. med lille catch-up-bonus langt under kontoens højeste level).

### B. Tier 2 Skills pr. World
Hver ny World åbner nye **Tier 2-skills** på heltens skill-skærm (som også kan få `★`), fx:
* *Leech* (sustain i Endless Dungeon), *Execute* (ekstra skade under 25 % HP mod Enrage-bosser), *Thorns* eller *Overdrive* (crit over loftet → crit damage).

### C. Keystones (udskiftelige regelændrere på tværs af modes)
Giver følelsen af klasser og specialiserede builds, men fungerer som **frit skiftbare loadouts** — nul bricking!
* **Samlingen er Account-delt** (vokser fra ~10–15 i World 1 til 50+ over Worlds).
* **Slots pr. helt:** Fx **1 slot** låst op ved Floor 50 → **2 slots** i World 2 → **3 slots** i World 3.
* **Frit skift** mellem kampe. Overvej reglen **"unik pr. helt"** (ligesom Mounts har én rytter), så Aric og Bryn automatisk bruger forskellige Keystones.
* **Kilder (binder spillet sammen):** Endless Dungeon Guardians, **Iron / Gilded / Relic Chests** (via Bounty Milestones), dybe Mining-veins og Mastery-sets.

| Kategori | Keystone-eksempler | Effekt |
| :--- | :--- | :--- |
| **Zone Farming** | *Momentum Strike* / *Double Tally* | Drab starter næste kamp med 50 % ATB / 20 % chance for at 1 drab tæller som 2 mod Mastery & bosser |
| **Chests** | *Treasure Hunter* / *Loaded Lock* | +50 % Chest chance (−15 % XP) / Kister ruller én ekstra gang i loot-tabellen |
| **Mining** | *Deep Fracture* / *Gem Seeker* | Hvert 5. sving gør 3× Mining Damage / −15 % alm. ore, men 2× sjældne krystaller/drops |
| **Dungeon / Boss** | *Relentless* / *Overkill Echo* / *Iron Thorns* | +4 % skade pr. slag mod samme fjende / 50 % overskudsskade rammer næste fjende / Armor-blocks reflekterer skade |

---

## 9. Ubesatte stat-nicher & åbne spørgsmål til næste runde

### Ubesatte mekaniske nicher (godt brændstof til nye modes)
* **Combat Sustain:** Lifesteal / Leech, Shielding/Barrier pr. kamp *(enormt relevant pga. Endless Dungeon uden heling)*.
* **Combat Procs:** Overkill/Cleave, Double Strike, Execute (ekstra skade under 25 % HP), Wound (anti-regen), Thorns.
* **Merge-støtte:** Gear Tempering mellem de store merges (`12, 18, 27, 40...`), eller sjældne merge-rabatter.
* **Party-synergi:** Bonusser der kun aktiveres, når dine helte samarbejder eller udfylder forskellige roller.

### Åbne spørgsmål
1. Hvilke 2–3 modes skal fylde hullerne i World 1 (`Floor 30, 40, 50, 80, 90`) — og hvor mange modes skal World 1 højst have, før tempoet føles overfyldt?
2. Hvordan skal **Account Prestige** spille sammen med **Hero Ascension** — skal Account Prestige nulstille Gear og Ascension mod en ny World-valuta, eller skal Gear overleve begge dele?
3. Skal **Bounty Milestones → Chest-opgraderinger** starte allerede i World 1 (fx Iron Chest ved 10–15 bounties og Gilded Chest ved 50)?
