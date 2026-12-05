// Lot CG0 : pas d'amis ni de groupes (fonctions du portail de Du Jour).
export interface ControleurAmis {
  ouvrir(vue?: unknown): void;
  fermer(): void;
  [cle: string]: unknown;
}
export const brancherAmis = (): ControleurAmis => ({ ouvrir() {}, fermer() {} });
