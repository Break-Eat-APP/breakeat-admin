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

/**
 * Profondeur du relief, en part de la taille du mot. 0,22 au départ : Rémi l'a
 * trouvé trop profond sur le téléphone (07/12/2026) — ramené à 0,09.
 */
export const PROFONDEUR_RELIEF = 0.09;

export function MotVolt({ taille = 44 }: { taille?: number }) {
  const profondeur = taille * PROFONDEUR_RELIEF;
  // Des marches d'un point au plus : le relief reste un bloc continu, sans escalier.
  const nombre = Math.max(2, Math.ceil(profondeur));
  const pas = profondeur / nombre;
  const marches = Array.from({ length: nombre }, (_, i) => i + 1);
  const style = [styles.mot, { fontSize: taille, lineHeight: Math.round(taille * 1.25) }];
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="VOLT" style={{ paddingBottom: profondeur, paddingLeft: profondeur * 0.4 }}>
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
