/**
 * LES INITIALES DU CLIENT, POUR SON AVATAR (05/12/2026).
 *
 * Rémi : « évitons d'avoir un profil vide, on dirait que la personne n'est pas
 * connectée ». La silhouette grise en haut de l'accueil laissait croire à un
 * client connecté qu'il ne l'était pas. Un client connecté voit donc ses
 * initiales — choix de Rémi, avant une photo à lui (qui demandera une build).
 *
 * Dans l'ordre : prénom + nom (ce que le serveur tient séparément), puis le
 * nom affiché (premier et dernier mot), puis la première lettre de l'adresse
 * e-mail. Un tiret ou un point n'est pas un mot : « Jean-Pierre De La Tour »
 * donne « JD » par le prénom et le nom, « JT » par le nom affiché.
 *
 * `null` seulement s'il n'y a rien du tout : l'écran garde alors la silhouette.
 */
export function initialesClient(client: {
  firstName?: string | null;
  lastName?: string | null;
  displayName?: string | null;
  email?: string | null;
}): string | null {
  const prenom = premiereLettre(client.firstName);
  const nom = premiereLettre(client.lastName);
  if (prenom || nom) return `${prenom}${nom}`;

  const mots = (client.displayName ?? '')
    .trim()
    .split(/[\s._\-–—/|·]+/)
    .filter((mot) => /^[\p{L}\p{N}]/u.test(mot));
  // Un nom affiché qui est une adresse (compte sans nom) : on prend l'adresse.
  if (mots.length > 0 && !(client.displayName ?? '').includes('@')) {
    const premier = premiereLettre(mots[0]);
    const dernier = mots.length > 1 ? premiereLettre(mots[mots.length - 1]) : '';
    return `${premier}${dernier}`;
  }

  const adresse = (client.email ?? client.displayName ?? '').trim();
  const lettre = /[\p{L}\p{N}]/u.exec(adresse.split('@')[0] ?? '');
  return lettre ? lettre[0].toUpperCase() : null;
}

function premiereLettre(mot: string | null | undefined): string {
  const m = /[\p{L}\p{N}]/u.exec(mot?.trim() ?? '');
  return m ? m[0].toUpperCase() : '';
}
