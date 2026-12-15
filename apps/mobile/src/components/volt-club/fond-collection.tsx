import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

/**
 * LE FOND DE LA COLLECTION, CHOISI PAR LE CLUB (15/12/2026, Rémi : « que le
 * club puisse mettre l'image qu'il souhaite » au lieu du fond noir).
 *
 * Posé en arrière-plan d'un bloc arrondi (l'entrée VOLT CLUB de « Mon VOLT »,
 * l'en-tête de l'écran VOLT CLUB) : l'image couvre le bloc, un voile sombre
 * garde le texte blanc lisible quelle que soit la photo. Sans image, rien :
 * le bloc garde son fond noir. Pas de `overflow: hidden` sur le parent — il
 * couperait l'ombre sur iOS — l'image et le voile portent eux-mêmes l'arrondi.
 */
export function FondCollection({
  url,
  arrondi,
}: {
  url: string | null | undefined;
  arrondi: number;
}) {
  if (!url) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image
        source={{ uri: url }}
        style={[StyleSheet.absoluteFill, { borderRadius: arrondi }]}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
      <View style={[StyleSheet.absoluteFill, styles.voile, { borderRadius: arrondi }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  voile: { backgroundColor: 'rgba(20, 16, 14, 0.5)' },
});
