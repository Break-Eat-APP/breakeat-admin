/**
 * LE PROFIL FACULTATIF DU CLIENT : AVATAR, GENRE, ANNÉE DE NAISSANCE (06/12/2026).
 *
 * À prouver, sur une vraie base : un avatar de base s'enregistre, un avatar à
 * débloquer et un inconnu sont refusés, le vide revient aux initiales ; genre et
 * année s'enregistrent et s'effacent ; « profil complet » se pose ; la
 * suppression du compte efface tout.
 */
import { GenreClient } from '@prisma/client';
import { monterServices, unique } from './banc';

const url = process.env.DATABASE_URL_TEST;
const decrire = url ? describe : describe.skip;

decrire('profil du client : avatar, genre, âge (base réelle)', () => {
  const s = url ? monterServices(url) : (null as never);
  afterAll(async () => {
    await s.prisma.$disconnect();
  });

  const client = async () =>
    (
      await s.prisma.user.create({
        data: { email: `${unique('client')}@test.fr`, passwordHash: 'x', displayName: 'Client' },
      })
    ).id;

  it('enregistre un avatar de base ; refuse un avatar à débloquer et un inconnu ; le vide efface', async () => {
    const id = await client();
    await expect(s.auth.mettreAJourProfil(id, { avatarId: 'frites' })).resolves.toMatchObject({ avatarId: 'frites' });
    await expect(s.auth.mettreAJourProfil(id, { avatarId: 'vip-breakeat' })).rejects.toThrow(/se débloque plus tard/);
    await expect(s.auth.mettreAJourProfil(id, { avatarId: 'pirate' })).rejects.toThrow(/Avatar inconnu/);
    expect((await s.auth.me(id)).avatarId).toBe('frites');
    await expect(s.auth.mettreAJourProfil(id, { avatarId: '' })).resolves.toMatchObject({ avatarId: null });
  });

  it('enregistre puis efface le genre et l’année ; refuse une année impossible', async () => {
    const id = await client();
    const maj = await s.auth.mettreAJourProfil(id, { genre: GenreClient.FEMME, anneeNaissance: 1994, profilComplete: true });
    expect(maj).toMatchObject({ genre: 'FEMME', anneeNaissance: 1994 });
    expect(maj.profilCompleteLe).toBeInstanceOf(Date);
    await expect(s.auth.mettreAJourProfil(id, { anneeNaissance: new Date().getFullYear() + 1 })).rejects.toThrow(
      /Année de naissance/,
    );
    await expect(s.auth.mettreAJourProfil(id, { genre: null, anneeNaissance: null })).resolves.toMatchObject({
      genre: null,
      anneeNaissance: null,
    });
    // « Profil complet » reste posé : la feuille de bienvenue ne revient pas.
    expect((await s.auth.me(id)).profilCompleteLe).toBeInstanceOf(Date);
  });

  it('la suppression du compte efface l’avatar, le genre et l’année', async () => {
    const id = await client();
    await s.auth.mettreAJourProfil(id, { avatarId: 'pizza', genre: GenreClient.HOMME, anneeNaissance: 1980 });
    await s.auth.supprimerMonCompte(id);
    const u = await s.prisma.user.findUniqueOrThrow({ where: { id } });
    expect(u).toMatchObject({ avatarId: null, genre: null, anneeNaissance: null });
  });
});
