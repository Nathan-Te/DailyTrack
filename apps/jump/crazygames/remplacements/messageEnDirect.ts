// Lot CG0 : pas de message en direct (ni d'appel à `/api/…` d'un autre jeu) dans le build CrazyGames.
export type { MessageEnDirect } from "@cdj/kit/message";
export type Hotes = Record<string, HTMLElement>;
export const monterMessageEnDirect = (): import("@cdj/kit/message").MessageEnDirect =>
  ({ montrer() {}, etat: () => ({ ecran: null, id: null, ton: null, dessine: false, lectures: 0 }), detruire() {} }) as unknown as import("@cdj/kit/message").MessageEnDirect;
