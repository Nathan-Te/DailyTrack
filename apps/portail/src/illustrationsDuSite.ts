// Les fichiers d'illustration du portail, tels que la construction les sert (un fichier par image, jamais inscrit dans le JavaScript).
import { choisirIllustration, type Illustration } from "./illustrations";

const FICHIERS = import.meta.glob<string>("../illustrations/*.webp", { eager: true, query: "?url&no-inline", import: "default" });
const ADRESSES: Record<string, string> = Object.fromEntries(Object.entries(FICHIERS).map(([chemin, url]) => [chemin.slice(chemin.lastIndexOf("/") + 1, -".webp".length), url]));

export const illustrationDe = (jeu: string, theme: string | null): Illustration | null => choisirIllustration(ADRESSES, jeu, theme);
