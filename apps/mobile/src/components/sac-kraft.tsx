import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { THEME } from '@lib/theme';
import { ECLAIR } from '@components/pastille-suivi';

/**
 * LE SAC KRAFT DE « AUCUNE COMMANDE EN COURS » (Rémi, 04/12/2026).
 *
 * À la place du petit ticket dans son rond orange pâle : un sac en papier
 * kraft, l'éclair de la marque dessus, qui FLOTTE sur le blanc de la carte —
 * pas de rond derrière, juste une ombre douce au sol qui se resserre quand il
 * monte. Il ne bouge pas si le téléphone demande de réduire les animations.
 */
const KRAFT = '#C8955C';
const KRAFT_FONCE = '#B07D45';
const KRAFT_OMBRE = '#A87443';
const ANSE = '#8A5A2B';

const LARGEUR = 76;
const HAUTEUR = 84;
/** L'éclair : 18 de haut sur le sac. */
const ECHELLE_ECLAIR = 18 / ECLAIR.hauteur;

const natif = Platform.OS !== 'web';

export function SacKraft() {
  const [animer, setAnimer] = useState(true);
  const flotte = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let vivant = true;
    void AccessibilityInfo.isReduceMotionEnabled?.()
      .then((reduire) => {
        if (vivant) setAnimer(!reduire);
      })
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, []);

  useEffect(() => {
    if (!animer) {
      flotte.setValue(0);
      return;
    }
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.timing(flotte, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: natif }),
        Animated.timing(flotte, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: natif }),
      ]),
    );
    boucle.start();
    return () => boucle.stop();
  }, [animer, flotte]);

  const monte = flotte.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const ombre = flotte.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] });

  return (
    <View
      style={{ width: LARGEUR, height: HAUTEUR + 8, alignItems: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={{ transform: [{ translateY: monte }] }}>
        <Svg width={LARGEUR} height={HAUTEUR} viewBox="0 0 76 84">
          {/* Les anses, derrière le bord du sac. */}
          <Path d="M27 30 C27 12 49 12 49 30" stroke={ANSE} strokeWidth={3.2} fill="none" strokeLinecap="round" />
          {/* Le corps, un peu plus large en bas. */}
          <Path d="M14 26 L62 26 L66 78 Q66 81 63 81 L13 81 Q10 81 10 78 Z" fill={KRAFT} />
          {/* Le soufflet, côté droit, plus sombre. */}
          <Path d="M54 33 L62.6 33 L66 78 Q66 81 63 81 L57 81 Z" fill={KRAFT_OMBRE} opacity={0.55} />
          {/* Le rabat replié du haut. */}
          <Path d="M14 26 L62 26 L62.6 33 L13.4 33 Z" fill={KRAFT_FONCE} />
          {/* Les trous des anses. */}
          <Circle cx={27} cy={29.5} r={1.7} fill={ANSE} />
          <Circle cx={49} cy={29.5} r={1.7} fill={ANSE} />
          {/* L'éclair de la marque. */}
          <G transform={`translate(${36 - (ECLAIR.largeur * ECHELLE_ECLAIR) / 2}, 46) scale(${ECHELLE_ECLAIR})`}>
            <Path d={ECLAIR.trace} fill={THEME.orange} />
          </G>
        </Svg>
      </Animated.View>
      <Animated.View style={{ transform: [{ scaleX: ombre }], marginTop: 2 }}>
        <Svg width={52} height={6} viewBox="0 0 52 6">
          <Ellipse cx={26} cy={3} rx={24} ry={2.6} fill="rgba(36, 31, 29, 0.10)" />
        </Svg>
      </Animated.View>
    </View>
  );
}
