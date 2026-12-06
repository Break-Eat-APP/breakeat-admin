import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * LA FÊTE DES ÉCLAIRS (07/12/2026, Rémi : « une animation à chaque fois que le
 * client fait un achat et gagne des Éclairs »).
 *
 * Les Éclairs sont crédités par le serveur à la minute où l'opérateur Flaix
 * marque la commande « remise » : l'app ne le sait pas sur le moment. Elle
 * compare donc le solde de chaque lieu à celui qu'elle a déjà montré au
 * client ; une hausse = un gain à fêter, une seule fois.
 *
 * - Première lecture sur ce téléphone (rien de mémorisé) : on mémorise, on ne
 *   fête rien — sinon le client fêterait tout son historique.
 * - Un lieu jamais vu, déjà mémorisé ailleurs : ses premiers Éclairs se fêtent.
 * - Une baisse (récompense remise, remise défaite) : on mémorise, sans fête.
 */

export interface SoldeLieu {
  venueId: string;
  nom: string;
  eclairs: number;
}

export interface GainAFeter {
  venueId: string;
  nom: string;
  eclairs: number;
}

export type SoldesVus = Record<string, number>;

export function gainsAFeter(
  vus: SoldesVus | null,
  actuels: readonly SoldeLieu[],
): { gains: GainAFeter[]; memo: SoldesVus } {
  const memo: SoldesVus = { ...(vus ?? {}) };
  const gains: GainAFeter[] = [];
  for (const l of actuels) {
    if (vus) {
      const avant = vus[l.venueId] ?? 0;
      if (l.eclairs > avant) gains.push({ venueId: l.venueId, nom: l.nom, eclairs: l.eclairs - avant });
    }
    memo[l.venueId] = l.eclairs;
  }
  gains.sort((a, b) => b.eclairs - a.eclairs);
  return { gains, memo };
}

/** Ce qui s'affiche : le plus gros gain, et combien d'autres lieux en ont eu. */
export function resumeDesGains(gains: readonly GainAFeter[]): { eclairs: number; lieu: string | null } | null {
  if (gains.length === 0) return null;
  const total = gains.reduce((s, g) => s + g.eclairs, 0);
  return { eclairs: total, lieu: gains.length === 1 ? gains[0].nom : null };
}

const cle = (compte: string) => `volt_soldes_vus:${compte}`;

export async function lireSoldesVus(compte: string): Promise<SoldesVus | null> {
  try {
    const brut = await AsyncStorage.getItem(cle(compte));
    return brut ? (JSON.parse(brut) as SoldesVus) : null;
  } catch {
    return null;
  }
}

export async function ecrireSoldesVus(compte: string, memo: SoldesVus): Promise<void> {
  try {
    await AsyncStorage.setItem(cle(compte), JSON.stringify(memo));
  } catch {
    // Sans stockage, la fête pourra se rejouer : rien de grave.
  }
}
