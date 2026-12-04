/**
 * La taille du numéro du talon, calculée ICI (04/12/2026, BUG-2026-081).
 *
 * `adjustsFontSizeToFit` laissait iOS choisir : sous la nouvelle architecture,
 * il rétrécissait « 1003 » à 8 points environ, très en dessous de son plancher
 * (`minimumFontScale` 0,5, soit 20 points) — le numéro à montrer au comptoir
 * ne se lisait plus. Oswald SemiBold en chiffres tabulaires prend un peu moins
 * de 0,55 em par caractère : 4 chiffres gardent la taille pleine, un numéro
 * plus long rétrécit juste assez pour tenir sur une ligne.
 */
export function tailleNumeroTalon(numero: string, largeur: number, max: number): number {
  const parCaractere = 0.55;
  const tenant = Math.floor(largeur / (Math.max(1, numero.length) * parCaractere));
  return Math.max(14, Math.min(max, tenant));
}
