/**
 * La frontière de compte d'un écran (relecture Codex de 1.7.118) : rendu
 * React réel, compte A → compte B, réponse de A arrivée APRÈS celle de B.
 */
import React, { useEffect, useState } from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { useGardeCompte } from '../garde-compte';

type Reponse = { compte: string | null; donnees: string };

/** Un écran minimal : il affiche ce qu'une lecture rend pour SON compte. */
function Ecran({
  compte,
  tour = 0,
  lire,
  ecrire,
}: {
  compte: string | null;
  /** Change pour relancer une lecture (retour sur l'écran). */
  tour?: number;
  lire: (c: string | null) => Promise<Reponse>;
  ecrire: (c: string | null, d: string) => void;
}) {
  const [affiche, setAffiche] = useState<string | null>(null);
  const { estToujours } = useGardeCompte(compte, () => setAffiche(null));
  useEffect(() => {
    const depart = compte;
    void lire(depart).then((r) => {
      if (!estToujours(depart)) return;
      setAffiche(r.donnees);
      ecrire(depart, r.donnees);
    });
  }, [compte, tour, lire, ecrire, estToujours]);
  return <>{affiche ?? 'vide'}</>;
}

function differe() {
  let resoudre!: (r: Reponse) => void;
  const promesse = new Promise<Reponse>((r) => (resoudre = r));
  return { promesse, resoudre };
}

describe('la frontière de compte (useGardeCompte)', () => {
  it('A → B : l’écran se vide aussitôt, la réponse tardive de A n’est ni affichée ni écrite', async () => {
    const lectureA = differe();
    const lectureA2 = differe();
    const lectureB = differe();
    const fileA = [lectureA.promesse, lectureA2.promesse];
    const lire = jest.fn((c: string | null) => (c === 'A' ? (fileA.shift() as Promise<Reponse>) : lectureB.promesse));
    const ecrire = jest.fn();
    let rendu!: TestRenderer.ReactTestRenderer;

    // A affiche son calendrier privé.
    await act(async () => {
      rendu = TestRenderer.create(<Ecran compte="A" lire={lire} ecrire={ecrire} />);
    });
    await act(async () => {
      lectureA.resoudre({ compte: 'A', donnees: 'match privé de A' });
    });
    expect(rendu.toJSON()).toBe('match privé de A');

    // A relance une lecture (retour sur l'écran), qui reste en attente…
    await act(async () => {
      rendu.update(<Ecran compte="A" tour={1} lire={lire} ecrire={ecrire} />);
    });
    // … puis B se connecte : l'écran est vidé AVANT toute réponse de B.
    await act(async () => {
      rendu.update(<Ecran compte="B" tour={1} lire={lire} ecrire={ecrire} />);
    });
    expect(rendu.toJSON()).toBe('vide');

    // B répond d'abord, puis la réponse de A arrive en retard.
    await act(async () => {
      lectureB.resoudre({ compte: 'B', donnees: 'calendrier de B' });
    });
    await act(async () => {
      lectureA2.resoudre({ compte: 'A', donnees: 'match privé de A (tardif)' });
    });
    expect(rendu.toJSON()).toBe('calendrier de B');
    expect(ecrire).not.toHaveBeenCalledWith('B', expect.stringContaining('de A'));
    expect(ecrire).toHaveBeenLastCalledWith('B', 'calendrier de B');
  });

  it('A → déconnexion, B en panne : rien de A ne reste à l’écran', async () => {
    const lectureA = differe();
    const lire = jest.fn((c: string | null) =>
      c === 'A' ? lectureA.promesse : new Promise<Reponse>(() => undefined),
    );
    let rendu!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      rendu = TestRenderer.create(<Ecran compte="A" lire={lire} ecrire={jest.fn()} />);
    });
    await act(async () => {
      lectureA.resoudre({ compte: 'A', donnees: 'match privé de A' });
    });
    await act(async () => {
      rendu.update(<Ecran compte={null} lire={lire} ecrire={jest.fn()} />);
    });
    expect(rendu.toJSON()).toBe('vide');
  });

  it('le même compte (nouveau rendu) ne vide rien', async () => {
    const lire = jest.fn(() => Promise.resolve({ compte: 'A', donnees: 'calendrier' }));
    const ecrire = jest.fn();
    let rendu!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      rendu = TestRenderer.create(<Ecran compte="A" lire={lire} ecrire={ecrire} />);
    });
    await act(async () => {
      rendu.update(<Ecran compte="A" lire={lire} ecrire={ecrire} />);
    });
    expect(rendu.toJSON()).toBe('calendrier');
  });
});
