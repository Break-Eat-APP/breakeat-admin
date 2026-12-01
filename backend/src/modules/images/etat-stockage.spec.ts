import { diagnostiquerStockage, etatStockage, variablesManquantes } from './etat-stockage';
import type { DepotFichiers } from './images.service';

const QUAND = new Date('2026-12-01T10:00:00.000Z');

describe('le stockage d’images éprouvé au démarrage (01/12/2026)', () => {
  it('non configuré : dit tel quel, rien n’est écrit', async () => {
    const e = await diagnostiquerStockage(null, '', undefined, QUAND);
    expect(e).toMatchObject({ configure: false, ecriture: null, lecturePublique: null });
    expect(etatStockage()).toBe(e);
  });

  it('écrit un petit fichier, le relit par l’adresse publique : tout est vert', async () => {
    const fichiers = new Map<string, string>();
    const depot: DepotFichiers = { envoyer: async (cle, contenu) => void fichiers.set(cle, contenu.toString()) };
    const lire = async (url: string) => {
      const cle = url.replace('https://pub.test/', '');
      return { ok: fichiers.has(cle), status: fichiers.has(cle) ? 200 : 404, text: async () => fichiers.get(cle) ?? '' };
    };
    const e = await diagnostiquerStockage(depot, 'https://pub.test', lire, QUAND);
    expect(e).toMatchObject({ configure: true, ecriture: true, lecturePublique: true, detail: null });
    expect([...fichiers.keys()]).toEqual(['diagnostic/demarrage-2026-12-01T10-00-00-000Z.txt']);
  });

  it('dit les NOMS des variables qui manquent, et accepte les noms de Cloudflare', () => {
    expect(variablesManquantes({})).toEqual([
      'STORAGE_ACCESS_KEY',
      'STORAGE_SECRET_KEY',
      'STORAGE_BUCKET',
      'STORAGE_PUBLIC_URL',
      'STORAGE_ENDPOINT (nécessaire pour R2)',
    ]);
    expect(
      variablesManquantes({
        STORAGE_ACCESS_KEY_ID: 'a',
        STORAGE_SECRET_ACCESS_KEY: 'b',
        STORAGE_BUCKET: 'breakeat-media',
        STORAGE_PUBLIC_URL: 'https://pub.test',
        STORAGE_ENDPOINT: 'https://x.r2.cloudflarestorage.com',
      }),
    ).toEqual([]);
    expect(variablesManquantes({ STORAGE_BUCKET: '  ' })).toContain('STORAGE_BUCKET');
  });

  it('clé refusée : écriture en échec, et la raison', async () => {
    const depot: DepotFichiers = {
      envoyer: async () => {
        const e = new Error('Access Denied');
        e.name = 'AccessDenied';
        throw e;
      },
    };
    const e = await diagnostiquerStockage(depot, 'https://pub.test', undefined, QUAND);
    expect(e).toMatchObject({ configure: true, ecriture: false });
    expect(e.detail).toMatch(/AccessDenied : Access Denied/);
  });

  it('accès public fermé : écriture OK, lecture publique en échec (403)', async () => {
    const depot: DepotFichiers = { envoyer: async () => undefined };
    const lire = async () => ({ ok: false, status: 403, text: async () => '' });
    const e = await diagnostiquerStockage(depot, 'https://pub.test', lire, QUAND);
    expect(e).toMatchObject({ ecriture: true, lecturePublique: false });
    expect(e.detail).toMatch(/réponse 403/);
  });
});
