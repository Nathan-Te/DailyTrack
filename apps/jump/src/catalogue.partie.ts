import { en } from "./catalogue.partie.en";
import { fr } from "./catalogue.partie.fr";
import { en as tutorielEn } from "./catalogue.tutoriel.en";
import { fr as tutorielFr } from "./catalogue.tutoriel.fr";

// La zone « partie » en français et en anglais, réunis : pour les tests (parité des catalogues) et l'inventaire des traductions. Le jeu ne charge que le français au départ (i18n.ts). Lot JCG4 : les textes du
// tutoriel (`catalogue.tutoriel.*.ts`) sont réunis ici, mais le jeu ne les charge qu'avec le module du tutoriel (`tutoriel/course-tutoriel.ts`, `ajouterTextes`) : ils ne pèsent pas sur le premier chargement.
export const CATALOGUE_PARTIE = { fr: { ...fr, ...tutorielFr }, en: { ...en, ...tutorielEn } };
