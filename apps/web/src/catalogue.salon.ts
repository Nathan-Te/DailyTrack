import { fr } from "./catalogue.salon.fr";
import { en } from "./catalogue.salon.en";
import { fr as frLobby } from "./catalogue.salon.lobby.fr";
import { en as enLobby } from "./catalogue.salon.lobby.en";
import { fr as frRobots } from "./catalogue.salon.robots.fr";
import { en as enRobots } from "./catalogue.salon.robots.en";

// La zone « salon » en français et en anglais, réunis : pour les tests (parité des catalogues). Le jeu, lui, ne charge que le français au départ (i18n.ts) ; lot TCG6 : les textes du Live
// Lobby (`catalogue.salon.lobby.*`) ne sont chargés qu'avec son module (`lobby.ts`) ; lot T-SR : le nom des robots (`catalogue.salon.robots.*`) l'est avec le Salon (`salonMode.ts`), sur Du Jour aussi.
export const CATALOGUE_SALON = { fr: { ...fr, ...frLobby, ...frRobots }, en: { ...en, ...enLobby, ...enRobots } };
