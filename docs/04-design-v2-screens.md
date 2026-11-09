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
- **Collect all** øverst.
- **Hvert kort indeholder:**
  - **Header:** heltens navn og Lv, zone og mob, fx "Forest · Bear T2".
  - **Banen:** helten går mod højre og møder fjender, og begge slår, når deres angrebsbjælke er fuld.
  - **Footer:** Loot n/50, XP +x (markeret når der er nok til et level up), Gold +x, Kills på den valgte mob og en Collect-knap.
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
- **Indsamling:** XP, guld og loot hober sig op på kortet, og helten stiger først i level, når du trykker Collect.
- **Loot-loft:** 50 items fra start. Når tasken er fuld, går loot tabt, men XP og guld tæller stadig. Tasken kan gøres større med en prestige-opgradering.

## Collect
- **Guld** går i pungen.
- **Loot** går i den fælles stash.
- **XP** går til helten, som stiger i level med det samme.
- **Besked:** En kort toast viser fx "Lv 9 (+1) · +310 gold · +50 items · 12 lost".
- **Intet ark ved Collect.** Det hurtige stat-ark er droppet indtil videre (ide til senere).
- **Mærke på heltekortet:** Ubrugte point vises som "N POINTS" på heltekortet, og et tryk på mærket åbner Hero-skærmen.

## Hero-skærmen (This Prestige)
- **Øverst** en vælger mellem heltene, samme valg som på Gear og Zones.
- **Helteboksen** viser:
  - navn og level
  - XP-bjælke
  - zone og Max floor
  - afledte tal: Damage, Health, Attack speed og Loot chance, hvor gear-bonussen er regnet med
- **Gear-overblik:** Tier pr. slot (fælles for alle helte), med låste slots og en knap til "Manage gear".
- **Stats:** Strength, Vitality, Agility og Luck med +1 og +5, og antallet af point, der kan bruges.
- **Prestige:** Level og stats nulstilles, men gear bliver.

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
