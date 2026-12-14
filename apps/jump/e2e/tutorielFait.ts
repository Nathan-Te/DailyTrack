import type { Page } from "@playwright/test";

/**
 * Lot JCG4 : sur la page nue d'un joueur qui n'a rien joué, Jump lance le tutoriel d'arrivée. Un test qui veut le jeu lui-même (l'accueil, « Comment jouer », le niveau du jour sur `/`)
 * pose d'abord le réglage « tutoriel fait » (`jump:settings`), sans toucher aux autres clés (l'aide du premier lancement s'ouvre toujours d'elle-même).
 */
export async function tutorielFait(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      if (!localStorage.getItem("jump:settings")) localStorage.setItem("jump:settings", JSON.stringify({ v: 1, tutoriel: true }));
    } catch {
      /* stockage refusé : le test échouera de lui-même */
    }
  });
}
