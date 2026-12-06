import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Eclair } from '@components/eclair';
import { formaterEclairs } from '@lib/rewards';
import { HEAD } from '@lib/theme';

/**
 * LA FÊTE DES ÉCLAIRS (07/12/2026, Rémi : « une animation à chaque fois que le
 * client gagne des Éclairs ; il faut de la satisfaction »).
 *
 * Recréée d'après la vidéo de Rémi (Kling, 5 s), dessinée dans l'app plutôt
 * que lue en vidéo : le vrai nombre d'Éclairs, un fond transparent, aucun
 * module natif (donc une mise à jour à distance suffit), rien à télécharger.
 * Le déroulé : l'éclair 3D jaillit, éclate en rayons, un anneau violet tourne
 * autour, des étincelles s'échappent ; puis « +32 » défile de 0 au gain.
 * « Réduire les animations » : tout s'affiche d'un coup, sans mouvement.
 */

const RAYONS = 16;
const ETINCELLES = 12;
const COULEURS_ETINCELLES = ['#FFE45C', '#FF8A3D', '#C084FC', '#FFD84D'];
const DUREE_AFFICHAGE = 6500;

export function FeteEclairs({
  visible,
  eclairs,
  lieu,
  onFermer,
}: {
  visible: boolean;
  eclairs: number;
  /** Le lieu du gain, ou null si plusieurs lieux. */
  lieu: string | null;
  onFermer: () => void;
}) {
  const fond = useRef(new Animated.Value(0)).current;
  const jaillit = useRef(new Animated.Value(0)).current;
  const eclat = useRef(new Animated.Value(0)).current;
  const orbite = useRef(new Animated.Value(0)).current;
  const etincelles = useRef(new Animated.Value(0)).current;
  const bouton = useRef(new Animated.Value(0)).current;
  const compte = useRef(new Animated.Value(0)).current;
  const [affiche, setAffiche] = useState(0);

  useEffect(() => {
    if (!visible) return;
    let annule = false;
    const boucles: Animated.CompositeAnimation[] = [];
    const suivi = compte.addListener(({ value }) => setAffiche(Math.round(value)));
    AccessibilityInfo.announceForAccessibility(
      `Tu as gagné ${eclairs} Éclairs${lieu ? ` chez ${lieu}` : ''}.`,
    );
    void AccessibilityInfo.isReduceMotionEnabled().then((reduit) => {
      if (annule) return;
      for (const v of [fond, jaillit, bouton]) v.setValue(0);
      eclat.setValue(0);
      compte.setValue(0);
      if (reduit) {
        for (const v of [fond, jaillit, bouton]) v.setValue(1);
        eclat.setValue(1);
        compte.setValue(eclairs);
        return;
      }
      Animated.parallel([
        Animated.timing(fond, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.spring(jaillit, { toValue: 1, delay: 150, friction: 4, tension: 70, useNativeDriver: true }),
        Animated.timing(eclat, { toValue: 1, delay: 450, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(compte, { toValue: eclairs, delay: 900, duration: 1000, easing: Easing.out(Easing.quad), useNativeDriver: false }),
        Animated.timing(bouton, { toValue: 1, delay: 1900, duration: 300, useNativeDriver: true }),
      ]).start();
      const anneau = Animated.loop(Animated.timing(orbite, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: true }));
      const pluie = Animated.loop(Animated.timing(etincelles, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }));
      anneau.start();
      pluie.start();
      boucles.push(anneau, pluie);
    });
    const fin = setTimeout(onFermer, DUREE_AFFICHAGE);
    return () => {
      annule = true;
      clearTimeout(fin);
      compte.removeListener(suivi);
      for (const b of boucles) b.stop();
      orbite.setValue(0);
      etincelles.setValue(0);
    };
  }, [visible, eclairs, lieu, onFermer, fond, jaillit, eclat, orbite, etincelles, bouton, compte]);

  if (!visible) return null;

  const rotation = orbite.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onFermer}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onFermer} accessibilityLabel="Fermer" accessibilityRole="button">
        <Animated.View style={[StyleSheet.absoluteFill, styles.fond, { opacity: fond }]} />
      </Pressable>
      <View style={styles.centre} pointerEvents="box-none">
        <View style={styles.scene} pointerEvents="none">
          {/* Le flash de l'éclat */}
          <Animated.View
            style={[
              styles.flash,
              {
                opacity: eclat.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.6, 0] }),
                transform: [{ scale: eclat.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.7] }) }],
              },
            ]}
          />
          {/* Les rayons */}
          {Array.from({ length: RAYONS }, (_, i) => (
            <View key={i} style={[styles.pivot, { transform: [{ rotate: `${(360 / RAYONS) * i}deg` }] }]}>
              <Animated.View
                style={[
                  styles.rayon,
                  i % 2 === 1 && styles.rayonCourt,
                  {
                    opacity: eclat.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
                    transform: [
                      { translateY: eclat.interpolate({ inputRange: [0, 1], outputRange: [-60, -125] }) },
                      { scaleY: eclat.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.1, 1, 0.4] }) },
                    ],
                  },
                ]}
              />
            </View>
          ))}
          {/* L'anneau violet, en orbite (un cercle aplati qui tourne) */}
          <View style={styles.orbite}>
            <Animated.View style={{ transform: [{ rotate: rotation }] }}>
              <Svg width={250} height={250}>
                <Circle cx={125} cy={125} r={112} stroke="#A855F7" strokeWidth={9} strokeLinecap="round" strokeDasharray="300 404" fill="none" />
                <Circle cx={125} cy={125} r={104} stroke="#D8B4FE" strokeWidth={3} strokeLinecap="round" strokeDasharray="120 533" fill="none" opacity={0.8} />
              </Svg>
            </Animated.View>
          </View>
          {/* L'éclair qui jaillit */}
          <Animated.View
            style={{
              opacity: jaillit.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }),
              transform: [
                { scale: jaillit.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
                { rotate: jaillit.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '0deg'] }) },
              ],
            }}
          >
            <Eclair taille={170} teinte="jaune" />
          </Animated.View>
          {/* Les étincelles */}
          {Array.from({ length: ETINCELLES }, (_, i) => {
            const angle = (Math.PI * 2 * i) / ETINCELLES + (i % 3) * 0.3;
            const loin = 120 + (i % 4) * 14;
            return (
              <Animated.View
                key={`e${i}`}
                style={[
                  styles.etincelle,
                  i % 3 === 0 && styles.etincelleGrosse,
                  {
                    backgroundColor: COULEURS_ETINCELLES[i % COULEURS_ETINCELLES.length],
                    opacity: etincelles.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
                    transform: [
                      { translateX: etincelles.interpolate({ inputRange: [0, 1], outputRange: [Math.cos(angle) * 70, Math.cos(angle) * loin] }) },
                      { translateY: etincelles.interpolate({ inputRange: [0, 1], outputRange: [Math.sin(angle) * 70, Math.sin(angle) * loin] }) },
                    ],
                  },
                ]}
              />
            );
          })}
        </View>

        <Text style={styles.nombre} accessibilityElementsHidden importantForAccessibility="no">
          +{formaterEclairs(affiche)}
        </Text>
        <Text style={styles.libelle}>{eclairs > 1 ? 'Éclairs gagnés' : 'Éclair gagné'}</Text>
        <Text style={styles.lieu}>{lieu ? `chez ${lieu}` : 'dans tes lieux'}</Text>
        <Animated.View style={{ opacity: bouton, marginTop: 26 }}>
          <Pressable style={styles.bouton} onPress={onFermer} accessibilityRole="button">
            <Text style={styles.boutonTexte}>Super !</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const SCENE = 300;

const styles = StyleSheet.create({
  fond: { backgroundColor: 'rgba(14,10,24,0.92)' },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scene: { width: SCENE, height: SCENE, alignItems: 'center', justifyContent: 'center' },
  flash: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: '#FFE45C' },
  pivot: { position: 'absolute', width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
  rayon: { position: 'absolute', width: 7, height: 92, borderRadius: 4, backgroundColor: '#FFE45C' },
  rayonCourt: { height: 58, backgroundColor: '#FF9F1C' },
  orbite: { position: 'absolute', transform: [{ rotate: '-18deg' }, { scaleY: 0.3 }] },
  etincelle: { position: 'absolute', width: 6, height: 6, borderRadius: 3 },
  etincelleGrosse: { width: 9, height: 9, borderRadius: 4.5 },
  nombre: {
    color: '#FFE45C',
    fontSize: 68,
    fontFamily: HEAD.extrabold,
    letterSpacing: -1.5,
    textShadowColor: '#C2410C',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 0,
    marginTop: -10,
  },
  libelle: { color: '#fff', fontSize: 20, fontFamily: HEAD.bold, marginTop: 2 },
  lieu: { color: 'rgba(255,255,255,0.75)', fontSize: 14.5, fontFamily: HEAD.semibold, marginTop: 4 },
  bouton: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 12, paddingHorizontal: 34 },
  boutonTexte: { color: '#F15A0E', fontSize: 16, fontFamily: HEAD.extrabold },
});
