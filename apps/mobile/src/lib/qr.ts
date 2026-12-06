import qrcode from 'qrcode-generator';

/**
 * LE QR CODE D'UNE RÉCOMPENSE (Rewards étape 2, 06/12/2026).
 *
 * Encodé en JavaScript pur (`qrcode-generator`, sans module natif) et dessiné
 * avec `react-native-svg`, déjà dans l'app : aucune nouvelle build n'est
 * nécessaire, une mise à jour à distance suffit. Correction « M » (15 %) : un
 * écran un peu rayé ou un reflet se lit encore.
 */
export function matriceQr(texte: string): boolean[][] {
  const qr = qrcode(0, 'M');
  qr.addData(texte, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, l) => Array.from({ length: n }, (__, c) => qr.isDark(l, c)));
}

/**
 * Un seul tracé SVG pour tout le QR code : une suite de rectangles d'une
 * ligne de haut, les modules noirs voisins fusionnés. Coordonnées en
 * modules, `marge` modules de blanc autour (la norme en demande 4 ; 2 suffit
 * sur un fond blanc).
 */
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
