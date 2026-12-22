import { texteDuBon } from '../envoyer-bon';

jest.mock('react-native', () => ({ Platform: { OS: 'ios' }, Share: { share: jest.fn() } }));
jest.mock('../alert', () => ({ showAlert: jest.fn() }));
jest.mock('../message-serveur', () => ({ messageServeur: (_e: unknown, d: string) => d }));

describe('le message du bon envoyé à un proche', () => {
  const lien = 'https://web.test/bon/abcdefghijkm';

  it('dit le numéro, où, quoi, et le lien — ni nom, ni prix', () => {
    expect(
      texteDuBon(
        {
          numero: '142',
          lieu: 'Spartiates',
          pointDeRetrait: 'Buvette Nord',
          articles: [
            { nom: 'Frites', quantite: 2 },
            { nom: 'Coca', quantite: 1 },
          ],
        },
        lien,
      ),
    ).toBe(
      [
        '✅ Commande n° 142 à récupérer',
        '📍 Spartiates — Buvette Nord',
        '🛍️ 2 Frites · 1 Coca',
        '👉 Montre ce numéro au comptoir.',
        '',
        `Suis-la en direct : ${lien}`,
      ].join('\n'),
    );
  });

  it('se passe de ce qu’il ne connaît pas', () => {
    const t = texteDuBon({ numero: '7', lieu: null, pointDeRetrait: 'Bar', articles: [] }, lien);
    expect(t).toContain('📍 Bar\n');
    expect(t).not.toContain('🛍️');
  });

  it('résume une longue commande', () => {
    const articles = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((nom) => ({ nom, quantite: 1 }));
    expect(texteDuBon({ numero: '9', lieu: 'L', pointDeRetrait: null, articles }, lien)).toContain(
      '🛍️ 1 A · 1 B · 1 C · 1 D · 1 E · + 2 autres',
    );
  });
});
