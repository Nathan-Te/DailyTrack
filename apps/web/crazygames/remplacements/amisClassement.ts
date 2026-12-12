// Lot TCG7 : pas d'amis ni de groupes (fonctions du portail de Du Jour).
export interface PageAmis {
  fermer(): void;
  [cle: string]: unknown;
}
export const monter = (): PageAmis => ({ fermer() {} });
