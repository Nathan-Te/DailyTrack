import { suiteTechniques } from "./helpers/techniques24";

// Lot TC1 : le générateur v24 sur vingt-cinq circuits par thème (`helpers/techniques24.ts`), en deux fichiers que Vitest lance en parallèle.
suiteTechniques(["stade", "rallye", "banquise", "nuit"]);
