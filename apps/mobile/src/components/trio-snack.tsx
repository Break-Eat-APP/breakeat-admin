import React from 'react';
import { View } from 'react-native';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';

import { THEME } from '@lib/theme';
import { ECLAIR } from '@components/pastille-suivi';

/**
 * LE TRIO DE « AUCUNE COMMANDE EN COURS » (Rémi, 07/12/2026) : un burger, un
 * soda et un hot-dog à la place du sac kraft, qui faisait doublon avec le sac
 * de la barre du bas. Un dessin au trait, classique — pas d'émoticône en
 * relief : un trait anthracite, quelques touches orange de la marque (cheddar,
 * couvercle et paille, moutarde ; le steak plein, l'éclair sur le gobelet).
 * IMMOBILES et plus petits depuis le 07/12 (Rémi : « trop gros » ; seul le sac
 * de la barre du bas bouge).
 */

const TRAIT = THEME.ink;
const ORANGE = THEME.orange;
const EPAISSEUR = 2.4;
/** 0,7 : Rémi les a trouvés trop gros sur le téléphone (07/12/2026). */
export const ECHELLE_TRIO = 0.7;
const E = ECHELLE_TRIO;

/** Un trait commun : anthracite, bouts ronds, fond blanc pour masquer ce qui passe derrière. */
const trait = { stroke: TRAIT, strokeWidth: EPAISSEUR, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function Burger() {
  return (
    <Svg width={60 * E} height={56 * E} viewBox="15 24 60 56">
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
    <Svg width={46 * E} height={84 * E} viewBox="77 2 46 84">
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
    <Svg width={80 * E} height={38 * E} viewBox="118 42 80 38">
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

const PIECES: { cle: string; Dessin: () => React.JSX.Element; largeur: number }[] = [
  { cle: 'burger', Dessin: Burger, largeur: 60 * E },
  { cle: 'soda', Dessin: Soda, largeur: 46 * E },
  { cle: 'hotdog', Dessin: HotDog, largeur: 80 * E },
];

export function TrioSnack() {
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 96 * E }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {PIECES.map(({ cle, Dessin, largeur }) => (
        <View key={cle} style={{ alignItems: 'center', width: largeur }}>
          <Dessin />
          <Svg width={largeur * 0.8} height={5} viewBox={`0 0 ${largeur * 0.8} 5`} style={{ marginTop: 3 }}>
            <Ellipse cx={largeur * 0.4} cy={2.5} rx={largeur * 0.38} ry={2} fill="rgba(36, 31, 29, 0.10)" />
          </Svg>
        </View>
      ))}
    </View>
  );
}
