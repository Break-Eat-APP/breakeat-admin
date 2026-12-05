import { champsRemplisDuLien, empreinteEmail, mailDansLeLien } from './empreinte-email';

describe('empreinteEmail', () => {
  it('rend huit caractères et le domaine, jamais l’adresse', () => {
    const e = empreinteEmail('Client.Test@privaterelay.appleid.com');
    expect(e).toMatch(/^[0-9a-f]{8}@privaterelay\.appleid\.com$/);
    expect(e).not.toContain('client.test');
  });

  it('la même adresse, à la casse et aux espaces près, donne la même empreinte', () => {
    expect(empreinteEmail(' a@gmail.com ')).toBe(empreinteEmail('A@Gmail.com'));
    expect(empreinteEmail('a@gmail.com')).not.toBe(empreinteEmail('b@gmail.com'));
  });

  it('aucune adresse → « aucune »', () => {
    expect(empreinteEmail(null)).toBe('aucune');
    expect(empreinteEmail('  ')).toBe('aucune');
  });
});

describe('mailDansLeLien', () => {
  it('vrai quand l’adresse est remplie', () => {
    expect(mailDansLeLien('https://x.fr/c?topbar=0&mail=a%40b.fr&phone=')).toBe(true);
  });

  it('vrai aussi sous « email » ou « courriel » (relecture Codex du 05/12)', () => {
    expect(mailDansLeLien('https://x.fr/c?email=a%40b.fr')).toBe(true);
    expect(mailDansLeLien('https://x.fr/c?courriel=a@b.fr&mail=')).toBe(true);
  });

  it('faux sans paramètre, vide ou encore en étiquette', () => {
    expect(mailDansLeLien('https://x.fr/c?topbar=0')).toBe(false);
    expect(mailDansLeLien('https://x.fr/c?mail=&phone=1')).toBe(false);
    expect(mailDansLeLien('https://x.fr/c?mail=[#mail]')).toBe(false);
  });
});

describe('champsRemplisDuLien', () => {
  it('nomme les champs remplis, jamais leurs valeurs', () => {
    const r = champsRemplisDuLien(
      'https://x.fr/o/plk?topbar=0&firstname=Remi&lastname=&mail=a%40b.fr&phone=0600000000',
    );
    expect(r).toBe('prénom, e-mail, téléphone');
    expect(r).not.toContain('Remi');
  });

  it('une étiquette restée telle quelle ne compte pas', () => {
    expect(champsRemplisDuLien('https://x.fr/o/plk?firstname=[#firstname]')).toBe('aucun');
  });
});
