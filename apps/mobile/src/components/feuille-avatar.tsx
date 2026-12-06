import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { THEME, FONT } from '@lib/theme';
import { apiMettreAJourProfil, type MonProfil } from '@lib/api/mobile-api';
import { messageServeur } from '@lib/message-serveur';
import { GrilleAvatars } from '@components/choix-profil';

/**
 * « CHANGER D'AVATAR » (06/12/2026), depuis le profil. Le choix s'enregistre
 * tout de suite ; « Mes initiales » revient au rond avec les lettres.
 */
export function FeuilleAvatar({
  visible,
  profil,
  onTermine,
}: {
  visible: boolean;
  profil: MonProfil | null;
  /** Le profil enregistré, ou `null` si rien n'a changé. */
  onTermine: (profil: MonProfil | null) => void;
}) {
  const insets = useSafeAreaInsets();
  const [envoi, setEnvoi] = useState<string | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    if (visible) setErreur('');
  }, [visible]);

  const choisir = async (avatarId: string) => {
    setEnvoi(avatarId || 'initiales');
    setErreur('');
    try {
      onTermine(await apiMettreAJourProfil({ avatarId }));
    } catch (e) {
      setErreur(messageServeur(e, 'Enregistrement impossible.'));
    } finally {
      setEnvoi(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => onTermine(null)}>
      <View style={styles.fond}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => onTermine(null)} accessible={false} />
        <View style={[styles.feuille, { paddingBottom: 24 + insets.bottom }]}>
          <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
            <View style={styles.entete}>
              <Text style={styles.titre}>Choisis ton avatar</Text>
              {envoi ? <ActivityIndicator color={THEME.orange} /> : null}
            </View>
            <Text style={styles.sous}>Touche un cadenas pour savoir comment le gagner.</Text>
            <GrilleAvatars
              valeur={profil?.avatarId ?? null}
              onChange={(id) => void choisir(id)}
              debloques={profil?.avatarsDebloques}
              exploits={profil?.exploits}
            />
            {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
            {profil?.avatarId ? (
              <Pressable onPress={() => void choisir('')} disabled={!!envoi} hitSlop={8}>
                <Text style={styles.initiales}>Revenir à mes initiales</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={() => onTermine(null)} disabled={!!envoi} hitSlop={8}>
              <Text style={styles.fermer}>Fermer</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: 'rgba(28, 25, 23, 0.45)', justifyContent: 'flex-end' },
  feuille: {
    backgroundColor: THEME.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 24,
    maxHeight: '90%',
  },
  entete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titre: { color: THEME.ink, fontSize: 20, fontFamily: FONT.bold },
  sous: { color: THEME.inkSoft, fontSize: 13.5, fontFamily: FONT.regular, marginTop: 4, marginBottom: 16 },
  erreur: { color: '#b91c1c', fontSize: 13, marginTop: 12, fontFamily: FONT.regular },
  initiales: { color: THEME.orange, fontSize: 14.5, fontFamily: FONT.bold, textAlign: 'center', marginTop: 20 },
  fermer: { color: THEME.inkSoft, fontSize: 14, fontFamily: FONT.medium, textAlign: 'center', marginTop: 14 },
});
