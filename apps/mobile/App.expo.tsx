/**
 * App.expo — L'APPLICATION RÉELLE, sur TOUTES les plateformes : web, iOS et
 * Android (`"main": "index.expo.js"` dans `package.json`, qui charge ce
 * fichier). Builds EAS et mises à jour à distance partent d'ici.
 *
 * Un SEUL Stack surmonté de la barre du bas PERSISTANTE (AppBottomBar). Le
 * scanner QR y est encore remplacé par un écran d'attente (`QRScannerStub`).
 *
 * `App.tsx` et `root-navigator.tsx` ne sont JAMAIS livrés : y corriger un bug
 * ne change rien (CLAUDE.md § 7). Ce commentaire disait l'inverse jusqu'au
 * 29/11/2026 (relevé par l'audit Codex).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { QueryClientProvider } from '@tanstack/react-query';
// POLICES ET ICÔNES : UNE GRAISSE, UN FICHIER (audit Codex du 29/11/2026).
//
// `import { Inter_400Regular } from '@expo-google-fonts/inter'` lit l'index
// du paquet, qui `require` TOUTES ses graisses : Metro ne trie pas, et
// l'export Android embarquait 61 polices (13 Mo) pour 11 utilisées. Même
// chose pour `@expo/vector-icons`, dont l'index charge toutes les familles.
// On importe donc chaque graisse et chaque famille par son propre chemin.
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Raleway_500Medium } from '@expo-google-fonts/raleway/500Medium';
import { Raleway_600SemiBold } from '@expo-google-fonts/raleway/600SemiBold';
import { Raleway_700Bold } from '@expo-google-fonts/raleway/700Bold';
import { Raleway_800ExtraBold } from '@expo-google-fonts/raleway/800ExtraBold';
import { Oswald_400Regular } from '@expo-google-fonts/oswald/400Regular';
import { Oswald_500Medium } from '@expo-google-fonts/oswald/500Medium';
import { Oswald_600SemiBold } from '@expo-google-fonts/oswald/600SemiBold';
import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';

import { queryClient } from '@lib/query/query-client';
import { useAppStore } from '@store/app.store';
import { useAuthStore } from '@store/auth.store';
import { THEME, FONT } from '@lib/theme';
import { navigateTo, navigationRef } from '@navigation/nav-ref';
import { AppBottomBar } from '@components/app-bottom-bar';
import type { RootStackParamList } from '@navigation/root-navigator';

import { VenueDiscoveryScreen } from '@screens/venue-discovery.screen';
import { OrderHistoryScreen } from '@screens/order-history.screen';
import { CartScreen } from '@screens/cart.screen';
import { ProfileScreen } from '@screens/profile.screen';
import { PartnersScreen } from '@screens/partners.screen';
import { LoginScreen } from '@screens/login.screen';
import { FlaixOrderScreen } from '@screens/flaix-order.screen';
import { EventHomeScreen } from '@screens/event-home.screen';
import { SaisonScreen } from '@screens/saison.screen';
import { SupplierCatalogScreen } from '@screens/supplier-catalog.screen';
import { SlotSelectorScreen } from '@screens/slot-selector.screen';
import { CheckoutScreen } from '@screens/checkout.screen';
import { OrderConfirmationScreen } from '@screens/order-confirmation.screen';
import { OrderTrackingScreen } from '@screens/order-tracking.screen';
import { SuiviFlaixScreen } from '@screens/suivi-flaix.screen';
import { SplitScreen } from '@screens/split.screen';
import { BonScreen } from '@screens/bon.screen';
import { useDeepLinks } from '@lib/hooks/use-deep-links';
import { apresLeDemarrage } from '@lib/demarrage-decale';
import {
  ecouterOuvertures,
  ecouterPush,
  ecouterRenouvellementJeton,
  enregistrerPush,
  rejouerRetraitEnAttente,
} from '@lib/push-notifications';
import { envoyerFavoris, lireFavoris } from '@lib/favoris';
import { signalerVisite } from '@lib/frequentation';
import { useNotifStore } from '@store/notif.store';
import { useSuiviStore } from '@store/suivi.store';
import { NotificationsScreen } from '@screens/notifications.screen';
import { RewardsLieuScreen } from '@screens/rewards-lieu.screen';
import { MesRewardsScreen } from '@screens/mes-rewards.screen';
import { InfosVoltScreen } from '@screens/infos-volt.screen';
import { VoltClubScreen } from '@screens/volt-club.screen';
import { RecompenseScreen } from '@screens/recompense.screen';
import { AideScreen } from '@screens/aide.screen';
import { MotDePasseOublieScreen } from '@screens/mot-de-passe-oublie.screen';
import {
  DocumentLegalScreen,
  InformationsLegalesScreen,
} from '@screens/informations-legales.screen';

import { BienvenueProfil } from '@components/bienvenue-profil';
import { apiMesRewards, apiMonProfil, apiVersionApp, type MonProfil } from '@lib/api/mobile-api';
import { MiseAJourApp } from '@components/mise-a-jour-app';
import {
  aMontrer,
  ECRANS_SANS_INTERRUPTION,
  PAUSE_COMMANDE_MS,
  RELECTURE_VERSION_MS,
  relanceAutorisee,
  type DecisionVersion,
} from '@lib/version-app';
import { chercherMiseAJourJs, miseAJourJsPrete, relancer, versionNative } from '@lib/mise-a-jour-js';
import { FeteEclairs } from '@components/fete-eclairs';
import { ecrireSoldesVus, gainsAFeter, lireSoldesVus, resumeDesGains } from '@lib/gains-eclairs';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** Les écrans où la feuille de bienvenue attend : on n'interrompt ni une connexion, ni une commande. */
const SANS_BIENVENUE = new Set(['Login', 'MotDePasseOublie', 'FlaixOrder', 'Checkout', 'Recompense']);

/**
 * LA FEUILLE DE BIENVENUE, une fois par compte (06/12/2026) : avatar, genre,
 * année de naissance. Le profil est lu à chaque connexion (et au lancement) ;
 * il recopie aussi le nom affiché et l'avatar dans la copie du téléphone, que
 * l'accueil lit.
 */
/** Toutes les minutes tant que l'app est ouverte : le crédit arrive la minute qui suit la remise. */
const RELECTURE_GAINS_MS = 60_000;

/**
 * LA FÊTE DES ÉCLAIRS (07/12/2026) : quand le solde d'un lieu a monté depuis
 * la dernière fois, l'animation se joue — une fois (`lib/gains-eclairs.ts`).
 * Relu au lancement, au retour au premier plan et chaque minute ; jamais
 * pendant une commande, un paiement ou une récompense (`SANS_BIENVENUE`).
 */
function FeteDesEclairsAuDemarrage({ session, routeName }: { session: string | null; routeName: string | undefined }) {
  const compte = useAuthStore((s) => s.user?.id ?? null);
  const [fete, setFete] = useState<{ eclairs: number; lieu: string | null } | null>(null);
  const enCours = useRef(false);

  const verifier = useCallback(async () => {
    if (!session || !compte || enCours.current) return;
    enCours.current = true;
    try {
      const r = await apiMesRewards();
      const vus = await lireSoldesVus(compte);
      const { gains, memo } = gainsAFeter(
        vus,
        r.lieux.map((l) => ({ venueId: l.venueId, nom: l.nom, eclairs: l.eclairs })),
      );
      await ecrireSoldesVus(compte, memo);
      const resume = resumeDesGains(gains);
      if (resume) {
        setFete((f) => (f ? { eclairs: f.eclairs + resume.eclairs, lieu: f.lieu === resume.lieu ? f.lieu : null } : resume));
      }
    } catch {
      // Sans réseau : la fête attendra la prochaine lecture.
    } finally {
      enCours.current = false;
    }
  }, [session, compte]);

  useEffect(() => {
    setFete(null);
    if (!session || !compte) return;
    void verifier();
    let minuteur: ReturnType<typeof setInterval> | null = setInterval(() => void verifier(), RELECTURE_GAINS_MS);
    const abonnement = AppState.addEventListener('change', (etat) => {
      if (etat === 'active') {
        void verifier();
        if (!minuteur) minuteur = setInterval(() => void verifier(), RELECTURE_GAINS_MS);
      } else if (minuteur) {
        clearInterval(minuteur);
        minuteur = null;
      }
    });
    return () => {
      if (minuteur) clearInterval(minuteur);
      abonnement.remove();
    };
  }, [session, compte, verifier]);

  const fermer = useCallback(() => setFete(null), []);

  return (
    <FeteEclairs
      visible={!!fete && !!routeName && !SANS_BIENVENUE.has(routeName)}
      eclairs={fete?.eclairs ?? 0}
      lieu={fete?.lieu ?? null}
      onFermer={fermer}
    />
  );
}

/**
 * LA VERSION DE L'APP (07/12/2026, Rémi : « je pousse les mises à jour mais
 * les clients ont toujours les anciennes versions ») — deux gardes :
 *  1. la BUILD du store : le serveur dit si elle est encore prise en charge
 *     (`GET /app/version`, réglé dans le back-office, « Version de l'app ») ;
 *     écran bloquant ou proposition (`MiseAJourApp`) ;
 *  2. les MISES À JOUR À DISTANCE : cherchées et téléchargées à chaque retour
 *     au premier plan, appliquées au retour après 10 minutes d'absence — jamais
 *     pendant une commande ou un paiement (`relanceAutorisee`).
 * Jamais sur le web. Sans réseau ou sans réponse du serveur : rien ne bloque.
 */
const CLE_CONSEILLEE_VUE = 'version_app_conseillee_vue';

function VersionAppAuDemarrage({ routeName }: { routeName: string | undefined }) {
  const [decision, setDecision] = useState<DecisionVersion | null>(null);
  const [pauseJusqua, setPauseJusqua] = useState<number | null>(null);
  const [conseilleeVue, setConseilleeVue] = useState<{ version: string; le: number } | null>(null);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const derniereLecture = useRef(0);
  const parti = useRef<number | null>(null);
  const ecran = useRef(routeName);
  ecran.current = routeName;

  const lire = useCallback(async () => {
    const version = versionNative();
    if (!version || Date.now() - derniereLecture.current < RELECTURE_VERSION_MS) return;
    derniereLecture.current = Date.now();
    try {
      setDecision(await apiVersionApp(Platform.OS, version));
    } catch {
      // Serveur muet ou réseau du stade : on ne bloque personne.
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void AsyncStorage.getItem(CLE_CONSEILLEE_VUE)
      .then((t) => {
        if (t) setConseilleeVue(JSON.parse(t) as { version: string; le: number });
      })
      .catch(() => undefined);
    void lire();
    const annuler = apresLeDemarrage(() => void chercherMiseAJourJs());
    const abonnement = AppState.addEventListener('change', (etat) => {
      if (etat === 'background') {
        if (parti.current === null) parti.current = Date.now();
        return;
      }
      if (etat !== 'active') return;
      const absent = parti.current === null ? null : Date.now() - parti.current;
      parti.current = null;
      setMaintenant(Date.now());
      if (relanceAutorisee({ prete: miseAJourJsPrete(), absentDepuisMs: absent, ecran: ecran.current })) {
        void relancer();
        return;
      }
      void lire();
      void chercherMiseAJourJs();
    });
    return () => {
      annuler();
      abonnement.remove();
    };
  }, [lire]);

  // La pause « commande en cours » finie, l'écran revient de lui-même.
  useEffect(() => {
    if (!pauseJusqua) return;
    const t = setTimeout(() => setMaintenant(Date.now()), Math.max(0, pauseJusqua - Date.now()) + 500);
    return () => clearTimeout(t);
  }, [pauseJusqua]);

  const mode = routeName && ECRANS_SANS_INTERRUPTION.has(routeName) ? null : aMontrer(decision, { pauseJusqua, conseilleeVue }, maintenant);

  const plusTard = useCallback(() => {
    const vue = { version: decision?.versionConseillee ?? '', le: Date.now() };
    setConseilleeVue(vue);
    void AsyncStorage.setItem(CLE_CONSEILLEE_VUE, JSON.stringify(vue)).catch(() => undefined);
  }, [decision]);

  const commandeEnCours = useCallback(() => {
    setPauseJusqua(Date.now() + PAUSE_COMMANDE_MS);
    navigateTo('Commandes');
  }, []);

  return <MiseAJourApp mode={mode} message={decision?.message ?? null} onPlusTard={plusTard} onCommandeEnCours={commandeEnCours} />;
}

function BienvenueAuDemarrage({ session, routeName }: { session: string | null; routeName: string | undefined }) {
  const majCompte = useAuthStore((s) => s.majCompte);
  const [profil, setProfil] = useState<MonProfil | null>(null);
  const [aDemander, setADemander] = useState(false);

  useEffect(() => {
    setProfil(null);
    setADemander(false);
    if (!session) return;
    let annule = false;
    apiMonProfil()
      .then((p) => {
        if (annule) return;
        setProfil(p);
        void majCompte({ id: p.id, displayName: p.displayName, avatarId: p.avatarId ?? null });
        if (!p.profilCompleteLe) setADemander(true);
      })
      // Information secondaire : sans réseau, la feuille attendra le prochain lancement.
      .catch(() => undefined);
    return () => {
      annule = true;
    };
  }, [session, majCompte]);

  return (
    <BienvenueProfil
      visible={aDemander && !!routeName && !SANS_BIENVENUE.has(routeName)}
      profil={profil}
      onTermine={(p) => {
        setADemander(false);
        if (p) {
          setProfil(p);
          void majCompte({ id: p.id, displayName: p.displayName, avatarId: p.avatarId ?? null });
        }
      }}
    />
  );
}

// Police d'interface (Inter) par défaut sur tout le texte non stylé.
const RNTextWithDefaults = Text as unknown as { defaultProps?: { style?: unknown } };
RNTextWithDefaults.defaultProps = RNTextWithDefaults.defaultProps ?? {};
RNTextWithDefaults.defaultProps.style = { fontFamily: 'Inter_400Regular' };

function StubScreen({ icon, title, sub }: { icon: string; title: string; sub: string }) {
  return (
    <View style={styles.stub}>
      <MaterialCommunityIcons name={icon as never} size={44} color={THEME.orange} />
      <Text style={styles.stubTitle}>{title}</Text>
      <Text style={styles.stubSub}>{sub}</Text>
    </View>
  );
}

// Écrans indisponibles en prévisualisation web (caméra / événement live).
const QRScannerStub = (_: NativeStackScreenProps<RootStackParamList, 'QRScanner'>) => (
  <StubScreen icon="qrcode-scan" title="Scanner un QR code" sub="La caméra n'est pas disponible dans la prévisualisation web." />
);

/**
 * Liens entrants pris en charge par la navigation elle-meme.
 *
 * `split/:code` est le SEUL a passer par ici, et pour une raison precise : un
 * convive ouvre ce lien dans son NAVIGATEUR, sans avoir installe l'app. Il faut
 * donc que l'adresse web resolve vers un ecran — ce que `useDeepLinks`, branche
 * sur le schema `breakeat://`, ne saurait pas faire.
 *
 * Les autres liens (`order/...`, `join/...`) restent traites a la main : ils
 * declenchent des actions, pas seulement une navigation.
 */
const origineWeb = (): string[] => {
  // `window` n'existe pas en natif, et le tsconfig de l'app ne declare pas le
  // DOM : on le lit via globalThis plutot que d'elargir les types pour trois mots.
  const g = globalThis as { location?: { origin?: string } };
  return g.location?.origin ? [g.location.origin] : [];
};

const LIENS = {
  prefixes: ['breakeat://', ...origineWeb()],
  config: {
    screens: {
      Split: 'split/:code',
      // Le bon envoyé à un proche (1.7.180) : ouvert dans un NAVIGATEUR, sans compte.
      Bon: 'bon/:code',
      // Retour de la page de paiement, sur le WEB. Stripe y renvoie apres le
      // reglement : `/commandes` si la carte est passee, `/panier` sinon.
      // Sans ces deux entrees, le navigateur chargeait bien l'application mais
      // elle s'ouvrait sur l'accueil -- le client venait de payer et ne voyait
      // aucune commande, ce qui ressemble trait pour trait a un echec.
      Commandes: 'commandes',
      Cart: 'panier',
    },
  },
};

export default function AppPreview() {
  const setReady = useAppStore((s) => s.setReady);
  const { rehydrate, isLoading, token, user } = useAuthStore();
  /**
   * LE COMPTE CONNECTÉ, et non le jeton d'accès (audit Codex du 04/12/2026) :
   * le jeton change à chaque renouvellement de session (15 min), et l'effet
   * qui suivait `[token]` se relançait alors en entier — une visite « LOGIN »
   * de plus, les favoris renvoyés, tous les écouteurs recréés. Il ne se relance
   * plus qu'à la connexion, à la déconnexion et au changement de compte (qui
   * réinscrit le jeton push pour le nouveau compte, 1.7.123). `connecte` : une
   * session restaurée sans compte enregistré.
   */
  const session = token ? (user?.id ?? 'connecte') : null;
  const [routeName, setRouteName] = useState<string | undefined>(undefined);
  // Les liens entrants ne sont traites qu'une fois la navigation prete : plus
  // tot, `navigate` n'aurait aucun effet et l'app s'ouvrirait sur l'accueil.
  const [navigationPrete, setNavigationPrete] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Raleway_500Medium,
    Raleway_600SemiBold,
    Raleway_700Bold,
    Raleway_800ExtraBold,
    Oswald_400Regular,
    Oswald_500Medium,
    Oswald_600SemiBold,
    // Le mot VOLT, dessiné par Rémi (07/12/2026) : une linéale étroite, en relief.
    Anton_400Regular,
  });

  useEffect(() => {
    setReady(true);
    void rehydrate();
    // La fréquentation : ce que les commandes ne disent pas. Un club veut
    // savoir combien de monde a regardé, pas seulement combien a payé.
    // APRÈS les lieux, décalée (01/12/2026, `demarrage-decale.ts`).
    return apresLeDemarrage(() => signalerVisite('APP_OPEN'));
  }, [setReady, rehydrate]);

  /**
   * Le jeton push, une fois le client connecté.
   *
   * Rien ne l'enregistrait : `expo-notifications` n'était pas installé, et les
   * campagnes partaient vers ZÉRO appareil — `envoyé à 0 appareil(s)` dans les
   * journaux. Le mécanisme d'envoi marchait ; il n'avait pas de destinataire.
   *
   * Après connexion, et pas avant : le jeton se rattache à un compte, et
   * réclamer la permission à un visiteur anonyme — avant d'avoir quoi que ce
   * soit à lui annoncer — est la façon la plus sûre de se la faire refuser
   * définitivement.
   */
  useEffect(() => {
    // Personne de connecté : un retrait de jeton raté à la déconnexion (réseau
    // coupé) est rejoué, pour que l'appareil ne reçoive plus les annonces de
    // l'ancien compte (BUG-2026-045).
    if (!session) {
      void rejouerRetraitEnAttente();
      return;
    }
    // CE QUI N'EST PAS URGENT PASSE APRÈS LES LIEUX (01/12/2026) : visite,
    // jeton push, favoris et cloche attendent 3 à 6 s, décalés d'un téléphone
    // à l'autre — un stade entier ne les envoie plus à la même seconde.
    const annulerDecale = apresLeDemarrage(() => {
      signalerVisite('LOGIN');
      void enregistrerPush();
      const compteConnecte = useAuthStore.getState().user?.id ?? null;
      void lireFavoris(compteConnecte).then((f) => envoyerFavoris(f, compteConnecte));
      void useNotifStore.getState().rafraichir();
    });
    // Un jeton renouvelé par le système pendant que l'app reste ouverte
    // rejoint le serveur aussitôt (BUG-2026-048).
    const arreterRenouvellement = ecouterRenouvellementJeton();
    // Les favoris posés AVANT la connexion : sans cet envoi, ils n'atteindraient
    // le serveur qu'au prochain cœur touché, et les campagnes de ces lieux
    // passeraient à côté du client.

    // Le compte de la cloche : lu une fois à la connexion — une annonce a pu
    // arriver téléphone éteint — puis tenu à jour par les push reçus app
    // ouverte, sinon la pastille n'apparaîtrait qu'au prochain retour sur
    // l'accueil, après une bannière déjà oubliée. (Lu dans `apresLeDemarrage`.)
    const arreterPush = ecouterPush(() => useNotifStore.getState().pushReceived());

    // Trois relectures de plus, parce que le push ne suffit pas :
    //  - au RETOUR au premier plan : une annonce arrivée application fermée ne
    //    déclenche aucun écouteur, et la cloche restait muette jusqu'à ce que
    //    le client repasse par l'accueil ;
    //  - toutes les cinq minutes application ouverte, pour le client qui a
    //    REFUSÉ les notifications système : aucun push ne lui parviendra
    //    jamais, la cloche est son seul signal ;
    //  - à l'ouverture d'une notification touchée, quel qu'en soit le type.
    const auPremierPlan = AppState.addEventListener('change', (etat) => {
      if (etat === 'active') void useNotifStore.getState().rafraichir();
    });
    const battement = setInterval(() => {
      if (AppState.currentState === 'active') void useNotifStore.getState().rafraichir();
    }, 5 * 60_000);

    // « Produit manquant » et « Ta commande est prête » (11/11) : toucher la
    // notification mène à « Mes commandes ». La navigation peut ne pas être
    // prête au démarrage à froid.
    const arreterOuvertures = ecouterOuvertures((data) => {
      // Le client vient de toucher une annonce : le compte a changé.
      void useNotifStore.getState().rafraichir();
      // « Note ta commande » d'une commande Flaix (26/11/2026) : la feuille de
      // note s'ouvre d'elle-même sur « Mes commandes ».
      // Une CAMPAGNE (audit Codex du 26/11/2026) : la cloche, où elle est archivée.
      if (data.type === 'campagne') {
        const cloche = () => navigationRef.navigate('Notifications');
        if (navigationRef.isReady()) cloche();
        else setTimeout(() => navigationRef.isReady() && cloche(), 800);
        return;
      }
      if (data.type === 'noter_commande' && typeof data.jeton === 'string') {
        useSuiviStore.getState().demanderNote(data.jeton);
      } else if (data.type !== 'missing_items' && data.type !== 'order_ready') {
        return;
      }
      const ouvrir = () => navigationRef.navigate('Commandes');
      if (navigationRef.isReady()) ouvrir();
      else setTimeout(() => navigationRef.isReady() && ouvrir(), 800);
    });

    return () => {
      annulerDecale();
      arreterPush();
      arreterOuvertures();
      arreterRenouvellement();
      auPremierPlan.remove();
      clearInterval(battement);
    };
  }, [session]);

  // « Je suis arrive » depuis l'ecran verrouille, et appui sur la Live Activity.
  useDeepLinks(navigationPrete);

  // Ne pas rester bloqué sur écran blanc si une police échoue à charger.
  if (!fontsLoaded && !fontError) return null;
  if (isLoading) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer
          ref={navigationRef}
          linking={LIENS}
          onReady={() => {
            setRouteName(navigationRef.getCurrentRoute()?.name);
            setNavigationPrete(true);
          }}
          onStateChange={() => setRouteName(navigationRef.getCurrentRoute()?.name)}
        >
          <View style={{ flex: 1, backgroundColor: THEME.bg }}>
            <Stack.Navigator
              initialRouteName={token ? 'Lieux' : 'Login'}
              screenOptions={{ headerShown: false, contentStyle: { backgroundColor: THEME.bg } }}
            >
              {/* Destinations principales (barre du bas) */}
              <Stack.Screen name="Lieux" component={VenueDiscoveryScreen} />
              <Stack.Screen name="Commandes" component={OrderHistoryScreen} />
              <Stack.Screen name="Cart" component={CartScreen} />
              <Stack.Screen name="Profile" component={ProfileScreen} />
              <Stack.Screen name="Partners" component={PartnersScreen} />
              <Stack.Screen name="Aide" component={AideScreen} />
              <Stack.Screen
                name="InformationsLegales"
                component={InformationsLegalesScreen}
              />
              <Stack.Screen name="DocumentLegal" component={DocumentLegalScreen} />

              {/* Auth */}
              <Stack.Screen name="Login" component={LoginScreen} options={{ presentation: 'modal' }} />
              {/* « Mot de passe oublie » — le lien de l'ecran de connexion menait a
                  une alerte « a venir ». Le parcours existe desormais : un code a
                  six chiffres par courriel, et pas un lien — un lien devrait
                  rouvrir l'app depuis une messagerie. */}
              <Stack.Screen name="MotDePasseOublie" component={MotDePasseOublieScreen} />

              {/* Flux de commande (réels, web-safe) */}
              <Stack.Screen name="FlaixOrder" component={FlaixOrderScreen} />
              <Stack.Screen name="SupplierCatalog" component={SupplierCatalogScreen} />
              <Stack.Screen name="SlotSelector" component={SlotSelectorScreen} />
              <Stack.Screen name="Checkout" component={CheckoutScreen} />
              <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
              <Stack.Screen name="Split" component={SplitScreen} />
              <Stack.Screen name="Bon" component={BonScreen} />

              {/* Stubs (caméra / événement live) */}
              <Stack.Screen name="EventHome" component={EventHomeScreen} />
              <Stack.Screen name="Saison" component={SaisonScreen} />
              <Stack.Screen name="RewardsLieu" component={RewardsLieuScreen} />
              <Stack.Screen name="MesRewards" component={MesRewardsScreen} />
              <Stack.Screen name="InfosVolt" component={InfosVoltScreen} />
              <Stack.Screen name="VoltClub" component={VoltClubScreen} />
              <Stack.Screen name="Recompense" component={RecompenseScreen} />
              <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
              <Stack.Screen name="SuiviFlaix" component={SuiviFlaixScreen} />
              <Stack.Screen name="Notifications" component={NotificationsScreen} />
              <Stack.Screen name="QRScanner" component={QRScannerStub} />
            </Stack.Navigator>

            {/* Barre du bas persistante — au-dessus de tous les écrans */}
            <AppBottomBar currentRoute={routeName} />
            <BienvenueAuDemarrage session={session} routeName={routeName} />
            <FeteDesEclairsAuDemarrage session={session} routeName={routeName} />
            <VersionAppAuDemarrage routeName={routeName} />
          </View>
        </NavigationContainer>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  stub: {
    flex: 1,
    backgroundColor: THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
  },
  stubTitle: { color: THEME.ink, fontSize: 18, fontFamily: FONT.bold, marginTop: 6 },
  stubSub: { color: THEME.inkSoft, fontSize: 14, textAlign: 'center', lineHeight: 20, fontFamily: FONT.regular },
});
