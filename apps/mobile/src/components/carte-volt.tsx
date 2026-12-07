import React, { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { QrCode } from '@components/qr-code';
import { Eclair } from '@components/eclair';
import { MotVolt } from '@components/mot-volt';
import { ECLAIR } from '@components/pastille-suivi';
import { HEAD, THEME } from '@lib/theme';

/**
 * LA CARTE VOLT (06/12/2026, Rémi : « comme Burger King »). Le QR code et le
 * code du client, à montrer au comptoir : l'opératrice voit son prénom et ses
 * Éclairs. La carte IDENTIFIE ; elle ne dépense pas (une photo de la carte ne
 * permet rien) — la dépense reste « Utiliser » et son QR code tournant.
 *
 * Le dessin (07/12/2026, Rémi : « beaucoup plus de style, pas de fond blanc, le
 * QR code en blanc ») : un dégradé orange, une lueur jaune derrière l'éclair,
 * un grand éclair en filigrane ; le QR code blanc, sans fond, posé sur un
 * voile plus sombre (assez de contraste pour l'appareil photo) et tenu par
 * quatre coins de visée. Un QR « inversé » ne se lit pas sur TOUS les
 * téléphones : le toucher l'ouvre en grand, noir sur blanc (« mode scan »).
 */

const TAILLE_QR = 108;
const FILIGRANE = 190;

let compteur = 0;

export function CarteVolt({ qr, codeAffiche }: { qr: string | null; codeAffiche: string | null }) {
  const id = useRef(`carte-volt-${++compteur}`).current;
  const [enGrand, setEnGrand] = useState(false);

  return (
    <View style={styles.carte} accessibilityLabel={codeAffiche ? `Ta carte VOLT, code ${codeAffiche}` : 'Ta carte VOLT'}>
      <Fond id={id} />

      <View style={styles.gauche}>
        <Eclair taille={54} teinte="jaune" flotte />
        <MotVolt taille={46} />
        <Text style={styles.sous}>BreakEat</Text>
      </View>

      <View style={styles.droite}>
        <Pressable
          onPress={() => qr && setEnGrand(true)}
          disabled={!qr}
          accessibilityRole="button"
          accessibilityLabel="Agrandir le QR code pour le scan"
          style={({ pressed }) => [styles.visee, pressed && { opacity: 0.85 }]}
        >
          {qr ? (
            <QrCode valeur={qr} taille={TAILLE_QR} couleur="#fff" fond={null} libelle="QR code de ta carte VOLT" />
          ) : (
            <View style={{ width: TAILLE_QR, height: TAILLE_QR, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator color="#fff" />
            </View>
          )}
          <CoinsDeVisee />
        </Pressable>
        <Text style={styles.code} selectable>
          {codeAffiche ?? '··· ··· ···'}
        </Text>
      </View>

      <Modal visible={enGrand} transparent animationType="fade" onRequestClose={() => setEnGrand(false)}>
        <Pressable style={styles.voileScan} onPress={() => setEnGrand(false)} accessibilityRole="button" accessibilityLabel="Fermer">
          <View style={styles.feuilleScan}>
            <Text style={styles.titreScan}>Ta carte VOLT</Text>
            {qr ? <QrCode valeur={qr} taille={230} libelle="QR code de ta carte VOLT, en grand" /> : null}
            <Text style={styles.codeScan} selectable>
              {codeAffiche}
            </Text>
            <Text style={styles.aideScan}>Montre-le au comptoir. Touche pour fermer.</Text>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

/** Le fond de la carte : dégradé, lueur derrière l'éclair, reflet en haut, filigrane. */
function Fond({ id }: { id: string }) {
  const echelle = FILIGRANE / ECLAIR.hauteur;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`${id}-fond`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FF7A1F" />
            <Stop offset="0.5" stopColor={THEME.orange} />
            <Stop offset="1" stopColor="#D42E00" />
          </LinearGradient>
          <RadialGradient id={`${id}-lueur`} cx="24%" cy="36%" r="42%">
            <Stop offset="0" stopColor="#FFD233" stopOpacity={0.55} />
            <Stop offset="1" stopColor="#FFD233" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={`${id}-reflet`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff" stopOpacity={0.16} />
            <Stop offset="0.45" stopColor="#fff" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-fond)`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-lueur)`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-reflet)`} />
      </Svg>
      {/* Le grand éclair en filigrane, au milieu, à peine visible. */}
      <View style={styles.filigrane}>
        <Svg width={(ECLAIR.largeur * FILIGRANE) / ECLAIR.hauteur} height={FILIGRANE}>
          <G transform={`scale(${echelle})`}>
            <Path d={ECLAIR.trace} fill="#fff" opacity={0.07} />
          </G>
        </Svg>
      </View>
    </View>
  );
}

/** Quatre coins blancs autour du QR code, comme un viseur. */
function CoinsDeVisee() {
  const c = TAILLE_QR + 20;
  const l = 16;
  const traits = [
    `M2 ${l} V6 Q2 2 6 2 H${l}`,
    `M${c - l} 2 H${c - 6} Q${c - 2} 2 ${c - 2} 6 V${l}`,
    `M${c - 2} ${c - l} V${c - 6} Q${c - 2} ${c - 2} ${c - 6} ${c - 2} H${c - l}`,
    `M${l} ${c - 2} H6 Q2 ${c - 2} 2 ${c - 6} V${c - l}`,
  ];
  return (
    <View style={styles.coins} pointerEvents="none">
      <Svg width={c} height={c}>
        {traits.map((d) => (
          <Path key={d} d={d} stroke="#fff" strokeWidth={3} strokeLinecap="round" fill="none" />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.orange,
    borderRadius: 24,
    paddingVertical: 20,
    paddingHorizontal: 18,
    gap: 12,
    overflow: 'hidden',
  },
  filigrane: { position: 'absolute', left: '38%', top: -26, transform: [{ rotate: '14deg' }] },
  gauche: { flex: 1, alignItems: 'center', gap: 2 },
  sous: { color: 'rgba(255,255,255,0.88)', fontSize: 12.5, fontFamily: HEAD.bold, letterSpacing: 1, marginTop: 2 },
  droite: { alignItems: 'center', gap: 10 },
  visee: {
    padding: 10,
    borderRadius: 16,
    // Un voile plus sombre sous le QR blanc : le contraste que l'appareil photo demande.
    backgroundColor: 'rgba(90, 16, 0, 0.32)',
  },
  coins: { position: 'absolute', left: 0, top: 0 },
  code: { color: '#fff', fontSize: 16, fontFamily: HEAD.extrabold, letterSpacing: 2.2 },
  voileScan: { flex: 1, backgroundColor: 'rgba(20, 12, 8, 0.72)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  feuilleScan: { backgroundColor: '#fff', borderRadius: 24, paddingVertical: 26, paddingHorizontal: 26, alignItems: 'center', gap: 14 },
  titreScan: { fontFamily: HEAD.extrabold, fontSize: 18, color: THEME.ink },
  codeScan: { fontFamily: HEAD.extrabold, fontSize: 22, letterSpacing: 2.4, color: THEME.ink },
  aideScan: { fontFamily: HEAD.medium, fontSize: 13.5, color: THEME.inkSoft },
});
