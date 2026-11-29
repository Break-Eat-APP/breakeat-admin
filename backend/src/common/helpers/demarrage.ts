/**
 * UN DÉMARRAGE RATÉ DOIT ARRÊTER LE PROCESSUS (audit Codex du 29/11/2026).
 *
 * `main.ts` garde un filet `unhandledRejection` qui journalise et reste debout,
 * pour qu'un rejet accessoire (une notification, une trace) ne coupe pas l'API
 * en plein service. Mais ce filet avalait aussi l'échec du démarrage lui-même :
 * la connexion à la base se fait dans `onModuleInit`, donc pendant `listen`,
 * après la zone de Nest qui arrête le processus sur erreur. Base injoignable
 * au redémarrage ⇒ un processus vivant qui n'écoute aucun port. Railway ne le
 * relance pas, puisqu'il n'est pas mort : l'API reste coupée jusqu'à ce que
 * quelqu'un s'en aperçoive.
 *
 * Ici : un démarrage qui échoue journalise et sort en code 1, et Railway
 * relance. Le filet reste pour tout ce qui arrive APRÈS le démarrage.
 */
export async function demarrerOuQuitter(
  demarrer: () => Promise<void>,
  quitter: (code: number) => void = (code) => process.exit(code),
  journal: (message: string, erreur: unknown) => void = (message, erreur) => console.error(message, erreur),
): Promise<void> {
  try {
    await demarrer();
  } catch (erreur) {
    journal('[Break Eat] Démarrage impossible, arrêt du processus :', erreur);
    quitter(1);
  }
}
