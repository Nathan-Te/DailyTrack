import { calendrierDuCodePartout } from "../src/bascules";

// Lot JC1 : depuis la bascule vers g27, les jours d'avant elle ne se génèrent plus avec le code courant (ils viennent de leurs fichiers figés). Les tests qui génèrent à froid des dates
// passées (60 ou 365 dates depuis le premier jour) importent ce module, qui installe le calendrier « le générateur du code partout » pour le fichier de test. Les tests du calendrier
// lui-même (`bascules.test.ts`) ne l'importent pas.
calendrierDuCodePartout();
