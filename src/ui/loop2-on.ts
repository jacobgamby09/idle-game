// Core Loop 2.0 er spillets model (Jacobs grønne lys 1. dec. 2026): kontakten tændes her, før noget andet i UI'et læser kernens tal.
// main.ts importerer denne fil først. Kernens tests og simulatoren tænder og slukker selv (setLoop2), så den gamle model kan måles ved siden af.
import { setLoop2 } from '../core/index';

setLoop2(true);
