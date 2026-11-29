/**
 * L'IMPORT D'UNE LISTE DE BLASONS (29/11/2026) — fonction PURE, testée.
 *
 * Une ligne par club, quatre champs séparés par « ; » :
 *
 *   Ligue ; Nom ; variantes séparées par des virgules ; adresse du logo
 *   Ligue 1 ; Le Mans FC ; Le Mans, Lemans FC ; https://…/le-mans.png
 *
 * Les lignes vides et celles qui commencent par « # » sont ignorées. Une ligne
 * mal formée est rendue avec son numéro et la raison, sans bloquer les autres.
 */
export interface ClubAImporter {
  ligue: string;
  nom: string;
  alias: string[];
  logoUrl: string;
}

export function lireListeBlasons(texte: string): { clubs: ClubAImporter[]; erreurs: string[] } {
  const clubs: ClubAImporter[] = [];
  const erreurs: string[] = [];
  texte.split(/\r?\n/).forEach((brute, i) => {
    const ligne = brute.trim();
    if (!ligne || ligne.startsWith('#')) return;
    const champs = ligne.split(';').map((c) => c.trim());
    if (champs.length !== 4) {
      erreurs.push(`Ligne ${i + 1} : il faut 4 champs séparés par « ; » (ligue ; nom ; variantes ; logo).`);
      return;
    }
    const [ligue, nom, variantes, logoUrl] = champs;
    if (!nom) {
      erreurs.push(`Ligne ${i + 1} : le nom du club manque.`);
      return;
    }
    if (!/^https:\/\//.test(logoUrl)) {
      erreurs.push(`Ligne ${i + 1} (${nom}) : l’adresse du logo doit commencer par https://.`);
      return;
    }
    clubs.push({
      ligue,
      nom,
      alias: variantes
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      logoUrl,
    });
  });
  return { clubs, erreurs };
}
