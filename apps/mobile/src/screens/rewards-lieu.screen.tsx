import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import { PageHeader } from '@components/page-header';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import {
  apiRewardsDuLieu,
  apiUtiliserRecompense,
  type PalierRewardsLieu,
  type RewardsDuLieu,
} from '@lib/api/mobile-api';
import {
  avancementFrise,
  eclairsSignes,
  formaterEclairs,
  iconeProduit,
  libelleMouvement,
  tempsRestant,
} from '@lib/rewards';
import { confirmAction, showAlert } from '@lib/alert';
import { messageServeur } from '@lib/message-serveur';
import { useAuthStore } from '@store/auth.store';
import { THEME, HEAD, shadowCard } from '@lib/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'RewardsLieu'>;

/** Une icône qui « flotte » : pas de fond rond, une ombre portée douce (Rémi, 06/12/2026). */
const FLOTTE = {
  textShadowColor: 'rgba(0,0,0,0.22)',
  textShadowOffset: { width: 0, height: 3 },
  textShadowRadius: 8,
} as const;

/**
 * LES REWARDS D'UN LIEU (05/12/2026, ADR-0021 ; étape 2 le 06/12, point 4 bis).
 *
 * Inspiré de la structure de Kingdom (Burger King) : le solde en grand, la
 * FRISE des paliers (éclairs franchis, cadenas pour les suivants, « plus que
 * 240 Éclairs »), puis chaque palier et ses produits au choix, en cartes de
 * couleur. Icônes sans fond rond, qui flottent.
 *
 * « Utiliser » met de côté les Éclairs du palier 15 minutes et ouvre le QR
 * code ; seule l'opératrice les débite, en touchant « Remettre ».
 */
export function RewardsLieuScreen({ route, navigation }: Props) {
  const { venueId, venueName } = route.params;
  const espaceBas = useBottomBarSpace();
  const connecte = useAuthStore((s) => !!s.token);
  const [donnees, setDonnees] = useState<RewardsDuLieu | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(false);
  const [envoi, setEnvoi] = useState<string | null>(null);
  const [maintenant, setMaintenant] = useState(() => Date.now());

  const charger = useCallback(async () => {
    try {
      setDonnees(await apiRewardsDuLieu(venueId));
      setErreur(false);
    } catch (e: unknown) {
      console.warn('Rewards du lieu illisibles:', e);
      setErreur(true);
    } finally {
      setChargement(false);
    }
  }, [venueId]);

  // Relu à chaque retour sur l'écran : une commande a pu être remise, une récompense remise.
  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger, connecte]),
  );

  useEffect(() => {
    const t = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const programme = donnees?.programme;
  const titre = programme?.ouvert && programme.nom ? programme.nom : 'Rewards';
  const paliers = donnees?.paliers ?? [];
  const solde = donnees?.eclairs ?? null;
  const disponible = donnees?.disponible ?? solde ?? 0;
  const enCours =
    donnees?.enCours && donnees.enCours.etat === 'ACTIVE' && new Date(donnees.enCours.expireLe).getTime() > maintenant
      ? donnees.enCours
      : null;
  const prochain = donnees?.prochain ?? null;

  const ouvrirRecompense = (id: string) => navigation.navigate('Recompense', { recompenseId: id, venueName });

  const utiliser = (palier: PalierRewardsLieu, produit: PalierRewardsLieu['produits'][number]) => {
    if (!connecte) {
      navigation.navigate('Login', undefined);
      return;
    }
    if (enCours) {
      ouvrirRecompense(enCours.id);
      return;
    }
    confirmAction(
      `${produit.nom} pour ${formaterEclairs(palier.eclairs)} Éclairs ?`,
      'Tes Éclairs sont mis de côté 15 minutes : montre le QR code à la buvette. Ils ne sont dépensés que quand on te remet ton produit.',
      () => {
        setEnvoi(produit.id);
        void apiUtiliserRecompense(venueId, produit.id)
          .then((r) => {
            ouvrirRecompense(r.id);
            void charger();
          })
          .catch((e: unknown) => {
            showAlert('Pas possible pour le moment', messageServeur(e, 'Réessaie dans un instant.'));
            void charger();
          })
          .finally(() => setEnvoi(null));
      },
      { confirmLabel: 'Utiliser', cancelLabel: 'Pas maintenant' },
    );
  };

  return (
    <View style={styles.root}>
      <PageHeader title={titre} />
      {chargement ? (
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={THEME.orange} />
        </View>
      ) : erreur || !programme ? (
        <View style={styles.centre}>
          <Ionicons name="cloud-offline-outline" size={30} color={THEME.grey} />
          <Text style={styles.vide}>Impossible de lire tes Éclairs pour le moment.</Text>
          <Pressable style={styles.bouton} onPress={() => void charger()} accessibilityRole="button">
            <Text style={styles.boutonTexte}>Réessayer</Text>
          </Pressable>
        </View>
      ) : !programme.ouvert ? (
        <View style={styles.centre}>
          <Ionicons name="flash-outline" size={38} color={THEME.grey} />
          <Text style={styles.vide}>
            {venueName ? `${venueName} n’a pas encore ouvert son programme Rewards.` : 'Ce lieu n’a pas encore ouvert son programme Rewards.'}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: espaceBas + 16 }]}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void charger()} tintColor={THEME.orange} />}
        >
          {/* Le solde et la frise */}
          <View style={[styles.hero, shadowCard]}>
            {connecte && solde !== null ? (
              <>
                <View style={styles.heroLigne}>
                  <Ionicons name="flash" size={40} color="#FFD84D" style={FLOTTE} />
                  <Text style={styles.heroTotal} accessibilityLabel={`${disponible} Éclairs disponibles`}>
                    {formaterEclairs(disponible)}
                  </Text>
                </View>
                <Text style={styles.heroUnite}>Éclairs disponibles</Text>
                {(donnees?.misDeCote ?? 0) > 0 ? (
                  <Text style={styles.heroSous}>+ {formaterEclairs(donnees?.misDeCote ?? 0)} mis de côté pour ta récompense</Text>
                ) : (
                  <Text style={styles.heroSous}>
                    {venueName ? `${venueName} · ` : ''}saison {donnees?.saison}
                  </Text>
                )}
                {paliers.length > 0 ? <Frise paliers={paliers} disponible={disponible} /> : null}
                {prochain ? (
                  <Text style={styles.heroProchain}>
                    Plus que {formaterEclairs(prochain.manque)} Éclairs pour « {prochain.nom} »
                  </Text>
                ) : paliers.length > 0 ? (
                  <Text style={styles.heroProchain}>Tous les paliers sont à ta portée !</Text>
                ) : null}
              </>
            ) : (
              <>
                <Ionicons name="flash" size={44} color="#FFD84D" style={FLOTTE} />
                <Text style={styles.heroInvite}>Connecte-toi pour gagner des Éclairs et les dépenser ici</Text>
                <Pressable style={styles.boutonBlanc} onPress={() => navigation.navigate('Login', undefined)} accessibilityRole="button">
                  <Text style={styles.boutonBlancTexte}>Me connecter</Text>
                </Pressable>
              </>
            )}
          </View>

          {/* La récompense en cours */}
          {enCours ? (
            <Pressable style={[styles.enCours, shadowCard]} onPress={() => ouvrirRecompense(enCours.id)} accessibilityRole="button">
              <Ionicons name="qr-code" size={30} color={THEME.orange} />
              <View style={{ flex: 1 }}>
                <Text style={styles.enCoursTitre}>{enCours.produitNom} t’attend</Text>
                <Text style={styles.enCoursSous}>Montre le QR code à la buvette · encore {tempsRestant(enCours.expireLe, maintenant)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={THEME.grey} />
            </Pressable>
          ) : null}

          {/* Les paliers */}
          {paliers.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitre}>Tes récompenses</Text>
              {paliers.map((p) => {
                const atteint = connecte && disponible >= p.eclairs;
                const couleur = p.couleur ?? THEME.orange;
                return (
                  <View key={p.id} style={styles.palier}>
                    <View style={styles.palierTete}>
                      <Ionicons name={atteint ? 'flash' : 'lock-closed'} size={18} color={atteint ? couleur : THEME.grey} />
                      <Text style={styles.palierSeuil}>{formaterEclairs(p.eclairs)}</Text>
                      <Text style={styles.palierNom} numberOfLines={1}>
                        {p.nom}
                      </Text>
                      {!atteint && connecte ? (
                        <Text style={styles.palierManque}>encore {formaterEclairs(p.eclairs - disponible)}</Text>
                      ) : null}
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.produits}>
                      {p.produits.map((pr) => (
                        <View key={pr.id} style={[styles.produit, { backgroundColor: couleur }, !atteint && styles.produitVerrouille]}>
                          <View style={styles.produitVisuel}>
                            {pr.imageUrl ? (
                              <Image source={{ uri: pr.imageUrl }} style={styles.produitImage} resizeMode="contain" />
                            ) : (
                              <Ionicons name={iconeProduit(pr.nom)} size={52} color="#fff" style={FLOTTE} />
                            )}
                          </View>
                          <Text style={styles.produitNom} numberOfLines={2}>
                            {pr.nom}
                          </Text>
                          <Pressable
                            style={[styles.utiliser, !atteint && styles.utiliserInactif]}
                            disabled={(!atteint && connecte) || envoi !== null}
                            onPress={() => utiliser(p, pr)}
                            accessibilityRole="button"
                            accessibilityLabel={`Utiliser ${p.eclairs} Éclairs pour ${pr.nom}`}
                          >
                            {envoi === pr.id ? (
                              <ActivityIndicator size="small" color={couleur} />
                            ) : (
                              <Text style={[styles.utiliserTexte, { color: atteint ? couleur : THEME.grey }]}>
                                {!connecte ? 'Me connecter' : !atteint ? 'Verrouillé' : enCours ? '1 à la fois' : 'Utiliser'}
                              </Text>
                            )}
                          </Pressable>
                        </View>
                      ))}
                    </ScrollView>
                  </View>
                );
              })}
            </View>
          ) : null}

          <View style={styles.carte}>
            <Text style={styles.carteTitre}>Comment ça marche</Text>
            <Ligne icone="phone-portrait-outline" texte="Commande depuis BreakEat, en étant connecté." />
            <Ligne
              icone="flash-outline"
              texte={`${formaterEclairs(programme.eclairsParEuro ?? 0)} Éclairs par euro dépensé, dès que ta commande est récupérée à la buvette.`}
            />
            <Ligne icone="gift-outline" texte="Dépense-les quand tu veux sur un palier, ou garde-les pour un palier plus haut." />
            <Ligne icone="calendar-outline" texte="Tes Éclairs repartent de zéro à chaque nouvelle saison." />
          </View>

          {connecte && donnees && donnees.mouvements.length > 0 ? (
            <View style={styles.carte}>
              <Text style={styles.carteTitre}>Ton historique</Text>
              {donnees.mouvements.map((m) => (
                <View key={m.id} style={styles.mouvement}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mouvementLibelle}>{libelleMouvement(m)}</Text>
                    <Text style={styles.mouvementDate}>
                      {new Date(m.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                    </Text>
                  </View>
                  <Text style={[styles.mouvementEclairs, m.eclairs < 0 && styles.mouvementNegatif]}>{eclairsSignes(m.eclairs)}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

/** La frise : les paliers à égale distance, l'avancée en blanc, un éclair ou un cadenas par cran. */
function Frise({ paliers, disponible }: { paliers: PalierRewardsLieu[]; disponible: number }) {
  const avance = avancementFrise(
    paliers.map((p) => p.eclairs),
    disponible,
  );
  const n = paliers.length;
  return (
    <View style={styles.frise} accessibilityLabel={`Frise des paliers, ${Math.round(avance * 100)} %`}>
      <View style={styles.friseRail}>
        <View style={[styles.friseAvance, { width: `${avance * 100}%` }]} />
      </View>
      {paliers.map((p, i) => {
        const atteint = disponible >= p.eclairs;
        return (
          <View key={p.id} style={[styles.friseCran, { left: `${((i + 1) / n) * 100}%` }]}>
            <Ionicons
              name={atteint ? 'flash' : 'lock-closed'}
              size={atteint ? 22 : 16}
              color={atteint ? '#FFD84D' : 'rgba(255,255,255,0.75)'}
              style={atteint ? FLOTTE : undefined}
            />
            <Text style={[styles.friseSeuil, !atteint && styles.friseSeuilVerrouille]}>{formaterEclairs(p.eclairs)}</Text>
          </View>
        );
      })}
    </View>
  );
}

function Ligne({ icone, texte }: { icone: keyof typeof Ionicons.glyphMap; texte: string }) {
  return (
    <View style={styles.ligne}>
      <Ionicons name={icone} size={18} color={THEME.orange} />
      <Text style={styles.ligneTexte}>{texte}</Text>
    </View>
  );
}

const CRAN = 44;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  vide: { color: THEME.inkSoft, fontSize: 14.5, textAlign: 'center', fontFamily: HEAD.medium, lineHeight: 21 },
  scroll: { padding: 16, gap: 16 },

  hero: { backgroundColor: THEME.orange, borderRadius: 24, paddingTop: 22, paddingBottom: 18, paddingHorizontal: 20, alignItems: 'center' },
  heroLigne: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroTotal: { color: '#fff', fontSize: 48, fontFamily: HEAD.extrabold, letterSpacing: -1.5 },
  heroUnite: { color: '#fff', fontSize: 15, fontFamily: HEAD.bold, marginTop: -4 },
  heroSous: { color: 'rgba(255,255,255,0.88)', fontSize: 12.5, fontFamily: HEAD.medium, marginTop: 6 },
  heroProchain: { color: '#fff', fontSize: 13.5, fontFamily: HEAD.bold, marginTop: 4, textAlign: 'center' },
  heroInvite: { color: '#fff', fontSize: 17, fontFamily: HEAD.bold, textAlign: 'center', marginTop: 6 },
  boutonBlanc: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22, marginTop: 14 },
  boutonBlancTexte: { color: THEME.orangeDark, fontFamily: HEAD.bold, fontSize: 14.5 },

  frise: { alignSelf: 'stretch', height: 62, marginTop: 14, marginRight: CRAN / 2, marginLeft: 4 },
  friseRail: { position: 'absolute', left: 0, right: 0, top: 10, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' },
  friseAvance: { height: 6, borderRadius: 3, backgroundColor: '#fff' },
  friseCran: { position: 'absolute', top: 0, width: CRAN, marginLeft: -CRAN / 2, alignItems: 'center', gap: 4 },
  friseSeuil: { color: '#fff', fontSize: 11.5, fontFamily: HEAD.bold },
  friseSeuilVerrouille: { color: 'rgba(255,255,255,0.75)' },

  enCours: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: THEME.surface,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: THEME.orangeSoft,
    padding: 14,
  },
  enCoursTitre: { color: THEME.ink, fontSize: 15, fontFamily: HEAD.bold },
  enCoursSous: { color: THEME.inkSoft, fontSize: 12.5, fontFamily: HEAD.medium, marginTop: 2 },

  section: { gap: 14 },
  sectionTitre: { color: THEME.ink, fontSize: 19, fontFamily: HEAD.extrabold, letterSpacing: -0.3 },
  palier: { gap: 10 },
  palierTete: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  palierSeuil: { color: THEME.ink, fontSize: 16, fontFamily: HEAD.extrabold },
  palierNom: { flex: 1, color: THEME.inkSoft, fontSize: 14, fontFamily: HEAD.semibold, marginLeft: 4 },
  palierManque: { color: THEME.grey, fontSize: 12.5, fontFamily: HEAD.semibold },
  produits: { gap: 12, paddingRight: 4 },
  produit: { width: 148, borderRadius: 20, padding: 12, gap: 8 },
  produitVerrouille: { opacity: 0.5 },
  produitVisuel: { height: 78, alignItems: 'center', justifyContent: 'center' },
  produitImage: { width: 84, height: 78 },
  produitNom: { color: '#fff', fontSize: 15, fontFamily: HEAD.bold, minHeight: 38 },
  utiliser: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 8, alignItems: 'center' },
  utiliserInactif: { backgroundColor: 'rgba(255,255,255,0.85)' },
  utiliserTexte: { fontSize: 13.5, fontFamily: HEAD.extrabold },

  carte: { backgroundColor: THEME.surface, borderRadius: 18, borderWidth: 1, borderColor: THEME.border, padding: 16, gap: 12 },
  carteTitre: { color: THEME.ink, fontSize: 16, fontFamily: HEAD.bold },
  ligne: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  ligneTexte: { flex: 1, color: THEME.inkSoft, fontSize: 14, lineHeight: 20 },

  mouvement: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mouvementLibelle: { color: THEME.ink, fontSize: 14, fontFamily: HEAD.semibold },
  mouvementDate: { color: THEME.grey, fontSize: 12, fontFamily: HEAD.medium, marginTop: 2 },
  mouvementEclairs: { color: THEME.orangeDark, fontSize: 15, fontFamily: HEAD.bold },
  mouvementNegatif: { color: THEME.inkSoft },

  bouton: { backgroundColor: THEME.orange, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22 },
  boutonTexte: { color: '#fff', fontFamily: HEAD.bold, fontSize: 14.5 },
});
