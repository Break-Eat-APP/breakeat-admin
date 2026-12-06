import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { ECLAIR } from '@components/pastille-suivi';

/**
 * L'ÉCLAIR DE BREAKEAT, EN RELIEF (06/12/2026, Rémi : « l'éclair de Mes
 * commandes, beaucoup plus design, un peu 3D ; c'est celui-là qu'il faut »).
 *
 * Le même tracé que la pastille de « Mes commandes » (`ECLAIR`, vectorisé),
 * avec ce qui lui donne son relief : un dégradé du clair au foncé, un contour
 * sombre aux angles arrondis, et une ombre décalée dessous — la tranche de
 * l'éclair. Il remplace les éclairs d'icônes (Ionicons « flash ») partout dans
 * VOLT. `flotte` le fait flotter doucement, comme dans la barre du bas.
 */

const TEINTES = {
  orange: { haut: '#FF8A3D', bas: '#F15A0E', contour: '#C73200', tranche: '#9A2700' },
  jaune: { haut: '#FFE45C', bas: '#FFC400', contour: '#A16207', tranche: '#7C4A03' },
  gris: { haut: '#D6D3D1', bas: '#A8A29E', contour: '#78716C', tranche: '#57534E' },
} as const;

export type TeinteEclair = keyof typeof TEINTES;

/** La tranche est décalée de 6 % de la hauteur : assez pour le relief, sans alourdir. */
const DECALAGE = Math.round(ECLAIR.hauteur * 0.06);

let compteur = 0;

export function Eclair({
  taille,
  teinte = 'orange',
  flotte = false,
  style,
}: {
  /** Hauteur à l'écran ; la largeur suit les proportions. */
  taille: number;
  teinte?: TeinteEclair;
  flotte?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = TEINTES[teinte];
  const id = useRef(`eclair-${++compteur}`).current;
  const largeur = Math.round((taille * ECLAIR.largeur) / ECLAIR.hauteur);
  const contour = (1.4 * ECLAIR.hauteur) / taille;
  const mouvement = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!flotte) return;
    let boucle: Animated.CompositeAnimation | null = null;
    let annule = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduit) => {
      if (reduit || annule) return;
      boucle = Animated.loop(
        Animated.sequence([
          Animated.timing(mouvement, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(mouvement, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      );
      boucle.start();
    });
    return () => {
      annule = true;
      boucle?.stop();
    };
  }, [flotte, mouvement]);

  return (
    <Animated.View
      style={[
        style,
        flotte && {
          transform: [
            { translateY: mouvement.interpolate({ inputRange: [0, 1], outputRange: [2, -3] }) },
            { rotate: mouvement.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] }) },
          ],
        },
      ]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        width={largeur}
        height={taille}
        viewBox={`${-contour} ${-contour} ${ECLAIR.largeur + 2 * contour} ${ECLAIR.hauteur + DECALAGE + 2 * contour}`}
      >
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor={t.haut} />
            <Stop offset="1" stopColor={t.bas} />
          </LinearGradient>
        </Defs>
        {/* La tranche : le même éclair, plus sombre, un peu plus bas. */}
        <Path
          d={ECLAIR.trace}
          fill={t.tranche}
          stroke={t.tranche}
          strokeWidth={contour}
          strokeLinejoin="round"
          transform={`translate(0 ${DECALAGE})`}
        />
        <Path d={ECLAIR.trace} fill={`url(#${id})`} stroke={t.contour} strokeWidth={contour} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}
