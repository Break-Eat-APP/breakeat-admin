import { Body, Controller, Delete, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { RewardsService } from './rewards.service';
import { ReglerProgrammeDto } from './dto/regler-programme.dto';
import { RecompensesService } from './recompenses.service';
import {
  AppairerComptoirDto,
  DecompterCarteDto,
  LireCarteComptoirDto,
  LireRecompenseDto,
  RefuserRecompenseDto,
  ReglerPaliersDto,
  UtiliserDto,
} from './dto/recompenses.dto';
import { ComptoirService } from './comptoir.service';
import { VoltClubService } from './volt-club.service';
import { CarteSaisieDto, ReglerDefisDto, ReglerReventeDto, ReglerFondCollectionDto } from './dto/volt-club.dto';

/**
 * REWARDS, CÔTÉ CLIENT (05/12/2026, ADR-0021).
 *
 * Le client ne crédite rien et ne débite rien seul : « Utiliser » met des
 * Éclairs de côté, seule l'opératrice les débite (« Remettre », plus bas).
 * Son identité vient du jeton, jamais de l'URL.
 *
 *   GET  /rewards/venues/:venueId            — le plan, les paliers (+ ses Éclairs s'il est connecté)
 *   POST /rewards/venues/:venueId/utiliser   — met de côté les Éclairs d'un palier (15 min)
 *   GET  /rewards/utilisations/:id           — sa récompense, QR code frais
 *   POST /rewards/utilisations/:id/annuler   — il renonce, les Éclairs reviennent
 *   GET  /rewards/me                         — les lieux où il a des Éclairs cette saison
 *   GET  /rewards/venues/:venueId/volt-club  — VOLT CLUB : son album, ses défis (les cartes gagnées s'écrivent ici)
 *   POST /rewards/volt-club/cartes/:carteId/revendre — revend une carte gagnée contre des Éclairs, une fois
 */
@Controller('rewards')
export class RewardsController {
  constructor(
    private readonly rewards: RewardsService,
    private readonly recompenses: RecompensesService,
    private readonly volt: VoltClubService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('venues/:venueId/volt-club')
  maCollection(@Param('venueId', ParseUUIDPipe) venueId: string, @CurrentUser() user: JwtPayload) {
    return this.volt.maCollection(user.sub, venueId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('volt-club/cartes/:carteId/revendre')
  @HttpCode(200)
  revendre(@Param('carteId', ParseUUIDPipe) carteId: string, @CurrentUser() user: JwtPayload) {
    return this.volt.revendre(user.sub, carteId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('venues/:venueId')
  lieu(@Param('venueId', ParseUUIDPipe) venueId: string, @CurrentUser() user?: JwtPayload) {
    return this.recompenses.vueLieu(user?.sub ?? null, venueId);
  }

  /** La carte membre VOLT du client : son code et l'adresse de son QR code. */
  @UseGuards(JwtAuthGuard)
  @Get('ma-carte')
  maCarte(@CurrentUser() user: JwtPayload) {
    return this.recompenses.maCarte(user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('venues/:venueId/utiliser')
  @HttpCode(201)
  utiliser(
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: UtiliserDto,
  ) {
    return this.recompenses.utiliser(user.sub, venueId, dto.produitId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('utilisations/:id')
  utilisation(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload) {
    return this.recompenses.utilisationDuClient(user.sub, id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('utilisations/:id/annuler')
  @HttpCode(200)
  annuler(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload) {
    return this.recompenses.annuler(user.sub, id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  mesLieux(@CurrentUser() user: JwtPayload) {
    return this.rewards.mesLieux(user.sub);
  }
}

/**
 * REWARDS, AU COMPTOIR (06/12/2026) : l'opératrice (ORG_ADMIN, MANAGER,
 * OPERATOR du club du lieu ; super admin relu en base) lit la récompense
 * scannée ou tapée, puis la remet ou la refuse. Droits vérifiés dans le service.
 *
 *   POST /rewards/operateur/lire           — { u, t, s } (QR code) ou { code }
 *   POST /rewards/operateur/:id/remettre   — débite les Éclairs, une seule fois
 *   POST /rewards/operateur/:id/refuser    — les Éclairs reviennent au client
 */
@UseGuards(JwtAuthGuard)
@Controller('rewards/operateur')
export class RewardsOperateurController {
  constructor(private readonly recompenses: RecompensesService) {}

  /** La carte VOLT scannée : qui est le client, ce qu'il peut prendre. Lecture seule. */
  @Get('carte/:code')
  lireCarte(@CurrentUser() user: JwtPayload, @Param('code') code: string) {
    return this.recompenses.lireCarte(user.sub, code);
  }

  @Post('lire')
  @HttpCode(200)
  lire(@CurrentUser() user: JwtPayload, @Body() dto: LireRecompenseDto) {
    return this.recompenses.lire(user.sub, dto);
  }

  @Post(':id/remettre')
  @HttpCode(200)
  remettre(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload) {
    return this.recompenses.remettre(user.sub, id);
  }

  @Post(':id/refuser')
  @HttpCode(200)
  refuser(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload, @Body() dto: RefuserRecompenseDto) {
    return this.recompenses.refuser(user.sub, id, dto.motif);
  }
}

/**
 * REWARDS, CÔTÉ CONSOLE DU CLUB : le plan d'un lieu. Droits vérifiés dans le
 * service (ORG_ADMIN, MANAGER du club ; super admin relu en base).
 *
 *   GET /organizations/:orgId/venues/:venueId/rewards
 *   PUT /organizations/:orgId/venues/:venueId/rewards
 *   GET /organizations/:orgId/venues/:venueId/rewards/paliers
 *   PUT /organizations/:orgId/venues/:venueId/rewards/paliers   — la liste entière
 *
 * VOLT CLUB (08/12/2026, ADR-0027), mêmes droits :
 *   GET    …/rewards/volt-club                    — collection, défis, revente de la saison
 *   POST   …/rewards/volt-club/cartes             — une carte de joueur
 *   PUT    …/rewards/volt-club/cartes/:carteId
 *   DELETE …/rewards/volt-club/cartes/:carteId    — supprimée, ou archivée si déjà gagnée
 *   PUT    …/rewards/volt-club/defis              — la liste entière
 *   PUT    …/rewards/volt-club/revente            — Éclairs rendus par rareté
 *   PUT    …/rewards/volt-club/fond               — l'image de fond de la collection (15/12/2026)
 *
 * LES TÉLÉPHONES DU COMPTOIR (16/12/2026, ADR-0030), mêmes droits :
 *   GET    …/rewards/comptoirs                    — les téléphones autorisés, le QR comptoir ouvert
 *   POST   …/rewards/comptoirs/appairage          — un QR comptoir neuf (30 min), l'ancien ne vaut plus
 *   DELETE …/rewards/comptoirs/appairage          — le QR comptoir ne vaut plus rien
 *   DELETE …/rewards/comptoirs/:comptoirId        — le téléphone ne peut plus rien
 */
@UseGuards(JwtAuthGuard)
@Controller('organizations/:orgId/venues/:venueId/rewards')
export class RewardsAdminController {
  constructor(
    private readonly rewards: RewardsService,
    private readonly recompenses: RecompensesService,
    private readonly volt: VoltClubService,
    private readonly comptoir: ComptoirService,
  ) {}

  // ── Les téléphones du comptoir (16/12/2026, ADR-0030) ──

  @Get('comptoirs')
  comptoirs(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comptoir.comptoirsAdmin(orgId, venueId, user.sub);
  }

  @Post('comptoirs/appairage')
  @HttpCode(200)
  ouvrirAppairage(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comptoir.ouvrirAppairage(orgId, venueId, user.sub);
  }

  @Delete('comptoirs/appairage')
  fermerAppairage(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comptoir.fermerAppairage(orgId, venueId, user.sub);
  }

  @Delete('comptoirs/:comptoirId')
  retirerComptoir(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('comptoirId', ParseUUIDPipe) comptoirId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.comptoir.retirerComptoir(orgId, venueId, user.sub, comptoirId);
  }

  @Get('volt-club')
  voltClub(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.volt.clubAdmin(orgId, venueId, user.sub);
  }

  @Post('volt-club/cartes')
  @HttpCode(201)
  creerCarte(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: CarteSaisieDto,
  ) {
    return this.volt.creerCarte(orgId, venueId, user.sub, dto);
  }

  @Put('volt-club/cartes/:carteId')
  modifierCarte(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('carteId', ParseUUIDPipe) carteId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: CarteSaisieDto,
  ) {
    return this.volt.modifierCarte(orgId, venueId, user.sub, carteId, dto);
  }

  @Delete('volt-club/cartes/:carteId')
  retirerCarte(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @Param('carteId', ParseUUIDPipe) carteId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.volt.retirerCarte(orgId, venueId, user.sub, carteId);
  }

  @Put('volt-club/defis')
  reglerDefis(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: ReglerDefisDto,
  ) {
    return this.volt.reglerDefis(orgId, venueId, user.sub, dto.defis);
  }

  @Put('volt-club/revente')
  reglerRevente(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: ReglerReventeDto,
  ) {
    return this.volt.reglerRevente(orgId, venueId, user.sub, dto);
  }

  @Put('volt-club/fond')
  reglerFondCollection(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: ReglerFondCollectionDto,
  ) {
    return this.volt.reglerFondCollection(orgId, venueId, user.sub, dto.url ?? null);
  }

  @Get('paliers')
  paliers(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.recompenses.paliersAdmin(orgId, venueId, user.sub);
  }

  @Put('paliers')
  reglerPaliers(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: ReglerPaliersDto,
  ) {
    return this.recompenses.reglerPaliers(orgId, venueId, user.sub, dto.paliers);
  }

  @Get()
  lire(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.rewards.programmeAdmin(orgId, venueId, user.sub);
  }

  @Put()
  regler(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Param('venueId', ParseUUIDPipe) venueId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: ReglerProgrammeDto,
  ) {
    return this.rewards.reglerProgramme(orgId, venueId, user.sub, dto);
  }
}

/**
 * LE TÉLÉPHONE DU COMPTOIR (16/12/2026, ADR-0030) — SANS COMPTE. Le jeton
 * reçu à l'autorisation voyage dans l'en-tête `X-Comptoir` ; le service le
 * vérifie à chaque appel (lieu, téléphone non retiré). Rien d'autre n'est
 * permis que les Éclairs de CE lieu.
 *
 *   POST /rewards/comptoir/appairer               — { code, nom } → { jeton } (QR comptoir de la console)
 *   GET  /rewards/comptoir/moi                    — le lieu et le nom du téléphone
 *   POST /rewards/comptoir/carte                  — la carte VOLT scannée (code, t, s) ou tapée (code)
 *   POST /rewards/comptoir/carte/decompter        — un toucher : le produit donné, ses Éclairs décomptés
 *   POST /rewards/comptoir/recompense             — { u, t, s } ou { code } : une récompense de l'app
 *   POST /rewards/comptoir/recompense/:id/remettre
 *   POST /rewards/comptoir/recompense/:id/refuser
 */
@Controller('rewards/comptoir')
export class RewardsComptoirController {
  constructor(private readonly comptoir: ComptoirService) {}

  @Post('appairer')
  @HttpCode(200)
  appairer(@Body() dto: AppairerComptoirDto) {
    return this.comptoir.appairer(dto.code, dto.nom);
  }

  @Get('moi')
  moi(@Headers('x-comptoir') jeton?: string) {
    return this.comptoir.moi(jeton);
  }

  @Post('carte')
  @HttpCode(200)
  lireCarte(@Headers('x-comptoir') jeton: string | undefined, @Body() dto: LireCarteComptoirDto) {
    return this.comptoir.lireCarte(jeton, dto);
  }

  @Post('carte/decompter')
  @HttpCode(200)
  decompter(@Headers('x-comptoir') jeton: string | undefined, @Body() dto: DecompterCarteDto) {
    return this.comptoir.decompterCarte(jeton, dto);
  }

  @Post('recompense')
  @HttpCode(200)
  lireRecompense(@Headers('x-comptoir') jeton: string | undefined, @Body() dto: LireRecompenseDto) {
    return this.comptoir.lireRecompense(jeton, dto);
  }

  @Post('recompense/:id/remettre')
  @HttpCode(200)
  remettre(@Headers('x-comptoir') jeton: string | undefined, @Param('id', ParseUUIDPipe) id: string) {
    return this.comptoir.remettreRecompense(jeton, id);
  }

  @Post('recompense/:id/refuser')
  @HttpCode(200)
  refuser(
    @Headers('x-comptoir') jeton: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RefuserRecompenseDto,
  ) {
    return this.comptoir.refuserRecompense(jeton, id, dto.motif);
  }
}
