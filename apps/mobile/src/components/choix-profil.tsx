import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { THEME, FONT } from '@lib/theme';
import { AVATARS, GENRES, type Genre } from '@lib/avatars';
import { AvatarImage } from '@components/avatar-client';

/**
 * LES CHOIX DU PROFIL (06/12/2026) : la grille des avatars et le genre.
 * Partagés par la feuille de bienvenue, « Changer d'avatar » et « Mes
 * informations » : deux copies auraient divergé au premier avatar ajouté.
 */

const TAILLE = 58;

/**
 * La grille des avatars. Les avatars à débloquer se montrent avec un cadenas,
 * sans être choisissables (le serveur les refuse aussi).
 */
export function GrilleAvatars({
  valeur,
  onChange,
}: {
  valeur: string | null;
  onChange: (id: string) => void;
}) {
  return (
    <View style={styles.grille}>
      {AVATARS.map((a) => {
        const choisi = valeur === a.id;
        return (
          <Pressable
            key={a.id}
            onPress={() => {
              if (!a.aDebloquer) onChange(a.id);
            }}
            disabled={a.aDebloquer}
            accessibilityRole="button"
            accessibilityState={{ selected: choisi, disabled: a.aDebloquer }}
            accessibilityLabel={a.aDebloquer ? `${a.libelle}, à débloquer` : a.libelle}
            style={styles.case}
          >
            <View style={[styles.rond, choisi && styles.rondChoisi]}>
              <View style={[styles.medaillon, a.aDebloquer && styles.verrouille]}>
                <AvatarImage avatar={a.image} taille={TAILLE} />
              </View>
              {a.aDebloquer ? (
                <View style={styles.cadenas}>
                  <Ionicons name="lock-closed" size={12} color="#fff" />
                </View>
              ) : null}
              {choisi ? (
                <View style={styles.coche}>
                  <Ionicons name="checkmark" size={13} color="#fff" />
                </View>
              ) : null}
            </View>
            <Text style={[styles.nom, a.aDebloquer && styles.nomVerrouille]} numberOfLines={1}>
              {a.libelle}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Le genre, en pastilles. Toucher la pastille choisie la retire. */
export function ChoixGenre({ valeur, onChange }: { valeur: Genre | null; onChange: (g: Genre | null) => void }) {
  return (
    <View style={styles.pastilles}>
      {GENRES.map((g) => {
        const choisi = valeur === g.valeur;
        return (
          <Pressable
            key={g.valeur}
            onPress={() => onChange(choisi ? null : g.valeur)}
            accessibilityRole="radio"
            accessibilityState={{ selected: choisi }}
            style={[styles.pastille, choisi && styles.pastilleChoisie]}
          >
            <Text style={[styles.pastilleTexte, choisi && styles.pastilleTexteChoisi]}>{g.libelle}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grille: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  case: { width: '25%', alignItems: 'center', gap: 4 },
  rond: { width: TAILLE + 8, height: TAILLE + 8, borderRadius: (TAILLE + 8) / 2, padding: 2, borderWidth: 2, borderColor: 'transparent' },
  rondChoisi: { borderColor: THEME.orange },
  medaillon: {
    width: TAILLE,
    height: TAILLE,
    borderRadius: TAILLE / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.orange,
  },
  verrouille: { opacity: 0.38 },
  cadenas: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: THEME.ink,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  coche: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: THEME.orange,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  nom: { color: THEME.ink, fontSize: 11.5, fontFamily: FONT.medium },
  nomVerrouille: { color: THEME.grey },
  pastilles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pastille: {
    borderWidth: 1.5,
    borderColor: THEME.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: '#fff',
  },
  pastilleChoisie: { borderColor: THEME.orange, backgroundColor: THEME.orange },
  pastilleTexte: { color: THEME.ink, fontSize: 14, fontFamily: FONT.medium },
  pastilleTexteChoisi: { color: '#fff' },
});
