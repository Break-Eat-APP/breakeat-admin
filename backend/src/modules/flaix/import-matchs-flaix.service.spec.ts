import { messageErreurFlux, messageEvenementsMalRemplis, messageEvenementsNonEcrits } from './import-matchs-flaix.service';

describe('l’erreur de lecture du flux Flaix, dite au club (18/12/2026)', () => {
  it('le délai dépassé', () => {
    const e = new Error('The operation was aborted due to timeout');
    e.name = 'TimeoutError';
    expect(messageErreurFlux(e)).toBe('Flaix n’a pas répondu à temps (10 s).');
  });

  it('Flaix injoignable', () => {
    expect(messageErreurFlux(new TypeError('fetch failed'))).toBe('Flaix est injoignable.');
  });

  it('une panne de notre base : sans le texte technique de Prisma (21/12/2026)', () => {
    const e = new Error('Invalid `prisma.event.findMany()` invocation');
    e.name = 'PrismaClientKnownRequestError';
    expect(messageErreurFlux(e)).toBe('BreakEat n’a pas pu enregistrer le calendrier.');
  });

  it('les événements non enregistrés, au singulier et au pluriel (21/12/2026)', () => {
    expect(messageEvenementsNonEcrits(1)).toBe('1 événement n’a pas pu être enregistré.');
    expect(messageEvenementsNonEcrits(3)).toBe('3 événements n’ont pas pu être enregistrés.');
  });

  it('les événements mal remplis dans Flaix, nommés quand on le peut (21/12/2026)', () => {
    const sansNom = { cles: ['108'], nom: null, fin: null };
    const nomme = { cles: ['109'], nom: 'Gap vs Rouen', fin: null };
    expect(messageEvenementsMalRemplis([sansNom])).toBe(
      '1 événement est mal rempli dans Flaix. Vérifie son nom et son heure de début.',
    );
    expect(messageEvenementsMalRemplis([sansNom, nomme])).toBe(
      '2 événements sont mal remplis dans Flaix (« Gap vs Rouen »). Vérifie leur nom et leur heure de début.',
    );
  });

  it('une réponse refusée garde son message, borné', () => {
    expect(messageErreurFlux(new Error('lieu inconnu chez Flaix (404)'))).toBe('lieu inconnu chez Flaix (404)');
    expect(messageErreurFlux(new Error('x'.repeat(500)))).toHaveLength(300);
  });
});
