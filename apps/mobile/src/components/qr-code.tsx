import React, { useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { cheminQr, matriceQr } from '@lib/qr';

const MARGE = 2;

/**
 * Un QR code net à toute taille : un seul tracé vectoriel, noir sur blanc par
 * défaut. La carte VOLT le dessine en BLANC sans fond (`couleur="#fff"`,
 * `fond={null}`, Rémi, 07/12/2026) : un QR « inversé », que la plupart des
 * appareils photo lisent — la carte garde un mode noir sur blanc au toucher.
 */
export function QrCode({
  valeur,
  taille,
  couleur = '#000',
  fond = '#fff',
  libelle = 'QR code de ta récompense',
}: {
  valeur: string;
  taille: number;
  couleur?: string;
  fond?: string | null;
  libelle?: string;
}) {
  const { chemin, cote } = useMemo(() => {
    const m = matriceQr(valeur);
    return { chemin: cheminQr(m, MARGE), cote: m.length + 2 * MARGE };
  }, [valeur]);
  return (
    <Svg width={taille} height={taille} viewBox={`0 0 ${cote} ${cote}`} accessibilityLabel={libelle}>
      {fond ? <Rect x={0} y={0} width={cote} height={cote} fill={fond} /> : null}
      <Path d={chemin} fill={couleur} />
    </Svg>
  );
}
