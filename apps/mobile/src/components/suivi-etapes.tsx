import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { THEME, HEAD } from '@lib/theme';
import { JAUNE_TEXTE } from '@lib/suivi-commande';

/**
 * LE FIL DES ÉTAPES DU TICKET — « le fil dit tout » (proposition D, choisie
 * par Rémi le 04/12/2026).
 *
 *   (reçu) ── (flamme) ── (✓)   En préparation
 *
 * Trois petits ronds reliés par deux barres, entre « Retrait à 15:41 » et
 * « Voir le détail », et le mot de l'étape à droite. Il remplace la ligne
 * d'état du ticket en cours (et le mot « Reçue », que le client pouvait lire
 * comme « j'ai reçu ma commande » : c'est « Envoyée »).
 *
 * Ce qui bouge, et seulement là : la flamme ondule pendant la préparation, et
 * la barre verte avance vers la coche ; à « prête », la coche apparaît d'un
 * petit rebond. Rien ne bouge si le téléphone demande de réduire les
 * animations.
 *
 * Écran étroit : le mot passe sous le fil plutôt que de déborder.
 */
export type PhaseSuivi = 'received' | 'preparing' | 'ready';
export type EtatEtape = 'faite' | 'en_cours' | 'a_venir';

const JAUNE = '#FACC15';
const VERT = '#16A34A';
/** Le vert du MOT : plus sombre que celui des ronds, lisible sur blanc. */
const VERT_TEXTE = '#15803D';
const GRIS_ROND = '#E3D6C6';
const GRIS_BARRE = '#EEE5D9';
/** Ronds de 20 et mot en 13 : le fil et son mot tiennent sur une ligne à 375 (vu à l'aperçu). */
const ROND = 20;

const ETAPES = [
  { icone: 'receipt' as const, couleur: JAUNE, couleurIcone: THEME.ink },
  { icone: 'flame' as const, couleur: THEME.orange, couleurIcone: '#fff' },
  { icone: 'checkmark' as const, couleur: VERT, couleurIcone: '#fff' },
];

const RANG: Record<PhaseSuivi, number> = { received: 0, preparing: 1, ready: 2 };

/** Le mot de l'étape, et sa couleur (lisible sur blanc). */
export function motDeLEtape(phase: PhaseSuivi): { texte: string; couleur: string } {
  switch (phase) {
    case 'received':
      return { texte: 'Envoyée', couleur: JAUNE_TEXTE };
    case 'preparing':
      // « En préparation » : demandé par Rémi le 04/12, rétabli le 22/12. Raccourci
      // un temps en « Préparation » (barres trop courtes à 375) ; depuis, le fil
      // garde 104 de large au moins, et le mot passe dessous s'il manque de place.
      return { texte: 'En préparation', couleur: THEME.orangeDark };
    case 'ready':
      return { texte: 'Prête !', couleur: VERT_TEXTE };
  }
}

/** L'état de chacune des trois étapes : faites avant, en cours, à venir après. */
export function etatsDesEtapes(phase: PhaseSuivi): EtatEtape[] {
  const rang = RANG[phase];
  return [0, 1, 2].map((i) => (i < rang ? 'faite' : i === rang ? 'en_cours' : 'a_venir'));
}

/** La barre entre l'étape `i` et la suivante : vide, en marche, ou pleine. */
export function etatDeLaBarre(i: 0 | 1, phase: PhaseSuivi): 'vide' | 'en_marche' | 'pleine' {
  const rang = RANG[phase];
  if (rang > i + 1 || (rang === i + 1 && !(i === 1 && phase === 'preparing'))) return 'pleine';
  // Pendant la préparation, la barre verte (flamme → coche) avance.
  if (i === 1 && phase === 'preparing') return 'en_marche';
  return 'vide';
}

const natif = Platform.OS !== 'web';

/** « Réduire les animations » du téléphone : on respecte le réglage. */
function useAnimationsPermises(): boolean {
  const [permises, setPermises] = useState(true);
  useEffect(() => {
    let vivant = true;
    void AccessibilityInfo.isReduceMotionEnabled?.()
      .then((reduire) => {
        if (vivant) setPermises(!reduire);
      })
      .catch(() => undefined);
    const abonnement = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (reduire: boolean) =>
      setPermises(!reduire),
    );
    return () => {
      vivant = false;
      abonnement?.remove?.();
    };
  }, []);
  return permises;
}

/** Une animation en boucle tant que `actif` ; arrêtée et remise à zéro sinon. */
function useBoucle(actif: boolean, duree: number, aller_retour: boolean): Animated.Value {
  const valeur = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!actif) {
      valeur.setValue(0);
      return;
    }
    const tour = aller_retour
      ? Animated.sequence([
          Animated.timing(valeur, { toValue: 1, duration: duree, easing: Easing.inOut(Easing.sin), useNativeDriver: natif }),
          Animated.timing(valeur, { toValue: 0, duration: duree, easing: Easing.inOut(Easing.sin), useNativeDriver: natif }),
        ])
      : Animated.timing(valeur, { toValue: 1, duration: duree, easing: Easing.linear, useNativeDriver: natif });
    const boucle = Animated.loop(tour);
    boucle.start();
    return () => boucle.stop();
  }, [actif, duree, aller_retour, valeur]);
  return valeur;
}

function Rond({ i, etat, animer }: { i: number; etat: EtatEtape; animer: boolean }) {
  const e = ETAPES[i];
  const allume = etat !== 'a_venir';
  const flamme = i === 1 && etat === 'en_cours' && animer;
  const ondule = useBoucle(flamme, 550, true);
  const coche = i === 2 && etat === 'en_cours';
  const rebond = useRef(new Animated.Value(coche && animer ? 0.6 : 1)).current;
  useEffect(() => {
    if (!coche || !animer) return;
    rebond.setValue(0.6);
    Animated.spring(rebond, { toValue: 1, friction: 4, tension: 140, useNativeDriver: natif }).start();
  }, [coche, animer, rebond]);

  const transform = flamme
    ? [
        { rotate: ondule.interpolate({ inputRange: [0, 1], outputRange: ['-7deg', '7deg'] }) },
        { scale: ondule.interpolate({ inputRange: [0, 1], outputRange: [1, 1.13] }) },
      ]
    : coche
      ? [{ scale: rebond }]
      : [];

  return (
    <View
      style={[
        styles.rond,
        allume ? { backgroundColor: e.couleur, borderColor: e.couleur } : { backgroundColor: '#fff', borderColor: GRIS_ROND },
      ]}
    >
      <Animated.View style={{ transform }}>
        <Ionicons name={e.icone} size={12} color={allume ? e.couleurIcone : GRIS_ROND} />
      </Animated.View>
    </View>
  );
}

/** Les petits traits verts qui avancent vers la coche. */
const TRAIT = 6;
const PAS = TRAIT * 2;
const TRAITS = Array.from({ length: 12 }, (_, i) => i);

function Barre({ etat, couleur, animer }: { etat: 'vide' | 'en_marche' | 'pleine'; couleur: string; animer: boolean }) {
  const avance = useBoucle(etat === 'en_marche' && animer, 900, false);
  if (etat === 'pleine') return <View style={[styles.barre, { backgroundColor: couleur }]} />;
  if (etat === 'vide') return <View style={styles.barre} />;
  const translateX = avance.interpolate({ inputRange: [0, 1], outputRange: [-PAS, 0] });
  return (
    <View style={[styles.barre, styles.barreClaire]}>
      <Animated.View style={[styles.traits, { transform: [{ translateX }] }]}>
        {TRAITS.map((t) => (
          <View key={t} style={[styles.trait, { backgroundColor: couleur }]} />
        ))}
      </Animated.View>
    </View>
  );
}

export function SuiviEtapes({ phase }: { phase: PhaseSuivi }) {
  const animer = useAnimationsPermises();
  const etats = etatsDesEtapes(phase);
  const mot = motDeLEtape(phase);
  return (
    <View style={styles.ligne}>
      {/* Le fil est une décoration : le ticket dit déjà l'état au lecteur d'écran. */}
      <View style={styles.fil} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Rond i={0} etat={etats[0]} animer={animer} />
        <Barre etat={etatDeLaBarre(0, phase)} couleur={THEME.orange} animer={animer} />
        <Rond i={1} etat={etats[1]} animer={animer} />
        <Barre etat={etatDeLaBarre(1, phase)} couleur={VERT} animer={animer} />
        <Rond i={2} etat={etats[2]} animer={animer} />
      </View>
      <Text style={[styles.mot, { color: mot.couleur }]} numberOfLines={1}>
        {mot.texte}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4, marginTop: 2 },
  fil: { flexDirection: 'row', alignItems: 'center', gap: 3, flexGrow: 1, flexBasis: 104, maxWidth: 128, minWidth: 104 },
  rond: {
    width: ROND,
    height: ROND,
    borderRadius: ROND / 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barre: { flex: 1, height: 3, borderRadius: 2, backgroundColor: GRIS_BARRE, overflow: 'hidden' },
  barreClaire: { backgroundColor: 'rgba(22, 163, 74, 0.22)' },
  traits: { flexDirection: 'row', gap: TRAIT, width: PAS * 12 },
  trait: { width: TRAIT, height: 3, borderRadius: 2 },
  mot: { fontSize: 13, fontFamily: HEAD.bold, flexShrink: 0 },
});
