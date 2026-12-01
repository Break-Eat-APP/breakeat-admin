import { imageLegere, miniatureWikimedia, reglerEpreuvePourTests } from './image-legere';

const NICE = 'https://upload.wikimedia.org/wikipedia/fr/5/5c/Logo_2025_Nice_hockey_%C3%A9lite.png';
const NICE_250 =
  'https://upload.wikimedia.org/wikipedia/fr/thumb/5/5c/Logo_2025_Nice_hockey_%C3%A9lite.png/250px-Logo_2025_Nice_hockey_%C3%A9lite.png';

const attendre = () => new Promise((r) => setImmediate(r));

afterEach(() => reglerEpreuvePourTests(null));

describe('miniatureWikimedia', () => {
  it('rend la miniature 250 px d’un original', () => {
    expect(miniatureWikimedia(NICE)).toBe(NICE_250);
  });

  it('un SVG devient un PNG', () => {
    expect(miniatureWikimedia('https://upload.wikimedia.org/wikipedia/commons/a/a9/ESTAC.svg')).toBe(
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/ESTAC.svg/250px-ESTAC.svg.png',
    );
  });

  it.each([
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/ESTAC.svg/330px-ESTAC.svg.png',
    'https://francehockey.fr/wp-content/uploads/2023/09/bordeaux.png',
    'http://upload.wikimedia.org/wikipedia/fr/5/5c/Logo.png',
    'https://upload.wikimedia.org/wikipedia/fr/5/5c/Logo.png?x=1',
    'https://upload.wikimedia.org/wikipedia/fr/5/6c/Logo.png',
    'https://upload.wikimedia.org/wikipedia/fr/5/5c/Logo.tiff',
    'pas une adresse',
  ])('laisse %s tel quel', (url) => {
    expect(miniatureWikimedia(url)).toBeNull();
  });
});

describe('imageLegere', () => {
  it('sert l’original, puis la miniature une fois vérifiée', async () => {
    const eprouver = jest.fn(() => Promise.resolve(true));
    reglerEpreuvePourTests(eprouver);
    expect(imageLegere(NICE)).toBe(NICE);
    expect(imageLegere(NICE)).toBe(NICE); // vérification en cours : pas de seconde
    await attendre();
    expect(eprouver).toHaveBeenCalledTimes(1);
    expect(eprouver).toHaveBeenCalledWith(NICE_250);
    expect(imageLegere(NICE)).toBe(NICE_250);
  });

  it('garde l’original si la miniature est refusée, et réessaie plus tard', async () => {
    const eprouver = jest.fn(() => Promise.resolve(false));
    reglerEpreuvePourTests(eprouver);
    imageLegere(NICE);
    await attendre();
    expect(imageLegere(NICE)).toBe(NICE);
    expect(eprouver).toHaveBeenCalledTimes(1);
    imageLegere(NICE, Date.now() + 7 * 3600_000);
    expect(eprouver).toHaveBeenCalledTimes(2);
  });

  it('une erreur de vérification n’emporte pas le blason', async () => {
    reglerEpreuvePourTests(() => Promise.reject(new Error('réseau')));
    imageLegere(NICE);
    await attendre();
    expect(imageLegere(NICE)).toBe(NICE);
  });

  it('laisse les autres liens et les vides sans rien vérifier', () => {
    const eprouver = jest.fn(() => Promise.resolve(true));
    reglerEpreuvePourTests(eprouver);
    expect(imageLegere(null)).toBeNull();
    expect(imageLegere(undefined)).toBeNull();
    expect(imageLegere('https://breakeat-media.com/blasons/a.webp')).toBe('https://breakeat-media.com/blasons/a.webp');
    expect(eprouver).not.toHaveBeenCalled();
  });
});
