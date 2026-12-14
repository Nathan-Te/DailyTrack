// Lot TCG7 : pas de « jeu suivant » (un autre jeu de Du Jour) dans le build CrazyGames : aucune requête vers le portail.
export type Suite = { kind: "suivant"; jeu: string; nom: string; href: string } | { kind: "parfaite"; href: string };
export const suiteDuJour = (): Suite | null => null;
export const lireSuite = (): Promise<Suite | null> => Promise.resolve(null);
