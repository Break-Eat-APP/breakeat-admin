import { completerLienFlaix } from './completer-lien-flaix';

const SUFFIXE = 'topbar=0&firstname=[#firstname]&lastname=[#lastname]&mail=[#mail]&phone=[#Votre portable]';

describe('completerLienFlaix — le lien de commande d’un événement (28/11/2026)', () => {
  it('un lien nu reçoit tout le suffixe demandé par Rémi', () => {
    expect(completerLienFlaix('https://flaix.bo.synertic.net/o/dome-disney')).toBe(
      `https://flaix.bo.synertic.net/o/dome-disney?${SUFFIXE}`,
    );
  });

  it('un lien qui porte déjà les étiquettes reçoit seulement topbar=0', () => {
    const avant =
      'https://flaix.bo.synertic.net/o/x?firstname=[#firstname]&lastname=[#lastname]&mail=[#mail]&phone=[#Votre portable]';
    expect(completerLienFlaix(avant)).toBe(`${avant}&topbar=0`);
  });

  it('un lien complet ne change pas', () => {
    const complet = `https://flaix.bo.synertic.net/o/x?${SUFFIXE}`;
    expect(completerLienFlaix(complet)).toBe(complet);
  });

  it('ne remplace jamais le choix du club', () => {
    const lien = completerLienFlaix('https://flaix.bo.synertic.net/o/x?topbar=1&phone=[#phone]');
    expect(lien).toContain('topbar=1');
    expect(lien).not.toContain('topbar=0');
    expect(lien).toContain('phone=[#phone]');
    expect(lien).not.toContain('[#Votre portable]');
    expect(lien).toContain('mail=[#mail]');
  });

  it('garde les autres paramètres du club', () => {
    expect(completerLienFlaix('https://flaix.bo.synertic.net/o/x?ref=club&')).toBe(
      `https://flaix.bo.synertic.net/o/x?ref=club&${SUFFIXE}`,
    );
  });
});
