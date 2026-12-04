import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Like JwtAuthGuard, but lets ANONYMOUS visitors through.
 *
 * - Valid Bearer token  → request.user is the decoded JwtPayload.
 * - NO token            → request.user stays undefined, request proceeds.
 * - A token that is INVALID or EXPIRED → 401, like JwtAuthGuard.
 *
 * Used on otherwise-public endpoints that must still recognise a logged-in
 * customer — e.g. PRIVATE-event browsing, or the Flaix order link, which
 * carries the customer's identity.
 *
 * ── POURQUOI UN JETON EXPIRÉ N'EST PLUS TRAITÉ EN ANONYME (04/12/2026) ──
 *
 * Incident du 03/12 au Dôme de Marseille : les commandes Flaix ne remontaient
 * plus dans l'app, et aucune notification ne partait. Le jeton d'accès vit
 * 15 minutes ; au stade, le client ouvre l'app bien avant de commander. Au
 * toucher de « Commander », son jeton était expiré : ce garde le laissait
 * passer en ANONYME, sans erreur — l'app ne renouvelait donc pas sa session,
 * et le lien Flaix partait SANS l'e-mail du client (les étiquettes
 * d'identité, faute de client, sont retirées). Le client tapait son e-mail
 * chez Flaix ; juste après, le suivi (route authentifiée, session renouvelée)
 * cherchait la commande sous l'e-mail BreakEat : « 0 commande lue ».
 *
 * Un jeton présent mais refusé rend donc 401 : l'app renouvelle sa session et
 * rejoue la demande (`mobile-api.ts`, `req`), et le lien part avec l'identité.
 * Un visiteur sans jeton n'est pas concerné.
 *
 * Routes using this guard MUST treat the user as optional:
 *   @CurrentUser() user?: JwtPayload
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = unknown>(_err: unknown, user: TUser, _info: unknown, context: ExecutionContext): TUser {
    if (user) return user;
    if (presenteUnJeton(context)) {
      throw new UnauthorizedException('Session expirée.');
    }
    return undefined as TUser;
  }
}

/** La requête porte-t-elle un jeton (`Authorization: Bearer …` non vide) ? */
export function presenteUnJeton(context: ExecutionContext): boolean {
  const requete = context.switchToHttp().getRequest<{ headers?: Record<string, unknown> }>();
  const entete = requete?.headers?.authorization;
  const valeur = Array.isArray(entete) ? entete[0] : entete;
  return typeof valeur === 'string' && /^Bearer\s+\S+/i.test(valeur.trim());
}
