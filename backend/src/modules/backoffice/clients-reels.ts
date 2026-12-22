import { GlobalRole, Prisma } from '@prisma/client';

/**
 * LES VRAIS CLIENTS DE L'APP (22/12/2026, demande de Rémi).
 *
 * Le back-office comptait `user.count()` : tous les comptes de la base, y
 * compris le personnel des clubs, les super admins, les comptes archivés et
 * les comptes d'essai créés avant la sortie sur les stores. Rémi : « compte
 * seulement les vrais clients actifs, sans le personnel, sans les admins, ni
 * les comptes archivés ; les clients qui commandent ou qui ont inscrit un
 * compte sur l'application depuis la mise en ligne sur les stores ».
 *
 * La mise en ligne : la 1.1.3 publiée sur Google Play le 21/11/2026 (sur
 * l'App Store le 23/11) — la première des deux (REPRISE, « STORES »).
 */
export const MISE_EN_LIGNE_STORES = new Date('2026-11-21T00:00:00+01:00');

/**
 * Un vrai client : rôle client, compte actif (un compte supprimé ou archivé est
 * désactivé), membre d'aucun club (le personnel), et inscrit depuis la sortie
 * sur les stores OU ayant commandé depuis (BreakEat ou Flaix) — un client
 * inscrit pendant les essais mais qui commande aujourd'hui compte.
 */
export function perimetreClientsReels(depuis: Date = MISE_EN_LIGNE_STORES): Prisma.UserWhereInput {
  return {
    globalRole: GlobalRole.CUSTOMER,
    isActive: true,
    archivedEmail: null,
    memberships: { none: {} },
    OR: [
      { createdAt: { gte: depuis } },
      { orders: { some: { createdAt: { gte: depuis } } } },
      { suivisFlaix: { some: { passeeLe: { gte: depuis } } } },
    ],
  };
}
