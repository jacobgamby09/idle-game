// Atlas er spillets model (Jacobs grønne lys 4. dec. 2026, version 84): World Map = Talent Tree, og Booster Packs som drops. Kontakten tændes her,
// før noget andet i UI'et læser kernens tal. Den tænder også Cards & Booster Packs, 20-mobs runs og Core Loop 2.0, som modellen bygger på.
// main.ts importerer denne fil først. Kernens tests og simulatorerne tænder og slukker selv (setAtlas, setCards, setRuns og setLoop2),
// så de ældre modeller kan måles ved siden af.
import { setAtlas } from '../core/index';

setAtlas(true);
