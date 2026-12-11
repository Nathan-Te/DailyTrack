import { fr } from "./catalogue.accueil.fr";
import { en } from "./catalogue.accueil.en";
import { fr as menuFr } from "./catalogue.accueil.menu.fr";
import { en as menuEn } from "./catalogue.accueil.menu.en";

// La zone « accueil » en français et en anglais, réunis : pour les tests (parité des catalogues). Le jeu, lui, ne charge que le français au départ (i18n.ts) ;
// lot TCG5 : les textes du menu de CrazyGames (`catalogue.accueil.menu.*.ts`) viennent avec son module (`menu/menu.ts`).
export const CATALOGUE_ACCUEIL = { fr: { ...fr, ...menuFr }, en: { ...en, ...menuEn } };
