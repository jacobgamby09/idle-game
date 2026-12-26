// Klienten bruger Frontier. Tænd Atlas før UI og save-load læser kernens regler.
// main.ts importerer denne fil først. Kernens tests og simulatorerne tænder og slukker selv (setAtlas, setCards, setRuns og setLoop2),
// så de ældre modeller kan måles ved siden af.
import { setAtlas } from '../core/index';

setAtlas(true, 'frontier');
