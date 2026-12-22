/**
 * L'APERÇU D'UN BON ENVOYÉ À UN PROCHE (22/12/2026, Rémi : « oui fait ça »).
 *
 * WhatsApp, iMessage, Telegram… lisent les balises `og:` de la page pour
 * dessiner le cadre au-dessus du lien, sans exécuter son JavaScript : l'app web
 * (un site statique) n'y montrait que « BreakEat ». `vercel.json` envoie ICI les
 * seuls robots d'aperçu (en-tête `user-agent`) ; les personnes reçoivent la page
 * statique comme avant.
 *
 * On rend la page de l'app elle-même (`/index.html`), avec ses balises
 * complétées : si une personne arrivait ici, elle aurait la même page.
 *
 * Ce que l'aperçu dit : le numéro, le lieu, le point de retrait — ce que la page
 * publique montre déjà (ADR-0032). JAMAIS l'état : le cadre est gardé en
 * mémoire par l'application de messagerie et resterait figé (« Envoyée »
 * quand la commande est prête). Le code n'est jamais écrit dans un journal.
 */
const API = (process.env.EXPO_PUBLIC_API_URL || 'https://breakeat-admin-production.up.railway.app/api/v1').replace(/\/+$/, '');
const FORME_CODE = /^[A-Za-z0-9]{12}$/;

function echapper(texte) {
  return String(texte).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** Le titre et la phrase de l'aperçu (pur, testé). `bon` null : lien fermé ou illisible. */
function texteApercu(bon, ferme) {
  if (!bon) {
    return ferme
      ? { titre: 'BreakEat', description: "Ce lien n'est plus valable." }
      : { titre: 'BreakEat', description: 'Suis ta commande en direct.' };
  }
  const ou = [bon.lieu, bon.pointDeRetrait].filter(Boolean).join(' — ');
  return {
    titre: `Commande n° ${bon.numero} à récupérer`,
    description: `${ou ? `${ou} · ` : ''}Suis-la en direct sur BreakEat.`,
  };
}

/** La page de l'app, avec les balises de l'aperçu (pur, testé). */
function avecBalises(html, { titre, description, image, url }) {
  const balises = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="BreakEat">`,
    `<meta property="og:title" content="${echapper(titre)}">`,
    `<meta property="og:description" content="${echapper(description)}">`,
    `<meta property="og:image" content="${echapper(image)}">`,
    // 200 × 200 : WhatsApp la met en vignette (au-delà de 300 px, en grand).
    `<meta property="og:image:width" content="200">`,
    `<meta property="og:image:height" content="200">`,
    `<meta property="og:url" content="${echapper(url)}">`,
    `<meta name="twitter:card" content="summary">`,
    `<meta name="description" content="${echapper(description)}">`,
  ].join('');
  const sansTitre = html.replace(/<title>[\s\S]*?<\/title>/i, '');
  return sansTitre.replace(/<head([^>]*)>/i, `<head$1><title>${echapper(titre)}</title>${balises}`);
}

async function lireBon(code) {
  if (!FORME_CODE.test(code)) return { bon: null, ferme: true };
  try {
    const r = await fetch(`${API}/public/bons/${code}`, { signal: AbortSignal.timeout(3000) });
    if (r.status === 404 || r.status === 410) return { bon: null, ferme: true };
    if (!r.ok) return { bon: null, ferme: false };
    return { bon: await r.json(), ferme: false };
  } catch {
    return { bon: null, ferme: false };
  }
}

module.exports = async function apercuBon(req, res) {
  const code = String((req.query && req.query.code) || '');
  const origine = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  const [{ bon, ferme }, page] = await Promise.all([
    lireBon(code),
    fetch(`${origine}/index.html`)
      .then((r) => (r.ok ? r.text() : null))
      .catch(() => null),
  ]);
  const html = avecBalises(page || '<!DOCTYPE html><html><head></head><body></body></html>', {
    ...texteApercu(bon, ferme),
    image: `${origine}/apercu-lien.png`,
    url: FORME_CODE.test(code) ? `${origine}/bon/${code}` : origine,
  });
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Le code de l'adresse est un droit d'accès (audit du 22/12) : rien en cache partagé.
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(html);
};
module.exports.texteApercu = texteApercu;
module.exports.avecBalises = avecBalises;
