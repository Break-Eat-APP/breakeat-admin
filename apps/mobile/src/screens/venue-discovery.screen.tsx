import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import { useUserLocation } from '@lib/hooks/use-user-location';
import { useNotifStore } from '@store/notif.store';
import { useAuthStore } from '@store/auth.store';
import { useGardeCompte } from '@lib/garde-compte';
import {
  apiEvenementsANePasManquer,
  apiGetPublicVenue,
  apiMesRewards,
  apiSearchVenues,
  type EvenementANePasManquer,
  type PublicVenue,
} from '@lib/api/mobile-api';
import { ecrireFavoris, lireFavoris } from '@lib/favoris';
import { creerDerniereRequete } from '@lib/derniere-requete';
import { ecrireLieuxRecents, lireLieuxRecents } from '@lib/lieux-recents';
import { chargerFiche } from '@lib/lieu-en-memoire';
import { apresUnInstant } from '@lib/demarrage-decale';
import { dateEtHeure, titreEvenement } from '@lib/libelle-evenement';
import { VignetteEvenement } from '@components/vignette-evenement';
import { AvatarClient } from '@components/avatar-client';
import { initialesClient } from '@lib/initiales-client';
import { montrerEclairDuProfil } from '@lib/rewards';
import { showAlert } from '@lib/alert';
import { ouvertALaCommande, quandLaCommandeOuvre } from '@lib/ouverture-lieu';
import { cadrageDeLaPhoto, visuelDeLieu } from '@lib/visuel-lieu';
import { useRatioImage } from '@lib/hooks/use-ratio-image';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { BuvettePlanViewer } from '@components/buvette-plan-viewer';
import { THEME, shadowCard, HEAD } from '@lib/theme';

const LOGO_FULL_WHITE = require('../../assets/logo-full-white.png');

type Nav = NativeStackNavigationProp<RootStackParamList>;

const NO_OUTLINE = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as TextStyle | null;

// Un favori retient les DEUX visuels : la tuile montre le logo, mais si le
// club n'en a pas, c'est la photo qui prend le relais (voir `visuelDeLieu`).
type Fav = { id: string; name: string; photoUrl: string | null; imageUrl: string | null };
/**
 * « À NE PAS MANQUER » — enfin branchée, le 06/11/2026.
 *
 * Cette section a longtemps affiché trois événements ÉCRITS EN DUR, avec des
 * photos tirées d'un service d'images aléatoires. Ils ressemblaient à de vrais
 * matchs, n'existaient dans aucune base, et aucun club ne pouvait les
 * corriger. On les a retirés, et la section est restée VIDE — mieux vaut une
 * section vide qui dit la vérité qu'une fausse programmation crédible.
 *
 * Elle montre désormais ce que les clubs saisissent vraiment, pris dans les
 * LIEUX FAVORIS du client. La répartition (un favori → trois événements, deux
 * → deux chacun, trois et plus → un chacun) est calculée par le serveur :
 * `backend/src/common/helpers/a-ne-pas-manquer.ts`. L'app affiche ce qu'elle
 * reçoit, dans l'ordre reçu.
 *
 * Le titre a changé avec elle : « À venir » décrivait un contenu, « À ne pas
 * manquer » dit pourquoi on le regarde.
 */

export function VenueDiscoveryScreen() {
  // Espace sous le contenu : la barre flottante ne doit rien recouvrir.
  // Calcule a l'execution car il depend de la zone sure de l'appareil.
  const espaceBas = useBottomBarSpace();
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { rafraichir } = useNotifStore();
  const { coords, status: locStatus, optedOut, request: requestLocation } = useUserLocation();
  /**
   * LA POSITION N'EST PAS ENCORE CONNUE (01/12/2026, Rémi : « un petit temps
   * d'affichage des lieux »). Sans elle, le serveur rend une liste VIDE — qui
   * effaçait la copie locale à peine montrée, avant que la vraie arrive.
   */
  const positionEnAttente = !coords && !optedOut && (locStatus === 'idle' || locStatus === 'requesting');
  const [query, setQuery] = useState('');
  const [planUrl, setPlanUrl] = useState<string | null>(null);
  const [planTitle, setPlanTitle] = useState('Plan des buvettes');

  // Lieux réels (API), rechargés quand la recherche ou la position changent.
  const [venues, setVenues] = useState<PublicVenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Favoris pilotés par le cœur, et GARDÉS d'une ouverture à l'autre.
   *
   * Ils ne vivaient que dans cet état : tout disparaissait à la fermeture de
   * l'app. Tant que rien ne les lisait, la perte ne se voyait pas. Depuis que
   * « À ne pas manquer » en dépend, une section vide à chaque lancement
   * aurait fait passer la fonction pour cassée.
   */
  const [favorites, setFavorites] = useState<Fav[]>([]);
  const [favorisLus, setFavorisLus] = useState(false);
  const [aNePasManquer, setANePasManquer] = useState<EvenementANePasManquer[]>([]);

  // Les copies locales sont rangées PAR COMPTE (audit Codex du 01/12/2026) :
  // elles peuvent contenir des lieux et des matchs de groupe privés.
  const compte = useAuthStore((s) => s.user?.id ?? null);
  // L'AVATAR DU BANDEAU (05/12/2026, Rémi) : un client connecté voit ses
  // initiales — la silhouette vide laissait croire qu'il ne l'était pas.
  const initiales = useAuthStore((s) => (s.token && s.user ? initialesClient(s.user) : null));
  // L'avatar choisi (06/12/2026) passe avant les initiales.
  const avatarId = useAuthStore((s) => (s.token ? (s.user?.avatarId ?? null) : null));
  const connecte = useAuthStore((s) => !!s.token);
  // L'ÉCLAIR À CÔTÉ DU PROFIL (Rewards, 05/12/2026, ADR-0021) : il ouvre les
  // lieux où le client a des Éclairs. Montré seulement si un lieu a ouvert
  // son programme — sinon ce serait un bouton vers une page vide.
  const [programmesOuverts, setProgrammesOuverts] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!connecte) {
        setProgrammesOuverts(null);
        return;
      }
      let actif = true;
      apiMesRewards()
        .then((r) => actif && setProgrammesOuverts(r.programmesOuverts))
        .catch(() => undefined);
      return () => {
        actif = false;
      };
    }, [connecte, compte]),
  );
  const serveurAReponduRef = useRef(false);
  const prepareRef = useRef(false);

  // CHANGER DE COMPTE = NOUVELLE SESSION POUR L'ÉCRAN (relecture Codex de
  // 1.7.118) : ce que montrait le compte précédent (lieux et matchs de ses
  // groupes privés) disparaît AVANT l'affichage, et chaque réponse vérifie
  // qu'elle appartient encore au compte courant — voir `lib/garde-compte.ts`.
  const { estToujours, compteCourant } = useGardeCompte(compte, () => {
    serveurAReponduRef.current = false;
    prepareRef.current = false;
    setVenues([]);
    setANePasManquer([]);
    setLoading(true);
    // Les favoris sont rangés PAR COMPTE (décision de Rémi, 01/12/2026) :
    // ceux du compte précédent partent de l'écran, ceux du nouveau se relisent.
    setFavorites([]);
    setFavorisLus(false);
  });

  // LA COPIE LOCALE D'ABORD (01/12/2026) : les lieux de la dernière fois,
  // montrés tout de suite, tant que le serveur n'a pas répondu.
  useEffect(() => {
    const depart = compte;
    void lireLieuxRecents(depart).then((copie) => {
      if (!copie || !estToujours(depart) || serveurAReponduRef.current) return;
      setVenues((cur) => (cur.length === 0 ? copie : cur));
    });
  }, [compte, estToujours]);

  useEffect(() => {
    const depart = compte;
    void lireFavoris(depart).then((f) => {
      // Un autre compte s'est connecté pendant la lecture : ses favoris à lui
      // sont relus par l'effet suivant, ceux-ci ne s'affichent pas.
      if (!estToujours(depart)) return;
      // FUSION, et pas remplacement : un cœur touché pendant les quelques
      // centaines de millisecondes de la lecture était écrasé par elle
      // (audit du 09/11, constat 4). Les gestes déjà faits passent après.
      setFavorites((cur) => {
        const deja = new Set(cur.map((x) => x.id));
        return [...f.filter((x) => !deja.has(x.id)), ...cur];
      });
      // Le drapeau évite d'ÉCRASER le stockage par la liste vide du premier
      // rendu : sans lui, l'effet d'enregistrement partirait avant la
      // lecture et effacerait les favoris à chaque lancement.
      setFavorisLus(true);
    });
  }, [compte, estToujours]);

  useEffect(() => {
    if (!favorisLus) return;
    // Le compte COURANT, lu au moment d'écrire : au changement de compte,
    // `favorisLus` repasse à faux avant tout rendu, la liste du compte
    // précédent n'est donc jamais écrite sous le nouveau.
    void ecrireFavoris(favorites, compteCourant());
  }, [favorites, favorisLus, compteCourant]);

  const isFav = (id: string) => favorites.some((f) => f.id === id);
  const toggleFav = (fav: Fav) =>
    setFavorites((cur) =>
      cur.some((f) => f.id === fav.id) ? cur.filter((f) => f.id !== fav.id) : [...cur, fav],
    );

  /**
   * LES ÉVÉNEMENTS À NE PAS MANQUER, redemandés quand les favoris changent.
   *
   * Dépend des IDENTIFIANTS, pas du tableau : renommer un lieu ou changer sa
   * photo ne change pas sa programmation, et relancer une requête pour cela
   * serait du réseau dépensé pour rien.
   */
  const clefFavoris = favorites.map((f) => f.id).join(',');
  useEffect(() => {
    if (!favorisLus) return;
    // Aucun favori : le serveur rendrait une liste vide. On ne l'appelle pas —
    // une requête de moins à chaque ouverture, pour la plupart des clients,
    // et au coup d'envoi elles se comptent par milliers.
    if (!clefFavoris) {
      setANePasManquer([]);
      return;
    }
    let vivant = true;
    void apiEvenementsANePasManquer(clefFavoris.split(','))
      .then((e) => {
        // L'écran a pu changer de favoris (ou de compte) pendant
        // l'aller-retour : une réponse en retard écraserait la bonne.
        if (vivant) setANePasManquer(e);
      })
      .catch((e: unknown) => {
        // Une section d'accueil qui échoue ne doit rien casser : elle reste
        // vide, et le reste de l'écran fonctionne.
        console.warn('« À ne pas manquer » indisponible :', e);
        if (vivant) setANePasManquer([]);
      });
    return () => {
      vivant = false;
    };
    // Le compte en dépend aussi : les matchs privés d'un groupe n'y figurent
    // que pour ses membres.
  }, [clefFavoris, favorisLus, compte]);

  const openPlan = (name: string, url: string) => {
    setPlanTitle(`Buvettes · ${name}`);
    setPlanUrl(url);
  };

  const granted = locStatus === 'granted';

  // Seule la DERNIÈRE recherche s'affiche (`derniere-requete.ts`, 30/11/2026) :
  // la réponse d'une recherche plus ancienne, arrivée en retard, est ignorée.
  const requetes = useRef(creerDerniereRequete()).current;
  useEffect(() => () => requetes.abandonner(), [requetes]);

  /**
   * Prépare la fiche d'un lieu (saison, blasons) AVANT d'y aller : dès que le
   * doigt se pose, la requête part — voir `lib/lieu-en-memoire.ts`. Sans
   * position ici : la distance de la fiche sert peu, et la position du
   * premier chargement suffit.
   */
  const preparerFiche = useCallback(
    (id: string) => {
      chargerFiche(id, undefined, compteCourant(), apiGetPublicVenue, Image.prefetch).catch(() => undefined);
    },
    [compteCourant],
  );

  const loadVenues = useCallback(
    async (q: string, lat?: number, lng?: number) => {
      const r = requetes.lancer();
      // Le compte qui LANCE la lecture : la réponse n'est gardée que pour lui.
      const depart = compteCourant();
      setLoading(true);
      setError(null);
      try {
        const lus = await apiSearchVenues({ q: q || undefined, lat, lng, radiusKm: 10 }, r.signal);
        if (r.estCourante() && estToujours(depart)) {
          serveurAReponduRef.current = true;
          setVenues(lus);
          // Seule la liste « près de toi » est gardée pour la prochaine fois.
          if (!q && lat !== undefined && lng !== undefined) {
            void ecrireLieuxRecents(lus, depart);
            // Le lieu où l'on se TROUVE (le stade) est presque toujours celui
            // qu'on va ouvrir : sa fiche et ses blasons se préparent, une fois,
            // 0,3 à 1,5 s après la liste, à un instant tiré au hasard (avant,
            // 3 à 6 s : un toucher rapide la devançait — retour Codex du 01/12).
            const ici = lus[0];
            if (ici && ici.distanceKm !== null && ici.distanceKm <= 2 && !prepareRef.current) {
              prepareRef.current = true;
              apresUnInstant(() => preparerFiche(ici.id));
            }
          }
        }
      } catch (e: unknown) {
        // Annulée par une recherche plus récente, écran quitté ou compte
        // changé : rien à dire.
        if (!r.estCourante() || !estToujours(depart)) return;
        // Détail en console pour le debug ; message clair et neutre à l'écran.
        console.warn('apiSearchVenues a échoué:', e);
        setError('Impossible de charger les lieux pour le moment. Réessaie plus tard.');
      } finally {
        if (r.estCourante() && estToujours(depart)) setLoading(false);
      }
    },
    [requetes, preparerFiche, compteCourant, estToujours],
  );

  // Position demandée au montage (silencieux).
  useEffect(() => {
    requestLocation({ silent: true });
  }, [requestLocation]);

  // Recherche débouncée + rechargement quand la position arrive.
  // Sans recherche : on attend la position (la copie locale reste à l'écran),
  // puis on part SANS délai — les 300 ms ne servent qu'à la frappe.
  useEffect(() => {
    const q = query.trim();
    if (!q && positionEnAttente) return;
    const t = setTimeout(() => {
      void loadVenues(q, coords?.lat, coords?.lng);
    }, q ? 300 : 0);
    return () => clearTimeout(t);
    // Un autre compte relance la lecture : la liste dépend de ses groupes.
  }, [query, coords, loadVenues, positionEnAttente, compte]);

  /**
   * TOUCHER UN LIEU MÈNE À SA SAISON — plus directement à la commande.
   *
   * Avant, ce geste envoyait droit chez Flaix. On quittait donc Break Eat
   * sans savoir contre qui on jouait, ni même qu'un match avait lieu — et
   * un lieu dont la commande ouvrait plus tard n'avait qu'une alerte
   * « pas encore ouvert » à offrir, sans dire ce qui venait.
   *
   * Tout ce qui décidait du chemin — le lien Flaix du jour, l'identité à
   * glisser dedans, l'événement actif — vit maintenant dans l'écran de la
   * saison, derrière SON bouton « Commander ». Une seule porte, un seul
   * endroit à vérifier le jour où Flaix change quelque chose.
   *
   * L'écran de la saison RELIT le lieu au serveur : la liste d'ici peut
   * avoir quelques minutes, et la case ouverte change avec l'horloge.
   */
  const openVenue = (v: PublicVenue) => {
    navigation.navigate('Saison', { venueId: v.id, venueName: v.name });
  };

  /**
   * OUVRIR UN LIEU FAVORI.
   *
   * La tuile d'un favori ne menait nulle part : on n'avait sous la main qu'un
   * nom et une image, et rien de ce qui décide de ce qui s'ouvre — le lien
   * Flaix du jour, l'heure d'ouverture, l'événement en cours.
   *
   * Deux cas, et un seul comportement visible :
   *
   *  · le lieu est DANS les résultats du moment — on le connaît déjà, on
   *    ouvre sans attendre ;
   *  · il n'y est pas (hors rayon, ou masqué par une recherche en cours) — on
   *    le relit au serveur. C'est le cas courant d'un favori : on ne l'ajoute
   *    pas à ses favoris pour le chercher à nouveau chaque fois.
   *
   * `ouverture` retient l'identifiant en cours : sans lui, deux touches
   * rapides lanceraient deux lectures, et la seconde réponse écraserait la
   * première — on ouvrirait le mauvais lieu.
   */
  const [ouverture, setOuverture] = useState<string | null>(null);
  const openFavori = (fav: Fav) => {
    const vivant = venues.find((x) => x.id === fav.id);
    if (vivant) {
      openVenue(vivant);
      return;
    }
    if (ouverture) return;
    setOuverture(fav.id);
    void (async () => {
      try {
        const v = await apiGetPublicVenue(
          fav.id,
          coords ?? undefined,
        );
        openVenue(v);
      } catch (e: unknown) {
        console.warn('apiGetPublicVenue a échoué:', e);
        // Le lieu peut avoir été retiré, ou le club suspendu : le favori
        // pointe alors dans le vide. On le dit, plutôt que de ne rien faire —
        // c'est exactement le silence qu'on vient de corriger.
        showAlert(
          'Lieu indisponible',
          `${fav.name} n'est plus accessible pour le moment. Réessaie plus tard.`,
        );
      } finally {
        setOuverture(null);
      }
    })();
  };

  // Le compte se relit a chaque retour sur l'accueil : une notification peut
  // etre arrivee telephone eteint, ou avoir ete lue depuis un autre appareil.
  useFocusEffect(
    useCallback(() => {
      void rafraichir();
    }, [rafraichir]),
  );

  return (
    <View style={styles.root}>
      {/*
        LE BANDEAU PORTE LA RECHERCHE.

        Elle flottait en dessous, sur le blanc : le bandeau ne contenait que
        le logo et occupait un cinquième de l'écran pour rien. Rentrée
        dedans, elle rend la tête utile et le contenu commence plus haut.
      */}
      <View style={[styles.band, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerRow}>
          <Image source={LOGO_FULL_WHITE} style={styles.lockup} resizeMode="contain" />
          <View style={styles.headerActions}>
            {montrerEclairDuProfil(connecte, programmesOuverts) ? (
              <Pressable
                onPress={() => navigation.navigate('MesRewards')}
                hitSlop={8}
                style={styles.eclair}
                accessibilityRole="button"
                accessibilityLabel="Mes Éclairs"
              >
                <Ionicons name="flash" size={26} color="#fff" style={styles.eclairIcone} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => navigation.navigate('Profile')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Mon profil"
            >
              <AvatarClient initiales={initiales} avatarId={avatarId} taille={38} variante="blanc" />
            </Pressable>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={19} color={THEME.grey} />
          <TextInput
            style={[styles.searchInput, NO_OUTLINE]}
            placeholder="Rechercher une ville, un lieu ou un club…"
            placeholderTextColor={THEME.grey}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {/* Le viseur se détache sur un rond teinté : sur fond blanc dans
              l'orange, une icône nue se perdait. */}
          <Pressable onPress={() => requestLocation()} hitSlop={10} style={styles.viseur}>
            <Ionicons name="locate" size={19} color={granted ? THEME.orange : THEME.inkSoft} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: espaceBas }]} showsVerticalScrollIndicator={false}>


        {/* Invite géolocalisation (si désactivée) */}
        {!granted && (
          <View style={[styles.geoBanner, shadowCard]}>
            <View style={styles.geoIcon}>
              <Ionicons name="location" size={22} color={THEME.orange} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.geoTitle}>Active ta position</Text>
              <Text style={styles.geoSub}>Pour découvrir les événements près de chez toi.</Text>
            </View>
            <Pressable style={styles.geoBtn} onPress={() => requestLocation()}>
              <Ionicons name="navigate" size={14} color="#fff" />
              <Text style={styles.geoBtnText}>Activer</Text>
            </Pressable>
          </View>
        )}

        {/* 1. Lieux près de chez vous (données réelles — GET /public/venues) */}
        <SectionHeader icon="location" title="Lieux près de toi" />
        {/* Une liste déjà à l'écran (copie locale, ou résultat précédent) reste
            visible pendant le chargement — et même si le réseau échoue. */}
        {loading && venues.length === 0 ? (
          <View style={styles.sectionLoading}>
            <ActivityIndicator color={THEME.orange} />
          </View>
        ) : error && venues.length === 0 ? (
          <EmptyHint icon="cloud-offline-outline" text={error} />
        ) : venues.length === 0 ? (
          <EmptyHint
            icon="location-outline"
            text={
              query.trim()
                ? 'Aucun lieu ne correspond à ta recherche.'
                : granted
                  ? 'Aucun lieu à moins de 10 km. Cherche un club par son nom.'
                  : // Sans position, l'app n'a RIEN cherché : annoncer « aucun
                    // lieu près de toi » laisserait croire qu'elle a regardé.
                    'Active ta position, ou cherche un club par son nom.'
            }
          />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
            {venues.map((v) => {
              const plan = v.buvettePlanUrl;
              const open = ouvertALaCommande(v);
              const visuel = visuelDeLieu(v);
              // « Ouvre à 18:00 » fait revenir le client ; « Bientôt » ne dit
              // rien. On ne perd l'heure que quand la distance la remplace.
              const ouvreA = quandLaCommandeOuvre(v);
              const status =
                v.distanceKm != null
                  ? `${v.distanceKm.toFixed(1).replace('.', ',')} km`
                  : open
                    ? 'Ouvert'
                    : ouvreA
                      ? `Ouvre ${ouvreA}`
                      : 'Bientôt';
              return (
                <Pressable
                  key={v.id}
                  style={[styles.nearbyCard, shadowCard]}
                  onPressIn={() => preparerFiche(v.id)}
                  onPress={() => openVenue(v)}
                >
                  {/* La photo porte la carte : elle occupe les deux tiers. */}
                  <View style={styles.cardPhoto}>
                    {visuel.type === 'image' ? (
                      <ImageDeCarte uri={visuel.uri} cadrage={visuel.cadrage} />
                    ) : (
                      <Text style={styles.logoFallback}>{visuel.lettre}</Text>
                    )}

                    {/* Distance et cœur POSÉS sur la photo : ils ne volent
                        plus de place au nom, et se lisent d'un coup d'œil. */}
                    <View style={styles.badgeDistance}>
                      <Ionicons
                        name={v.distanceKm != null ? 'navigate' : 'time-outline'}
                        size={12}
                        color="#fff"
                      />
                      <Text style={styles.badgeDistanceText} numberOfLines={1}>{status}</Text>
                    </View>
                    <Pressable
                      onPress={() =>
                        toggleFav({
                          id: v.id,
                          name: v.name,
                          photoUrl: v.photoUrl,
                          imageUrl: v.imageUrl,
                        })
                      }
                      hitSlop={10}
                      style={styles.badgeCoeur}
                      accessibilityLabel={isFav(v.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    >
                      <Ionicons
                        name={isFav(v.id) ? 'heart' : 'heart-outline'}
                        size={18}
                        color={isFav(v.id) ? THEME.orange : '#fff'}
                      />
                    </Pressable>
                  </View>

                  <View style={styles.cardPied}>
                    <View style={styles.cardTextes}>
                      <Text style={styles.cardNom} numberOfLines={1}>{v.name}</Text>
                      <View style={styles.cardLieuRow}>
                        <Ionicons name="location" size={13} color={THEME.inkSoft} />
                        <Text style={styles.cardAdresse} numberOfLines={1}>{v.address}</Text>
                      </View>
                    </View>
                    <View style={styles.cardFleche}>
                      <Ionicons name="chevron-forward" size={18} color={THEME.orange} />
                    </View>
                  </View>

                  {/*
                    LE PLAN DES BUVETTES — un bouton NOMMÉ.

                    C'était une pastille ronde avec une carte dessinée dedans,
                    coincée entre l'adresse et la flèche. Personne ne devine
                    qu'une icône de carte mène au plan du stade, et elle se
                    confondait avec la flèche voisine, de même taille et de
                    même couleur.

                    Il n'apparaît que si le club a DÉPOSÉ un plan
                    (`buvettePlanUrl`) : un bouton qui ouvrirait une page vide
                    vaut moins que pas de bouton.

                    `stopPropagation` : la carte entière ouvre la commande.
                    Sans cela, toucher le plan déclencherait aussi le parcours
                    d'achat derrière lui.
                  */}
                  {plan ? (
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        openPlan(v.name, plan);
                      }}
                      style={({ pressed }) => [styles.cardPlanCta, pressed && styles.cardPlanPressee]}
                      accessibilityRole="button"
                      accessibilityLabel={`Voir le plan des buvettes de ${v.name}`}
                    >
                      <Ionicons name="map" size={15} color="#fff" />
                      <Text style={styles.cardPlanTexte}>Plan buvette</Text>
                    </Pressable>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* 2. Vos lieux favoris */}
        <SectionHeader icon="star" title="Tes lieux favoris" />
        {favorites.length === 0 ? (
          <EmptyHint icon="heart-outline" text="Touche le cœur d'un lieu pour l'ajouter à tes favoris." />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
            {favorites.map((v) => {
              // LA PHOTO D'UN FAVORI NE SE FIGE PAS.
              //
              // Le favori garde une copie du visuel au moment où on l'ajoute.
              // Si le club change sa photo ensuite, la tuile montrait encore
              // l'ancienne — vu à l'écran le 16/10. On relit donc le lieu VIVANT
              // quand il est dans la liste du moment, et on ne retombe sur la
              // copie que pour un favori hors résultats.
              const vivant = venues.find((x) => x.id === v.id);
              // Dans 56 px, un écusson se reconnaît ; un bout de pelouse
              // recadré, non. D'où l'ordre inversé par rapport à la carte.
              const visuel = visuelDeLieu(vivant ?? v, 'logo');
              return (
              <Pressable
                key={v.id}
                style={[styles.favCard, shadowCard, ouverture === v.id && styles.favCardOuvre]}
                onPressIn={() => preparerFiche(v.id)}
                onPress={() => openFavori(v)}
                accessibilityRole="button"
                accessibilityLabel={`Ouvrir ${v.name}`}
              >
                {/*
                  LE LOGO SANS CADRE (demande de Rémi, 10/11). Le carré blanc
                  bordé rétrécissait l'écusson et entourait une photo de blanc.
                  Un logo se pose tel quel, quelle que soit sa forme : la tuile
                  est blanche, le fond d'un logo s'y fond. Une PHOTO, elle, a
                  besoin d'une forme — un rond qu'elle remplit entièrement,
                  comme le logo du bandeau de l'écran du lieu.
                */}
                {visuel.type === 'image' ? (
                  <ImageDeFavori uri={visuel.uri} cadrage={visuel.cadrage} nom={v.name} />
                ) : (
                  <View style={[styles.favLogo, styles.favLogoRond]}>
                    <Text style={styles.favLogoFallback}>{visuel.lettre}</Text>
                  </View>
                )}
                <Text style={styles.favName} numberOfLines={2}>{v.name}</Text>
                {/* Le cœur garde son propre geste : retirer un favori ne doit
                    pas ouvrir le lieu au passage. */}
                <Pressable onPress={() => toggleFav(v)} hitSlop={8}>
                  <Ionicons name="heart" size={18} color={THEME.orange} />
                </Pressable>
              </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* 3. À ne pas manquer */}
        <SectionHeader icon="flame" title="À ne pas manquer" />
        {aNePasManquer.length === 0 ? (
          <EmptyHint
            icon="calendar-outline"
            text={
              favorites.length === 0
                ? "Ajoute des lieux en favoris pour voir leurs événements à venir."
                : "Rien de programmé pour l'instant dans tes lieux favoris."
            }
          />
        ) : (
          <View style={[styles.upcomingCard, shadowCard]}>
            {aNePasManquer.map((e, i) => (
              <View key={e.id}>
                {i > 0 && <View style={styles.divider} />}
                <Pressable
                  style={({ pressed }) => [styles.upRow, pressed && styles.pressed]}
                  onPressIn={() => preparerFiche(e.venueId)}
                  onPress={() =>
                    navigation.navigate('Saison', { venueId: e.venueId, venueName: e.venueName })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${titreEvenement(e)}, ${e.venueName}`}
                >
                  {/* La MÊME vignette que le calendrier de saison : rond pour
                      un blason, portrait pour une affiche de concert. Deux
                      écrans qui dessinent la même chose doivent la dessiner
                      avec le même composant. */}
                  <VignetteEvenement evenement={e} taille={54} sansRond />
                  <View style={styles.upInfo}>
                    {/* DEUX LIGNES, parce que le titre porte desormais le nom
                        ET l'adversaire. « Match de gala – Dragons de Rouen » ne
                        tient pas sur 375 pixels : sur une seule ligne, c'est
                        justement l'adversaire qu'on venait d'ajouter qui se
                        fait couper. La ligne ne grandit que quand il le faut. */}
                    <Text style={styles.upTitle} numberOfLines={2}>
                      {titreEvenement(e)}
                    </Text>
                    <View style={styles.upMetaRow}>
                      <Ionicons name="calendar-outline" size={12} color={THEME.inkSoft} />
                      <Text style={styles.upMeta} numberOfLines={1}>
                        {dateEtHeure(e.startAt)}
                      </Text>
                    </View>
                    {/* LE LIEU EN ORANGE (Rémi, 30/11/2026, proposition A : « j'ai
                        du mal à le lire »). L'orange FONCÉ de la marque : lisible
                        sur blanc (4,6:1), l'orange vif ne l'est pas (3,6:1). */}
                    <View style={styles.upMetaRow}>
                      <Ionicons name="location" size={13} color={THEME.orangeDark} />
                      <Text style={styles.upLieu} numberOfLines={1}>
                        {e.venueName}
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={THEME.grey} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <BuvettePlanViewer
        visible={planUrl !== null}
        url={planUrl}
        title={planTitle}
        onClose={() => setPlanUrl(null)}
      />
    </View>
  );
}

function EmptyHint({
  icon,
  text,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  text: string;
}) {
  return (
    <View style={styles.emptyHint}>
      <Ionicons name={icon} size={18} color={THEME.grey} />
      <Text style={styles.emptyHintText}>{text}</Text>
    </View>
  );
}

function SectionHeader({
  icon,
  title,
  action,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  action?: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <Ionicons name={icon} size={18} color={THEME.orange} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {action ? <Text style={styles.sectionAction}>{action} ›</Text> : null}
    </View>
  );
}

/** La carte « près de toi » : 256 × 168 (largeur 272, marge 8 de chaque côté). */
const RATIO_PHOTO_CARTE = 256 / 168;

/**
 * L'IMAGE DE LA CARTE D'UN LIEU (Rémi, 30/11/2026 : un logo mis dans la photo
 * du lieu « grossit, n'est pas centré, tout déborde »). Une photo dont les
 * proportions sont celles d'un logo, ou trop éloignées de la carte, se montre
 * entière et centrée, avec de l'air (`cadrageDeLaPhoto`). Rien n'est dessiné
 * avant de connaître ses proportions : pas de logo géant qui rétrécit.
 */
function ImageDeCarte({ uri, cadrage }: { uri: string; cadrage: 'cover' | 'contain' }) {
  const ratio = useRatioImage(cadrage === 'cover' ? uri : null);
  if (cadrage === 'cover' && ratio === undefined) return null;
  const final = cadrage === 'cover' && ratio ? cadrageDeLaPhoto(ratio, RATIO_PHOTO_CARTE) : cadrage;
  if (final === 'cover') {
    return <Image source={{ uri }} style={styles.fillImg} resizeMode="cover" />;
  }
  // Un logo reste entier et respire, sur un fond BLANC : la plupart des
  // logos ont un fond blanc, qui faisait un carré sur le rose de la carte.
  return (
    <View style={styles.fondLogoCarte}>
      <Image source={{ uri }} style={styles.logoCarte} resizeMode="contain" />
    </View>
  );
}

/**
 * L'IMAGE D'UNE TUILE DE FAVORI. Un logo — ou une « photo » qui a les
 * proportions d'un logo — se pose tel quel, sans cadre.
 *
 * UNE PHOTO GARDE SA FORME (Rémi, 01/12/2026 : « elle s'affiche en rond et
 * mange la photo »). Le rond de 46 px coupait les deux côtés d'une photo de
 * stade en largeur : il n'en restait que le centre. Elle prend maintenant un
 * cadre à SES proportions (de 3:4 à 16:10), coins arrondis ; au-delà, elle
 * est montrée entière dans ce cadre.
 */
const HAUTEUR_PHOTO_FAVORI = 40;
function ImageDeFavori({ uri, cadrage, nom }: { uri: string; cadrage: 'cover' | 'contain'; nom: string }) {
  const ratio = useRatioImage(cadrage === 'cover' ? uri : null);
  const [casse, setCasse] = useState<string | null>(null);
  // PENDANT LA MESURE, OU SI L'IMAGE NE CHARGE PAS (audit Codex du
  // 01/12/2026) : l'initiale du lieu dans son rond, plutôt qu'un vide.
  const initiale = (
    <View style={[styles.favLogo, styles.favLogoRond]}>
      <Text style={styles.favLogoFallback}>{nom.trim().charAt(0).toUpperCase() || '?'}</Text>
    </View>
  );
  if (casse === uri || (cadrage === 'cover' && ratio === undefined)) return initiale;
  const logo = cadrage === 'contain' || (ratio ? cadrageDeLaPhoto(ratio) === 'contain' : false);
  if (logo) {
    return (
      <View style={styles.favLogo}>
        <Image source={{ uri }} style={styles.fillImg} resizeMode="contain" onError={() => setCasse(uri)} />
      </View>
    );
  }
  const reel = ratio ?? 1.5;
  const borne = Math.min(Math.max(reel, 0.75), 1.6);
  return (
    <View
      style={[
        styles.favPhoto,
        { width: Math.round(HAUTEUR_PHOTO_FAVORI * borne), height: HAUTEUR_PHOTO_FAVORI },
      ]}
    >
      <Image
        source={{ uri }}
        style={styles.fillImg}
        resizeMode={reel === borne ? 'cover' : 'contain'}
        onError={() => setCasse(uri)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  scroll: {},

  // Le bandeau descend plus bas : il porte le logo, le profil ET la
  // recherche.
  //
  // UN SEUL coin arrondi, en bas a GAUCHE. L'asymetrie est voulue : elle donne
  // au bandeau le sens de lecture, de la gauche vers la droite, au lieu de la
  // tuile centree que donnent deux coins egaux. Le cote droit reste d'equerre
  // avec le bord de l'ecran.
  band: {
    backgroundColor: THEME.orange,
    paddingBottom: 18,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 26,
  },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingBottom: 4,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // Même taille que l'avatar : deux ronds blancs côte à côte, l'éclair orange.
  // L'éclair flotte sur le bandeau, sans fond rond (Rémi, 06/12/2026) ; l'avatar garde le sien.
  eclair: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eclairIcone: {
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  /*
    LE LOCKUP SE DIMENSIONNE PAR SA HAUTEUR, pas par sa largeur.

    En partant de la HAUTEUR plutôt que de la largeur, la tête garde
    exactement son rythme quelle que soit la forme du lockup.

    Le mot a été DOUBLÉ dans l'artwork d'interface (voir
    `outils/decliner-logo.py`) : à 46 px, sa hauteur de capitale passait de
    4,8 px — illisible — à 9,5 px. Le lockup s'allonge donc de 104 à 161 px,
    sans que le bandeau ni le B ne changent de taille.

    Le ratio est DÉDUIT du fichier : figé, il étirerait le logo au
    prochain export.
  */
  lockup: { height: 46, width: 46 * (741 / 212) },

  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: THEME.surface, borderRadius: THEME.radius.pill,
    paddingLeft: 18, paddingRight: 6, marginTop: 10,
  },
  searchInput: { flex: 1, paddingVertical: 15, fontSize: 15, color: THEME.ink, fontFamily: HEAD.medium },
  viseur: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: THEME.orangeTint,
  },

  geoBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: THEME.surface, borderRadius: THEME.radius.card,
    padding: 14, marginHorizontal: 16, marginTop: 14,
  },
  geoIcon: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: THEME.orangeTint,
    alignItems: 'center', justifyContent: 'center',
  },
  geoTitle: { color: THEME.ink, fontSize: 15, fontFamily: HEAD.bold },
  geoSub: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: HEAD.medium, marginTop: 1, lineHeight: 16 },
  geoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: THEME.orange, borderRadius: THEME.radius.pill,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  geoBtnText: { color: '#fff', fontSize: 14, fontFamily: HEAD.bold },

  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, marginTop: 34, marginBottom: 12,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { color: THEME.ink, fontSize: 17, fontFamily: HEAD.bold, letterSpacing: 0.3 },
  sectionAction: { color: THEME.orange, fontSize: 13, fontFamily: HEAD.semibold },

  hScroll: { paddingHorizontal: 16, gap: 12 },
  sectionLoading: { paddingVertical: 26, alignItems: 'center' },

  emptyHint: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginHorizontal: 16, backgroundColor: THEME.bgSubtle,
    borderRadius: THEME.radius.card, paddingVertical: 18, paddingHorizontal: 16,
  },
  emptyHintText: { flex: 1, color: THEME.grey, fontSize: 13, fontFamily: HEAD.medium, lineHeight: 18 },

  // Une carte qu'on voit de loin : la photo d'abord, le texte ensuite.
  // L'ancienne (158 x 210, photo de 92) montrait surtout du blanc.
  nearbyCard: {
    width: 272, backgroundColor: THEME.surface, borderRadius: 20, padding: 8, gap: 2,
  },
  cardPhoto: {
    height: 168, borderRadius: 14, backgroundColor: THEME.orangeTint,
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
  },
  // Pastilles posées sur la photo : fond sombre translucide, lisible sur
  // n'importe quelle image — un fond blanc disparaitrait sur un ciel clair.
  badgeDistance: {
    position: 'absolute', top: 10, left: 10,
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(28, 25, 23, 0.55)', borderRadius: THEME.radius.pill,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  badgeDistanceText: { color: '#fff', fontSize: 11.5, fontFamily: HEAD.bold },
  badgeCoeur: {
    position: 'absolute', top: 10, right: 10,
    width: 34, height: 34, borderRadius: 17,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(28, 25, 23, 0.45)',
  },

  cardPied: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6, paddingTop: 10, paddingBottom: 4 },
  cardTextes: { flex: 1, gap: 3 },
  cardNom: { color: THEME.ink, fontSize: 16.5, fontFamily: HEAD.bold },
  cardLieuRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardAdresse: { flex: 1, color: THEME.inkSoft, fontSize: 12.5, fontFamily: HEAD.medium },
  // Orange PLEIN, et non la teinte pâle des pastilles : c'est une action
  // qu'on propose, pas une icône de second plan. Pleine largeur sous la
  // carte, elle ne peut plus se confondre avec la flèche.
  cardPlanCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: THEME.orange,
  },
  cardPlanPressee: { opacity: 0.8 },
  cardPlanTexte: { color: '#fff', fontSize: 13.5, fontFamily: HEAD.bold },
  cardFleche: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: 'center', justifyContent: 'center', backgroundColor: THEME.orangeTint,
  },
  fillImg: { width: '100%', height: '100%' },
  // Un logo dans le grand cadre de la carte : entier, et de l'air autour.
  logoCarte: { width: '72%', height: '72%' },
  fondLogoCarte: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: { width: '92%', height: '92%' },
  logoFallback: { fontSize: 30, fontFamily: HEAD.bold, color: THEME.orange },
  nearbyName: { color: THEME.ink, fontSize: 13.5, fontFamily: HEAD.bold, lineHeight: 17, height: 34 },
  nearbyMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  nearbyMetaText: { flex: 1, color: THEME.inkSoft, fontSize: 12, fontFamily: HEAD.medium },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    backgroundColor: THEME.orangeTint, paddingHorizontal: 8, paddingVertical: 4, borderRadius: THEME.radius.pill,
  },
  badgeText: { color: THEME.orange, fontSize: 11, fontFamily: HEAD.semibold },

  favCard: {
    width: 196, flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: THEME.surface, borderRadius: 14, padding: 10,
  },
  // Pendant la lecture du lieu, la tuile s'efface un peu : sans ce signe, une
  // touche sur un favori hors résultats paraissait n'avoir rien déclenché, et
  // on touchait deux fois.
  favCardOuvre: { opacity: 0.55 },
  favLogo: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  // Une photo à sa forme, coins arrondis (01/12/2026).
  favPhoto: { borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' },
  // La photo (ou l'initiale) : un rond qu'elle remplit.
  favLogoRond: { borderRadius: 23, overflow: 'hidden', backgroundColor: THEME.orangeTint },
  favLogoFallback: { fontSize: 18, fontFamily: HEAD.bold, color: THEME.orange },
  favName: { flex: 1, color: THEME.ink, fontSize: 12.5, fontFamily: HEAD.semibold, lineHeight: 16 },

  upcomingCard: { backgroundColor: THEME.surface, borderRadius: 16, marginHorizontal: 16, paddingHorizontal: 14 },
  divider: { height: 1, backgroundColor: THEME.border },
  upRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  pressed: { opacity: 0.7 },
  upLogo: {
    width: 52, height: 52, borderRadius: 12, backgroundColor: THEME.bgSubtle, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  upInfo: { flex: 1, gap: 2 },
  upTitle: { color: THEME.ink, fontSize: 15, fontFamily: HEAD.bold },
  upMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  upMeta: { flex: 1, color: THEME.inkSoft, fontSize: 12, fontFamily: HEAD.medium },
  upLieu: { flex: 1, color: THEME.orangeDark, fontSize: 13, fontFamily: HEAD.semibold },
  upActions: { alignItems: 'center', gap: 8 },
  cmdBtn: { backgroundColor: THEME.orange, paddingHorizontal: 14, paddingVertical: 8, borderRadius: THEME.radius.pill },
  cmdText: { color: '#fff', fontSize: 13, fontFamily: HEAD.bold },
});
