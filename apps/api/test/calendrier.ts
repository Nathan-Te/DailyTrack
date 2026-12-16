import { calendrierDuCodePartout } from "@cdj/jump-sim";

// Lot JC1 : depuis la bascule vers g27, les jours d'avant elle ne se génèrent plus avec le code courant (ils viennent de leurs fichiers figés en production). Les tests d'API
// qui servent à froid des jours passés (20/10/2026…) installent le calendrier « le générateur du code partout » pour leur fichier de test, comme `apps/jump/test/calendrier.ts`.
// Importé par `helpers.ts` (tous les tests d'API) ; le serveur et le jeu, eux, n'y touchent jamais.
calendrierDuCodePartout();
