import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PageHeader } from '@components/page-header';
import { useBottomBarSpace } from '@components/app-bottom-bar';
import { apiNotifications, type NotificationCliente } from '@lib/api/mobile-api';
import { useNotifStore } from '@store/notif.store';
import { THEME, HEAD } from '@lib/theme';
import { grouperParDate, libelleQuand } from '@lib/notifications-par-date';

/**
 * Ce que le club a annoncé.
 *
 * Un push est éphémère : balayé de l'écran, il n'existe plus. Cet écran est le
 * seul endroit où l'annonce survit — et la raison d'être du compteur sur la
 * cloche.
 *
 * L'ouverture marque tout comme lu. C'est le geste du client : il vient
 * regarder, pas accuser réception ligne par ligne. Marquer à la fermeture
 * laisserait la pastille allumée derrière lui.
 */
export function NotificationsScreen() {
  const espaceBas = useBottomBarSpace();
  const markRead = useNotifStore((e) => e.markRead);
  const [liste, setListe] = useState<NotificationCliente[]>([]);
  const [chargement, setChargement] = useState(true);
  // L'instant de référence du classement. Figé au CHARGEMENT plutôt que relu à
  // chaque rendu : sans cela, une notification pourrait changer de section
  // sous le doigt du client pendant qu'il fait défiler, au passage de minuit.
  const [maintenant, setMaintenant] = useState(() => new Date());

  const charger = useCallback(async (): Promise<boolean> => {
    try {
      const { notifications } = await apiNotifications();
      setListe(notifications);
      setMaintenant(new Date());
      return true;
    } catch (e: unknown) {
      console.warn('Notifications indisponibles:', e);
      return false;
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    // Marquées lues SEULEMENT une fois la liste affichée (audit Codex du
    // 26/11/2026) : une liste en panne ne doit pas « consommer » des annonces
    // que le client n'a pas vues. Les points de nouveauté restent visibles
    // pendant cette visite : ils disent ce qui vient d'arriver.
    void charger().then((ok) => {
      if (ok) markRead();
    });
  }, [charger, markRead]);

  // Aujourd'hui, Hier, Cette semaine, Plus ancien — voir `notifications-par-date`.
  const sections = useMemo(() => grouperParDate(liste, maintenant), [liste, maintenant]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <PageHeader title="Notifications" />

      {chargement ? (
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={THEME.orange} />
        </View>
      ) : liste.length === 0 ? (
        <View style={styles.centre}>
          <Ionicons name="notifications-off-outline" size={40} color={THEME.grey} />
          <Text style={styles.vide}>Aucune notification pour le moment.</Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(n) => n.id}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionTitre}>{section.titre}</Text>
          )}
          contentContainerStyle={[styles.liste, { paddingBottom: espaceBas }]}
          refreshControl={
            <RefreshControl refreshing={false} onRefresh={() => void charger()} tintColor={THEME.orange} />
          }
          renderItem={({ item }) => (
            <View style={[styles.carte, !item.lue && styles.carteNonLue]}>
              <View style={styles.enTete}>
                {/* Le point ne marque QUE les non-lues : tout marquer reviendrait
                    à ne rien marquer. */}
                {!item.lue && <View style={styles.point} />}
                <Text style={styles.titre}>{item.title}</Text>
              </View>
              <Text style={styles.corps}>{item.body}</Text>
              <Text style={styles.date}>{libelleQuand(new Date(item.createdAt), maintenant)}</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  vide: { color: THEME.grey, fontSize: 14, textAlign: 'center', fontFamily: HEAD.medium },

  liste: { padding: 16, gap: 12 },
  // Le même titre de section que « Mes commandes » : deux listes rangées de
  // la même façon doivent se lire de la même façon.
  sectionTitre: {
    color: THEME.inkSoft,
    fontSize: 12.5,
    fontFamily: HEAD.bold,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 6,
  },
  carte: {
    backgroundColor: THEME.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 16,
    gap: 6,
  },
  carteNonLue: { borderColor: THEME.orangeSoft, backgroundColor: THEME.orangeTint },

  enTete: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  point: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22c55e' },
  // LE TITRE EN ORANGE VIF (demande du 19/10).
  //
  // Il devient ce qu'on lit en premier dans une pile de cartes : on balaie les
  // titres, et on ne descend dans le corps que sur celui qui concerne. Le
  // corps reste en gris pour que la hierarchie tienne — deux couleurs fortes
  // l'une sous l'autre et plus rien ne ressort.
  titre: { flex: 1, color: THEME.orange, fontSize: 15.5, fontFamily: HEAD.bold },
  corps: { color: THEME.inkSoft, fontSize: 14, lineHeight: 20 },
  date: { color: THEME.grey, fontSize: 12, fontFamily: HEAD.medium },
});
