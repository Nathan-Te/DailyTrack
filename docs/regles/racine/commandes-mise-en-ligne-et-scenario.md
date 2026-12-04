# Commandes : mise en ligne (lot 28) et scénario du lot 21

> Déplacé mot pour mot de la section « Commandes » du `CLAUDE.md` racine (lot CG0 : le plafond de jetons d'une session Track était atteint).

- Mise en ligne (lot 28) : `npm run smoke -- http://localhost:8080` (essai de bout en bout d'une API en marche : crée un joueur « Fumée », jamais contre la vraie base) · `npm run measure:budget` (budget d'un joueur sur Cloud Run + Turso, demande un `sqld` local : `docker run -p 8081:8080 ghcr.io/tursodatabase/libsql-server`) · `npx vitest run --project sqlite|libsql` (les tests d'API tournent sur les deux bases)
- Scénario du lot 21 : `?scenario=bas-cotes` (un virage par bas-côté, vibreurs, portion bosselée) ; captures par thème : `CAPTURES=1 npx playwright test captures` (dans `apps/web`).
