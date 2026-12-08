import { redirect } from 'next/navigation';

/**
 * L'ANCIENNE ADRESSE DE VOLT CLUB (1.7.160 → 1.7.162). Depuis le 08/12/2026,
 * VOLT CLUB est une section du module « VOLT CLUB · Rewards » (`/rewards`) :
 * un lien gardé vers `/volt-club` y mène, sur la collection des cartes.
 */
export default function AncienneAdresseVoltClub() {
  redirect('/rewards?section=cartes');
}
