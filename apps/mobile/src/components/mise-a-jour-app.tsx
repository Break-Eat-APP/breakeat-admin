import React from 'react';
import { Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Eclair } from '@components/eclair';
import { HEAD, FONT, THEME } from '@lib/theme';
import { lienMiseAJour, nomDuStore } from '@lib/version-app';

/**
 * « METS À JOUR BREAKEAT » (07/12/2026, Rémi : pilotée par le serveur).
 *
 * - `obligatoire` : la version installée n'est plus prise en charge. Pas de
 *   « Plus tard » ; seulement « J'ai une commande en cours », qui retire
 *   l'écran 30 minutes et ouvre « Mes commandes » — une commande ne se perd
 *   jamais derrière une mise à jour.
 * - `conseillee` : une nouvelle version existe ; « Plus tard » la repropose
 *   dans 3 jours.
 */
export async function ouvrirLeStore(): Promise<void> {
  const lien = lienMiseAJour(Platform.OS);
  if (!lien) return;
  try {
    await Linking.openURL(lien.app);
  } catch {
    await Linking.openURL(lien.web).catch(() => undefined);
  }
}

export function MiseAJourApp({
  mode,
  message,
  onPlusTard,
  onCommandeEnCours,
}: {
  mode: 'obligatoire' | 'conseillee' | null;
  message: string | null;
  onPlusTard: () => void;
  onCommandeEnCours: () => void;
}) {
  const obligatoire = mode === 'obligatoire';
  const store = nomDuStore(Platform.OS);
  return (
    <Modal
      visible={mode !== null}
      transparent
      animationType="fade"
      // Android « retour » : rien pour l'écran obligatoire, « Plus tard » sinon.
      onRequestClose={obligatoire ? () => undefined : onPlusTard}
    >
      <View style={[styles.voile, obligatoire && styles.voilePlein]}>
        <View style={styles.feuille} accessibilityViewIsModal>
          <Eclair taille={64} teinte="jaune" flotte />
          <Text style={styles.titre} accessibilityRole="header">
            {obligatoire ? 'Mets à jour BreakEat' : 'Une nouvelle version de BreakEat'}
          </Text>
          <Text style={styles.texte}>
            {obligatoire
              ? `Cette version de l'app n'est plus prise en charge. Installe la dernière depuis ${store} pour continuer à commander.`
              : `Elle est disponible sur ${store} : installe-la pour profiter des dernières nouveautés.`}
          </Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <Pressable
            onPress={() => void ouvrirLeStore()}
            accessibilityRole="button"
            style={({ pressed }) => [styles.bouton, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.boutonTexte}>Mettre à jour</Text>
          </Pressable>
          <Pressable
            onPress={obligatoire ? onCommandeEnCours : onPlusTard}
            accessibilityRole="button"
            hitSlop={8}
            style={styles.lien}
          >
            <Text style={styles.lienTexte}>{obligatoire ? "J'ai une commande en cours" : 'Plus tard'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  voile: { flex: 1, backgroundColor: 'rgba(20, 12, 8, 0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  voilePlein: { backgroundColor: THEME.orange },
  feuille: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#fff',
    borderRadius: 26,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 12,
  },
  titre: { fontFamily: HEAD.extrabold, fontSize: 22, color: THEME.ink, textAlign: 'center', marginTop: 4 },
  texte: { fontFamily: FONT.regular, fontSize: 15, lineHeight: 21, color: THEME.inkSoft, textAlign: 'center' },
  message: { fontFamily: FONT.semibold, fontSize: 14.5, lineHeight: 20, color: THEME.ink, textAlign: 'center' },
  bouton: {
    alignSelf: 'stretch',
    marginTop: 8,
    backgroundColor: THEME.orange,
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
  },
  boutonTexte: { fontFamily: HEAD.extrabold, fontSize: 16, color: '#fff' },
  lien: { paddingVertical: 6 },
  lienTexte: { fontFamily: HEAD.bold, fontSize: 14.5, color: THEME.orangeDark },
});
