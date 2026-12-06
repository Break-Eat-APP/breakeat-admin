import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Eclair } from '@components/eclair';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@navigation/root-navigator';
import { PageHeader } from '@components/page-header';
import { QrCode } from '@components/qr-code';
import { apiAnnulerRecompense, apiRecompense, type RecompenseClient } from '@lib/api/mobile-api';
import { codeLisible, formaterEclairs, tempsRestant } from '@lib/rewards';
import { confirmAction, showAlert } from '@lib/alert';
import { messageServeur } from '@lib/message-serveur';
import { THEME, HEAD, shadowCard } from '@lib/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Recompense'>;

/** L'app redemande la récompense : un QR code frais, et « Remise » dès que l'opératrice a touché. */
const RELECTURE_MS = 5_000;

/**
 * UNE RÉCOMPENSE À MONTRER À LA BUVETTE (Rewards étape 2, 06/12/2026).
 *
 * Le QR code change toutes les 30 secondes (une capture d'écran ne sert pas
 * longtemps) ; dessous, le code de secours à 6 caractères. Les Éclairs sont
 * mis de côté pendant 15 minutes : rien n'est débité tant que l'opératrice
 * n'a pas touché « Remettre ». Refus, expiration ou annulation : ils
 * reviennent.
 */
export function RecompenseScreen({ route, navigation }: Props) {
  const { recompenseId, venueName } = route.params;
  const [r, setR] = useState<RecompenseClient | null>(null);
  const [erreur, setErreur] = useState(false);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [annulation, setAnnulation] = useState(false);
  const actif = useRef(true);
  const termine = useRef(false);

  const lire = useCallback(async () => {
    try {
      const lu = await apiRecompense(recompenseId);
      if (actif.current) {
        setR(lu);
        setErreur(false);
      }
      // Remise, refusée, annulée ou expirée : plus rien ne changera (audit
      // Codex du 06/12/2026, P2) — la minuterie cesse de relire.
      termine.current = lu.etat !== 'ACTIVE' || new Date(lu.expireLe).getTime() <= Date.now();
    } catch (e: unknown) {
      console.warn('Récompense illisible:', e);
      if (actif.current) setErreur(true);
    }
  }, [recompenseId]);

  // Relue toutes les 5 secondes tant que l'écran est affiché et la récompense en cours.
  useFocusEffect(
    useCallback(() => {
      actif.current = true;
      void lire();
      const minuterie = setInterval(() => {
        if (!termine.current) void lire();
      }, RELECTURE_MS);
      return () => {
        actif.current = false;
        clearInterval(minuterie);
      };
    }, [lire]),
  );

  useEffect(() => {
    const t = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const enCours = r?.etat === 'ACTIVE' && new Date(r.expireLe).getTime() > maintenant;
  const etat = r ? (r.etat === 'ACTIVE' && !enCours ? 'EXPIREE' : r.etat) : null;

  const annuler = () =>
    confirmAction(
      'Annuler la récompense ?',
      'Tes Éclairs te sont rendus tout de suite. Tu pourras en reprendre une quand tu veux.',
      () => {
        setAnnulation(true);
        void apiAnnulerRecompense(recompenseId)
          .then((lu) => setR(lu))
          .catch((e: unknown) => showAlert('Annulation impossible', messageServeur(e, 'Réessaie dans un instant.')))
          .finally(() => setAnnulation(false));
      },
      { confirmLabel: 'Annuler la récompense', cancelLabel: 'Garder', destructive: true },
    );

  return (
    <View style={styles.root}>
      <PageHeader title="Ta récompense" />
      {!r ? (
        <View style={styles.centre}>
          {erreur ? (
            <>
              <Ionicons name="cloud-offline-outline" size={30} color={THEME.grey} />
              <Text style={styles.texteDoux}>Impossible de lire ta récompense pour le moment.</Text>
            </>
          ) : (
            <ActivityIndicator size="large" color={THEME.orange} />
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.produit}>{r.produitNom}</Text>
          <View style={styles.ligneCout}>
            <Eclair taille={18} />
            <Text style={styles.cout}>
              {formaterEclairs(r.eclairs)} Éclairs · {r.palierNom}
              {venueName ? ` · ${venueName}` : ''}
            </Text>
          </View>

          {etat === 'ACTIVE' && r.qr ? (
            <>
              <View style={[styles.carteQr, shadowCard]}>
                <QrCode valeur={r.qr} taille={236} />
                <Text style={styles.code} accessibilityLabel={`Code ${r.codeCourt?.split('').join(' ')}`}>
                  {r.codeCourt ? codeLisible(r.codeCourt) : ''}
                </Text>
              </View>
              <Text style={styles.consigne}>Montre ce QR code à la buvette.</Text>
              <View style={styles.ligneCout}>
                <Ionicons name="time-outline" size={16} color={THEME.inkSoft} />
                <Text style={styles.texteDoux}>Valable encore {tempsRestant(r.expireLe, maintenant)}</Text>
              </View>
              <Text style={styles.note}>
                Tes Éclairs sont mis de côté : ils ne sont dépensés que quand la buvette te remet ton produit.
              </Text>
              <Pressable onPress={annuler} disabled={annulation} accessibilityRole="button" style={styles.lien}>
                <Text style={styles.lienTexte}>{annulation ? 'Un instant…' : 'Annuler'}</Text>
              </Pressable>
            </>
          ) : etat === 'REMISE' ? (
            <View style={styles.fin}>
              <Ionicons name="checkmark-circle" size={72} color="#16a34a" />
              <Text style={styles.finTitre}>Remis, bonne dégustation !</Text>
              <Text style={styles.texteDoux}>{formaterEclairs(r.eclairs)} Éclairs ont été dépensés.</Text>
              <Pressable style={styles.bouton} onPress={() => navigation.goBack()} accessibilityRole="button">
                <Text style={styles.boutonTexte}>Retour</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.fin}>
              <Ionicons name="return-down-back" size={56} color={THEME.inkSoft} />
              <Text style={styles.finTitre}>
                {etat === 'REFUSEE' ? 'La buvette n’a pas pu te la remettre' : etat === 'ANNULEE' ? 'Récompense annulée' : 'Le QR code a expiré'}
              </Text>
              <Text style={styles.texteDoux}>Tes {formaterEclairs(r.eclairs)} Éclairs te sont rendus.</Text>
              <Pressable style={styles.bouton} onPress={() => navigation.goBack()} accessibilityRole="button">
                <Text style={styles.boutonTexte}>Retour</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  scroll: { padding: 24, alignItems: 'center', gap: 12 },
  produit: { color: THEME.ink, fontSize: 28, fontFamily: HEAD.extrabold, textAlign: 'center', letterSpacing: -0.5 },
  ligneCout: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cout: { color: THEME.inkSoft, fontSize: 14, fontFamily: HEAD.semibold },
  carteQr: { backgroundColor: '#fff', borderRadius: 24, padding: 20, alignItems: 'center', gap: 12, marginTop: 8 },
  code: { color: THEME.ink, fontSize: 26, fontFamily: HEAD.extrabold, letterSpacing: 4 },
  consigne: { color: THEME.ink, fontSize: 16, fontFamily: HEAD.bold, marginTop: 6 },
  texteDoux: { color: THEME.inkSoft, fontSize: 14, fontFamily: HEAD.medium, textAlign: 'center' },
  note: { color: THEME.grey, fontSize: 12.5, textAlign: 'center', lineHeight: 18, maxWidth: 300 },
  lien: { paddingVertical: 10, paddingHorizontal: 16 },
  lienTexte: { color: THEME.inkSoft, fontSize: 14, fontFamily: HEAD.bold, textDecorationLine: 'underline' },
  fin: { alignItems: 'center', gap: 10, marginTop: 28 },
  finTitre: { color: THEME.ink, fontSize: 20, fontFamily: HEAD.bold, textAlign: 'center' },
  bouton: { backgroundColor: THEME.orange, borderRadius: 999, paddingVertical: 12, paddingHorizontal: 28, marginTop: 10 },
  boutonTexte: { color: '#fff', fontFamily: HEAD.bold, fontSize: 15 },
});
