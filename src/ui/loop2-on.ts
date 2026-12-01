// 20-mobs runs og Gold Shop 2.0 er spillets model (Jacobs grønne lys 1. dec. 2026): kontakten tændes her, før noget andet i UI'et læser kernens tal.
// Den tænder også Core Loop 2.0, som modellen bygger på. main.ts importerer denne fil først. Kernens tests og simulatoren tænder og slukker selv
// (setRuns og setLoop2), så de ældre modeller kan måles ved siden af.
import { setRuns } from '../core/index';

setRuns(true);
