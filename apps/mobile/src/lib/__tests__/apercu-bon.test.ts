/**
 * L'aperçu du lien d'un bon (WhatsApp, iMessage…) : le numéro, le lieu, le
 * point de retrait — jamais l'état, que l'aperçu figerait. `api/apercu-bon.js`.
 */
const { texteApercu, avecBalises } = require('../../../api/apercu-bon');

describe('aperçu du lien d’un bon', () => {
  it('dit le numéro, le lieu et le point de retrait, sans l’état', () => {
    const t = texteApercu(
      { numero: '1003', etat: 'prete', lieu: 'Stade Marcel-Michelin', pointDeRetrait: 'Tente Oktoberfest' },
      false,
    );
    expect(t).toEqual({
      titre: 'Commande n° 1003 à récupérer',
      description: 'Stade Marcel-Michelin — Tente Oktoberfest · Suis-la en direct sur BreakEat.',
    });
    expect(JSON.stringify(t)).not.toMatch(/Prête|prete/);
  });

  it('lien fermé ou serveur muet : un aperçu neutre', () => {
    expect(texteApercu(null, true).description).toBe("Ce lien n'est plus valable.");
    expect(texteApercu(null, false).description).toBe('Suis ta commande en direct.');
  });

  it('remplace le titre de la page et ajoute les balises, échappées', () => {
    const html = avecBalises('<!DOCTYPE html><html><head lang="fr"><title>BreakEat</title><script src="/a.js"></script></head><body></body></html>', {
      titre: 'Commande n° 7 à récupérer',
      description: 'Bar "Nord" <b>',
      image: 'https://x/apercu.png',
      url: 'https://x/bon/abcdefghijkm',
    });
    expect(html).toContain('<head lang="fr"><title>Commande n° 7 à récupérer</title>');
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain('<meta property="og:description" content="Bar &quot;Nord&quot; &lt;b&gt;">');
    expect(html).toContain('<meta property="og:image" content="https://x/apercu.png">');
    expect(html).toContain('<meta property="og:image:width" content="200">');
    expect(html).toContain('<script src="/a.js"></script>');
  });
});
