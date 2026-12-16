import qrcode from 'qrcode-generator';

/**
 * UN QR CODE DANS LA CONSOLE (16/12/2026) : le QR « comptoir » que le club
 * montre au téléphone de sa buvette. Même bibliothèque et même tracé que
 * l'app (`apps/mobile/src/lib/qr.ts`), en JavaScript pur.
 */
export function matriceQr(texte: string): boolean[][] {
  const qr = qrcode(0, 'M');
  qr.addData(texte, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, l) => Array.from({ length: n }, (__, c) => qr.isDark(l, c)));
}

/** Un seul tracé SVG : les modules noirs voisins d'une ligne fusionnés, `marge` modules autour. */
export function cheminQr(matrice: boolean[][], marge = 2): string {
  const morceaux: string[] = [];
  matrice.forEach((ligne, y) => {
    let x = 0;
    while (x < ligne.length) {
      if (!ligne[x]) {
        x += 1;
        continue;
      }
      let fin = x;
      while (fin < ligne.length && ligne[fin]) fin += 1;
      morceaux.push(`M${x + marge} ${y + marge}h${fin - x}v1h-${fin - x}z`);
      x = fin;
    }
  });
  return morceaux.join('');
}
