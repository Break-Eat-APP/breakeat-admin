import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Eclair } from '@components/eclair';
import { THEME } from '@lib/theme';

/**
 * UN BLASON VOLT (06/12/2026, Rémi) : le club en dépose un par palier ; le
 * client le gagne en atteignant le palier, et le garde.
 *
 *  · gagné, avec l'image du club : l'image, telle quelle ;
 *  · gagné, sans image : un fanion aux couleurs du palier, l'éclair dedans ;
 *  · pas encore gagné : le fanion en pointillés, un cadenas.
 */
const FANION = 'M6 4 H94 V70 L50 96 L6 70 Z';

export function Blason({
  taille,
  couleur,
  imageUrl,
  gagne,
}: {
  taille: number;
  couleur: string | null;
  imageUrl: string | null;
  gagne: boolean;
}) {
  if (gagne && imageUrl) {
    return <Image source={{ uri: imageUrl }} style={{ width: taille, height: taille }} resizeMode="contain" />;
  }
  return (
    <View style={{ width: taille, height: taille }}>
      <Svg width={taille} height={taille} viewBox="0 0 100 100">
        {gagne ? (
          <Path d={FANION} fill={couleur ?? THEME.orange} stroke="rgba(0,0,0,0.18)" strokeWidth={3} strokeLinejoin="round" />
        ) : (
          <Path d={FANION} fill="#F4F1EE" stroke="#A8A29E" strokeWidth={3} strokeDasharray="6 5" strokeLinejoin="round" />
        )}
      </Svg>
      <View style={styles.centre} pointerEvents="none">
        {gagne ? (
          <Eclair taille={taille * 0.42} teinte="jaune" />
        ) : (
          <Ionicons name="lock-closed" size={taille * 0.26} color="#A8A29E" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingBottom: '12%' },
});
