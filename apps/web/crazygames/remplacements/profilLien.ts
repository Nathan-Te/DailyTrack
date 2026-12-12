// Lot TCG7 : pas de profil commun dans le build CrazyGames ; l'adresse n'est jamais montrée (les liens vers un profil sont retirés du build : `crazygames/habillage.css`).
export const cheminDuJeu = (pathname: string): string => pathname;
export const profilHref = (_origine: string, _pathname: string): string => "#";
