import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Eclair } from '@components/eclair';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import {
  apiDestinationDeCommande,
  apiGetPublicVenue,
  apiMonProfil,
  apiRewardsDuLieu,
  ApiError,
  type EvenementDeSaison,
  type MonProfil,
  type PublicVenue,
} from '@lib/api/mobile-api';
import { useUserLocation } from '@lib/hooks/use-user-location';
import { chargerFiche, ficheGardee } from '@lib/lieu-en-memoire';
import { useAuthStore } from '@store/auth.store';
import { useGardeCompte } from '@lib/garde-compte';
import { ecrireFicheSurTelephone, lireFicheSurTelephone } from '@lib/fiches-sur-telephone';
import { confirmAction, showAlert } from '@lib/alert';
import { formaterEclairs } from '@lib/rewards';
import { ouvertALaCommande, quandOuvre } from '@lib/ouverture-lieu';
import {
  aPartirDuMoisCourant,
  delaiAvantEvenement,
  doitMontrerLaSuite,
  MOIS_PAR_PAGE,
  enRangees,
  libelleAttente,
  libelleDateLongue,
  heureDuJour,
  libelleJour,
  parMois,
} from '@lib/calendrier-saison';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { DemandeCoordonnees } from '@components/demande-coordonnees';
import { AfficheEnGrand, VignetteEvenement } from '@components/vignette-evenement';
import { afficheAMontrer } from '@lib/visuel-match';
import { ImageDuLieu } from '@components/image-du-lieu';
import { BuvettePlanViewer } from '@components/buvette-plan-viewer';
import { THEME, shadowCard, HEAD, FONT } from '@lib/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Saison'>;

/**
 * LA SAISON D'UN LIEU — le calendrier, et la porte de la commande.
 *
 * Avant cet écran, toucher un lieu envoyait DIRECTEMENT chez Flaix. Deux
 * conséquences, et aucune n'était voulue :
 *
 *  · on quittait Break Eat sans savoir contre qui on jouait, ni même qu'un
 *    match avait lieu ;
 *  · un lieu dont la commande ouvrait plus tard affichait « fermé » trois
 *    heures avant le coup d'envoi, sans dire que ça ouvrirait. Un écran qui
 *    se tait fait partir le client.
 *
 * ── CE QUI DÉCIDE DE LA FORME ─────────────────────────────────────────
 *
 * UN SEUL RUBAN, PAS DE LISTE. Le choix grille/liste a été écarté : une case
 * fait soixante pixels, le nom de l'adversaire n'y tient pas ; élargie, la
 * case devient une ligne, et une suite de lignes est une liste. Les deux
 * idées menaient au même objet. Le ruban sert donc d'INDEX — on y trouve les
 * matchs à l'œil, sans lire une date — et le match touché s'écrit en entier
 * dans la carte du bas, qui a la place du nom, de l'heure et du bouton.
 *
 * LE LIEN DE COMMANDE PART D'UN SEUL ENDROIT : le bouton « Commander » de
 * cette carte. Toucher un blason ne fait que choisir — on ne sort pas de
 * l'app par surprise, et il n'y a qu'un chemin à vérifier le jour où Flaix
 * change quelque chose.
 *
 * L'OPACITÉ DIT LE TEMPS, PAS L'IMPORTANCE. Les matchs joués s'estompent, le
 * cerclage orange dit « la commande est ouverte », le cerclage sombre dit
 * seulement « c'est celui que tu regardes ». Trois états, et pas un quatrième :
 * un ruban où tout est nuancé ne hiérarchise plus rien.
 *
 * ── LE VOCABULAIRE ───────────────────────────────────────────────────
 *
 * Ce qui ouvre ici, c'est LA COMMANDE — jamais les buvettes. Le client
 * commande la veille et retire à la mi-temps : les deux moments n'ont rien à
 * voir. Les CRÉNEAUX DE RETRAIT se règlent dans Flaix et peuvent y changer
 * sans que Break Eat l'apprenne : cet écran ne les annonce jamais.
 */
export function SaisonScreen({ route, navigation }: Props) {
  const { venueId, venueName } = route.params;
  const insets = useSafeAreaInsets();
  const espaceBas = useBottomBarSpace();
  const { coords } = useUserLocation();

  // Les copies (mémoire, téléphone) sont rangées PAR COMPTE : une fiche peut
  // contenir les événements privés des groupes du compte (audit Codex).
  const compte = useAuthStore((s) => s.user?.id ?? null);

  // La fiche gardée (ou préparée au toucher) s'affiche AUSSITÔT ; elle se
  // relit juste après — voir `lib/lieu-en-memoire.ts`.
  const [lieu, setLieu] = useState<PublicVenue | null>(() => ficheGardee(venueId, compte));
  const [chargement, setChargement] = useState(() => ficheGardee(venueId, compte) === null);
  const [erreur, setErreur] = useState<string | null>(null);
  /** Le match touché. `null` : on s'en remet au choix par défaut ci-dessous. */
  const [choisi, setChoisi] = useState<string | null>(null);

  // La demande de coordonnées, posée UNE fois avant la première commande
  // Flaix : c'est ce qui évite au client de se reconnecter chez Flaix.
  const [profil, setProfil] = useState<MonProfil | null>(null);
  const [demandeOuverte, setDemandeOuverte] = useState(false);
  /** Le match qu'on allait ouvrir quand la demande de coordonnées a surgi. */
  const [matchEnAttente, setMatchEnAttente] = useState<string | null>(null);
  /** La feuille a déjà été proposée sur cet écran : on ne la repropose pas. */
  const demandePosee = useRef(false);
  /** Le temps d'aller demander la destination : le bouton ne doit pas partir deux fois. */
  const [envoiCommande, setEnvoiCommande] = useState(false);
  const [planOuvert, setPlanOuvert] = useState(false);
  // REWARDS (05/12/2026, ADR-0021) : le plan appartient au LIEU (Rémi). Une
  // pastille dans le bandeau, seulement si le lieu a ouvert son programme ;
  // relue à chaque retour, une commande a pu être remise entre-temps.
  const [rewards, setRewards] = useState<{ eclairs: number | null } | null>(null);
  const connecteRewards = useAuthStore((s) => !!s.token);
  const connecte = connecteRewards;
  useFocusEffect(
    useCallback(() => {
      let actif = true;
      apiRewardsDuLieu(venueId)
        .then((r) => {
          // Jamais sous zéro à l'écran (audit Codex du 16/12/2026) : une remise défaite
          // après une dépense laisse une dette, que « Mon VOLT » explique.
          if (actif) setRewards(r.programme.ouvert ? { eclairs: r.eclairs === null ? null : Math.max(0, r.eclairs) } : null);
        })
        .catch(() => undefined);
      return () => {
        actif = false;
      };
    }, [venueId, connecteRewards]),
  );

  /** Une fiche est à l'écran (mémoire, téléphone ou serveur). */
  const ficheAffichee = useRef(lieu !== null);
  /** Le serveur a répondu : la copie du téléphone ne doit plus rien remplacer. */
  const serveurARepondu = useRef(false);

  // CHANGER DE COMPTE = NOUVELLE SESSION POUR L'ÉCRAN (relecture Codex de
  // 1.7.118) : la fiche du compte précédent (avec les matchs de ses groupes
  // privés) disparaît AVANT l'affichage ; l'écran montre un chargement, puis
  // ce que le serveur rend au nouveau compte — jamais l'ancienne fiche, même
  // si la nouvelle lecture échoue. Voir `lib/garde-compte.ts`.
  const { estToujours } = useGardeCompte(compte, () => {
    ficheAffichee.current = false;
    serveurARepondu.current = false;
    setLieu(ficheGardee(venueId, compte));
    setChargement(true);
    setErreur(null);
    setChoisi(null);
    setProfil(null);
    setMatchEnAttente(null);
    setDemandeOuverte(false);
    demandePosee.current = false;
  });

  // Rouverte après fermeture de l'app, la fiche n'est plus en mémoire : celle
  // gardée sur le téléphone POUR CE COMPTE s'affiche en attendant le serveur
  // (retour Codex, 01/12/2026) — voir `lib/fiches-sur-telephone.ts`.
  useEffect(() => {
    if (ficheAffichee.current) return;
    let vivant = true;
    const depart = compte;
    void lireFicheSurTelephone(venueId, depart).then((copie) => {
      if (!vivant || !copie || serveurARepondu.current || !estToujours(depart)) return;
      ficheAffichee.current = true;
      setLieu(copie);
      setChargement(false);
    });
    return () => {
      vivant = false;
    };
  }, [venueId, compte, estToujours]);

  /**
   * Le lieu se relit À CHAQUE RETOUR sur l'écran, et pas une fois pour toutes.
   *
   * Tout ce qui compte ici change avec l'horloge : la case ouverte, l'heure
   * d'ouverture, le lien du jour. Un client qui laisse l'app ouverte pendant
   * le trajet verrait sinon l'état d'il y a une heure — et toucherait un
   * bouton qui ne marche plus.
   */
  const charger = useCallback(async () => {
    // Le compte qui LANCE la lecture : la réponse n'est gardée que pour lui.
    const depart = compte;
    setErreur(null);
    try {
      const frais = await chargerFiche(venueId, coords ?? undefined, depart, apiGetPublicVenue, Image.prefetch);
      if (!estToujours(depart)) return;
      serveurARepondu.current = true;
      ficheAffichee.current = true;
      setLieu(frais);
      void ecrireFicheSurTelephone(frais, depart);
    } catch (e: unknown) {
      if (!estToujours(depart)) return;
      console.warn('apiGetPublicVenue a échoué:', e);
      // Une fiche déjà affichée (DE CE COMPTE : le changement de compte l'a
      // vidée) reste à l'écran : mieux vaut l'état d'il y a quelques minutes
      // qu'un écran d'erreur à la place du calendrier.
      if (!ficheAffichee.current) {
        setErreur('Impossible de charger ce lieu pour le moment. Réessaie plus tard.');
      }
    } finally {
      if (estToujours(depart)) setChargement(false);
    }
  }, [venueId, coords, compte, estToujours]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger]),
  );

  const saison = lieu?.saison ?? [];

  /**
   * SUR QUOI L'ÉCRAN S'OUVRE, sans que personne n'ait touché à rien.
   *
   * Dans l'ordre : le match dont la commande est ouverte — c'est pour lui
   * qu'on est venu ; sinon le prochain ; sinon le dernier joué, pour qu'un
   * lieu en fin de saison ne s'ouvre pas sur une carte vide.
   */
  const parDefaut = useMemo(() => {
    const ouvert = saison.find((m) => m.ouvert);
    if (ouvert) return ouvert.id;
    const prochain = saison.find((m) => !m.passe);
    if (prochain) return prochain.id;
    return saison.length > 0 ? saison[saison.length - 1].id : null;
  }, [saison]);

  // Le choix est VALIDÉ contre la liste du moment : un rechargement qui fait
  // disparaître le match touché (annulé entre-temps) ne doit pas laisser la
  // carte du bas sur un match qui n'existe plus.
  const selectionId = choisi && saison.some((m) => m.id === choisi) ? choisi : parDefaut;
  const selection = saison.find((m) => m.id === selectionId) ?? null;

  // Les mois passés ne s'affichent plus (Rémi, 04/12/2026) : le mois en cours
  // et la suite, plus un événement encore ouvert à la commande.
  const mois = useMemo(() => {
    const maintenant = new Date();
    return parMois(aPartirDuMoisCourant(saison, maintenant), maintenant);
  }, [saison]);
  const rienAVenir = saison.length > 0 && !saison.some((m) => !m.passe);

  /**
   * DEUX MOIS À L'OUVERTURE, LA SUITE AU DÉFILEMENT (Rémi, 04/12/2026) : les
   * tuiles et leurs images ne se construisent que pour les mois montrés. Près
   * du bas (ou si l'écran n'est pas rempli), deux mois de plus.
   */
  const [moisMontres, setMoisMontres] = useState(MOIS_PAR_PAGE);
  const moisAffiches = useMemo(() => mois.slice(0, moisMontres), [mois, moisMontres]);
  const resteDesMois = mois.length > moisMontres;
  const hauteurVue = useRef(0);
  // Une demande à la fois : plusieurs évènements de défilement arrivent avant
  // que les nouveaux mois soient posés.
  const suiteDemandee = useRef(false);
  useEffect(() => {
    suiteDemandee.current = false;
  }, [moisMontres]);
  const montrerLaSuite = useCallback(() => {
    if (!resteDesMois || suiteDemandee.current) return;
    suiteDemandee.current = true;
    setMoisMontres((n) => n + MOIS_PAR_PAGE);
  }, [resteDesMois]);
  const surDefilement = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
      if (
        doitMontrerLaSuite({
          hauteurVue: layoutMeasurement.height,
          decalage: contentOffset.y,
          hauteurContenu: contentSize.height,
        })
      ) {
        montrerLaSuite();
      }
    },
    [montrerLaSuite],
  );
  const surTailleDuContenu = useCallback(
    (_l: number, h: number) => {
      if (doitMontrerLaSuite({ hauteurVue: hauteurVue.current, decalage: 0, hauteurContenu: h })) montrerLaSuite();
    },
    [montrerLaSuite],
  );
  const surMiseEnPage = useCallback((e: LayoutChangeEvent) => {
    hauteurVue.current = e.nativeEvent.layout.height;
  }, []);

  // ── Ouvrir la commande ────────────────────────────────────────────

  const ouvrirFlaix = (url: string) => {
    if (!lieu) return;

    /**
     * ON N'OUVRE JAMAIS UNE ADRESSE QUI PORTE ENCORE UNE ÉTIQUETTE.
     *
     * Le serveur ne substituait l'identité que pour un client CONNECTÉ : un
     * visiteur recevait le lien brut — `phone=[#Votre portable]` — et cet
     * écran l'ouvrait quand même. Flaix écrivait ce texte dans son
     * formulaire ; et comme le `#` d'une étiquette ouvre un FRAGMENT d'URL,
     * tout ce qui suivait la première ne lui arrivait même pas.
     *
     * Le serveur est corrigé et retire désormais ce qu'il ne peut pas
     * remplir. Ce garde-ci reste, et il n'est pas redondant : une réponse
     * mise en cache, une version ancienne de l'API ou une régression future
     * referaient le même trou. Mieux vaut annoncer que la commande est
     * indisponible que d'envoyer le client chez un partenaire avec une
     * adresse cassée.
     */
    if (url.includes('[#')) {
      console.warn('Lien Flaix encore étiqueté — ouverture refusée');
      showAlert(
        'Commande indisponible',
        'La commande de ce match n’est pas prête. Réessaie dans un instant, ' +
          'ou mets à jour l’application.',
      );
      return;
    }

    navigation.navigate('FlaixOrder', {
      venueId: lieu.id,
      flaixVenueId: lieu.flaixVenueId,
      url,
      venueName: lieu.name,
    });
  };

  /** Ce que la page de commande va redemander, et qu'on peut lui éviter. */
  const coordonneesManquantes = (p: MonProfil | null) =>
    !p?.phone?.trim() || !p?.firstName?.trim() || !p?.lastName?.trim();

  /**
   * LE SEUL ENDROIT D'OÙ PART UNE COMMANDE.
   *
   * La règle du chemin n'est pas réécrite ici : `cheminDeCommande` la tient,
   * et le serveur a marqué la même case `ouvert` avec la même règle. Deux
   * écritures avaient déjà divergé le 10/10 — un lieu s'annonçait « Ouvert »
   * et refusait au doigt.
   */
  const commander = () => {
    if (!lieu || !selection) return;

    // Parcours Break Eat : c'est l'écran de l'événement qui prend le relais.
    if (!lieu.flaixEnabled) {
      if (lieu.currentEventId) navigation.navigate('EventHome', { eventId: lieu.currentEventId });
      return;
    }

    // PAS DE COMMANDE SANS COMPTE (Rémi, 18/12/2026). Le 16/12, deux commandes
    // passées sans être connectée sont parties chez Flaix sans e-mail : l'app
    // ne les a jamais vues, et la cliente, sans confirmation, a payé trois fois.
    // Le serveur refuse aussi (401) : ce garde évite seulement un aller-retour.
    if (!connecte) {
      demanderConnexion();
      return;
    }

    void ouvrirFlaixPour(selection.id);
  };

  /** « Connecte-toi pour commander » — puis l'écran de connexion. */
  const demanderConnexion = () =>
    confirmAction(
      'Connecte-toi pour commander',
      'Ta commande s’affichera dans l’app et tu la suivras jusqu’au retrait.',
      () => navigation.navigate('Login', undefined),
      { confirmLabel: 'Me connecter', cancelLabel: 'Plus tard' },
    );

  /**
   * LA DESTINATION EST CELLE DU MATCH CHOISI — demandée au serveur.
   *
   * Le bouton ouvrait le lien COURANT DU LIEU, quel que soit le match
   * sélectionné. Tant qu'un lieu n'ouvrait qu'une rencontre à la fois, cela
   * revenait au même. Avec deux épreuves le même jour dans le même stade,
   * c'était la porte ouverte à commander pour la mauvaise.
   *
   * Et c'est le SERVEUR qui tranche : cet écran peut être ouvert depuis dix
   * minutes et croire une commande ouverte alors qu'elle vient de fermer.
   * Mieux vaut un refus clair qu'un paiement pour un match qui ne prend
   * plus rien.
   */
  const ouvrirFlaixPour = async (eventId: string, apresDemande = false): Promise<void> => {
    if (!lieu) return;
    setEnvoiCommande(true);
    try {
      const destination = await apiDestinationDeCommande(lieu.id, eventId);

      // Ses coordonnées lui éviteront de se reconnecter chez Flaix — on les
      // demande ici plutôt que de le laisser les ressaisir là-bas.
      //
      // UNE FOIS, PAS EN BOUCLE (BUG-2026-051, 24/11/2026, client Gmail sur
      // Android pendant un match). Au retour de la feuille — « Enregistrer »
      // sans numéro, « Plus tard », ou le bouton retour —, on revérifiait le
      // profil : un compte Google n'a jamais de téléphone, la feuille se
      // rouvrait, et le client ne pouvait plus ni fermer ni commander, même en
      // relançant l'app. Au retour de la feuille, on ouvre la commande ; et la
      // feuille n'est plus reproposée de la séance (`demandePosee`).
      if (destination.attendIdentite && !apresDemande && !demandePosee.current) {
        try {
          const p = profil ?? (await apiMonProfil());
          setProfil(p);
          if (coordonneesManquantes(p)) {
            demandePosee.current = true;
            setMatchEnAttente(eventId);
            setDemandeOuverte(true);
            return;
          }
        } catch {
          // Profil illisible (réseau) : on n'empêche pas de commander. La
          // page de commande demandera ce qui manque, comme avant.
        }
      }

      ouvrirFlaix(destination.url);
    } catch (e: unknown) {
      // Session perdue entre-temps : le serveur ne donne plus de lien sans compte.
      if (e instanceof ApiError && e.status === 401) {
        demanderConnexion();
        return;
      }
      console.warn('apiDestinationDeCommande a échoué:', e);
      showAlert(
        'Commande indisponible',
        'La commande de ce match n’est pas ouverte pour le moment. Réessaie dans un instant.',
      );
      // L'écran peut être en retard sur la réalité : on le relit.
      void charger();
    } finally {
      setEnvoiCommande(false);
    }
  };

  // ── Ce que le bandeau annonce ─────────────────────────────────────

  const ouvert = lieu ? ouvertALaCommande(lieu) : false;

  /**
   * CE QUE LE BANDEAU ANNONCE — ET CE QU'IL TAIT.
   *
   * « Commande ouverte » a été retiré : quand la commande est ouverte, le
   * bouton de chaque match le dit déjà, et le client est en train de
   * l'utiliser. Répéter l'état normal en haut de l'écran occupe la ligne la
   * plus lue pour une information que personne ne cherche.
   *
   * `null` fait disparaître la pastille entière, pas seulement son texte : une
   * pastille vide serait une tache orange sans raison.
   */
  /*
    LA RÈGLE DE L'EN-TÊTE (Rémi, 16/11/2026), la même pour tous les lieux :
    « Prochain événement dans 6 jours » — ÉVÉNEMENT et non match, car il y a
    aussi des concerts et des spectacles. L'heure d'ouverture de la commande
    n'y figure plus : la carte du match touché la donne déjà, et l'en-tête la
    répétait. Commande ouverte : RIEN en haut — la tuile du jour le dit, en vert.
  */
  const etatCommande = (): { icone: keyof typeof Ionicons.glyphMap; texte: string } | null => {
    if (ouvert) return null;
    if (lieu?.prochainEvenement) {
      const quand = delaiAvantEvenement(lieu.prochainEvenement.startAt, new Date());
      return {
        icone: 'calendar-outline',
        texte: quand
          ? `Prochain événement ${quand}`
          : `Prochain événement ${libelleDateLongue(lieu.prochainEvenement.startAt)}`,
      };
    }
    return { icone: 'calendar-outline', texte: 'Aucun événement programmé' };
  };

  // Une seule evaluation : l’appeler deux fois dans le rendu refaisait le
  // travail, et laissait croire que les deux appels pouvaient differer.
  const etat = etatCommande();

  /*
    LA CARTE DU MATCH — ce que la tuile ne peut pas porter : la date complète,
    et le bouton. Elle se pose SOUS LE MOIS du match choisi (13/11) : avec la
    grille, en bas de page elle pouvait se retrouver un écran plus bas que la
    tuile qu'on vient de toucher.
  */
  const carteSelection = selection ? (
    <View style={[styles.carte, shadowCard]}>
      {/* L'AFFICHE EN GRAND (27/11/2026, « un peu petit », Rémi) : toute la
          largeur de la carte, à la vraie forme du fichier — une affiche en
          paysage n'est plus une bande de 88 points. Sans affiche, le blason
          reste à côté du titre. */}
      {/* L'AFFICHE EN PETIT, COMME LE BLASON (Rémi, 04/12/2026) : la carte
          ne la répète plus sur toute sa largeur — la tuile juste au-dessus la
          montre déjà. Elle se pose à côté du titre, dans la case du blason. */}
      <View style={styles.carteHaut}>
        {afficheAMontrer(selection) ? (
          <View style={styles.carteAffiche}>
            <AfficheEnGrand uri={afficheAMontrer(selection) as string} hauteurMax={TAILLE_VIGNETTE_CARTE} compact />
          </View>
        ) : (
          <VignetteEvenement evenement={selection} taille={TAILLE_VIGNETTE_CARTE} role="lecture" sansRond />
        )}
        <View style={styles.carteTextes}>
          <Text style={styles.carteNom} numberOfLines={2}>
            {selection.opponentName ?? selection.name}
          </Text>
          {/* LA COMPÉTITION, SOUS L'ADVERSAIRE (Rémi, 30/11/2026). */}
          {selection.competition ? (
            <Text style={styles.carteCompetition} numberOfLines={1}>
              {selection.competition}
            </Text>
          ) : null}
          <Text style={styles.carteDate} numberOfLines={1}>
            {libelleDateLongue(selection.startAt)}
          </Text>
        </View>
      </View>

      {selection.ouvert ? (
        // DÉSARMÉ LE TEMPS D'ALLER CHERCHER LA DESTINATION. Deux
        // appuis rapides partiraient sinon deux fois, et le
        // second écraserait le premier avec un aller-retour de
        // retard — on ouvrirait la page d'avant.
        <Pressable
          style={[styles.bouton, envoiCommande && styles.boutonEnCours]}
          onPress={commander}
          disabled={envoiCommande}
        >
          <Text style={styles.boutonTexte}>
            {envoiCommande ? 'Un instant…' : 'Commander'}
          </Text>
          {envoiCommande ? null : (
            <Ionicons name="arrow-forward" size={17} color="#fff" />
          )}
        </Pressable>
      ) : (
        /*
          DEUX TONS, ET ILS NE DISENT PAS LA MÊME CHOSE.

          L'orange annonce quelque chose qui VA ARRIVER — la
          commande ouvrira à telle heure, il y a une raison de
          revenir. Un match terminé n'annonce rien : en orange, il
          attirait l'œil vers la seule ligne de l'écran où il n'y a
          rien à faire.
        */
        <View
          style={[
            styles.attente,
            selection.passe && styles.attenteFinie,
            !selection.passe && selection.indisponible === 'fermee' && styles.attenteFermee,
          ]}
        >
          <Ionicons
            name={
              selection.passe
                ? 'checkmark-done-outline'
                : selection.indisponible
                  ? 'close-circle-outline'
                  : 'time-outline'
            }
            size={15}
            color={
              selection.passe
                ? THEME.inkSoft
                : selection.indisponible === 'fermee'
                  ? ROUGE_FERME
                  : THEME.orangeDark
            }
          />
          <Text
            style={[
              styles.attenteTexte,
              selection.passe && styles.attenteTexteFini,
              !selection.passe && selection.indisponible === 'fermee' && styles.attenteTexteFermee,
            ]}
          >
            {phraseAttente(selection, lieu)}
          </Text>
        </View>
      )}
    </View>
  ) : null;

  return (
    <View style={styles.root}>
      {/*
        LE BANDEAU, comme sur l'écran des lieux : orange, un seul coin arrondi
        en bas à gauche. Il porte le retour, le nom du lieu, et UNE SEULE
        ligne — l'état de la commande. C'est ce que le supporter lit en
        premier et, le plus souvent, la seule chose qu'il lira.

        Ce qui n'y figure PAS : le nombre de buvettes. Il change d'un match à
        l'autre et ne répond à aucune question qu'on se pose ; il occuperait
        la ligne la plus lue de l'écran pour ne rien dire.
      */}
      <View style={[styles.band, { paddingTop: insets.top + 8 }]}>
        <View style={styles.bandRow}>
          <Pressable
            onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Lieux'))}
            hitSlop={14}
            style={styles.retour}
            accessibilityLabel="Retour"
          >
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </Pressable>
          {/*
            LE LOGO DU CLUB, À CÔTÉ DU NOM (demande de Rémi, 10/11), À LA FORME
            DE L'IMAGE (13/11) : il était enfermé dans un rond, et une image
            carrée y perdait ses coins. Même composant que le ticket.
          */}
          {lieu ? (
            <ImageDuLieu
              nom={lieu.name}
              logoUrl={lieu.imageUrl}
              photoUrl={lieu.photoUrl}
              // 34 et non 40 (16/11) : la pastille du dessous paraissait collée
              // à l'image ; un logo un peu plus petit lui rend de l'air sans
              // grandir la bande.
              hauteur={34}
              rayon={8}
              style={styles.logoLieu}
            />
          ) : null}
          <Text style={styles.titre} numberOfLines={1}>
            {lieu?.name ?? venueName}
          </Text>
        </View>

        {/* Calculé UNE fois : l'appeler deux fois refaisait le travail à
            chaque rendu, et laissait croire que les deux appels pouvaient
            répondre différemment. */}
        {chargement || (!etat && !lieu?.buvettePlanUrl && !rewards) ? null : (
          <View style={styles.pastilles}>
            {etat ? (
              // Sans fond, en blanc : plus léger sur le bandeau (Rémi, 07/12/2026).
              <View style={[styles.pastille, styles.pastilleLegere]}>
                <Ionicons name={etat.icone} size={15} color="#fff" />
                <Text style={styles.pastilleTexte} numberOfLines={1}>
                  {etat.texte}
                </Text>
              </View>
            ) : null}
            {/*
              LE PLAN DES BUVETTES, AUSSI ICI (13/11). Il n'était que sur la
              carte du lieu à l'accueil : arrivé sur l'écran du lieu, le client
              ne le retrouvait plus. Seulement si le club en a déposé un — un
              bouton qui ouvrirait une page vide vaut moins que pas de bouton.
            */}
            {lieu?.buvettePlanUrl ? (
              <Pressable
                style={[styles.pastille, styles.pastillePlan]}
                onPress={() => setPlanOuvert(true)}
                accessibilityRole="button"
              >
                <Ionicons name="map-outline" size={14} color={THEME.orange} />
                <Text style={[styles.pastilleTexte, { color: THEME.orange }]}>Plan des buvettes</Text>
              </Pressable>
            ) : null}
            {rewards ? (
              <Pressable
                style={[styles.pastille, styles.pastilleLegere, styles.pastilleEclairs]}
                onPress={() => navigation.navigate('RewardsLieu', { venueId, venueName: lieu?.name ?? venueName })}
                accessibilityRole="button"
                accessibilityLabel={rewards.eclairs !== null ? `${rewards.eclairs} Éclairs, voir mon VOLT` : 'Voir le programme VOLT du lieu'}
              >
                {/* L'éclair jaune et le nombre seul (Rémi, 07/12/2026) ; sans fond
                    blanc, chiffres en blanc (15/12/2026) ; poussé contre le bord
                    droit et plus gros (16/12/2026). */}
                <Eclair taille={26} teinte="jaune" />
                <Text style={[styles.pastilleTexte, styles.pastilleNombre]}>
                  {rewards.eclairs !== null ? formaterEclairs(rewards.eclairs) : 'VOLT'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>

      <BuvettePlanViewer
        visible={planOuvert}
        url={lieu?.buvettePlanUrl}
        onClose={() => setPlanOuvert(false)}
        title={lieu ? `Plan des buvettes — ${lieu.name}` : 'Plan des buvettes'}
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: espaceBas }]}
        showsVerticalScrollIndicator={false}
        onScroll={surDefilement}
        scrollEventThrottle={100}
        onContentSizeChange={surTailleDuContenu}
        onLayout={surMiseEnPage}
      >
        {chargement ? (
          <View style={styles.centre}>
            <ActivityIndicator color={THEME.orange} />
          </View>
        ) : erreur ? (
          <View style={styles.centre}>
            <Ionicons name="cloud-offline-outline" size={26} color={THEME.grey} />
            <Text style={styles.vide}>{erreur}</Text>
            <Pressable style={styles.reessayer} onPress={() => void charger()}>
              <Text style={styles.reessayerTexte}>Réessayer</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {moisAffiches.map((m) => (
              <View key={m.cle} style={styles.mois}>
                <Text style={styles.moisTitre}>{m.libelle}</Text>
                {/*
                  DEUX COLONNES, DE GRANDS BLASONS (Rémi et son développeur,
                  13/11). Le ruban horizontal laissait la moitié de l'écran
                  vide dès qu'un mois comptait moins de quatre matchs — le cas
                  de presque toutes les saisons. Chaque match devient une
                  petite affiche ; une saison pleine reste courte (vingt
                  matchs, dix rangées).
                */}
                {/*
                  LA CARTE DU MATCH SOUS SA RANGÉE (Rémi, 01/12/2026) : elle se
                  posait sous tout le mois — toucher Lyon l'ouvrait sous Nice.
                  Le mois est découpé en rangées de deux ; la carte suit la
                  rangée du match touché.
                */}
                {enRangees(m.matchs, 2).map((rangee) => (
                  <React.Fragment key={rangee[0].id}>
                    <View style={styles.grille}>
                      {rangee.map((match) => (
                        <TuileMatch
                          key={match.id}
                          match={match}
                          selectionne={match.id === selectionId}
                          onPress={() => setChoisi(match.id)}
                          ligneCompetition={m.matchs.some((x) => !!x.competition)}
                        />
                      ))}
                    </View>
                    {selection && rangee.some((x) => x.id === selection.id) ? carteSelection : null}
                  </React.Fragment>
                ))}
              </View>
            ))}

            {/*
              La suite arrive seule près du bas ; ce lien sert au lecteur
              d'écran, et à qui s'arrête juste avant.
            */}
            {resteDesMois ? (
              <Pressable
                onPress={montrerLaSuite}
                accessibilityRole="button"
                hitSlop={8}
                style={styles.suite}
              >
                {/* Une flèche, pas un indicateur qui tourne au repos (audit du 04/12/2026, P3). */}
                <Text style={styles.suiteTexte}>Voir les mois suivants</Text>
                <Ionicons name="chevron-down" size={16} color={THEME.orange} />
              </Pressable>
            ) : null}

            {/*
              RIEN DE PROGRAMMÉ ENCORE — et il faut le dire.

              Un lieu dont la saison n'est pas saisie n'affiche que des matchs
              estompés. Sans cette phrase, l'app a l'air d'avoir perdu la
              suite du calendrier.
            */}
            {rienAVenir ? (
              <Text style={styles.note}>
                Les prochains événements apparaîtront ici dès que le club les programme.
              </Text>
            ) : null}

            {saison.length === 0 ? (
              <View style={styles.centre}>
                <Ionicons name="calendar-outline" size={26} color={THEME.grey} />
                <Text style={styles.vide}>
                  {ouvert
                    ? 'Ce lieu prend les commandes en continu.'
                    : 'Aucun événement programmé sur ce lieu pour l’instant.'}
                </Text>
              </View>
            ) : null}

          </>
        )}
      </ScrollView>

      <DemandeCoordonnees
        visible={demandeOuverte}
        profil={profil}
        onTermine={(enregistre) => {
          setDemandeOuverte(false);
          const match = matchEnAttente;
          setMatchEnAttente(null);
          if (!match) return;

          // Enregistré : le SERVEUR remplit l'adresse avec les nouvelles
          // coordonnées. On la redemande donc — sinon le client saisirait
          // son numéro ici et la page de commande le redemanderait.
          //
          // « Plus tard » : on la redemande aussi, et on ouvre telle quelle.
          // Dans les deux cas une seule chose compte — que l'adresse soit
          // celle du match CHOISI.
          if (enregistre) setProfil(null);
          void ouvrirFlaixPour(match, true);
        }}
      />    </View>
  );
}

/**
 * CE QU'ON DIT QUAND LA COMMANDE N'EST PAS OUVERTE.
 *
 * L'heure précise n'est annonçable que sur un lieu FLAIX : là, l'ouverture
 * est une heure fixe réglée sur le lieu (`ordersOpenAt`), la même pour tous
 * ses matchs. Sur un lieu au parcours Break Eat, c'est le club qui active son
 * événement à la main — annoncer « 8 h » y serait une promesse inventée.
 */
function phraseAttente(match: EvenementDeSaison, lieu: PublicVenue | null): string {
  if (match.passe) return 'Événement terminé';
  // Le club a coché « Click & Collect indisponible », ou Flaix a fermé la
  // commande (28/11/2026) : on le dit, plutôt qu'une heure qui ne viendra pas.
  if (match.indisponible === 'click-collect') return 'Click & Collect indisponible pour cet événement';
  if (match.indisponible === 'fermee') return 'Commande fermée';
  // L'heure de CE match, donnée par Flaix (25/11/2026), avec son jour :
  // « La commande ouvre demain à 08:30 ».
  const quand = quandOuvre(match.commandeOuvreA);
  if (quand) return `La commande ouvre ${quand}`;
  // Sans heure réglée sur le lieu, le serveur rend `null` : la phrase disait
  // « ouvre à null » (vu à l'aperçu, 30/11/2026).
  if (lieu?.flaixEnabled && lieu.heureOuvertureCommande) {
    return `La commande ouvre à ${lieu.heureOuvertureCommande} le jour de l’événement`;
  }
  return 'La commande n’est pas encore ouverte';
}

/**
 * UNE TUILE DE LA GRILLE : le blason en grand, l'adversaire, le jour et l'heure.
 *
 * « Commande ouverte » remplace la date quand on peut commander : c'est la
 * seule information sur laquelle le supporter peut agir.
 */
function TuileMatch({
  match,
  selectionne,
  onPress,
  ligneCompetition = false,
}: {
  match: EvenementDeSaison;
  selectionne: boolean;
  onPress: () => void;
  /**
   * Une tuile du mois a une compétition : toutes lui gardent sa ligne, pour
   * que deux tuiles côte à côte restent alignées.
   */
  ligneCompetition?: boolean;
}) {
  const attente = libelleAttente(match.startAt, new Date());
  const jour = attente === "aujourd'hui" || attente === 'demain' ? attente : libelleJour(match.startAt);
  const date = new Date(match.startAt);
  const heure = Number.isNaN(date.getTime()) ? '' : heureDuJour(date);
  const sousTitre = match.ouvert
    ? 'Commande ouverte'
    : match.indisponible === 'click-collect' && !match.passe
      ? 'Click & Collect indisponible'
      : match.indisponible === 'fermee' && !match.passe
        ? 'Commande fermée'
        : heure
          ? `${jour} · ${heure}`
          : jour;

  return (
    <Pressable
      onPress={onPress}
      /*
        OUVERT L'EMPORTE SUR PASSÉ.

        Les deux peuvent être vrais en même temps : un club qui laisse son
        événement au statut ACTIVE après le match le garde commandable (règle
        de `cheminDeCommande`). Estomper une tuile tout en la cerclant
        d'orange, c'est se contredire : entre « c'est fini » et « tu peux
        commander », le supporter n'a besoin que du second.
      */
      style={({ pressed }) => [
        styles.tuile,
        match.ouvert && styles.tuileOuverte,
        selectionne && !match.ouvert && styles.tuileChoisie,
        match.passe && !match.ouvert && styles.tuilePassee,
        pressed && { opacity: 0.8 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${match.opponentName ?? match.name}, ${libelleDateLongue(match.startAt)}`}
      accessibilityState={{ selected: selectionne }}
    >
      {/*
        LA CASE DE L'IMAGE A UNE HAUTEUR FIXE (27/11/2026, « un peu petit »).
        Une affiche y est montrée ENTIÈRE, à sa vraie forme, sur toute la
        largeur de la tuile : l'image de couverture de Flaix est en paysage
        (1200 × 630), et le cadre portrait d'avant n'en gardait que le centre,
        sur 48 points de large. Un blason reste rond, à 88, centré. Deux tuiles
        côte à côte gardent leur nom à la même hauteur.
      */}
      <View style={styles.tuileImage}>
        {/* L'AFFICHE GARDE TOUTE LA CASE (Rémi, 05/12/2026) : 120 points.
            Le 04/12, seule l'image de la carte « Commander » devait rétrécir ;
            la tuile avait été bornée à 88 par erreur — c'est elle qui
            présente l'événement. */}
        {afficheAMontrer(match) ? (
          <AfficheEnGrand uri={afficheAMontrer(match) as string} hauteurMax={HAUTEUR_AFFICHE_TUILE} compact />
        ) : (
          <VignetteEvenement evenement={match} taille={TAILLE_BLASON_TUILE} sansRond />
        )}
      </View>
      <Text style={styles.tuileNom} numberOfLines={1}>
        {match.opponentName ?? match.name}
      </Text>
      {/* LA COMPÉTITION, SOUS L'ADVERSAIRE (Rémi, 30/11/2026). */}
      {ligneCompetition ? (
        <Text style={styles.tuileCompetition} numberOfLines={1}>
          {match.competition ?? ' '}
        </Text>
      ) : null}
      <Text
        style={[
          styles.tuileJour,
          match.ouvert && styles.tuileJourOuvert,
          !match.ouvert && !match.passe && match.indisponible === 'fermee' && styles.tuileJourFerme,
        ]}
        numberOfLines={1}
      >
        {sousTitre}
      </Text>
    </Pressable>
  );
}

/**
 * La hauteur de la case de l'image d'une tuile (27/11/2026) : l'affiche d'un
 * concert la remplit (120 points), le blason d'un club y reste à 88.
 */
const HAUTEUR_AFFICHE_TUILE = 120;
/** Le blason d'une tuile. */
const TAILLE_BLASON_TUILE = 88;
/**
 * Le blason — ou l'affiche en petit — à côté du titre de la carte du match,
 * celle du bouton « Commander » (04/12/2026, gardé ainsi par Rémi le 05/12).
 */
const TAILLE_VIGNETTE_CARTE = 44;

/** Le vert de « commande ouverte » — celui de « Prête » dans Mes commandes. */
const VERT_OUVERT = '#16a34a';
/**
 * LE ROUGE DE « COMMANDE FERMÉE » (Rémi, 18/12/2026) : la commande a été fermée
 * (dans Flaix) alors que le match n'est pas fini. L'orange disait « ça va
 * venir » — faux ici. Le `danger` de `@break-eat/brand`. Un match TERMINÉ
 * reste gris : c'est la fin normale, pas un arrêt.
 */
const ROUGE_FERME = '#c2251f';
const ROUGE_FERME_FOND = '#fdecea';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  scroll: { paddingTop: 16 },

  band: {
    backgroundColor: THEME.orange,
    // 16 → 10 : la pastille descend de 6 (marginTop 12 → 18), la bande garde
    // sa hauteur (16/11).
    paddingBottom: 10,
    paddingHorizontal: 12,
    borderBottomLeftRadius: 26,
  },
  bandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logoLieu: { marginRight: 4 },
  retour: { padding: 4, borderRadius: 8 },
  /**
   * `minWidth: 0` N'EST PAS DÉCORATIF.
   *
   * Sans lui, un nom long — « Parc des Sports Marcel-Michelin B » — pousse la
   * rangée plus large que l'écran sur react-native-web : le bandeau orange
   * s'arrête avant le bord droit, et toute la page défile de travers. C'est
   * le web qui sert l'app aux clients sans installation, donc ça se voit.
   */
  titre: {
    flex: 1,
    minWidth: 0,
    color: '#fff',
    fontSize: 18,
    fontFamily: HEAD.bold,
    paddingRight: 8,
  },

  pastille: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    marginLeft: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: THEME.radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  pastilleTexte: { color: '#fff', fontSize: 13, fontFamily: HEAD.semibold },
  // L'ÉCART SOUS L'IMAGE EST PORTÉ PAR LE CONTENEUR (16/11/2026). Posé sur la
  // pastille, dans une rangée qui passe à la ligne, il n'était pas appliqué sur
  // iPhone : la pastille touchait l'image (capture de Rémi). Le conteneur, lui,
  // le respecte toujours.
  pastilles: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 20, gap: 8 },
  pastillePlan: { backgroundColor: '#fff' },
  pastilleLegere: { backgroundColor: 'transparent', paddingHorizontal: 2 },
  pastilleNombre: { color: '#fff', fontFamily: HEAD.extrabold, fontSize: 19 },
  // Contre le bord droit de l'écran, loin de l'intitulé à sa gauche
  // (« Aucun événement programmé ») : Rémi, 15 puis 16/12/2026.
  pastilleEclairs: { marginLeft: 'auto', gap: 4 },

  mois: { marginBottom: 18 },
  suite: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, marginBottom: 12 },
  suiteTexte: { color: THEME.orangeDark, fontFamily: HEAD.bold, fontSize: 14 },
  moisTitre: {
    // En NOIR, et non en gris : c'est un repère de navigation dans une liste
    // qu'on fait défiler, pas une légende.
    // PLUS GROS (demande de Rémi, 10/11) : à 12,5 px, le mois se perdait
    // au-dessus des blasons.
    color: THEME.ink,
    fontSize: 18,
    fontFamily: HEAD.bold,
    marginLeft: 18,
    marginBottom: 12,
  },
  // Une RANGÉE de deux tuiles (01/12/2026) : la carte du match se glisse
  // entre deux rangées.
  grille: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  tuile: {
    width: '48.5%',
    alignItems: 'center',
    backgroundColor: THEME.surface,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingTop: 16,
    paddingBottom: 13,
    paddingHorizontal: 8,
    ...shadowCard,
  },
  // COMMANDE OUVERTE EN VERT (16/11) : c'est le feu vert du jour, et il ne
  // se dit QUE sur la tuile de l'événement — rien dans l'en-tête.
  tuileOuverte: { borderColor: VERT_OUVERT },
  tuileChoisie: { borderColor: THEME.ink },
  // L'opacité dit le TEMPS : le match est joué, il s'efface.
  tuilePassee: { opacity: 0.4 },
  tuileImage: { height: HAUTEUR_AFFICHE_TUILE, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  tuileNom: {
    marginTop: 10,
    color: THEME.ink,
    fontSize: 14.5,
    fontFamily: HEAD.bold,
    textAlign: 'center',
  },
  tuileJour: {
    marginTop: 3,
    fontSize: 12.5,
    color: THEME.inkSoft,
    fontFamily: FONT.medium,
    textAlign: 'center',
  },
  tuileJourOuvert: { color: VERT_OUVERT, fontFamily: FONT.bold },
  tuileJourFerme: { color: ROUGE_FERME, fontFamily: FONT.bold },


  carte: {
    backgroundColor: THEME.surface,
    borderRadius: THEME.radius.card,
    marginHorizontal: 16,
    // Entre deux rangées de tuiles (01/12/2026) : la rangée au-dessus donne
    // déjà 10 ; de l'air dessous avant la suivante.
    marginTop: 2,
    marginBottom: 12,
    padding: 15,
  },
  carteHaut: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  // La case de l'affiche en petit : la largeur d'un blason posé en paysage
  // (2 × 44), pour qu'une couverture Flaix 1200 × 630 ne soit pas un timbre.
  carteAffiche: { width: TAILLE_VIGNETTE_CARTE * 2, alignItems: 'center', justifyContent: 'center' },
  carteTextes: { flex: 1 },
  carteNom: { color: THEME.ink, fontSize: 16, fontFamily: HEAD.bold },
  carteDate: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: FONT.medium, marginTop: 3 },
  carteCompetition: { color: THEME.orangeDark, fontSize: 12.5, fontFamily: FONT.semibold, marginTop: 2 },
  tuileCompetition: { color: THEME.orangeDark, fontSize: 11.5, fontFamily: FONT.semibold, textAlign: 'center', marginTop: 1 },

  bouton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    backgroundColor: THEME.orange,
    borderRadius: THEME.radius.control,
    paddingVertical: 14,
  },
  boutonEnCours: { opacity: 0.6 },
  boutonTexte: { color: '#fff', fontSize: 15, fontFamily: HEAD.bold },

  attente: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 14,
    backgroundColor: THEME.orangeTint,
    borderRadius: THEME.radius.control,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  attenteFinie: { backgroundColor: THEME.bgSubtle },
  attenteTexte: {
    color: THEME.orangeDark,
    fontSize: 12.5,
    fontFamily: FONT.medium,
    flexShrink: 1,
  },
  attenteTexteFini: { color: THEME.inkSoft },
  attenteFermee: { backgroundColor: ROUGE_FERME_FOND },
  attenteTexteFermee: { color: ROUGE_FERME, fontFamily: FONT.bold },

  note: {
    color: THEME.grey,
    fontSize: 12.5,
    fontFamily: FONT.regular,
    lineHeight: 18,
    marginHorizontal: 18,
    marginBottom: 18,
  },

  centre: { alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 32 },
  vide: {
    color: THEME.inkSoft,
    fontSize: 13.5,
    fontFamily: FONT.medium,
    textAlign: 'center',
    lineHeight: 19,
  },
  reessayer: {
    marginTop: 4,
    backgroundColor: THEME.orangeTint,
    borderRadius: THEME.radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  reessayerTexte: { color: THEME.orange, fontSize: 13.5, fontFamily: HEAD.bold },
});
