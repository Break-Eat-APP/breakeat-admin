import { useEffect, useState } from 'react';
import { Image } from 'react-native';

/**
 * LES PROPORTIONS RÉELLES D'UNE IMAGE (largeur / hauteur).
 *
 * `undefined` tant qu'elles ne sont pas connues, `null` si l'image ne se lit
 * pas (l'appelant garde alors son cadrage par défaut). Partagé par la carte
 * d'un lieu, la tuile de favori et l'image du lieu de la saison.
 */
export function useRatioImage(uri: string | null | undefined): number | null | undefined {
  const [ratio, setRatio] = useState<{ uri: string; valeur: number | null } | null>(null);
  useEffect(() => {
    if (!uri) return;
    let actif = true;
    Image.getSize(
      uri,
      (l, h) => {
        if (actif) setRatio({ uri, valeur: l > 0 && h > 0 ? l / h : null });
      },
      () => {
        if (actif) setRatio({ uri, valeur: null });
      },
    );
    return () => {
      actif = false;
    };
  }, [uri]);
  if (!uri) return null;
  // Une ancienne mesure ne vaut pas pour une nouvelle image.
  return ratio && ratio.uri === uri ? ratio.valeur : undefined;
}
