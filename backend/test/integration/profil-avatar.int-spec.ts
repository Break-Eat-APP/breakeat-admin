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

  it('dix commandes remises gagnent « Chef » : choisissable, et gardé même si les remises sont défaites', async () => {
    const id = await client();
    const avant = await s.auth.me(id);
    expect(avant.avatarsDebloques).toEqual([]);
    expect(avant.exploits.find((e) => e.avatarId === 'chef-breakeat')).toMatchObject({ valeur: 0, objectif: 10, debloque: false });
    await expect(s.auth.mettreAJourProfil(id, { avatarId: 'chef-breakeat' })).rejects.toThrow(/se débloque plus tard/);

    const jetons: string[] = [];
    for (let i = 0; i < 10; i++) {
      const jeton = unique('jeton').replace(/[^A-Za-z0-9_-]/g, '');
      jetons.push(jeton);
      await s.prisma.suiviCommandeFlaix.create({
        data: {
          jeton,
          userId: id,
          numero: String(2000 + i),
          passeeLe: new Date(),
          etat: 'delivered',
          termine: true,
          remiseLe: new Date(),
          lieuFlaix: 'lieu-test',
          // Deux matchs seulement : « Événement » (5 matchs) reste fermé.
          evenementFlaix: i < 5 ? 'match-a' : 'match-b',
        },
      });
    }
    const apres = await s.auth.me(id);
    expect(apres.avatarsDebloques).toEqual(['chef-breakeat']);
    expect(apres.exploits.find((e) => e.avatarId === 'evenement')).toMatchObject({ valeur: 2, debloque: false });
    await expect(s.auth.mettreAJourProfil(id, { avatarId: 'chef-breakeat' })).resolves.toMatchObject({
      avatarId: 'chef-breakeat',
    });

    // Remises défaites dans Flaix : l'avatar reste acquis.
    await s.prisma.suiviCommandeFlaix.updateMany({ where: { jeton: { in: jetons } }, data: { remiseLe: null } });
    expect((await s.auth.me(id)).avatarsDebloques).toEqual(['chef-breakeat']);
    expect((await s.prisma.user.findUniqueOrThrow({ where: { id } })).avatarsDebloques).toEqual(['chef-breakeat']);
  });

  it('la suppression du compte efface l’avatar, le genre et l’année', async () => {
    const id = await client();
    await s.auth.mettreAJourProfil(id, { avatarId: 'pizza', genre: GenreClient.HOMME, anneeNaissance: 1980 });
    await s.auth.supprimerMonCompte(id);
    const u = await s.prisma.user.findUniqueOrThrow({ where: { id } });
    expect(u).toMatchObject({ avatarId: null, genre: null, anneeNaissance: null });
  });
});
