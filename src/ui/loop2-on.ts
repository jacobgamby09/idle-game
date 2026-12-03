// Cards & Booster Packs er spillets model (Jacobs grønne lys 3. dec. 2026, version 75): kontakten tændes her, før noget andet i UI'et læser kernens tal.
// Den tænder også 20-mobs runs og Core Loop 2.0, som modellen bygger på. main.ts importerer denne fil først. Kernens tests og simulatoren tænder og
// slukker selv (setCards, setRuns og setLoop2), så de ældre modeller kan måles ved siden af.
import { setCards } from '../core/index';

setCards(true);
