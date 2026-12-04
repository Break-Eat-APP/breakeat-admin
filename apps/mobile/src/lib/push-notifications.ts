import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { estUnVraiTelephone } from './vrai-telephone';
import { creerCanalCommandes } from './canal-commandes';
import {
  apiRegisterPushToken,
  apiRetirerJetonPush,
  apiUnregisterPushToken,
} from '@lib/api/mobile-api';

/**
 * Le jeton dont le retrait a échoué à la déconnexion (réseau coupé), gardé
 * pour être rejoué plus tard (BUG-2026-045, audit Codex du 21/11/2026).
 */
const CLE_RETRAIT_EN_ATTENTE = 'push:retrait-en-attente';

/**
 * Les notifications push du client.
 *
 * Rien n'obtenait ni n'enregistrait de jeton : `expo-notifications` n'était même
 * pas installé, et `apiRegisterPushToken` n'avait aucun appelant. Les campagnes
 * partaient donc vers ZÉRO appareil — visible dans les journaux du serveur :
 * `ScheduledPush … envoyé à 0 appareil(s)`. Le mécanisme d'envoi fonctionnait ;
 * il n'avait simplement aucun destinataire.
 *
 * Le jeton s'obtient APRÈS connexion : il est rattaché à un compte, et le
 * demander à un visiteur anonyme reviendrait à réclamer une permission avant
 * d'avoir rien à annoncer — la façon la plus sûre de se la faire refuser
 * définitivement.
 */

/** Une notification reçue app ouverte doit se voir : sinon rien ne l'annonce. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/** Le jeton en cours, retenu pour pouvoir le retirer à la déconnexion. */
let jetonActuel: string | null = null;

/**
 * Le jeton d'APPAREIL (APNs, FCM) obtenu par notre dernière demande : l'écouteur
 * de renouvellement ignore celui-là (04/12/2026, voir `ecouterRenouvellementJeton`).
 */
let dernierJetonAppareil: string | null = null;

/**
 * Le numéro de la session de compte en cours : il change à chaque déconnexion
 * et à chaque changement de compte (04/12/2026). Un enregistrement commencé
 * pour l'ancien compte et arrivé APRÈS ne compte pas pour le nouveau.
 */
let generation = 0;

/**
 * L'enregistrement en route, partagé (04/12/2026) : l'accueil, le profil et
 * l'écouteur l'appelaient chacun de leur côté, et chaque appel envoyait son
 * `POST /push-tokens`.
 */
let enCours: { generation: number; promesse: Promise<boolean> } | null = null;

/**
 * Le retrait rejoué en cours, s'il y en a un. L'enregistrement l'ATTEND avant
 * d'enregistrer (vérification Codex du 22/11/2026) : sans cela, un retrait
 * parti avant la connexion d'un nouveau compte, mais arrivé APRÈS son
 * enregistrement, retirait au nouveau compte le jeton qu'il venait de prendre.
 */
let retraitEnCours: Promise<void> | null = null;

/**
 * Demande la permission, obtient le jeton Expo et l'enregistre.
 *
 * Ne lève jamais : une notification est un confort. Un refus de permission, un
 * simulateur, un réseau coupé — rien de tout cela ne doit empêcher de commander.
 */
export function enregistrerPush(): Promise<boolean> {
  // Un seul enregistrement à la fois pour un même compte : les appels voisins
  // reçoivent la même réponse.
  if (enCours && enCours.generation === generation) return enCours.promesse;
  // Celui d'un compte précédent passe d'abord : sinon son `POST`, arrivé en
  // retard, reprendrait le jeton au compte qui vient de se connecter.
  const precedent = enCours?.promesse;
  const gen = generation;
  const promesse: Promise<boolean> = (async () => {
    if (precedent) await precedent.catch(() => false);
    return inscrire(gen);
  })().finally(() => {
    if (enCours?.promesse === promesse) enCours = null;
  });
  enCours = { generation: gen, promesse };
  return promesse;
}

async function inscrire(gen: number): Promise<boolean> {
  // `true` seulement si CE téléphone est inscrit côté serveur : c'est ce que
  // le profil affiche désormais (audit Codex du 26/11/2026), et non la seule
  // permission du système.
  try {
    // Le web n'a pas de jeton Expo, et le simulateur non plus : demander une
    // permission qui ne mènera nulle part n'apporte qu'une boîte de dialogue.
    if (!estUnVraiTelephone()) return false;

    const { status: existant } = await Notifications.getPermissionsAsync();
    let status = existant;
    if (status !== 'granted') {
      ({ status } = await Notifications.requestPermissionsAsync());
    }
    if (status !== 'granted') return false;

    // `projectId` est OBLIGATOIRE depuis le SDK 49 : sans lui, Expo ne sait pas
    // à quel projet rattacher le jeton et la demande échoue à l'exécution — pas
    // à la compilation, donc uniquement sur un vrai téléphone.
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId;
    if (!projectId) {
      console.warn('Push : projectId EAS introuvable — jeton non demandé.');
      return false;
    }

    // Le jeton d'appareil est demandé ICI, et retenu : sur iOS, cette demande
    // réveille aussi l'écouteur de renouvellement, qui doit le reconnaître.
    const appareil = await Notifications.getDevicePushTokenAsync();
    dernierJetonAppareil = texteDuJeton(appareil.data);
    const { data } = await Notifications.getExpoPushTokenAsync({
      projectId,
      devicePushToken: appareil,
    });
    if (!data) return false;
    // Déjà inscrit pour CE compte : rien à refaire. (`jetonActuel` est remis à
    // zéro à chaque déconnexion et changement de compte.)
    if (data === jetonActuel) return true;

    // Un retrait rejoué encore en route passe AVANT : sinon il arriverait
    // après l'enregistrement et reprendrait le jeton au compte connecté.
    if (retraitEnCours) await retraitEnCours;

    // Android : la catégorie « Commandes » (son, bannière) est créée, puis
    // déclarée au serveur, qui ne la vise que si elle existe (26/11/2026).
    if (await creerCanalCommandes()) await apiRegisterPushToken(data, Platform.OS, true);
    else await apiRegisterPushToken(data, Platform.OS);
    // Le compte a changé (ou s'est déconnecté) pendant le trajet : ce jeton
    // vient d'être rattaché à l'ANCIEN compte. On ne le retient pas — le
    // compte suivant l'enregistrera pour lui, après nous — et on le retire,
    // pour que l'appareil ne reçoive pas les annonces de l'ancien compte.
    if (gen !== generation) {
      try {
        await AsyncStorage.setItem(CLE_RETRAIT_EN_ATTENTE, data);
      } catch {
        // Mémoire indisponible : le prochain compte reprendra le jeton.
      }
      await rejouerRetraitEnAttente();
      return false;
    }
    jetonActuel = data;
    // Le jeton appartient désormais au compte connecté : un retrait resté en
    // attente pour l'ancien compte ne doit SURTOUT pas le lui reprendre.
    if ((await lireRetraitEnAttente()) === data) await effacerRetraitEnAttente();
    return true;
  } catch (e: unknown) {
    console.warn('Enregistrement du jeton push échoué:', e);
    return false;
  }
}

/**
 * Suit le renouvellement du jeton par le système (BUG-2026-048, audit Codex du
 * 21/11/2026). Sans cela, un jeton renouvelé pendant que l'app reste ouverte
 * n'atteignait le serveur qu'à la connexion suivante : l'ancien recevait les
 * envois jusqu'à son rejet.
 *
 * LA BOUCLE DU 04/12/2026 (BUG-2026-080) : sur iOS, CHAQUE demande de jeton
 * (`registerForRemoteNotifications`) réveille cet écouteur, même quand le
 * jeton n'a pas changé. L'écouteur relançait l'enregistrement, qui redemandait
 * le jeton, qui réveillait l'écouteur… Session expirée, chaque tour envoyait
 * son `POST /push-tokens` : la rafale de 401 vue dans les journaux. Il ne
 * réagit donc plus qu'à un jeton d'appareil NOUVEAU, et jamais pendant notre
 * propre demande.
 */
export function ecouterRenouvellementJeton(): () => void {
  if (Platform.OS === 'web') return () => undefined;
  const abonnement = Notifications.addPushTokenListener((jeton) => {
    if (enCours) return;
    if (texteDuJeton(jeton?.data) === dernierJetonAppareil) return;
    void enregistrerPush();
  });
  return () => abonnement.remove();
}

/**
 * Le compte connecté change sans déconnexion (une connexion par-dessus une
 * session expirée, 04/12/2026) : le jeton n'est plus « déjà inscrit ». Rien à
 * retirer : l'enregistrement du nouveau compte le reprend au serveur.
 */
export function changerDeComptePush(): void {
  generation += 1;
  jetonActuel = null;
}

function texteDuJeton(data: unknown): string | null {
  if (data == null) return null;
  return typeof data === 'string' ? data : JSON.stringify(data);
}

async function lireRetraitEnAttente(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(CLE_RETRAIT_EN_ATTENTE);
  } catch {
    return null;
  }
}

async function effacerRetraitEnAttente(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CLE_RETRAIT_EN_ATTENTE);
  } catch {
    // Au pire, le retrait sera tenté une fois de trop : le serveur l'accepte.
  }
}

/**
 * Rejoue un retrait de jeton resté en attente. Appelé quand aucun compte
 * n'est connecté : le téléphone ne doit plus recevoir les notifications de
 * l'ancien compte. Ne lève jamais.
 */
export async function rejouerRetraitEnAttente(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (retraitEnCours) return retraitEnCours;
  retraitEnCours = (async () => {
    const jeton = await lireRetraitEnAttente();
    if (!jeton) return;
    try {
      await apiRetirerJetonPush(jeton);
      await effacerRetraitEnAttente();
    } catch (e: unknown) {
      console.warn('Retrait du jeton push encore impossible, nouvel essai plus tard:', e);
    }
  })();
  try {
    await retraitEnCours;
  } finally {
    retraitEnCours = null;
  }
}

/**
 * Écoute les push reçus application ouverte.
 *
 * Sans cela, la pastille de la cloche n'apparaîtrait qu'au prochain retour sur
 * l'accueil : le client verrait passer la bannière, puis une cloche muette.
 *
 * Rend de quoi cesser d'écouter. Deux abonnements survivants compteraient deux
 * fois la même annonce.
 */
export function ecouterPush(onRecu: () => void): () => void {
  if (Platform.OS === 'web') return () => undefined;
  const abonnement = Notifications.addNotificationReceivedListener(() => onRecu());
  return () => abonnement.remove();
}

/**
 * Les réponses (« touchers ») déjà traitées pendant cette session.
 *
 * AUDIT CODEX DU 11/11 : au démarrage à froid, la MÊME réponse arrivait deux
 * fois — par la lecture initiale et par l'écouteur — et, faute d'être effacée,
 * elle était RELUE à chaque lancement suivant : l'app ramenait le client sur
 * « Mes commandes » sans qu'il ait rien touché. Au niveau du module, et non de
 * l'abonnement : l'écoute est refaite à chaque connexion, la mémoire demeure.
 */
const reponsesTraitees = new Set<string>();

/** Ce qui distingue un toucher d'un autre : la notification ET le geste. */
function cleDeReponse(r: Notifications.NotificationResponse): string {
  return `${r.notification.request.identifier}:${r.actionIdentifier}`;
}

/**
 * Traite un toucher UNE seule fois, puis l'efface : il ne sera plus rendu par
 * `getLastNotificationResponse` au prochain lancement. Exportée pour les tests.
 */
export function traiterReponse(
  r: Notifications.NotificationResponse | null | undefined,
  onOuvrir: (data: Record<string, unknown>) => void,
): void {
  if (!r) return;
  const cle = cleDeReponse(r);
  if (reponsesTraitees.has(cle)) return;
  reponsesTraitees.add(cle);
  try {
    Notifications.clearLastNotificationResponse();
  } catch {
    // Effacer n'est qu'une précaution : la mémoire de session suffit déjà
    // à ne pas rejouer ce toucher tant que l'app vit.
  }
  onOuvrir((r.notification.request.content.data ?? {}) as Record<string, unknown>);
}

/**
 * Écoute les notifications TOUCHÉES par le client, y compris celle qui a
 * rouvert l'app alors qu'elle était fermée.
 *
 * Sans cela, toucher « Produit manquant » ou « Ta commande est prête » ouvrait
 * l'app sur l'accueil : le client devait deviner où lire la suite.
 */
export function ecouterOuvertures(onOuvrir: (data: Record<string, unknown>) => void): () => void {
  if (Platform.OS === 'web') return () => undefined;

  // L'app était fermée : la notification qui l'a lancée n'arrive pas par
  // l'écouteur, elle attend d'être lue. Si l'écouteur la reçoit AUSSI, la
  // mémoire des réponses traitées évite le double traitement.
  try {
    traiterReponse(Notifications.getLastNotificationResponse(), onOuvrir);
  } catch {
    // Lecture impossible : l'écouteur ci-dessous prend le relais.
  }

  const abonnement = Notifications.addNotificationResponseReceivedListener((r) =>
    traiterReponse(r, onOuvrir),
  );
  return () => abonnement.remove();
}

/** Pour les tests : oublie les réponses traitées. */
export function oublierReponsesTraitees(): void {
  reponsesTraitees.clear();
}

/**
 * Retire le jeton à la déconnexion.
 *
 * Sans cela, l'appareil continuerait de recevoir les campagnes du club auquel
 * l'ancien compte appartenait — y compris entre les mains de quelqu'un d'autre.
 */
export async function oublierPush(): Promise<void> {
  // Un enregistrement encore en route ne comptera plus (`generation`).
  generation += 1;
  // Oublié AVANT le retrait, et non après (04/12/2026) : session morte, le
  // retrait reçoit un 401, le renouvellement échoue et `clearAuth` revient
  // ici — avec le jeton encore retenu, il relançait le même retrait, sans fin.
  const jeton = jetonActuel;
  jetonActuel = null;
  if (!jeton) return;
  try {
    await apiUnregisterPushToken(jeton);
  } catch (e: unknown) {
    // Réseau coupé : le jeton resterait rattaché à l'ancien compte. On le
    // garde pour rejouer le retrait (`rejouerRetraitEnAttente`).
    console.warn('Retrait du jeton push échoué, il sera rejoué:', e);
    try {
      await AsyncStorage.setItem(CLE_RETRAIT_EN_ATTENTE, jeton);
    } catch {
      // Mémoire indisponible : le prochain compte connecté reprendra le jeton.
    }
  }
}
