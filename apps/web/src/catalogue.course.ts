import { fr } from "./catalogue.course.fr";
import { en } from "./catalogue.course.en";
import { fr as figuresFr } from "./catalogue.course.figures.fr";
import { en as figuresEn } from "./catalogue.course.figures.en";
import { fr as fantomesFr } from "./catalogue.course.fantomes.fr";
import { en as fantomesEn } from "./catalogue.course.fantomes.en";
import { fr as tutorielFr } from "./catalogue.course.tutoriel.fr";
import { en as tutorielEn } from "./catalogue.course.tutoriel.en";
import { fr as campagneFr } from "./catalogue.course.campagne.fr";
import { en as campagneEn } from "./catalogue.course.campagne.en";

import { fr as arriveeFr } from "./catalogue.course.arrivee.fr";
import { en as arriveeEn } from "./catalogue.course.arrivee.en";

// La zone « course » en français et en anglais, réunis : pour les tests (parité des catalogues). Le jeu, lui, ne charge que le français au départ (i18n.ts) ;
// lot 49 : la page des nouvelles figures (`catalogue.course.figures.*.ts`) est réunie ici, mais le jeu ne la charge qu'avec les scénarios (`scenarios.ts`) ; lot 55 : les textes du choix des fantômes (`catalogue.course.fantomes.*.ts`) viennent avec lui (`fantomesJeu.ts`) ; lot TCG3 : ceux du tutoriel (`catalogue.course.tutoriel.*.ts`) avec son module (`tutoriel/tutoriel.ts`) ; lot TCG4 : ceux de la campagne (`catalogue.course.campagne.*.ts`) avec la sienne (`campagne/modeCampagne.ts`).
export const CATALOGUE_COURSE = { fr: { ...fr, ...figuresFr, ...fantomesFr, ...tutorielFr, ...campagneFr, ...arriveeFr }, en: { ...en, ...figuresEn, ...fantomesEn, ...tutorielEn, ...campagneEn, ...arriveeEn } };
