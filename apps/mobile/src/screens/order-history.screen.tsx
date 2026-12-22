import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  DeviceEventEmitter,
  FlatList,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import {
  formatOrderNumber,
  numeroDeCommandeNu,
  apiLienRecu,
  apiGetMyOrders,
  apiGetMesCommandesFlaix,
  apiGetMesSuivisFlaix,
  apiNoterCommandeFlaix,
  formatPrice,
  formatTime,
  type CommandeFlaix,
  type Order,
  apiLienBonCommande,
  apiLienBonFlaix,
} from '@lib/api/mobile-api';
import { envoyerLeBon } from '@lib/envoyer-bon';
import { NoterCommande } from '@components/noter-commande';
import { useAuthStore } from '@store/auth.store';
import { showAlert } from '@lib/alert';
import { THEME, shadowCard, HEAD, BLOC } from '@lib/theme';
import { tailleNumeroTalon } from '@lib/taille-numero-talon';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { endTrackingForFinishedOrders } from '@lib/live-activity-tracking';
import { EVT_COMMANDES_A_RECHARGER } from '@lib/hooks/use-deep-links';
import { useCartStore } from '@store/cart.store';
import { useSuiviStore } from '@store/suivi.store';
import { JAUNE_FOND, JAUNE_TEXTE } from '@lib/suivi-commande';
import { avanceAMontrer, avecEtatEnDirect, statutCommandeFlaix } from '@lib/etat-commande-flaix';
import {
  ONGLET_PAR_DEFAUT,
  commandesDeLOnglet,
  compteDeLOnglet,
  rangerLesCommandes,
  type Onglet,
} from '@lib/onglets-commandes';
import { MissingItemsBanner } from '@components/missing-items-banner';
import { RemboursementBanner } from '@components/remboursement-banner';
import { SuiviEtapes } from '@components/suivi-etapes';
import { TrioSnack } from '@components/trio-snack';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** Rafraîchissement du suivi live tant qu'au moins une commande est en cours. */
const LIVE_POLL_MS = 10_000;

const GREEN = '#16a34a';
const GREEN_TINT = 'rgba(22, 163, 74, 0.10)';
const RED = '#dc2626';
const RED_TINT = 'rgba(220, 38, 38, 0.10)';

/*
 * LE TICKET DU 30/11/2026, D'APRÈS LA PLANCHE VALIDÉE PAR RÉMI.
 *
 * Un ticket blanc sur un fond beige crème, un talon à droite qui porte le
 * numéro, séparé par une ligne de tirets qui passe PAR LE CENTRE des deux
 * encoches — une vraie ligne de découpe. Le talon dit l'état d'un coup d'œil :
 * jaune « reçue », orange « en préparation », vert « prête », toujours avec
 * « Au comptoir · Montre ce numéro ». Une fois la commande récupérée, le talon
 * est ARRACHÉ le long des pointillés : deux morceaux, des bords dentelés, le
 * talon de travers, blanc, numéro en noir. Annulée : talon gris, numéro barré.
 *
 * Les gestes sont des liens (une icône, un intitulé orange) DANS le ticket :
 * « Voir le détail » en cours ; « Note ta commande » et « Voir le reçu » une
 * fois récupérée — et les étoiles données à la place de « Note ta commande ».
 * « Je suis arrivé » est retiré de la liste : il ne servait pas (Rémi).
 */

/** Le fond de page : les encoches et les dents du ticket en prennent la couleur. */
const FOND_PAGE = '#F5EEE4';
/** Le fond du sélecteur d'onglets. */
const FOND_ONGLETS = '#EADFD0';
/** Les tirets de la ligne de découpe : visibles, sans voler la vedette. */
const COULEUR_TIRETS = '#CDB89E';
/** Le talon d'une commande annulée ou restituée. */
const TALON_GRIS = '#F1ECE6';
const GRIS_TEXTE = '#8A817B';
/** Diamètre des encoches haut et bas, centrées sur la ligne de découpe. */
const ENCOCHE = 22;
/** Largeur du talon : en cours (il porte trois lignes), puis terminé. */
const TALON_EN_COURS = 112;
const TALON_TERMINE = 96;
/** Largeur du morceau de talon arraché (ticket récupéré), `styles.morceauTalon`. */
const MORCEAU_TALON = 86;

/** La police du numéro à cette taille, avec son interligne. */
function policeNumero(numero: string, largeur: number, max: number) {
  const fontSize = tailleNumeroTalon(numero, largeur, max);
  return { fontSize, lineHeight: Math.round(fontSize * 1.1) };
}
/** Assez de tirets et de dents pour le plus haut des tickets ; le surplus est rogné. */
const TIRETS = Array.from({ length: 40 }, (_, i) => i);
const DENTS = Array.from({ length: 40 }, (_, i) => i);

/**
 * Parcours client : reçue → en préparation → prête, puis terminée.
 * Les statuts PAID et ACCEPTED partagent l'étape « reçue » (l'acceptation par
 * le stand n'est pas une information actionnable pour le client).
 */
type Phase = 'received' | 'preparing' | 'ready' | 'done' | 'cancelled';

interface StatusUi {
  phase: Phase;
  label: string;
  color: string;
  tint: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}

const STATUS_UI: Record<string, StatusUi> = {
  // « Envoyée » (04/12/2026) : « Reçue » se lisait « j'ai reçu ma commande ».
  PAID: { phase: 'received', label: 'Envoyée', color: JAUNE_TEXTE, tint: JAUNE_FOND, icon: 'receipt-outline' },
  ACCEPTED: { phase: 'received', label: 'Envoyée', color: JAUNE_TEXTE, tint: JAUNE_FOND, icon: 'receipt-outline' },
  PREPARING: { phase: 'preparing', label: 'En préparation', color: THEME.orange, tint: THEME.orangeTint, icon: 'flame-outline' },
  READY: { phase: 'ready', label: 'Prête à retirer', color: GREEN, tint: GREEN_TINT, icon: 'ellipse' },
  PICKED_UP: { phase: 'done', label: 'Récupérée', color: GREEN, tint: GREEN_TINT, icon: 'checkmark-circle' },
  COMPLETED: { phase: 'done', label: 'Récupérée', color: GREEN, tint: GREEN_TINT, icon: 'checkmark-circle' },
  RECOVERED: { phase: 'done', label: 'Restituée', color: THEME.grey, tint: THEME.bgSubtle, icon: 'refresh-outline' },
  CANCELLED: { phase: 'cancelled', label: 'Annulée', color: RED, tint: RED_TINT, icon: 'close-circle' },
};

const FALLBACK_UI: StatusUi = {
  phase: 'received',
  label: 'En cours',
  color: THEME.inkSoft,
  tint: THEME.bgSubtle,
  icon: 'ellipsis-horizontal',
};

const ui = (status: string): StatusUi => STATUS_UI[status] ?? FALLBACK_UI;

const isLive = (status: string): boolean => {
  const p = ui(status).phase;
  return p === 'received' || p === 'preparing' || p === 'ready';
};

/**
 * RÉCUPÉRÉE, et pas seulement « terminée ».
 *
 * Une commande annulée ou restituée est terminée aussi, mais le client ne l'a
 * pas eue entre les mains : elle ne se note pas (le serveur refuse). Elle
 * reste pourtant dans l'onglet « Récupérées », à sa date (05/12/2026).
 */
const estRecuperee = (status: string): boolean => status === 'PICKED_UP' || status === 'COMPLETED';

/**
 * UNE LIGNE DE LA LISTE : une commande BreakEat, ou une commande passée dans
 * Flaix et lue chez lui (21/11/2026). Seule la seconde porte `etatLibelle`.
 */
type Entree = Order | CommandeFlaix;
const estFlaix = (e: Entree): e is CommandeFlaix => 'etatLibelle' in e;
// BreakEat et Flaix mêlés : chacun sa date (26/11/2026).
const dateDe = (e: Entree) => (estFlaix(e) ? e.passeeLe : e.createdAt);
const ETATS_FLAIX_RECUPERES = new Set(['collected', 'picked_up', 'delivered', 'done', 'completed', 'served']);

export function OrderHistoryScreen() {
  // Espace sous le contenu : la barre flottante ne doit rien recouvrir.
  const espaceBas = useBottomBarSpace();
  const navigation = useNavigation<Nav>();
  const { token } = useAuthStore();

  const [orders, setOrders] = useState<Order[]>([]);
  /** Les commandes passées dans Flaix : lues à part, une panne Flaix ne vide
   *  jamais les commandes BreakEat. */
  const [flaixLu, setFlaix] = useState<CommandeFlaix[]>([]);
  /**
   * L'ÉTAT EN DIRECT DES COMMANDES FLAIX (25/11/2026) : la liste n'est lue chez
   * Flaix qu'à l'ouverture de l'écran (son contrat interdit de l'interroger en
   * boucle) ; la flamme relit toutes les 10 s l'état que NOTRE serveur tient à
   * jour, posé ici sur chaque ticket.
   */
  const suivisFlaix = useSuiviStore((e) => e.commandesFlaix);
  const suivisParId = useMemo(() => new Map(suivisFlaix.map((s) => [s.id, s])), [suivisFlaix]);
  /** La commande Flaix dont la feuille de note est ouverte (26/11/2026). */
  const [flaixANoter, setFlaixANoter] = useState<CommandeFlaix | null>(null);
  const jetonANoter = useSuiviStore((e) => e.jetonANoter);
  const flaix = useMemo(() => {
    return flaixLu.map((c) => avecEtatEnDirect(c, suivisParId.get(c.id)));
  }, [flaixLu, suivisParId]);

  // « Note ta commande » touchée dans une notification : la feuille s'ouvre dès
  // que la commande est dans la liste.
  useEffect(() => {
    if (!jetonANoter) return;
    const c = flaixLu.find((x) => x.id === jetonANoter);
    if (!c) return;
    useSuiviStore.getState().demanderNote(null);
    if (suivisParId.get(c.id)?.notable !== false) setFlaixANoter(c);
  }, [jetonANoter, flaixLu, suivisParId]);
  // Le plan des buvettes (« Y aller ») ne s'ouvre plus d'ici : « Voir le
  // détail » mène au suivi, qui le montre (30/11/2026).
  /** La commande dont on demande la note. */
  const [commandeANoter, setCommandeANoter] = useState<Order | null>(null);
  /**
   * Le client arrive-t-il de la page de paiement ? Sur le WEB, Stripe renvoie
   * vers `/commandes?paye=1` et la page se recharge entièrement : sans ce
   * relais, la liste s'affiche vide pendant que le webhook crée la commande.
   */
  const [vientDePayer, setVientDePayer] = useState(() => {
    const g = globalThis as { location?: { search?: string } };
    return (g.location?.search ?? '').includes('paye=1');
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setError(null);
    // En parallèle, et sans jamais faire échouer l'écran.
    void apiGetMesCommandesFlaix()
      .then((r) => {
        setFlaix(r.commandes ?? []);
        // L'ÉTAT EN DIRECT, RELU APRÈS LA LISTE (30/11/2026) : lire la liste
        // permet au serveur de reprendre une commande remise en arrière dans
        // Flaix, ou de retenir une remise manquée. Sans cette relecture, l'écran
        // gardait l'état d'avant (« récupérée ») jusqu'au retour au premier plan.
        void apiGetMesSuivisFlaix()
          .then((s) => useSuiviStore.getState().publierFlaix(s))
          .catch(() => undefined);
        // Une commande Flaix terminée ferme aussi sa Live Activity (24/11/2026).
        void endTrackingForFinishedOrders(
          (r.commandes ?? [])
            .filter((c) => !c.enCours)
            .map((c) => ({ id: `flaix-${c.id}`, status: 'COMPLETED' })),
        );
      })
      .catch(() => undefined);
    try {
      const recues = await apiGetMyOrders();
      setOrders(recues);
      // La pastille de la barre du bas lit ces mêmes commandes.
      useSuiviStore.getState().publier(recues);
      // Une commande remise n'a plus rien à suivre sur l'écran verrouillé.
      void endTrackingForFinishedOrders(recues);
    } catch (e: unknown) {
      console.warn('apiGetMyOrders a échoué:', e);
      setError('Impossible de charger tes commandes pour le moment.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Suivi live : on ne sonde que s'il reste une commande en cours.
  const hasLive = orders.some((o) => isLive(o.status)) || flaix.some((c) => c.enCours);
  const nombreTotal = orders.length + flaix.length;

  /** L'écran s'ouvre sur « En cours » (Rémi, 30/11/2026). */
  const [onglet, setOnglet] = useState<Onglet>(ONGLET_PAR_DEFAUT);

  // Triées par date de commande, BreakEat et Flaix mêlées (26/11/2026) ; les
  // annulées et restituées à leur date, parmi les récupérées (Rémi, 05/12/2026).
  const rangement = useMemo(
    () =>
      rangerLesCommandes<Entree>(
        [...flaix, ...orders],
        (e) => (estFlaix(e) ? e.enCours : isLive(e.status)),
        dateDe,
      ),
    [orders, flaix],
  );
  const commandes = useMemo(() => commandesDeLOnglet(onglet, rangement), [onglet, rangement]);

  useEffect(() => {
    if (!token || !hasLive) return;
    const t = setInterval(() => void load(), LIVE_POLL_MS);
    return () => clearInterval(t);
  }, [token, hasLive, load]);

  // iOS SUSPEND les minuteurs en arrière-plan : on recharge à chaque reprise.
  useEffect(() => {
    if (!token) return;
    const sub = AppState.addEventListener('change', (etat) => {
      if (etat === 'active') void load();
    });
    return () => sub.remove();
  }, [token, load]);

  /**
   * Le panier a fait son office : on le vide. Sur le WEB, la page est
   * rechargée par le retour de Stripe, et le code qui vidait le panier a
   * disparu avec elle.
   */
  useEffect(() => {
    if (!vientDePayer) return;
    useCartStore.getState().resetCart();
  }, [vientDePayer]);

  // Attente courte après un paiement web : la commande naît du webhook.
  useEffect(() => {
    if (!vientDePayer || !token) return;
    if (orders.length > 0) {
      setVientDePayer(false);
      return;
    }
    const fin = setTimeout(() => setVientDePayer(false), 30_000);
    const tic = setInterval(() => void load(), 2_000);
    return () => {
      clearTimeout(fin);
      clearInterval(tic);
    };
  }, [vientDePayer, token, orders.length, load]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // Arrivée signalée depuis l'écran verrouillé : recharger tout de suite.
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(EVT_COMMANDES_A_RECHARGER, () => void load());
    return () => sub.remove();
  }, [load]);

  if (!token) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <Text style={styles.screenTitle}>Mes commandes</Text>
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Connecte-toi pour voir tes commandes.</Text>
          <Pressable style={styles.cta} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.ctaText}>Se connecter</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const ouvrirSuivi = (o: Order) => navigation.navigate('OrderTracking', { orderId: o.id });
  const ouvrirSuiviFlaix = (c: CommandeFlaix) => navigation.navigate('SuiviFlaix', { commande: c });

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.titleRow}>
        <Text style={styles.screenTitle}>Mes commandes</Text>
        {hasLive && <LiveBadge />}
      </View>

      {/* DEUX ONGLETS, « EN COURS » D'ABORD (Rémi, 30/11/2026). */}
      <View style={styles.onglets} accessibilityRole="tablist">
        {(['encours', 'recuperees'] as const).map((cle) => {
          const actif = onglet === cle;
          return (
            <Pressable
              key={cle}
              onPress={() => setOnglet(cle)}
              style={({ pressed }) => [styles.onglet, actif && styles.ongletActif, pressed && styles.pressed]}
              accessibilityRole="tab"
              accessibilityState={{ selected: actif }}
            >
              <Text style={[styles.ongletTexte, actif && styles.ongletTexteActif]}>
                {cle === 'encours' ? 'En cours' : 'Récupérées'}
              </Text>
              <View style={[styles.ongletCompte, actif && styles.ongletCompteActif]}>
                <Text style={[styles.ongletCompteTexte, actif && styles.ongletCompteTexteActif]}>
                  {compteDeLOnglet(cle, rangement)}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {vientDePayer && orders.length === 0 && (
        <View style={styles.bandeauPaiement}>
          <ActivityIndicator size="small" color={THEME.orange} />
          <Text style={styles.bandeauTexte}>Paiement accepté — ta commande arrive.</Text>
        </View>
      )}

      {loading && nombreTotal === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={THEME.orange} />
        </View>
      ) : error && nombreTotal === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.cta} onPress={() => void load()}>
            <Text style={styles.ctaText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : commandes.length === 0 ? (
        onglet === 'encours' ? (
          <RienEnCours
            onTrouverUnLieu={() => navigation.navigate('Lieux')}
            onVoirRecuperees={nombreTotal > 0 ? () => setOnglet('recuperees') : undefined}
          />
        ) : (
          <View style={styles.centered}>
            <Text style={styles.emptyText}>Aucune commande récupérée pour le moment.</Text>
          </View>
        )
      ) : (
        <FlatList
          data={commandes}
          keyExtractor={(e) => (estFlaix(e) ? `flaix-${e.id}` : e.id)}
          contentContainerStyle={[styles.list, { paddingBottom: espaceBas }]}
          // L'écart entre tickets par un séparateur, pas par `gap` (un `gap`
          // creusait un grand vide sous les onglets, vu à l'aperçu le 30/11).
          ItemSeparatorComponent={Separateur}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={THEME.orange} />
          }
          renderItem={({ item }) =>
            estFlaix(item) ? (
              <TicketFlaix
                commande={item}
                notable={suivisParId.get(item.id)?.notable === true}
                onNoter={setFlaixANoter}
                onOuvrir={ouvrirSuiviFlaix}
              />
            ) : (
              <OrderCard order={item} onPress={() => ouvrirSuivi(item)} onNoter={setCommandeANoter} />
            )
          }
        />
      )}
      {flaixANoter ? (
        <NoterCommande
          visible
          orderId={flaixANoter.id}
          buvette={flaixANoter.pointDeRetrait}
          envoyer={(note) => apiNoterCommandeFlaix(flaixANoter.id, note)}
          onFini={(note) => {
            setFlaixANoter(null);
            // Relue au serveur : le lien disparaît quand la note est enregistrée.
            if (note != null) {
              void apiGetMesSuivisFlaix()
                .then((r) => useSuiviStore.getState().publierFlaix(r))
                .catch(() => undefined);
            }
          }}
        />
      ) : null}
      {commandeANoter ? (
        <NoterCommande
          visible
          orderId={commandeANoter.id}
          buvette={commandeANoter.supplierName ?? null}
          onFini={(note) => {
            setCommandeANoter(null);
            // On RELIT la liste : le serveur est seul à savoir ce qu'il a enregistré.
            if (note != null) void load();
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

/** De l'air entre les tickets (Rémi, 30/11) : 28 au lieu de 16. */
function Separateur() {
  return <View style={styles.separateur} />;
}

/** Pastille « live » qui pulse tant qu'une commande est en cours. */
function LiveBadge() {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.25, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.liveBadge}>
      <Animated.View style={[styles.liveDot, { opacity: pulse }]} />
      <Text style={styles.liveText}>en direct</Text>
    </View>
  );
}

/** « Aucune commande en cours » : l'écran s'ouvre souvent ici, il doit mener quelque part. */
function RienEnCours({
  onTrouverUnLieu,
  onVoirRecuperees,
}: {
  onTrouverUnLieu: () => void;
  onVoirRecuperees?: () => void;
}) {
  return (
    <View style={styles.vide}>
      <View style={styles.videCarte}>
        {/* Burger, soda, hot-dog au trait : le sac faisait doublon avec la barre du bas (Rémi, 07/12/2026). */}
        <TrioSnack />
        <Text style={styles.videTitre}>Aucune commande en cours</Text>
        <Text style={styles.videTexte}>
          Ta prochaine commande apparaîtra ici, avec son numéro à montrer au comptoir.
        </Text>
        <Pressable
          style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
          onPress={onTrouverUnLieu}
          accessibilityRole="button"
        >
          <Text style={styles.ctaText}>Trouver un lieu</Text>
        </Pressable>
        {onVoirRecuperees ? (
          <Pressable onPress={onVoirRecuperees} hitSlop={8} accessibilityRole="button" style={styles.videLien}>
            <Text style={styles.lienTexte}>Voir mes commandes récupérées</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Ouvre le reçu d'une commande, dans le navigateur du téléphone (la fenêtre
 * intégrée d'iOS ignore `window.print()`). Le lien est signé et vaut quinze
 * minutes : on le demande au moment du clic, jamais à l'avance.
 */
async function ouvrirRecu(orderId: string, setOccupe: (v: boolean) => void) {
  setOccupe(true);
  try {
    const { url } = await apiLienRecu(orderId);
    if (Platform.OS === 'web') {
      const g = globalThis as { open?: (u: string, c?: string) => unknown };
      g.open?.(url, '_blank');
    } else {
      await Linking.openURL(url);
    }
  } catch (e: unknown) {
    console.warn('Reçu indisponible:', e);
    showAlert('Reçu indisponible', 'Réessaie dans un instant.');
  } finally {
    setOccupe(false);
  }
}

async function ouvrirLienFlaix(url: string | null) {
  if (!url) return;
  try {
    await Linking.openURL(url);
  } catch {
    showAlert('Lien indisponible', "Impossible d'ouvrir cette page pour le moment.");
  }
}

/**
 * Ce que le ticket affiche — le même pour BreakEat et pour Flaix : seuls la
 * source des données et les gestes changent.
 */
interface ContenuTicket {
  lieu: string | null;
  date: string;
  buvette: string;
  numero: string;
  prix: string;
  etat: StatusUi;
  /** Remise au client : le talon est arraché. */
  recuperee: boolean;
  /** Le retrait, seulement en cours : « Retrait à » 13:30, « Retrait » dès que prête. */
  retrait: { prefixe: string; valeur: string; barree?: string } | null;
  /** Les étoiles données ; `null` si pas encore notée. */
  note: number | null;
  /** Bandeaux d'information (produit manquant, remboursement). */
  bandeaux?: React.ReactNode;
  accessibilityLabel: string;
}

interface GestesTicket {
  onOuvrir: () => void;
  /** Présent quand la commande peut encore être notée. */
  onNoter?: () => void;
  /** Présent quand un reçu existe. */
  onRecu?: () => void;
  recuEnCours?: boolean;
  /** « Envoyer à un proche » : présent tant que la commande est à aller chercher (1.7.180). */
  onEnvoyer?: () => void;
  envoiEnCours?: boolean;
}

function OrderCard({
  order,
  onPress,
  onNoter,
}: {
  order: Order;
  onPress: () => void;
  onNoter: (order: Order) => void;
}) {
  const cfg = ui(order.status);
  const live = isLive(order.status);
  const recuperee = estRecuperee(order.status);
  const [recuEnCours, setRecuEnCours] = useState(false);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const envoyer = () => {
    setEnvoiEnCours(true);
    void envoyerLeBon(
      {
        numero: numeroDeCommandeNu(order),
        lieu: order.venueName ?? null,
        pointDeRetrait: order.supplierName ?? null,
        articles: (order.items ?? []).map((i) => ({ nom: i.productNameSnapshot, quantite: i.quantity })),
      },
      () => apiLienBonCommande(order.id),
    ).finally(() => setEnvoiEnCours(false));
  };

  return (
    <Ticket
      contenu={{
        lieu: order.venueName ?? null,
        date: dateCourte(order.createdAt),
        buvette: order.supplierName ?? 'Commande',
        numero: numeroDeCommandeNu(order),
        prix: formatPrice(order.totalCents),
        etat: cfg,
        recuperee,
        retrait: live ? heureDeRetrait(order) : null,
        note: order.note ?? null,
        bandeaux: (
          <>
            {live ? <MissingItemsBanner lignes={order.items} comptoir={order.supplierName} /> : null}
            <RemboursementBanner paymentStatus={order.paymentStatus} />
          </>
        ),
        accessibilityLabel: `Commande ${formatOrderNumber(order)} — ${cfg.label}. Toucher pour voir le détail.`,
      }}
      gestes={{
        onOuvrir: onPress,
        onNoter: recuperee && order.note == null ? () => onNoter(order) : undefined,
        onRecu: () => void ouvrirRecu(order.id, setRecuEnCours),
        recuEnCours,
        onEnvoyer: live && order.status !== 'CANCELLED' ? envoyer : undefined,
        envoiEnCours,
      }}
    />
  );
}

/**
 * L'état d'une commande Flaix, traduit dans les états BreakEat : le ticket
 * Flaix prend EXACTEMENT les couleurs et libellés d'un ticket BreakEat
 * (22/11/2026). Un état inconnu garde le libellé de Flaix.
 */
function uiFlaix(c: CommandeFlaix): StatusUi {
  const statut = statutCommandeFlaix(c);
  return statut ? STATUS_UI[statut] : { ...FALLBACK_UI, label: c.etatLibelle };
}

/**
 * LE TICKET D'UNE COMMANDE FLAIX — le MÊME que celui d'une commande BreakEat.
 * Ce qui change : le ticket ouvre le suivi BreakEat de la commande
 * (`suivi-flaix.screen.tsx`), et « Voir le reçu » mène au reçu de Flaix
 * (c'est lui qui encaisse). La note donnée n'est pas relue chez Flaix : une
 * commande déjà notée garde seulement « Voir le reçu ».
 */
function TicketFlaix({
  commande: c,
  notable = false,
  onNoter,
  onOuvrir,
}: {
  commande: CommandeFlaix;
  onOuvrir: (commande: CommandeFlaix) => void;
  notable?: boolean;
  onNoter?: (commande: CommandeFlaix) => void;
}) {
  const cfg = uiFlaix(c);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const envoyer = () => {
    setEnvoiEnCours(true);
    void envoyerLeBon(
      {
        numero: c.numero,
        lieu: c.lieu ?? null,
        pointDeRetrait: c.pointDeRetrait ?? c.evenement ?? null,
        articles: c.lignes.map((l) => ({ nom: l.produit, quantite: l.quantite })),
      },
      () => apiLienBonFlaix(c.id),
    ).finally(() => setEnvoiEnCours(false));
  };
  const heure = c.retraitAffiche ?? (c.retraitPrevu ? formatTime(c.retraitPrevu) : null);
  // « Prête en avance » (Rémi, 15/12/2026) : « Prête à 20:37 · 20:45 » barré.
  const avance = avanceAMontrer(c);
  const retrait = !c.enCours
    ? null
    : avance
      ? {
          prefixe: 'Prête à',
          valeur: formatTime(avance.preteLe.toISOString()),
          barree: formatTime(avance.annoncee.toISOString()),
        }
      : heure
        ? { prefixe: 'Retrait à', valeur: heure }
        : { prefixe: 'Retrait', valeur: 'dès que possible' };

  return (
    <Ticket
      contenu={{
        lieu: c.lieu ?? null,
        date: dateCourte(c.passeeLe),
        buvette: c.pointDeRetrait ?? c.evenement ?? 'Commande',
        numero: c.numero,
        prix: formatPrice(Math.round(c.totalTtc * 100)),
        etat: cfg,
        recuperee: !c.enCours && ETATS_FLAIX_RECUPERES.has(c.etat ?? ''),
        retrait,
        note: null,
        bandeaux: avance ? <PastilleAvance minutes={avance.minutes} /> : undefined,
        accessibilityLabel: `Commande ${c.numero} — ${cfg.label}${
          avance ? `, ${avance.minutes} minutes en avance` : ''
        }. Toucher pour voir le détail.`,
      }}
      gestes={{
        onOuvrir: () => onOuvrir(c),
        onNoter: notable && onNoter ? () => onNoter(c) : undefined,
        onRecu: c.lienRecu ? () => void ouvrirLienFlaix(c.lienRecu) : undefined,
        onEnvoyer: c.enCours && cfg.phase !== 'cancelled' ? envoyer : undefined,
        envoiEnCours,
      }}
    />
  );
}

/**
 * « ⚡ 8 min d'avance » (Rémi, 15/12/2026) : sous le fil d'une commande Flaix
 * prête AVANT l'heure annoncée. La buvette mise en avant, jamais le retard.
 */
function PastilleAvance({ minutes }: { minutes: number }) {
  return (
    <View style={styles.pastilleAvance}>
      <Ionicons name="flash" size={13} color={THEME.orange} />
      <Text style={styles.pastilleAvanceTexte}>{minutes} min d’avance</Text>
    </View>
  );
}

/** Le ticket : entier tant que la commande n'est pas remise, arraché ensuite. */
function Ticket({ contenu, gestes }: { contenu: ContenuTicket; gestes: GestesTicket }) {
  if (contenu.recuperee) return <TicketArrache contenu={contenu} gestes={gestes} />;
  // PRÊTE : le moment où l'on envoie quelqu'un la chercher (1.7.180).
  const rappel = contenu.etat.phase === 'ready' && gestes.onEnvoyer && !gestes.envoiEnCours;
  return (
    <View>
      <TicketEntier contenu={contenu} gestes={gestes} />
      {rappel ? (
        <Pressable
          onPress={gestes.onEnvoyer}
          accessibilityRole="button"
          accessibilityLabel="Quelqu'un d'autre la récupère ? Envoie-lui le bon."
          style={({ pressed }) => [styles.rappelEnvoi, pressed && styles.pressed]}
        >
          <Ionicons name="paper-plane-outline" size={14} color={THEME.orangeDark} />
          <Text style={styles.rappelEnvoiTexte}>Quelqu’un d’autre la récupère ? Envoie-lui le bon.</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Le haut du ticket, commun à toutes ses formes : lieu · date, buvette, état et prix. */
function CorpsTicket({ contenu, barre }: { contenu: ContenuTicket; barre?: boolean }) {
  const { etat } = contenu;
  const annulee = etat.phase === 'cancelled';
  const tete = (
    <>
      <Text style={styles.lieuDate} numberOfLines={2}>
        {contenu.lieu ? `${contenu.lieu} · ${contenu.date}` : contenu.date}
      </Text>
      <Text style={[styles.buvette, annulee && styles.texteEteint]} numberOfLines={1}>
        {contenu.buvette}
      </Text>
    </>
  );

  /**
   * EN COURS : « LE FIL DIT TOUT » (proposition D, Rémi, 04/12/2026). La
   * ligne d'état laisse la place au fil des trois étapes ; le prix remonte à
   * côté de l'heure de retrait.
   */
  if (etat.phase === 'received' || etat.phase === 'preparing' || etat.phase === 'ready') {
    return (
      <>
        {tete}
        <View style={styles.etatLigne}>
          {contenu.retrait ? (
            <Text style={[styles.retrait, styles.retraitEnLigne]} numberOfLines={1}>
              {contenu.retrait.prefixe} <Text style={styles.retraitHeure}>{contenu.retrait.valeur}</Text>
              {contenu.retrait.barree ? (
                <>
                  {' · '}
                  <Text style={styles.retraitBarre}>{contenu.retrait.barree}</Text>
                </>
              ) : null}
            </Text>
          ) : (
            <View />
          )}
          <Text style={styles.prix}>{contenu.prix}</Text>
        </View>
        <SuiviEtapes phase={etat.phase} />
        {contenu.bandeaux}
      </>
    );
  }

  return (
    <>
      {tete}
      <View style={styles.etatLigne}>
        <View style={styles.etat}>
          {etat.icon === 'ellipse' ? (
            <View style={[styles.pointEtat, { backgroundColor: etat.color }]} />
          ) : (
            <Ionicons name={etat.icon} size={16} color={etat.color} />
          )}
          <Text style={[styles.etatTexte, { color: etat.color }]} numberOfLines={1}>
            {etat.label}
          </Text>
        </View>
        <Text style={[styles.prix, barre && styles.texteBarre]}>{contenu.prix}</Text>
      </View>
      {contenu.retrait ? (
        <Text style={styles.retrait}>
          {contenu.retrait.prefixe} <Text style={styles.retraitHeure}>{contenu.retrait.valeur}</Text>
        </Text>
      ) : null}
      {contenu.bandeaux}
    </>
  );
}

/** Les liens du ticket : une icône et un intitulé orange, jamais une bande. */
function Lien({
  icone,
  texte,
  onPress,
  chevron,
  desactive,
}: {
  icone: React.ComponentProps<typeof Ionicons>['name'];
  texte: string;
  onPress: () => void;
  chevron?: boolean;
  desactive?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desactive}
      hitSlop={9}
      accessibilityRole="button"
      style={({ pressed }) => [styles.lien, pressed && styles.pressed]}
    >
      <Ionicons name={icone} size={17} color={THEME.orangeDark} />
      <Text style={styles.lienTexte}>{texte}</Text>
      {chevron ? <Ionicons name="chevron-forward" size={15} color={THEME.orangeDark} /> : null}
    </Pressable>
  );
}

/** Les étoiles données, à la place de « Note ta commande ». */
function Etoiles({ note }: { note: number }) {
  return (
    <View style={styles.etoiles} accessibilityLabel={`Ta note : ${note} sur 5`} accessible>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons key={n} name="star" size={17} color={n <= note ? THEME.orange : '#E3D6C6'} />
      ))}
    </View>
  );
}

/** Le talon et ses couleurs, selon l'état de la commande. */
function couleursTalon(phase: Phase): { fond: string; texte: string } {
  switch (phase) {
    case 'received':
      return { fond: '#FACC15', texte: THEME.ink };
    case 'preparing':
      return { fond: THEME.orange, texte: '#fff' };
    case 'ready':
      return { fond: GREEN, texte: '#fff' };
    default:
      return { fond: TALON_GRIS, texte: GRIS_TEXTE };
  }
}

/** Le ticket entier : en cours, ou terminé sans avoir été remis (annulé, restitué). */
function TicketEntier({ contenu, gestes }: { contenu: ContenuTicket; gestes: GestesTicket }) {
  const { phase } = contenu.etat;
  const enCours = phase === 'received' || phase === 'preparing' || phase === 'ready';
  const annulee = phase === 'cancelled';
  const largeur = enCours ? TALON_EN_COURS : TALON_TERMINE;
  const talon = couleursTalon(phase);
  const actions = actionsAccessibles(gestes);

  return (
    <Pressable
      style={({ pressed }) => [styles.ombre, shadowCard, pressed && styles.pressed]}
      onPress={gestes.onOuvrir}
      accessibilityRole="button"
      accessibilityLabel={contenu.accessibilityLabel}
      accessibilityActions={actions.liste}
      onAccessibilityAction={actions.faire}
    >
      <View style={[styles.ticket, !enCours && styles.ticketEteint]}>
        <View style={styles.corps}>
          <CorpsTicket contenu={contenu} barre={annulee} />
          {enCours ? (
            <View style={styles.liens}>
              <Lien icone="list-outline" texte="Voir le détail" chevron onPress={gestes.onOuvrir} />
              {gestes.onEnvoyer ? (
                <Lien
                  icone="paper-plane-outline"
                  texte={gestes.envoiEnCours ? 'Préparation…' : 'Envoyer à un proche'}
                  onPress={gestes.onEnvoyer}
                  desactive={gestes.envoiEnCours}
                />
              ) : null}
            </View>
          ) : null}
        </View>
        <View style={[styles.talon, { width: largeur, backgroundColor: talon.fond }]}>
          {enCours ? (
            <>
              <Text style={[styles.talonPetit, { color: talon.texte }]}>AU COMPTOIR</Text>
              <Text
                style={[
                  styles.talonNumero,
                  policeNumero(contenu.numero, largeur - 12, 40),
                  { color: talon.texte },
                ]}
                numberOfLines={1}
              >
                {contenu.numero}
              </Text>
              <Text style={[styles.talonConsigne, { color: talon.texte }]}>Montre ce numéro</Text>
            </>
          ) : (
            <>
              <Text style={[styles.talonPetit, { color: talon.texte }]}>N°</Text>
              <Text
                style={[
                  styles.talonNumeroTermine,
                  policeNumero(contenu.numero, largeur - 12, 30),
                  { color: talon.texte },
                  annulee && styles.texteBarre,
                ]}
                numberOfLines={1}
              >
                {contenu.numero}
              </Text>
            </>
          )}
        </View>
        {/* LA LIGNE DE DÉCOUPE, PAR LE CENTRE DES ENCOCHES (Rémi, 30/11) :
            des tirets dessinés un par un, identiques sur iOS et Android. */}
        <View pointerEvents="none" {...DECOR} style={[styles.perforation, { right: largeur - 1 }]}>
          {TIRETS.map((i) => (
            <View key={i} style={styles.tiret} />
          ))}
        </View>
        <View pointerEvents="none" {...DECOR} style={[styles.encoche, styles.encocheHaut, { right: largeur - ENCOCHE / 2 }]} />
        <View pointerEvents="none" {...DECOR} style={[styles.encoche, styles.encocheBas, { right: largeur - ENCOCHE / 2 }]} />
      </View>
    </Pressable>
  );
}

/** Une décoration (tirets, encoches, dents) : jamais parcourue au lecteur d'écran. */
const DECOR = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;

/** Un bord dentelé : des carrés du fond de page, tournés et à moitié hors du morceau. */
function Dents({ cote }: { cote: 'gauche' | 'droite' }) {
  return (
    <View pointerEvents="none" {...DECOR} style={[styles.dents, cote === 'droite' ? styles.dentsDroite : styles.dentsGauche]}>
      {DENTS.map((i) => (
        <View key={i} style={styles.dentCase}>
          <View style={styles.dent} />
        </View>
      ))}
    </View>
  );
}

/**
 * LES LIENS DU TICKET POUR VOICEOVER ET TALKBACK (audit Codex du 30/11/2026).
 * Le ticket entier est un bouton (il ouvre le détail) : iOS lit alors le
 * ticket comme UN élément, et « Note ta commande » / « Voir le reçu », à
 * l'intérieur, n'étaient plus atteignables au lecteur d'écran. Ils sont
 * offerts comme ACTIONS du ticket (balayage vertical sur iOS, menu des
 * actions sur Android) ; au doigt, rien ne change.
 */
function actionsAccessibles(gestes: GestesTicket): {
  liste: AccessibilityActionInfo[];
  faire: (e: AccessibilityActionEvent) => void;
} {
  const liste: AccessibilityActionInfo[] = [{ name: 'activate', label: 'Voir le détail' }];
  if (gestes.onNoter) liste.push({ name: 'noter', label: 'Note ta commande' });
  if (gestes.onRecu && !gestes.recuEnCours) liste.push({ name: 'recu', label: 'Voir le reçu' });
  if (gestes.onEnvoyer && !gestes.envoiEnCours) liste.push({ name: 'envoyer', label: 'Envoyer à un proche' });
  return {
    liste,
    faire: (e) => {
      const nom = e.nativeEvent.actionName;
      if (nom === 'activate') gestes.onOuvrir();
      else if (nom === 'noter') gestes.onNoter?.();
      else if (nom === 'recu') gestes.onRecu?.();
      else if (nom === 'envoyer') gestes.onEnvoyer?.();
    },
  };
}

/** Le talon penche d'un côté ou de l'autre, toujours le même pour une même commande. */
function inclinaison(numero: string): string {
  let somme = 0;
  for (const c of numero) somme += c.charCodeAt(0);
  return somme % 2 === 0 ? '3deg' : '-2deg';
}

/**
 * LE TICKET ARRACHÉ (Rémi, 30/11/2026) : une fois la commande récupérée, le
 * talon est détaché le long des pointillés — deux morceaux, des bords
 * dentelés, le talon de travers, blanc, numéro en noir.
 */
function TicketArrache({ contenu, gestes }: { contenu: ContenuTicket; gestes: GestesTicket }) {
  const actions = actionsAccessibles(gestes);
  return (
    <Pressable
      style={({ pressed }) => [styles.arrache, pressed && styles.pressed]}
      onPress={gestes.onOuvrir}
      accessibilityRole="button"
      accessibilityLabel={
        contenu.note != null ? `${contenu.accessibilityLabel} Ta note : ${contenu.note} sur 5.` : contenu.accessibilityLabel
      }
      accessibilityActions={actions.liste}
      onAccessibilityAction={actions.faire}
    >
      <View style={[styles.ombre, shadowCard, styles.morceauPrincipal]}>
        <View style={[styles.morceau, styles.morceauGauche]}>
          <View style={styles.corps}>
            <CorpsTicket contenu={contenu} />
            {contenu.note != null || gestes.onNoter || gestes.onRecu ? (
              <View style={styles.liens}>
                {contenu.note != null ? (
                  <Etoiles note={contenu.note} />
                ) : gestes.onNoter ? (
                  <Lien icone="star-outline" texte="Note ta commande" onPress={gestes.onNoter} />
                ) : null}
                {gestes.onRecu ? (
                  <Lien
                    icone="receipt-outline"
                    texte={gestes.recuEnCours ? 'Ouverture…' : 'Voir le reçu'}
                    onPress={gestes.onRecu}
                    desactive={gestes.recuEnCours}
                  />
                ) : null}
              </View>
            ) : null}
          </View>
          <Dents cote="droite" />
        </View>
      </View>
      <View
        style={[
          styles.ombre,
          shadowCard,
          styles.morceauTalon,
          { transform: [{ rotate: inclinaison(contenu.numero) }, { translateY: 3 }] },
        ]}
      >
        <View style={[styles.morceau, styles.morceauDroit]}>
          <Dents cote="gauche" />
          <Text style={[styles.talonPetit, { color: THEME.inkSoft }]}>N°</Text>
          <Text
            style={[
              styles.talonNumeroTermine,
              policeNumero(contenu.numero, MORCEAU_TALON - 16, 30),
              { color: THEME.ink },
            ]}
            numberOfLines={1}
          >
            {contenu.numero}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

/**
 * L'heure de retrait : le libellé du club quand il en a donné un (« Mi-temps »),
 * sinon l'heure de début du créneau, sinon « dès que prête ».
 */
function heureDeRetrait(order: Order): { prefixe: string; valeur: string } {
  const slot = order.slot;
  if (!slot) return { prefixe: 'Retrait', valeur: 'dès que prête' };
  if (slot.label) return { prefixe: 'Retrait :', valeur: slot.label };
  return { prefixe: 'Retrait à', valeur: formatTime(slot.startAt) };
}

/** « 26 nov. 2026 ». */
function dateCourte(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: FOND_PAGE },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 12 },
  screenTitle: { color: THEME.ink, fontSize: 30, fontFamily: HEAD.extrabold, letterSpacing: -0.4 },

  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: THEME.orange, paddingHorizontal: 9, paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' },
  liveText: { color: '#fff', fontSize: 11, fontFamily: HEAD.bold },

  onglets: {
    flexDirection: 'row',
    gap: 6,
    padding: 5,
    marginHorizontal: 18,
    marginBottom: 4,
    borderRadius: THEME.radius.pill,
    backgroundColor: FOND_ONGLETS,
  },
  onglet: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: THEME.radius.pill,
  },
  ongletActif: { backgroundColor: THEME.orange },
  ongletTexte: { color: THEME.inkSoft, fontSize: 14.5, fontFamily: HEAD.semibold },
  ongletTexteActif: { color: '#fff', fontFamily: HEAD.bold },
  ongletCompte: { minWidth: 24, paddingHorizontal: 7, paddingVertical: 1, borderRadius: THEME.radius.pill, backgroundColor: '#fff' },
  ongletCompteActif: { backgroundColor: '#fff' },
  ongletCompteTexte: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: HEAD.bold, textAlign: 'center' },
  ongletCompteTexteActif: { color: THEME.orange },

  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 },
  emptyText: { color: THEME.inkSoft, fontSize: 14, textAlign: 'center', fontFamily: HEAD.medium },
  bandeauPaiement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: THEME.surface,
  },
  bandeauTexte: { color: THEME.orangeDark, fontSize: 13.5, fontWeight: '700', flex: 1 },
  errorText: { color: THEME.inkSoft, fontSize: 14, textAlign: 'center', fontFamily: HEAD.medium },
  cta: {
    backgroundColor: THEME.orange, paddingHorizontal: 28, paddingVertical: 13,
    borderRadius: THEME.radius.control,
  },
  ctaText: { color: '#fff', fontFamily: HEAD.bold, fontSize: 15 },

  vide: { paddingHorizontal: 18, paddingTop: 28 },
  videCarte: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 32,
    paddingHorizontal: 22,
    borderRadius: 22,
    backgroundColor: THEME.surface,
    ...shadowCard,
  },
  videTitre: { color: THEME.ink, fontSize: 21, fontFamily: HEAD.extrabold, textAlign: 'center' },
  videTexte: { color: THEME.inkSoft, fontSize: 14, lineHeight: 20, fontFamily: HEAD.medium, textAlign: 'center' },
  videLien: { minHeight: 40, justifyContent: 'center' },

  list: { paddingHorizontal: 18, paddingTop: 18 },
  separateur: { height: 28 },

  /**
   * L'OMBRE ET LE ROGNAGE SUR DEUX VUES : sur iOS, une vue en
   * `overflow: hidden` ne dessine plus son ombre.
   */
  ombre: { borderRadius: 22, backgroundColor: THEME.surface },
  ticket: {
    flexDirection: 'row',
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: THEME.surface,
  },
  ticketEteint: { borderWidth: 1, borderColor: FOND_ONGLETS },
  corps: { flex: 1, minWidth: 0, paddingTop: 16, paddingBottom: 14, paddingLeft: 18, paddingRight: 14, gap: 6 },
  lieuDate: { color: THEME.inkSoft, fontSize: 13, fontFamily: HEAD.medium },
  buvette: { color: THEME.ink, fontSize: 23, lineHeight: 27, fontFamily: HEAD.extrabold, letterSpacing: -0.3 },
  texteEteint: { color: THEME.inkSoft },
  etatLigne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  etat: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  pointEtat: { width: 9, height: 9, borderRadius: 5, marginHorizontal: 3 },
  etatTexte: { fontSize: 13.5, fontFamily: HEAD.bold },
  prix: { color: THEME.ink, fontSize: 17, fontFamily: HEAD.extrabold, fontVariant: ['tabular-nums'], flexShrink: 0 },
  texteBarre: { color: GRIS_TEXTE, textDecorationLine: 'line-through' },
  retrait: { color: THEME.inkSoft, fontSize: 13, fontFamily: HEAD.medium },
  retraitHeure: { color: THEME.ink, fontFamily: HEAD.bold },
  retraitEnLigne: { flexShrink: 1 },
  retraitBarre: { color: GRIS_TEXTE, textDecorationLine: 'line-through' },
  pastilleAvance: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
    paddingVertical: 4,
    paddingLeft: 8,
    paddingRight: 10,
    borderRadius: THEME.radius.pill,
    backgroundColor: 'rgba(22, 163, 74, 0.10)',
  },
  pastilleAvanceTexte: { color: '#15803D', fontSize: 12.5, fontFamily: HEAD.bold },

  liens: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 16, rowGap: 2 },
  // 26 de haut, 44 au doigt avec le `hitSlop` de 9 : moins de blanc sous le fil (Rémi, 04/12).
  lien: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 26 },
  lienTexte: { color: THEME.orangeDark, fontSize: 14, fontFamily: HEAD.bold },
  // Le rappel sous un ticket PRÊT : « Quelqu'un d'autre la récupère ? » (1.7.180).
  rappelEnvoi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#FFF1E8',
    borderWidth: 1,
    borderColor: '#FFD3BD',
  },
  rappelEnvoiTexte: { flex: 1, color: THEME.orangeDark, fontSize: 13, fontFamily: HEAD.bold },
  etoiles: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 26 },

  talon: { alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 10, paddingHorizontal: 6 },
  talonPetit: { fontSize: 10.5, fontFamily: HEAD.bold, letterSpacing: 1.3 },
  talonNumero: { fontSize: 40, lineHeight: 44, fontFamily: BLOC.bold, fontVariant: ['tabular-nums'] },
  talonNumeroTermine: { fontSize: 30, lineHeight: 34, fontFamily: BLOC.bold, fontVariant: ['tabular-nums'] },
  talonConsigne: { fontSize: 11.5, fontFamily: HEAD.semibold, textAlign: 'center' },

  perforation: {
    position: 'absolute',
    top: ENCOCHE / 2,
    bottom: ENCOCHE / 2,
    width: 2,
    overflow: 'hidden',
    alignItems: 'center',
    gap: 4,
  },
  tiret: { width: 2, height: 6, borderRadius: 1, backgroundColor: COULEUR_TIRETS },
  encoche: { position: 'absolute', width: ENCOCHE, height: ENCOCHE, borderRadius: ENCOCHE / 2, backgroundColor: FOND_PAGE },
  encocheHaut: { top: -ENCOCHE / 2 },
  encocheBas: { bottom: -ENCOCHE / 2 },

  arrache: { flexDirection: 'row', alignItems: 'stretch', gap: 7 },
  morceauPrincipal: { flex: 1, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  morceauTalon: { width: MORCEAU_TALON, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 },
  morceau: { flex: 1, overflow: 'hidden', backgroundColor: THEME.surface },
  morceauGauche: { borderTopLeftRadius: 22, borderBottomLeftRadius: 22, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  morceauDroit: {
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 12,
  },
  dents: { position: 'absolute', top: -2, bottom: -2, width: 10, overflow: 'visible' },
  dentsDroite: { right: -5 },
  dentsGauche: { left: -5 },
  dentCase: { height: 10, width: 10, alignItems: 'center', justifyContent: 'center' },
  dent: { width: 7, height: 7, backgroundColor: FOND_PAGE, transform: [{ rotate: '45deg' }] },

  pressed: { opacity: 0.85 },
});
