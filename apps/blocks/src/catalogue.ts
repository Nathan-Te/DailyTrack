import type { Catalogue } from "@cdj/ui";
import { CATALOGUE_EN } from "./catalogue.en";
import { CATALOGUE_FR } from "./catalogue.fr";
import { CATALOGUE_SYMBOLES } from "./catalogue.symboles";

// Le catalogue de « Blocks » dans les deux langues, réunies : pour les tests et l'outil de relecture (parité, clés lues, `npm run traductions`). Le jeu charge le français puis, seulement si besoin, l'anglais.
export const CATALOGUE_BLOCKS: { fr: Catalogue; en: Catalogue } = { fr: { ...CATALOGUE_FR, ...CATALOGUE_SYMBOLES }, en: CATALOGUE_EN };
