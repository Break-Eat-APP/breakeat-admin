import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import { PageHeader } from '@components/page-header';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { apiRewardsDuLieu, type RewardsDuLieu } from '@lib/api/mobile-api';
import { eclairsSignes, formaterEclairs, libelleMouvement } from '@lib/rewards';
import { useAuthStore } from '@store/auth.store';
import { THEME, HEAD, shadowCard } from '@lib/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'RewardsLieu'>;

/**
 * LES REWARDS D'UN LIEU (05/12/2026, ADR-0021) — étape 1.
 *
 * Le total d'Éclairs du client dans CE lieu pour la saison, comment on en
 * gagne, et d'où viennent les siens. Le chemin des récompenses (des étapes,
 * chacune débloque un produit) arrive à l'étape 2, avec le design de Rémi :
 * cet écran reste volontairement simple, aux couleurs de l'app.
 *
 * Le client ne fait que lire : les Éclairs arrivent quand la buvette marque sa
 * commande « remise » dans Flaix.
 */
export function RewardsLieuScreen({ route, navigation }: Props) {
  const { venueId, venueName } = route.params;
  const espaceBas = useBottomBarSpace();
  const connecte = useAuthStore((s) => !!s.token);
  const [donnees, setDonnees] = useState<RewardsDuLieu | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(false);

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

  // Relu à chaque retour sur l'écran : une commande a pu être remise entre-temps.
  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger, connecte]),
  );

  const programme = donnees?.programme;
  const titre = programme?.ouvert && programme.nom ? programme.nom : 'Rewards';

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
          <Ionicons name="flash-outline" size={34} color={THEME.grey} />
          <Text style={styles.vide}>
            {venueName ? `${venueName} n’a pas encore ouvert son programme Rewards.` : 'Ce lieu n’a pas encore ouvert son programme Rewards.'}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: espaceBas + 16 }]}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void charger()} tintColor={THEME.orange} />}
        >
          <View style={[styles.hero, shadowCard]}>
            <View style={styles.heroIcone}>
              <Ionicons name="flash" size={26} color={THEME.orange} />
            </View>
            {connecte && donnees?.eclairs !== null && donnees?.eclairs !== undefined ? (
              <>
                <Text style={styles.heroTotal} accessibilityLabel={`${donnees.eclairs} Éclairs`}>
                  {formaterEclairs(donnees.eclairs)}
                </Text>
                <Text style={styles.heroUnite}>Éclairs</Text>
                <Text style={styles.heroSous}>
                  {venueName ? `${venueName} · ` : ''}saison {donnees.saison}
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.heroInvite}>Connecte-toi pour gagner des Éclairs</Text>
                <Pressable
                  style={styles.boutonBlanc}
                  onPress={() => navigation.navigate('Login', undefined)}
                  accessibilityRole="button"
                >
                  <Text style={styles.boutonBlancTexte}>Me connecter</Text>
                </Pressable>
              </>
            )}
          </View>

          <View style={styles.carte}>
            <Text style={styles.carteTitre}>Comment gagner des Éclairs</Text>
            <Ligne icone="phone-portrait-outline" texte="Commande depuis BreakEat, en étant connecté." />
            <Ligne
              icone="flash-outline"
              texte={`${formaterEclairs(programme.eclairsParEuro ?? 0)} Éclairs par euro dépensé, dès que ta commande est récupérée à la buvette.`}
            />
            <Ligne icone="trophy-outline" texte="Bientôt : le chemin des récompenses. Chaque étape débloque un produit offert." />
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
                  <Text style={[styles.mouvementEclairs, m.eclairs < 0 && styles.mouvementNegatif]}>
                    {eclairsSignes(m.eclairs)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>
      )}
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  vide: { color: THEME.inkSoft, fontSize: 14.5, textAlign: 'center', fontFamily: HEAD.medium, lineHeight: 21 },
  scroll: { padding: 16, gap: 14 },

  hero: {
    backgroundColor: THEME.orange,
    borderRadius: 22,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  heroIcone: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  heroTotal: { color: '#fff', fontSize: 44, fontFamily: HEAD.extrabold, letterSpacing: -1 },
  heroUnite: { color: '#fff', fontSize: 16, fontFamily: HEAD.bold, marginTop: -2 },
  heroSous: { color: 'rgba(255,255,255,0.88)', fontSize: 13, fontFamily: HEAD.medium, marginTop: 8 },
  heroInvite: { color: '#fff', fontSize: 17, fontFamily: HEAD.bold, textAlign: 'center' },
  boutonBlanc: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22, marginTop: 14 },
  boutonBlancTexte: { color: THEME.orangeDark, fontFamily: HEAD.bold, fontSize: 14.5 },

  carte: {
    backgroundColor: THEME.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 16,
    gap: 12,
  },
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
