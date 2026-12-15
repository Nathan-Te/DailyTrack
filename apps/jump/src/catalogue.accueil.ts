import { en } from "./catalogue.accueil.en";
import { fr } from "./catalogue.accueil.fr";
import { en as menuEn } from "./catalogue.menu.en";
import { fr as menuFr } from "./catalogue.menu.fr";
import { en as menuDuJourEn } from "./catalogue.menu.dujour.en";
import { fr as menuDuJourFr } from "./catalogue.menu.dujour.fr";

// La zone « accueil » en français et en anglais, réunis : pour les tests (parité des catalogues). Le jeu ne charge que le français au départ (i18n.ts). Lot JCG5 : les textes du menu principal
// (`catalogue.menu.*.ts`, ceux de Du Jour à part) sont réunis ici, mais le jeu ne les charge qu'avec le module du menu (`menu/course-menu.ts`, `ajouterTextes`) : ils ne pèsent pas sur le premier chargement.
export const CATALOGUE_ACCUEIL = { fr: { ...fr, ...menuFr, ...menuDuJourFr }, en: { ...en, ...menuEn, ...menuDuJourEn } };
