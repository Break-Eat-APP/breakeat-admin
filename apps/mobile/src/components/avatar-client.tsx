import React from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { THEME, HEAD } from '@lib/theme';
import { avatarParId } from '@lib/avatars';

/**
 * L'AVATAR DU CLIENT.
 *
 * Depuis le 06/12/2026, l'avatar CHOISI (`avatarId`, images de l'app) passe en
 * premier. Les images viennent d'un découpage : un liseré blanc et un reste de
 * pastille traînent parfois au bord du médaillon. L'image est donc un peu plus
 * grande que le rond, qui la recadre (`overflow: hidden`).
 *
 * Sans avatar : les initiales sur un rond (05/12/2026, choix de Rémi), avec
 * deux habits selon le fond :
 *  - `blanc` : rond blanc, lettres orange — sur le bandeau orange de l'accueil ;
 *  - `orange` : rond orange, lettres blanches — sur une carte blanche (profil).
 *
 * Sans initiales (aucun compte, ou un compte sans rien de lisible), la
 * silhouette reste : elle dit justement « pas connecté ».
 */
export function AvatarClient({
  initiales,
  avatarId,
  taille,
  variante,
  style,
}: {
  initiales: string | null;
  avatarId?: string | null;
  taille: number;
  variante: 'blanc' | 'orange';
  style?: StyleProp<ViewStyle>;
}) {
  const blanc = variante === 'blanc';
  const rond = { width: taille, height: taille, borderRadius: taille / 2 };
  const avatar = avatarParId(avatarId);
  if (avatar) {
    return (
      <View
        // Sur le bandeau orange, un contour blanc détache le médaillon du fond.
        style={[styles.rond, rond, { backgroundColor: THEME.orange }, blanc && styles.contour, style]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <AvatarImage avatar={avatar.image} taille={taille} />
      </View>
    );
  }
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

/** L'image d'un avatar, recadrée dans son rond (8 % de marge rognée). */
export function AvatarImage({ avatar, taille }: { avatar: React.ComponentProps<typeof Image>['source']; taille: number }) {
  const grande = Math.round(taille * 1.16);
  return (
    <Image
      source={avatar}
      style={{ width: grande, height: grande, marginTop: -Math.round(taille * 0.06) }}
      resizeMode="cover"
    />
  );
}

const styles = StyleSheet.create({
  rond: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  vide: { backgroundColor: 'rgba(255, 255, 255, 0.22)' },
  contour: { borderWidth: 2, borderColor: '#fff' },
  lettres: { fontFamily: HEAD.bold, letterSpacing: 0.5 },
});
