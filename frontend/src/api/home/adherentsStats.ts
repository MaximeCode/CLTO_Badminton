import { getAdherentsCount } from "@/api/gestion/adherents";
import { getParametresGlobaux } from "@/api/strapi/parametre-globaux";

export type HomeAdherentsStats = {
  adherentsCount: number;
  afficher_ff: boolean;
  lien_ff: string | null;
};

/**
 * Orchestre paramètres globaux (saison_id, afficher_ff, lien_ff) + count adhérents API gestion.
 * Un seul appel à getParametresGlobaux.
 */
export async function getHomeAdherentsStats(): Promise<HomeAdherentsStats> {
  const parametres = await getParametresGlobaux();
  const saisonId = parametres?.saison_id;
  if (saisonId == null) {
    throw new Error("L'identifiant de saison n'est pas configuré.");
  }

  const adherentsCount = await getAdherentsCount(saisonId);
  const lienFf = parametres?.lien_ff?.trim() || null;

  return {
    adherentsCount,
    afficher_ff: parametres?.afficher_ff ?? false,
    lien_ff: lienFf,
  };
}
