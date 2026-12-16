import {
  DUREE_APPAIRAGE_MS,
  FENETRES_DEBIT_CARTE,
  FENETRE_QR_MS,
  adresseAppairage,
  empreinte,
  nomComptoir,
  nouveauJeton,
  PALIERS_PROPOSES,
  adresseQr,
  eclairsDisponibles,
  erreurPaliers,
  fenetreDe,
  normaliserCode,
  nouveauCodeCourt,
  nouveauSecret,
  preuveQr,
  prenomPourComptoir,
  prochainPalier,
  verifierPreuve,
} from './regles-recompenses';

describe('Rewards étape 2 — les règles des récompenses', () => {
  const ID = '11111111-2222-4333-8444-555555555555';
  const T0 = 1_800_000_000_000;

  it('le QR code change toutes les 30 secondes et se vérifie', () => {
    const secret = nouveauSecret();
    const p = preuveQr(secret, ID, T0);
    expect(p.fenetre).toBe(fenetreDe(T0));
    expect(verifierPreuve(secret, ID, p.fenetre, p.signature, T0)).toBe(true);
    const suivante = preuveQr(secret, ID, T0 + FENETRE_QR_MS);
    expect(suivante.signature).not.toBe(p.signature);
  });

  it('accepte une capture récente (2 minutes), refuse plus vieux, futur, autre secret ou autre récompense', () => {
    const secret = nouveauSecret();
    const p = preuveQr(secret, ID, T0);
    expect(verifierPreuve(secret, ID, p.fenetre, p.signature, T0 + 4 * FENETRE_QR_MS)).toBe(true);
    expect(verifierPreuve(secret, ID, p.fenetre, p.signature, T0 + 5 * FENETRE_QR_MS + 1)).toBe(false);
    expect(verifierPreuve(secret, ID, p.fenetre + 1, preuveQr(secret, ID, T0 + FENETRE_QR_MS).signature, T0)).toBe(false);
    expect(verifierPreuve(nouveauSecret(), ID, p.fenetre, p.signature, T0)).toBe(false);
    expect(verifierPreuve(secret, ID.replace('1', '9'), p.fenetre, p.signature, T0)).toBe(false);
    expect(verifierPreuve(secret, ID, p.fenetre, 'court', T0)).toBe(false);
    expect(verifierPreuve(secret, ID, 1.5, p.signature, T0)).toBe(false);
  });

  it('l’adresse du QR code ouvre la page de l’app opérateur', () => {
    const p = { fenetre: 42, signature: 'abc_-' };
    expect(adresseQr('https://op.exemple.test/', ID, p)).toBe(`https://op.exemple.test/r?u=${ID}&t=42&s=abc_-`);
  });

  it('le code de secours : 6 caractères sans confusion possible, saisi librement', () => {
    for (let i = 0; i < 50; i++) expect(nouveauCodeCourt()).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$/);
    expect(normaliserCode(' k7m-q2 p ')).toBe('K7MQ2P');
  });

  it('disponible = solde moins ce qui est mis de côté, jamais négatif', () => {
    expect(eclairsDisponibles(560, 300)).toBe(260);
    expect(eclairsDisponibles(100, 300)).toBe(0);
  });

  it('le prochain palier et ce qu’il manque', () => {
    const paliers = [{ eclairs: 500 }, { eclairs: 200 }, { eclairs: 1000 }];
    expect(prochainPalier(paliers, 260)).toEqual({ palier: { eclairs: 500 }, manque: 240 });
    expect(prochainPalier(paliers, 1000)).toBeNull();
  });

  it('vérifie les paliers envoyés par la console', () => {
    expect(erreurPaliers(PALIERS_PROPOSES)).toBeNull();
    expect(erreurPaliers([])).toBeNull();
    const un = (e: number, nom = 'Soif') => ({ eclairs: e, nom, produits: [{ nom: 'Café' }] });
    expect(erreurPaliers([un(200), un(200)])).toMatch(/Deux paliers à 200/);
    expect(erreurPaliers([un(0)])).toMatch(/de 1 à 1 000 000/);
    expect(erreurPaliers([un(200, '  ')])).toMatch(/nom d’un palier/);
    expect(erreurPaliers([{ eclairs: 200, nom: 'Soif', produits: [] }])).toMatch(/aucun produit/);
    expect(erreurPaliers([{ ...un(200), couleur: 'orange' }])).toMatch(/#RRGGBB/);
    expect(erreurPaliers([{ eclairs: 200, nom: 'Soif', produits: [{ nom: 'Café', imageUrl: 'http://x' }] }])).toMatch(/https/);
    expect(erreurPaliers(Array.from({ length: 13 }, (_, i) => un(i + 1)))).toMatch(/Au plus 12/);
  });

  it('au comptoir, le prénom seul', () => {
    expect(prenomPourComptoir('Jean Dupont', 'Jean')).toBe('Jean');
    expect(prenomPourComptoir('Jean Dupont')).toBe('Jean');
    expect(prenomPourComptoir(null)).toBe('Client');
  });
});

import {
  adresseCarte,
  blasonsAAttribuer,
  codeMembreAffiche,
  codeMembreValide,
  nouveauCodeMembre,
} from './regles-recompenses';

describe('VOLT : blasons et carte membre (06/12/2026)', () => {
  it('un blason par palier atteint avec les Éclairs gagnés, jamais deux fois', () => {
    const paliers = [{ eclairs: 200 }, { eclairs: 300 }, { eclairs: 500 }];
    expect(blasonsAAttribuer(paliers, 199, [])).toEqual([]);
    expect(blasonsAAttribuer(paliers, 300, []).map((p) => p.eclairs)).toEqual([200, 300]);
    expect(blasonsAAttribuer(paliers, 900, [200, 300]).map((p) => p.eclairs)).toEqual([500]);
  });

  it('le code membre : 9 caractères lisibles, affiché par trois, relu tapé ou scanné', () => {
    for (let i = 0; i < 50; i++) expect(nouveauCodeMembre()).toMatch(/^[A-HJKMNP-Z2-9]{9}$/);
    expect(codeMembreAffiche('JCWDZUT4N')).toBe('JCW DZU T4N');
    expect(codeMembreValide('jcw dzu t4n')).toBe('JCWDZUT4N');
    expect(codeMembreValide('JCW-DZU-T4N')).toBe('JCWDZUT4N');
    expect(codeMembreValide('JCWDZUT4')).toBeNull();
    expect(codeMembreValide('JCWDZUT4O')).toBeNull(); // le O n'existe pas dans l'alphabet
    expect(adresseCarte('https://op.test/', 'JCWDZUT4N')).toBe('https://op.test/c?code=JCWDZUT4N');
  });
});

describe('VOLT : le téléphone du comptoir (16/12/2026)', () => {
  it('la carte porte une preuve tournante ; le toucher accepte 5 minutes, la lecture 2', () => {
    const secret = nouveauSecret();
    const t0 = 1_800_000_000_000;
    const preuve = preuveQr(secret, 'JCWDZUT4N', t0);
    expect(adresseCarte('https://op.test', 'JCWDZUT4N', preuve)).toBe(
      `https://op.test/c?code=JCWDZUT4N&t=${preuve.fenetre}&s=${encodeURIComponent(preuve.signature)}`,
    );
    const apres = (min: number) => t0 + min * 60_000;
    expect(verifierPreuve(secret, 'JCWDZUT4N', preuve.fenetre, preuve.signature, apres(1.5))).toBe(true);
    expect(verifierPreuve(secret, 'JCWDZUT4N', preuve.fenetre, preuve.signature, apres(3))).toBe(false);
    expect(verifierPreuve(secret, 'JCWDZUT4N', preuve.fenetre, preuve.signature, apres(4.5), FENETRES_DEBIT_CARTE)).toBe(true);
    expect(verifierPreuve(secret, 'JCWDZUT4N', preuve.fenetre, preuve.signature, apres(6), FENETRES_DEBIT_CARTE)).toBe(false);
    // La preuve d'une carte ne vaut pas pour une autre.
    expect(verifierPreuve(secret, 'ABCDEFGHJ', preuve.fenetre, preuve.signature, apres(1))).toBe(false);
  });

  it('jeton : au hasard, jamais gardé tel quel ; le QR comptoir ouvre /comptoir', () => {
    const a = nouveauJeton();
    expect(a).toMatch(/^[\w-]{43}$/);
    expect(nouveauJeton()).not.toBe(a);
    expect(empreinte(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(empreinte(a)).toBe(empreinte(a));
    expect(empreinte(a)).not.toContain(a);
    expect(adresseAppairage('https://op.test/', 'abc_-1')).toBe('https://op.test/comptoir?c=abc_-1');
    expect(DUREE_APPAIRAGE_MS).toBe(30 * 60_000);
  });

  it('le nom du téléphone : 1 à 40 caractères, espaces resserrés', () => {
    expect(nomComptoir('  Buvette   Nord ')).toBe('Buvette Nord');
    expect(nomComptoir('')).toBeNull();
    expect(nomComptoir('   ')).toBeNull();
    expect(nomComptoir('x'.repeat(41))).toBeNull();
    expect(nomComptoir(42)).toBeNull();
  });
});
