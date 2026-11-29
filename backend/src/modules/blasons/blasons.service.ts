import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EventStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { verifierLogoAdversaire } from '../events/adversaire';
import { cleBlason, equipesDuNom, trouverBlason } from '../events/blasons';
import { lireBibliotheque } from './bibliotheque';
import type { BlasonDto, ImporterBlasonsDto, ModifierBlasonDto } from './dto/blason.dto';

/**
 * LA BIBLIOTHÈQUE DES BLASONS (29/11/2026) — tenue par le super admin.
 *
 * Chaque enregistrement est AUSSITÔT appliqué aux matchs à venir qui n'ont pas
 * de blason (`appliquer`) : Rémi saisit Rouen une fois, et tous les « Gap vs
 * Rouen » de la saison le reçoivent, sans repasser sur chaque match. L'import
 * Flaix et la création d'un événement s'en servent ensuite pour les nouveaux.
 */
@Injectable()
export class BlasonsService {
  private readonly logger = new Logger(BlasonsService.name);

  constructor(private readonly prisma: PrismaService) {}

  lister() {
    return this.prisma.blasonClub.findMany({ orderBy: { nom: 'asc' } });
  }

  async creer(dto: BlasonDto) {
    const data = this.valider(dto);
    try {
      const blason = await this.prisma.blasonClub.create({
        data: {
          nom: data.nom as string,
          alias: data.alias ?? [],
          logoUrl: data.logoUrl as string,
          ligue: data.ligue ?? null,
        },
      });
      return { blason, appliques: await this.appliquer() };
    } catch (e) {
      throw this.traduire(e);
    }
  }

  async modifier(id: string, dto: ModifierBlasonDto) {
    const data = this.valider(dto);
    try {
      const blason = await this.prisma.blasonClub.update({ where: { id }, data });
      return { blason, appliques: await this.appliquer() };
    } catch (e) {
      throw this.traduire(e);
    }
  }

  /**
   * TOUTE UNE LIGUE D'UN COUP (29/11/2026) : chaque club est créé, ou mis à
   * jour s'il existe déjà (même nom). Une ligne refusée (logo invalide) n'arrête
   * pas les autres : elle est rendue avec sa raison. Les matchs à venir sont
   * complétés une seule fois, à la fin.
   */
  async importer(dto: ImporterBlasonsDto) {
    let crees = 0;
    let modifies = 0;
    const refus: { nom: string; raison: string }[] = [];
    for (const club of dto.clubs) {
      try {
        const data = this.valider(club);
        const existant = await this.prisma.blasonClub.findUnique({ where: { nom: data.nom as string } });
        if (existant) {
          await this.prisma.blasonClub.update({ where: { id: existant.id }, data });
          modifies += 1;
        } else {
          await this.prisma.blasonClub.create({
            data: {
              nom: data.nom as string,
              alias: data.alias ?? [],
              logoUrl: data.logoUrl as string,
              ligue: data.ligue ?? null,
            },
          });
          crees += 1;
        }
      } catch (e) {
        refus.push({ nom: club.nom, raison: e instanceof Error ? e.message : 'refusé' });
      }
    }
    return { crees, modifies, refus, appliques: await this.appliquer() };
  }

  /** Retire le club de la bibliothèque. Les blasons déjà posés sur des matchs restent. */
  async supprimer(id: string) {
    try {
      await this.prisma.blasonClub.delete({ where: { id } });
    } catch (e) {
      throw this.traduire(e);
    }
    return { ok: true };
  }

  /**
   * Pose le blason sur les matchs À VENIR qui n'en ont pas. L'adversaire est
   * celui du match, ou, à défaut, celui que lit son nom (« Gap vs Rouen »).
   * N'écrase JAMAIS un blason déjà posé. Rend le nombre de matchs complétés.
   */
  async appliquer(maintenant: Date = new Date()): Promise<number> {
    const bibliotheque = await lireBibliotheque(this.prisma);
    if (bibliotheque.length === 0) return 0;
    const matchs = await this.prisma.event.findMany({
      where: {
        endAt: { gt: maintenant },
        isPermanentContainer: false,
        opponentLogoUrl: null,
        status: { notIn: [EventStatus.ENDED, EventStatus.CANCELLED] },
      },
      select: {
        id: true,
        name: true,
        opponentName: true,
        venue: { select: { name: true } },
        organization: { select: { name: true } },
      },
    });
    let appliques = 0;
    for (const m of matchs) {
      const domicile = [m.venue?.name, m.organization?.name];
      const equipes = equipesDuNom(m.name, domicile);
      const adversaire = m.opponentName ?? equipes?.adversaire ?? null;
      // L'hôte d'abord (lu dans le nom), puis le club et le lieu : c'est sa
      // ligue qui départage « Angers » (Ligue 1) et « Angers » (Magnus).
      const logo = trouverBlason(adversaire, bibliotheque, [equipes?.hote, m.organization?.name, m.venue?.name]);
      if (!logo) continue;
      await this.prisma.event.update({
        where: { id: m.id },
        data: { opponentLogoUrl: logo, ...(m.opponentName ? {} : { opponentName: adversaire }) },
      });
      appliques += 1;
    }
    if (appliques > 0) this.logger.log(`Blasons : ${appliques} match(s) complété(s)`);
    return appliques;
  }

  /** Nom et variantes nettoyés, logo vérifié comme sur un match. */
  private valider(dto: ModifierBlasonDto) {
    const data: { nom?: string; alias?: string[]; logoUrl?: string; ligue?: string | null } = {};
    if (dto.ligue !== undefined) data.ligue = dto.ligue.trim() || null;
    if (dto.nom !== undefined) {
      const nom = dto.nom.trim();
      if (!cleBlason(nom)) throw new BadRequestException('Donne le nom du club.');
      data.nom = nom;
    }
    if (dto.alias !== undefined) {
      const vus = new Set<string>();
      data.alias = dto.alias
        .map((a) => a.trim())
        .filter((a) => {
          const c = cleBlason(a);
          if (!c || vus.has(c)) return false;
          vus.add(c);
          return true;
        });
    }
    if (dto.logoUrl !== undefined) {
      const v = verifierLogoAdversaire(dto.logoUrl);
      if (!v.valide) throw new BadRequestException(v.raison);
      data.logoUrl = v.url;
    }
    return data;
  }

  /** Les erreurs de la base, dites en français. */
  private traduire(e: unknown): unknown {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2002') return new ConflictException('Ce club est déjà dans la bibliothèque.');
      if (e.code === 'P2025') return new NotFoundException('Blason introuvable.');
    }
    return e;
  }
}
