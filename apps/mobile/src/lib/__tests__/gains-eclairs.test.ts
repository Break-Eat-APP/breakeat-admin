jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));
import { gainsAFeter, resumeDesGains } from '../gains-eclairs';

const l = (venueId: string, eclairs: number) => ({ venueId, nom: `Lieu ${venueId}`, eclairs });

describe('gainsAFeter', () => {
  it('ne fête rien à la première lecture, mais mémorise', () => {
    const r = gainsAFeter(null, [l('a', 420)]);
    expect(r.gains).toEqual([]);
    expect(r.memo).toEqual({ a: 420 });
  });

  it('fête une hausse, une seule fois', () => {
    const r = gainsAFeter({ a: 420 }, [l('a', 452)]);
    expect(r.gains).toEqual([{ venueId: 'a', nom: 'Lieu a', eclairs: 32 }]);
    expect(gainsAFeter(r.memo, [l('a', 452)]).gains).toEqual([]);
  });

  it('fête les premiers Éclairs d’un nouveau lieu', () => {
    expect(gainsAFeter({ a: 10 }, [l('a', 10), l('b', 25)]).gains).toEqual([{ venueId: 'b', nom: 'Lieu b', eclairs: 25 }]);
  });

  it('ne fête pas une baisse et la mémorise', () => {
    const r = gainsAFeter({ a: 500 }, [l('a', 300)]);
    expect(r.gains).toEqual([]);
    expect(r.memo).toEqual({ a: 300 });
  });

  it('garde en mémoire un lieu qui n’est plus listé', () => {
    expect(gainsAFeter({ a: 5, z: 9 }, [l('a', 5)]).memo).toEqual({ a: 5, z: 9 });
  });
});

describe('resumeDesGains', () => {
  it('rien à fêter', () => expect(resumeDesGains([])).toBeNull());
  it('un lieu : son nom', () => expect(resumeDesGains([{ venueId: 'a', nom: 'Arena', eclairs: 12 }])).toEqual({ eclairs: 12, lieu: 'Arena' }));
  it('plusieurs lieux : le total, sans nom', () =>
    expect(resumeDesGains([{ venueId: 'a', nom: 'A', eclairs: 12 }, { venueId: 'b', nom: 'B', eclairs: 3 }])).toEqual({ eclairs: 15, lieu: null }));
});
