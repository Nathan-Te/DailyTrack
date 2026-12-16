import { calendrierDuCodePartout } from "@cdj/jump-sim";

// Lot JC1 : depuis la bascule vers g27, les jours d'avant elle ne se génèrent plus avec le code courant (ils viennent de leurs fichiers figés). Les tests du jeu qui génèrent à froid des
// dates passées importent ce module, qui installe le calendrier « le générateur du code partout » pour le fichier de test (même procédé que `packages/jump-sim/test/calendrier.ts`).
calendrierDuCodePartout();
