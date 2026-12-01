import { Controller, Get, Logger, Res } from '@nestjs/common';
import type { Response } from 'express';
import { SkipThrottle } from '@nestjs/throttler';
import { AUCUNE_LIMITE } from '../common/securite/limitation';
import { PrismaService } from '../database/prisma.service';
import { CONNEXIONS_PAR_INSTANCE } from '../database/pool';
import { lireLesConnexions, OCCUPATION_ALERTE } from '../database/connexions';
import { compteursPartages } from '../common/securite/limitation-redis';
import { etatStockage } from '../modules/images/etat-stockage';

/**
 * EST-CE QUE CE CONTENEUR PEUT RÉELLEMENT PRENDRE UNE COMMANDE ?
 *
 * `/health` répond « ok » sans rien vérifier, et c'est VOULU : Railway
 * l'interroge en continu, et un conteneur dont la base hoquette une seconde ne
 * doit pas être tué pour autant. C'est une preuve de vie, pas de bonne santé.
 *
 * Mais personne ne pouvait répondre à l'autre question, celle qui compte un
 * soir de match : *est-ce que ça marche ?* Les 23-25 octobre, la production a
 * servi du code vieux de quatre jours avec un `/health` parfaitement vert —
 * une migration avait échoué, Railway gardait l'ancien conteneur, et rien, de
 * l'extérieur, ne le disait.
 *
 * `/ready` répond à celle-là. Il n'est l'objet d'AUCUNE surveillance
 * automatique : on le consulte quand on doute, et il doit dire la vérité même
 * quand elle est mauvaise.
 *
 * ── CE QU'IL VÉRIFIE, ET CE QU'IL NE VÉRIFIE PAS ──────────────────────
 *
 * LA BASE : une requête réelle, pas un ping de socket. Un pool épuisé ou une
 * base en lecture seule répond au TCP et refuse les requêtes.
 *
 * LES MIGRATIONS INACHEVÉES : c'est le cœur de l'affaire. Prisma laisse dans
 * `_prisma_migrations` les lignes commencées et jamais finies — l'état
 * `P3009`, qui bloque TOUTES les migrations suivantes. Un serveur dans cet
 * état démarre, répond, encaisse… avec un schéma à moitié posé. Rien ne le
 * signalait.
 *
 * LES CONNEXIONS DE LA BASE, qui ne figuraient nulle part. Le pool en ouvre
 * dix par instance ; dix répliques un soir de gros match, et c'est cent — plus
 * les migrations et la sauvegarde. On ajoute un replica pour encaisser
 * l'affluence, et c'est lui qui épuise la base. Le plafond se lit ici, et au
 * démarrage. Il ne fait PAS échouer `/ready` : être à l'étroit n'empêche pas
 * de vendre, et des connexions réellement épuisées auraient déjà fait échouer
 * le `SELECT 1` ci-dessus.
 *
 * REDIS EST RAPPORTÉ, JAMAIS BLOQUANT — et la distinction compte.
 *
 * Sa panne ne rend pas l'API inapte : les compteurs de limitation basculent en
 * mémoire (`common/securite/limitation-redis.ts`) et le temps réel se dégrade
 * sans couper la vente. Le déclarer « pas prêt » ferait retirer du service un
 * conteneur qui vend parfaitement.
 *
 * Mais ne RIEN en dire était un trou : c'est Redis qui décide si l'on peut
 * faire tourner PLUS D'UNE INSTANCE. Sans lui, les salons Socket.IO vivent
 * dans la mémoire de chaque conteneur — une commande annoncée par l'un
 * n'atteint pas l'opératrice connectée à l'autre, et le comptoir ne voit
 * jamais la commande. Ça ne s'apprend qu'en lisant le journal de démarrage,
 * c'est-à-dire trop tard, un soir de match.
 *
 * Ce bloc répond donc à la question qu'on se pose avant d'ajouter un replica,
 * et il la répond de l'extérieur, sans accès aux journaux.
 */
@SkipThrottle(AUCUNE_LIMITE)
@Controller('ready')
export class PretController {
  private readonly logger = new Logger('Pret');

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async pret(@Res({ passthrough: true }) res: Response) {
    const base = await this.verifierBase();
    const migrations = await this.verifierMigrations();
    const connexions = await lireLesConnexions(this.prisma, CONNEXIONS_PAR_INSTANCE);

    const pret = base.ok && migrations.ok;
    // 503 et non 500 : « indisponible pour le moment » est exact, et c'est ce
    // qu'un répartiteur de charge comprend. Un 200 avec un corps qui dit
    // « pas prêt » serait lu comme un succès par tout ce qui ne lit que le code.
    res.status(pret ? 200 : 503);

    if (!pret) {
      this.logger.error(
        `Pas prêt — base: ${base.detail ?? 'ok'} | migrations: ${migrations.detail ?? 'ok'}`,
      );
    }

    return {
      status: pret ? 'pret' : 'pas-pret',
      timestamp: new Date().toISOString(),
      commit: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) ?? 'inconnu',
      base,
      migrations,
      // Renseigné, jamais bloquant — voir l'en-tête.
      connexions: connexions
        ? { ...connexions, aLEtroit: connexions.occupation >= OCCUPATION_ALERTE }
        : null,
      redis: this.etatRedis(),
      // Renseigné, jamais bloquant (01/12/2026) : le dépôt d'images éprouvé au
      // démarrage. Jamais une clé — oui / non, et la nature d'une erreur.
      stockageImages: etatStockage(),
    };
  }

  /**
   * PEUT-ON FAIRE TOURNER PLUS D'UNE INSTANCE ?
   *
   * C'est la seule question que Redis décide ici, et elle ne se lisait que
   * dans le journal de démarrage.
   *
   * `configure` dit si `REDIS_URL` est posée. `compteursPartages` dit si Redis
   * RÉPOND, maintenant : l'état se remet à jour à chaque requête de
   * limitation, donc un rétablissement se voit sans redémarrer.
   *
   * `plusieursInstances` est la réponse en un mot. À `false`, une seule
   * instance peut servir : avec deux, les salons Socket.IO vivent dans la
   * mémoire de chaque conteneur et l'opératrice connectée à l'une ne reçoit
   * pas les commandes annoncées par l'autre. La vente continue — c'est le
   * COMPTOIR qui devient aveugle, ce qui est pire que visible.
   */
  private etatRedis() {
    const configure = Boolean(process.env.REDIS_URL);
    const partages = compteursPartages();
    return {
      configure,
      compteursPartages: partages,
      plusieursInstances: configure && partages,
    };
  }

  /** Une VRAIE requête : un pool épuisé répond au TCP et refuse les requêtes. */
  private async verifierBase(): Promise<{ ok: boolean; detail?: string }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { ok: true };
    } catch (e) {
      return { ok: false, detail: e instanceof Error ? e.message : String(e) };
    }
  }

  /**
   * LES MIGRATIONS COMMENCÉES ET JAMAIS FINIES — l'état `P3009`.
   *
   * `finished_at` nul et `rolled_back_at` nul : la migration a démarré, elle
   * a échoué, et personne ne l'a résolue. Prisma refuse alors d'appliquer
   * TOUTES les suivantes, en silence, à chaque déploiement.
   *
   * La table est absente sur une base montée à la main (tests, bac à sable) :
   * ce n'est pas une panne, c'est une base qui n'a jamais vu Prisma. On le dit
   * sans faire échouer — sinon `/ready` crierait au loup sur tout
   * environnement jetable.
   */
  private async verifierMigrations(): Promise<{ ok: boolean; detail?: string }> {
    try {
      const bloquees = await this.prisma.$queryRaw<{ migration_name: string }[]>`
        SELECT migration_name
        FROM "_prisma_migrations"
        WHERE finished_at IS NULL AND rolled_back_at IS NULL
        ORDER BY started_at ASC
      `;
      if (bloquees.length === 0) return { ok: true };
      return {
        ok: false,
        detail:
          `${bloquees.length} migration(s) en échec, à résoudre avant toute autre : ` +
          bloquees.map((m) => m.migration_name).join(', '),
      };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      // `42P01` — la table n'existe pas. Base sans Prisma, pas base en panne.
      if (/_prisma_migrations/.test(message) && /exist/i.test(message)) {
        return { ok: true, detail: 'aucun historique Prisma sur cette base' };
      }
      return { ok: false, detail: message };
    }
  }
}
