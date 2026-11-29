/**
 * « Mot de passe oublié » (29/11/2026) — les contrôles avant d'envoyer.
 *
 * Les mêmes règles que le serveur (`ConfirmerReinitialisationDto`) : un code
 * de six chiffres, un mot de passe de 8 à 72 caractères. On les vérifie ici
 * pour dire tout de suite ce qui ne va pas, sans consommer un des cinq essais
 * du code. La confirmation, elle, n'existe que côté console.
 */
export function erreurNouveauMotDePasse(code: string, motDePasse: string, confirmation: string): string | null {
  if (!/^\d{6}$/.test(code.trim())) return 'Le code reçu par e-mail comporte six chiffres.';
  if (motDePasse.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères.';
  if (motDePasse.length > 72) return 'Le mot de passe ne peut pas dépasser 72 caractères.';
  if (motDePasse !== confirmation) return 'Les deux mots de passe ne sont pas identiques.';
  return null;
}
