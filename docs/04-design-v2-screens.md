# Design v2: skærme, kamp og gear

*3. november 2026. Afløser layoutet i prototype 0.2. Al tekst i spillet er på engelsk, og vi taler dansk.*

## Navigation (som i Idle Obelisk Miner)
- **Battle er hjemmeskærmen** og ligger altid nederst i stakken.
- **Top-HUD** bliver stående på alle skærme: Gold nu, prestige-valuta og andre valutaer senere.
- **Bundbaren** har én stor **Menu**-knap (gitter-ikon), som bliver til **X**, når menuen er åben.
- **Menuen** er et gitter af felter, grupperet efter hvad der overlever en prestige:
  - **Permanent:** fx Prestige, Warden og senere systemer
  - **This Prestige:** fx Zones og Upgrades
  - **Miscellaneous:** Stats, Options og Logs
- **Låste felter** vises med en hængelås og deres krav.
- **Pins** (genveje på kampskærmen) kommer senere som noget, man låser op.

## Battle-skærmen
- **Heltekort:** Ét kort pr. helt, som man scroller igennem. Til at begynde med er der kun én helt.
- **Hvert kort indeholder:**
  - **Header:** heltens navn og Lv, zone og mob, fx "Forest · Bear T2", og et "N POINTS"-mærke, når der er ubrugte points.
  - **Banen:** helten går mod højre og møder fjender, og begge slår, når deres angrebsbjælke er fuld. Drops popper op, og "LEVEL UP" vises live.
  - **Footer:** XP-bjælke og tællere som Kills på den valgte mob og drops. Der er ingen Collect-knap.
- **Der er ingen zonevælger på kampskærmen.**

## Kamp-loopet
*Revideret 8. november 2026. Afløser floors 1-10, som wireframen stadig viser.*

- **Struktur:** World → Zones → Mobs + én boss pr. zone.
- **Mobs:** En zone har 3-4 mobs i stigende tiers. Alle mobs i en åben zone kan vælges frit, og det er sværhedsgraden, der bestemmer, hvor man kan farme. Hver mob har sin egen drop table.
- **Farming:** Helten kæmper mod den samme mob igen og igen, indtil man sender helten et andet sted hen. Kills tælles pr. mob.
- **Død:** En kort respawn-pause, og så fortsætter helten mod samme mob. Straffen for en for stærk mob er langsom farming.
- **Boss:** Hver zone har én boss med et indgangskrav, fx "Kill 100 Wolves and 50 Bears". Bossen klares én gang, kan ikke farmes og låser næste zone op.
- **Bossforsøg:** Én helt kæmper og skal klare bossen i ét hug. Dør helten, stopper forsøget, og skaden gemmes ikke. Når kill-kravet er opfyldt, er det gratis at prøve igen.
- **Bossbelønning:** En engangsbelønning med lidt premium currency og en currency, der fodrer andre mekanikker (inspireret af IOM).
- **Warden:** En større og markant sværere boss, der låser en ny world op. Samme mekanik som zone-bosserne i en større størrelse.
- **Unlocks af mekanikker** spredes ud over forskellige milestones og hænger ikke kun på Wardens.
## Belønninger
*Revideret 9. november 2026. Collect og tasken med loft er fjernet.*

- **Alt tæller med det samme:** Guld går i pungen, loot i den fælles stash, og XP til helten, som stiger i level, så snart der er nok.
- **Ingen grænse på loot.** Gear er bare type og tier, så der er ingen grund til en taske.
- **Grunde til at kigge forbi** skal være beslutninger, der venter: ascension og traits (når de er bygget), merges, bosser, der er klar, og helte, der er vokset fra deres zone. Senere kommer måske et loft på offline-tid og lag med timere. De må ikke straffe den, der er væk.

## Heroes-skærmen (This Prestige)
*Revideret 11. november 2026. Stat points og heltevælgeren er fjernet. Se CLAUDE.md for hele retningen for helte, XP efter level og ascension.*

- **Øverst det fælles gear:** Tier pr. slot (gælder alle helte) og en knap til "Manage gear".
- **Én boks pr. helt** med:
  - navn og level
  - XP-bjælke
  - zone og mob (et tryk åbner Zones med den helt valgt)
  - Damage, Health og attack speed, hvor gear-bonussen er regnet med
- **Ingen stat-fordeling.** Hvert level giver faste tal (+3 Damage og +15 Health som pladsholdere).
- **Kommer senere:** heltens ascension (currency, traits og en Ascend-knap) i samme boks.

## Gear (én skærm: spor pr. slot og merge)
*Revideret 8. november 2026. Afløser gear pr. helt med Equip/Unequip og stash-filtre, som wireframen stadig viser.*

- **Gear er fælles for alle helte.** Slots: Weapon, Armor og Amulet. Flere slots låses op senere.
- **Én item-type pr. slot.** Tiers kan få egne navne senere.
- **Højeste tier gælder altid:** Hver slot bruger den højeste tier, man nogensinde har fundet eller merget. Den er permanent låst op, så man kan aldrig miste kraft ved at merge.
- **Ingen Equip eller Unequip.** Items i stashen er kun brændstof til merge.
- **Skærmen viser én liste pr. slot:**
  ```
  WEAPON                 Current: T3 · +20% damage
  T1  ×5   [Merge]
  T2  ×3   [Merge]
  T3  ×1
  ```
- **Merge:** 3 ens af samme tier bliver til 1 af næste tier, direkte fra linjen. Alt er manuelt, og der er ingen auto-merge.
- **Bonus fordobles pr. tier:**

| Tier | Bonus |
|---|---|
| T1 | +5 % |
| T2 | +10 % |
| T3 | +20 % |
| T4 | +40 % |

  Højere tiers kan senere få en ekstra effekt.
- **Ingen RNG-stats:** Fremskridt er et spørgsmål om farming.
- **Hver mob dropper bestemte slots og tiers**, så man vælger mob efter det gear-spor, man mangler. Sværere mobs og senere zoner dropper højere tiers direkte.

## Zones-skærmen
- **Én sektion pr. zone** med en liste af mobs. Hver mob viser:
  - tier og sværhedsgrad
  - drop table, fx "Armor T1"
  - antal kills
  - en knap til at sende en helt dertil
- **Nederst i sektionen** står bossen med indgangskravene som fremskridtsbjælker.
- **Låste zoner** viser kravet, fx "Defeat the Meadow boss".

## Flere helte
- **Parallelle farmere:** Hver zone dropper bestemte slots, så helte i forskellige zoner fodrer forskellige gear-spor på samme tid.
- **Det, der adskiller dem,** er level, prestige level og zone. Klasser venter vi med.
- **Hver helt har egne** level og stats.
- **Gear, stash og guld er fælles.**

## Ikke besluttet endnu
- Prestige: navn, valuta og meta-opgraderinger. Er prestige pr. helt eller fælles? (Gear og stash overlever, det er besluttet.)
- Warden: endeligt navn
- Hvilke milestones findes, og hvad låser hver op
- Currencies: navne, hvad premium currency bruges til, og om mobs også giver mekanik-currency løbende- Hvordan helt 2 og flere låses op
- Auto-advance, Auto-collect og pins
- Navne på zoner og items
