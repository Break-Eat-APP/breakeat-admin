import { BadRequestException } from '@nestjs/common';
import { FlagScope } from '@prisma/client';
import type { AppSettingsService } from '../app-settings/app-settings.service';
import { VersionAppService } from './version-app.service';

describe('VersionAppService', () => {
  const creer = (valeur: unknown) => {
    const reglages = { get: jest.fn().mockResolvedValue(valeur), set: jest.fn().mockResolvedValue({}) };
    return { reglages, service: new VersionAppService(reglages as unknown as AppSettingsService) };
  };

  it('décide d’après le réglage global, relu au plus toutes les 30 s', async () => {
    const { reglages, service } = creer({ ios: { minimale: '1.1.6' } });
    await expect(service.decision('ios', '1.1.5')).resolves.toMatchObject({ statut: 'obligatoire' });
    await service.decision('ios', '1.1.6');
    expect(reglages.get).toHaveBeenCalledTimes(1);
    expect(reglages.get).toHaveBeenCalledWith('version_app');
  });

  it('enregistre un réglage valide en portée GLOBALE et vide le cache', async () => {
    const { reglages, service } = creer(null);
    await service.decision('ios', '1.1.5');
    await service.regler({ ios: { minimale: '1.1.6' } });
    expect(reglages.set).toHaveBeenCalledWith({
      key: 'version_app',
      scope: FlagScope.GLOBAL,
      value: { ios: { minimale: '1.1.6', conseillee: null }, android: { minimale: null, conseillee: null }, message: null },
    });
    await service.decision('ios', '1.1.5');
    expect(reglages.get).toHaveBeenCalledTimes(2);
  });

  it('refuse un réglage mal écrit, sans rien enregistrer', async () => {
    const { reglages, service } = creer(null);
    await expect(service.regler({ ios: { minimale: 'demain' } })).rejects.toBeInstanceOf(BadRequestException);
    expect(reglages.set).not.toHaveBeenCalled();
  });
});
