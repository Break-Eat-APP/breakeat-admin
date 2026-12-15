import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { RewardsService } from './rewards.service';
import { saisonDe } from './regles-rewards';
import {
  BRIQUES,
  CARTES_MAX,
  NOMS_BRIQUES,
  avancementDefi,
  erreurDefis,
  valeurRevente,
  type Brique,
  type CommandeVolt,
  type DefiSaisi,
} from './regles-volt-club';

export interface CarteSaisie {
  nom: string;
  numero?: number | null;
  poste?: string | null;
  imageUrl?: string | null;
  rarete: string;
  ordre?: number;
}

export interface ReventeSaisie {
  commune: number;
  rare: number;
  legendaire: number;
}

/** Les bornes d'une saison (juillet → juin) assez larges : le tri fin se fait avec `saisonDe`. */
function fenetreSaison(saison: string): { gte: Date; lt: Date } {
  const debut = Number(saison.slice(0, 4));
  return { gte: new Date(Date.UTC(debut, 5, 29)), lt: new Date(Date.UTC(debut + 1, 6, 2)) };
}

/**
 * VOLT CLUB — LES CARTES DE JOUEURS D'UN LIEU (08/12/2026, ADR-0027).
 *
 * Le club compose sa collection et ses défis ; le client gagne les cartes des
 * niveaux qu'il a atteints. Comme les blasons, la carte est CALCULÉE À LA
 * LECTURE (aucun balayage) : à l'ouverture de sa collection, les niveaux
 * atteints sont relus et les cartes manquantes écrites une fois
 * (`skipDuplicates` sur l'unique utilisateur + carte). Seules comptent les
 * commandes Flaix CRÉDITÉES dans ce lieu cette saison : une remise défaite
 * n'en est plus une. Une carte gagnée le reste, même si le club change ses
 * défis ensuite. La revente crédite des Éclairs (mouvement `REVENTE_CARTE`),
 * une seule fois, et ne compte pas pour les blasons.
 */
@Injectable()
export class VoltClubService {
  private readonly logger = new Logger(VoltClubService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly rewards: RewardsService,
  ) {}

  // ── La console du club ───────────────────────────────────────────────

  /** La collection, les défis et la revente de la saison, tels que la console les règle. */
  async clubAdmin(organizationId: string, venueId: string, userId: string, maintenant: Date = new Date()) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const saison = saisonDe(maintenant);
    const [cartes, defis, programme, gagnees] = await Promise.all([
      this.prisma.voltCarte.findMany({
        where: { venueId, saison },
        orderBy: [{ ordre: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.voltDefi.findMany({
        where: { venueId, saison },
        orderBy: [{ ordre: 'asc' }, { createdAt: 'asc' }],
        include: { niveaux: { orderBy: { rang: 'asc' }, include: { cartes: { select: { id: true } } } } },
      }),
      this.prisma.rewardsProgramme.findUnique({
        where: { venueId },
        select: {
          ouvertLe: true,
          reventeCommune: true,
          reventeRare: true,
          reventeLegendaire: true,
          fondCollectionUrl: true,
        },
      }),
      this.prisma.voltCarteGagnee.groupBy({ by: ['carteId'], where: { venueId, saison }, _count: { _all: true } }),
    ]);
    const parCarte = new Map(gagnees.map((g) => [g.carteId, g._count._all]));
    return {
      saison,
      programmeOuvert: !!programme?.ouvertLe,
      fondUrl: programme?.fondCollectionUrl ?? null,
      revente: {
        commune: programme?.reventeCommune ?? 0,
        rare: programme?.reventeRare ?? 0,
        legendaire: programme?.reventeLegendaire ?? 0,
      },
      briques: NOMS_BRIQUES.map((b) => ({ brique: b, unite: BRIQUES[b].unite, exemple: BRIQUES[b].libelle(3) })),
      cartes: cartes.map((c) => ({
        id: c.id,
        nom: c.nom,
        numero: c.numero,
        poste: c.poste,
        imageUrl: c.imageUrl,
        rarete: c.rarete,
        ordre: c.ordre,
        archivee: c.archivee,
        gagnees: parCarte.get(c.id) ?? 0,
      })),
      defis: defis.map((d) => ({
        id: d.id,
        nom: d.nom,
        imageUrl: d.imageUrl,
        niveaux: d.niveaux.map((n) => ({
          rang: n.rang,
          brique: n.brique,
          seuil: n.seuil,
          libelle: n.brique in BRIQUES ? BRIQUES[n.brique as Brique].libelle(n.seuil) : n.brique,
          carteIds: n.cartes.map((c) => c.id),
        })),
      })),
    };
  }

  async creerCarte(
    organizationId: string,
    venueId: string,
    userId: string,
    saisie: CarteSaisie,
    maintenant: Date = new Date(),
  ) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const saison = saisonDe(maintenant);
    const nombre = await this.prisma.voltCarte.count({ where: { venueId, saison } });
    if (nombre >= CARTES_MAX) throw new BadRequestException(`Au plus ${CARTES_MAX} cartes par saison.`);
    const carte = await this.prisma.voltCarte.create({
      data: { venueId, saison, ...this.donneesCarte(saisie), ordre: saisie.ordre ?? nombre },
    });
    return { id: carte.id };
  }

  async modifierCarte(organizationId: string, venueId: string, userId: string, carteId: string, saisie: CarteSaisie) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const fait = await this.prisma.voltCarte.updateMany({
      where: { id: carteId, venueId },
      data: { ...this.donneesCarte(saisie), ...(saisie.ordre !== undefined && { ordre: saisie.ordre }) },
    });
    if (fait.count !== 1) throw new NotFoundException('Carte introuvable');
    return { id: carteId };
  }

  /**
   * Retirer une carte : supprimée si personne ne l'a gagnée ; sinon ARCHIVÉE
   * (elle reste dans l'album de ceux qui l'ont, ne se gagne plus).
   */
  async retirerCarte(organizationId: string, venueId: string, userId: string, carteId: string) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const carte = await this.prisma.voltCarte.findFirst({ where: { id: carteId, venueId }, select: { id: true } });
    if (!carte) throw new NotFoundException('Carte introuvable');
    const gagnee = await this.prisma.voltCarteGagnee.count({ where: { carteId } });
    if (gagnee > 0) {
      await this.prisma.voltCarte.update({ where: { id: carteId }, data: { archivee: true, niveauId: null } });
      return { archivee: true };
    }
    await this.prisma.voltCarte.delete({ where: { id: carteId } });
    return { archivee: false };
  }

  /**
   * Tous les défis de la saison, d'un coup. Les anciens sont remplacés et
   * chaque carte rattachée à son nouveau niveau, dans une transaction : un
   * client qui lit sa collection pendant ce temps voit l'avant ou l'après.
   */
  async reglerDefis(
    organizationId: string,
    venueId: string,
    userId: string,
    defis: DefiSaisi[],
    maintenant: Date = new Date(),
  ) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const saison = saisonDe(maintenant);
    const cartes = await this.prisma.voltCarte.findMany({
      where: { venueId, saison, archivee: false },
      select: { id: true },
    });
    const erreur = erreurDefis(defis, new Set(cartes.map((c) => c.id)));
    if (erreur) throw new BadRequestException(erreur);
    await this.prisma.$transaction(async (tx) => {
      await tx.voltCarte.updateMany({ where: { venueId, saison }, data: { niveauId: null } });
      await tx.voltDefi.deleteMany({ where: { venueId, saison } });
      for (const [ordre, d] of defis.entries()) {
        const defi = await tx.voltDefi.create({
          data: { venueId, saison, nom: d.nom.trim(), imageUrl: d.imageUrl || null, ordre },
        });
        for (const [i, n] of d.niveaux.entries()) {
          const niveau = await tx.voltDefiNiveau.create({
            data: { defiId: defi.id, rang: i + 1, brique: n.brique, seuil: n.seuil },
          });
          await tx.voltCarte.updateMany({ where: { id: { in: n.carteIds }, venueId }, data: { niveauId: niveau.id } });
        }
      }
    });
    this.logger.log(`VOLT CLUB : ${defis.length} défi(s) réglé(s) au lieu ${venueId}, saison ${saison}`);
    return this.clubAdmin(organizationId, venueId, userId, maintenant);
  }

  /** Ce que le club rend par rareté. Pose le plan (fermé) s'il n'existe pas encore. */
  async reglerRevente(organizationId: string, venueId: string, userId: string, revente: ReventeSaisie) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const data = {
      reventeCommune: revente.commune,
      reventeRare: revente.rare,
      reventeLegendaire: revente.legendaire,
    };
    await this.prisma.rewardsProgramme.upsert({ where: { venueId }, create: { venueId, ...data }, update: data });
    return { ...revente };
  }

  /**
   * Le fond de la collection (15/12/2026) : l'image que le club met derrière
   * « VOLT CLUB » au lieu du fond noir ; null la retire. Pose le plan (fermé)
   * s'il n'existe pas encore, comme la revente.
   */
  async reglerFondCollection(organizationId: string, venueId: string, userId: string, url: string | null) {
    await this.rewards.lieuDuClub(organizationId, venueId, userId);
    const fondCollectionUrl = url?.trim() || null;
    await this.prisma.rewardsProgramme.upsert({
      where: { venueId },
      create: { venueId, fondCollectionUrl },
      update: { fondCollectionUrl },
    });
    return { fondUrl: fondCollectionUrl };
  }

  private donneesCarte(s: CarteSaisie) {
    return {
      nom: s.nom.trim(),
      numero: s.numero ?? null,
      poste: s.poste?.trim() || null,
      imageUrl: s.imageUrl || null,
      rarete: s.rarete,
    };
  }

  // ── Ce que voit le client ────────────────────────────────────────────

  /**
   * L'album du client pour un lieu : les cartes de la saison (gagnées ou
   * non), les défis et leur avancement. Les cartes des niveaux atteints sont
   * écrites ici, une fois ; `nouvelle: true` sur celles qui viennent d'arriver
   * (l'app les révèle). Plan fermé : rien ne se gagne, l'album reste lisible.
   */
  async maCollection(userId: string, venueId: string, maintenant: Date = new Date()) {
    const saison = saisonDe(maintenant);
    const programme = await this.prisma.rewardsProgramme.findUnique({
      where: { venueId },
      select: {
        ouvertLe: true,
        reventeCommune: true,
        reventeRare: true,
        reventeLegendaire: true,
        fondCollectionUrl: true,
      },
    });
    const ouvert = !!programme?.ouvertLe;
    const revente = {
      commune: programme?.reventeCommune ?? 0,
      rare: programme?.reventeRare ?? 0,
      legendaire: programme?.reventeLegendaire ?? 0,
    };
    const defis = await this.prisma.voltDefi.findMany({
      where: { venueId, saison },
      orderBy: [{ ordre: 'asc' }, { createdAt: 'asc' }],
      include: {
        niveaux: {
          orderBy: { rang: 'asc' },
          include: { cartes: { where: { archivee: false }, select: { id: true } } },
        },
      },
    });

    const { commandes, matchs } = await this.commandesDuClient(userId, venueId, saison, maintenant);
    const avancements = defis.map((d) =>
      avancementDefi(
        d.niveaux
          .filter((n) => n.brique in BRIQUES)
          .map((n) => ({ rang: n.rang, brique: n.brique as Brique, seuil: n.seuil })),
        commandes,
        matchs,
      ),
    );

    const avant = await this.prisma.voltCarteGagnee.findMany({ where: { userId, venueId }, select: { carteId: true } });
    const dejaLa = new Set(avant.map((g) => g.carteId));
    const aDonner: string[] = [];
    if (ouvert) {
      for (const [i, d] of defis.entries()) {
        for (const n of d.niveaux.slice(0, avancements[i].gagnes)) {
          for (const c of n.cartes) if (!dejaLa.has(c.id)) aDonner.push(c.id);
        }
      }
    }
    if (aDonner.length > 0) {
      await this.prisma.voltCarteGagnee.createMany({
        data: aDonner.map((carteId) => ({ userId, carteId, venueId, saison, gagneeLe: maintenant })),
        skipDuplicates: true,
      });
      this.logger.log(`VOLT CLUB : ${aDonner.length} carte(s) gagnée(s) au lieu ${venueId}`);
    }

    const [cartes, gagnees] = await Promise.all([
      this.prisma.voltCarte.findMany({
        where: { venueId, saison },
        orderBy: [{ ordre: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.voltCarteGagnee.findMany({ where: { userId, venueId, saison } }),
    ]);
    const parCarte = new Map(gagnees.map((g) => [g.carteId, g]));
    const nouvelles = new Set(aDonner);

    return {
      ouvert,
      saison,
      // Le fond choisi par le club (15/12/2026) ; null : l'app garde le noir.
      fondUrl: programme?.fondCollectionUrl ?? null,
      revente,
      // Une carte archivée ne se montre qu'à ceux qui l'ont.
      cartes: cartes
        .filter((c) => !c.archivee || parCarte.has(c.id))
        .map((c) => {
          const g = parCarte.get(c.id);
          return {
            id: c.id,
            nom: c.nom,
            numero: c.numero,
            poste: c.poste,
            imageUrl: c.imageUrl,
            rarete: c.rarete,
            // Revendue : elle a quitté l'album (cahier VOLT CLUB) et ne se regagne pas.
            gagnee: !!g && !g.revendueLe,
            gagneeLe: g?.gagneeLe.toISOString() ?? null,
            revendue: !!g?.revendueLe,
            nouvelle: nouvelles.has(c.id),
            valeurRevente: valeurRevente(revente, c.rarete),
          };
        }),
      defis: defis.map((d, i) => ({
        id: d.id,
        nom: d.nom,
        imageUrl: d.imageUrl,
        gagnes: avancements[i].gagnes,
        niveaux: d.niveaux.map((n, j) => ({
          rang: n.rang,
          libelle: n.brique in BRIQUES ? BRIQUES[n.brique as Brique].libelle(n.seuil) : n.brique,
          unite: n.brique in BRIQUES ? BRIQUES[n.brique as Brique].unite : 'commandes',
          seuil: n.seuil,
          valeur: Math.min(avancements[i].valeurs[j] ?? 0, n.seuil),
          gagne: j < avancements[i].gagnes,
          carteIds: n.cartes.map((c) => c.id),
        })),
      })),
    };
  }

  /**
   * Les commandes qui comptent : CRÉDITÉES dans ce lieu cette saison, avec
   * leur match (le match Flaix de la commande, rapporté au lieu) ; et les
   * matchs du lieu déjà commencés dans la saison, pour les séries.
   */
  private async commandesDuClient(
    userId: string,
    venueId: string,
    saison: string,
    maintenant: Date,
  ): Promise<{ commandes: CommandeVolt[]; matchs: { id: string }[] }> {
    const [credits, evenements] = await Promise.all([
      this.prisma.rewardsCreditCommande.findMany({
        where: { etat: 'CREDITEE', portefeuille: { userId, venueId, saison } },
        select: { suivi: { select: { passeeLe: true, totalTtcCentimes: true, evenementFlaix: true } } },
      }),
      this.prisma.event.findMany({
        where: {
          venueId,
          startAt: { ...fenetreSaison(saison), lte: maintenant },
          status: { notIn: ['DRAFT', 'CANCELLED'] },
          // Le contenant d'un lieu permanent n'est pas un match.
          isPermanentContainer: false,
        },
        select: { id: true, startAt: true, endAt: true, flaixEventId: true },
        orderBy: { startAt: 'asc' },
      }),
    ]);
    const matchs = evenements.filter((e) => saisonDe(e.startAt) === saison);
    // Le match d'une commande est cherché parmi TOUS les matchs du lieu : une
    // commande passée avant l'ouverture garde son match même s'il est en brouillon.
    const idsFlaix = [...new Set(credits.map((c) => c.suivi.evenementFlaix).filter((x): x is string => !!x))];
    const connus = new Map(evenements.filter((e) => e.flaixEventId).map((e) => [e.flaixEventId as string, e]));
    const manquants = idsFlaix.filter((id) => !connus.has(id));
    if (manquants.length > 0) {
      const autres = await this.prisma.event.findMany({
        where: { venueId, flaixEventId: { in: manquants } },
        select: { id: true, startAt: true, endAt: true, flaixEventId: true },
      });
      for (const e of autres) connus.set(e.flaixEventId as string, e);
    }
    const commandes = credits.map(({ suivi }) => {
      const m = suivi.evenementFlaix ? connus.get(suivi.evenementFlaix) : undefined;
      return {
        passeeLe: suivi.passeeLe,
        montantCentimes: suivi.totalTtcCentimes ?? 0,
        matchId: m?.id ?? null,
        debutMatch: m?.startAt ?? null,
        finMatch: m?.endAt ?? null,
      };
    });
    return { commandes, matchs: matchs.map((m) => ({ id: m.id })) };
  }

  /**
   * Revendre une carte gagnée : le club la reprend contre des Éclairs, au
   * prix qu'il a fixé pour sa rareté. Une seule fois (écriture conditionnelle
   * sur `revendueLe`), et seulement si le plan du lieu est ouvert et que le
   * club la reprend (prix > 0). Les Éclairs vont dans le portefeuille de la
   * saison en cours ; la carte quitte l'album (`gagnee: false, revendue: true`)
 * et ne se regagne pas (la ligne gagnée reste, unique).
   */
  async revendre(userId: string, carteId: string, maintenant: Date = new Date()) {
    const gagnee = await this.prisma.voltCarteGagnee.findUnique({
      where: { userId_carteId: { userId, carteId } },
      include: { carte: { select: { nom: true, rarete: true } } },
    });
    if (!gagnee) throw new NotFoundException('Tu n’as pas cette carte.');
    if (gagnee.revendueLe) throw new ConflictException('Tu as déjà revendu cette carte.');
    const programme = await this.prisma.rewardsProgramme.findUnique({
      where: { venueId: gagnee.venueId },
      select: { ouvertLe: true, reventeCommune: true, reventeRare: true, reventeLegendaire: true },
    });
    if (!programme?.ouvertLe) throw new BadRequestException('Le programme de ce lieu est fermé.');
    const eclairs = valeurRevente(
      { commune: programme.reventeCommune, rare: programme.reventeRare, legendaire: programme.reventeLegendaire },
      gagnee.carte.rarete,
    );
    if (eclairs <= 0) throw new BadRequestException('Le club ne reprend pas cette carte.');
    const saison = saisonDe(maintenant);
    const solde = await this.prisma.$transaction(async (tx) => {
      const pris = await tx.voltCarteGagnee.updateMany({
        where: { id: gagnee.id, revendueLe: null },
        data: { revendueLe: maintenant, eclairsRevente: eclairs },
      });
      if (pris.count !== 1) throw new ConflictException('Tu as déjà revendu cette carte.');
      const p = await tx.rewardsPortefeuille.upsert({
        where: { userId_venueId_saison: { userId, venueId: gagnee.venueId, saison } },
        create: { userId, venueId: gagnee.venueId, saison, eclairs },
        update: { eclairs: { increment: eclairs } },
      });
      await tx.rewardsMouvement.create({
        data: { portefeuilleId: p.id, type: 'REVENTE_CARTE', eclairs, soldeApres: p.eclairs, motif: gagnee.carte.nom },
      });
      return p.eclairs;
    });
    this.logger.log(`VOLT CLUB : carte revendue au lieu ${gagnee.venueId}, +${eclairs} Éclairs`);
    return { eclairs, solde };
  }
}
