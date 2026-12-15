import {
  avanceEnMinutes,
  heureAfficheeVersDate,
  heureParis,
  lireDateFlaix,
  texteAnnoncePrete,
} from './avance-commande-flaix';

const d = (iso: string) => new Date(iso);

describe('« prête en avance » — les heures de Flaix', () => {
  it('lit une date ISO avec fuseau telle quelle, et sans fuseau en heure de Paris', () => {
    expect(lireDateFlaix('2026-12-19T20:45:00+01:00')?.toISOString()).toBe('2026-12-19T19:45:00.000Z');
    expect(lireDateFlaix('2026-12-19T19:45:00Z')?.toISOString()).toBe('2026-12-19T19:45:00.000Z');
    // Sans fuseau : Paris, en hiver (UTC+1) comme en été (UTC+2).
    expect(lireDateFlaix('2026-12-19 20:45:00')?.toISOString()).toBe('2026-12-19T19:45:00.000Z');
    expect(lireDateFlaix('2026-07-04T20:45')?.toISOString()).toBe('2026-07-04T18:45:00.000Z');
  });

  it('refuse ce qui n’est pas une date', () => {
    for (const v of [null, undefined, '', 'bientôt', '20:45', '19/12/2026 20:45']) {
      expect(lireDateFlaix(v)).toBeNull();
    }
  });

  it('pose « 20:45 » sur le bon jour, y compris autour de minuit', () => {
    expect(heureAfficheeVersDate('20:45', d('2026-12-19T19:30:00Z'))?.toISOString()).toBe('2026-12-19T19:45:00.000Z');
    expect(heureAfficheeVersDate('20h45', d('2026-12-19T19:30:00Z'))?.toISOString()).toBe('2026-12-19T19:45:00.000Z');
    // Commande vue à 23:50 (Paris), heure affichée 00:05 : le lendemain.
    expect(heureAfficheeVersDate('00:05', d('2026-12-19T22:50:00Z'))?.toISOString()).toBe('2026-12-19T23:05:00.000Z');
    // Vue à 00:10, heure affichée 23:55 : la veille.
    expect(heureAfficheeVersDate('23:55', d('2026-12-19T23:10:00Z'))?.toISOString()).toBe('2026-12-19T22:55:00.000Z');
    expect(heureAfficheeVersDate('25:00', d('2026-12-19T19:30:00Z'))).toBeNull();
    expect(heureAfficheeVersDate('dès que possible', d('2026-12-19T19:30:00Z'))).toBeNull();
  });

  it('écrit l’heure de Paris', () => {
    expect(heureParis(d('2026-12-19T19:45:00Z'))).toBe('20:45');
    expect(heureParis(null)).toBe('—');
  });
});

describe('« prête en avance » — le calcul', () => {
  const prevu = d('2026-12-19T19:45:00Z'); // 20:45 à Paris

  it('8 min d’avance', () => {
    expect(avanceEnMinutes({ retraitPrevu: prevu, retraitAffiche: null, preteLe: d('2026-12-19T19:37:00Z') })).toBe(8);
  });

  it('arrondit en dessous : 7 min 59 s font 7 min, jamais 8', () => {
    expect(avanceEnMinutes({ retraitPrevu: prevu, retraitAffiche: null, preteLe: d('2026-12-19T19:37:01Z') })).toBe(7);
  });

  it('sous le seuil de 3 min, à l’heure, ou en retard : rien', () => {
    for (const prete of ['2026-12-19T19:43:00Z', '2026-12-19T19:45:00Z', '2026-12-19T19:52:00Z']) {
      expect(avanceEnMinutes({ retraitPrevu: prevu, retraitAffiche: null, preteLe: d(prete) })).toBeNull();
    }
    expect(avanceEnMinutes({ retraitPrevu: prevu, retraitAffiche: null, preteLe: d('2026-12-19T19:42:00Z') })).toBe(3);
  });

  it('prend l’heure la PLUS TÔT : une heure repoussée ne gonfle pas l’avance', () => {
    // Promise 20:45, repoussée à 21:00 : prête à 20:37 = 8 min, pas 23.
    const repoussee = d('2026-12-19T20:00:00Z');
    expect(avanceEnMinutes({ retraitPrevu: prevu, retraitAffiche: repoussee, preteLe: d('2026-12-19T19:37:00Z') })).toBe(8);
    // Avancée à 20:40 : 3 min seulement.
    const avancee = d('2026-12-19T19:40:00Z');
    expect(avanceEnMinutes({ retraitPrevu: prevu, retraitAffiche: avancee, preteLe: d('2026-12-19T19:37:00Z') })).toBe(3);
  });

  it('l’heure affichée seule suffit ; aucune heure, aucune avance', () => {
    expect(avanceEnMinutes({ retraitPrevu: null, retraitAffiche: prevu, preteLe: d('2026-12-19T19:20:00Z') })).toBe(25);
    expect(avanceEnMinutes({ retraitPrevu: null, retraitAffiche: null, preteLe: d('2026-12-19T19:20:00Z') })).toBeNull();
  });

  it('une avance de plus de 3 h est une heure incohérente : rien', () => {
    expect(avanceEnMinutes({ retraitPrevu: prevu, retraitAffiche: null, preteLe: d('2026-12-19T15:00:00Z') })).toBeNull();
  });
});

describe('« prête en avance » — le texte, lieu par lieu', () => {
  // Des points de retrait tels que Flaix les écrit (Buvette L : vue en vrai le 22/11).
  const CAS = [
    { numero: '1042', pointDeRetrait: 'Tribune Nord' },
    { numero: '1002', pointDeRetrait: 'Buvette L' },
    { numero: '87', pointDeRetrait: 'Bar du Virage Sud' },
  ];

  it('avec avance : l’avance au titre, la buvette mise en avant, puis SON point de retrait', () => {
    for (const c of CAS) {
      expect(texteAnnoncePrete({ ...c, avanceMinutes: 8 })).toEqual({
        titre: 'Ta commande est prête, 8 min en avance ⚡',
        corps: `La buvette a été plus rapide que prévu. Commande n° ${c.numero} — à récupérer au point de retrait ${c.pointDeRetrait}.`,
      });
    }
  });

  it('sans avance : le message d’avant, mot pour mot', () => {
    expect(texteAnnoncePrete({ numero: '1042', pointDeRetrait: 'Tribune Nord', avanceMinutes: null })).toEqual({
      titre: 'Ta commande est prête',
      corps: 'Commande n° 1042 — à récupérer au point de retrait Tribune Nord.',
    });
  });

  it('sans point de retrait ni numéro : une phrase qui reste juste', () => {
    expect(texteAnnoncePrete({ numero: null, pointDeRetrait: null, avanceMinutes: 25 })).toEqual({
      titre: 'Ta commande est prête, 25 min en avance ⚡',
      corps: 'La buvette a été plus rapide que prévu. À récupérer au point de retrait.',
    });
  });
});
