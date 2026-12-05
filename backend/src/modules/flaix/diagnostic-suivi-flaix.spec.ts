import {
  diagnosticSuiviRefuse,
  formeDuJeton,
  lieuxDeLaListe,
  premieresDeLaListe,
  resumeDeLaListe,
} from './diagnostic-suivi-flaix';

describe('diagnosticSuiviRefuse', () => {
  const maintenant = new Date('2026-12-05T11:35:00Z');

  it('dit la forme du jeton sans l’écrire', () => {
    expect(formeDuJeton('cs_live_a1B2c3D4e5F6g7H8')).toBe('24 car., « cs_… »');
  });

  it('liste les commandes récentes avec numéro, lieu et âge', () => {
    const r = diagnosticSuiviRefuse(
      'abcdef0123456789abcdef0123456789',
      [
        { numero: '1013', lieu: 'Le Dôme', passeeLe: '2026-12-05T11:33:00Z' },
        { numero: '1012', lieu: 'Aréna', passeeLe: '2026-12-05T01:55:00Z' },
      ],
      maintenant,
    );
    expect(r).toBe(
      'jeton demandé 32 car., « abc… » ; commandes de moins de 30 min dans la liste : n° 1013 (Le Dôme, il y a 2 min) ; lieux de la liste : Le Dôme (1), Aréna (1)',
    );
    expect(r).not.toContain('abcdef0123');
  });

  it('aucune récente → « aucune »', () => {
    expect(diagnosticSuiviRefuse('abcdefgh', [], maintenant)).toContain('dans la liste : aucune');
  });

  it('compte les dates illisibles', () => {
    expect(
      diagnosticSuiviRefuse(
        'abcdefgh',
        [{ numero: '1', lieu: null, passeeLe: '5 déc. 12h34' }],
        maintenant,
      ),
    ).toContain('1 à la date illisible');
  });

  it('compte les commandes par lieu, les plus nombreux d’abord', () => {
    expect(
      lieuxDeLaListe([{ lieu: 'Aréna' }, { lieu: 'Le Mans' }, { lieu: 'Aréna' }, { lieu: null }]),
    ).toBe('Aréna (2), Le Mans (1), lieu ? (1)');
    expect(lieuxDeLaListe([])).toBe('aucun');
  });
});

describe('resumeDeLaListe', () => {
  it('dit ce que Flaix a rendu, les récentes et les lieux', () => {
    expect(
      resumeDeLaListe(
        [{ numero: '1012', lieu: 'Aréna', passeeLe: '2026-12-05T01:55:00Z' }],
        3,
        new Date('2026-12-05T12:10:00Z'),
      ),
    ).toBe(
      '3 rendue(s) par Flaix, 1 gardée(s) ; moins de 30 min : aucune ; lieux : Aréna (1) ; premières : n° 1012 « 2026-12-05T01:55:00Z » ?, PAS en cours (Aréna / événement ?)',
    );
  });

  it('les premières disent la date brute, l’état, « en cours », le lieu et l’événement', () => {
    expect(
      premieresDeLaListe([
        {
          numero: '1015',
          lieu: 'Stade Marie-Marvingt',
          passeeLe: '2026-12-05 13:08',
          evenement: 'PLK',
          etatLibelle: 'Commande passée',
          enCours: true,
        },
      ]),
    ).toBe('n° 1015 « 2026-12-05 13:08 » Commande passée, en cours (Stade Marie-Marvingt / PLK)');
  });
});
