import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { CarteVoltClub, DefiVoltClub } from '@lib/api/mobile-api';
import { avancementMission, cartesDeMission, compteMission } from '@lib/volt-club';
import { HEAD, THEME, shadowCard } from '@lib/theme';
import { CarteJoueur } from '@components/volt-club/carte-joueur';

/**
 * UN DÉFI VOLT CLUB (08/12/2026, ADR-0027) : ses missions (jusqu'à 5), dans
 * l'ordre, chacune avec sa jauge et les cartes qu'elle débloque.
 *
 * Les missions se réussissent dans l'ordre (le serveur compte `gagnes`
 * d'affilée) : celle à faire porte la jauge orange ; les suivantes restent
 * sous cadenas, leur phrase lisible — on sait ce qui vient — mais sans jauge,
 * pour ne pas laisser croire qu'elles avancent déjà.
 */
export function DefiVolt({
  defi,
  cartes,
  onCarte,
}: {
  defi: DefiVoltClub;
  cartes: CarteVoltClub[];
  onCarte: (c: CarteVoltClub) => void;
}) {
  const total = defi.niveaux.length;
  const fini = total > 0 && defi.gagnes >= total;
  return (
    <View style={[styles.defi, shadowCard]}>
      <View style={styles.tete}>
        <Text style={styles.nom} numberOfLines={2}>
          {defi.nom}
        </Text>
        <View style={[styles.compte, fini && styles.compteFini]}>
          {fini ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
          <Text style={[styles.compteTexte, fini && styles.compteTexteFini]}>
            {Math.min(defi.gagnes, total)} / {total} mission{total > 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {defi.niveaux.map((m, i) => {
        const reussie = m.gagne;
        const enCours = i === defi.gagnes;
        const aVenir = i > defi.gagnes;
        const sesCartes = cartesDeMission(m, cartes);
        return (
          <View key={m.rang} style={[styles.mission, i > 0 && styles.missionSuite]}>
            <View style={styles.missionLigne}>
              <View
                style={[styles.rond, reussie && styles.rondReussi, enCours && styles.rondEnCours]}
              >
                {reussie ? (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                ) : aVenir ? (
                  <Ionicons name="lock-closed" size={11} color={THEME.grey} />
                ) : (
                  <Text style={styles.rondTexte}>{m.rang}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.libelle, aVenir && styles.libelleAVenir]}>{m.libelle}</Text>
                {enCours ? (
                  <View style={styles.jaugeLigne}>
                    <View
                      style={styles.jauge}
                      accessibilityRole="progressbar"
                      accessibilityValue={{
                        min: 0,
                        max: 100,
                        now: Math.round(avancementMission(m) * 100),
                      }}
                    >
                      <View
                        style={[styles.jaugeAvance, { width: `${avancementMission(m) * 100}%` }]}
                      />
                    </View>
                    <Text style={styles.jaugeTexte}>{compteMission(m)}</Text>
                  </View>
                ) : reussie ? (
                  <Text style={styles.reussie}>Mission réussie</Text>
                ) : null}
              </View>
            </View>
            {sesCartes.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cartes}
              >
                {sesCartes.map((c) => (
                  <CarteJoueur key={c.id} carte={c} largeur={58} onPress={() => onCarte(c)} />
                ))}
              </ScrollView>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  defi: { backgroundColor: THEME.surface, borderRadius: 20, padding: 16 },
  tete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  nom: { flex: 1, color: THEME.ink, fontSize: 17, fontFamily: HEAD.extrabold },
  compte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: THEME.bgSubtle,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  compteFini: { backgroundColor: '#16a34a' },
  compteTexte: { color: THEME.inkSoft, fontSize: 12, fontFamily: HEAD.bold },
  compteTexteFini: { color: '#fff' },

  mission: { gap: 10 },
  missionSuite: { borderTopWidth: 1, borderTopColor: THEME.border, paddingTop: 12, marginTop: 12 },
  missionLigne: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  rond: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: THEME.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  rondReussi: { backgroundColor: '#16a34a' },
  rondEnCours: { backgroundColor: THEME.orange },
  rondTexte: { color: '#fff', fontSize: 13, fontFamily: HEAD.extrabold },
  libelle: { color: THEME.ink, fontSize: 14.5, fontFamily: HEAD.bold, lineHeight: 20 },
  libelleAVenir: { color: THEME.grey },
  reussie: { color: '#16a34a', fontSize: 12.5, fontFamily: HEAD.bold, marginTop: 2 },
  jaugeLigne: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 7 },
  jauge: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.bgSubtle,
    overflow: 'hidden',
  },
  jaugeAvance: { height: 8, borderRadius: 4, backgroundColor: THEME.orange },
  jaugeTexte: { color: THEME.inkSoft, fontSize: 12, fontFamily: HEAD.bold },
  cartes: { gap: 8, paddingLeft: 36, paddingVertical: 2, paddingRight: 4 },
});
