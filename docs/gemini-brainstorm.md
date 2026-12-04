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

## 3. Signatur-system: The Chest & Shards *(vores "Bomb System")*

*Udviklet 25. november 2026 som spillets originale nøglesten og røde tråd — vores svar på Idle Obelisk Miners Bomb-system, bygget på "RNG man selv former" og aktiv åbnings-dopamin.*

### Kerne-loopet
1. **Indsamling efter tid (passivt & offline):** Én fælles kiste-timer (starter på **1 kiste pr. 15 min**, men første kiste allerede efter ~2,5 min; Shop's `Scout` skærer timeren ned mod ~7,5 min). Når timeren er klar, møder helten en kiste i banen, som lægges på **Chest-lageret** (starter på **10 pladser**, +2 pr. Chest Level).
2. **Rarity rulles ved fund (`Normal / Rare / Epic / Legendary / Mythic`):**
   * Hver kiste har sin egen synlige rarity, farve, pixel-art og multiplikator (fx `×1`, `×1,75`, `×3`, `×6`, `×12`) allerede når den findes — så *While you were away* og Chest-lageret straks skaber forventning (*"1 Legendary Chest waiting!"*).
   * Lageret vises som **5 kompakte rarity-faner** (`Normal ×6`, `Rare ×2`, `Epic ×1`, `Legendary ×0`, `Mythic ×0`).
3. **Sammensæt din kiste (Shard Slots) & Aktiv åbning:**
   * Du vælger hvilken rarity på lageret du vil åbne, sætter dine ønskede **Shards** i kistens slots (**Lv 1:** 2 slots · **Lv 5:** 3 · **Lv 12:** 4) og åbner enkeltvis (`Open`) eller samlet for den valgte rarity (`Open All`).
   * **Taktisk valg:** Brug billige `Chest XP + Gold`-shards på *Normal Chests*, og gem dine sjældne `Scroll + Echo + Gear`-shards til *Epic / Legendary / Mythic Chests*!
   * **Ekstra overraskelse under åbning:** Ud over `Echo Shard`-chains har enhver kiste en lille chance (~5 %) for at **"Upgrade!"** ét trin op lige før låget springer op (*Rare → EPIC!*), og animationens tyngde skalerer med kistens rarity (hurtig Normal, tung og dramatisk Legendary/Mythic).
4. **Offline overflow & QoL-perks:**
   * Hvis lageret er fuldt, auto-åbner kister *ikke* — de giver kun et lille dryp af Chest XP (ca. **20–25 % af basis**), så fuldt lager forbliver en stærk check-in-gulerod.
   * **QoL-perk (købes senere, fx via Bounties/Marks — ligesom Auto-Merge):** *"Keep Best Chests"* — en ny sjælden kiste på fuldt lager skubber automatisk din laveste kiste ud til overflow, så en Mythic aldrig går tabt.

### Consumable Stacking Shards & Smooth Inventory UI
* **Klassisk Shard Inventory-gitter:** Et rent gitter (fx 4 kolonner) over alle spillets Shards:
  * **Uopdagede Shards** vises *greyed out* (skaber samletrang).
  * **Fundne Shards** viser pixel-ikon, stack-antal (`×12`), **rammefarve efter Shard Tier/Rank** (spillets `--t1` til `--t5`-farver) og tydelig markering hvis den sidder i et aktivt slot.
  * **Overlay / Bottom-sheet ved tryk:** Viser ikon, navn, Rank/Tier, beskrivelse, drop-kilde, **`Equip / Remove`**-knap samt **Upgrade/Infuse**-sektion med præcise krav til næste Rank.
* **Forbrug pr. kiste:** Hvert slot husker sin valgte Shard-type og forbruger **1 stk.** fra stacken ved åbning (springes over ved 0). En tom kiste giver stadig lidt basis-Gold + basis-Chest XP.
* **Hvor RNG'en lever:** (1) Kistens **Rarity** ved fund (`Normal → Mythic`), (2) **Farming af Shards** i verdenen, (3) **~5 % Upgrade-flash** og **Echo/Mimic**-kæder ved åbning.

### To typer Shards (alle indsatte slots aktiveres samtidig)

**A. Reward Shards *(hvad der kommer ud)***
* **Chest XP Shard:** Giver XP til selve kisten → **kerne-dilemmaet:** ofrer du et dyrebart slot på at levle kisten op til flere slots og bedre rarity-chancer, eller tager du ressourcer nu?
* **Gold Shard:** En stor bunke Gold (skalerer med højeste zone/floor + Shop `Haul`).
* **Scroll Shard:** Giver Scrolls til Abilities (afløser rå Scrolls fra kister & Elites).
* **Gear Shard:** Giver et gear-drop fra den mob, den valgte helt står på (bevarer mob-valget efter gear-slot!).
* **Hero XP Shard:** Giver XP svarende til et antal kills på heltens mob med `xpMult` (dobbelt værd lige efter Ascension / på Hero 2!).
* **Hunter / Tally Shard:** Tæller som kills mod boss-krav og Mastery.
* *(Fremtidige modes tilføjer egne Shards: **Marks Shard**, **Ore Shard**, **Vein Surge Shard**, **Bait Shard**, **Mount Shard** …)*

**B. Modifier / Catalyst Shards *(synergi-puslespillet — IOM Bomb-viben)***
* **Echo Shard** *(D20-vibe)*: `20–25 %` chance for at kisten **genåbner sig selv gratis** (kan *chaine* `×2! ×3! ×4!` uden at bruge ekstra Shards!).
* **Amplifier Shard:** Alle øvrige Shards i kisten giver **+40–50 % mere**, men optager et slot.
* **Vault Shard** *(Battery Bomb-vibe)*: Giver intet loot nu, men **hver åbnet kiste hæver permanent kontoens Max Chest Cap eller Chest-kraft med +0,1 % for evigt**.
* **Gilded / Luck Shard:** Hæver chancen for den lille "Upgrade!"-flash ved åbning (*Rare → Epic → Legendary → Mythic*).
* **Mimic Shard:** Chance for at spawne en **Mimic-kamp** ved åbning — sejr giver `5×` kistens udbytte.

### Opgradering af kisten vs. opgradering af Shards (Cross-Mode lim!)
Systemet har **to adskilte vækstspor**, der binder hele spillet sammen over år:

1. **Chest Level (drevet af `Chest XP Shard`):**
   * Låser op for flere **Shard Slots** (`2 → 3 → 4 → 5 → 6`).
   * Øger **Max Chest Storage** (`10`, +2 pr. level).
   * Hæver **chancen for sjældne kister** (*Rare, Epic, Legendary, Mythic*) i takt med niveauet!
2. **Shard Rank / Infusion (eget opgraderingslag med Cross-Mode ressourcer!):**
   Hver Shard-type har sin egen permanente **Rank (`Rank 1 → 10+`)**, vist som rammefarve i Shard-gitteret, som løftes ved at kombinere **ofrede Shards** + ressourcer fra **flere forskellige modes**:
   * *Rank 1 → 2 (World 1 tidligt):* **Gold + ofr X stk. af selve Sharden** *(kortsigtet brug vs. langsigtet opgradering!)*.
   * *Rank 2 → 3 (World 1 midt):* **Marks (Bounties) + Scrolls / Mastery-milepæl**.
   * *Rank 3 → 4 (Floor 70+):* **Ores fra Mining**!
   * *Rank 4 → 5 (World 2):* **Ressourcer fra Fishing** + Dungeon-materialer!
   * *Bonus-lag (Socket Resonance ved Rank 3/5):* Høje Ranks låser **par-synergier** op — fx *"Scroll Shard (Rank 3) + Gold Shard i samme kiste → +25 % ekstra Scroll"*, eller *"Gear Shard + Echo Shard → Echo-åbninger kan rulle +1 Gear Tier"*.

### Samspil med Bounties & Shop
* **Bounty Perks / Milestones:** Låser op for QoL-perks som **"Keep Best Chests"** (sjældne kister skubber Normal ud på fuldt lager) og **Auto-Merge**, samt sjældne Shards (*Echo*, *Marks*).
* **Shop (`Treasure`):** `Scout` forkorter kiste-timeren (15 min → 7,5 min) og `Haul` ganger kiste-udbyttet op.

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

## 9. Ny samlet helhedsplan (27. nov. 2026): Dungeons, Booster Packs, Companions & Gear Slot Tiers

*Fokus: Ægte Chase Loot-dopamin, nul loadout-jonglering og høj originalitet (aldrig 1:1 kopier af IOM).*

### A. Adskillelse: Endless Dungeon (ED) vs. Zone Dungeons
* **Endless Dungeon (ED) → Rene 1-til-1 Boss Encounters:** Hurtige 15–20 sek. boss-kampe (20 Floors i World 1 → uendeligt i World 2+), som styrer system-unlocks og engangsbelønninger.
* **Zone Dungeons (Keys + Tiers + Auto-Repeat):**
  * Tre faste 6-kamps Dungeons i World 1: **Sunken Crypt** (Meadow), **Hollow Grove** (Forest), **Wyrm's Vault** (Caves).
  * **World 1 Keys:** Stacker rent, droppes i alle World 1-zoner (høj chance fra Elites) og virker til alle tre World 1 Dungeons. **Forbruges kun ved sejr.**
  * **Tiers (`Tier 1 → Tier 2 → Tier 3`):** Låses op ved X klarede runs. Højere Tier = ekstra trait, stærkere basis-loot og nye Chase Drops på Loot Tablen.
  * **Auto-Repeat (online & offline):** En helt kører automatisk run efter run, så længe der er Keys — falder tilbage til sin mob, når Keys løber tør eller ved død. (Perfekt med Hero 2: Aric farmer Keys, Bryn kører Auto-Dungeon!).
  * **Afsluttet World-design (fremadrettet progression):** Hver Dungeons Loot Table er fast, når den åbner — nye modes i senere Worlds (fx Fishing i World 2) får deres egne drops i **World 2's** Dungeons, så man rent kan gøre sig 100 % færdig med World 1 og rykke videre uden at skulle tilbage.

### B. Booster Pack Cards *(100 % passiv samling — nul deck-jonglering!)*
* **Struktur:** **30 World 1-kort** fordelt på **3 Sets à 10 kort** (fx *Meadow*, *Forest*, *Caves*), hver med blanding af **Common, Rare, Epic og 1–2 Legendary**. Nye Worlds tilføjer 3 nye Sets à 10 kort.
* **To belønningslag:**
  1. Hvert enkelt fundet kort giver en fast passiv bonus (levler op via duplikater).
  2. **Set Bonus** ved fx `5/10` og **`10/10`** fuldendt sæt!
* **Hvor Booster Packs kommer fra:** Købes for in-game currency (fx *Dungeon Tokens/Crests* fra Zone Dungeons, ED & Bounties — *aldrig* rigtige penge!) **og/eller** dropper direkte som **Zone Set Packs** fra hver Zone Dungeon (*Sunken Crypt → Meadow Packs*, *Hollow Grove → Forest Packs*, *Wyrm's Vault → Caves Packs*!).
* **Ingen Card Dust / crafting af Legendaries:** Sjældne og Legendary kort skal **trækkes i Booster Packs** for at bevare ægte spænding og samlerværdi (duplikater levler blot eksisterende kort op).
* **Samlet `Collection`-skærm (besluttet 28. nov. 2026):** Når Sprint 2 (Cards) bygges, samler vi spillets passive skatte under én **Collection**-skærm med faner — bl.a. **Cards** og **Relics** (alle Dungeon Relics på tværs af Dungeons samlet ét sted med pixel-art ikoner, level `Lv X/5` og samlet bonus, så *Dungeons* kun er stedet man skaffer dem, mens *Collection* er skattekammeret hvor man ser alt man ejer).

### C. Fysiske Companions / Pets *(deltager i Combat, Mining, Fishing m.m.)*
* Ultra-sjældne Chase Drops fra Dungeons, Mining, Fishing og Chests (`1 Companion pr. helt`, frit skift).
* Dukker **fysisk op** i pixel-art banen eller aktiviteten med én synlig, aktiv handling (fx *Crypt Hound* bider & påfører Wound + Key-bonus; *Pebble Golem* svinger ekstra hakke i Mining / blokerer 1. slag i kamp; *Ember Wisp* forkorter Ability CD ved crits).
* Udvikler sig gennem Bond XP + snacks/foder fra bl.a. Fishing i World 2.

### D. Mining → Gear Slot Tiers + Nye Slots + Gear Gems *(100 % Account-delt — nul helte-jonglering!)*
* **Gear Item Tier (`T1 → T10+`):** Som nu (grund-stats via farming og merges).
* **Gear Slot Tier (opgraderes med Mining Bars):** Basic (maks T5 gear) → Iron (åbner T6–T7 + Gem Socket 1) → Steel (T8–T9) → Mythril (T10+ + Gem Socket 2). Hvert slot får desuden sin egen sekundære bonus (*Pierce, Sustain, Ability CDR, Thorns*).
* **Nye Gear Slots (Rings, Boots, Helmet):** Smedes op via Mining Bars (+ evt. Dungeon Blueprints).
* **Gear Gems:** Sjældne Chase Drops fra Mining, der merges (`3× → næste tier`) og frit sættes i dine delte Gear Sockets.

### E. Loadout-disciplin (holder spillet overskueligt!)
* **100 % passivt / account-delt (nul jonglering):** Cards, Gear, Gear Slot Tiers, Gems, Mastery, Relics.
* **Pr. helt (overskueligt & sjovt):** Abilities (1–3 slots), 1 Keystone og 1 Companion/Mount.

---

## 10. Ubesatte stat-nicher & åbne spørgsmål til næste runde

### Ubesatte mekaniske nicher (godt brændstof til nye modes)
* **Combat Sustain:** Lifesteal / Leech, Shielding/Barrier pr. kamp *(enormt relevant pga. Endless Dungeon uden heling)*.
* **Combat Procs:** Overkill/Cleave, Double Strike, Execute (ekstra skade under 25 % HP), Wound (anti-regen), Thorns.
* **Merge-støtte:** Gear Tempering mellem de store merges (`12, 18, 27, 40...`), eller sjældne merge-rabatter.
* **Party-synergi:** Bonusser der kun aktiveres, når dine helte samarbejder eller udfylder forskellige roller.

### Åbne spørgsmål
1. Hvilke 2–3 modes skal fylde hullerne i World 1 (`Floor 30, 40, 50, 80, 90`) — og hvor mange modes skal World 1 højst have, før tempoet føles overfyldt?
2. Hvordan skal **Account Prestige** spille sammen med **Hero Ascension** — skal Account Prestige nulstille Gear og Ascension mod en ny World-valuta, eller skal Gear overleve begge dele?
3. Skal **Bounty Milestones → Chest-opgraderinger** starte allerede i World 1 (fx Iron Chest ved 10–15 bounties og Gilded Chest ved 50)?

---

## 11. Core Loop 2.0 — Ind til benet, ARPG Roll Ranges & Account-delt Mining (30. nov. 2026)

*Besluttet efter gennemspil af v67/v68: 3 overlappende kamp-modes (Zones + The Spire + Dungeons) føles for ensformigt og tager for meget plads fra ikke-combat modes. Vi skærer ind til benet, fjerner The Spire, lægger Bounties på hylden for nu, gør Dual-Hero + Mining til early-game kerne ("altid én helt for lidt"), og tilføjer enkel ARPG Roll-Range itemization på chase drops.*

### A. Strukturskifte (Skåret ind til benet)
* **Fjernet:** **The Spire (ED)** fjernes som mode. (Vores High-Craft `bg-the-spire`-baggrund genbruges som arena for **The Warden**!).
* **På hylden midlertidigt:** **Bounties** (slås fra / gemmes til flere modes er på plads).
* **Beholdt & skærpet:**
  1. **Zones** (AFK-motor: deterministisk **Gear Merge**, XP, Gold, Keys, Elites, Golden Mobs, Stag, **Chests som `%`-chance**).
  2. **Dungeons** (Push, unlocks & **ARPG Roll-Range Chase** — inkl. en tidlig **Intro Dungeon** i Meadow + de 3 Zone Dungeons).
  3. **Mining** (Selvstændigt **100 % Account-delt** mini-incremental med Ores, **Gear Slot Forging**, sjældne **ARPG-rolled Gems** og **Hybrid 3-Vein Mine Bosses**!).
  4. **Gold Shop** (Fælles prioritering på tværs af **Unlocks**, **Combat/QoL**, **Treasure (Chest % / Mount)** og **Mining** — man vil opgradere alt, men må prioritere!).
  5. **Abilities, Ascension (`★`), Mastery & Chests/Shards** forbliver som kerne-støtte.
* **Kerne-identitet ("Altid én hero for lidt"):** **Hero 2 (Bryn)** + **Mining** åbner tidligt (~15–25 min inde), så man fra early game har 2 helte til 3+ vigtige opgaver (Zones, Dungeons, Mining). Hero 3 kommer først sammen med fremtidige aktive modes (Fishing m.m.).

### B. Ny Unlock-stige i World 1 (uden The Spire)
1. **Start (0 min):** **Aric** i **Meadow** (*Slime → Wolf → Boar*). **Gold Shop** åbner tidligt (fx ved 10 kills / Wolf).
2. **Intro Dungeon** (*Mossy Burrow* — åbner ved **Boar**, ~10–15 min inde): 3 korte rum + mini-boss (1. indgang/nøgle gratis). Første sejr åbner **Abilities**, **Hero 2 (Bryn)** og **Mining**!
3. **Meadow Brute:** Åbner **Forest**, **Sunken Crypt** (Dungeon 1) og **Ascension**.
4. **Elder Treant:** Åbner **Caves** og **Hollow Grove** (Dungeon 2).
5. **Cave Wyrm:** Åbner **Wyrm's Vault** (Dungeon 3) og **The Warden** (kæmpes på `bg-the-spire`!).
6. **Mastery** & **Chests** åbner naturligt ved første trophy / første kiste (garanteret 1. kiste tidligt, fx efter ~25 kills eller Intro Dungeon).

### C. Chests som %-chance i stedet for fast timer
* Erstatter den faste 15-min timer med en lav **`%`-chance pr. zone-møde** (foreslået udgangspunkt **`0,35 %`** ≈ 1 ud af 285, måles i simulatoren) + 1 garanteret første kiste tidligt.
* Boostes af **Gold Shop** (erstatter *Scout*-timeren med *Chest Chance*) og Relic'en **Grove Dew**. Skalerer dermed naturligt med kill-fart, Stride, Stag og 2 helte i zonerne.

### D. ARPG Roll Ranges (Stramme World 1 early-game tal — Auto-Keep Best)
* **Zone Gear (4 slots):** Beholder rent deterministisk **Merge** (ingen Roll Ranges).
* **Dungeon Relics (Auto-Keep Best Roll + visuel perfektion-bar & farvekode `<50% / 50–74% / 75–89% / 90–100% Pristine`):** Lavere rolls bliver automatisk til lidt Scrolls/Gold. Let vægtet roll-kurve (fx `r^1.35`).
  * *Traveler's Charm* (Intro Dungeon): **`+3% – +10%`** Hero XP
  * *Bone Charm* (Sunken Crypt): **`+3% – +10%`** Damage vs. Armor
  * *Crypt Signet* (Sunken Crypt): **`+8% – +25%`** Key drop fra Elites
  * *Hunter's Fang* (Hollow Grove): **`+4% – +12%`** Double-Kill chance i zoner
  * *Grove Dew* (Hollow Grove): **`+5% – +15%`** Chest spawn chance
  * *Wyrmscale Cloak* (Wyrm's Vault): **`+5% – +15%`** Ability cooldown speed
  * *Vault Keyring* (Wyrm's Vault): **`+4% – +12%`** Chance for gratis Dungeon run
* **Keystones (1 pr. helt, Auto-Keep Best Roll):**
  * *Momentum Strike* (Sunken Crypt): **`25% – 45%`** Attack Bar efter drab
  * *Overkill Echo* (Hollow Grove): **`+15% – +35%`** Damage under 35 % HP + overkill
  * *Iron Thorns* (Wyrm's Vault): **`200% – 350%`** af Armor reflekteret
* **Mining Gems (sjældne ARPG-drops fra årer/Geodes, sættes i delte Gear Sockets — T1 Copper / T2 Iron):**
  * *Ruby* (Crit Damage): **`+4%–10%`** (T1) / **`+8%–18%`** (T2)
  * *Topaz* (Crit Chance): **`+0.5%–1.5%`** (T1) / **`+1.0%–2.5%`** (T2)
  * *Emerald* (Leech): **`+0.3%–1.0%`** (T1) / **`+0.6%–1.8%`** (T2)
  * *Sapphire* (Ability Power): **`+3%–8%`** (T1) / **`+6%–14%`** (T2)
  * *Amethyst* (Gold el. Mining Speed): **`+3%–8%`** (T1) / **`+6%–14%`** (T2)

### E. Mining — Account-delt Mini-Incremental & Hybrid 3-Vein Mine Bosses
* **100 % Account-delt (ingen hero-specifik Mining XP):** Enhver helt kan sendes ind og ud af Minen uden tab.
* **Selve Miningen:** Helten svinger sin Pickaxe på angrebsbjælken (bruger Account *Mining Damage* & *Mining Speed*) mod årens *Hardness/HP*. Når åren flækker, giver den **Ores** (direkte uden smelte-ventetid!) + lav chance for en sjælden **ARPG-rolled Gem**. Sjældne møder: **Rich Vein** (`2×` HP, `3×` Ore + højere Gem-chance) og **Crystal Geode** (garanteret Gem / stort boost).
* **Dobbelt ressource-prioritering (Ores + Gold):**
  1. **Account Mining Upgrades:** *Pickaxe Power*, *Swing Speed*, *Ore Yield*, *Rich Vein Chance*, *Gem Find* (plus Mining-sektion i Gold Shop!).
  2. **Gear Slot Forging (The Forge — primære combat-loop):** Opgraderer de 4 delte Gear Slots (`Lv 0 → 10`): `+4%` til alt gear i slottet pr. level, **Gem Socket 1** ved **Lv 3 (Copper)**, **Merge Cap `T5 → T7`** ved **Lv 6 (Iron)**, **Merge Cap `T7 → T10`** ved **Lv 10 (Deepstone)**.
* **Selvstændig Dybde-progression med Hybrid 3-Vein Mine Bosses:**
  * Dybder i World 1: **Depth 1 (Copper)** → **Depth 2 (Iron)** → **Depth 3 (Deepstone)** — følger ikke blindt Zonerne, men gates af sin egen **Mine Boss** efter `X` minede årer!
  * **Hybrid Boss-kamp:** Bossen står bag **3 Malmårer (Ore Barricade)** og slår på helten imens. Helten skal først smadre alle 3 årer med sin **Pickaxe** (Account Mining DPS), og først når den 3. åre splintres, trækker helten sværdet og kæmper mod selve bossen med **Combat Stats**! Tvinger spilleren til at bygge *både* Mining og Combat for at rykke dybere.


### F. Justeringer efter 1. Core Loop 2.0-simulering (1. dec. 2026)
*Besluttet efter Claudes 12-seeds sim-rapport (30. nov. 2026), inden UI, Save v15 og Batch 5A Mining-assets bygges ind:*

1. **Godkendt fra 1. måling:**
   * **Meadow Brute sænkes 0,8 trin** (undgår 24 min stilstand på Lv 16-loftet uden The Spire).
   * **Kiste-chance:** **`0,35 %` base + `+0,03 %/lv` på Scout** (~151 kister på 12 t mod 295).
   * **Gems:** Kun 1 Gem af hver type kan sidde i de 4 sockets ("vælg 4 ud af 5"), **Amethyst = Gold**, og Keystones kan droppe igen for bedre roll.
2. **Mining med 1 Hero først → Hero 2 (Bryn) låses op ved `Copper Crusher`:**
   * **Mossy Burrow** åbner nu **Abilities + Mining** (stadig kun 1 helt, Aric). Spilleren mærker flaskehalsen ved at skulle dele Aric mellem Combat og Mining, og frigørelsen når **Copper Crusher** (1. Mine Boss) besejres og **Hero 2 (Bryn)** låses op! (Samme mønster genbruges senere: Fishing med 2 helte → Hero 3.)
3. **Global Account Bonus fra Total Ascensions (incitament til at bygge alle helte op):**
   * Summen af alle heltes Ascensions på tværs af kontoen (**Total Ascensions**) giver hele kontoen **`+5 %` Combat Power (Damage & Health) og `+5 %` Mining Power pr. Total Ascension** (falder aldrig ved ascension).
   * Eliminerer "Lv 1 Mine-slave"-fænomenet uden at indføre hero-specifik Mining XP: hurtige tidlige ascensions på Hero 2+ er ekstremt høj værdi for hele kontoen.
4. **Stræk World 1-tempoet (2–4 rigtige dage, ~16–24 t aktiv sim-tid) + Mining batter FØR The Warden:**
   * **Første time stadig hurtig og sprød (hooket):** Shop ~1–2 min, første kiste ~2–3 min, Mossy Burrow ~20–30 min, Meadow Brute (Ascension + Forest + Sunken Crypt) ~45–60 min.
   * **Mid/Late World 1 strækkes i meningsfulde trapper:** Copper Crusher (Hero 2) ~2–3 t, Forge 3 (Gem Sockets) tidligt nok til at mærkes mod Elder Treant (~3–5 t), Sunken Crypt kort efter Meadow Brute, **Iron Colossus & Forge 6 (T6+ Merge Cap) FØR The Warden** (~8–13 t), Cave Wyrm ~8–12 t, **The Warden ~16–24 t aktiv sim-tid** (svarende til ~2–4 rigtige dage ved 30–60 min besøg).
5. **Tone Gold MEGET ned (væk fra 65 mio. på 12 t):**
   * Fladere `CURVE.goldGrowth` (ned mod `~1,18–1,22`), lavere Golden Mob-multiplikator (fx `×6–×8` i stedet for `×15`), evt. strammere Chest Gold, og nedskalerede Shop + Forge Gold-priser, så hele World 1 (24 t) lander i **~0,5–2 mio. Gold totalt** (Meadow 1–10 Gold/mob, Forest 12–50, Caves 60–250; top upgrades & Forge 6–8 i `5K–150K` Gold).
6. **Early Scrolls & Mossy Burrow genspil:**
   * Hæv tidlige Scrolls (Mossy Burrow første sejr `20` Scrolls + gode engangs-scrolls på Zone Bosser & Mine Bosser), så time 1–2 har rigeligt liv til Abilities (~70–100 Scrolls).
   * **Mossy Burrow efter første sejr:** Gratis entré med cooldown (fx **15–20 min**, koster *ikke* en Dungeon Key, lav/ingen Scroll-farm på genspil), så man faktisk kan jage et guld-roll på *Traveler's Charm* uden at brænde værdifulde Sunken Crypt / Hollow Grove Keys.

### G. Langsigtet dybde: Gold Shop, 9 Abilities (Scroll-unlocks) & Udvidet Mining (1. dec. 2026)
*Besluttet efter 2. sim-rapport (24 t / 1,49 mio. Gold), hvor 50/51 shop-trin og alle 5 abilities blev maxet i World 1. Alle systemer skal have ægte prioritering i World 1 og rigeligt runway til World 2+:*

1. **Gold Shop (6 sektioner, høje lofter 15–25 trin & stejl prisvækst fra trin 3+, kun ~25–40 % købt ved The Warden):**
   * **Unlocks:** Elites & Golden Mobs (sænkede engangspriser, så Elites rammes ~25–40 min og Golden Mobs ~1,5–2 t).
   * **Battle:** Stride, Recovery, Rest, Bounty, Sharpen, Toughen + **Boss Slayer** (`+Boss Damage`), **Fortify** (`+Hero Armor %`), **Keen Edge** (`+Crit`).
   * **Dungeons & Loot** *(ny sektion)*: **Keysmith** (`+Key Drop Chance`), **Lucky Find** (`+Gear Drop Chance`), **Relic Polish** (`+minimums-roll %` gulv på Relics & Keystones).
   * **Treasure:** Scout (`+Chest %`), Haul, Tracker + **Shard Hunter** (`+Shard Drop Chance`), **Chest Stash** (`+2 lagerpladser` pr. trin).
   * **Mining:** 4 Gold-upgrades med højere lofter/stejl kurve.
   * **Account / QoL** *(ny sektion)*: **Offline Cap** (`+30 min` pr. trin, 4 t → 12 t), **Quick Study** (`+Hero XP %`, lille/dyr).
2. **Abilities (9 stk., ALLE låses op for Scrolls, max Lv 20 med stejl pris fra Lv 6+):**
   * *Power Strike* er stadig gratis starter ved Mossy Burrow; alle øvrige **8 abilities låses op for Scrolls** i stigende pristrin (ikke længere låst bag zone-bosser).
   * **4 nye Abilities** ud over de 5 eksisterende: **Execute** (`+skade` mod fjender under `35 % HP`), **Rush** (AFK Zone-farmer: hurtigere gå-tid/tempo efter drab — navngivet *Rush* for at undgå sammenfald med Keystonen *Momentum Strike*), **Iron Skin** (`+Armor` i `4 s` på cooldown), **Plunder** (`+Gold`/loot-utility ved aktivering/drab).
3. **Mining (4 nye Ore-upgrades + Forge 7–10 strakt til World 2+):**
   * **Nye Ore-upgrades:** **Pickaxe Crit** (`2×–3×` kritisk hak), **Double Ore** (chance for dobbelt Ore), **Barricade Breaker** (`+Mining Damage` mod Mine Bosses' 3-åre barrikader), **Gem Polish** (`+minimums-roll %` gulv på Gems / højere Geode-chance).
   * **The Forge:** Forge 1–6 forbliver World 1's kerne (Socket ved Lv 3, `T5 → T7` ved Lv 6 før The Warden), mens **Forge 7–10** (`T7 → T10` ved Lv 10) skaleres markant stejlere ind i World 2+.

## 12. 20-Mob Progressive Runs & Ultra-Rent Core Loop (1. dec. 2026)

*Besluttet efter gennemspil af v70: Core Loop 2.0 er et kæmpe skridt frem, men Zonerne mangler stadig den klassiske, synlige "kom lidt længere end sidst"-incremental følelse. Vi omlægger hver mob i Zonerne til et 20-mobs progressivt auto-run og sætter Elites, Golden Mobs og Ascension på pause for at skære helt ind til det skarpeste core loop.*

### A. 20-Mob Progressive Auto-Runs i Zonerne (erstatter flade kills)
* **Én bane pr. mob (`1/20 → 20/20`):** Hver mob (Slime, Wolf, Boar, Spider osv.) er sit eget 20-mobs survival-run på **ét liv** (uden boss i selve runnet — målrettet Gear-slot farming bevares 100 %).
* **Synlig stigning inden for de 20 (`Lv 1 → Lv 10`, Variant 1):** Hvert 2. mob stiger +1 level (`1–2/20 = Lv 1`, `3–4/20 = Lv 2` … `19–20/20 = Lv 10`), med blidt stigende HP/skade og tilsvarende højere Gold/XP. **`Lv X <Mob>` vises tydeligt over fjenden i banen** og på Battle-kortet sammen med `X/20 · Best Y/20`.
* **Åbnings-øjeblikket (minut 0):** På første run mod `Lv 1 Slime` klarer Aric mob `1/20`, får et **garanteret første T1 Weapon drop**, og dør på `2/20` → automatisk nyt run fra `1/20`, hvor det nye Weapon straks bringer ham længere (klassisk incremental start-hook!).
* **Død & Clear:**
  * Helten har ingen fuld heling mellem mobs i runnet — kun `Rest` (shop), `Second Wind`, `Emerald Gem (Leech)` og `Iron Skin`.
  * Ved død: kort respawn (`Recovery`), fuldt liv, og **automatisk nyt run fra `1/20`**.
  * Ved **`20/20` i ét stræk:**
    * **Første gang:** Låser **næste mob** op (`Slime 20/20` → `Wolf`, `Wolf 20/20` → `Boar`, `Boar 20/20` → **Meadow Brute** klar til Challenge! Samme mønster i Forest & Caves — erstatter de gamle kill-krav).
    * **Hver gang (`20/20 Clear`):** Full heal + sprød **Clear Bonus** (ekstra Gold + garanteret Gear drop eller forhøjet Shard/Key-chance) + automatisk restart på `1/20`.
* **Zone Bosser & Dungeons uændrede som roller:** Zone Bosser (`Meadow Brute`, `Elder Treant`, `Cave Wyrm`, `The Warden`) er stadig rene 1v1 Challenge-kampe efter zonens 3. mob (`20/20`). Dungeons (`Mossy Burrow`, `Sunken Crypt`, `Hollow Grove`, `Wyrm's Vault`) beholder deres plads til target-farming af ARPG Roll-Range Relics & Keystones.

### B. Sat på pause (skjult fra UI, beholdes hvilende i kernen til senere)
* **Elites & Golden Mobs:** Sat på pause (fjernet fra banen og Shop Unlocks), så 20-mob progression er 100 % ren og retfærdig.
* **Ascension:** Sat på pause for nu, mens det nye 20-mob core loop testes og finpudses (kan vende tilbage senere som fx en sjældnere World/Account-reset, når core loopet sidder lige i skabet).
  * **Følgetilpasninger uden Ascension:**
    * Intet Hero Level-loft — helte stiger frit i level og får Skill Points.
    * **Account Bonus fra Total Hero Levels** (erstatter Total Ascensions, mens Ascension er på pause — da Hero Level ikke længere nulstilles, falder den aldrig, og hurtige tidlige levels på Hero 2 giver stærkt incitament til at bygge Hero 2 op!).
    * **Skills (`Precision`, `Ferocity`, `Fortune`)** og **Ability Slots 2 & 3** åbnes via Hero Level eller Zone Bosser i stedet for Ascension-trin.

### C. Yderligere pauseret & Ny Unlock-stige (1. dec. 2026)
* **Også sat på pause for nu:** **Mounts** og **Chests & Shards** (holdes hvilende i kernen; `Treasure`-sektionen skjules fra Gold Shop).
  * *OBS-tilpasning:* Da Chests er på pause, skal *Grove Dew* (Hollow Grove Relic) have en midlertidig aktiv effekt (fx `+20/20 Clear Bonus` eller `+Rest healing` / `+Key drops`), så ingen Relic er død.
* **Alle 6 Hero Skills åbne fra start** (`Might`, `Vigor`, `Haste`, `Precision`, `Ferocity`, `Fortune`) med markant højere/uendelige lofter, nu hvor Ascension ikke nulstiller dem.
* **Scrolls-kilde uden Chests:** **Dungeons** er den primære kilde til Scrolls (plus engangs-Scrolls fra Mossy Burrow, Zone Bosser og Mine Bosser), suppleret af en Gold Shop-upgrade (`Scroll Scavenger`), der giver en mindre chance for Scrolls fra zoner (`20/20` Clears).
* **Ny, ren Unlock-stige (ét tydeligt system pr. milepæl):**
  1. **Start (`0 min`):** Battle (`Slime 1/20`), Heroes (alle 6 Skills) & Gear.
  2. **Første Gold (`~1–2 min`):** **Gold Shop** (`Battle` + `Account`).
  3. **`Slime 20/20`:** **Wolf (`1/20`) + Mastery**.
  4. **`Wolf 20/20`:** **Boar (`1/20`) + `Mossy Burrow`** (+ `Dungeons & Loot` i Gold Shop).
  5. **`Mossy Burrow` klaret:** **Abilities** (Slot 1 + gratis Power Strike + Scrolls; alle øvrige 8 abilities købes/opgraderes for Scrolls til Lv 20).
  6. **`Boar 20/20`:** **`Meadow Brute`** (Zone 1 Boss).
  7. **`Meadow Brute` besejret:** **Forest (`Spider 1/20`) + `Sunken Crypt` + Mining & The Forge** (+ `Mining` i Gold Shop — stadig 1 helt!).
  8. **`Copper Crusher` besejret:** **Hero 2 (`Bryn`) + Iron Depth + Total Hero Levels-bonus**.
  9. **`Elder Treant` besejret:** **Caves (`Bat 1/20`) + `Hollow Grove` + Ability Slot 2**.
  10. **`Iron Colossus` besejret:** **Deepstone Depth** (Forge 6 `T5→T7` Merge Cap i spil før The Warden).
  11. **`Cave Wyrm` besejret:** **`Wyrm's Vault` + `The Warden` + Ability Slot 3**.

### D. Gold Shop 2.0 (4 rene sektioner, langsigtet runway til World 2+)
* **Princip:** Skalerende stats får **høje lofter (30–50 trin)** og mærkbare trin (`+5 %` på Sharpen/Toughen/Quick Study), mens QoL med naturligt loft (`Stride`, `Recovery`, `Rest`, `Miner's Stride`, `Forge Craft`, `Fast Track`, `Offline Cap`) beholder **få, kraftfulde trin, hvor de sidste trin er meget dyre**. Mål ved The Warden: kun **~20–30 % af shoppen købt**!
* **Battle (14 upgrades):** `Stride`, `Recovery`, `Rest`, `Bounty`, `Sharpen`, `Toughen`, `Quickness` (+Attack Speed), `Fortify` (+Armor), `Boss Slayer` (+Boss Damage), `Keen Edge` (+Crit Chance), `Armor Piercing` (+Pierce), `Focus` (+Ability Cooldown Speed), `Vanguard` (Start-skjold `%` af Max HP pr. `20/20`-run), `Clear Spoils` (`+20/20` Clear Bonus).
* **Dungeons & Loot (5 upgrades):** `Keysmith` (+Key drops), `Dungeon Greed` (+Scrolls fra Dungeons), `Scroll Scavenger` (Scroll-chance i zoner ved `20/20` Clear), `Double Drop` (+chance for 2 Gear drops — erstatter Lucky Find), `Relic Polish` (+minimums-roll `%` på Relics & Keystones).
* **Mining (4 unikke upgrades — kopierer IKKE Ore-upgrades):** `Miner's Stride` (kortere pause mellem årer), `Forge Craft` (`−%` Ore-pris i The Forge), `Vein Radar` (Rich Veins & Crystal Geodes), `Ore Cart` (+Ore Yield).
* **Account (4 upgrades):** `Offline Cap`, `Quick Study` (`+5 %` Hero XP), `Mastery Tempo` (chance for 2× Mastery kill-credit), `Fast Track` (starter `20/20`-klarede mobs ved `2/20`, `3/20`… op til `6/20`, få og meget dyre trin).

### E. Early-Game Tempo & Punch Polish — v72 (1. dec. 2026)
*Efter første gennemspil af v71 (Slime → Wolf): `20/20`-grundfølelsen er god, og `T1 → T2` gear føles stærkt, men starten er for langsom, og de første shop-/skill-upgrades føles for små/sjældne:*

1. **Hurtigere grundtempo fra sekund 0:** `WALK_TIME` `3,0 s → 1,8–2,0 s` (`Stride` ned mod `0,6 s`), `RESPAWN_TIME` `6,0 s → 2,5 s` (`Recovery` ned mod `0,5 s`), `HERO_BASE.speed` `0,8 → 1,0` slag/sek.
2. **To-trins priskurve i Gold Shop:** Billige startpriser (`5–15` Gold på tidlige kerne-upgrades inkl. `Sharpen`, `Toughen`, `Bounty`, `Rest`, `Vanguard`, `Quickness`, `Stride`, `Recovery`) med **blid vækst på trin 1–4** (`×1,5–×1,7`), og derefter den stejle `×2,5–×3,5` kurve mod mid/late game (giver 15–25 køb i de første 10–15 min, men stadig kun ~25–35 % købt over 24 t).
3. **Mærkbare upgrades pr. klik:** Hæv tidlig slagkraft på `Sharpen`/`Toughen` (`+8 %`), `Might`/`Vigor` Skill Points (`+8 %`), `Haste` (`+5 %`), og gør `Vanguard` og `Rest` billige nok til at blive købt allerede på Slime.
4. **Engangs Mini-Milestones ved `5/20`, `10/20` og `15/20` på hver mob:** Første gang spilleren rammer `5/20`, `10/20` og `15/20` på en mob, gives en sprød Gold-bunke + **1 garanteret Gear drop** fra den mob (vist med banner i banen og små markeringer på 20-trins bjælken).

## 13. Cards & Booster Packs — Erstatter Gold Shop (2. dec. 2026)

*Besluttet efter gennemspil af v72–v74: Gold Shoppen med 27 ens kort føles for uoverskuelig, uinteressant og regnearks-agtig. Vi erstatter hele Gold Shoppen med en **Booster Pack Shop + Card Collection + Account Deck** — spillets signatur-identitet!*

### A. Kerne-design & Regler
* **Erstatter Gold Shop helt** (skærmen `Cards` under `Upgrades` med 3 faner: **`Packs` | `Deck` | `Collection`**).
* **Offline Cap fjernes som upgrade** → **24 timers offline-tid som standard** for alle spillere.
* **World-isolerede puljer:** Hver World har sine egne kort og Booster Packs, så World 1's kortpulje aldrig bliver udvandet af senere Worlds.
* **3 kort pr. Booster Pack:**
  * **Starter Pack** (første køb, ~15 Gold): 3 faste starter-kort (*Sharpened Blade*, *Iron Heart*, *Campfire Rest*), så minut 1 aldrig blokeres af dårlig RNG.
  * **Standard Pack** (billigst, alle åbne sæt): Common `76 %`, Rare `20 %`, Epic `3,5 %`, **Legendary `0,5 %`**.
  * **Focused Set Packs** (*Offense*, *Survival*, *Fortune*, *Mining* — ca. `2,5×` pris, kun kort fra sættet): Common `60 %`, Rare `31 %`, Epic `7,5 %`, **Legendary `1,5 %`**.
  * **Pity kun på `Rare+`:** Hvis 2 packs i træk kun gav Commons, garanterer næste pack mindst én `Rare+` — **aldrig** pity på Epic eller Legendary (de skal føles ægte sjældne!).
  * **Pack-pris:** Blid eksponentiel stigning pr. købt pack pr. type (`×1,14–×1,16`), så man åbner mange packs tidligt og ~3–6 spændende packs i timen gennem World 1.
* **Hvert kort har 3 lag:**
  1. **Passiv effekt** *(altid aktiv, når du ejer ≥ 1 kopi — stiger med kortets Level)*.
  2. **Aktiv effekt** *(kun aktiv i dit **Account Deck** — kraftig taktisk/QoL-effekt, skalerer med Level)*.
  3. **Collection Set Bonus** *(permanent passiv bonus, når alle 6 kort i sættet ejes — stiger yderligere ved hele sættet på Lv 3 og Lv 5)*.
* **Duplicates & manuel opgradering:** Duplicates samles op på kortet med stigende antal pr. level (`2, 3, 5, 8, 13, 21, 34…`), og **spilleren opgraderer selv kortet aktivt** med et klik på `Upgrade` (tydeligt badge når kort er klar!).
* **Account Deck:** **3 slots fra start** → **4. slot** ved `Meadow Brute` → **5. slot** ved `Elder Treant` (+ gemte Deck Presets til hurtigt skift mellem Push / Boss / Farm / Mining).
* **QoL-kort i puljen:** Sjove QoL-effekter (*Fast Track*, *Relic Polish*, *Forge Craft*, *Motherlode*, *Vanguard Shield*) lever som sjældne Epic/Legendary chase-kort!

### B. World 1 Kortpulje — 4 Sæt × 6 Kort = 24 Kort (2 Common, 2 Rare, 1 Epic, 1 Legendary pr. sæt)
1. **Offense Set** *(åben fra start — Set Bonus: `+20 %` Crit Damage)*:
   * *Sharpened Blade* (C), *Quickstep* (C), *Keen Eye* (R), *Armor Breaker* (R), *Boss Slayer* (E), *Arcane Focus* (L).
2. **Survival & Tempo Set** *(åben fra start — Set Bonus: `+10 %` Rest healing)*:
   * *Iron Heart* (C), *Campfire Rest* (C), *Swift Stride* (R), *Steel Guard* (R), *Vanguard Shield* (E), *Fast Track* (L).
3. **Fortune & Loot Set** *(åbner med `Mossy Burrow` — Set Bonus: `+15 %` Key drops)*:
   * *Gold Pouch* (C), *Quick Study* (C), *Clear Spoils* (R), *Dungeon Greed* (R), *Scroll Scavenger* (E), *Relic Polish* (L).
4. **Mining Set** *(åbner efter `Meadow Brute` — Set Bonus: `+20 %` Gem Find)*:
   * *Ore Cart* (C), *Heavy Pick* (C), *Miner's Stride* (R), *Vein Radar* (R), *Forge Craft* (E), *Motherlode* (L).

## 14. World Map = Talent Tree ("Atlas") & Booster Packs som Drops (4. dec. 2026)

*Besluttet efter gennemspil af v75–v79: Cards & Booster Packs er super sjove, men holder ikke som primær Gold-motor på tværs af flere Worlds (for mange kort + umulig pack-prisbalancering). Vi løfter spillet til dets sande signatur-idé: **World Map = Talent Tree (`Atlas`)**, hvor hver node på et stort, tågedækket stjernekort er en kamp, der ved sejr bliver et permanent talent (som kan opgraderes `1/4 → 4/4` med Gold!) — og **Booster Packs** skifter til sjældne, helt random drops!*

### A. Kerne-arkitektur for `Atlas` (erstatter `Zones` i `Modes`-menuen)
* **~65–70 noder i World 1 Atlas** på et panorerbart og zoombart mørkt kort med **Fog of War**:
  * **Nabo-noder** til erobrede noder er synlige og klar til kamp (rød kant).
  * **Fjerne noder** ligger i tåge, mens store **Landmark-noder** gløder som fyrtårne ude i horisonten, så man kan planlægge sin ekspedition!
  * **Blandet og spredt opbygning (IKKE 4 stive ensfarvede kvadranter):** Fjender, traits (`Armor`, `Swift`, `Regen`, `Enrage`), gear-drops og talent-bonuser er blandet organisk ud over kortet med krydsforbindelser, så man aldrig ved hvad der venter bag næste tågeslør — men møder naturlige taktiske mure (fx en hård Armor- eller Regen-node), der opmuntrer til at udforske en anden sti for at finde `Pierce`, `Hero Armor`, `Speed` eller nyt Gear!
* **3 node-størrelser (konstant fremdrift + store milepæle):**
  1. **Små talent-noder (~45 stk.):** **`10/10`** run (Lv 1–5, hurtige, sprøde erobringer!). Ved sejr erobres noden på **`1/4`** og kan opgraderes til **`4/4`** med **Gold** direkte på kortet.
  2. **Mellemstore Notable-noder (~15 stk.):** **`20/20`** run (Lv 1–10 — større power-spikes og specielle nøgle-talenter som `Vanguard Shield`, `Double Drop`, `Boss Slayer`, `Forge Discount`, `Fast Track`, `+Pack Drop Chance`, `+Ability Power` m.fl. Kan opgraderes **`1/3` eller `1/4`** med Gold).
  3. **Store Landmark / Boss-noder (~10–12 stk.):** **1v1 Bosser & System-unlocks** — lyser som gyldne fyrtårne ude i tågen (*Cards & Packs*, *Mossy Burrow / Abilities*, *Meadow Brute*, *The Deep Mine*, *Sunken Crypt*, *Copper Crusher / Hero 2*, *Deck Slots 4 & 5*, *Elder Treant*, *Hollow Grove*, *Ability Slots 2 & 3*, *Iron Colossus*, *Cave Wyrm*, *Wyrm's Vault*, og helt ude i udkanten: **`THE WARDEN`**!).
* **Erobr i kamp → Opgradér med Gold (`1/4 → 4/4`):**
  * Gold bruges nu udelukkende på at **opgradere erobrede Atlas-noder** + **The Forge** (ingen Gold Shop og ingen Pack-køb for Gold!).
  * Enhver erobret node kan stadig **AFK-farmes** af Aric/Bryn (for dens Gear-slot, Gold, XP, Keys og random Booster Pack-drops).
* **Ultrakompakt kort-UI (nul tekst-rod på kortet!):**
  * Inde i hver node: **Bonus-ikonet** (⚔️ Damage, ❤️ Health, 🛡️ Armor, 🗡️ Pierce, ⚡ Speed, 🪙 Gold, ⛏️ Mining, 🃏 Pack, 🗝️ Dungeon, 👑 Boss).
  * Under noden: kun **`1/4`** (guld `4/4` ved max) eller **`7/20`** på aktive frontier-noder — kun store Landmarks har et kort 1-ords navn (`MINING`, `CARDS`, `HERO 2`, `WARDEN`).
  * Alle detaljer (fjende-sprite, traits, gear-drop, fuld talent-tekst, `Upgrade med Gold` og `Send Aric/Bryn`) vises i et rent **Bottom Sheet** ved klik på noden.

### B. Booster Packs & Cards som sjældne random drops (beholder alle 34 Batch 6A/6B assets!)
* **Låses op via en tidlig Landmark-node på Atlas** (fx 2–3 noder fra centrum, ~10–15 min inde): første sejr åbner `Cards`-skærmen og giver **1 gratis Starter Pack** (3 grundkort + 3 Account Deck-slots).
* **Helt random drops overalt (ikke låst til specifikke noder!) — skaleret med node-størrelse:**
  * **Lille node (`10/10` Clear):** lav chance (fx **`~0,6 %`**).
  * **Notable-node (`20/20` Clear):** ca. 3× højere chance (fx **`~1,8 %`**).
  * **Dungeon Clear:** forhøjet chance (fx **`~10–15 %`**).
  * **Første sejr på store Boss/Landmark-noder:** **`100 %`** garanteret 1 Booster Pack!
  * Dropper typisk en **Standard Pack** (eller med lille chance en af de åbne **Focused Packs** — fx 75 % Standard / 25 % random åben Focused Pack!).
* **Pack-lager på `Cards → Packs`:** Fundne pakker lægges på lager (med antal-badge på `Cards` i menuen) og åbnes manuelt med vores eksisterende juicy Pack Opening-animation! Alt vedr. de 24 kort, Passiv/Aktiv Deck, manuel `Upgrade` og Set Bonuses forbliver 100 % intakt!

### C. Godkendte sim-valg & Valgt Visuel Stil: `#1 · Astral Constellation` (4. dec. 2026)
*Efter 71-noders Atlas sim-rapporten (18 t 40 til The Warden, 46 packs, 46 % af node-trin købt, 22 sti-skift pr. gennemspil):*

1. **Valgt visuel stil:** **`#1 · Astral Constellation`** — dybt midnats-indigo stjernefelt (`#0c0b19`), bløde nebula-skær, fine koncentriske astrolabium-ringe omkring de 4 bånd, blinkende stjerner, lysende mint energitråde på erobrede stier, cirkulære små/Notable-noder, roterede gyldne diamant-Landmarks (`◇`) ude i tågen, og kun **Bonus-ikon + `1/4` / `4/4` / `6/10`** (samt korte navne på Landmarks) direkte på kortet.
2. **Sim-justeringer godkendt til byg:**
   * **Rute-kø (op til 3 noder i kø pr. helt):** Bygges direkte ind i kernen og Atlas-UI'et (kører også offline!), så 30-min besøg lander omkring ~24 t i stedet for ~32 t.
   * **Pack-chancer:** Behold det lave, spændende ~46 packs / 24 t niveau (0–2 Legendaries) — men giv erobrede **Notables (`20/20`)** en tydelig AFK-farmbonus (fx `~1,2–1,5 %` Booster Pack-chance + ekstra Clear Bonus Gold/Key-chance), så de er værd at farme.
   * **Hurtigere `Slime Glade` (~2–3 min i stedet for 6,5 min):** Bevar minut 0-hooket (1. kill → T1 Weapon → dør på `2/10`), men gør første erobring hurtigere, så man allerede efter 2–3 min åbner 4 stier og laver sit første Gold-køb (`2/4`).
   * **`Hero 2` som eget Landmark på østarmen** (`~2 t 28`) og **T6 slut-gear** godkendt.
