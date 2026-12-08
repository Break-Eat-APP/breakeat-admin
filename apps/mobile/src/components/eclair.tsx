import React, { useRef } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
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
 * VOLT. Il reste IMMOBILE (Rémi, 07/12/2026 : « l'éclair doit rester statique,
 * il n'y a que le sac de commande qui bouge ») — plus d'option `flotte`.
 */

const TEINTES = {
  orange: { haut: '#FF8A3D', bas: '#F15A0E', contour: '#C73200', tranche: '#9A2700' },
  jaune: { haut: '#FFE45C', bas: '#FFC400', contour: '#A16207', tranche: '#7C4A03' },
  gris: { haut: '#D6D3D1', bas: '#A8A29E', contour: '#78716C', tranche: '#57534E' },
  // À PLAT, sans relief (08/12/2026, Rémi) : l'éclair de l'en-tête, posé sur
  // le bandeau orange à côté du logo et de l'avatar, tous deux blancs. Jaune
  // en relief à côté d'un avatar, « ça peut vite faire dessin animé ». Le
  // jaune en relief reste celui de l'écran « Mes Éclairs », derrière.
  blanc: { haut: '#FFFFFF', bas: '#FFFFFF', contour: '#FFFFFF', tranche: null },
} as const;

export type TeinteEclair = keyof typeof TEINTES;

/** La tranche est décalée de 6 % de la hauteur : assez pour le relief, sans alourdir. */
const DECALAGE = Math.round(ECLAIR.hauteur * 0.06);

let compteur = 0;

export function Eclair({
  taille,
  teinte = 'orange',
  style,
}: {
  /** Hauteur à l'écran ; la largeur suit les proportions. */
  taille: number;
  teinte?: TeinteEclair;
  style?: StyleProp<ViewStyle>;
}) {
  const t = TEINTES[teinte];
  const id = useRef(`eclair-${++compteur}`).current;
  const largeur = Math.round((taille * ECLAIR.largeur) / ECLAIR.hauteur);
  const contour = (1.4 * ECLAIR.hauteur) / taille;

  return (
    <View style={style} accessible={false} importantForAccessibility="no-hide-descendants">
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
        {t.tranche ? (
          <Path
            d={ECLAIR.trace}
            fill={t.tranche}
            stroke={t.tranche}
            strokeWidth={contour}
            strokeLinejoin="round"
            transform={`translate(0 ${DECALAGE})`}
          />
        ) : null}
        <Path d={ECLAIR.trace} fill={`url(#${id})`} stroke={t.contour} strokeWidth={contour} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}
