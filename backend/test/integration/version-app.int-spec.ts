/**
 * LA VERSION MINIMALE DE L'APP, EN BASE (07/12/2026, ADR-0025).
 *
 * À prouver sur un vrai PostgreSQL : le réglage s'écrit en portée GLOBALE
 * (le chemin `scopeId` NUL qui cassait le 31/10), se réécrit sans doublon,
 * et la décision suit ce qui est enregistré. Sans réglage, rien ne bloque.
 */
import { BadRequestException } from '@nestjs/common';
import { FlagScope } from '@prisma/client';
import { PrismaService } from '../../src/database/prisma.service';
import { AppSettingsService } from '../../src/modules/app-settings/app-settings.service';
import { VersionAppService } from '../../src/modules/version-app/version-app.service';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

decrire('version minimale de l’app (PostgreSQL réel)', () => {
  let prisma: PrismaService;
  let service: VersionAppService;
  const CLE = 'version_app';

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    prisma = new PrismaService();
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.appSetting.deleteMany({ where: { key: CLE } });
    // Un service neuf à chaque test : pas de cache d'un test à l'autre.
    service = new VersionAppService(new AppSettingsService(prisma));
  });

  afterAll(async () => {
    await prisma.appSetting.deleteMany({ where: { key: CLE } });
    await prisma.$disconnect();
  });

  it('sans réglage, personne n’est bloqué', async () => {
    await expect(service.decision('ios', '1.0.0')).resolves.toMatchObject({ statut: 'a_jour' });
  });

  it('s’enregistre en portée GLOBALE, se réécrit sans doublon, et décide', async () => {
    await service.regler({ ios: { minimale: '1.1.4', conseillee: '1.1.6' }, android: { minimale: '1.1.3' }, message: 'Nouvelle carte' });
    await service.regler({ ios: { minimale: '1.1.5', conseillee: '1.1.6' }, android: { minimale: '1.1.6' }, message: 'Nouvelle carte' });

    const lignes = await prisma.appSetting.findMany({ where: { key: CLE } });
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatchObject({ scope: FlagScope.GLOBAL, scopeId: null });

    const relu = new VersionAppService(new AppSettingsService(prisma));
    await expect(relu.decision('ios', '1.1.4')).resolves.toMatchObject({ statut: 'obligatoire', message: 'Nouvelle carte' });
    await expect(relu.decision('ios', '1.1.5')).resolves.toMatchObject({ statut: 'conseillee' });
    await expect(relu.decision('android', '1.1.6')).resolves.toMatchObject({ statut: 'a_jour', message: null });
    await expect(relu.reglage(Date.now(), true)).resolves.toEqual({
      ios: { minimale: '1.1.5', conseillee: '1.1.6' },
      android: { minimale: '1.1.6', conseillee: null },
      message: 'Nouvelle carte',
    });
  });

  it('refuse une version mal écrite sans rien enregistrer', async () => {
    await expect(service.regler({ android: { minimale: 'bientôt' } })).rejects.toBeInstanceOf(BadRequestException);
    await expect(prisma.appSetting.count({ where: { key: CLE } })).resolves.toBe(0);
  });
});
