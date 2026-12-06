import React, { useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { cheminQr, matriceQr } from '@lib/qr';

const MARGE = 2;

/** Un QR code net à toute taille : un seul tracé vectoriel, noir sur blanc. */
export function QrCode({ valeur, taille }: { valeur: string; taille: number }) {
  const { chemin, cote } = useMemo(() => {
    const m = matriceQr(valeur);
    return { chemin: cheminQr(m, MARGE), cote: m.length + 2 * MARGE };
  }, [valeur]);
  return (
    <Svg width={taille} height={taille} viewBox={`0 0 ${cote} ${cote}`} accessibilityLabel="QR code de ta récompense">
      <Rect x={0} y={0} width={cote} height={cote} fill="#fff" />
      <Path d={chemin} fill="#000" />
    </Svg>
  );
}
