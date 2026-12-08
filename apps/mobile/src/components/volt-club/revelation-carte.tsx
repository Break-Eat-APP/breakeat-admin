import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { CarteVoltClub } from '@lib/api/mobile-api';
import { rareteDe } from '@lib/volt-club';
import { HEAD } from '@lib/theme';
import { CarteJoueur } from '@components/volt-club/carte-joueur';

/**
 * LA RÉVÉLATION D'UNE CARTE (08/12/2026, ADR-0027 ; Rémi : « façon Pokémon »).
 *
 * Une carte gagnée ne tombe pas dans l'album en silence : elle arrive par la tranche,
 * PIVOTE face à toi, et des rayons aux couleurs de sa rareté tournent derrière
 * elle. Plusieurs cartes gagnées d'un coup se révèlent l'une après l'autre
 * (« Suivante »). Dessinée dans l'app, sans vidéo ni module natif : une mise
 * à jour à distance suffit. « Réduire les animations » : la carte s'affiche
 * d'un coup, sans mouvement.
 */

const RAYONS = 14;
const TAILLE_RAYONS = 360;
const LARGEUR_CARTE = 210;

/** Un rayon : un triangle fin, du centre vers le bord. */
function traceRayon(): string {
  const c = TAILLE_RAYONS / 2;
  const demi = (Math.PI / RAYONS) * 0.45;
  const x1 = c + c * Math.cos(-Math.PI / 2 - demi);
  const y1 = c + c * Math.sin(-Math.PI / 2 - demi);
  const x2 = c + c * Math.cos(-Math.PI / 2 + demi);
  const y2 = c + c * Math.sin(-Math.PI / 2 + demi);
  return `M ${c} ${c} L ${x1} ${y1} L ${x2} ${y2} Z`;
}
const RAYON = traceRayon();

export function RevelationCarte({
  cartes,
  onFermer,
}: {
  cartes: CarteVoltClub[];
  onFermer: () => void;
}) {
  const [index, setIndex] = useState(0);
  const fond = useRef(new Animated.Value(0)).current;
  const retourne = useRef(new Animated.Value(0)).current;
  const tourne = useRef(new Animated.Value(0)).current;
  const visible = cartes.length > 0;
  const carte = cartes[Math.min(index, cartes.length - 1)];

  useEffect(() => {
    if (visible) setIndex(0);
  }, [visible]);

  useEffect(() => {
    if (!visible || !carte) return;
    let annule = false;
    let boucle: Animated.CompositeAnimation | null = null;
    const r = rareteDe(carte.rarete);
    AccessibilityInfo.announceForAccessibility(
      `Nouvelle carte : ${carte.nom}, ${r.libelle.toLowerCase()}.`,
    );
    void AccessibilityInfo.isReduceMotionEnabled().then((reduit) => {
      if (annule) return;
      if (reduit) {
        fond.setValue(1);
        retourne.setValue(1);
        return;
      }
      retourne.setValue(0);
      Animated.parallel([
        Animated.timing(fond, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(retourne, {
          toValue: 1,
          delay: 200,
          duration: 900,
          easing: Easing.out(Easing.back(1.4)),
          useNativeDriver: true,
        }),
      ]).start();
      tourne.setValue(0);
      boucle = Animated.loop(
        Animated.timing(tourne, {
          toValue: 1,
          duration: 9000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      boucle.start();
    });
    return () => {
      annule = true;
      boucle?.stop();
    };
  }, [visible, carte, fond, retourne, tourne]);

  if (!carte) return null;
  const r = rareteDe(carte.rarete);
  const derniere = index >= cartes.length - 1;
  const suivante = () => (derniere ? onFermer() : setIndex((i) => i + 1));

  // La carte arrive par la tranche (90° : invisible), grossit et se
  // retourne. Au-delà de 1 (le « back » de l'animation), elle dépasse un
  // instant puis se pose : le petit rebond qui fait plaisir.
  const transform = [
    { perspective: 900 },
    { rotateY: retourne.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '0deg'] }) },
    { scale: retourne.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) },
  ];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onFermer}>
      <Animated.View style={[styles.voile, { opacity: fond }]}>
        <Text style={styles.titre}>
          {cartes.length > 1
            ? `Nouvelle carte ${index + 1} / ${cartes.length}`
            : 'Nouvelle carte !'}
        </Text>

        <View style={styles.scene}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.rayons,
              {
                opacity: retourne.interpolate({
                  inputRange: [0, 0.6, 1],
                  outputRange: [0, 0.5, 0.9],
                }),
                transform: [
                  {
                    rotate: tourne.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg'],
                    }),
                  },
                ],
              },
            ]}
          >
            <Svg width={TAILLE_RAYONS} height={TAILLE_RAYONS}>
              {Array.from({ length: RAYONS }, (_, i) => (
                <Path
                  key={i}
                  d={RAYON}
                  fill={r.cadre[i % r.cadre.length]}
                  opacity={0.4}
                  rotation={(360 / RAYONS) * i}
                  origin={`${TAILLE_RAYONS / 2}, ${TAILLE_RAYONS / 2}`}
                />
              ))}
            </Svg>
          </Animated.View>
          <Animated.View style={{ transform, backfaceVisibility: 'visible' }}>
            <CarteJoueur carte={{ ...carte, nouvelle: false }} largeur={LARGEUR_CARTE} />
          </Animated.View>
        </View>

        <Text style={styles.nom}>{carte.nom}</Text>
        <Text style={[styles.rarete, { color: r.texte }]}>{r.libelle}</Text>

        <Pressable style={styles.bouton} onPress={suivante} accessibilityRole="button">
          <Text style={styles.boutonTexte}>{derniere ? 'Dans mon album' : 'Suivante'}</Text>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  voile: {
    flex: 1,
    backgroundColor: 'rgba(17, 12, 10, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  titre: {
    color: '#fff',
    fontSize: 22,
    fontFamily: HEAD.extrabold,
    marginBottom: 8,
    textAlign: 'center',
    zIndex: 2,
  },
  scene: { width: TAILLE_RAYONS, height: 330, alignItems: 'center', justifyContent: 'center' },
  rayons: {
    position: 'absolute',
    width: TAILLE_RAYONS,
    height: TAILLE_RAYONS,
    top: (330 - TAILLE_RAYONS) / 2,
    left: 0,
  },
  nom: {
    color: '#fff',
    fontSize: 20,
    fontFamily: HEAD.extrabold,
    marginTop: 6,
    textAlign: 'center',
  },
  rarete: { fontSize: 14, fontFamily: HEAD.bold, marginTop: 2 },
  bouton: {
    backgroundColor: '#FD4000',
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 34,
    marginTop: 22,
  },
  boutonTexte: { color: '#fff', fontSize: 15.5, fontFamily: HEAD.extrabold },
});
