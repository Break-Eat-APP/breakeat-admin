import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CarteVoltClub, DefiVoltClub } from '@lib/api/mobile-api';
import { peutRevendre, rareteDe } from '@lib/volt-club';
import { formaterEclairs } from '@lib/rewards';
import { HEAD } from '@lib/theme';
import { CarteJoueur } from '@components/volt-club/carte-joueur';
import { Eclair } from '@components/eclair';

/**
 * LA CARTE EN GRAND (08/12/2026, ADR-0027) : touchée dans l'album ou sous
 * une mission.
 *
 * - Gagnée : la date, et — si le club la reprend — « Revendre contre N
 *   Éclairs ». La revente est définitive (la carte quitte l'album et ne se
 *   regagne pas) : l'écran demande confirmation avant d'appeler le serveur.
 * - Pas encore gagnée : la mission qui la débloque, et son défi.
 * - Revendue : la mention, rien d'autre.
 */
export function GrandeCarte({
  carte,
  ouvert,
  defis,
  envoi,
  onRevendre,
  onFermer,
}: {
  carte: CarteVoltClub | null;
  ouvert: boolean;
  defis: DefiVoltClub[];
  envoi: boolean;
  onRevendre: (c: CarteVoltClub) => void;
  onFermer: () => void;
}) {
  if (!carte) return null;
  const r = rareteDe(carte.rarete);
  const ou = defis
    .flatMap((d) => d.niveaux.map((m) => ({ defi: d.nom, mission: m })))
    .find((x) => x.mission.carteIds.includes(carte.id));

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onFermer}>
      <Pressable
        style={styles.voile}
        onPress={onFermer}
        accessibilityRole="button"
        accessibilityLabel="Fermer"
      >
        {/* Le toucher sur la carte ou les boutons ne ferme pas : seul le fond ferme. */}
        <Pressable style={styles.feuille} onPress={() => undefined}>
          <CarteJoueur carte={{ ...carte, nouvelle: false }} largeur={230} />
          <Text style={styles.nom}>{carte.nom}</Text>
          <Text style={[styles.sous, { color: r.texte }]}>
            {r.libelle}
            {carte.poste ? ` · ${carte.poste}` : ''}
          </Text>

          {carte.gagnee ? (
            <>
              {carte.gagneeLe ? (
                <Text style={styles.info}>
                  Gagnée le{' '}
                  {new Date(carte.gagneeLe).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'long',
                  })}
                </Text>
              ) : null}
              {peutRevendre({ ouvert }, carte) ? (
                <Pressable
                  style={[styles.bouton, envoi && styles.boutonEnvoi]}
                  onPress={() => onRevendre(carte)}
                  disabled={envoi}
                  accessibilityRole="button"
                  accessibilityLabel={`Revendre contre ${carte.valeurRevente} Éclairs`}
                >
                  {envoi ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Text style={styles.boutonTexte}>
                        Revendre contre {formaterEclairs(carte.valeurRevente)}
                      </Text>
                      <Eclair taille={18} teinte="jaune" />
                    </>
                  )}
                </Pressable>
              ) : null}
            </>
          ) : carte.revendue ? (
            <Text style={styles.info}>Tu as revendu cette carte au club.</Text>
          ) : ou ? (
            <View style={styles.pourGagner}>
              <Text style={styles.pourGagnerTitre}>Pour la gagner</Text>
              <Text style={styles.pourGagnerTexte}>{ou.mission.libelle}</Text>
              <Text style={styles.pourGagnerDefi}>Défi « {ou.defi} »</Text>
            </View>
          ) : (
            <Text style={styles.info}>Cette carte n’est dans aucune mission pour l’instant.</Text>
          )}

          <Pressable
            onPress={onFermer}
            hitSlop={10}
            accessibilityRole="button"
            style={styles.fermer}
          >
            <Text style={styles.fermerTexte}>Fermer</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  voile: {
    flex: 1,
    backgroundColor: 'rgba(17, 12, 10, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  feuille: { alignItems: 'center', maxWidth: 340, width: '100%' },
  nom: {
    color: '#fff',
    fontSize: 21,
    fontFamily: HEAD.extrabold,
    marginTop: 16,
    textAlign: 'center',
  },
  sous: { fontSize: 14, fontFamily: HEAD.bold, marginTop: 3 },
  info: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13.5,
    fontFamily: HEAD.medium,
    marginTop: 10,
    textAlign: 'center',
  },
  bouton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FD4000',
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 26,
    marginTop: 18,
    minHeight: 48,
  },
  boutonEnvoi: { opacity: 0.7 },
  boutonTexte: { color: '#fff', fontSize: 15.5, fontFamily: HEAD.extrabold },
  pourGagner: {
    marginTop: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 14,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  pourGagnerTitre: {
    color: '#FFD84D',
    fontSize: 12.5,
    fontFamily: HEAD.extrabold,
    letterSpacing: 0.3,
  },
  pourGagnerTexte: {
    color: '#fff',
    fontSize: 15,
    fontFamily: HEAD.bold,
    marginTop: 4,
    textAlign: 'center',
  },
  pourGagnerDefi: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12.5,
    fontFamily: HEAD.medium,
    marginTop: 3,
  },
  fermer: { marginTop: 18 },
  fermerTexte: { color: 'rgba(255,255,255,0.75)', fontSize: 14, fontFamily: HEAD.bold },
});
