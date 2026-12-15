import { avanceAMontrer, avecEtatEnDirect, statutCommandeFlaix } from '../etat-commande-flaix';

const c = (etat: string | null, prete = false, enCours = true) => ({ etat, prete, enCours });

describe('statutCommandeFlaix — le ticket et le suivi disent la même étape', () => {
  it('traduit le vocabulaire de Flaix rencontré en vrai', () => {
    expect(statutCommandeFlaix(c('queued'))).toBe('PAID');
    expect(statutCommandeFlaix(c('assigned'))).toBe('PREPARING');
    expect(statutCommandeFlaix(c('ready', true))).toBe('READY');
    expect(statutCommandeFlaix(c('delivered', false, false))).toBe('PICKED_UP');
    expect(statutCommandeFlaix(c('cancelled', false, false))).toBe('CANCELLED');
  });

  it('« prête » l’emporte quel que soit le mot', () => {
    expect(statutCommandeFlaix(c('assigned', true))).toBe('READY');
  });

  it('un mot inconnu : « reçue » tant que la commande est en cours, sinon inconnu', () => {
    expect(statutCommandeFlaix(c('nouveau_mot'))).toBe('PAID');
    expect(statutCommandeFlaix(c('nouveau_mot', false, false))).toBeNull();
  });
});

describe('avecEtatEnDirect — l’état tenu par notre serveur passe devant la liste', () => {
  const lue = { etat: 'queued', prete: false, enCours: true, etatDetail: 'En attente' };

  it('pose l’état en direct et efface la phrase périmée', () => {
    expect(avecEtatEnDirect(lue, { etat: 'ready', status: 'READY' })).toEqual({
      etat: 'ready',
      prete: true,
      enCours: true,
      etatDetail: null,
    });
    expect(avecEtatEnDirect(lue, { etat: 'delivered', status: 'PICKED_UP' }).enCours).toBe(false);
  });

  it('sans état en direct, ou le même, la commande reste telle quelle', () => {
    expect(avecEtatEnDirect(lue, undefined)).toBe(lue);
    expect(avecEtatEnDirect(lue, { etat: 'queued', status: 'PAID' })).toBe(lue);
  });
});

describe('« prête en avance » sur le ticket (Rémi, 15/12/2026)', () => {
  const prete = { etat: 'ready', prete: true, enCours: true, etatDetail: null };

  it('montre l’avance d’une commande prête, et l’heure d’où elle est comptée', () => {
    const a = avanceAMontrer({ ...prete, preteLe: '2026-12-19T19:37:00.000Z', avanceMinutes: 8 });
    expect(a?.minutes).toBe(8);
    expect(a?.annoncee.toISOString()).toBe('2026-12-19T19:45:00.000Z');
  });

  it('rien sans avance, sous 3 min, sans heure « prête », ou une fois récupérée', () => {
    expect(avanceAMontrer({ ...prete })).toBeNull();
    expect(avanceAMontrer({ ...prete, preteLe: '2026-12-19T19:37:00.000Z', avanceMinutes: 2 })).toBeNull();
    expect(avanceAMontrer({ ...prete, preteLe: null, avanceMinutes: 8 })).toBeNull();
    expect(avanceAMontrer({ ...prete, enCours: false, preteLe: '2026-12-19T19:37:00.000Z', avanceMinutes: 8 })).toBeNull();
    expect(avanceAMontrer({ ...prete, prete: false, preteLe: '2026-12-19T19:37:00.000Z', avanceMinutes: 8 })).toBeNull();
  });

  it('l’avance arrive par le suivi en direct, même quand l’état n’a pas changé', () => {
    const c = avecEtatEnDirect(prete, {
      etat: 'ready',
      status: 'READY',
      preteLe: '2026-12-19T19:37:00.000Z',
      avanceMinutes: 8,
    });
    expect(c).toMatchObject({ avanceMinutes: 8, preteLe: '2026-12-19T19:37:00.000Z' });
  });
});
