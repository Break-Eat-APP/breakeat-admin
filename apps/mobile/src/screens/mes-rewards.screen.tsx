import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import { PageHeader } from '@components/page-header';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { ImageDuLieu } from '@components/image-du-lieu';
import { apiMesRewards, type MesRewards } from '@lib/api/mobile-api';
import { formaterEclairs } from '@lib/rewards';
import { THEME, HEAD } from '@lib/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'MesRewards'>;

/**
 * MES REWARDS (05/12/2026, ADR-0021) — l'éclair à côté du profil.
 *
 * Un programme Rewards appartient à un LIEU, pas à l'app (Rémi, 05/12) : cet
 * écran liste les lieux où le client a des Éclairs cette saison ; un appui
 * ouvre les Rewards de ce lieu.
 */
export function MesRewardsScreen({ navigation }: Props) {
  const espaceBas = useBottomBarSpace();
  const [donnees, setDonnees] = useState<MesRewards | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(false);

  const charger = useCallback(async () => {
    try {
      setDonnees(await apiMesRewards());
      setErreur(false);
    } catch (e: unknown) {
      console.warn('Mes Rewards illisibles:', e);
      setErreur(true);
    } finally {
      setChargement(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger]),
  );

  return (
    <View style={styles.root}>
      <PageHeader title="Mes Éclairs" />
      {chargement ? (
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={THEME.orange} />
        </View>
      ) : erreur ? (
        <View style={styles.centre}>
          <Ionicons name="cloud-offline-outline" size={30} color={THEME.grey} />
          <Text style={styles.vide}>Impossible de lire tes Éclairs pour le moment.</Text>
          <Pressable style={styles.bouton} onPress={() => void charger()} accessibilityRole="button">
            <Text style={styles.boutonTexte}>Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={donnees?.lieux ?? []}
          keyExtractor={(l) => l.venueId}
          contentContainerStyle={[styles.liste, { paddingBottom: espaceBas + 16 }]}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void charger()} tintColor={THEME.orange} />}
          ListHeaderComponent={
            donnees ? <Text style={styles.saison}>Saison {donnees.saison}</Text> : null
          }
          ListEmptyComponent={
            <View style={styles.videBloc}>
              <Ionicons name="flash-outline" size={34} color={THEME.orange} />
              <Text style={styles.vide}>
                Tu n’as pas encore d’Éclairs. Commande depuis BreakEat dans un lieu qui a un programme Rewards :
                tes Éclairs arrivent dès que ta commande est récupérée.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.carte}
              onPress={() => navigation.navigate('RewardsLieu', { venueId: item.venueId, venueName: item.nom })}
              accessibilityRole="button"
              accessibilityLabel={`${item.nom}, ${item.eclairs} Éclairs`}
            >
              <ImageDuLieu nom={item.nom} logoUrl={item.logoUrl} photoUrl={item.photoUrl} hauteur={44} rayon={10} />
              <View style={{ flex: 1 }}>
                <Text style={styles.nom} numberOfLines={1}>
                  {item.nom}
                </Text>
                <Text style={styles.programme} numberOfLines={1}>
                  {item.programme}
                  {item.ouvert ? '' : ' · fermé'}
                </Text>
              </View>
              <View style={styles.total}>
                <Ionicons name="flash" size={15} color={THEME.orange} />
                <Text style={styles.totalTexte}>{formaterEclairs(item.eclairs)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={THEME.grey} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  videBloc: { alignItems: 'center', gap: 12, paddingTop: 48, paddingHorizontal: 16 },
  vide: { color: THEME.inkSoft, fontSize: 14.5, textAlign: 'center', fontFamily: HEAD.medium, lineHeight: 21 },
  liste: { padding: 16, gap: 12 },
  saison: {
    color: THEME.inkSoft,
    fontSize: 12.5,
    fontFamily: HEAD.bold,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  carte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: THEME.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 14,
  },
  nom: { color: THEME.ink, fontSize: 15.5, fontFamily: HEAD.bold },
  programme: { color: THEME.inkSoft, fontSize: 13, fontFamily: HEAD.medium, marginTop: 2 },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.orangeTint,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  totalTexte: { color: THEME.orangeDark, fontSize: 14, fontFamily: HEAD.bold },
  bouton: { backgroundColor: THEME.orange, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22 },
  boutonTexte: { color: '#fff', fontFamily: HEAD.bold, fontSize: 14.5 },
});
