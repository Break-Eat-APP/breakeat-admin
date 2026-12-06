import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { POLICE_VOLT } from '@lib/theme';

/**
 * LE MOT « VOLT » (07/12/2026, modèle de Rémi) : lettres blanches, étroites et
 * grasses (Anton), un relief jaune en dessous. Le relief est fait de copies
 * du mot décalées pas à pas vers le bas et la gauche — un dessin, pas une image :
 * net à toutes les tailles et sans fichier à charger.
 */
const JAUNE = '#FFC400';

export function MotVolt({ taille = 44 }: { taille?: number }) {
  const pas = Math.max(1, Math.round(taille / 22));
  const marches = Array.from({ length: Math.max(3, Math.round(taille / 9)) }, (_, i) => i + 1);
  const style = [styles.mot, { fontSize: taille, lineHeight: Math.round(taille * 1.25) }];
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="VOLT" style={{ paddingBottom: marches.length * pas, paddingLeft: marches.length * pas * 0.4 }}>
      {marches.map((i) => (
        <Text
          key={i}
          style={[style, styles.relief, { transform: [{ translateX: -i * pas * 0.4 }, { translateY: i * pas }] }]}
          importantForAccessibility="no"
          accessibilityElementsHidden
        >
          VOLT
        </Text>
      ))}
      <Text style={[style, styles.face]} importantForAccessibility="no" accessibilityElementsHidden>
        VOLT
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mot: { fontFamily: POLICE_VOLT, letterSpacing: 1, includeFontPadding: false },
  relief: { position: 'absolute', color: JAUNE },
  face: {
    color: '#fff',
    // Le fin liseré jaune du modèle : une ombre nette, sans flou.
    textShadowColor: JAUNE,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 1,
  },
});
