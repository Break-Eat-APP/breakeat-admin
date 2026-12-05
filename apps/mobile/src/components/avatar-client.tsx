import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { THEME, HEAD } from '@lib/theme';

/**
 * L'AVATAR DU CLIENT : SES INITIALES SUR UN ROND (05/12/2026, choix de Rémi).
 *
 * Deux habits, selon le fond :
 *  - `blanc` : rond blanc, lettres orange — sur le bandeau orange de l'accueil ;
 *  - `orange` : rond orange, lettres blanches — sur une carte blanche (profil).
 *
 * Sans initiales (aucun compte, ou un compte sans rien de lisible), la
 * silhouette reste : elle dit justement « pas connecté ».
 */
export function AvatarClient({
  initiales,
  taille,
  variante,
  style,
}: {
  initiales: string | null;
  taille: number;
  variante: 'blanc' | 'orange';
  style?: StyleProp<ViewStyle>;
}) {
  const blanc = variante === 'blanc';
  const rond = { width: taille, height: taille, borderRadius: taille / 2 };
  if (!initiales) {
    return (
      <View style={[styles.rond, rond, styles.vide, style]}>
        <Ionicons name="person" size={Math.round(taille * 0.52)} color="#fff" />
      </View>
    );
  }
  return (
    <View
      style={[styles.rond, rond, { backgroundColor: blanc ? '#fff' : THEME.orange }, style]}
      // Le nom est dit par le bouton ou l'écran autour : les lettres seules ne
      // disent rien à un lecteur d'écran.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text
        style={[
          styles.lettres,
          {
            color: blanc ? THEME.orange : '#fff',
            fontSize: Math.round(taille * (initiales.length > 1 ? 0.38 : 0.44)),
          },
        ]}
        allowFontScaling={false}
        numberOfLines={1}
      >
        {initiales}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  rond: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  vide: { backgroundColor: 'rgba(255, 255, 255, 0.22)' },
  lettres: { fontFamily: HEAD.bold, letterSpacing: 0.5 },
});
