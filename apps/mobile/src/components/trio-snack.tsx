import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';

import { THEME } from '@lib/theme';
import { ECLAIR } from '@components/pastille-suivi';

/**
 * LE TRIO DE « AUCUNE COMMANDE EN COURS » (Rémi, 07/12/2026) : un burger, un
 * soda et un hot-dog à la place du sac kraft, qui faisait doublon avec le sac
 * de la barre du bas. Un dessin au trait, classique — pas d'émoticône en
 * relief : un trait anthracite, quelques touches orange de la marque (cheddar,
 * couvercle et paille, moutarde ; le steak plein, l'éclair sur le gobelet). Chacun flotte à son
 * rythme ; rien ne bouge si le téléphone demande de réduire les animations.
 */

const TRAIT = THEME.ink;
const ORANGE = THEME.orange;
const EPAISSEUR = 2.4;
const natif = Platform.OS !== 'web';

/** Un trait commun : anthracite, bouts ronds, fond blanc pour masquer ce qui passe derrière. */
const trait = { stroke: TRAIT, strokeWidth: EPAISSEUR, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function Burger() {
  return (
    <Svg width={60} height={56} viewBox="15 24 60 56">
      {/* Pain du dessous */}
      <Path d="M21 69 H69 V71.5 Q69 77 63.5 77 H26.5 Q21 77 21 71.5 Z" fill="#fff" {...trait} />
      {/* Steak, plein */}
      <Rect x={19} y={57} width={52} height={10} rx={5} fill={TRAIT} {...trait} />
      {/* Cheddar qui coule */}
      <Path d="M19 52.5 H71 V55 L64 62 L57.5 55.5 H19 Z" fill={ORANGE} {...trait} />
      {/* Pain du dessus et sésame */}
      <Path d="M20 50 C20 34 31 28 45 28 C59 28 70 34 70 50 Z" fill="#fff" {...trait} />
      <Path d="M35 38 l2.5 -1.2 M45 34.5 h2.8 M54 38 l2.5 1.2 M40 44 l2.4 -0.6 M51 44 l2.4 0.6" fill="none" {...trait} strokeWidth={2} />
    </Svg>
  );
}

function Soda() {
  const echelle = 11 / ECLAIR.hauteur;
  return (
    <Svg width={46} height={84} viewBox="77 2 46 84">
      {/* Paille */}
      <Path d="M104 30 L108 10 L116 6.5" fill="none" stroke={ORANGE} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
      {/* Gobelet */}
      <Path d="M84 35 H116 L112 83 H88 Z" fill="#fff" {...trait} />
      {/* Bande orange et l'éclair de la marque */}
      <Path d="M85.5 52 H114.5 L113.7 63 H86.3 Z" fill={ORANGE} />
      <G transform={`translate(${100 - (ECLAIR.largeur * echelle) / 2}, 52.2) scale(${echelle})`}>
        <Path d={ECLAIR.trace} fill="#fff" />
      </G>
      {/* Couvercle */}
      <Rect x={81} y={29} width={38} height={7} rx={3.5} fill={ORANGE} {...trait} />
    </Svg>
  );
}

function HotDog() {
  return (
    <Svg width={80} height={38} viewBox="118 42 80 38">
      {/* Le dos du pain, derrière la saucisse */}
      <Path d="M133 58 C133 49 139 46 146 46 H170 C177 46 183 49 183 58" fill="#fff" {...trait} />
      {/* Saucisse, qui dépasse des deux côtés */}
      <Rect x={121} y={51} width={74} height={12} rx={6} fill="#fff" {...trait} />
      {/* Moutarde */}
      <Path d="M135 56 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3" fill="none" stroke={ORANGE} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      {/* Le pain, devant */}
      <Path d="M131 60 C131 72 138 77 146 77 H170 C178 77 185 72 185 60 Z" fill="#fff" {...trait} />
    </Svg>
  );
}

const PIECES: { cle: string; Dessin: () => React.JSX.Element; largeur: number; decalage: number }[] = [
  { cle: 'burger', Dessin: Burger, largeur: 60, decalage: 0 },
  { cle: 'soda', Dessin: Soda, largeur: 46, decalage: 466 },
  { cle: 'hotdog', Dessin: HotDog, largeur: 80, decalage: 933 },
];

export function TrioSnack() {
  const [animer, setAnimer] = useState(true);
  const valeurs = useRef(PIECES.map(() => new Animated.Value(0))).current;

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
      valeurs.forEach((v) => v.setValue(0));
      return;
    }
    const boucles = valeurs.map((v, i) =>
      Animated.sequence([
        Animated.delay(PIECES[i].decalage),
        Animated.loop(
          Animated.sequence([
            Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: natif }),
            Animated.timing(v, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: natif }),
          ]),
        ),
      ]),
    );
    boucles.forEach((b) => b.start());
    return () => boucles.forEach((b) => b.stop());
  }, [animer, valeurs]);

  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, height: 96 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {PIECES.map(({ cle, Dessin, largeur }, i) => (
        <View key={cle} style={{ alignItems: 'center', width: largeur }}>
          <Animated.View style={{ transform: [{ translateY: valeurs[i].interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }] }}>
            <Dessin />
          </Animated.View>
          <Animated.View
            style={{ marginTop: 3, transform: [{ scaleX: valeurs[i].interpolate({ inputRange: [0, 1], outputRange: [1, 0.78] }) }] }}
          >
            <Svg width={largeur * 0.8} height={6} viewBox={`0 0 ${largeur * 0.8} 6`}>
              <Ellipse cx={largeur * 0.4} cy={3} rx={largeur * 0.38} ry={2.4} fill="rgba(36, 31, 29, 0.10)" />
            </Svg>
          </Animated.View>
        </View>
      ))}
    </View>
  );
}
