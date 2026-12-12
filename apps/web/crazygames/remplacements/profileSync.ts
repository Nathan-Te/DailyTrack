import { ProfileSync as PlateformeSync, type SyncDeps as PlateformeDeps } from "@cdj/profile";

// Lot TCG7 : pas de synchronisation de profil avec le serveur dans le build CrazyGames (`GET /api/me` n'y est pas servi : le joueur est son compte CrazyGames, sa progression est la **sauvegarde du
// compte**, `crazygames/sauvegarde.ts`). Le service de la plateforme reste (il porte l'état que le reste du jeu lit) mais n'a aucune API à interroger : `run` répond « désactivé ».
export { SYNC_GAP_MS } from "@cdj/profile";
export type { SyncState, SyncStatus } from "@cdj/profile";

type Store = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;
export interface MergeResult {
  nameChanged: boolean;
  todayChanged: boolean;
  pastChanged: number;
  garage?: unknown;
}
export const mergeProfile = (): MergeResult => ({ nameChanged: false, todayChanged: false, pastChanged: 0 });
export type SyncOutcome = Awaited<ReturnType<ProfileSync["run"]>>;
export type SyncDeps = Omit<PlateformeDeps<MergeResult, Store>, "api" | "merge" | "identity"> & { api: () => unknown };

export class ProfileSync extends PlateformeSync<MergeResult, Store> {
  constructor(deps: SyncDeps) {
    super({ ...deps, api: () => null, merge: mergeProfile, identity: { pendingNextId: () => null, clearNextId: () => undefined } });
  }
}
