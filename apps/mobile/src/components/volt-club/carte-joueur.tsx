import React, { useRef } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { CarteVoltClub } from '@lib/api/mobile-api';
import { rareteDe } from '@lib/volt-club';
import { HEAD } from '@lib/theme';

/**
 * UNE CARTE DE JOUEUR VOLT CLUB, DANS L'APP (08/12/2026, ADR-0027).
 *
 * Le même dessin que la console du club (`apps/admin/.../carte-joueur.tsx`) :
 * format 3:4, photo plein cadre, numéro en haut, nom et poste en bas, cadre
 * selon la rareté (argent, or, reflet irisé). Le cadre est un dégradé
 * vectoriel : `react-native-svg` est déjà embarqué, aucun module natif
 * ajouté (une mise à jour à distance suffit).
 *
 * VERROUILLÉE (pas encore gagnée) : la photo s'efface dans l'ombre, un
 * cadenas au centre, le cadre terni — on voit QUI gagner, pas la carte.
 * REVENDUE : grisée, avec la mention.
 */

let compteur = 0;

export function CarteJoueur({
  carte,
  largeur = 104,
  onPress,
}: {
  carte: Pick<
    CarteVoltClub,
    'nom' | 'numero' | 'poste' | 'imageUrl' | 'rarete' | 'gagnee' | 'revendue' | 'nouvelle'
  >;
  largeur?: number;
  onPress?: () => void;
}) {
  const id = useRef(`carte-joueur-${++compteur}`).current;
  const r = rareteDe(carte.rarete);
  const hauteur = Math.round((largeur * 4) / 3);
  const bord = Math.max(3, Math.round(largeur * 0.035));
  const verrouillee = !carte.gagnee && !carte.revendue;
  const petite = largeur < 80;
  // Une vignette (l'éventail de l'entrée) : le nom n'y tiendrait pas.
  const vignette = largeur < 50;
  const etat = carte.gagnee ? 'gagnée' : carte.revendue ? 'revendue' : 'à gagner';

  const contenu = (
    <View
      style={[
        styles.carte,
        { width: largeur, height: hauteur, borderRadius: largeur * 0.1 },
        verrouillee && styles.terne,
        carte.revendue && styles.revendue,
      ]}
    >
      <Svg width={largeur} height={hauteur} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {r.cadre.map((c, i) => (
              <Stop key={c} offset={i / (r.cadre.length - 1)} stopColor={c} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect
          x={0}
          y={0}
          width={largeur}
          height={hauteur}
          rx={largeur * 0.1}
          fill={`url(#${id})`}
        />
      </Svg>

      <View
        style={[
          styles.interieur,
          { top: bord, left: bord, right: bord, bottom: bord, borderRadius: largeur * 0.08 },
        ]}
      >
        {carte.imageUrl ? (
          <Image
            source={{ uri: carte.imageUrl }}
            style={[StyleSheet.absoluteFill, verrouillee && styles.photoCachee]}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={styles.sansPhoto}>
            <Text style={[styles.grandNumero, { fontSize: largeur / 2.6 }]}>
              {carte.numero ?? '?'}
            </Text>
          </View>
        )}

        {verrouillee ? (
          <View style={styles.cadenas}>
            <Ionicons
              name="lock-closed"
              size={Math.max(16, largeur / 4.5)}
              color="rgba(255,255,255,0.85)"
            />
          </View>
        ) : null}

        {carte.numero !== null && carte.imageUrl ? (
          <Text style={[styles.numero, { fontSize: Math.max(11, largeur / 7.5) }]}>
            {carte.numero}
          </Text>
        ) : null}

        {carte.nouvelle ? (
          <View style={styles.nouvelle}>
            <Text style={styles.nouvelleTexte}>{petite ? 'NEW' : 'NOUVELLE'}</Text>
          </View>
        ) : null}

        {vignette ? null : (
          <View
            style={[
              styles.bas,
              { paddingHorizontal: petite ? 4 : 7, paddingBottom: petite ? 3 : 6 },
            ]}
          >
            <Text
              style={[styles.nom, { fontSize: Math.max(9.5, largeur / 10) }]}
              numberOfLines={petite ? 1 : 2}
            >
              {carte.nom}
            </Text>
            {!petite ? (
              <View style={styles.ligne}>
                <Text style={styles.poste} numberOfLines={1}>
                  {carte.revendue ? 'Revendue' : (carte.poste ?? ' ')}
                </Text>
                <Text style={[styles.rarete, { color: r.texte }]}>{r.libelle}</Text>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );

  const libelle = `Carte ${carte.nom}${carte.numero !== null ? `, numéro ${carte.numero}` : ''}, ${r.libelle.toLowerCase()}, ${etat}`;
  if (!onPress) return <View accessibilityLabel={libelle}>{contenu}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      style={({ pressed }) => pressed && { transform: [{ scale: 0.97 }] }}
    >
      {contenu}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  carte: {
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  terne: { opacity: 0.78 },
  revendue: { opacity: 0.45 },
  interieur: { position: 'absolute', overflow: 'hidden', backgroundColor: '#1f2937' },
  photoCachee: { opacity: 0.16 },
  sansPhoto: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#273244',
  },
  grandNumero: { color: 'rgba(255,255,255,0.3)', fontFamily: HEAD.extrabold },
  cadenas: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  numero: {
    position: 'absolute',
    top: 5,
    left: 7,
    color: '#fff',
    fontFamily: HEAD.extrabold,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 3,
    textShadowOffset: { width: 0, height: 1 },
  },
  nouvelle: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: '#FD4000',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  nouvelleTexte: { color: '#fff', fontSize: 9, fontFamily: HEAD.extrabold, letterSpacing: 0.4 },
  // Un voile plutôt qu'un dégradé : il se lit pareil sur toutes les plateformes.
  bas: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 5,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  nom: { color: '#fff', fontFamily: HEAD.extrabold },
  ligne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  poste: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 9.5,
    fontFamily: HEAD.semibold,
    flexShrink: 1,
  },
  rarete: { fontSize: 9.5, fontFamily: HEAD.bold },
});
