import { initialesClient } from '../initiales-client';

describe('initiales du client pour son avatar (05/12/2026)', () => {
  it('prénom et nom : une lettre de chaque', () => {
    expect(initialesClient({ firstName: 'Rémi', lastName: 'Notta', displayName: 'Rémi Notta' })).toBe('RN');
  });

  it('un prénom composé et un nom à particule : la première lettre de chacun', () => {
    expect(initialesClient({ firstName: 'Jean-Pierre', lastName: 'De La Tour' })).toBe('JD');
  });

  it('les accents restent, en majuscule', () => {
    expect(initialesClient({ firstName: 'émilie', lastName: 'özil' })).toBe('ÉÖ');
  });

  it('un prénom seul suffit', () => {
    expect(initialesClient({ firstName: 'Lou', lastName: null, displayName: 'Lou' })).toBe('L');
  });

  it('sans prénom ni nom : le premier et le dernier mot du nom affiché', () => {
    expect(initialesClient({ displayName: 'Jean-Pierre De La Tour' })).toBe('JT');
    expect(initialesClient({ displayName: '  marie  ' })).toBe('M');
  });

  it('un nom affiché qui est une adresse, ou rien : la première lettre de l’e-mail', () => {
    expect(initialesClient({ displayName: 'abc.def@privaterelay.appleid.com', email: 'abc.def@privaterelay.appleid.com' })).toBe('A');
    expect(initialesClient({ displayName: '', email: '_zoe@exemple.fr' })).toBe('Z');
  });

  it('rien du tout : null (l’écran garde la silhouette)', () => {
    expect(initialesClient({})).toBeNull();
    expect(initialesClient({ displayName: ' - ', email: '' })).toBeNull();
  });
});
