import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { QrCode } from '@components/qr-code';
import { Eclair } from '@components/eclair';
import { HEAD, THEME } from '@lib/theme';

/**
 * LA CARTE VOLT (06/12/2026, Rémi : « comme Burger King »). Le QR code et le
 * code du client, à montrer au comptoir : l'opératrice voit son prénom et ses
 * Éclairs. La carte IDENTIFIE ; elle ne dépense pas (une photo de la carte ne
 * permet rien) — la dépense reste « Utiliser » et son QR code tournant.
 * Rémi doit envoyer un modèle : ce dessin est provisoire.
 */
export function CarteVolt({ qr, codeAffiche }: { qr: string | null; codeAffiche: string | null }) {
  return (
    <View style={styles.carte} accessibilityLabel={codeAffiche ? `Ta carte VOLT, code ${codeAffiche}` : 'Ta carte VOLT'}>
      <View style={styles.gauche}>
        <Eclair taille={58} teinte="jaune" flotte />
        <Text style={styles.marque}>VOLT</Text>
        <Text style={styles.sous}>BreakEat</Text>
      </View>
      <View style={styles.droite}>
        <View style={styles.qr}>
          {qr ? <QrCode valeur={qr} taille={112} /> : <ActivityIndicator color={THEME.orange} />}
        </View>
        <Text style={styles.code} selectable>
          {codeAffiche ?? '··· ··· ···'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.orange,
    borderRadius: 22,
    paddingVertical: 18,
    paddingHorizontal: 18,
    gap: 12,
    overflow: 'hidden',
  },
  gauche: { flex: 1, alignItems: 'center', gap: 2 },
  marque: { color: '#fff', fontSize: 34, fontFamily: HEAD.extrabold, letterSpacing: 2, marginTop: 6 },
  sous: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, fontFamily: HEAD.bold, letterSpacing: 1 },
  droite: { alignItems: 'center', gap: 8 },
  qr: { width: 124, height: 124, backgroundColor: '#fff', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  code: { color: '#fff', fontSize: 17, fontFamily: HEAD.extrabold, letterSpacing: 1.5 },
});
