// Le retour de la barre d'un écran du kit : le nom du jeu (vu) et, en nom lu, l'action. Lot UI4-B : avec la variante douce, le nom lu contient le texte vu (WCAG 2.5.3, `label-content-name-mismatch`
// d'axe) ; les autres jeux du kit ne changent pas dans ce lot.
export function retourDeBarre(o: { doux?: unknown }, nom: string, action: string, onClick: () => void): { texte: string; ariaLabel: string; onClick: () => void } {
  const texte = nom.toUpperCase();
  return { texte, ariaLabel: o.doux ? `${texte} : ${action}` : action, onClick };
}
