import { Platform, Share } from 'react-native';
import { showAlert } from './alert';
import { messageServeur } from './message-serveur';

/**
 * « ENVOYER À UN PROCHE » (22/12/2026, 1.7.180).
 *
 * Au stade, on commande souvent pour quelqu'un d'autre : on faisait une capture
 * du ticket et on l'envoyait par WhatsApp. Le bouton du ticket ouvre le
 * partage du téléphone avec un message prêt : le numéro à montrer, le point de
 * retrait, le contenu, et un lien vers une page qui suit la commande en direct.
 * Ni nom, ni e-mail, ni prix : le message peut circuler.
 */
export interface ContenuBon {
  numero: string;
  lieu: string | null;
  pointDeRetrait: string | null;
  articles: { nom: string; quantite: number }[];
}

/** Au-delà, « + 3 autres » : un message se lit d'un coup d'œil. */
const ARTICLES_MAX = 5;

export function texteDuBon(c: ContenuBon, lien: string): string {
  const ou = [c.lieu, c.pointDeRetrait].filter((x): x is string => !!x && x.trim() !== '').join(' — ');
  const articles = c.articles.filter((a) => a.quantite > 0);
  const visibles = articles.slice(0, ARTICLES_MAX).map((a) => `${a.quantite} ${a.nom}`);
  const reste = articles.length - visibles.length;
  const contenu = visibles.join(' · ') + (reste > 0 ? ` · + ${reste} autre${reste > 1 ? 's' : ''}` : '');
  return [
    `✅ Commande n° ${c.numero} à récupérer`,
    ou ? `📍 ${ou}` : null,
    contenu ? `🛍️ ${contenu}` : null,
    '👉 Montre ce numéro au comptoir.',
    '',
    `Suis-la en direct : ${lien}`,
  ]
    .filter((l): l is string => l !== null)
    .join('\n');
}

/**
 * Demande le lien au serveur, puis ouvre le partage du téléphone. Sur le web
 * sans partage natif (ordinateur), le message est copié.
 */
export async function envoyerLeBon(contenu: ContenuBon, obtenirLien: () => Promise<{ lien: string }>): Promise<void> {
  let lien: string;
  try {
    lien = (await obtenirLien()).lien;
  } catch (e) {
    showAlert('Envoi impossible', messageServeur(e, 'Réessaie dans un instant.'));
    return;
  }
  const message = texteDuBon(contenu, lien);
  try {
    await Share.share({ message, title: `Commande n° ${contenu.numero}` });
    return;
  } catch (e) {
    // Le client a refermé le partage du navigateur : rien à dire.
    if ((e as { name?: string } | null)?.name === 'AbortError') return;
    if (Platform.OS !== 'web') {
      showAlert('Envoi impossible', 'Le partage ne s’est pas ouvert. Réessaie dans un instant.');
      return;
    }
  }
  // Le web sans partage : on copie le message.
  const presse = (globalThis as { navigator?: { clipboard?: { writeText?: (t: string) => Promise<void> } } }).navigator
    ?.clipboard;
  try {
    if (!presse?.writeText) throw new Error('pas de presse-papiers');
    await presse.writeText(message);
    showAlert('Message copié', 'Colle-le dans WhatsApp, Messages ou un e-mail.');
  } catch {
    showAlert('Le lien du bon', lien);
  }
}
