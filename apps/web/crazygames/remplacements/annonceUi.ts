// Lot TCG7 : pas de message en direct (ni d'appel à `/api/annonce`) dans le build CrazyGames.
export interface PiloteAnnonce {
  ecran(e: unknown): void;
  actualiser(): void;
}
export const demarrerAnnonce = (_d?: unknown): PiloteAnnonce => ({ ecran() {}, actualiser() {} });
