import { fr } from "./catalogue.accueil.fr";
import { en } from "./catalogue.accueil.en";
import { fr as menuFr } from "./catalogue.accueil.menu.fr";
import { en as menuEn } from "./catalogue.accueil.menu.en";
import { fr as campagneFr } from "./catalogue.accueil.campagne.fr";
import { en as campagneEn } from "./catalogue.accueil.campagne.en";
import { fr as parcoursFr } from "./catalogue.accueil.parcours.fr";
import { en as parcoursEn } from "./catalogue.accueil.parcours.en";

// La zone « accueil » en français et en anglais, réunis : pour les tests (parité des catalogues). Le jeu, lui, ne charge que le français au départ (i18n.ts) ;
// lot TCG5 : les textes du menu de CrazyGames (`catalogue.accueil.menu.*.ts`) viennent avec son module (`menu/menu.ts`) ; lot PDJ1 : et ceux du menu de Du Jour (`catalogue.accueil.parcours.*.ts`) ; lot TCG10 : et ceux du panneau de la campagne (`catalogue.accueil.campagne.*.ts`, avec `menu/panneauCampagne.ts`).
export const CATALOGUE_ACCUEIL = { fr: { ...fr, ...menuFr, ...campagneFr, ...parcoursFr }, en: { ...en, ...menuEn, ...campagneEn, ...parcoursEn } };
