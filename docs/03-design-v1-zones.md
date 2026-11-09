# Designudkast v1: zoner, loot og Vogteren

*3. november 2026. Afløser slot-sporet (design-v0.md). Navne og tal er pladsholdere. Prototype: /home/user/spil/prototype-zoner/.*

## Kernen
- **Kamp:** Den simple bjælkekamp fra Jacobs skitse. Helten går mod højre, møder fjender, og begge slår, når deres angrebsbjælke er fuld.
- **Zoner:** Hver zone har 5 stages med 4 kampe pr. stage. Den sidste kamp i stage 5 er zonens boss. Når en zone er klaret, åbner den næste.
- **Død:** Helten starter zonen forfra fra stage 1, men beholder XP og level. Efter 3 nederlag i træk trækker den sig en zone tilbage, farmer og prøver igen, når "Ryk videre" er slået til.
- **Stat points:** Fast XP pr. drab, og 3 point pr. level, som spilleren fordeler selv:

| Stat | Effekt |
|---|---|
| Styrke | Flad skade (vigtig mod panser) |
| Vitalitet | Liv |
| Smidighed | Angrebshastighed |
| Held | Dropchance og guld |

  Auto-fordeling er en meta-opgradering.

## Loot tables
- **Normale fjender:**
  - guld
  - 22 % chance for zonens materiale
  - 3 % chance for udstyr
  - Chancerne ganges med drop-multiplikatoren.
- **Elite (fra Vogteren niveau 2):** 6 % af fjenderne. Garanteret udstyr, mindst Magisk, og dobbelt materiale.
- **Boss:**
  - 8× guld
  - 4-6 materialer
  - garanteret udstyr, mindst Magisk
  - en chance for zonens **trofæ**
- **Udstyr:** Tre slots (våben, rustning og amulet) og fire sjældenheder (Almindelig, Magisk, Sjælden og Episk). Værdien vokser med zonen og sjældenheden. Det bedste tages automatisk på, og resten sælges.
- **Trofæer:** Maks 10 pr. zone. Hver zone giver sin egen bonus, fx liv, skade, hastighed, drop, XP eller guld. Trofæerne **overlever Kollaps**, så de er spillets samling.

## Materialer, værksted og lejre
- **Værkstedet:** Hver zones materiale bruges i sit eget spor. Skind giver liv, Harpiks hastighed, Malm skade, Runesten drop, Sumpkrystal XP, og Glød guld. Så er gamle zoner værd at farme, og flere helte giver mening.
- **Lejre:** Klarede zoner kan få en lejr, der producerer guld og materiale af sig selv, også offline.

## Prestige: Kollaps
- **Sjæle samles løbende** fra hvert drab. Højere zoner og bosser giver langt flere.
- **Kollaps nulstiller** level, stats, zoner, guld, materialer, udstyr, værksted og lejre.
- **Du beholder** sjæle, meta-opgraderinger, trofæer og Vogteren.
- **Meta-opgraderinger:**
  - Kraft
  - Lærenem (XP)
  - Heldig (drop)
  - Talent (+1 point pr. level)
  - Genvej (start 10 levels højere)
  - Auto-fordeling
  - Spillehastighed
  - Faste lejre

## Vogteren (vores pendant til Obelisken)
- **Mekanik:** En port med panser og liv. Skaden gemmes mellem forsøgene, og hvert forsøg varer 15 sekunder. Panseret trækkes fra hvert slag, så Styrke og våben tæller mest. Vogteren nulstilles ikke ved Kollaps.
- **Hvert niveau låser en ny mekanik op:**

| Niveau | Låser op |
|---|---|
| 1 | Lejre |
| 2 | Elite-fjender |
| 3 | Helt 2, som farmer en anden zone samtidig med 60 % styrke |
| 4+ | Ikke designet endnu |

## Tempo i prototypen (simuleret, aktiv spiller)

| Tid | Hvad sker der |
|---|---|
| ~3 min | Zone 1 klaret |
| ~6 min | Vogteren niveau 1: Lejre |
| ~10 min | Zone 3 klaret og første Kollaps |
| ~12 min | Elite-fjender |
| ~18 min | Helt 2 |
| ~23 min | Alle 6 zoner klaret |

## Åbne spørgsmål
- Skal helt 2 og helt 3 være selvstændige helte med egne levels, stats og evt. klasser, eller spejle helt 1?
- Hvilke mekanikker skal Vogteren låse op efter niveau 3? Idéer:
  - ekspeditioner
  - crafting af udstyr
  - en zone-modifikator (sværere zoner med bedre loot)
  - automatisk udfordring
- Skal udstyr have tilfældige affixes, eller holde én fast stat pr. slot?
- Runs må gerne blive lange senere, med parallelle lag (se design-v0.md, afsnit 3b).
