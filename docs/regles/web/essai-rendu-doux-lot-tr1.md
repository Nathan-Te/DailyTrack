# Essai « rendu doux » du Canyon (lot TR1)

> Fiche d'essai, renvoyée par [`apps/web/CLAUDE.md`](../../../apps/web/CLAUDE.md). **Décision de Nathan (23/12) : on garde tout** ; les règles en vigueur viendront avec les lots de généralisation, d'ici là l'essai reste derrière son adresse ; rapport : [`docs/lots/lot-TR1-rendu-doux.md`](../../lots/lot-TR1-rendu-doux.md).

- **Adresse** : `?theme=canyon&rendu=doux` (recette et aperçus ; jamais la production : l'import est sous `VITE_PRODUCTION`, et `?prod` le coupe). `&debug` : bouton « Avant / Après ». `&etape=1…4` : lumière, matières, formes, voiture.
- **Code** : tout est dans `apps/web/src/scene/doux.ts`, chargé à la demande. Il n'écrit dans aucun module de la scène : il enveloppe le compositeur du palier 1 (`brancherComposeur`), remplace le temps de la construction `THEMES_C.canyon`, `PALETTE_DEFS.canyon` et la route de `ROUTE_SOUS_LUMIERE_CHAUDE`, puis les remet ; ajoute un pas (`DOUX`) et adapte le module de décor (dégradés, sol sans grain).
- **Sans le paramètre** : rien n'est chargé ; `apps/web/test/doux.test.ts` compare les scènes (sans installation, autre thème, « Avant »).
- **Sim, golden, rediffusions, jours figés** : non touchés. La voiture par défaut de l'essai est la GT, donc la course n'est pas classée.
- **Abandon** : supprimer `doux.ts`, son test, les lignes « lot TR1 » de `main.ts` et la case de la page d'admin.
- **Généralisation** : porter les valeurs dans les tables (`lumiere.ts`, `palier1.ts`, `trackMesh.ts`) et supprimer l'enveloppe ; ne pas empiler d'enveloppes par thème.
