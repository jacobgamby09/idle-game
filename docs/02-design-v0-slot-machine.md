# Designudkast v0.3: endeløs RPG-farmer med en slot-motor

*Opdateret 3. november 2026. Navne og tal er pladsholdere. Første mål er, at loopet er sjovt. Temaet kommer senere.*

## Søjler
1. **Sjovt først:** Loopet skal give lyst til "én run mere", før vi pynter på noget.
2. **Minimalistisk udtryk:** Linjer, simple former, bjælker og tal. En mørk eller lys baggrund med få farver.
3. **Kampen er nordstjernen:** Den højeste stage er tallet, alt peger mod.
4. **RNG man selv kan forme:** Slot-maskinen er tilfældig, men spilleren bygger og manipulerer den.
5. **Respekt for spillerens tid:** Reel offline-progress, automatisering man optjener, og ingen pay-to-win.

## Kerneloopet

```
  Run: helten går og kæmper ──► dør ──► Spins (baseret på stage/kills)
         ▲                                   │
         │                                   ▼
  Permanente stats  ◄──────────  Slot-maskine (ruller, combos)
  (stacker)                                  ▲
                                             │
              Prestige-valuta ──► flere ruller, positioner, specialsymboler
```

## 1. Kamp (efter Jacobs skitse)
- **Banen:** To vandrette linjer. Helten (grøn stjerne) går fra venstre mod højre, og fjender (røde former) kommer ind fra højre. Ved kontakt stopper begge og kæmper.
- **Angrebsbjælker (ATB):** Både helt og fjende har en bjælke, der fyldes med deres angrebshastighed. Når bjælken er fuld, slår de og starter forfra.
  - Skaden er DMG minus Rustning, med en chance for krit.
- **HP følger med gennem hele runnet.** Helten heler kun lidt (Regen), mens den går. Det er udmattelsen, der slår helten ihjel, så HP, Regen og livstyveri betyder noget.
- **Stages:** 10 fjender pr. stage med en boss til sidst. Fjendernes stats ganges med ca. 1,12 pr. stage (skal tunes), så der opstår en naturlig mur, hvor runnet slutter.
- **Level i runnet:** Drab giver XP, og hvert level giver flere grund-stats. Helten starter på level 1 igen efter døden.
- **Abilities** låses op løbende. Hver har sin egen bjælke under helten og bruges automatisk.
  - Ild: en stor enkelt skade.
  - Skjold: absorberer skade.
  - Helbred: giver HP tilbage.
  - **Stun/Slow:** skubber fjendens bjælke tilbage. Den type mekanik findes kun, fordi kampen bruger bjælker.
  - **Haste:** fylder heltens egen bjælke hurtigere.
- **Loft på angrebshastigheden:** Over ca. 5 slag i sekundet bliver overskuddet til flere slag pr. fuld bjælke (vises som "×3"). Det holder skærmen læsbar.
- **Fjendetyper med modsvar** (kommer senere):

| Fjendetype | Modsvar |
|---|---|
| Skjold | Store slag |
| Sværm | Hastighed |
| Regenererende | Burst |
| Pansret | Høj DMG |

- **Spillehastighed:** ×1, ×2 og ×4 låses op undervejs. Runs i starten varer 1-3 minutter.
- **Lille visuel detalje (valgfri):** Heltens stjerne får flere takker, når den stiger i level, og bosser er større former med flere takker.

## 2. Slot-maskinen: meta-progressionen
- **Start:** 1 rulle med 2 positioner, HP og DMG. Hvert spin giver en permanent stat, der stacker (inspireret af relic-systemet i Idle Obelisk Miner).
- **Du bygger selv rullerne:** Hver rulle har et antal positioner, som du fylder med de stats, du vil have. Det, du lægger på rullen, bestemmer chancerne. Fx 3× DMG og 1× HP giver 75 % DMG.
- **Combos:** Ens symboler i træk fra venstre giver en multiplikator:

| I træk | Multiplikator |
|---|---|
| 2 | ×2 |
| 3 | ×5 |
| 4 | ×15 |
| 5 | ×50 |

- **Dilemmaet:** Alt på DMG giver store combos, men så dør helten af for lidt HP. Specialisering mod balance er det løbende valg.
- **Manipulation af RNG:**
  - **Hold:** lås en rulle til næste spin.
  - **Nudge:** ryk en rulle ét felt efter spinnet. Aktive spillere nudger selv, og auto-nudge kan optjenes.
  - **Specialsymboler:** Wild (tæller som alt), Ekko (kopierer nabo-rullen) og Dobbelt (tæller to gange).
- **"Spin alle":** Afvikler mange spins på et par sekunder med et resumé og fremhævede combos. Resultatet beregnes direkte, og kun et udsnit animeres.
- **Lofter og andel:** Hver stat har et loft. Maskinen skal stå for ca. 25-40 % af styrken, målt i log-skala. Det tunes med en balance-simulering.

## 3. Prestige
- **Nulstiller:** de stats, slot-maskinen har givet.
- **Giver:** prestige-valuta, beregnet ud fra den højeste stage.
- **Valutaen bruges på maskinen selv:** flere ruller, flere positioner, nye stat-symboler, levels på symboler, specialsymboler, Hold og Nudge.
- **Senere** kan der komme flere rækker og linjer, så hvert spin giver mange combos.

## 3b. Lange runs og parallelle lag
- **Runs må gerne vokse:** Først varer de 1-3 minutter, senere timer eller dage, så længe helten grinder for spilleren, også offline.
- **Når runs bliver lange, åbner nye lag,** som spilleren kan engagere sig i, mens runnet kører. Idéer:
  - **Ekspeditioner:** sekundære helte sendes på missioner med realtids-timere efter materialer.
  - **Forskning og smedje:** opgraderinger i kø med realtids-timere (som Labs i The Tower).
  - **Boss-raids og udfordringer:** separate kampe med egne regler. De bruger de samme stats og giver unikke belønninger.
  - **Maskinværkstedet:** crafting af specialsymboler og forbedring af ruller.
  - **Senere:** asynkrone ligaer.
- **Princip:** Hvert parallelt lag har sin egen rytme (minutter, timer og dage), så der altid er noget at gøre, når man kigger ind. Intet kræver, at appen er åben.
- **Offline-beregning:** Når runs bliver lange, simuleres runnet ægte offline i stedet for at blive estimeret. Det kan lade sig gøre, fordi kampen er deterministisk.
- **Grafik:** Symbolerne i prototypen er pladsholdere. Der skal laves rigtige assets.

## 4. Oplåsningsrækkefølge: de første 30 minutter (prototypens mål)

| Tid | Hvad sker der |
|---|---|
| 0:00 | Helten går, kæmper og dør hurtigt. 1 rulle med HP og DMG |
| ~3 min | Rulle 2, så de første combos bliver mulige |
| ~6 min | Nyt stat-symbol: Hastighed |
| ~10 min | Første ability (Ild) |
| ~15 min | Første boss-stage, og Hold låses op |
| ~25-30 min | Første prestige |

## 5. Idle og offline
- Helten farmer, dør og starter forfra af sig selv. Spins hober sig op, også offline, med et loft der kan hæves.
- Kampen er deterministisk og tick-baseret, så offline-tid og balance kan simuleres lynhurtigt.
- Auto-spin og auto-nudge optjenes. De kan ikke købes.

## 6. Teknik
- TypeScript og break_eternity.js til store tal.
- Simuleringen er adskilt fra UI'et og kører med et fast tick.
- Gem lokalt med eksport og import.
- Bygges til browseren først.

## 7. Risici
- **Gambling-associationen:** Spins må aldrig kunne købes for rigtige penge. Undgå kasino-grafik som frugter, 7-taller og håndtag.
- **Luck be a Landlord:** Vi undgår dets grid, hvor symbolerne påvirker hinanden. Vores egen idé er, at man selv sammensætter rullerne, og at de fodrer en helt.
- **ATB-kamp kan blive passiv at se på:** Den holdes levende med fjendetyper, abilities og "juice" (slag-blink, knockback og skadetal).
- **Runs må ikke vokse til timer:** Vi giver mulighed for at starte på en højere stage og holder fjende-skaleringen stejl.
