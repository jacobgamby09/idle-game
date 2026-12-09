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

### Batch 2 — Alle Helte, Mount & 7 Bosser ✅ Færdig → `public/assets/heroes/`, `public/assets/bosses/`, `public/assets/mounts/`
| ID | Navn | Rolle | Status |
|---|---|---|---|
| `hero-aric` | Aric (Hero 1) | Hero (`→`), mint-teal (`#4fe0a8`) + indigo | ✅ Klar (`public/assets/heroes/`) |
| `hero-bryn` | Bryn (Hero 2) | Hero (`→`), isblå (`#7fb2ff`) + petrol (`#2c7f86`) | ✅ Klar (`public/assets/heroes/`) |
| `mount-stag` / `mount-stag-wild` | Stag | Sjældent møde (`←`) & vild kronhjort | ✅ Klar (`public/assets/mounts/`) |
| `hero-aric-stag` / `hero-bryn-stag` | Aric & Bryn på Stag | Dedikerede ridende sprites (`→`) i sadel med gevir frit foran | ✅ Klar (`public/assets/mounts/`) |
| `boss-meadow-brute` | Meadow Brute | Zone 1 Boss (`←`) — massiv horned minotaur-brute med kølle | ✅ Klar (`public/assets/bosses/`) |
| `boss-elder-treant` | Elder Treant | Zone 2 Boss (`←`) — ældgammel knudret træ-kolos med rav-kerne | ✅ Klar (`public/assets/bosses/`) |
| `boss-cave-wyrm` | Cave Wyrm | Zone 3 Boss (`←`) — krystalpansret huledrage med ametyst-ryg | ✅ Klar (`public/assets/bosses/`) |
| `boss-warden` | The Warden | World 1 Warden (`←`) — tung citadel-vogter med rune-hellebarde | ✅ Klar (`public/assets/bosses/`) |
| `boss-bone-brute` | Bone Brute | Sunken Crypt Boss (`←`) — skelet-krigsherre med knogleøkse | ✅ Klar (`public/assets/bosses/`) |
| `boss-bramble-lord` | Bramble Lord | Hollow Grove Boss (`←`) — kronet torne-monark med rod-le | ✅ Klar (`public/assets/bosses/`) |
| `boss-vault-wyrm` | Vault Wyrm | Wyrm's Vault Boss (`←`) — guldskællet skattedrage med smeltet hjerte | ✅ Klar (`public/assets/bosses/`) |

### Batch 3 — Alle 15 Mobs (9 Zone + 6 Unikke Dungeon Mobs) ✅ Færdig → `public/assets/mobs/`
- **Zone 1 (Meadow):** `mob-slime` ✅, `mob-wolf` ✅, `mob-boar` ✅
- **Zone 2 (Forest):** `mob-spider` ✅, `mob-bear` ✅, `mob-treant` ✅
- **Zone 3 (Caves):** `mob-bat` ✅, `mob-golem` ✅, `mob-wraith` ✅
- **Unikke Dungeon-varianter (Sunken Crypt / Hollow Grove / Wyrm's Vault):**
  - Sunken Crypt: `mob-crypt-skeleton` ✅, `mob-crypt-ghoul` ✅
  - Hollow Grove: `mob-thorn-spriggan` ✅, `mob-grove-hornet` ✅
  - Wyrm's Vault: `mob-ember-drake` ✅, `mob-vault-sentinel` ✅
- *(Elites & Golden Mobs kan køre med code-driven aura/guld-shader på disse sprites eller få dedikerede krone/glød-overlays.)*

### Batch 4 — Alle 33 World 1 Ikoner ✅ Færdig → `public/assets/icons/`
- **Chests (5 rarities):** `icon-chest-normal` ✅, `icon-chest-rare` ✅, `icon-chest-epic` ✅, `icon-chest-legendary` ✅, `icon-chest-mythic` ✅
- **Valutaer (4 stk.):** `icon-currency-gold` ✅, `icon-currency-scroll` ✅, `icon-currency-mark` ✅, `icon-currency-key` ✅
- **Shards (6 stk.):** `icon-shard-cxp` ✅, `icon-shard-gold` ✅, `icon-shard-scroll` ✅, `icon-shard-gear` ✅, `icon-shard-hero` ✅, `icon-shard-echo` ✅
- **Relics (6 stk.):** `icon-relic-bone-charm` ✅, `icon-relic-crypt-signet` ✅, `icon-relic-hunters-fang` ✅, `icon-relic-grove-dew` ✅, `icon-relic-wyrmscale-cloak` ✅, `icon-relic-vault-keyring` ✅
- **Keystones (3 stk.):** `icon-keystone-momentum` ✅, `icon-keystone-echo` ✅, `icon-keystone-thorns` ✅
- **Abilities (5 stk.):** `icon-ability-power` ✅, `icon-ability-flurry` ✅, `icon-ability-wind` ✅, `icon-ability-bash` ✅, `icon-ability-lust` ✅
- **Gear Slots (4 stk.):** `icon-gear-weapon` ✅, `icon-gear-armor` ✅, `icon-gear-amulet` ✅, `icon-gear-shield` ✅

## 4. Integration i spillet (✅ 100 % af World 1 integreret — Batches 1–4 færdige 28. nov. 2026)

- **Single-file build (`vite-plugin-singlefile`):** Alle **68** optimerede Retina WebP-assets (7 baggrunde, 2 helte, 4 Stag/mounted sprites, 7 bosser, 15 mobs, 33 ikoner) ligger i `src/ui/art/assets/` og indlejres automatisk i `dist/index.html` (`1.018 KB` / `542 KB` gzip). Fuld-opløsnings masterfiler ligger i `public/assets/`.
- **Nyt asset-modul:** `src/ui/art/hd.ts` (preloader, `drawHdBg` med sømløs spejlet zone-scroll og låst `82,5 %` gulvlinje, dedikerede ridende Stag-helte `hero-aric-stag` / `hero-bryn-stag`, hit-flash, låste silhuetter, Elite-aura, Golden Mob-skær, alle 33 ikoner samt unik dungeon-mapping for Sunken Crypt, Hollow Grove og Wyrm's Vault).
- **Opgraderede skærme & renderere:** `src/ui/battle/lane.ts`, `src/ui/SpriteIcon.svelte`, `src/ui/Icon.svelte`, `src/ui/zones/SceneStrip.svelte`, `src/ui/DungeonsScreen.svelte`, `src/ui/DelveRun.svelte`, `src/ui/DungeonRun.svelte`, `src/ui/ChestsScreen.svelte`, `src/ui/chest/ShardSheet.svelte`, `src/ui/chest/art.ts`, `src/ui/BossBlock.svelte`, `src/ui/ascension/portrait.ts`, `src/ui/MountsScreen.svelte`.
- **Playtest-rettelser:** `mob-slime` vendt mod venstre (`←`), kompakt boss-ikon i `BossBlock.svelte` forstørret (`1.5×`), og stående helt+hjort erstattet af dedikerede ridende `hero-aric-stag` / `hero-bryn-stag` sprites.
- **Verificeret:** `npm run check` (0 fejl, 0 advarsler), `npm test` (298/298 bestået), `npm run build` (grøn).

---

### Batch 5A — Core Loop 2.0 & Mining Assets (16 stk.) ✅ Færdig (30. nov. 2026) → `public/assets/` & `src/ui/art/assets/`
| ID | Navn | Kategori | Sti (WebP bundle) | Status |
|---|---|---|---|---|
| `bg-mine` | The Deep Mine | Mine Background | `backgrounds/bg-mine.webp` (`19 KB`) | ✅ Klar |
| `vein-copper` | Copper Vein | Depth 1 Malmåre | `mining/vein-copper.webp` (`4.2 KB`) | ✅ Klar |
| `vein-iron` | Iron Vein | Depth 2 Malmåre | `mining/vein-iron.webp` (`4.2 KB`) | ✅ Klar |
| `vein-deepstone` | Deepstone Vein | Depth 3 Malmåre | `mining/vein-deepstone.webp` (`3.6 KB`) | ✅ Klar |
| `vein-rich` | Rich Ore Vein | Sjælden rig åre | `mining/vein-rich.webp` (`5.3 KB`) | ✅ Klar |
| `vein-geode` | Crystal Geode | Sjælden Gem-geode | `mining/vein-geode.webp` (`4.4 KB`) | ✅ Klar |
| `boss-copper-crusher` | Copper Crusher | Depth 1 Mine Boss (`←`) | `bosses/boss-copper-crusher.webp` (`10.1 KB`) | ✅ Klar |
| `boss-iron-colossus` | Iron Colossus | Depth 2 Mine Boss (`←`) | `bosses/boss-iron-colossus.webp` (`9.5 KB`) | ✅ Klar |
| `boss-deepstone-tyrant` | Deepstone Tyrant | Depth 3 Mine Boss (`←`) | `bosses/boss-deepstone-tyrant.webp` (`10.0 KB`) | ✅ Klar |
| `icon-pickaxe` | Mining Pickaxe | Mining UI Ikon | `icons/icon-pickaxe.webp` (`1.9 KB`) | ✅ Klar |
| `icon-gem-ruby` | Ruby Gem | Crit Damage Gem | `icons/icon-gem-ruby.webp` (`1.2 KB`) | ✅ Klar |
| `icon-gem-topaz` | Topaz Gem | Crit Chance Gem | `icons/icon-gem-topaz.webp` (`1.8 KB`) | ✅ Klar |
| `icon-gem-emerald` | Emerald Gem | Leech Gem | `icons/icon-gem-emerald.webp` (`1.2 KB`) | ✅ Klar |
| `icon-gem-sapphire` | Sapphire Gem | Ability Power Gem | `icons/icon-gem-sapphire.webp` (`1.3 KB`) | ✅ Klar |
| `icon-gem-amethyst` | Amethyst Gem | Gold/Mining Gem | `icons/icon-gem-amethyst.webp` (`1.4 KB`) | ✅ Klar |
| `icon-relic-traveler` | Traveler's Charm | Intro Dungeon Relic | `icons/icon-relic-traveler.webp` (`2.2 KB`) | ✅ Klar |

### Batch 5B — Nye Core Loop 2.0 Ability-ikoner (4 stk.) ✅ Færdig (1. dec. 2026) → `public/assets/icons/` & `src/ui/art/assets/icons/`
| ID | Navn | Kategori | Sti (WebP bundle) | Status |
|---|---|---|---|---|
| `icon-ability-execute` | Execute | Boss/Elite Finisher Ability | `icons/icon-ability-execute.webp` (`3.9 KB`) | ✅ Klar |
| `icon-ability-rush` | Rush | AFK Zone-Tempo Ability | `icons/icon-ability-rush.webp` (`4.2 KB`) | ✅ Klar |
| `icon-ability-iron-skin` | Iron Skin | Armor Buff Ability | `icons/icon-ability-iron-skin.webp` (`4.9 KB`) | ✅ Klar |
| `icon-ability-plunder` | Plunder | Gold/Loot Utility Ability | `icons/icon-ability-plunder.webp` (`5.2 KB`) | ✅ Klar |

### Batch 6A — World 1 Booster Packs (5 stk.) ✅ Færdig (2. dec. 2026) → `public/assets/cards/` & `src/ui/art/assets/cards/`
| ID | Navn | Kategori | Sti (WebP bundle) | Status |
|---|---|---|---|---|
| `pack-standard` | Standard Pack | Alle åbne World 1-sæt | `cards/pack-standard.webp` (`13.7 KB`) | ✅ Klar |
| `pack-offense` | Offense Pack | Offense Set Pack | `cards/pack-offense.webp` (`15.8 KB`) | ✅ Klar |
| `pack-survival` | Survival Pack | Survival & Tempo Set Pack | `cards/pack-survival.webp` (`14.4 KB`) | ✅ Klar |
| `pack-fortune` | Fortune Pack | Fortune & Loot Set Pack | `cards/pack-fortune.webp` (`15.7 KB`) | ✅ Klar |
| `pack-mining` | Mining Pack | Mining Set Pack | `cards/pack-mining.webp` (`15.4 KB`) | ✅ Klar |

### Batch 6B — Pixel-Art TCG Kortrammer (5 stk.) & Alle 24 World 1 Kort-illustrationer ✅ Færdig (2. dec. 2026) → `public/assets/cards/` & `src/ui/art/assets/cards/`
- **4 modulære TCG-rammer med transparent billedvindue + 1 kortbagside** (`215×320` master PNG/WebP, `129×192` bundle WebP — **25,9 KB samlet**):
  - `card-frame-common` (`cards/card-frame-common.webp`), `card-frame-rare` (`cards/card-frame-rare.webp`), `card-frame-epic` (`cards/card-frame-epic.webp`), `card-frame-legendary` (`cards/card-frame-legendary.webp`), `card-back` (`cards/card-back.webp`).
  - **CSS-komposition i `<CardView>`:** Billedvinduet i alle 4 rammer er **100 % transparent**, så kortets illustration (`cards/art/card-*.webp`, `object-fit: cover`) placeres **BAG** rammen på **`left: 9.8%; top: 11.6%; width: 79.5%; height: 41.6%;`** — så hjørnenitter, banner-kant og de gyldne Legendary-vinger automatisk ligger knivskarpt *foran* motivet!
- **Alle 24 World 1 kort-illustrationer** (`160×160` master PNG/WebP, `96×96` bundle WebP i `cards/art/` — **102,9 KB samlet for alle 24!**):
  - **Offense Set:** `card-sharpened-blade`, `card-quickstep`, `card-keen-eye`, `card-armor-breaker`, `card-boss-slayer`, `card-arcane-focus`
  - **Survival & Tempo Set:** `card-iron-heart`, `card-campfire-rest`, `card-swift-stride`, `card-steel-guard`, `card-vanguard-shield`, `card-fast-track`
  - **Fortune & Loot Set:** `card-gold-pouch`, `card-quick-study`, `card-clear-spoils`, `card-dungeon-greed`, `card-scroll-scavenger`, `card-relic-polish`
  - **Mining Set:** `card-ore-cart`, `card-heavy-pick`, `card-miners-stride`, `card-vein-radar`, `card-forge-craft`, `card-motherlode`

### Batch 7A — Dedikerede Mining Ore UI-ikoner (3 stk.) ✅ Færdig (9. dec. 2026) → `public/assets/icons/` & `src/ui/art/assets/icons/`
- **3 knivskarpe High-Craft Pixel Art Ore-ikoner** (erstatter den farvede 45°-CSS-firkant `.pip` og nedskalerede mine-klipper på Mining, Upgrades og The Forge; `128px` master PNG + `64px` lossless WebP, 0 halo på `#121026`):
  - `icon-ore-copper`: `icons/icon-ore-copper.webp` (`64×56`) — varm metallisk kobberklump (`#d08a52`)
  - `icon-ore-iron`: `icons/icon-ore-iron.webp` (`64×62`) — tung sølv-blå jernklump (`#aab7c8`)
  - `icon-ore-deepstone`: `icons/icon-ore-deepstone.webp` (`58×64`) — ametyst-violet krystalklynge (`#8f7bea`)

### Batch 8 — Fremtidige Sprints
- **Fishing & Hero 3:** Fiskesø-baggrund, fisk, fiskestang, Hero 3 sprite
- **Companions (Pets):** Fysiske ledsager-sprites til kamp/mining
