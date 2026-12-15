import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect, useRoute, type RouteProp } from '@react-navigation/native';
import { PageHeader } from '@components/page-header';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { CarteJoueur } from '@components/volt-club/carte-joueur';
import { DefiVolt } from '@components/volt-club/defi-volt';
import { GrandeCarte } from '@components/volt-club/grande-carte';
import { RevelationCarte } from '@components/volt-club/revelation-carte';
import { MotVolt } from '@components/mot-volt';
import { FondCollection } from '@components/volt-club/fond-collection';
import {
  apiRevendreCarte,
  apiVoltClub,
  type CarteVoltClub,
  type VoltClub,
} from '@lib/api/mobile-api';
import {
  compteAlbum,
  libelleAlbum,
  noterNouvelles,
  oublierNouvelles,
  restaurerNouvelles,
} from '@lib/volt-club';
import { formaterEclairs } from '@lib/rewards';
import { confirmAction, showAlert } from '@lib/alert';
import { HEAD, THEME, shadowCard } from '@lib/theme';
import type { RootStackParamList } from '@navigation/root-navigator';

/**
 * VOLT CLUB, L'ÉCRAN DU CLIENT (08/12/2026, ADR-0027 ; Rémi : « des cartes à
 * collectionner des joueurs de chaque équipe… façon Pokémon… Chaque carte se
 * débloque en fonction d'un défi… Tu peux les revendre contre des bonus
 * éclairs »).
 *
 * Ouvert depuis « Mon VOLT » d'un lieu (client connecté). En tête, l'album
 * (combien de cartes à soi) ; puis les défis du club et leurs missions, chacune
 * avec sa jauge et ses cartes ; puis l'album complet. Toucher une carte
 * l'ouvre en grand (revente, ou la mission qui la débloque). Une carte gagnée
 * depuis la dernière visite se RÉVÈLE en arrivant (`RevelationCarte`).
 *
 * Le serveur décide de tout (cartes gagnées, avancement, prix de revente) ;
 * l'écran relit à chaque retour.
 */
export function VoltClubScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'VoltClub'>>();
  const { venueId, venueName } = route.params;
  const espaceBas = useBottomBarSpace();
  const { width } = useWindowDimensions();
  const [club, setClub] = useState<VoltClub | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(false);
  const [aReveler, setAReveler] = useState<CarteVoltClub[]>([]);
  const [ouverte, setOuverte] = useState<CarteVoltClub | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    try {
      const [c] = await Promise.all([apiVoltClub(venueId), restaurerNouvelles(venueId)]);
      setClub(c);
      setErreur(false);
      // Les nouvelles de CETTE lecture, plus celles vues par l'écran du lieu.
      const ids = new Set(noterNouvelles(venueId, c.cartes));
      const nouvelles = c.cartes.filter((x) => ids.has(x.id) && x.gagnee);
      if (nouvelles.length > 0) setAReveler(nouvelles);
    } catch (e: unknown) {
      console.warn('VOLT CLUB illisible:', e);
      setErreur(true);
    } finally {
      setChargement(false);
    }
  }, [venueId]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger]),
  );

  const finirRevelation = () => {
    oublierNouvelles(venueId);
    setAReveler([]);
  };

  const revendre = (c: CarteVoltClub) => {
    confirmAction(
      `Revendre ${c.nom} ?`,
      `Le club te donne ${formaterEclairs(c.valeurRevente)} Éclairs. La carte quitte ton album et ne se regagne pas.`,
      () => {
        setEnvoi(true);
        apiRevendreCarte(c.id)
          .then((r) => {
            setOuverte(null);
            showAlert(
              'Carte revendue',
              `+${formaterEclairs(r.eclairs)} Éclairs. Ton solde : ${formaterEclairs(r.solde)}.`,
            );
            return charger();
          })
          .catch((e: unknown) =>
            showAlert(
              'Revente impossible',
              e instanceof Error ? e.message : 'Réessaie dans un instant.',
            ),
          )
          .finally(() => setEnvoi(false));
      },
      { confirmLabel: 'Revendre', destructive: true },
    );
  };

  // Trois cartes par rangée, la marge de l'écran et les écarts déduits.
  const largeurCarte = Math.floor((Math.min(width, 520) - 32 - 2 * 12) / 3);
  const album = club ? compteAlbum(club.cartes) : { gagnees: 0, total: 0 };
  const avance = album.total > 0 ? album.gagnees / album.total : 0;
  // Dans l'album : les gagnées d'abord, puis celles à gagner, les revendues à la fin.
  const rang = (c: CarteVoltClub) => (c.gagnee ? 0 : c.revendue ? 2 : 1);
  const albumTrie = club ? [...club.cartes].sort((a, b) => rang(a) - rang(b)) : [];

  return (
    <View style={styles.root}>
      <PageHeader title="VOLT CLUB" />
      {chargement ? (
        <View style={styles.centre}>
          <ActivityIndicator color={THEME.orange} />
        </View>
      ) : erreur || !club ? (
        <View style={styles.centre}>
          <Text style={styles.vide}>Impossible de lire ta collection pour l’instant.</Text>
          {/* Un bouton, pas « tire vers le bas » : cet état n'est pas dans une
              liste qui défile, le geste n'y ferait rien (audit Codex du 08/12). */}
          <Pressable
            style={styles.reessayer}
            onPress={() => {
              setChargement(true);
              void charger();
            }}
            accessibilityRole="button"
          >
            <Text style={styles.reessayerTexte}>Réessayer</Text>
          </Pressable>
        </View>
      ) : club.cartes.length === 0 ? (
        <View style={styles.centre}>
          <Text style={styles.vide}>
            {venueName
              ? `${venueName} n’a pas encore créé ses cartes de joueurs.`
              : 'Ce club n’a pas encore créé ses cartes de joueurs.'}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: espaceBas + 16 }]}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={() => void charger()}
              tintColor={THEME.orange}
            />
          }
        >
          <View style={[styles.hero, shadowCard]}>
            {/* Le même fond que l'entrée de « Mon VOLT » (15/12/2026). */}
            <FondCollection url={club.fondUrl} arrondi={24} />
            <View style={styles.heroLigne}>
              <MotVolt taille={30} />
              <Text style={styles.heroClub}>CLUB</Text>
            </View>
            <Text style={styles.heroTotal} accessibilityLabel={libelleAlbum(album)}>
              {album.gagnees}
              <Text style={styles.heroSur}> / {album.total} cartes</Text>
            </Text>
            <View style={styles.heroRail}>
              <View style={[styles.heroAvance, { width: `${avance * 100}%` }]} />
            </View>
            <Text style={styles.heroSous}>
              {venueName ? `${venueName} · ` : ''}saison {club.saison}
            </Text>
            {!club.ouvert ? (
              <Text style={styles.heroFerme}>
                Le programme est en pause : tes cartes restent dans ton album.
              </Text>
            ) : null}
          </View>

          {club.defis.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitre}>Les défis</Text>
              <Text style={styles.aide}>
                Touche un défi pour voir ses missions. Réussis-les dans l’ordre : chacune débloque
                ses cartes.
              </Text>
              {club.defis.map((d) => (
                <DefiVolt key={d.id} defi={d} cartes={club.cartes} onCarte={setOuverte} />
              ))}
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitre}>Mon album</Text>
            <View style={styles.grille}>
              {albumTrie.map((c) => (
                <CarteJoueur
                  key={c.id}
                  carte={c}
                  largeur={largeurCarte}
                  onPress={() => setOuverte(c)}
                />
              ))}
            </View>
          </View>
        </ScrollView>
      )}

      <GrandeCarte
        carte={ouverte}
        ouvert={club?.ouvert ?? false}
        defis={club?.defis ?? []}
        envoi={envoi}
        onRevendre={revendre}
        onFermer={() => setOuverte(null)}
      />
      <RevelationCarte cartes={aReveler} onFermer={finirRevelation} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  reessayer: {
    marginTop: 16,
    backgroundColor: THEME.orange,
    borderRadius: 999,
    paddingVertical: 11,
    paddingHorizontal: 26,
  },
  reessayerTexte: { color: '#fff', fontSize: 15, fontFamily: HEAD.bold },
  vide: {
    color: THEME.inkSoft,
    fontSize: 14.5,
    textAlign: 'center',
    fontFamily: HEAD.medium,
    lineHeight: 21,
  },
  scroll: { padding: 16, gap: 18 },

  // Le bandeau de l'album : sombre, pour que les couleurs des cartes ressortent.
  hero: { backgroundColor: THEME.ink, borderRadius: 24, padding: 20, alignItems: 'center' },
  heroLigne: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroClub: { color: '#fff', fontSize: 22, fontFamily: HEAD.extrabold, letterSpacing: 2 },
  heroTotal: {
    color: '#fff',
    fontSize: 44,
    fontFamily: HEAD.extrabold,
    marginTop: 6,
    letterSpacing: -1,
  },
  heroSur: {
    fontSize: 17,
    fontFamily: HEAD.bold,
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: 0,
  },
  heroRail: {
    alignSelf: 'stretch',
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginTop: 10,
    overflow: 'hidden',
  },
  heroAvance: { height: 8, borderRadius: 4, backgroundColor: THEME.orange },
  heroSous: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12.5,
    fontFamily: HEAD.medium,
    marginTop: 10,
  },
  heroFerme: {
    color: '#FFD84D',
    fontSize: 12.5,
    fontFamily: HEAD.bold,
    marginTop: 6,
    textAlign: 'center',
  },

  section: { gap: 12 },
  sectionTitre: { color: THEME.ink, fontSize: 20, fontFamily: HEAD.extrabold },
  aide: { color: THEME.inkSoft, fontSize: 13, fontFamily: HEAD.medium, marginTop: -6 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
