import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Eclair } from '@components/eclair';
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
 *
 * EN BLOC D'IMAGE (15/12/2026, Rémi : « comme Winamax ») : le défi se montre
 * d'abord comme un grand bloc arrondi portant l'image choisie par le club
 * (sans image : un dégradé orange et l'éclair), son nom et où l'on en est.
 * Les blocs se suivent ; un toucher ouvre les missions sous l'image, un
 * second les replie.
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
  const [ouvert, setOuvert] = useState(false);
  const total = defi.niveaux.length;
  const fini = total > 0 && defi.gagnes >= total;
  const compte = `${Math.min(defi.gagnes, total)} / ${total} mission${total > 1 ? 's' : ''}`;
  return (
    <View style={[styles.defi, shadowCard]}>
      <Pressable
        onPress={() => setOuvert((o) => !o)}
        style={({ pressed }) => [styles.bloc, pressed && { opacity: 0.92 }]}
        accessibilityRole="button"
        accessibilityState={{ expanded: ouvert }}
        accessibilityLabel={`Défi ${defi.nom}, ${compte}${fini ? ', terminé' : ''}`}
        accessibilityHint={ouvert ? 'Replie les missions' : 'Montre les missions'}
      >
        {defi.imageUrl ? (
          <Image
            source={{ uri: defi.imageUrl }}
            style={[StyleSheet.absoluteFill, styles.blocImage]}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.blocImage, styles.blocSansImage]}>
            <View style={styles.blocEclair}>
              <Eclair taille={110} teinte="jaune" />
            </View>
          </View>
        )}
        {/* Le bas assombri : le nom reste lisible sur n'importe quelle photo. */}
        <Svg
          style={StyleSheet.absoluteFill}
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={`voile-${defi.id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.35" stopColor="#000" stopOpacity="0" />
              <Stop offset="1" stopColor="#000" stopOpacity="0.72" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" rx={20} fill={`url(#voile-${defi.id})`} />
        </Svg>
        <View style={[styles.compte, styles.blocCompte, fini && styles.compteFini]}>
          {fini ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
          <Text style={[styles.compteTexte, fini && styles.compteTexteFini]}>{compte}</Text>
        </View>
        <View style={styles.blocBas}>
          <Text style={styles.nom} numberOfLines={2}>
            {defi.nom}
          </Text>
          <View style={styles.blocVoir}>
            <Text style={styles.blocVoirTexte}>{ouvert ? 'Masquer' : 'Voir les missions'}</Text>
            <Ionicons name={ouvert ? 'chevron-up' : 'chevron-down'} size={15} color="#fff" />
          </View>
        </View>
      </Pressable>

      {ouvert ? (
        <View style={styles.missions}>
          {defi.niveaux.map((m, i) => {
            const reussie = m.gagne;
            const enCours = i === defi.gagnes;
            const aVenir = i > defi.gagnes;
            const sesCartes = cartesDeMission(m, cartes);
            return (
              <View key={m.rang} style={[styles.mission, i > 0 && styles.missionSuite]}>
                <View style={styles.missionLigne}>
                  <View
                    style={[
                      styles.rond,
                      reussie && styles.rondReussi,
                      enCours && styles.rondEnCours,
                    ]}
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
                    <Text style={[styles.libelle, aVenir && styles.libelleAVenir]}>
                      {m.libelle}
                    </Text>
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
                            style={[
                              styles.jaugeAvance,
                              { width: `${avancementMission(m) * 100}%` },
                            ]}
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
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  defi: { backgroundColor: THEME.surface, borderRadius: 20 },
  bloc: { height: 168, borderRadius: 20, justifyContent: 'flex-end' },
  blocImage: { borderRadius: 20 },
  blocSansImage: {
    backgroundColor: THEME.orange,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  blocEclair: { marginRight: 18, opacity: 0.9, transform: [{ rotate: '-8deg' }] },
  blocCompte: { position: 'absolute', top: 12, right: 12 },
  blocBas: { padding: 16, gap: 6 },
  blocVoir: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  blocVoirTexte: { color: '#fff', fontSize: 13, fontFamily: HEAD.bold },
  missions: { padding: 16 },
  nom: { color: '#fff', fontSize: 21, fontFamily: HEAD.extrabold, letterSpacing: 0.2 },
  compte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.92)',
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
