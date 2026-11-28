# Asset Manifest & Style Bible — Visual Upgrade

**Ansvarlig:** Asset Manager (Antigravity)  
**Opdateret:** 28. november 2026  
**Mål:** Total visuel opgradering af spillet fra 16×16 tekstgitre til **High-Craft Pixel Art** (*Celeste / Shovel Knight / Dead Cells*-niveau) leveret som optimerede, transparente PNG/WebP-assets i `public/assets/`.

---

## 1. Style Bible (Låst visuel rettesnor)

Alle fremtidige assets i Batch 1–5 SKAL overholde disse regler for 100 % visuel sammenhæng på tværs af Battle, Dungeons, The Spire, Chests og fremtidige systemer:

| Regel | Specifikation |
|---|---|
| **Art Style** | High-Craft 16-bit / 32-bit Indie Pixel Art (skarp pixel-grid, håndtegnet shading, ingen blød anti-aliasing, ingen blur, ingen "AI painterly gradients"). |
| **Konturfarve (Outline)** | Dyb indigo-violet `#181330` (aldrig ren sort `#000000`). Ubrudt 1 art-pixel kontur omkring alle figurer og ikoner. |
| **Farveseparation** | **Helte** i kølige farver: Aric = mint-teal (`#4fe0a8`) + indigo-rustning (`#3f46a0`); Bryn = isblå (`#7fb2ff`) + petrol (`#2c7f86`). **Fjender & bosser** i varme farver (ben/elfenben, okker, bronze, crimson, rav/ild, kobber) så de altid popper mod baggrunden. |
| **Lyskilde** | Konsekvent overlys fra **øverst til venstre** (top-left highlights), kolde indigo-violette skygger nederst til højre. |
| **Retning (Facing)** | Helte, Mounts (ridende) & Companions vender **mod højre** (`→`). Mobs, Bosser & vilde Mounts vender **mod venstre** (`←`). |
| **Baggrunde** | Side-scrolling 2D platform-perspektiv med rolig atmosfærisk midterzone (så figurer og HP-bars altid kan læses), tydelig horisontal gulvkant ca. 80–82 % nede i billedet med en lys overkant, der adskiller gulv fra baggrund. |
| **Teknisk Pipeline** | Genereres på kontrastfarvet chroma-key baggrund (for fremtidige batches: ren lys grå-lavendel eller `#FF00FF`, aldrig mørk indigo, så `#181330`-konturer bevares 100 % rent) → Nearest-Neighbor skalering → Transparent PNG + WebP i `public/assets/`. Renders altid med `image-rendering: pixelated` / `ctx.imageSmoothingEnabled = false`. |
| **Målstørrelser (Web/Mobil)** | Mobs: ~`96–128px` højde · Helte: `160px` højde · Bosser: `240px` højde · Ikoner: `128px` højde (transparent WebP ~5–25 KB) · Baggrunde: `645×360` (WebP q90 ~30–60 KB). |

### Standard Prompt-skabelon (Sprites)
> `High-craft 16-bit indie pixel art sprite (Shovel Knight / Dead Cells / Celeste style) of [SUBJECT], facing [left/right], crisp clean pixel grid with no anti-aliasing and no blur, deep indigo-violet (#181330) 1-pixel outlines (never pure black), top-left lighting with cool indigo shadows, [PALETTE NOTES], full body centered with generous margin, isolated on a completely flat solid bright magenta (#FF00FF) background for clean extraction, no text, no UI, no ground shadow.`

---

## 2. Vertical Slice (Status: ✅ Godkendt 28. nov. 2026)

Placering: `public/assets/vertical-slice/`

| Asset | Filnavn | Kategori | Status |
|---|---|---|---|
| **Aric** (Hero 1) | `hero-aric.{png,webp}` | Hero (`→`) | ✅ Godkendt |
| **Bone Brute** (Sunken Crypt Boss) | `boss-bone-brute.{png,webp}` | Dungeon Boss (`←`) | ✅ Godkendt |
| **Sunken Crypt** | `bg-sunken-crypt.{png,webp}` | Dungeon Background | ✅ Godkendt (også i `backgrounds/`) |
| **Legendary Chest** | `icon-chest-legendary.{png,webp}` | Chest Icon | ✅ Godkendt |
| **Bone Charm** | `icon-relic-bone-charm.{png,webp}` | Relic Icon | ✅ Godkendt |

---

## 3. Fuld Produktionsplan (Batch 1–5)

### Batch 1 — Alle 7 World 1 Baggrunde ✅ Færdig → `public/assets/backgrounds/`
| ID | Navn | Type | Visuel retning | Status |
|---|---|---|---|---|
| `bg-meadow` | Meadow | Zone 1 | Solbeskinnet dal, bløde fjerne bakker, grøn græskant med lys overkant, vilde blomster | ✅ Klar (`640×360`) |
| `bg-forest` | Forest | Zone 2 | Tæt tusmørkeskov, dybe indigo træstammer, lysstråler gennem kronerne, mosdækket sti & svampe | ✅ Klar (`640×360`) |
| `bg-caves` | Caves | Zone 3 | Krystalgrotte, stalaktitter, glødende lilla/cyan krystaller, mørkt stengulv med lys overkant | ✅ Klar (`640×360`) |
| `bg-sunken-crypt` | Sunken Crypt | Zone Dungeon 1 | Gotisk krypt, mosdækkede søjler, fakler, gravsten og brostensgulv | ✅ Klar (`640×360`) |
| `bg-hollow-grove` | Hollow Grove | Zone Dungeon 2 | Tilgroet forbandet lund, snoede tornerødder, forfaldne druide-støtter, glødende rav-lanter | ✅ Klar (`640×360`) |
| `bg-wyrms-vault` | Wyrm's Vault | Zone Dungeon 3 | Skattekammer i dybet, dragesøjler, skjulte guldbunker i siderne, glødende lava-sprækker | ✅ Klar (`640×360`) |
| `bg-the-spire` | The Spire | Boss Tower | Højt mørkt stentårn, spidse buevinduer ud mod stjernehimmel/halvmåne, runesten på gulvet | ✅ Klar (`640×360`) |

*(Note: I koden i dag ruller zonerne med vandret parallax. Når vi integrerer i spillet, afgør vi om zonerne får 2–3 sømløse parallax-lag pr. biome eller et bredt sømløst scrollebillede.)*

### Batch 2 — Helte, Mount & Resterende Bosser → `public/assets/heroes/`, `public/assets/bosses/`, `public/assets/mounts/`
| ID | Navn | Rolle | Status |
|---|---|---|---|
| `hero-aric` | Aric (Hero 1) | Hero (`→`), mint-teal (`#4fe0a8`) + indigo | ✅ Klar (`public/assets/heroes/`) |
| `hero-bryn` | Bryn (Hero 2) | Hero (`→`), isblå (`#7fb2ff`) + petrol (`#2c7f86`) | ✅ Klar (`public/assets/heroes/`) |
| `mount-stag` / `mount-stag-wild` | Stag | Sjældent møde (`←`) & mount (`→`), gylden kronhjort | ✅ Klar (`public/assets/mounts/`) |
| `boss-bone-brute` | Bone Brute | Sunken Crypt Boss (`←`) | ✅ Klar (`public/assets/bosses/`) |
| `boss-meadow-brute` | Meadow Brute | Zone 1 Boss (`←`) — massiv horned ogre/minotaur-brute med kølle | ⏸️ Afventer image-gen kvote-reset |
| `boss-elder-treant` | Elder Treant | Zone 2 Boss (`←`) — ældgammel knudret træ-kolos med glødende rav-øjne | ⏸️ Afventer image-gen kvote-reset |
| `boss-cave-wyrm` | Cave Wyrm | Zone 3 Boss (`←`) — krystalpansret huledrage med glødende svælg | ⏸️ Afventer image-gen kvote-reset |
| `boss-warden` | The Warden | World 1 Warden (`←`) — mørk tårnvogter i tung rustning med svævende runer | ⏸️ Afventer image-gen kvote-reset |
| `boss-bramble-lord` | Bramble Lord | Hollow Grove Boss (`←`) — kronet torne-monark med piskende rødder | ⏸️ Afventer image-gen kvote-reset |
| `boss-vault-wyrm` | Vault Wyrm | Wyrm's Vault Boss (`←`) — guldskællet skattedrage med smeltet hjerte | ⏸️ Afventer image-gen kvote-reset |

> **Kvote-optimering (efter reset):** Vi genererer fremover på ren hvid `#FFFFFF`-baggrund i **2×2 / 3×2 sprite sheets** (fx 4 bosser pr. ark, 6 mobs pr. ark, 6–8 ikoner pr. ark). Det gør hele resten af World 1 (6 bosser + 15 mobs + ~26 ikoner) færdig på kun **~10–12 billedgenereringer i alt** i stedet for 47 — med endnu højere ensartethed og 100 % rene `#181330`-konturer!

### Batch 3 — Alle Mobs (9 Zone Mobs + 6 unikke Dungeon Mobs) → `public/assets/mobs/`
- **Zone 1 (Meadow):** `mob-slime` (Slime), `mob-wolf` (Wolf), `mob-boar` (Boar)
- **Zone 2 (Forest):** `mob-spider` (Spider), `mob-bear` (Bear), `mob-treant` (Treant)
- **Zone 3 (Caves):** `mob-bat` (Bat), `mob-golem` (Golem), `mob-wraith` (Wraith)
- **Valgfrie unikke Dungeon-varianter (opgraderer rummene fra genbrugte zone-mobs):**
  - Sunken Crypt: `mob-crypt-skeleton`, `mob-crypt-ghoul`
  - Hollow Grove: `mob-thorn-spriggan`, `mob-grove-hornet`
  - Wyrm's Vault: `mob-ember-drake`, `mob-vault-sentinel`
- *(Elites & Golden Mobs kan enten køre med code-driven aura/guld-shader på disse sprites eller få dedikerede krone/glød-overlays.)*

### Batch 4 — Ikoner: Chests, Shards, Relics, Keystones, Abilities & Gear → `public/assets/icons/`
- **Chests (5 rarities, lukket + evt. åben):** `normal`, `rare`, `epic`, `legendary` (✅ i Vertical Slice), `mythic`
- **Shards (6 stk.):** `cxp` (Chest XP), `gold` (Gold), `scroll` (Scroll), `gear` (Gear), `hero` (Hero XP), `echo` (Echo)
- **Relics (6 stk.):** `bone` (Bone Charm ✅), `signet` (Crypt Signet), `fang` (Hunter's Fang), `dew` (Grove Dew), `cloak` (Wyrmscale Cloak), `keyring` (Vault Keyring)
- **Keystones (3 stk.):** `momentum` (Momentum Strike), `echo` (Overkill Echo), `thorns` (Iron Thorns)
- **Abilities (5 stk.):** `power` (Power Strike), `flurry` (Flurry), `wind` (Second Wind), `bash` (Shield Bash), `lust` (Bloodlust)
- **Gear Slots (4 stk. + Tier-rammer):** `weapon` (Sword), `armor` (Chestplate), `amulet` (Amulet), `shield` (Shield)
- **Valuta-ikoner (4 stk.):** Gold Coin, Ability Scroll, Bounty Mark, Dungeon Key

### Batch 5 — Fremtidige Sprints (Sprint 2+)
- **Sprint 2 — Booster Pack Cards:** 30 World 1-kort (3 sæt à 10 kort) + Booster Pack-emballage
- **Sprint 3 — Mining:** Malmårer, hakker, barrer, ambolt/smedje, sjældne Gear Gems
- **Sprint 4 — Companions (Pets):** Fysiske ledsager-sprites til kamp/mining
