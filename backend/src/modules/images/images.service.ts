import { createHash } from 'crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  Optional,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { requireOrgAccess, MANAGE_ROLES } from '../../common/helpers/require-org-access';
import { lireImage } from './lire-image';
import { diagnostiquerStockage } from './etat-stockage';

/**
 * LE DÉPÔT D'IMAGES (30/11/2026, Rémi : « ce sera mieux que des liens »).
 *
 * La console recadre et compresse l'image AVANT l'envoi ; le serveur vérifie
 * que c'est bien une image (par son contenu, `lire-image.ts`), de la bonne
 * forme, la range dans le compartiment (Cloudflare R2 ou S3) et rend son
 * adresse publique. La console met cette adresse dans le champ habituel (photo
 * du lieu, logo du club) : l'app, elle, ne change pas.
 *
 * Le nom du fichier est l'empreinte de son contenu : la même image déposée
 * deux fois ne fait qu'un fichier, et une adresse ne change jamais de contenu
 * (les téléphones peuvent la garder en cache pour toujours).
 */

export type UsageImage = 'photo-lieu' | 'logo-club' | 'produit-rewards' | 'joueur-volt';

/** Ce que chaque usage accepte. */
export const REGLES_IMAGES: Record<
  UsageImage,
  { ratioMin: number; ratioMax: number; coteMin: number; coteMax: number; forme: string }
> = {
  // La carte de l'app est en largeur (256 × 168) : une photo en hauteur y
  // serait réduite à une bande.
  // Les plafonds suivent ce que la console produit (1 600 px, 512 px), avec de
  // la marge (audit Codex du 01/12/2026) : un appel direct ne fait plus
  // décoder une image de 6 000 px à chaque téléphone.
  'photo-lieu': { ratioMin: 1.2, ratioMax: 2.4, coteMin: 400, coteMax: 2000, forme: 'en largeur (paysage)' },
  // Un logo rogné au plus près peut être un mot (« JOKERS ») : jusqu'à 4 fois
  // plus large que haut, ou l'inverse (30/11/2026).
  'logo-club': { ratioMin: 0.25, ratioMax: 4, coteMin: 32, coteMax: 1024, forme: 'ni une bande, ni une colonne' },
  // Un produit offert d'un palier Rewards (06/12/2026) : une vignette presque
  // carrée, détourée de préférence (la carte du palier est en couleur).
  'produit-rewards': { ratioMin: 0.5, ratioMax: 2, coteMin: 64, coteMax: 1024, forme: 'presque carrée' },
  // La photo d'une carte de joueur VOLT CLUB (08/12/2026, ADR-0027) : en
  // hauteur, au format d'une carte à collectionner (3:4) ; la console la
  // recadre à 900 px de haut.
  'joueur-volt': { ratioMin: 0.6, ratioMax: 0.9, coteMin: 200, coteMax: 1400, forme: 'en hauteur (portrait)' },
};

export function estUsageImage(usage: string): usage is UsageImage {
  return (Object.keys(REGLES_IMAGES) as string[]).includes(usage);
}

/** Où l'on range les fichiers — un compartiment S3 en production, un double en test. */
export interface DepotFichiers {
  envoyer(cle: string, contenu: Buffer, type: string): Promise<void>;
}
export const DEPOT_FICHIERS = Symbol('DEPOT_FICHIERS');
export const ADRESSE_PUBLIQUE_IMAGES = Symbol('ADRESSE_PUBLIQUE_IMAGES');

/** Les reprises du contrôle du stockage après un échec (2, 5, 10, 30 min). */
const REPRISES_CONTROLE_STOCKAGE_MS = [2, 5, 10, 30].map((m) => m * 60_000);

export interface FichierImage {
  buffer: Buffer;
  size: number;
  mimetype: string;
}

@Injectable()
export class ImagesService implements OnApplicationBootstrap {
  /** 5 Mo : une photo recadrée et compressée par la console en fait 200 à 400 Ko. */
  static readonly TAILLE_MAX = 5 * 1024 * 1024;
  private readonly logger = new Logger(ImagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() @Inject(DEPOT_FICHIERS) private readonly depot?: DepotFichiers | null,
    @Optional() @Inject(ADRESSE_PUBLIQUE_IMAGES) private readonly adressePublique?: string,
  ) {}

  /**
   * Au démarrage, le stockage est ÉPROUVÉ (écriture puis lecture publique),
   * sans retarder le démarrage ; résultat sur `/ready` et dans le journal.
   */
  onApplicationBootstrap(): void {
    void this.eprouverLeStockage(0);
  }

  /**
   * UN ÉCHEC N'EST PAS DÉFINITIF (01/12/2026) : une adresse d'images qu'on
   * vient de relier à R2 met quelques minutes à obtenir son certificat, et le
   * contrôle de démarrage la trouvait injoignable. En cas d'échec, il se
   * refait à 2, 5, 10 puis 30 minutes ; `/ready` suit.
   */
  private async eprouverLeStockage(essai: number): Promise<void> {
    const e = await diagnostiquerStockage(this.depot, this.adressePublique);
    if (!e.configure) {
      this.logger.log(`Stockage d’images : non configuré (dépôt éteint) — manquent : ${e.variablesManquantes.join(', ') || 'rien ?'}`);
      return;
    }
    if (e.ecriture && e.lecturePublique) {
      this.logger.log(`Stockage d’images : OK (écriture et lecture publique vérifiées${essai > 0 ? `, essai ${essai + 1}` : ''})`);
      return;
    }
    const pause = REPRISES_CONTROLE_STOCKAGE_MS[essai];
    this.logger.error(
      `Stockage d’images : EN ÉCHEC — ${e.detail}${pause ? ` — nouvel essai dans ${Math.round(pause / 60_000)} min` : ''}`,
    );
    if (pause) setTimeout(() => void this.eprouverLeStockage(essai + 1), pause).unref();
  }

  /** Le dépôt est branché (compartiment et adresse publique configurés). */
  get disponible(): boolean {
    return !!this.depot && !!this.adressePublique;
  }

  async deposer(
    orgId: string,
    userId: string,
    usage: string,
    fichier: FichierImage | undefined,
  ): Promise<{ url: string; largeur: number; hauteur: number }> {
    await requireOrgAccess(this.prisma, userId, orgId, MANAGE_ROLES);
    if (!this.disponible || !this.depot) {
      throw new ServiceUnavailableException(
        'Le dépôt d’images n’est pas encore branché : colle l’adresse de l’image à la place.',
      );
    }
    // Une liste fermée, pas `in` : « constructor » ou « toString » ne sont pas des usages.
    if (!estUsageImage(usage)) {
      throw new BadRequestException('Usage inconnu : « photo-lieu », « logo-club », « produit-rewards » ou « joueur-volt ».');
    }
    if (!fichier?.buffer?.length) throw new BadRequestException('Aucune image reçue.');
    if (fichier.size > ImagesService.TAILLE_MAX) {
      throw new PayloadTooLargeException('Image trop lourde : 5 Mo au plus.');
    }

    const image = lireImage(fichier.buffer);
    if (!image) throw new BadRequestException('Ce fichier n’est pas une image JPEG, PNG ou WebP.');
    const regle = REGLES_IMAGES[usage];
    const ratio = image.largeur / image.hauteur;
    if (ratio < regle.ratioMin || ratio > regle.ratioMax) {
      throw new BadRequestException(`L’image doit être ${regle.forme} (reçue : ${image.largeur} × ${image.hauteur}).`);
    }
    const plusPetit = Math.min(image.largeur, image.hauteur);
    const plusGrand = Math.max(image.largeur, image.hauteur);
    if (plusPetit < regle.coteMin) {
      throw new BadRequestException(`Image trop petite : ${regle.coteMin} pixels au moins de côté.`);
    }
    if (plusGrand > regle.coteMax) {
      throw new BadRequestException(`Image trop grande : ${regle.coteMax} pixels au plus de côté.`);
    }

    const empreinte = createHash('sha256').update(fichier.buffer).digest('hex').slice(0, 32);
    const cle = `organisations/${orgId}/${usage}/${empreinte}.${image.extension}`;
    await this.depot.envoyer(cle, fichier.buffer, image.type);
    this.logger.log(`Image déposée : ${usage}, ${image.largeur} × ${image.hauteur}, ${Math.round(fichier.size / 1024)} Ko (club ${orgId})`);
    return { url: `${this.adressePublique}/${cle}`, largeur: image.largeur, hauteur: image.hauteur };
  }
}
